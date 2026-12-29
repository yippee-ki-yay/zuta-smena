import {cab} from './cars/shape'
import type {Agent} from './traffic'
import type {Collider,VehicleState} from './physics'
import {fleetDimensions} from './fleet'
import {to,type XYZ} from './geo'
import type {Thrown} from './traffic/tumble'
import type {TramService} from './trams/service'

interface Box {
  x:number;z:number;c:number;s:number;w:number;l:number
}
const times=[0,.14,.31,.51,.74,1,1.31,1.66,2.05,2.47,2.92]
export interface Pedestrian extends XYZ { heading:number;pace:number;crossing:boolean;/** Knocked down by the taxi. */ fall?:Thrown }
const empty=():Box=>({x:0,z:0,c:0,s:0,w:0,l:0})
const geometry=(a:Agent|VehicleState)=>'type'in a?fleetDimensions[a.type]:{width:1.56+cab.wider,length:3.49+cab.longer}
function footprint(p:Box,x:number,z:number,dx:number,dz:number,w:number,l:number){
  const d=Math.sqrt(dx*dx+dz*dz)||1
  p.x=x;p.z=z;p.c=-dz/d;p.s=dx/d;p.l=l*.5;p.w=w*.5
}
function overlap(p:Box,q:Box,pad:number){
  const x=q.x-p.x,z=q.z-p.z
  if(Math.abs(x)>p.l+q.l+1||Math.abs(z)>p.l+q.l+1)return false
  const c=Math.abs(p.c*q.c+p.s*q.s),s=Math.abs(p.c*q.s-p.s*q.c)
  return Math.abs(x*p.c+z*p.s)<p.w+q.w*c+q.l*s+pad&&
    Math.abs(x*p.s-z*p.c)<p.l+q.l*c+q.w*s+pad&&
    Math.abs(x*q.c+z*q.s)<q.w+p.w*c+p.l*s+pad&&
    Math.abs(x*q.s-z*q.c)<q.l+p.l*c+p.w*s+pad
}
interface Plan {actor:Agent|VehicleState;where:Box[];inside:boolean;goal:number;rate:number;limit:number}
const samples=Array.from({length:3},()=>({x:0,z:0,y:0,elevated:false}))
function fill(plan:Plan,a:Agent|VehicleState,goal:number){
  const course='route'in a?a.route:null
  plan.actor=a
  const {length:l,width:w}=geometry(a)
  plan.inside=!!(course&&(course.line[course.current+1].path.seg.road.bits&8))
  plan.goal=goal
  // Use a modest launch speed to arbitrate two vehicles waiting at the
  // same junction. Stationary obstacles and the player never move for us.
  const speed=course?Math.max(.03,a.speed,Math.min(goal,2.45)):a.speed
  plan.rate=speed
  const dx=Math.sin(a.heading),dz=-Math.cos(a.heading)
  const span=l>7?3.7:1.9
  footprint(plan.where[0],a.x,a.z,dx,dz,w,l)
  for(let i=1;i<times.length;i++){
    const t=times[i],p=plan.where[i]
    if(!course){
      footprint(p,a.x+t*a.vx,a.z+t*a.vz,dx,dz,w,l)
      continue
    }
    const d=t*speed
    const back=course.target(d-span,samples[0]),front=course.target(d+span,samples[1]),mid=course.target(d,samples[2])
    footprint(p,mid.x*.52+(back.x+front.x)*.24,mid.z*.52+(back.z+front.z)*.24,front.x-back.x,front.z-back.z,w,l)
  }
}
function speedAt(a:Plan,time:number){
  const d=a.rate*time-.71
  if(d<.4)return 0
  return Math.min(d*.9,Math.sqrt(6.6*d))
}
function crosswalk(a:Plan,person:Pedestrian){
  const p=a.where[0],x=person.x-p.x,z=person.z-p.z
  if(a.goal<=0||Math.abs(person.y-a.actor.y)>2.4||x*x+z*z>46*46||x*p.s-z*p.c<0)return
  const vx=Math.sin(person.heading)*person.pace,vz=-Math.cos(person.heading)*person.pace
  for(let i=1;i<times.length;i++){
    const q=a.where[i],t=times[i]
    const dx=person.x+vx*t-q.x,dz=person.z+vz*t-q.z
    // Include a little uncertainty in a pedestrian's pace. The front
    // margin covers the distance between consecutive forecast samples.
    if(Math.abs(dx*q.c+dz*q.s)>q.w+.68+.16*t||
       Math.abs(dx*q.s-dz*q.c)>q.l+.85+(t-times[i-1])*a.rate*.5)continue
    const gap=a.rate*t-2.3
    a.goal=Math.min(a.goal,gap<.22?0:Math.sqrt(5.65*gap))
    break
  }
}
// A one-way residential street can cross both lanes of a collector.
// Its first conflict is well before the map node. Reserve enough room
// on the near side, and keep priority stable even as both slow down.
function crossPriority(a:Plan,b:Plan){
  const ax=a.actor,bx=b.actor
  if(!('route'in ax)||!ax.route||!('route'in bx)||!bx.route)return
  const minor=ax.route,major=bx.route
  const street=minor.line[minor.current+1].path.seg.road,road=major.line[major.current+1].path.seg.road
  if(!street.one||street.lanes!==1||street.idx!==2||road.one||road.lanes!==2||road.idx<4)return
  // Only straight-through vehicles at the same unsignalised four-way
  // junction. Turns, parallel streets and signal queues use normal sweeps.
  for(let i=Math.max(1,minor.current-1);i+1<minor.line.length;i++){
    const p=minor.line[i],d=p.d-minor.s
    if(d>24)break
    if(d< -a.where[0].l-road.width*.5||p.path.seg.road!==street||minor.line[i+1].path.seg.road!==street)continue
    const node=to(p.path)
    if(node.links.length!==4||node.signal&5)continue
    for(let j=Math.max(1,major.current-1);j+1<major.line.length;j++){
      const q=major.line[j],dist=q.d-major.s-b.where[0].l-street.width*.5
      if(dist>2.6*Math.max(2.45,bx.speed))break
      if(dist< -2*b.where[0].l-street.width)continue
      if(to(q.path)!==node||q.path.seg.road!==road||major.line[j+1].path.seg.road!==road||
         Math.abs(p.path.seg.dx*q.path.seg.dx+p.path.seg.dz*q.path.seg.dz)>.4)continue
      const stop=d-a.where[0].l-road.width*.5-.8
      // When normal braking can no longer hold the side-street driver
      // behind the line, let that driver clear the junction first.
      if(stop+1.1<ax.speed*ax.speed/9.7&&dist>-.3){
        b.limit=Math.min(b.limit,Math.sqrt(6.6*Math.max(0,dist-.8)))
        return a
      }
      if(stop> -1.1)a.limit=Math.min(a.limit,Math.sqrt(6.6*Math.max(0,stop)))
      return b
    }
  }
}
function constrain(a:Plan,b:Plan){
  const ax=a.actor,bx=b.actor
  if(Math.abs(ax.y-bx.y)>2.5)return
  const dx=bx.x-ax.x,dz=bx.z-ax.z
  const r=12+(Math.abs(a.rate)+Math.abs(b.rate))*2.95
  if(Math.abs(dx)>r||Math.abs(dz)>r)return
  const p=a.where[0],q=b.where[0]
  const front=dx*p.s-dz*p.c,other=dz*q.c-dx*q.s
  if(front<-.75&&other<-.75)return
  const parallel=p.s*q.s+p.c*q.c
  const reservedA=!('route'in ax&&ax.route),reservedB=!('route'in bx&&bx.route)
  if(reservedA&&reservedB)return
  const priority=Math.abs(parallel)<.56&&!reservedA&&!reservedB?crossPriority(a,b)??crossPriority(b,a):undefined
  const hasPriority=priority?priority===a:reservedA||(!reservedB&&(
    parallel>.75?(Math.abs(front-other)>1?front<other:ax.id<bx.id):
    other<0?false:front<0?true:
    a.inside!==b.inside?a.inside:
    Math.abs(ax.speed-bx.speed)>2.2?ax.speed>bx.speed:ax.id<bx.id))
  const yieldTo=hasPriority?a:b,wait=hasPriority?b:a
  if(wait.goal<=0||wait.rate<.1)return
  for(let i=1;i<times.length;i++){
    if(!overlap(wait.where[i],yieldTo.where[i],.21+times[i]*.055))continue
    const gap=times[i-1]
    const moving=parallel>.56?Math.max(0,yieldTo.actor.speed*parallel):0
    const lead=hasPriority?other:front
    const need=p.l+q.l+1+.28*wait.rate
    if(parallel>.68&&lead<need){
      // Side-by-side at a taper. Matching the leader's speed would keep
      // us alongside until the lanes converge. Open a full car-length gap
      // before the predicted contact, then accelerate into the space.
      wait.goal=Math.min(wait.goal,Math.max(0,moving-(need-lead)/Math.max(.76,times[i])))
    }else wait.goal=Math.min(wait.goal,Math.max(0,moving-.45,speedAt(wait,gap)))
    break
  }
}

