import {signalAxis} from '../../src/signals.ts'
import {steeringLock} from '../../src/physics/steering.ts'
// Route follower used only in browser acceptance tests. Read the route, obey
// lights and choose a steering angle, throttle and brake for a virtual gamepad.
import {angle,clamp,delta,dist,factor,heading,laneOffset,mix,to} from '../../src/geo.ts'
import {lightPhase,stopLine} from '../../src/pavement.ts'

const move=(p,h,d,k=0)=>({x:p.x+d*Math.sin(h)+k*Math.cos(h),z:p.z-d*Math.cos(h)+k*Math.sin(h)})
// Choose a legal approach before making a turn. On a roundabout the
// small angle between two adjacent arc segments says very little about
// the manoeuvre. Read the exit bearing and the painted lane arrows.
function approachLane(l,route,preferred){
  const r=l.seg.road
  if(l.rev||!r.turns||r.forward<2)return preferred
  const arrows=r.turns.split('|').reverse() // lane 0 is at the right kerb
  if(arrows.length!==r.forward)return preferred
  const legs=route.legs
  let end=legs.indexOf(l)
  while(legs[end+1]?.seg.road===r)end++
  const next=legs[end+1]
  if(!next||legs[end].seg!==r.segments.at(-1))return preferred
  const bend=delta(angle(legs[end]),angle(next))
  let intent=Math.abs(bend)<.64?'through':bend>0?'right':'left'
  if(r.bits&8)intent=next.seg.road.bits&8?'left':'through'
  else if(next.seg.road.bits&8){
    const exit=legs.slice(end+1).find(p=>!(p.seg.road.bits&8))
    if(exit&&Math.abs(delta(angle(legs[end]),angle(exit)))>2.4)intent='reverse'
  }
  const permits=a=>a.split(';').includes(intent)
  const lane=arrows.findIndex(permits)
  return lane<0||permits(arrows[preferred])?preferred:lane
}
const offset=(l,route,node)=>{
  const r=l.seg.road
  const nextTurn=route.legs.find((p,i)=>p.along>l.along&&p.along<l.along+149&&Math.abs(delta(angle(route.legs[i-1]),angle(p)))>1.08)
  const outer=!!nextTurn&&delta(angle(l),angle(nextTurn))>0
  const rightmost=!!(r.bits&8)||r.lanes<=2||outer||(!r.one&&r.lanes===4)||l.along<45||(!nextTurn&&r.one&&r.lanes===3)
  // Align with traffic.ts at the Trg Nikole Pašića splitter. The node
  // represents the centre of the joined three-lane carriageway.
  const taper=r.id===1149953247?clamp(3.27-.296*(node.x-280.7),0,3.27)
    :r.id===150899570?clamp(1.64-.18*(node.x-280.7),0,1.64)
    :r.id===23078542?3.25*clamp((node.x-99.3)/9.2):0
  const preferred=approachLane(l,route,rightmost?0:1)
  let lane=preferred
  // Get into the kerb lane while still cruising on a wide boulevard.
  // Otherwise a taxi that holds the middle lane until the last map node
  // can cut across a car already on its right just as both start braking.
  const last=route.legs.at(-1)
  const remaining=route.distance-l.along-(node===l.end?l.distance:0)
  if(preferred===1&&remaining<62&&route.destination.curb&&last.seg.road.one&&
      last.seg.road.lanes>=3&&r.one&&Math.abs(delta(angle(l),angle(last)))<.29&&
      !nextTurn&&approachLane(l,route,0)===0){
    const f=clamp((remaining-23)/39)
    lane=f*f*(3-2*f)
  }
  return laneOffset(r,l.rev,lane)+taper
}
const stop={steer:0,throttle:0,brake:1}

