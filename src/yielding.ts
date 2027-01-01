import {cab} from './cars/shape'
import type {Agent,Course} from './traffic'
import type {Collider,VehicleState} from './physics'
import {fleetDimensions} from './fleet'
import {to,type XYZ} from './geo'
import {insideJunction} from './signals'
import {courier} from './traffic/kinds'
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
interface Plan {
  actor:Agent|VehicleState;where:Box[];inside:boolean;goal:number;rate:number;limit:number
  sweep:Box[];sampled:boolean;span:number
}
function pose(p:Box,course:Course,d:number,span:number,w:number,l:number){
  const back=course.target(d-span),front=course.target(d+span),mid=course.target(d)
  footprint(p,mid.x*.52+(back.x+front.x)*.24,mid.z*.52+(back.z+front.z)*.24,front.x-back.x,front.z-back.z,w,l)
}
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
  plan.span=l>7?3.7:'type'in a&&courier(a.type)?.64:1.9
  footprint(plan.where[0],a.x,a.z,dx,dz,w,l)
  for(let i=1;i<times.length;i++){
    const t=times[i],p=plan.where[i]
    if(!course){
      footprint(p,a.x+t*a.vx,a.z+t*a.vz,dx,dz,w,l)
      continue
    }
    pose(p,course,t*speed,plan.span,w,l)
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
  // At Zeleni venac the left turn crosses both southbound lanes.
  // Let the through queue clear before a second turn boxes it in.
  const venac=(street.id===37053189||street.id===1390862989)&&road.id===834023364
  if(!venac&&(!street.one||street.lanes!==1||street.idx!==2||road.one||road.lanes!==2||road.idx<4))return
  // Elsewhere only straight-through vehicles at unsignalised crossroads.
  for(let i=Math.max(1,minor.current-1);i+1<minor.line.length;i++){
    const p=minor.line[i],d=p.d-minor.s
    if(d>24)break
    if(d< -a.where[0].l-road.width*.5)continue
    if(venac?minor.line[i+1].path.seg.road!==road:
      p.path.seg.road!==street||minor.line[i+1].path.seg.road!==street)continue
    const node=to(p.path)
    if(node.links.length!==4||node.signal&5)continue
    for(let j=Math.max(1,major.current-1);j+1<major.line.length;j++){
      const q=major.line[j],dist=q.d-major.s-b.where[0].l-street.width*.5
      if(dist>2.6*Math.max(2.45,bx.speed))break
      if(dist< -2*b.where[0].l-street.width)continue
      if(to(q.path)!==node||q.path.seg.road!==road||major.line[j+1].path.seg.road.id!==(venac?196715567:road.id)||
         Math.abs(p.path.seg.dx*q.path.seg.dx+p.path.seg.dz*q.path.seg.dz)>.4)continue
      // Measure to the near edge from the actual lane, before the
      // left turn’s smoothed vertex on the far side of the centreline.
      const stop=d-a.where[0].l-road.width*.5-.8-(venac?2.5:0)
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
// Matching arrival times misses a second conflict: a driver can stop
// across the other driver's turn. Compare the two sweeps independently
// of speed, and hold the yielding car outside the first shared space.
function sweep(plan:Plan,course:Course){
  // One sample per metre. Only build these for nearby drivers at a
  // common junction, once per scan even if several others are waiting.
  const path=plan.sweep,p=plan.where[0]
  if(!plan.sampled){
    path[0]=p
    for(let i=1;i<=17;i++)pose(path[i]??=empty(),course,i,plan.span,p.w*2,p.l*2)
    plan.sampled=true
  }
  return path
}
function sharedJunction(r:Course,s:Course){
  // Include the last few vertices until a turning driver's tail clears.
  // Roundabouts already have their own merge and entry priorities.
  for(let i=Math.max(1,r.current-2);i+1<r.line.length;i++){
    const p=r.line[i],d=p.d-r.s
    if(d>23)break
    if(d< -7||to(p.path).links.length<3||r.line[i+1].path.seg.road.bits&8)continue
    for(let j=Math.max(1,s.current-2);j+1<s.line.length;j++){
      const q=s.line[j],e=q.d-s.s
      if(e>23)break
      if(e< -7||to(p.path)!==to(q.path)||s.line[j+1].path.seg.road.bits&8)continue
      // Same-lane queues follow normally. Adjacent lanes can still
      // cross each other when they take different exits.
      if(p.path.seg===q.path.seg&&(p.lane===q.lane||r.line[i+1].path.seg===s.line[j+1].path.seg))continue
      return true
    }
  }
  return false
}
const brakingDistance=(speed:number)=>speed*(.14+speed/9.7)
function crossing(a:Plan,b:Plan){
  const x=a.actor,y=b.actor
  if(!('route'in x)||!x.route||!('route'in y)||!y.route||a.inside||b.inside||!sharedJunction(x.route,y.route))return
  const u=sweep(a,x.route),v=sweep(b,y.route)
  let da=Infinity,db=Infinity
  for(let i=0;i<u.length;i++)for(let j=0;j<v.length;j++){
    if(!overlap(u[i],v[j],.26))continue
    da=Math.min(da,i)
    db=Math.min(db,j)
    break
  }
  if(!isFinite(da)||da===0&&db===0)return
  // A driver stopped short of the crossing (e.g. a red light) does
  // not claim it. Once inside, let that driver finish the manoeuvre.
  if(a.rate<.1&&da>0||b.rate<.1&&db>0)return
  const left=da-brakingDistance(x.speed),right=db-brakingDistance(y.speed)
  let first:boolean
  if(!da||!db)first=da<db
  // If neither can stop normally, compare the space left under hard
  // braking at 10 m/s². Otherwise favour the committed driver, then
  // distance to the conflict, with a stable tie-break for equal arrivals.
  else if(left<1.5&&right<1.5){
    const margin=da-x.speed*x.speed/20-(db-y.speed*y.speed/20)
    first=margin===0?x.id<y.id:margin<0
  }else if(left<1.5||right<1.5)first=left<right
  else first=Math.abs(da-db)>1?da<db:x.id<y.id
  const wait=first?b:a,gap=first?db:da,driver=first?y:x
  wait.limit=Math.min(wait.limit,Math.sqrt(6.6*Math.max(0,gap-1.5)))
  if(gap<=brakingDistance(driver.speed)+1.2)driver.urgentBrake=true
  return first?a:b
}
// Following distance alone can leave the next car parked across a
// junction. Wait on the near side until the queue on our exit moves.
function keepClear(follower:Plan,lead:Plan,turning:boolean){
  const a=follower.actor,b=lead.actor
  if(b.speed>3.5||!('route'in a)||!a.route||!('route'in b)||!b.route)return
  const r=a.route,s=b.route
  for(let i=r.current+1;i+1<r.line.length;i++){
    const p=r.line[i],d=p.d-r.s
    if(d>24)break
    const node=to(p.path),exit=r.line[i+1]
    if(node.links.length<3||(p.path.seg.road.bits|exit.path.seg.road.bits)&8)continue
    if(turning&&!insideJunction(p.path.seg)&&!(p.stop&1))continue
    // On short one-way exits a slowing queue can still be rolling
    // when the follower reaches the stop line. Waiting for a complete
    // stop leaves the follower in the crossing for the whole next phase.
    // Check the junction and zebra even when they share one stop upstream.
    if(b.speed>.5&&(!(node.signal&1)||!(to(exit.path).signal&1)||!exit.path.seg.road.one||exit.d-p.d>20))continue
    for(let j=s.current;j>0;j--){
      const q=s.line[j],past=s.s-q.d
      if(past>16)break
      if(to(q.path)!==node||exit.path.seg!==s.line[j+1].path.seg||exit.lane!==s.line[j+1].lane)continue
      let half=0
      for(const link of node.links)if(link!==p.path.seg&&link!==exit.path.seg&&link.road.idx>=2)
        half=Math.max(half,link.road.width*.5)
      // A turning car and a through car can share the same exit lane.
      // Wait at the approach light if we haven't crossed it yet.
      let gap=d-half-follower.where[0].l-.6
      for(let k=i;k>r.current;k--){
        const bar=r.line[k]
        if(bar.stop&1){
          const before=bar.d-r.s-bar.clearance-follower.where[0].l-.89
          if(before> -1)gap=Math.min(gap,before)
          break
        }
        if(!insideJunction(bar.path.seg))break
      }
      if(half&&gap> -1&&past<half+lead.where[0].l+2*follower.where[0].l+1.25)
        follower.limit=Math.min(follower.limit,Math.sqrt(6.6*Math.max(0,gap)))
      return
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
  if(!reservedA&&!reservedB){
    if(front>4)keepClear(a,b,parallel<=.8)
    if(other>4)keepClear(b,a,parallel<=.8)
  }
  let priority=Math.abs(parallel)<.56&&!reservedA&&!reservedB?crossPriority(a,b)??crossPriority(b,a):undefined
  if(!priority&&!reservedA&&!reservedB&&Math.abs(dx)<30&&Math.abs(dz)<30&&front> -5&&other> -5)
    priority=crossing(a,b)
  const hasPriority=priority?priority===a:reservedA||(!reservedB&&(
    parallel>.75?(Math.abs(front-other)>1?front<other:ax.id<bx.id):
    other<0?false:front<0?true:
    a.inside!==b.inside?a.inside:
    Math.abs(ax.speed-bx.speed)>2.2?ax.speed>bx.speed:ax.id<bx.id))
  const yieldTo=hasPriority?a:b,wait=hasPriority?b:a
  if(wait.goal<=0||wait.rate<.1)return
  const lead=hasPriority?other:front
  for(let i=1;i<times.length;i++){
    if(!overlap(wait.where[i],yieldTo.where[i],.21+times[i]*.055))continue
    // The taxi has priority at a crossing, but braking in front of
    // a faster taxi catching us from behind only closes the gap faster.
    const taxi=yieldTo.actor,heading=yieldTo.where[0],pose=wait.where[i]
    if(!('route'in taxi)&&lead< -p.l-q.l&&parallel>.85&&
      pose.s*heading.s+pose.c*heading.c>.85&&taxi.vx*pose.s-taxi.vz*pose.c>wait.rate)return
    const gap=times[i-1]
    const moving=parallel>.56?Math.max(0,yieldTo.actor.speed*parallel):0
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
  // Drivers who met corner to corner in a crossing would wait for each other
  // for good. After a while one of them at a time edges past the rest, close
  // enough to brush a mirror. If that is not enough to undo the knot, the next
  // turn goes on regardless, until the cars are clear of each other again.
  private turns=new WeakMap<Agent,{until:number;depth:number}>()
  /** How far, in metres, this driver may overlap another car just now. */
  squeezing(a:Agent,clock:number){
    const t=this.turns.get(a)
    return t&&clock<t.until?t.depth:0
  }
  private takeTurns(cars:Agent[],clock:number){
    for(const a of cars){
      if(!a.route)continue
      const t=this.turns.get(a)
      if(t&&clock<t.until){
        const touching=cars.some(b=>b!==a&&b.route&&Math.abs(b.x-a.x)<9&&Math.abs(b.z-a.z)<9&&separation(a,b)<.02)
        if(touching){
          // Wedged part of the way through: go on rather than hold up the rest.
          if(a.stuck>6)t.depth=9
          // Waiting for a light in there is no reason to keep the turn.
          if(a.stuck<20)t.until=Math.max(t.until,clock+1)
        }else if(a.speed>1.6)t.until=clock
        continue
      }
      if(a.stuck<9||t&&clock<t.until+6||a.route.speed(clock,a)<1)continue
      if(!knotted(a,cars))continue
      if(cars.some(b=>b!==a&&Math.abs(b.x-a.x)<14&&Math.abs(b.z-a.z)<14&&this.squeezing(b,clock)))continue
      this.turns.set(a,{until:clock+5,depth:a.stuck<20?.6:9})
    }
  }
  // In a tight merge both tangent projections can say "blocked" even
  // though one of the turning vehicles has room to straighten up. Check its
  // whole swept path at walking pace against the other drivers' forecasts.
  private clearToMove(i:number,count:number,clock:number,trams?:TramService){
    const plan=this.plans[i],a=plan.actor
    if(!('route'in a)||!a.route)return
    const squeeze=this.squeezing(a,clock)
    if((squeeze?Math.min(plan.goal,plan.limit):plan.goal)>.16||a.stuck<1&&(this.easing.get(a)??-1)<clock)return
    const speed=Math.min(1.52,squeeze?Infinity:plan.limit,a.route.speed(clock,a))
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
        if(!overlap(plan.where[t],stopped?b.where[0]:b.where[t],.127-room(a,b.actor,squeeze)))continue
        fill(plan,a,old)
        return
      }
    }
    if(squeeze)plan.limit=Infinity
    this.easing.set(a,clock+.48)
  }
  scan(cars:Agent[],player:VehicleState,people:readonly Pedestrian[],clock:number,trams?:TramService){
    this.takeTurns(cars,clock)
    let n=0
    const add=(a:Agent|VehicleState,v:number)=>{
      const p=this.plans[n]??={actor:a,where:times.map(empty),inside:false,goal:0,rate:0,limit:Infinity,sweep:[],sampled:false,span:0}
      p.limit=Infinity;p.sampled=false
      if('route'in a)a.urgentBrake=false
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

/** A car going the same way will move on, unless the two are entangled. */
const queued=(a:MovingShape,b:MovingShape)=>Math.cos(a.heading-b.heading)>=.95&&separation(a,b)>0
/** How far a driver undoing a knot may overlap this car. Never one in the same
 * queue, and never the taxi, a tram or a wreck. */
const room=(a:MovingShape,b:MovingShape,squeeze:number)=>
  squeeze&&'route'in b&&b.route&&!queued(a,b)?squeeze:0
/** Whether a driver is held by others crossing the way ahead rather than by a queue. */
function knotted(a:Agent,cars:Agent[]){
  const c=Math.cos(a.heading),s=Math.sin(a.heading)
  let held=false
  for(const b of cars){
    const x=b.x-a.x,z=b.z-a.z
    if(b===a||b.parked||Math.abs(x)>12||Math.abs(z)>12||Math.abs(b.y-a.y)>2.4)continue
    const along=s*x-c*z,side=Math.abs(c*x+s*z)
    if(along<0)continue
    if(queued(a,b)){if(side<1.6)return false}
    else if(b.route&&b.stuck>5&&separation(a,b)<2.5)held=true
  }
  return held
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
export function closing(a:Agent,old:MovingShape,group:MovingShape[],squeeze=0){
  for(const b of group){
    if(a===b||Math.abs(b.x-a.x)>13.6||Math.abs(b.z-a.z)>13.6||Math.abs(a.y-b.y)>2.4)continue
    const gap=separation(a,b)
    // At a zipper merge a leader's rear corner can swing slightly toward
    // the car behind. Keep a wider margin for the car still closing in.
    const ahead=(b.x-a.x)*(a.x-old.x)+(b.z-a.z)*(a.z-old.z)
    if(gap<(ahead>0?.15:.015)-room(a,b,squeeze)&&gap<separation(old,b)-.00001)return true
  }
  return false
}