/** An entrant can judge the simulated traffic on its planned paths.
 * Give the player extra clearance while they have the right of way,
 * including when they've stopped on the ring for a tram to pass. */
function giveWay(entry:Plan,q:Plan){
  const a=entry.actor
  if(!('route'in a)||!a.route||entry.inside||entry.goal<=0)return
  const r=a.route
  for(let i=r.current+1;i+1<r.line.length;i++){
    const node=r.line[i],d=node.d-r.s
    if(d>46)break
    const arc=r.line[i+1].path.seg.road
    if(!(arc.bits&8))continue
    const gap=d-entry.where[0].l-arc.width*.5
    if(gap< -1.53||gap>24)return
    const merge=r.target(d-Math.min(3.5,arc.width*.18))
    if(Math.abs(q.actor.y-a.y)<2.7){
      const x=merge.x-q.actor.x,z=merge.z-q.actor.z
      const travel=x*q.where[0].s-z*q.where[0].c
      const relative=x*q.where[0].c+z*q.where[0].s
      if(travel<-.73||travel>q.where[0].l+Math.max(7,2.18*q.rate))return
      if(Math.abs(relative)>5.16+travel*.28)return
      // A stopped driver should have room to pull away. If waiting
      // on an unrelated parallel lane, don't hold up the entrance.
      if(q.rate<.12&&Math.abs(relative)>4.1)return
      entry.goal=Math.min(entry.goal,Math.sqrt(6.44*Math.max(0,gap-.61)))
      break
    }
    break
  }
}

