import {to,type RoadNode,type Segment} from '../geo'
import {fleetDimensions} from '../fleet'
import {lightPhase} from '../pavement'
import {signalAxis,secondPhase} from '../signals'
import type {Agent,Course} from '../traffic'

// Bumper gap a queued driver leaves, and the furthest a queue on the
// exit is looked for.
const gap=1.6,view=60
const lengthOf=(a:Agent)=>fleetDimensions[a.type].length
const half=(a:Agent)=>lengthOf(a)*.5
const across=(a:Segment,b:Segment)=>Math.abs(a.dx*b.dz-a.dz*b.dx)

// How far the crossing streets reach past the node along the exit.
// Zero when nothing crosses, such as where two carriageways merge.
function reach(node:RoadNode,entry:Segment,exit:Segment,least:number){
  if(node.links.length<3||(entry.road.bits|exit.road.bits)&8)return 0
  let edge=0
  for(const q of node.links){
    if(q===entry||q===exit||q.road.idx<least||q.road.bridge!==exit.road.bridge)continue
    if(across(q,exit)>.5)edge=Math.max(edge,q.road.width*.5+.6)
    else if(across(q,entry)>.5)edge=Math.max(edge,entry.road.width*.5+.6)
  }
  return edge
}

// The same measured back along the approach.
function crossed(node:RoadNode,entry:Segment){
  let edge=0
  for(const q of node.links)if(q!==entry&&q.road.idx>=2&&across(q,entry)>.5)edge=Math.max(edge,q.road.width*.5+.6)
  return edge
}

interface Box {
  /** Waypoint where the exit lane starts, and where a rear bumper is clear of the crossing. */
  exit:number
  clear:number
  /** Distance along the route to the near side of the first crossing. */
  near:number
  /** Lights on the way across, where nobody can wait without blocking the crossing. */
  lights:number[]
}

/** Room to wait at a second light without standing in the crossing before it.
 * Infinity for a light with no crossing that was itself entered at a light. */
function storage(r:Course,bar:number){
  const {line}=r,q=line[bar]
  if(q.storage!==undefined)return q.storage
  let from=q.d,space=Infinity
  for(let i=bar-1;i>0&&from-line[i].d<=32;i--){
    const p=line[i],edge=reach(to(p.path),p.path.seg,line[i+1].path.seg,space<Infinity?4:2)
    if(edge){
      if(space===Infinity)space=q.d-q.clearance-.34-p.d-edge
      from=p.d
    }
    if(space<Infinity&&p.stop&1)return q.storage=space
  }
  return q.storage=Infinity
}
/** Whoever entered on green clears the crossing instead of stopping across it. */
export const mustClear=(r:Course,bar:number,length:number)=>storage(r,bar)<length+6

/** The crossing a driver enters at a light, up to the first place to wait again. */
function box(r:Course,bar:number,length:number):Box|undefined{
  const {line}=r,lights:number[]=[]
  let exit=0,clear=0,near=0
  for(let i=bar;i+1<line.length;i++){
    const p=line[i]
    if(p.d-line[exit||bar].d>(exit?26:32))break
    if(i>bar&&p.stop&1){
      if(!mustClear(r,i,length))break
      lights.push(i)
    }
    const edge=reach(to(p.path),p.path.seg,line[i+1].path.seg,exit?4:2)
    if(edge){
      if(!exit)near=p.d-crossed(to(p.path),p.path.seg)-1.4
      exit=i;clear=p.d+edge
    }
  }
  if(exit)return {exit,clear,near,lights:lights.filter(i=>i<=exit)}
}

// The next light this driver can still stop for.
function nextBar(r:Course,front:number){
  for(let i=Math.max(1,r.current);i<r.line.length;i++){
    const q=r.line[i],d=q.d-r.s
    if(d>view)break
    if(q.stop&1&&d-front-q.clearance-.34>-1.1&&!mustClear(r,i,front*2))return i
  }
  return -1
}

interface Entry {car:Agent;route:Course;bar:number;stop:number;inside:boolean;green:boolean;claim?:boolean;track?:Track}