function roadLine(route,target){
  const points=[],signs=[]
  let total=0
  const push=(p,l)=>{
    const prev=points.at(-1)
    if(prev){
      const n=dist(prev,p)
      if(n<.05)return
      total+=n
    }
    const q={...p,d:total,road:l.seg.road,limit:l.seg.road.limit}
    if(prev&&points.length>=2){
      const a=points.at(-2)
      const turn=Math.abs(delta(heading(a,prev),heading(prev,q)))
      if(turn>.19)prev.bend=turn
    }
    points.push(q)
  }
  for(let j=0;j<route.legs.length;j++){
    const l=route.legs[j],q=route.legs[j+1],a=angle(l),u=offset(l,route,l.end)
    if(!j)push(move(l.start,a,0,offset(l,route,l.start)),l)
    if(!q){push(target,l);break}
    const turn=delta(a,angle(q)),v=offset(q,route,l.end)
    const k=.5*(u+v)/Math.max(.72,Math.cos(turn*.5))
    push(move(l.end,a+.5*turn,0,k),l)
    const node=to(l)
    if(node.signal&1&&(!node.direction||(node.direction>0)!==l.rev)){
      // Map nodes may sit at the centre of a junction, or on a crosswalk.
      const buffer=Math.max(stopLine(node,l.seg)+2.1,node.signal&2?8.2:6.3)
      signs.push({d:total-buffer,dir:signalAxis(node,l.seg,a)})
    }
  }
  const end=total
  push(move(target,target.heading,10),route.legs.at(-1))
  return {points,signs,end,current:0}
}
function project(s,path){
  const {points:v,current}=path
  let best=Infinity,d=0
  for(let i=Math.max(0,current-2);i<Math.min(current+8,v.length-1);i++){
    const a=v[i],b=v[i+1],u=factor(s.x,s.z,a,b)
    const gap=Math.hypot(s.x-mix(a.x,b.x,u),s.z-mix(a.z,b.z,u))+.65*(1-Math.cos(s.heading-heading(a,b)))
    if(gap<best){
      best=gap;path.current=i;d=mix(a.d,b.d,u)
    }
  }
  return {d,gap:best}
}

function pointAt(path,d){
  const v=path.points
  for(let i=path.current;i<v.length-1;i++){
    const a=v[i],b=v[i+1]
    if(d<=b.d){
      const u=clamp((d-a.d)/(b.d-a.d))
      return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u)}
    }
  }
  return v.at(-1)
}

// Predict our front corners on the steering arc over the next 2 s. Integrate
// from the rear axle so that a stopped car can judge a tight turning gap.
function safeSpeed(s,path,d,locals,wish,steer){
  const v=Math.max(0,s.speed),h=s.heading,c=Math.cos(h),u=Math.sin(h)
  let wanted=wish
  const poses=[]
  const circle=path.points.slice(path.current,path.current+8).some(p=>p.d-d<22&&(p.road.bits&8))
  let rear=move(s,h,-1.075),turn=h,wheel=s.steer,m=0
  for(let step=1;step<=16;step++){
    const t=step*.15,ds=.15*Math.max(.64,v+clamp(wish-v,-2*t,1.4*t))
    const a=pointAt(path,d+m+2.78+.45*v)
    const goal=step===1?steer:Math.atan(4.3*Math.sin(heading(rear,a)-turn)/Math.max(1,dist(rear,a)))
    wheel+=clamp(clamp(goal,-.54,.54)-wheel,-.16,.16)
    const yaw=ds*Math.tan(wheel)/2.15
    rear=move(rear,turn+.5*yaw,ds);turn+=yaw;m+=ds
    poses.push({...move(rear,turn,1.075),h:turn,c:Math.cos(turn),u:Math.sin(turn),t,m})
  }
  for(const b of locals){
    const lead=(b.x-s.x)*u-(b.z-s.z)*c
    if(lead< -b.length*.5||Math.abs(b.y-s.y)>3)continue
    const l=b.length*.5,w=b.width*.5,h=b.heading
    const co=Math.cos(h),si=Math.sin(h)
    // The sweep below extrapolates constant velocity. A driver in our
    // lane can brake for a light or a queue. Leave enough room for that
    // case too, including the delay as the Yugo's brake pressure builds.
    const aligned=c*co+u*si,side=Math.abs((b.x-s.x)*c+(b.z-s.z)*u)
    if(lead>0&&aligned>.8&&side<w+.78){
      const gap=lead-1.75-l*aligned-w*Math.abs(u*co-c*si)
      const speed=Math.max(0,b.vx*u-b.vz*c)
      const room=gap-.95-.35*v+speed*speed/(2*7.75)
      wanted=Math.min(wanted,Math.sqrt(2*3.5*Math.max(0,room)))
    }
    for(const p of poses){
      const x=b.x+p.t*b.vx-p.x,z=b.z+p.t*b.vz-p.z
      const cc=Math.abs(Math.cos(p.h-h)),ss=Math.abs(Math.sin(p.h-h))
      // A crossing driver can turn while we brake at a roundabout.
      // Reserve an extra quarter metre for that lateral motion.
      const pad=.15+clamp(.028*v,0,.25)+(circle?.26:0)*ss
      if(Math.abs(x*p.c+z*p.u)>.78+cc*w+ss*l+pad||Math.abs(x*p.u-z*p.c)>1.75+ss*w+cc*l+pad)continue
      if(Math.abs(x*co+z*si)>w+cc*.78+ss*1.75+pad||Math.abs(x*si-z*co)>l+ss*.78+cc*1.75+pad)continue
      wanted=Math.min(wanted,Math.sqrt(Math.max(0,p.m-.62-.24*v-(circle?.2:0)*ss)*4.9))
      break
    }
  }
  return wanted
}

