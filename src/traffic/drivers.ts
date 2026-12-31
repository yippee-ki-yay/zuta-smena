import {signalAxis} from '../signals'
import {cab} from '../cars/shape'
import {courier} from './kinds'
import type {City} from '../city'
import {fleetDimensions} from '../fleet'
import {clamp,random,to,type XYZ} from '../geo'
import {lightPhase} from '../pavement'
import type {VehicleState} from '../physics'
import type {Agent,Course} from '../traffic'
import type {Section} from '../trams/service'
import {obstacleGap,separation,type Pedestrian} from '../yielding'

/** waiting: the game itself holds the taxi still, for a fare or before the first move of a shift. */
/** beacon: the blue lamp on the roof is turning. */
export type TrafficSignals={horn:boolean;flash:boolean;waiting?:boolean;beacon?:boolean}
export type TrafficReply={kind:'left'|'right'|'go'|'retort';id:number;x:number;z:number}
export type TrafficHonk={kind:'tap'|'double'|'long';id:number;x:number;z:number}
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
  return {bold:r()<.4,tryAt:clock+.45+r()*2,rushUntil:0,coolUntil:0,blinkAt:-10,warnAt:-15}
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
    // A faster taxi can still catch the rear bumper just after the
    // lane change. Check the full three seconds that Junctions forecasts.
    const time=b===s&&along<0?3:horizon
    const p='route' in b&&b.route?.merge?b.route.target(b.speed*time):null
    const dx=p?p.x-b.x:b.vx*time,dz=p?p.z-b.z:b.vz*time
    const lateralEnd=lateral+(dx*cos+dz*sin)*side
    if(Math.max(lateral,lateralEnd)<.93||Math.min(lateral,lateralEnd)>5.55)return false
    const alongEnd=along+dx*sin-dz*cos-a.speed*time
    const length='type' in b?fleetDimensions[b.type].length:'length' in b?b.length:3.49+cab.longer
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
    a.driver.tryAt=clock+6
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

// Some drivers anticipate the green by a second and a half. Only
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
    const axis=signalAxis(to(q.path),q.path.seg)
    if(q===route.blocked||q===route.held||stopAt>1.5||stopAt< -1.1||q.path.seg.road.bits&8||
      lightPhase(clock,axis)!=='red'||lightPhase(clock+1.55,axis)!=='green')break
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

const taxi={get length(){return 3.5+cab.longer},get width(){return 1.56+cab.wider}}
// Bumper gap to a body squarely in the lane ahead, measured the way the
// car-following rule does. Infinity when the lane ahead is clear.
function gapAhead(a:Agent,b:Agent|VehicleState){
  const x=b.x-a.x,z=b.z-a.z
  if(Math.abs(x)>14||Math.abs(z)>14||Math.abs(b.y-a.y)>2.3)return Infinity
  const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
  const along=x*sin-z*cos
  if(along<.05)return Infinity
  const mine=fleetDimensions[a.type],size='type' in b?fleetDimensions[b.type]:taxi
  const p=Math.abs(Math.cos(a.heading-b.heading)),q=Math.abs(Math.sin(a.heading-b.heading))
  if(Math.abs(x*cos+z*sin)>(mine.width+size.width*p+size.length*q)*.5+.27)return Infinity
  return along-(size.length*p+size.width*q+mine.length)*.5
}

// The nearest car within reach that this one is queued behind.
function leader(a:Agent,cars:Agent[],reach:number){
  let lead:Agent|undefined
  for(const b of cars){
    if(b===a)continue
    const gap=gapAhead(a,b)
    if(gap<reach){lead=b;reach=gap}
  }
  return lead
}

// The first signal still ahead on a driver's own route.
function signalAhead(a:Agent,clock:number,range:number):'none'|'green'|'held'{
  const r=a.route!,half=fleetDimensions[a.type].length*.5
  for(let i=r.current+1;i<r.line.length;i++){
    const q=r.line[i],d=q.d-r.s
    if(d>range)break
    if(!(q.stop&1)||d-half-q.clearance-.34< -1.1)continue
    return q===r.blocked||q===r.held||lightPhase(clock,signalAxis(to(q.path),q.path.seg))!=='green'?'held':'green'
  }
  return 'none'
}

