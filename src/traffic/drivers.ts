import {courier} from './kinds'
import type {City} from '../city'
import {fleetDimensions} from '../fleet'
import {clamp,random,type XYZ} from '../geo'
import {lightPhase} from '../pavement'
import type {VehicleState} from '../physics'
import type {Agent,Course} from '../traffic'
import type {Section} from '../trams/service'
import {obstacleGap,separation,type Pedestrian} from '../yielding'

export type TrafficSignals={horn:boolean;flash:boolean}
export type TrafficReply={kind:'left'|'right'|'go'|'retort';id:number;x:number;z:number}
export interface Driver {
  bold:boolean
  tryAt:number
  rushUntil:number
  coolUntil:number
  blinkAt:number
  warnAt:number
}

export function driverFor(id:number,clock:number):Driver{
  // Separate from the spawn stream so a honk doesn't reroll the next cars.
  const r=random(id*41731)
  return {bold:r()<.22,tryAt:clock+.45+r()*2,rushUntil:0,coolUntil:0,blinkAt:-10,warnAt:-15}
}

// The nearest vehicle masks vehicles beyond it, even if this one is
// parked, coming the other way or busy completing a manoeuvre.
function ahead(s:VehicleState,cars:Agent[],range:number,flash=false){
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading)
  let first:Agent|undefined
  for(const car of cars){
    if(Math.abs(car.y-s.y)>2.3)continue
    const x=car.x-s.x,z=car.z-s.z,d=x*sin-z*cos
    if(d<=1||d>range||Math.abs(x*cos+z*sin)>1.86)continue
    first=car
    range=d
  }
  if(!first?.route||first.route.merge||first.type===4||(!flash&&courier(first.type))||first.crashed||first.parked||
    Math.cos(first.heading-s.heading)<.8)return
  return first
}

// Check the whole destination gap, including a faster vehicle closing from
// behind. Other cars already changing lanes reserve their future space.
function gapClear(a:Agent,side:-1|1,next:Course,s:VehicleState,cars:Agent[],
  city:City,people:readonly Pedestrian[],fast:boolean){
  const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
  const sweep=next.merge!.end-next.s
  const horizon=clamp(sweep/Math.max(a.speed,6),1.75,3)
  const margin=fast?2.35:3.65
  function blocked(b:Agent|VehicleState|Section){
    if(a===b||Math.abs(b.y-a.y)>2.35)return false
    const x=b.x-a.x,z=b.z-a.z
    if(x*x+z*z>115**2)return false
    const along=x*sin-z*cos,lateral=(x*cos+z*sin)*side
    const p='route' in b&&b.route?.merge?b.route.target(b.speed*horizon):null
    const dx=p?p.x-b.x:b.vx*horizon,dz=p?p.z-b.z:b.vz*horizon
    const lateralEnd=lateral+(dx*cos+dz*sin)*side
    if(Math.max(lateral,lateralEnd)<.93||Math.min(lateral,lateralEnd)>5.55)return false
    const alongEnd=along+dx*sin-dz*cos-a.speed*horizon
    const length='type' in b?fleetDimensions[b.type].length:'length' in b?b.length:3.49
    const space=(fleetDimensions[a.type].length+length)*.5+margin
    return Math.min(along,alongEnd)<space+2&&Math.max(along,alongEnd)>-space
  }
  if(blocked(s)||cars.some(blocked)||city.trams?.sections.some(blocked))return false
  for(const p of people){
    if(!p.crossing||Math.abs(p.y-a.y)>2.35)continue
    const x=p.x-a.x,z=p.z-a.z,d=x*sin-z*cos
    if(d>0&&d<sweep+7&&Math.abs(x*cos+z*sin)<9)return false
  }
  const pose={x:a.x,z:a.z,y:a.y,heading:a.heading,type:a.type}
  for(let d=2;d<sweep+5;d+=3){
    const p=next.target(d)
    if(next.roads.railAt?.(p.x,p.z,1.15,p.y))return false
    const obstacles=city.obstacles?.(p.x,p.z,4)
    if(!obstacles?.length)continue
    const q=next.target(d+1)
    pose.x=p.x;pose.z=p.z;pose.y=p.y
    pose.heading=Math.atan2(q.x-p.x,p.z-q.z)
    if(obstacles.some(b=>obstacleGap(pose,b)<.25))return false
  }
  return true
}