export class Chauffeur{
  track
  plan
  gap=0
  road=''
  report=''
  pedestrianGap=Infinity
  highest=0
  distance=0
  constructor(game,options){this.game=game;this.options=options}
  pedals(dt){
    const {state:s,taxi:t,traffic,trams}=this.game
    this.distance+=Math.abs(s.speed)*dt
    this.report='waiting'
    if(!t.active||t.locked||!t.target)return stop
    const route=t.rides.route,target=t.target
    if(route&&route!==this.plan){
      this.track=roadLine(route,target)
      this.plan=route
    }
    const path=this.track
    if(!path)return stop
    const {d,gap}=project(s,path)
    this.gap=gap
    const left=path.end-d
    this.left=left
    if(left<1.12||dist(s,target)<1.25)return stop
    const v=path.points
    this.road=v[path.current+1]?.road?.name
    const local=[]
    traffic.colliders(s.x,s.z,31,local)
    trams.colliders(s.x,s.z,31,local)
    this.highest=Math.max(this.highest,local.length)
    const c=Math.cos(s.heading),u=Math.sin(s.heading)
    for(const person of this.game.people.crossingUsers){
      const x=person.x-s.x,z=person.z-s.z
      if(x*x+z*z>32**2||Math.abs(person.y-s.y)>2.5)continue
      const side=Math.abs(x*c+z*u)-.78,lead=Math.abs(x*u-z*c)-1.75
      this.pedestrianGap=Math.min(this.pedestrianGap,Math.hypot(Math.max(0,side),Math.max(0,lead)))
      if(!person.crossing)continue
      local.push({x:person.x,y:person.y,z:person.z,heading:person.heading,width:1.1,length:1.1,
        vx:Math.sin(person.heading)*person.pace,vz:-Math.cos(person.heading)*person.pace})
    }
    let desired=Math.min(this.options.speed,Math.sqrt(3.95*Math.max(0,left-1.12)))
    this.report='cruise'
    if(t.pickup&&t.fare.intro)desired=Math.min(desired,4.45)
    for(let i=Math.max(0,path.current-3);i<v.length;i++){
      const p=v[i],ahead=p.d-d
      if(ahead>49)break
      if(ahead< -5)continue
      const cap=p.road.bits&8?4.9:Math.min(this.options.speed,(p.limit||35)/3.6)
      const bend=p.bend?clamp(7.8/Math.tan(.5*p.bend),9,100):400
      desired=Math.min(desired,Math.sqrt(Math.min(cap*cap,bend)+4.9*Math.max(0,ahead-6.8)))
    }
    for(const p of path.signs){
      const room=p.d-d
      if(room< -1.1||room>40)continue
      const phase=lightPhase(traffic.clock,p.dir)
      if(phase==='red'||phase==='amber'&&room>s.speed*1.45){
        desired=Math.min(desired,Math.sqrt(Math.max(0,room-.48)*5.4))
        this.report='signal'
      }
    }
    const rear=move(s,s.heading,-1.075)
    const point=pointAt(path,d+2.78+.45*Math.max(0,s.speed))
    const lock=steeringLock(s.speed)
    const steer=clamp(Math.atan(4.3*Math.sin(heading(rear,point)-s.heading)/Math.max(1,dist(rear,point)))/lock,-1,1)
    const wanted=safeSpeed(s,path,d,local,desired,steer*lock)
    this.desired=desired
    if(wanted<desired-.1)this.report='yield'
    const error=wanted-s.speed
    const brake=wanted<.3?.86:clamp(-.22*error-.03)
    return {steer,throttle:brake>0?0:clamp(.11+error*.64),brake}
  }
}