// Someone on a crossing ahead, or a tram passing the spot where the
// queue starts. Nobody sounds a horn at those.
function yielding(a:Agent,head:XYZ,reach:number,city:City,people:readonly Pedestrian[]){
  const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
  for(const p of people){
    if(!p.crossing||Math.abs(p.y-a.y)>2.4)continue
    const x=p.x-a.x,z=p.z-a.z,d=x*sin-z*cos
    if(d>0&&d<reach&&Math.abs(x*cos+z*sin)<8)return true
  }
  const trams=city.trams?.sections
  if(trams)for(const t of trams){
    if(Math.abs(t.y-head.y)<2.6&&(t.x-head.x)**2+(t.z-head.z)**2<(14+t.length*.5)**2)return true
  }
  return false
}

// A queue, a wreck or a car lying across the taxi's lane, or traffic
// crossing its nose that it has to give way to. Gaps run bumper to
// bumper, so a bus ahead counts from its tail and not from its middle.
function taxiWaits(a:Agent,s:VehicleState,cars:Agent[]){
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading)
  for(const b of cars){
    if(b===a||b.parked||Math.abs(b.y-s.y)>2.3)continue
    const x=b.x-s.x,z=b.z-s.z
    if(x*x+z*z>22*22)continue
    const d=x*sin-z*cos,side=Math.abs(x*cos+z*sin)
    if(d<1)continue
    const size=fleetDimensions[b.type]
    const p=Math.abs(Math.cos(b.heading-s.heading)),q=Math.abs(Math.sin(b.heading-s.heading))
    if(b.speed<3&&d-(size.length*p+size.width*q+taxi.length)*.5<8.5&&side<(size.width*p+size.length*q)*.5+.95)return true
    if(b.speed>1.5&&side<9&&d<16&&p<.75)return true
  }
  return false
}

// Oncoming cars about to pass on the taxi's left. A taxi waiting to turn
// across them has a reason to stand, so the driver behind gives it longer.
function oncomingStream(a:Agent,s:VehicleState,cars:Agent[]){
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading)
  for(const b of cars){
    if(b===a||b.parked||Math.abs(b.y-s.y)>2.3)continue
    // How fast it is coming down the road towards the taxi.
    const closing=b.vz*cos-b.vx*sin
    if(closing<1.5||closing<.75*Math.hypot(b.vx,b.vz))continue
    const x=b.x-s.x,z=b.z-s.z,d=x*sin-z*cos,side=x*cos+z*sin
    if(d>0&&d<6+closing*3.2&&side< -.9&&side> -7)return true
  }
  return false
}

// How long one driver puts up with a blocked lane, and how far their
// complaint has escalated. Buses have a temper too, but no Driver.
interface Temper {patience:number;grudge:number;limit:number;held:number;wait:number;nags:number;sighs:number;next:number;sore:number}

export class TrafficDrivers {
  private horn=false
  private flash=false
  private next=0
  private serial=0
  private lastComplaint=-6
  private tempers=new WeakMap<Agent,Temper>()
  private queue:{car:Agent;at:number;kind:TrafficHonk['kind']}[]=[]
  private sounded=0
  private heard=0
  private hush=0
  private grumble=0
  private pending?:{car:Agent;at:number;until:number;range:number;roll:number;flash:boolean;answered:boolean}

