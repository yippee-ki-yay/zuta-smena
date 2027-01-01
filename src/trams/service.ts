import {cab} from '../cars/shape'
import type {RailPath,Track} from '../traffic/junction-space'
import {separation,type MovingShape} from '../yielding'
import {dist,heading,clamp,random,onSeg,laneOffset,type XYZ,type Road} from '../geo'
import {fleetDimensions} from '../fleet'
import type {Agent} from '../traffic'
import type {VehicleState,Collider} from '../physics'
import {lightPhase} from '../pavement'
import type {Stretch} from './interlock'
import {railDist,type Circuit,type TramNetwork,type Marker,type Schedule} from './network'

export type Type='tatra'|'urbos'
export const lengths:Record<Type,number[]>={tatra:[9.055,9.055],urbos:[7.236,6.745,4.4,6.745,7.236]}
export const sizeOf=(type:Type)=>type==='urbos'?32.362:18.11
export interface Section extends XYZ {
  id:string
  width:number
  length:number
  heading:number
  pitch:number
  speed:number
  vx:number
  vz:number
}
export type TramCar=Pick<Agent,'x'|'y'|'z'|'heading'|'speed'|'vx'|'vz'|'type'|'parked'>
export type Driver=Pick<VehicleState,'x'|'y'|'z'|'heading'|'speed'|'vx'|'vz'>
type Moving=Driver|TramCar|Section
const widthOf=(v:Moving)=>'type' in v?fleetDimensions[v.type].width:'width' in v?v.width:1.57+cab.wider
const lengthOf=(v:Moving)=>'type' in v?fleetDimensions[v.type].length:'length' in v?v.length:3.51+cab.longer
const spacing=(a:XYZ,b:XYZ)=>Math.hypot(a.x-b.x,a.z-b.z)
const forecastTimes=[.28,.63,1.05,1.54,2.1,2.73]
function overlap(a:Moving,b:Moving,pad:number){
  const x=a.x-b.x,z=a.z-b.z
  if(Math.abs(a.y-b.y)>2.7)return false
  const pw=Math.abs(Math.cos(a.heading-b.heading)),pl=Math.abs(Math.sin(a.heading-b.heading))
  if(Math.abs(x*Math.cos(a.heading)+z*Math.sin(a.heading))>(widthOf(a)+pw*widthOf(b)+pl*lengthOf(b))/2+pad)return false
  if(Math.abs(x*Math.sin(a.heading)-z*Math.cos(a.heading))>(lengthOf(a)+pw*lengthOf(b)+pl*widthOf(b))/2+pad)return false
  return true
}
// Trams are constrained to their path. Other traffic can yield at a converging
// rail crossing or follow the last section when sharing a lane.
function following(a:Moving,b:Moving,v:number,giveWay:boolean){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(a.y-b.y)>3.7||x*x+z*z>64**2)return v
  const c=Math.cos(a.heading),s=Math.sin(a.heading),path=Math.cos(a.heading-b.heading)
  const along=s*x-c*z,lat=c*x+s*z
  const cross=Math.abs(Math.sin(a.heading-b.heading)),across=c*b.vx+s*b.vz
  const fwd=s*b.vx-c*b.vz
  const tail=.5*(Math.abs(path)*lengthOf(b)+cross*widthOf(b))
  const side=.5*(widthOf(b)*Math.abs(path)+cross*lengthOf(b))
  const gap=along-tail-.5*lengthOf(a)
  if(along<0||gap< -1.4&&Math.abs(path)<.8)return v
  const limit=side+widthOf(a)*.5+.14
  if(Math.abs(lat)>limit){
    if(!giveWay&&path>.72&&gap<a.speed*.72+3.41&&Math.abs(lat)<limit+.94&&lat*across<-.01&&
      Math.abs(lat+across*1.45)<limit+.32)return Math.min(v,Math.max(0,fwd-2.4))
    if(!giveWay||Math.abs(path)>.85||Math.abs(lat)>27||along>31)return v
    const t=Math.max(0,gap)/Math.max(2,a.speed)
    if(lat*across<0&&Math.abs(lat+across*t)<limit+.85)return Math.min(v,Math.max(0,gap-2.3)*.82)
    return v
  }
  if(path<-.77&&Math.abs(lat)>1.56)return v
  if(!giveWay&&Math.abs(path)<.77&&Math.abs(across)>.25&&gap>3&&Math.abs(lat+across*gap/Math.max(2,a.speed))>limit)return v
  if(gap<=.65)return 0
  const safe=(giveWay?.89:1.12)*Math.max(0,a.speed)+1.6
  const other=Math.max(0,fwd)
  if(!giveWay&&path>.7){
    // A car can stop appreciably shorter than the following tram. Hold
    // enough separation for a hard stop even at the same initial speed.
    const available=gap-1.72+other*other/13.8
    v=Math.min(v,Math.sqrt(4.15*Math.max(0,available)))
  }
  if(gap<safe)return Math.max(0,Math.min(v,other+1.26*(gap-safe)))
  return Math.min(v,Math.sqrt(other*other+Math.max(0,gap-safe)*(giveWay?5.95:4.51)))
}

// Where the sections stand with the leading cab at every half metre of track.
// The corner of a tail can swing out and back again within a metre or two.
// Rails don't move, so a pose worked out once serves every tram of that type.
const poses=new WeakMap<Circuit,Partial<Record<Type,Map<number,Float32Array>>>>()

const onFoot=(p:XYZ):MovingShape&XYZ=>({x:p.x,y:p.y,z:p.z,heading:0,width:.5,length:.5})