function switchLane(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],
  clock:number,fast:boolean,prompt=false){
  if(a.speed<3.2||!a.route||!a.driver||a.route.merge)return
  // Yield to the right where possible. Impatient drivers prefer passing
  // on the left, but will happily undertake if that's the open lane.
  const first=fast?-1:1
  for(const side of [first,-first] as (-1|1)[]){
    // Flashing asks for a quicker sweep, never a smaller safety gap.
    const next=a.route.changeLane(side,a.speed,a.id*2119+Math.round(clock*10),fast||prompt)
    if(!next||!gapClear(a,side,next,s,cars,city,people,fast))continue
    a.route=next
    a.driver.blinkAt=clock
    a.driver.tryAt=clock+8
    return side<0?'left':'right'
  }
}

function giveRoom(a:Agent,cars:Agent[],city:City,people:readonly Pedestrian[]){
  if(!a.route)return false
  const pose={x:a.x,z:a.z,y:a.y,heading:a.heading,type:a.type}
  // Don't sidestep into a parked car, a scooter filtering alongside or
  // a car already committed to the same space.
  const neighbors=cars.filter(b=>b!==a&&Math.abs(b.y-a.y)<2.35&&(b.x-a.x)**2+(b.z-a.z)**2<75**2)
  return a.route.keepRight(a.type,a.speed,(p,bearing,d)=>{
    if(a.route?.roads.railAt?.(p.x,p.z,1.15,p.y))return false
    if(people.some(b=>Math.abs(b.y-p.y)<2.35&&(p.x-b.x)**2+(p.z-b.z)**2<2.4**2))return false
    pose.x=p.x;pose.z=p.z;pose.y=p.y;pose.heading=bearing
    const time=d/a.speed
    for(const b of neighbors){
      const q=b.route?.merge?b.route.target(b.speed*time):{x:b.x+b.vx*time,z:b.z+b.vz*time}
      if(Math.abs(q.x-p.x)>10||Math.abs(q.z-p.z)>10)continue
      if(separation(pose,{x:q.x,z:q.z,y:b.y,heading:b.heading,type:b.type})<.34)return false
    }
    return !city.obstacles?.(p.x,p.z,4).some(b=>obstacleGap(pose,b)<.28)
  })
}

// Some drivers anticipate the green by a little over a second. Only
// release a waiting car in an empty junction. The normal crosswalk,
// junction and tram forecasts still run after this speed decision.
function jumpStart(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number){
  const route=a.route!
  route.early=undefined
  if(a.speed>4.9||route.merge)return
  for(let i=route.current+1;i<route.line.length;i++){
    const q=route.line[i],d=q.d-route.s
    if(d>20)break
    if(!(q.stop&1))continue
    const stopAt=d-fleetDimensions[a.type].length*.5-q.clearance-.34
    if(q===route.blocked||stopAt>1.5||stopAt< -1.1||q.path.seg.road.bits&8||
      lightPhase(clock,q.bearing)!=='red'||lightPhase(clock+1.35,q.bearing)!=='green')break
    const near=(p:XYZ,range:number)=>Math.abs(p.y-q.y)<2.6&&(p.x-q.x)**2+(p.z-q.z)**2<range*range
    if(people.some(p=>p.crossing&&near(p,18))||city.trams?.sections.some(t=>near(t,23+t.speed*2.2)))break
    function conflict(b:Agent|VehicleState){
      if(a===b||!near(b,15+Math.abs(b.speed)*2.3))return false
      const x=b.x-a.x,z=b.z-a.z
      // Ignore a queue waiting behind us, or a car in the same direction
      // already moving away from the junction.
      if(Math.cos(b.heading-a.heading)>.91&&
        (x*Math.sin(a.heading)-z*Math.cos(a.heading)<1||(b.x-q.x)*b.vx+(b.z-q.z)*b.vz>0))return false
      return true
    }
    if(!conflict(s)&&!cars.some(conflict))route.early=q
    break
  }
}

export class TrafficDrivers {
  private horn=false
  private flash=false
  private next=0
  private serial=0
  private lastComplaint=-6
  private pending?:{car:Agent;at:number;until:number;range:number;roll:number;flash:boolean;answered:boolean}