// At Trg republike both Kolarčeva lanes turn 107° onto the ring. A
// driver may fit beside a bus on approach and then pin its rear corner
// during the turn. Assign clearance before either driver enters the sweep.
function kolarcevaMerge(cars:Agent[]){
  let entering:{car:Agent;lane:number;d:number}[]|undefined
  let circulating:{car:Agent;d:number}[]|undefined
  for(const car of cars){
    if(!car.route)continue
    const {line,current,s}=car.route
    const road=line[current+1].path.seg.road.id
    if(road!==752824507&&road!==1463564507&&road!==1463564506)continue
    // Keep the join in view until the rear has cleared the short arcs.
    for(let i=Math.max(0,current-2);i+1<line.length;i++){
      const q=line[i],d=q.d-s
      if(d>32)break
      if(q.path.rev||line[i+1].path.seg.road.id!==1463564506)continue
      if(q.path.seg.road.id===752824507){
        (entering??=[]).push({car,lane:q.lane,d})
      }else if(q.path.seg.road.id===1463564507){
        // Only circulating traffic that actually continues past the
        // entry gets priority. Cars exiting into Kolarčeva have split off.
        const half=fleetDimensions[car.type].length*.5
        // A car just released by the previous exit can cover another
        // nine metres under acceleration during the three-second scan.
        if(d> -half-2.4&&d<half+Math.min(24,car.speed*times.at(-1)!+9))
          (circulating??=[]).push({car,d})
      }
      break
    }
  }
  if(!entering)return
  const line=(car:Agent,lane:number)=>fleetDimensions[car.type].length*.5+(lane===1?6.4:4.25)
  let occupied=false
  if(circulating){
    const committed=entering.some(({car,lane,d})=>
      d-car.speed*car.speed/9.7<=line(car,lane)-1.6&&d> -fleetDimensions[car.type].length*.5-2)
    // An entrant already over the give-way line cannot back out. A
    // circulating vehicle still upstream leaves the crossing clear until
    // the committed vehicle has straightened on the ring.
    for(const {car,d} of circulating){
      const stop=d-fleetDimensions[car.type].length*.5-2.4
      if(committed&&stop> -1.6)car.target=Math.min(car.target,Math.sqrt(6.6*Math.max(0,stop)))
      else occupied=true
    }
  }
  for(const {car:bus,lane,d} of entering){
    if(occupied){
      // The inner lane crosses the outer circulating lane before its
      // own merge point. Leave space for the rear corner of a passing bus.
      const stop=d-line(bus,lane)
      if(stop> -1.6)bus.target=Math.min(bus.target,Math.sqrt(6.6*Math.max(0,stop)))
    }
    if(lane!==0||!bus.route?.bus||d>13||d< -6)continue
    for(const {car,lane:left,d:remaining} of entering){
      if(left!==1||remaining<=0)continue
      // The bus starts swinging 4.5 m before the join and its tail
      // reaches 17 m back in the inside lane. Allow a control tick and
      // normal braking at 4.85 m/s² to decide who can still yield.
      const braking=car.speed*(.15+car.speed/9.7)
      if(d>5.3&&remaining<17.4+braking)
        bus.target=Math.min(bus.target,Math.sqrt(6.6*Math.max(0,d-7.7)))
      else car.target=Math.min(car.target,Math.sqrt(6.6*Math.max(0,remaining-18.4)))
    }
  }
}