  respond(s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number,input?:TrafficSignals):TrafficReply|undefined{
    const horn=!!input?.horn,flash=!!input?.flash
    // The blue lamp asks everyone in reach, one car after another.
    const lamp=!!input?.beacon&&!flash&&!horn&&!this.pending&&clock>=this.next&&s.speed>2.5
    const pull=flash&&!this.flash||lamp
    const tap=horn&&!this.horn
    this.horn=horn;this.flash=flash
    // A driver may ignore a horn. The light signal is a separate, explicit
    // request to pass. It takes priority even just after a refused honk.
    if(pull||tap&&!this.pending&&clock>=this.next){
      const range=lamp?80:pull?55:35,car=ahead(s,cars,range,pull)
      if(car){
        const driver=courier(car.type)?undefined:car.driver??=driverFor(car.id,clock)
        if(pull&&this.pending?.car===car&&this.pending.flash){
          this.pending.until=clock+3.6
        }else if(pull||driver&&clock>=driver.coolUntil){
          const r=random(car.id*5113+(++this.serial)*911)
          this.pending={car,at:clock+(pull?.14+r()*.11:.17+r()*.26),range,roll:r(),flash:pull,
            until:clock+3.6,answered:false}
          this.next=clock+(lamp?.55:1.25)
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
    if(clock-this.lastComplaint<4||Math.abs(s.speed)<3.5)return
    for(const a of cars){
      const d=a.driver
      if(!d||clock-d.warnAt<9||!a.route||a.parked||a.crashed||a.speed<6||Math.abs(a.y-s.y)>1.6)continue
      const x=s.x-a.x,z=s.z-a.z
      if(x*x+z*z>17**2)continue
      const sn=Math.sin(a.heading),cs=Math.cos(a.heading)
      const gap=x*sn-z*cs-(taxi.length+fleetDimensions[a.type].length)*.5
      if(gap<.18||gap>13)continue
      const approach=a.speed-(s.vx*sn-s.vz*cs)
      if(!(approach>3.1))continue
      const t=gap/approach
      if(t>1.02)continue
      const sideways=x*cs+z*sn
      const offset=sideways+t*(s.vx*cs+s.vz*sn)
      if(Math.abs(sideways)>2.55||Math.abs(offset)>1.27)continue
      this.lastComplaint=d.warnAt=clock
      if(d.bold)return {kind:'retort',id:a.id,x:a.x,z:a.z}
      // A calmer driver flashes, often with a short horn, and leaves it
      // there. That is no argument for the cab to talk about.
      if(this.roll(a)()<.6)this.queue.push({car:a,at:clock,kind:'tap'})
      return
    }
  }

  // Separate from both the spawn stream and the replies to the taxi's
  // own signals, so an extra horn never changes who moves over.
  private roll(a:Agent){
    return random(a.id*7349+(++this.sounded)*613)
  }
  private temper(a:Agent){
    let m=this.tempers.get(a)
    if(!m){
      const r=random(a.id*7349+17),bus=a.type===4
      m={patience:bus?3.8+r()*2.2:a.driver?.bold?1.2+r()*.7:1.7+r()*1.3,grudge:3+r()*4.5,
        limit:bus?2:5,held:0,wait:0,nags:0,sighs:0,next:0,sore:0}
      this.tempers.set(a,m)
    }
    return m
  }

  /** The taxi has hit this car. Called before the impact takes its route away. */
  struck(a:Agent,clock:number){
    if(a.parked||a.crashed||!a.route||courier(a.type))return
    const m=this.temper(a)
    if(clock<m.sore)return
    m.sore=clock+6
    m.next=clock+3
    this.queue.push({car:a,at:clock+.2+this.roll(a)()*.3,kind:'long'})
  }

  // Horns that ask nothing of the taxi: a blocked lane, a bump, a cut-in,
  // a wrong-way taxi and the odd grumble in a queue. One driver at a time,
  // so a jam sounds impatient without turning into a wall of noise.
  vent(s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number,think:boolean,out:TrafficHonk[],waiting=false){
    for(let i=0;i<this.queue.length;i++){
      const {car,at,kind}=this.queue[i]
      if(clock<at)continue
      // One horn at a time here too. A second driver hit in the same
      // crash waits for the first to finish, and a late one lets it go.
      if(clock<this.hush){
        if(clock>at+1.6)this.queue.splice(i--,1)
        continue
      }
      this.queue.splice(i--,1)
      out.push({kind,id:car.id,x:car.x,z:car.z})
      this.hush=clock+1.2
    }
    if(!think)return
    const dt=Math.min(.3,clock-this.heard)
    this.heard=clock
    if(dt<=0)return
    for(const a of cars){
      // Parked and crashed cars have no route. Couriers ring nothing.
      if(!a.route||courier(a.type))continue
      const x=s.x-a.x,z=s.z-a.z
      if(x*x+z*z>70*70)continue
      if(a.speed>.5){
        // Crawling behind a dawdling taxi wears on a driver as well.
        if(a.speed<4.5&&Math.abs(s.speed)>.3&&Math.abs(s.speed)<3.5&&a.speed<.35*a.route.speed(clock,a)&&gapAhead(a,s)<3.8+.61*a.speed){
          this.behindTaxi(a,s,cars,city,people,clock,dt,out,waiting,true)
          continue
        }
        const m=this.tempers.get(a)
        if(m&&a.speed>1.5)m.held=m.nags=m.sighs=0
        if(a.speed>2&&a.driver&&clock>=this.hush)this.oncoming(a,s,x,z,clock,out)
        continue
      }
      if(gapAhead(a,s)<2.4)this.behindTaxi(a,s,cars,city,people,clock,dt,out,waiting,false)
      else if(a.driver&&a.stuck>1)this.inQueue(a,s,cars,city,people,clock,dt,out)
    }
  }

  // Held up by the taxi with the road ahead of it open: a tap, then a
  // double with the headlights, then the driver leans on the horn.
  private behindTaxi(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],
    clock:number,dt:number,out:TrafficHonk[],waiting:boolean,crawl:boolean){
    const m=this.temper(a),light=signalAhead(a,clock,34)
    if(waiting){
      // A fare is getting in or out. Nobody blames the driver for that.
      m.held=m.nags=0
      return
    }
    if(light==='held'||a.route!.speed(clock,a)<2.2||yielding(a,s,24,city,people)||taxiWaits(a,s,cars)){
      m.held=0
      return
    }
    // A crawl is easier to bear than a standstill, and a taxi giving way
    // to oncoming cars is given about three times as long.
    m.held+=dt*(crawl?.5:oncomingStream(a,s,cars)?.35:1)
    // Nobody waits long behind a car asleep at a green light.
    const due=m.nags?m.wait:light==='green'&&!crawl?.65+.3*m.patience:m.patience
    if(m.held<due||clock<m.next||clock<this.hush)return
    const r=this.roll(a)
    if(m.nags&&a.driver)a.driver.warnAt=clock
    out.push({kind:m.nags>1?'long':m.nags?'double':'tap',id:a.id,x:a.x,z:a.z})
    m.nags++
    m.held=0
    // After a few goes the driver gives up for a while.
    m.wait=m.nags>=m.limit?20+r()*10:m.nags===1?1.5+r()*1.1:m.nags===2?2.2+r()*1.4:5+r()*3.5
    this.hush=clock+1.1+r()*.9
  }

  // The taxi coming the wrong way down this driver's lane.
  private oncoming(a:Agent,s:VehicleState,x:number,z:number,clock:number,out:TrafficHonk[]){
    if(Math.abs(a.y-s.y)>1.6||Math.cos(a.heading-s.heading)> -.8)return
    const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
    const pace=s.vx*sin-s.vz*cos
    if(pace> -2.5)return
    const gap=x*sin-z*cos-(taxi.length+fleetDimensions[a.type].length)*.5
    if(gap<1.5||gap>30)return
    const t=gap/(a.speed-pace),sideways=x*cos+z*sin
    if(t>2.3||Math.abs(sideways)>2.4||Math.abs(sideways+t*(s.vx*cos+s.vz*sin))>1.15)return
    const m=this.temper(a)
    if(clock<m.next)return
    const r=this.roll(a)
    a.driver!.warnAt=clock
    m.next=clock+5+r()*3
    this.hush=clock+1.1+r()*.9
    out.push({kind:t<1.1?'long':'double',id:a.id,x:a.x,z:a.z})
  }

  // Stuck behind a driver who has no signal, crossing or tram to wait
  // for. Some drivers just sigh, and each horn takes longer than the last.
  private inQueue(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],
    clock:number,dt:number,out:TrafficHonk[]){
    const m=this.temper(a)
    if(clock<m.next)return
    const lead=leader(a,cars,3)
    let blame=!!lead?.route&&lead.speed<=.3&&signalAhead(a,clock,75)!=='held'&&!yielding(a,lead,34,city,people)
    if(blame){
      // The one to blame heads the queue, or sits across it. A driver
      // boxed in by the same queue is as stuck as this one. Behind the
      // taxi's own complainant, join in only once that driver has started.
      const next=leader(lead!,cars,3.2)
      if(gapAhead(lead!,s)<3.2)blame=!!this.tempers.get(lead!)?.nags
      else if(next&&next!==a)blame=Math.cos(next.heading-lead!.heading)<.75
    }
    if(!blame){
      m.held=0
      return
    }
    m.held+=dt
    if(m.held<m.grudge||clock<this.hush||clock<this.grumble)return
    const r=this.roll(a)
    m.held=0
    m.next=clock+(9+r()*9)*(1+.5*m.sighs)
    this.grumble=clock+2+r()*2.5
    if(r()>.75)return
    m.sighs++
    this.hush=clock+1.1+r()*.9
    out.push({kind:r()<.72?'tap':'double',id:a.id,x:a.x,z:a.z})
  }

  impatient(a:Agent,s:VehicleState,cars:Agent[],city:City,people:readonly Pedestrian[],clock:number){
    jumpStart(a,s,cars,city,people,clock)
    const d=a.driver!
    if(clock<d.tryAt||a.route!.merge||a.speed<3.5)return
    const r=random(a.id*2909+Math.round(d.tryAt*100))
    d.tryAt=clock+1+r()*1.3
    const q=a.route!.line[a.route!.current+1]
    if(a.target<q.path.seg.road.limit/3.6*1.08||r()<.28)
      switchLane(a,s,cars,city,people,clock,true)
  }
}