/** Hold drivers at the light until the whole vehicle fits beyond the crossing. */
export function reserveJunctions(cars:Agent[],clock:number,trams:readonly RailPath[]=[]){
  const entries:Entry[]=[],waiting:Entry[]=[]
  for(const car of cars){
    const route=car.route
    if(!route)continue
    route.held=undefined;route.holdAt=undefined
    const bar=nextBar(route,half(car))
    arrive(car,route,clock)
    late(car,route,clock)
    const e:Entry={car,route,bar,stop:Infinity,inside:true,green:false}
    entries.push(e)
    if(bar<0)continue
    const q=route.line[bar]
    e.stop=q.d-route.s-half(car)-q.clearance-.34
    e.green=lightPhase(clock,signalAxis(to(q.path),q.path.seg))!=='red'
    // Too close to stop with normal braking: already committed.
    e.inside=e.green&&car.speed*(.15+car.speed/9)>Math.max(0,e.stop)+.3
    if(!e.inside&&e.stop<Math.max(14,car.speed*(1.1+car.speed/5)))waiting.push(e)
  }
  // Whoever is closest to the line on green chooses first. Drivers on red
  // never reserve space, but a jump start must still respect a full exit.
  // Anyone kept there on green by a stream of cross traffic goes before that:
  // whoever can still stop then leaves a gap, longest wait first.
  const since=(e:Entry)=>e.green&&clock-e.route.refused>5?e.route.refused:Infinity
  waiting.sort((a,b)=>Number(b.green)-Number(a.green)||(since(a)<since(b)?-1:since(a)>since(b)?1:0)||a.stop-b.stop||a.car.id-b.car.id)
  for(const e of waiting){
    // The red light itself holds everyone who won't jump it.
    if(!e.green&&!e.car.driver?.bold&&e.route.line[e.bar]!==e.route.early&&
      lightPhase(clock+.25,signalAxis(to(e.route.line[e.bar].path),e.route.line[e.bar].path.seg))==='red')continue
    const area=box(e.route,e.bar,lengthOf(e.car))
    if(!area)continue
    const space=fits(e,area,entries,clock)
    if(space&&passes(e,area,entries,trams,since(e)<Infinity?1:0)){e.inside=e.green;continue}
    e.route.held=e.route.line[e.bar]
    if(!space||!e.green||e.stop>3)continue
    e.claim=since(e)<Infinity
    e.route.refused=Math.min(e.route.refused,clock)
  }
}

// Note when a driver enters a crossing, and forget it once the tail is out.
function arrive(car:Agent,r:Course,clock:number){
  const front=r.s+half(car)
  let near=Infinity
  for(let i=Math.min(r.line.length-2,r.current+3);i>0&&front-r.line[i].d<70;i--){
    const q=r.line[i]
    if(!(q.stop&1)||front<q.d-q.clearance+.76)continue
    const area=box(r,i,lengthOf(car))
    if(area&&r.s-half(car)<area.clear)near=area.near
    r.refused=Infinity
    break
  }
  // A second light on the same crossing doesn't send anyone to the back of the line.
  r.edge=near
  if(near===Infinity)r.entered=Infinity
  else if(r.entered===Infinity)r.entered=clock
}

// A stop bar can be well short of the crossing. Anyone who passes it as the
// light changes waits again before the cross traffic, if there is room to.
function late(car:Agent,r:Course,clock:number){
  const front=r.s+half(car)
  for(let i=Math.min(r.line.length-2,r.current+3);i>0;i--){
    const q=r.line[i]
    if(!(q.stop&1)||mustClear(r,i,lengthOf(car)))continue
    if(front<q.d-q.clearance+.76)continue
    if(front-q.d>26||lightPhase(clock,signalAxis(to(q.path),q.path.seg))!=='red')return
    const area=box(r,i,lengthOf(car))
    if(area&&area.near-front>-.3&&car.speed*(.15+car.speed/9)<Math.max(0,area.near-front)+.3)r.holdAt=area.near
    return
  }
}