export class Tram {
  sections:Section[]=[]
  length:number
  width:number
  dwell=0
  doors=0
  brake=false
  speed=0
  lastHalt?:Marker
  halted=0
  stalledTime=0
  /** The driver it has stopped for. */
  heldBy?:Driver|TramCar|Section
  private redHold=0
  private delay=0
  private target=0
  private forecasts:Section[][]=[]
  private previous:Section[]
  private nose:Section
  private path:(XYZ&{direction:number;range:number})[]=[]
  service:Schedule
  constructor(public serial:number,public type:Type,public circuit:Circuit,public d:number){
    this.length=sizeOf(type);this.width=type==='urbos'?2.30:2.20
    this.service=circuit.service(d)
    this.sections=lengths[type].map((length,i)=>({
      id:'tram-'+serial+'-'+i,x:0,y:0,z:0,heading:0,pitch:0,
      width:this.width,length,speed:0,vx:0,vz:0
    }))
    this.nose={...this.sections[0],length:0}
    this.previous=this.sections.map(p=>({...p}))
    this.pose()
  }
  private pose(d=this.d,sections=this.sections){
    const rail=this.circuit
    const live=sections===this.sections
    const set=(i:number,p:XYZ,angle:number,pitch:number)=>{
      const a=sections[i]
      a.x=p.x;a.y=p.y;a.z=p.z
      a.heading=angle;a.pitch=pitch
      a.vx=Math.sin(angle)*this.speed;a.vz=-Math.cos(angle)*this.speed
      a.speed=this.speed
    }
    const at=(p:XYZ,a:number,l:number,dy=0)=>({x:p.x+l*Math.sin(a),y:p.y+dy,z:p.z-l*Math.cos(a)})
    const tangent=(dist:number,l:number)=>{
      const a=rail.at(d-dist-l),b=rail.at(d-dist+l)
      return [heading(a,b),Math.atan2(b.y-a.y,2*l)]
    }
    if(this.type==='tatra'){
      // Two trucks 8.9 m apart carry two independently yawing bodies. On a
      // bend the shared pivot lies at the intersection of two 4.45 m arms.
      const a=rail.at(d-4.605),b=rail.at(d-13.505),mid=rail.at(d-9.055)
      const L=dist(a,b),m={x:(a.x+b.x)*.5,y:mid.y,z:(a.z+b.z)*.5}
      const sign=(mid.x-m.x)*(a.z-b.z)-(mid.z-m.z)*(a.x-b.x)>0?1:-1
      const rise=Math.sqrt(Math.max(0,4.45**2-L*L*.25))
      const hinge={x:m.x+sign*rise*(a.z-b.z)/L,z:m.z-sign*rise*(a.x-b.x)/L,y:m.y}
      const front=heading(hinge,a),rear=heading(b,hinge)
      set(0,at(a,front,.0775),front,live?tangent(4.605,3.8)[1]:0)
      set(1,at(b,rear,-.0775),rear,live?tangent(13.505,3.8)[1]:0)
    }else{
      // CAF has three powered modules with two suspended saloons between
      // them. Keep truck centres on the mapped line, even on tight loops.
      const bogie=[4.938,16.181,27.424]
      for(let i=0;i<3;i++){
        const s=bogie[i],p=rail.at(d-s),[h,r]=tangent(s,2.46),shift=i===0?1.32:i===2?-1.32:0
        set(i*2,at(p,h,shift,shift*Math.tan(r)),h,r)
      }
      for(const i of [1,3]){
        const f=sections[i-1],b=sections[i+1]
        const a=at(f,f.heading,-f.length*.5,-f.length*.5*Math.tan(f.pitch))
        const c=at(b,b.heading,b.length*.5,b.length*.5*Math.tan(b.pitch))
        set(i,{x:(a.x+c.x)*.5,y:(a.y+c.y)*.5,z:(a.z+c.z)*.5},heading(c,a),Math.atan2(a.y-c.y,dist(a,c)))
      }
    }
    if(!live)return
    this.service=rail.service(d)
    const p=this.circuit.at(this.d)
    Object.assign(this.nose,this.sections[0],p,{length:0,heading:heading(this.circuit.at(this.d-1.5),this.circuit.at(this.d+2.5))})
  }
  /** Where it is backing up to, and how far it has backed up since it last got ahead. */
  private backTo?:number
  private backed=0
  /** How far it can back up, to `range`, before a section gets closer than `margin`
   * to someone. Whoever is that close already may stay so, no closer. */
  private roomBehind(range:number,others:readonly (MovingShape&XYZ)[],margin:(b:MovingShape&XYZ)=>number){
    const near=others.filter(b=>!this.sections.includes(b as Section)&&Math.abs(b.y-this.nose.y)<2.6&&
      this.sections.some(s=>spacing(s,b)<22)).map(b=>({b,pad:margin(b),now:this.sections.map(s=>separation(s,b))}))
    const sections=this.sections.map(s=>({...s}))
    let room=0
    for(let d=.25;d<=range;d+=.25){
      this.pose(this.d-d,sections)
      if(near.some(({b,pad,now})=>sections.some((s,i)=>{
        const gap=separation(s,b)
        return gap<pad&&gap<now[i]-.0015
      })))break
      room=d
    }
    return room
  }
  /** Back up a metre or two to give drivers it is wedged against room to leave,
   * or all of `need` metres and not at all if that doesn't fit. */
  easeBack(bodies:readonly (MovingShape&XYZ)[],taxi:XYZ,people:readonly XYZ[],others:Tram[]=[],need=0,gap=.1){
    if(this.dwell>0||this.backTo!==undefined)return false
    let range=need||Math.min(2,4-this.backed)
    // Don't roll back onto track that is another tram's turn.
    for(const e of this.circuit.shared){
      const past=-this.length-this.circuit.relative(e.to,this.d)
      if(past>=0&&past<range&&this.taken(e,others))range=past
    }
    const back=Math.min(this.roomBehind(range,bodies,b=>b===taxi?.8:gap),this.roomBehind(range,people.map(onFoot),()=>.6))
    if(back<Math.max(.5,need))return false
    this.backTo=this.d-back
    return true
  }
  /** Seconds it still waits for the taxi to drive off after backing up, and
   * where the taxi stood then. It only makes room once for the same spot. */
  private giveWay=0
  private gaveWay?:XYZ
  /** Back up for a taxi that stands so close that neither of the two can go on,
   * just far enough to open the way in front of it. Stay put if that won't do. */
  makeWay(bodies:readonly (MovingShape&XYZ)[],taxi:MovingShape&XYZ,people:readonly XYZ[],others:Tram[]){
    if(this.gaveWay&&dist(taxi,this.gaveWay)<1)return false
    const sections=this.sections.map(s=>({...s})),s=Math.sin(taxi.heading),c=Math.cos(taxi.heading)
    const path=[0,.75,1.5,2.25,3].map(d=>({...taxi,x:taxi.x+s*d,z:taxi.z-c*d}))
    for(let d=.5;d<=6;d+=.5){
      this.pose(this.d-d,sections)
      if(path.some(p=>sections.some(b=>separation(b,p)<.5)))continue
      if(!this.easeBack(bodies,taxi,people,others,d,.3))return false
      this.gaveWay={x:taxi.x,y:taxi.y,z:taxi.z}
      this.giveWay=8
      return true
    }
    return false
  }
  /** Stop backing up as soon as anyone walks or drives up behind. */
  watchBehind(taxi:MovingShape&XYZ,people:readonly XYZ[],cars:readonly (MovingShape&XYZ)[]=[]){
    if(this.backTo===undefined)return
    if(this.roomBehind(.5,[taxi,...people.map(onFoot)],b=>b===taxi?.8:.6)<.5||
      this.giveWay>0&&this.roomBehind(.5,cars,()=>.3)<.5)this.backTo=this.d
  }
  rail():RailPath{
    const {x,y,z}=this.nose,{length,width,speed}=this
    let made:Track|undefined
    return {x,y,z,length,width,speed,stuck:this.stalledTime,track:()=>{
      if(made)return made
      // One that is standing, at a stop or a light, only takes up its own length.
      const n=Math.ceil((length+(speed>.3?40:0))/2)+1
      made={x:new Float32Array(n),z:new Float32Array(n),n}
      for(let i=0;i<n;i++){
        const p=this.circuit.at(this.d-length+i*2)
        made.x[i]=p.x;made.z[i]=p.z
      }
      return made
    }}
  }
  blocked(a:Moving,margin=.3){
    return this.sections.some(b=>spacing(a,b)<16&&overlap(b,a,margin)&&overlap(a,b,margin))
  }
  private plan(clock:number){
    const {circuit:c,d}=this
    const top=this.type==='urbos'?13.25:12.4
    let limit=top
    const all=c.events
    const start=c.firstEvent(Math.max(0,d-12))
    for(let j=0;j<all.length;j++){
      const e=all[(start+j)%all.length]
      const delta=c.relative(e.d,d)
      if(delta>88)break
      if(e.speed!==undefined){
        if(delta>=-11)limit=Math.min(limit,Math.sqrt(e.speed**2+2.4*Math.max(0,delta-2.1)))
        continue
      }
      if(e.stop){
        const gap=delta+Math.min(9.2,this.length*.42)
        if(this.lastHalt===e||gap< -1.45)continue
        if(gap<.54&&this.speed<.88){
          this.dwell=6.8+(this.serial%4)*.55
          this.lastHalt=e;this.halted++
          this.redHold=0
          this.speed=0
          return 0
        }
        if(gap>=-.1)limit=Math.min(limit,Math.sqrt(2.25*Math.max(0,gap)))
      }else if(e.signal!==undefined){
        const phase=lightPhase(clock,e.signal),gap=delta-2.7
        if(gap< -1.1||phase==='green'||(phase==='amber'&&gap<.5*this.speed*this.speed/1.8))continue
        if(gap<1.6)this.redHold=.4
        limit=Math.min(limit,Math.sqrt(3.83*Math.max(0,gap)))
      }
    }
    return limit
  }
  // Reserve the actual sweep through junctions ahead of the leading end.
  // The section boxes alone cannot warn a car about a tram rounding a bend.
  private reserve(){
    const path=this.path
    let last:XYZ=this.nose,n=0
    for(let range=1.1;range<12+this.speed*3.33;range+=1.86){
      const p=this.circuit.at(this.d+range)
      const direction=heading(last,p)
      const next=path[n]??{x:0,y:0,z:0,range,direction}
      next.x=p.x;next.y=p.y;next.z=p.z;next.direction=direction
      path[n++]=next;last=next
    }
    path.length=n
  }
  private approach(a:Moving,v:number){
    // A stopped or slow vehicle may leave its rear in the swept path.
    // Check on the actual curve instead of extrapolating the tangent.
    if(Math.abs(a.y-this.nose.y)>3.8||spacing(this.nose,a)>55)return v
    const c=Math.cos(a.heading),s=Math.sin(a.heading)
    const x=(a.x-this.nose.x)*Math.sin(this.nose.heading)-(a.z-this.nose.z)*Math.cos(this.nose.heading)
    if(x<0)return v
    for(const p of this.path){
      const dx=a.x-p.x,dz=a.z-p.z
      const ahead=dx*s-dz*c
      if(Math.abs(ahead)>lengthOf(a)*.5+1.62||Math.abs(dx*c+dz*s)>widthOf(a)*.5+1.55)continue
      const angle=Math.cos(p.direction-a.heading)
      if(angle>.73&&a.speed>.42)continue
      if(a.speed>4.7&&p.range>2+this.speed*this.speed/3.6&&
        ahead+a.speed*p.range/Math.max(2,this.speed)>lengthOf(a)*.5+2.1)continue
      return Math.min(v,Math.sqrt(Math.max(0,p.range-1.69)*2.93))
    }
    return v
  }
  // A tram can sweep a lane well after the leading cab clears it.
  // Predict articulated poses on the track for cars merging alongside.
  private swept(a:Agent,v:number){
    if(!a.route||!this.forecasts.length)return v
    const pace=Math.max(a.speed,Math.min(v,2.6))
    let last:XYZ=a
    for(let i=0;i<forecastTimes.length;i++){
      const distance=pace*forecastTimes[i]
      const p=a.route.target(distance)
      const h=heading(last,p)
      last=p
      for(const b of this.forecasts[i]){
        if(Math.abs(p.x-b.x)>12||Math.abs(p.z-b.z)>12||Math.abs(p.y-b.y)>2.6)continue
        if(separation({...p,type:a.type,heading:h},b)>.31)continue
        // Braking while already crossing can leave the car on the track.
        if(separation(a,b)<.16)return v
        const lead=(a.x-this.nose.x)*Math.sin(this.nose.heading)-(a.z-this.nose.z)*Math.cos(this.nose.heading)
        if(lead>lengthOf(a)*.5&&Math.cos(a.heading-this.nose.heading)>.73)return v
        return Math.min(v,Math.sqrt(5.25*Math.max(0,distance-2.76)))
      }
    }
    return v
  }
  private ahead:Section[][]=[]
  private sampledAt=NaN
  // Cars alongside the tram need room for one trailing section
  // to straighten when it pulls away. Test the actual turning envelope
  // against where the car could stop after one more planning interval.
  swingBlocked(a:Agent){
    if(!a.route)return false
    const tail=this.sections[this.sections.length-1]
    if(Math.abs(a.y-tail.y)>2.6||spacing(a,tail)>14||Math.cos(a.heading-tail.heading)<.7||
       Math.abs(Math.sin(this.sections[0].heading-tail.heading))<.08)return false
    if(this.sampledAt!==this.d){
      this.sampledAt=this.d
      for(let i=0;i<12;i++){
        const pose=this.ahead[i]??=this.sections.map(p=>({...p}))
        this.pose(this.d+(i+1)*tail.length/12,pose)
      }
    }
    const span=a.type===4?3.7:1.9
    const d=.27+a.speed*.12+a.speed*a.speed/9.7
    const f=a.route.target(d+span),r=a.route.target(d-span),m=a.route.target(d)
    const q={type:a.type,x:m.x*.52+(r.x+f.x)*.24,z:m.z*.52+(r.z+f.z)*.24,
      y:m.y,heading:heading(r,f)}
    for(const pose of this.ahead){
      const b=pose[pose.length-1],gap=separation(q,b)
      if(gap<.19&&gap<separation(a,b)-.001)return true
    }
    return false
  }
  private scratch?:Section[]
  private poseAt(step:number){
    let types=poses.get(this.circuit)
    if(!types)poses.set(this.circuit,types={})
    const known=types[this.type]??=new Map<number,Float32Array>()
    let pose=known.get(step)
    if(!pose){
      const sections=this.scratch??=this.sections.map(p=>({...p}))
      this.pose(step*.5,sections)
      known.set(step,pose=Float32Array.from(sections.flatMap(b=>[b.x,b.z,b.heading])))
    }
    return pose
  }
  /** Go through where the sections are about to be, until `check` says stop. Each one
   * counts as far as the leading cab has come, plus a few metres. Beyond that the
   * approaching tram has its own rules for traffic. */
  private coming(check:(pose:Float32Array,i:number,section:Section)=>boolean){
    const first=Math.ceil(this.d*2),{sections}=this
    let from=0,behind=4+sections[0].length
    for(let q=0;from<sections.length;q++){
      while(q>behind*2){
        if(++from===sections.length)return false
        behind+=sections[from].length
      }
      const pose=this.poseAt(first+q)
      for(let i=from;i<sections.length;i++)if(check(pose,i,sections[i]))return true
    }
    return false
  }
  /** How far a driver beside the tram can go, up to `range`, before standing where
   * a later section still has to swing on its way round the bend. The tram would
   * have to stop for that driver, who is waiting for the tram to pass. */
  sweepRoom(a:Agent,range:number){
    const [lead]=this.sections,tail=this.sections[this.sections.length-1],own=lengthOf(a)*.5
    if(!a.route||Math.abs(a.y-this.nose.y)>2.6||!this.sections.some(b=>spacing(a,b)<range+own+6)||
       Math.abs(Math.sin(lead.heading-tail.heading))<.03&&Math.abs(Math.sin(lead.heading-this.nose.heading))<.03)return Infinity
    const swept:{x:number;z:number;y:number;heading:number;width:number;length:number}[]=this.sections.filter(b=>spacing(a,b)<range+own+b.length*.5+1)
    this.coming((pose,i,b)=>{
      const x=pose[i*3],z=pose[i*3+1],{width,length}=b
      if((x-a.x)**2+(z-a.z)**2<(range+own+length*.5+1)**2)swept.push({x,z,y:a.y,heading:pose[i*3+2],width,length})
      return false
    })
    const span=a.type===4?3.7:1.9
    for(let d=0;d<=range&&swept.length;d+=.5){
      const f=a.route.target(d+span),r=a.route.target(d-span),m=a.route.target(d)
      const q={type:a.type,x:m.x*.52+(r.x+f.x)*.24,z:m.z*.52+(r.z+f.z)*.24,y:m.y,heading:heading(r,f)}
      // Whoever is standing in it already only gets out by driving on.
      if(swept.some(b=>(q.x-b.x)**2+(q.z-b.z)**2<(own+b.length*.5+1)**2&&separation(q,b)<.2))return d?Math.max(0,d-.6):Infinity
    }
    return Infinity
  }
  /** Whether it would wait for a vehicle left standing here. */
  waitsFor(p:MovingShape&XYZ){
    const still=Object.assign({},p,{speed:0,vx:0,vz:0}) as Moving
    return this.approach(still,99)<99||following(this.nose,still,9,false)<1
  }
  /** Whether the rest of the tram still passes within `margin` of a vehicle standing here. */
  sweeps(p:MovingShape&XYZ,margin:number){
    return this.sections.some(b=>separation(p,b)<margin)||this.coming((pose,i,{width,length})=>{
      const x=pose[i*3],z=pose[i*3+1]
      return (x-p.x)**2+(z-p.z)**2<(length+14)**2*.25+8&&separation(p,{x,z,y:p.y,heading:pose[i*3+2],width,length})<margin
    })
  }
  crossing(a:Agent,v:number){
    if(!a.route||Math.abs(a.y-this.nose.y)>3.7||spacing(this.nose,a)>56)return v
    if(this.swingBlocked(a))return 0
    const room=this.sweepRoom(a,Math.min(16,2.5+a.speed*a.speed/7))
    if(room<.1)return 0
    v=Math.min(v,Math.sqrt(5.2*room))
    // A saloon or the tail can be across a side street long after the
    // leading cab has cleared it. Use the car's own planned turn here.
    const braking=Math.min(31,5+a.speed*a.speed/8.6)
    let last:XYZ=a
    // Nothing further off than this can be on the way.
    if(this.sections.some(b=>spacing(a,b)<braking+20))for(let d=1.62;d<braking;d+=1.62){
      const p=a.route.target(d)
      const angle=heading(last,p)
      last=p
      let q:TramCar|undefined
      for(const b of this.sections){
        if(Math.abs(p.x-b.x)>12||Math.abs(p.z-b.z)>12)continue
        q??={x:p.x,y:p.y,z:p.z,heading:angle,speed:a.speed,type:a.type,parked:false,vx:a.vx,vz:a.vz}
        if(overlap(q,b,.19)&&overlap(b,q,.19)){
          // A car may need to slow both for the present section and
          // an articulated tail that has yet to swing into the lane.
          const now=Math.min(v,Math.sqrt(Math.max(0,d-2.61)*5.58))
          if(now>0&&this.speed>=.38&&b!==this.sections[0]&&Math.cos(angle-b.heading)>.7){
            return this.swept(a,now)
          }
          return now
        }
      }
    }
    if(this.speed<.38)return v
    v=this.swept(a,v)
    const half=lengthOf(a)*.5
    // Keep the crossing clear if it is too late to pass the approaching
    // tram. Once across the stop line, let the vehicle leave the track.
    const limit=Math.min(36,8+3.12*a.speed)+half
    let prev:XYZ=a
    for(let q=1.56;q<limit;q+=1.56){
      const point=a.route.target(q)
      for(const p of this.path){
        const x=p.x-point.x,z=p.z-point.z
        if(x*x+z*z>5.96||Math.abs(p.y-point.y)>2.95)continue
        if(Math.abs(Math.cos(p.direction-heading(prev,point)))>.84)continue
        const gap=q-half-.82
        if(gap<-.02)return v
        const time=(q+half+2.16)/Math.max(2.55,a.speed)
        if((p.range-1.82)/(this.speed+1.08)>time+.41)continue
        return Math.min(v,Math.sqrt(5.42*Math.max(0,gap-1.73)))
      }
      prev=point
    }
    return v
  }
  brakingFor(a:TramCar){
    if(this.speed<1||spacing(a,this.nose)>55)return false
    return following(this.nose,a,this.approach(a,this.speed),false)<this.speed-.7
  }
  /** How far it is to the tram in front on the same track. */
  private tailAhead=Infinity
  // The stretches it is on or has asked for, and who asked first.
  private claims=new Map<Stretch,number>()
  private static asked=0
  /** Whether some part of the tram is on this stretch of its line. */
  private over(e:Stretch){
    const {circuit:c,d}=this
    return c.relative(e.from,d)<0&&c.relative(e.to,d)>-this.length
  }
  /** Who has to clear a stretch before this tram can go there. */
  private before(e:Stretch,others:Tram[]){
    const turn=this.claims.get(e)??Infinity
    return others.filter(t=>t!==this&&t.circuit===e.other.line&&(t.over(e.other)||(t.claims.get(e.other)??Infinity)<turn))
  }
  private taken(e:Stretch,others:Tram[]){return this.before(e,others).length>0}
  /** Whether it stands somewhere that only a tram on another track may use now. */
  trespasses(others:Tram[]){
    return this.circuit.shared.some(e=>this.over(e)&&this.taken(e,others))
  }
  /** Wait before a stretch that trams on two tracks can't use at once. Turns go
   * by who asked first. A tram asks for every stretch it would still be standing
   * on while waiting for the next, all at the same time. So it only ever waits
   * for trams that asked before it, and they can't all be waiting for each other. */
  private takeTurns(others:Tram[],v:number){
    const {circuit:c,d,length,claims}=this
    const gap=(e:Stretch)=>c.relative(e.from,d)
    let inside=false
    for(const e of claims.keys()){
      if(c.relative(e.to,d)<=-length)claims.delete(e)
      else if(this.over(e))inside=true
    }
    // Held up before getting there: let the others go first.
    const idle=!inside&&this.speed<.1&&(v<.3||this.dwell>0)
    if(idle)claims.clear()
    const reach=3+this.speed*.5+this.speed*this.speed/2.4
    const ahead:Stretch[]=[]
    for(const e of c.shared){
      if(this.over(e)){if(!claims.has(e))claims.set(e,++Tram.asked)}
      else if(gap(e)>=0&&gap(e)<reach+150)ahead.push(e)
    }
    if(idle)return v
    ahead.sort((a,b)=>gap(a)-gap(b))
    let end=-Infinity
    for(const e of claims.keys())end=Math.max(end,c.relative(e.to,d))
    let turn=0
    for(const e of ahead){
      if(gap(e)>reach&&gap(e)-end>length+2)break
      end=Math.max(end,c.relative(e.to,d))
      if(claims.has(e))continue
      // Whoever is in front on the same track goes first.
      if(this.tailAhead<gap(e)&&!claims.size)break
      turn||=++Tram.asked
      let since=turn
      // Someone behind on the same track may have asked already. They can't pass.
      for(const t of others)if(t!==this)for(const [f,asked] of t.claims)
        if(asked<since&&f.other.line===e.other.line&&f.other.from<=e.other.to&&f.other.to>=e.other.from&&t.circuit.relative(f.from,t.d)>gap(e))since=asked
      claims.set(e,since)
    }
    const asked=ahead.filter(e=>claims.has(e))
    for(const e of asked){
      if(gap(e)>reach)break
      const [other]=this.before(e,others)
      if(!other)continue
      // Go first if whoever asked earlier is standing some way off, and nothing
      // else is in the way either.
      const earlier=asked.flatMap(f=>this.before(f,others).map(t=>({t,f})))
      if(earlier.every(({t,f})=>t.speed<.5&&!t.over(f.other)&&t.circuit.relative(f.other.from,t.d)>6)){
        const first=Math.min(...earlier.map(({t,f})=>t.claims.get(f.other)!))-.001
        for(const f of asked)claims.set(f,Math.min(claims.get(f)!,first))
        break
      }
      this.heldBy=other.sections[0]
      return Math.min(v,Math.sqrt(2.4*Math.max(0,gap(e)-.5)))
    }
    return v
  }
  /** Keep behind a tram whose last section is on the track ahead. */
  private trail(b:Tram,v:number){
    if(spacing(this.nose,b.nose)>125)return v
    let gap=Infinity
    if(b.circuit===this.circuit){
      const d=this.circuit.relative(b.d,this.d)
      if(d>0)gap=d-b.length
    }else{
      const tail=b.circuit.at(b.d-b.length),h=b.sections[b.sections.length-1].heading
      let best=.9
      const near=(p:XYZ,range:number,direction:number)=>{
        if(Math.abs(p.y-tail.y)>2.6||Math.cos(direction-h)<.7)return
        const x=tail.x-p.x,z=tail.z-p.z
        const along=x*Math.sin(direction)-z*Math.cos(direction),lat=Math.abs(x*Math.cos(direction)+z*Math.sin(direction))
        if(Math.abs(along)<1.1&&lat<best){best=lat;gap=range+along}
      }
      near(this.nose,0,this.nose.heading)
      for(const p of this.path)near(p,p.range,p.direction)
    }
    this.tailAhead=Math.min(this.tailAhead,gap)
    const safe=Math.sqrt(.6*b.speed*b.speed+2.4*Math.max(0,gap-2.2))
    if(safe>=v)return v
    if(safe<.2)this.heldBy=b.sections[b.sections.length-1]
    return safe
  }
  private check(roadUsers:TramCar[],player:Driver,other:Tram[],limit:number){
    this.reserve()
    if(this.speed>.27&&roadUsers.some(a=>!a.parked&&spacing(a,this.nose)<64)){
      for(let i=0;i<forecastTimes.length;i++){
        const positions=this.forecasts[i]??=this.sections.map(p=>({...p}))
        this.pose(this.d+this.speed*forecastTimes[i],positions)
      }
    }else this.forecasts.length=0
    let v=following(this.nose,player,this.approach(player,limit),false)
    this.heldBy=undefined
    for(const car of roadUsers){
      if(car.parked)continue
      const free=v
      v=following(this.nose,car,this.approach(car,v),false)
      if(v<.2&&v<free)this.heldBy=car
    }
    this.tailAhead=Infinity
    for(const tram of other){
      if(tram===this)continue
      v=this.trail(tram,v)
    }
    v=this.standClear(player,v)
    for(const car of roadUsers)if(!car.parked)v=this.standClear(car,v)
    return this.takeTurns(other,v)
  }
  /** Stop for someone standing where a section is about to swing, while there
   * is still space for them to get out. */
  private standClear(a:Driver|TramCar,v:number){
    if(v<=0||Math.abs(a.speed)>1.5||Math.abs(a.y-this.nose.y)>2.6)return v
    const reach=2+this.speed*this.speed/2.6,own=lengthOf(a)*.5
    if(!this.sections.some(b=>spacing(a,b)<reach+own+b.length*.5+1))return v
    // Poses are kept for every half metre of track.
    const first=Math.ceil(this.d*2)
    let clear=-1
    for(let q=0;q<=reach*2;q++){
      const pose=this.poseAt(first+q)
      let gap=1
      for(let i=0;i<this.sections.length;i++){
        const {width,length}=this.sections[i],x=pose[i*3],z=pose[i*3+1]
        if((x-a.x)**2+(z-a.z)**2<(own+length*.5+2.5)**2)
          gap=Math.min(gap,separation(a,{x,z,y:a.y,heading:pose[i*3+2],width,length}))
      }
      // Once it touches, nothing but that driver moving will help.
      if(gap<.03){
        if(q===0)return v
        const stop=clear<0?0:(first+Math.min(clear,q-2))*.5-this.d
        this.heldBy=a
        return Math.min(v,Math.sqrt(2.6*Math.max(0,stop)))
      }
      if(gap>.2)clear=q
    }
    return v
  }
  /** Whether the section clears the standing taxi after a few millimetres of
   * closing in, so that going on is what gives it room. */
  private opensUp(i:number,taxi:Driver,gap:number){
    const sections=this.sections.map(s=>({...s}))
    let room=gap
    for(let d=.1;d<=1.01;d+=.1){
      this.pose(this.d+d,sections)
      room=separation(sections[i],taxi)
      if(room<.004)return false
    }
    return room>.2
  }
  // Last-resort stop if traffic cuts into a moving section's path between
  // planning ticks. A moving taxi remains a dynamic contact in the physics world.
  private tailBlocked(roadUsers:readonly (TramCar|Section)[],player:Driver){
    const taxi=Math.abs(player.speed)<1.5?player:undefined
    const touches=(car:Driver|TramCar|Section)=>{
      const reach=this.length+13
      if(Math.abs(car.x-this.nose.x)>reach||Math.abs(car.z-this.nose.z)>reach)return false
      for(let i=0;i<this.sections.length;i++){
        const b=this.sections[i]
        if(Math.abs(car.x-b.x)>13||Math.abs(car.z-b.z)>13||Math.abs(car.y-b.y)>2.6)continue
        const gap=separation(b,car)
        if(gap<.018&&gap<separation(this.previous[i],car)-1e-5&&!(car===player&&this.opensUp(i,player,gap))){
          this.heldBy=car
          return true
        }
      }
      return false
    }
    return !!taxi&&touches(taxi)||roadUsers.some(touches)
  }
  start(roadUsers:TramCar[],player:Driver,clock:number,others:Tram[]){
    this.speed=7+1.5*(this.serial%3)
    this.speed=Math.min(this.speed,this.check(roadUsers,player,others,this.plan(clock)))
    this.pose()
  }
  update(dt:number,clock:number,roadUsers:TramCar[],player:Driver,others:Tram[]){
    this.delay-=dt
    this.dwell=Math.max(0,this.dwell-dt)
    this.redHold=Math.max(0,this.redHold-dt)
    if(this.dwell>.01){
      this.speed=0;this.brake=true;this.delay=0
    }else if(this.backTo!==undefined){
      const prior=this.d
      this.speed=-.6;this.delay=0;this.brake=false
      for(let i=0;i<this.sections.length;i++)Object.assign(this.previous[i],this.sections[i])
      this.d=Math.max(this.backTo,this.d-.6*dt)
      this.pose()
      const touching=this.tailBlocked(roadUsers,player)||others.some(t=>t!==this&&this.tailBlocked(t.sections,player))
      if(touching)this.d=prior
      this.backed+=prior-this.d
      if(touching||this.d<=this.backTo){
        this.backTo=undefined
        this.speed=this.target=0
        if(this.d<0)this.d+=this.circuit.length
        this.pose()
      }
    }else if(this.giveWay>0){
      this.speed=this.target=this.delay=0;this.brake=true
      const near=this.sections.some(b=>spacing(b,player)<b.length*.5+4)
      this.giveWay=near?this.giveWay-dt:0
    }else{
      if(this.delay<=0){
        this.target=this.check(roadUsers,player,others,this.plan(clock))
        this.delay=.078
      }
      const change=this.target-this.speed
      const decel=change< -2.4?2.6:1.43
      this.brake=change<-.14||this.target<.15
      this.speed+=clamp(change,-dt*decel,dt*(this.type==='tatra'?1.08:1.19))
      const prior=this.d
      if(dt>0&&this.speed>0){
        for(let i=0;i<this.sections.length;i++)Object.assign(this.previous[i],this.sections[i])
      }
      this.d+=this.speed*dt
      this.backed=Math.max(0,this.backed-this.speed*dt)
      if(this.d>=this.circuit.length)this.d-=this.circuit.length
      this.pose()
      if(dt>0&&this.speed>0&&(this.tailBlocked(roadUsers,player)||others.some(t=>t!==this&&this.tailBlocked(t.sections,player)))){
        this.d=prior;this.speed=this.target=this.delay=0;this.brake=true
        this.pose()
      }
    }
    const open=this.dwell>1.12&&this.dwell<6.51+.55*(this.serial%4)
    this.doors=clamp(this.doors+(open?dt:-dt)*1.29)
    this.stalledTime=this.speed>.14||this.redHold>0||this.dwell>0?0:this.stalledTime+dt
  }
}