  respond(s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number,input?:TrafficSignals):TrafficReply|undefined{
    const horn=!!input?.horn,flash=!!input?.flash
    const pull=flash&&!this.flash
    const tap=horn&&!this.horn
    this.horn=horn;this.flash=flash
    // A driver may ignore a horn. The light signal is a separate, explicit
    // request to pass. It takes priority even just after a refused honk.
    if(pull||tap&&!this.pending&&clock>=this.next){
      const range=pull?55:35,car=ahead(s,cars,range,pull)
      if(car){
        const driver=courier(car.type)?undefined:car.driver??=driverFor(car.id,clock)
        if(pull&&this.pending?.car===car&&this.pending.flash){
          this.pending.until=clock+3.6
        }else if(pull||driver&&clock>=driver.coolUntil){
          const r=random(car.id*5113+(++this.serial)*911)
          this.pending={car,at:clock+(pull?.14+r()*.11:.17+r()*.26),range,roll:r(),flash:pull,
            until:clock+3.6,answered:false}
          this.next=clock+1.25
          if(driver)driver.coolUntil=clock+3.5+r()*1.5
        }
      }
    }
    const q=this.pending
    if(!q){
      if(!horn&&!flash&&clock>=this.next)return this.protest(s,cars,clock)
      return
    }
    if(clock<q.at)return
    this.pending=undefined
    const a=q.car
    if(a!==ahead(s,cars,q.range+6,q.flash)||!a.route)return
    const {id,x,z,driver}=a
    if(!driver){
      // Couriers keep to the edge of the carriageway. Never send them into
      // another lane, or turn a bicycle into a speeding car.
      if(q.flash&&courier(a.type)&&giveRoom(a,cars,city,people))return {kind:'go',id,x,z}
      return
    }
    if(q.flash||q.roll<.73-(driver.bold?.18:0)){
      const lane=switchLane(a,s,cars,city,people,clock,false,q.flash)
      if(lane)return {kind:lane,id,x,z}
      // Keep looking for a gap if traffic blocks a requested move. Stay
      // in the regular following and junction forecasts the whole time.
      if(q.flash&&clock<q.until){
        q.at=clock+.18
        this.pending=q
        driver.tryAt=Math.max(driver.tryAt,q.at+.06)
      }
      if(q.answered)return
      const space=q.flash&&giveRoom(a,cars,city,people)
      if(a.target>Math.max(2.5,a.speed-.45)&&a.route.speed(clock,a)>a.speed-.45){
        driver.rushUntil=clock+4.5
        driver.tryAt=Math.max(driver.tryAt,driver.rushUntil)
        q.answered=true
        return {kind:'go',id,x,z}
      }
      if(space){q.answered=true;return {kind:'go',id,x,z}}
    }
    if(!q.flash&&(q.roll>(driver.bold?.68:.88)||q.roll<.23))return {kind:'retort',id,x,z}
  }

  // An impatient driver will sometimes object if the taxi cuts into
  // their braking space. Predict the lateral gap before sounding a horn
  // so an ordinary pass in the next lane and a queue at rest stay quiet.
  private protest(s:VehicleState,cars:Agent[],clock:number):TrafficReply|undefined{
    if(clock-this.lastComplaint<6||Math.abs(s.speed)<3.5)return
    for(const a of cars){
      const d=a.driver
      if(!d?.bold||clock-d.warnAt<13||!a.route||a.parked||a.crashed||a.speed<6||Math.abs(a.y-s.y)>1.6)continue
      const x=s.x-a.x,z=s.z-a.z
      if(x*x+z*z>17**2)continue
      const sn=Math.sin(a.heading),cs=Math.cos(a.heading)
      const gap=x*sn-z*cs-(3.5+fleetDimensions[a.type].length)*.5
      if(gap<.18||gap>13)continue
      const approach=a.speed-(s.vx*sn-s.vz*cs)
      if(!(approach>3.1))continue
      const t=gap/approach
      if(t>1.02)continue
      const sideways=x*cs+z*sn
      const offset=sideways+t*(s.vx*cs+s.vz*sn)
      if(Math.abs(sideways)>2.55||Math.abs(offset)>1.27)continue
      this.lastComplaint=d.warnAt=clock
      return {kind:'retort',id:a.id,x:a.x,z:a.z}
    }
  }

  impatient(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number){
    jumpStart(a,s,cars,city,people,clock)
    const d=a.driver!
    if(clock<d.tryAt||a.route!.merge||a.speed<3.5)return
    const r=random(a.id*2909+Math.round(d.tryAt*100))
    d.tryAt=clock+1.5+r()*1.6
    const q=a.route!.line[a.route!.current+1]
    if(a.target<q.path.seg.road.limit/3.6*1.08||r()<.19)
      switchLane(a,s,cars,city,people,clock,true)
  }
}