// Time to cover a distance from the current speed, pulling away at 2 m/s².
function reachTime(v:number,d:number){
  if(d<=0)return 0
  const top=Math.max(v,6.5),ramp=(top*top-v*v)/4
  return d<ramp?(Math.sqrt(v*v+4*d)-v)/2:(top-v)/2+(d-ramp)/top
}

export interface Track {x:Float32Array;z:Float32Array;n:number}
/** A tram as the junctions see it: where its body is and where the rails take it. */
export interface RailPath extends Mover {x:number;y:number;z:number;width:number;track():Track}
// The lane every two metres from the vehicle's tail to where its middle ends up.
// Being let through extends it, so what was sampled before is only reused as far as it goes.
function track(e:Entry,ahead:number):Track{
  const tail=half(e.car),n=Math.max(2,Math.min(36,Math.ceil((ahead+tail)/2)+1)),old=e.track
  if(old&&old.n>=n)return old.n===n?old:{x:old.x,z:old.z,n}
  const x=new Float32Array(n),z=new Float32Array(n)
  for(let i=0;i<n;i++){
    if(old&&i<old.n){x[i]=old.x[i];z[i]=old.z[i];continue}
    const p=e.route.target(i*2-tail)
    x[i]=p.x;z[i]=p.z
  }
  return e.track={x,z,n}
}

/** Nobody sets off into the path of a driver who still has to clear the crossing.
 * After a long wait on green, `allow` lets one through that has to give way to a single
 * other vehicle on the way. It takes at least three to block each other. */
function passes(e:Entry,area:Box,entries:Entry[],trams:readonly RailPath[],allow:number){
  const {car,route:r}=e,a=track(e,area.clear+half(car)-r.s),w=fleetDimensions[car.type].width
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
  for(let i=0;i<a.n;i++){
    west=Math.min(west,a.x[i]);east=Math.max(east,a.x[i])
    north=Math.min(north,a.z[i]);south=Math.max(south,a.z[i])
  }
  for(const o of trams){
    if(Math.abs(o.x-car.x)>75||Math.abs(o.z-car.z)>75||Math.abs(o.y-car.y)>4)continue
    if(!apart(car,a,o,o.track(),(w+o.width)*.5+.35))return false
  }
  for(const o of entries){
    const b=o.car
    if(o===e||Math.abs(b.x-car.x)>75||Math.abs(b.z-car.z)>75||Math.abs(b.y-car.y)>4)continue
    // Whoever waits at another light only matters up to its line, and so does
    // anyone let through who has stopped again before the first lane.
    const shy=b.stuck>1.5&&(o.route.entered===Infinity||o.route.s+half(b)<o.route.edge+.4)
    const line=o.route.holdAt!==undefined?o.route.holdAt-o.route.s-half(b):
      o.claim?46:shy?0:o.bar<0||o.inside?46:o.stop
    // Too far to reach this driver's path from there.
    const far=Math.max(0,line)+half(b)+6
    if(b.x<west-far||b.x>east+far||b.z<north-far||b.z>south+far)continue
    // Lanes that set off side by side stay beside each other in a turn.
    // Opposing turns need more, because each cuts across the other's corner.
    const beside=o.route.line.some(p=>p.path.seg===r.line[e.bar].path.seg)
    if(beside&&!r.bus&&!o.route.bus&&o.route.line.some(p=>p.path.seg===r.line[area.exit+1].path.seg))continue
    const pad=(w+fleetDimensions[b.type].width)*.5+(beside?.35:.75)
    if(!apart(car,a,{speed:b.speed,stuck:b.stuck,length:lengthOf(b)},track(o,Math.max(0,line)),pad)&&--allow<0)return false
  }
  return true
}