export class TramService {
  vehicles:Tram[]=[]
  sections:Section[]=[]
  density=1
  private serial=0
  private rng=random(567374)
  private due=0
  private first=true
  private laneConflicts=new WeakMap<Road,Map<number,boolean>>()
  constructor(public network:TramNetwork){}
  /** Where each tram stands and is about to go, for drivers about to enter a crossing. */
  paths(){return this.vehicles.map(t=>t.rail())}
  clear(){
    this.vehicles.length=0;this.sections.length=0
  }
  reset(s:Driver,cars:TramCar[],density=1){
    this.clear();this.serial=0
    this.due=0;this.rng=random(567374);this.density=density;this.first=true
    this.update(0,s,cars,0)
  }
  private spawn(s:Driver,cars:TramCar[],clock:number){
    const max=Math.min(6,Math.round(this.density*4))
    if(this.vehicles.length>=max)return
    const options:Array<{p:XYZ;dist:number;circuit:Circuit;d:number;sort:number}>=[]
    for(const {circuit,d} of this.network.seeds.within(s.x,s.z,435)){
      const p=circuit.at(d),distance=dist(p,s)
      if(distance<(this.first?36:209)||distance>428)continue
      const front=Math.sin(s.heading)*(p.x-s.x)-Math.cos(s.heading)*(p.z-s.z)
      options.push({p,circuit,d,dist:distance,sort:distance+this.rng()*39+(front<8?128:0)})
    }
    options.sort((a,b)=>a.sort-b.sort)
    for(const {p,circuit,d} of options){
      if(this.vehicles.length>=max)break
      if(this.vehicles.some(a=>a.sections.some(b=>dist(b,p)<(a.circuit===circuit?181:142))))continue
      const type:Type=this.serial%3===0?'urbos':'tatra'
      const t=new Tram(this.serial+1,type,circuit,d)
      if(t.blocked(s,6)||cars.some(a=>t.blocked(a,1.25)||a.speed>3&&spacing(a,p)<46&&
        t.blocked({...a,x:a.x+a.vx*1.52,z:a.z+a.vz*1.52},1.57)))continue
      if(t.sections.some(b=>Math.abs(b.pitch)>.13||dist(s,b)<19)||t.trespasses(this.vehicles))continue
      this.vehicles.push(t);this.serial++
      t.start(cars,s,clock,this.vehicles)
    }
  }
  update(dt:number,s:Driver,cars:TramCar[],clock:number){
    this.due-=dt
    if(this.due<=0){
      this.vehicles=this.vehicles.filter(t=>dist(s,t.sections[0])<538&&(t.stalledTime<37||dist(s,t.sections[0])<91))
      this.spawn(s,cars,clock)
      this.due=1.23;this.first=false
      this.sections.length=0
      for(const t of this.vehicles)this.sections.push(...t.sections)
    }
    for(const tram of this.vehicles)tram.update(dt,clock,cars,s,this.vehicles)
  }
  private opposing(road:Road,rev:boolean,lane:number){
    if(road.bridge||road.tunnel||road.length<10)return false
    let cache=this.laneConflicts.get(road)
    if(!cache)this.laneConflicts.set(road,cache=new Map())
    const key=rev?-lane-1:lane
    const result=cache.get(key)
    if(result!==undefined)return result
    const offset=laneOffset(road,rev,lane)*(rev?-1:1)
    let conflict=0
    for(const seg of road.segments){
      const n=Math.max(1,Math.ceil(seg.length/4.7))
      const h=seg.angle+(rev?Math.PI:0)
      for(let k=0;k<n;k++){
        const p=onSeg(seg,(k+.5)/n,offset)
        let danger=false
        for(const e of this.network.edges.at(p.x,p.z)){
          if(!(e.flags&2)||seg.elevated&&Math.abs(e.a.y-seg.ya)>3||railDist(e,p)>2.23**2)continue
          if(Math.cos(h-heading(e.a,e.b))<-.953){danger=true;break}
        }
        conflict=danger?conflict+seg.length/n:0
        if(conflict>8){cache.set(key,true);return true}
      }
    }
    cache.set(key,false)
    return false
  }
  occupied(a:Agent,margin=.75){
    if(this.vehicles.some(t=>t.blocked(a,margin)||t.brakingFor(a)))return true
    if(!a.route)return false
    // Map-derived road widths sometimes put the outer lane on an opposing
    // reservation. Reject that lane only when it runs along the opposing
    // track for more than one sample, leaving genuine crossings usable.
    for(const {path} of a.route.line)if(this.opposing(path.seg.road,path.rev,a.route.lane))return true
    if(!this.vehicles.length)return false
    let prev:XYZ=a
    for(let d=4.2;d<=18;d+=4.55){
      const p=a.route.target(d)
      if(dist(p,prev)<1.2)break
      const h=heading(prev,p)
      prev=p
      if(this.vehicles.some(t=>t.blocked({...a,x:p.x,z:p.z,y:p.y,heading:h},.72)))return true
    }
    return false
  }
  /** When vehicles have stopped on a curved crossing, a tangent projection
   * can see a conflict between two parallel lanes which are actually diverging.
   * Let the car pull away at walking speed if its actual swept volume is clear.
   * Moving trams keep their normal priority at all times. */
  private canEase(a:Agent){
    if(!a.route)return false
    let clear=false
    const span=a.type===4?3.7:1.9
    for(const b of this.sections){
      if(Math.abs(a.y-b.y)>2.5||Math.abs(a.x-b.x)>22||Math.abs(a.z-b.z)>22)continue
      if(b.speed>.08)return false
      const gap=separation(a,b)
      for(let i=1;i<=10;i++){
        const d=i*.315,front=a.route.target(d+span),back=a.route.target(d-span),p=a.route.target(d)
        const next=separation({x:p.x*.52+(front.x+back.x)*.24,z:p.z*.52+(front.z+back.z)*.24,
          y:p.y,heading:heading(back,front),type:a.type},b)
        if(next<.23&&next<gap+.003)return false
      }
      clear=true
    }
    return clear
  }
  private easing=new WeakSet<Agent>()
  safeSpeed(a:Agent,target:number){
    const wanted=target
    for(const b of this.sections){
      if(target<=0)break
      target=following(a,b,target,true)
    }
    if(target>.03)for(const t of this.vehicles)target=t.crossing(a,target)
    if(target<.25&&wanted>target&&(a.stuck>1.35||this.easing.has(a))&&this.canEase(a)&&!this.vehicles.some(t=>t.swingBlocked(a)||t.sweepRoom(a,1.5)<.8)){
      this.easing.add(a)
      return Math.min(wanted,1.55)
    }
    if(target>.25)this.easing.delete(a)
    return target
  }
  colliders(x:number,z:number,r:number,out:Collider[]){
    for(const t of this.vehicles){
      const mass=t.type==='urbos'?47000:22750
      for(const b of t.sections){
        if(Math.abs(b.x-x)>r+6||Math.abs(b.z-z)>r+6)continue
        out.push({kind:'box',id:b.id,x:b.x,y:b.y+.104,z:b.z,heading:b.heading,width:b.width-.043,
          length:b.length-.088,height:3.02,mass,vx:b.vx,vz:b.vz,spin:0})
      }
    }
  }
}