/** Compare poses along the upcoming curves, including the full vehicle
 * body as it turns. Conflict tests share a single decision per car pair. */
export class Junctions {
  private plans:Plan[]=[]
  // A vehicle easing out of a queue must keep checking the actual sweep
  // after its first half metre per second. Otherwise a tangent-only stop
  // immediately resets the launch and the driver inches ahead forever.
  private easing=new WeakMap<Agent,number>()
  // In a tight merge both tangent projections can say "blocked" even
  // though one of the turning vehicles has room to straighten up. Check its
  // whole swept path at walking pace against the other drivers' forecasts.
  private clearToMove(i:number,count:number,clock:number,trams?:TramService){
    const plan=this.plans[i],a=plan.actor
    if(!('route'in a)||!a.route||plan.goal>.16||a.stuck<1&&(this.easing.get(a)??-1)<clock)return
    const speed=Math.min(1.52,plan.limit,a.route.speed(clock,a))
    if(speed<1||(trams&&trams.safeSpeed(a,speed)<speed))return
    const old=plan.goal
    fill(plan,a,speed)
    for(let j=0;j<count;j++){
      const b=this.plans[j],r=14+3*Math.abs(b.rate)
      if(i===j||Math.abs(b.actor.y-a.y)>2.5||Math.abs(b.actor.x-a.x)>r||Math.abs(b.actor.z-a.z)>r)continue
      // A car that has been motionless for a few seconds in the box
      // cannot also be travelling at its predicted launch speed. Let
      // the first driver with a physically clear path commit to creeping
      // past it. Others see that commitment on this and subsequent scans.
      const stopped='route'in b.actor&&b.actor.route&&b.actor.stuck>2.1&&
        b.actor.speed<.1&&(this.easing.get(b.actor)??-1)<clock
      for(let t=1;t<times.length;t++){
        if(!overlap(plan.where[t],stopped?b.where[0]:b.where[t],.127))continue
        fill(plan,a,old)
        return
      }
    }
    this.easing.set(a,clock+.48)
  }
  scan(cars:Agent[],player:VehicleState,people:readonly Pedestrian[],clock:number,trams?:TramService){
    let n=0
    const add=(a:Agent|VehicleState,v:number)=>{
      const p=this.plans[n]??={actor:a,where:times.map(empty),inside:false,goal:0,rate:0,limit:Infinity}
      p.limit=Infinity
      fill(p,a,v)
      for(let j=0;j<n;j++)constrain(this.plans[j],p)
      n++
    }
    add(player,0)
    const radial=Math.hypot(player.x-498.74,player.z-835.63)
    this.plans[0].inside=radial>21.7&&radial<38.72
    for(const car of cars)add(car,car.route?car.target:0)
    for(let i=1;i<n;i++)this.clearToMove(i,n,clock,trams)
    if(this.plans[0].inside)for(let i=1;i<n;i++)giveWay(this.plans[i],this.plans[0])
    for(const p of people)if(p.crossing)for(let i=1;i<n;i++)crosswalk(this.plans[i],p)
    for(let i=1;i<n;i++)cars[i-1].target=Math.min(this.plans[i].goal,this.plans[i].limit)
    kolarcevaMerge(cars)
  }
}