interface Mover {speed:number;stuck:number;length:number}
/** Whether two vehicles keep out of each other's way at every place their paths cross. */
function apart(car:Agent,a:Track,b:Mover,q:Track,pad:number){
  const own=lengthOf(car)
  let first=-1,last=0,from=0,until=0
  for(let i=0;i+1<a.n;i++)for(let j=0;j+1<q.n;j++){
    const dx=a.x[i]-q.x[j],dz=a.z[i]-q.z[j],d2=dx*dx+dz*dz
    if(d2>pad*pad){
      // Samples are at most two metres apart, so skip those still out of reach.
      if(d2>(pad+4)*(pad+4))j+=Math.floor((Math.sqrt(d2)-pad)/2.01)-1
      continue
    }
    // Standing in that driver's way already, so somebody has to move first.
    if(i*2<=own&&j*2>=b.length)return true
    // Following or merging into the same lane isn't a crossing path.
    const ax=a.x[i+1]-a.x[i],az=a.z[i+1]-a.z[i],bx=q.x[j+1]-q.x[j],bz=q.z[j+1]-q.z[j]
    if(Math.atan2(Math.abs(ax*bz-az*bx),ax*bx+az*bz)<.35)continue
    if(first<0){first=i;from=j}
    last=i;from=Math.min(from,j);until=Math.max(until,j)
  }
  if(first<0)return true
  const nose=(i:number,v:number,length:number)=>reachTime(v,i*2-length-1),tail=(i:number,v:number)=>reachTime(v,i*2+1)
  // Only count on someone who is about to be out of the way. Anyone with
  // further to go may have to give way to a third driver first.
  return b.stuck<2&&until*2-b.length<20&&nose(first,car.speed,own)>tail(until,b.speed)+.3||
    tail(last,car.speed)+1.6<nose(from,b.speed,b.length)
}

function fits(e:Entry,{exit,clear,lights}:Box,entries:Entry[],clock:number){
  const {car,route:r}=e,axis=(i:number)=>signalAxis(to(r.line[i].path),r.line[i].path.seg)
  for(const i of lights){
    // A light on the other half of the cycle is always red from here.
    if(secondPhase(axis(i))!==secondPhase(axis(e.bar)))continue
    const q=r.line[i],d=Math.max(0,q.d-q.clearance-r.s-half(car))
    // Launch and turning speed, measured to the second stop line.
    const time=.6+d/Math.min(7.5,(Math.max(car.speed,3)+7.5)*.5)
    if(lightPhase(clock+time,axis(i))==='red')return false
  }
  return room(e,exit,clear,entries,clock)>=lengthOf(car)
}

// Space between the crossing and the back of the queue on the exit lane,
// once every vehicle already on its way there has taken its place.
function room(e:Entry,exit:number,clear:number,entries:Entry[],clock:number){
  const {route:r}=e,line=r.line,first=line[exit+1]
  let free=clear+view
  const starts=new Map<Segment,number>()
  for(let i=exit+1;i<line.length&&line[i-1].d<free;i++){
    const q=line[i]
    starts.set(q.path.seg,i)
    if(q.stop&1&&!mustClear(r,i,lengthOf(e.car))&&lightPhase(clock,signalAxis(to(q.path),q.path.seg))!=='green')
      free=Math.min(free,q.d-q.clearance-.34)
  }
  if(r.waiting)free=Math.min(free,r.line.at(-1)!.d-6)
  const queue:{at:number;car:Agent}[]=[]
  let coming=0
  for(const o of entries){
    if(o===e)continue
    const b=o.route,on=b.line[b.current+1],i=starts.get(on.path.seg)
    if(i!==undefined&&line[i].path.rev===on.path.rev&&
      (line[i].lane===on.lane||b.merge?.source.lane===line[i].lane)){
      const at=line[i-1].d+b.s-b.line[b.current].d
      if(at>line[exit].d-1){queue.push({at,car:o.car});continue}
    }
    // Everything before a driver's next light is already under way.
    for(let j=b.current+2;j<b.line.length&&b.line[j-1].d-b.s<45;j++){
      const q=b.line[j]
      if(o.bar>=0&&j>o.bar&&!o.inside)break
      if(q.path.seg===first.path.seg&&q.path.rev===first.path.rev&&q.lane===first.lane){
        coming+=lengthOf(o.car)+gap
        break
      }
    }
  }
  queue.sort((a,b)=>b.at-a.at)
  for(const {at,car} of queue){
    const rear=at-half(car)
    free=Math.min(car.speed<1?free:free-lengthOf(car)-gap,rear+3*car.speed)
    if(car.speed<1)free=Math.min(free,rear)
  }
  return free-clear-coming-gap
}