export type MovingShape={x:number;z:number;y:number;heading:number;type?:number;width?:number;length?:number}
export function separation(a:MovingShape,b:MovingShape){
  const x=a.x-b.x,z=a.z-b.z
  const d1=a.type===undefined?{width:a.width??1.56+cab.wider,length:a.length??3.49+cab.longer}:fleetDimensions[a.type]
  const d2=b.type===undefined?{width:b.width??1.56+cab.wider,length:b.length??3.49+cab.longer}:fleetDimensions[b.type]
  const p=Math.cos(a.heading),q=Math.sin(a.heading)
  const r=Math.cos(b.heading),s=Math.sin(b.heading)
  const c=Math.abs(p*r+q*s),d=Math.abs(p*s-q*r)
  return Math.max(
    Math.abs(p*x+q*z)-(d1.width+d2.width*c+d2.length*d)*.5,
    Math.abs(q*x-p*z)-(d1.length+d2.length*c+d2.width*d)*.5,
    Math.abs(r*x+s*z)-(d2.width+d1.width*c+d1.length*d)*.5,
    Math.abs(s*x-r*z)-(d2.length+d1.length*c+d1.width*d)*.5)
}
export function obstacleGap(a:Pick<Agent,'x'|'y'|'z'|'type'|'heading'>,b:Collider){
  const size=fleetDimensions[a.type]
  if(a.y+size.height<b.y||b.y+b.height<a.y+.1)return Infinity
  if(b.kind==='box')return separation(a,b)
  if(b.kind==='wall'){
    const dx=b.x2-b.x1,dz=b.z2-b.z1
    return separation(a,{x:(b.x2+b.x1)*.5,z:(b.z2+b.z1)*.5,y:b.y,
      heading:Math.atan2(dx,-dz),length:Math.hypot(dx,dz),width:b.thickness??.12})
  }
  const dx=b.x-a.x,dz=b.z-a.z,s=Math.sin(a.heading),c=Math.cos(a.heading)
  return Math.hypot(Math.max(0,Math.abs(dx*s-dz*c)-size.length*.5),
    Math.max(0,Math.abs(dx*c+dz*s)-size.width*.5))-b.radius
}
// Emergency stop for a cut-in that happened between two planning ticks.
// Never pin a car in the path of an impact if it is moving out of contact.
export function closing(a:Agent,old:MovingShape,group:MovingShape[]){
  for(const b of group){
    if(a===b||Math.abs(b.x-a.x)>13.6||Math.abs(b.z-a.z)>13.6||Math.abs(a.y-b.y)>2.4)continue
    const gap=separation(a,b)
    // At a zipper merge a leader's rear corner can swing slightly toward
    // the car behind. Keep a wider margin for the car still closing in.
    const ahead=(b.x-a.x)*(a.x-old.x)+(b.z-a.z)*(a.z-old.z)
    if(gap<(ahead>0?.15:.015)&&gap<separation(old,b)-.00001)return true
  }
  return false
}
