import {inService} from './area'
import {vehicleControl} from './signals'
import alleys from './alleys.json'
import {
  type XZ, type XYZ, type RoadNode, type Segment, type Road, type Travel, type Snapped, type Roads,
  angle, delta, dist, factor, inside, mix, onMap, permitted, to
} from './geo'

export interface Destination extends XZ {
  title:string
  detail:string
  heading?:number
  alias?:string
  landmark?:boolean
  curb?:boolean
  /** Retained on reroutes, even after the driver leaves the service area. */
  fare?:boolean
}
export type Position=XYZ&{heading:number}
export interface Leg extends Travel {start:XZ;end:XZ;distance:number;along:number}
export interface Route {
  destination:Destination
  legs:Leg[]
  points:XZ[]
  distance:number
  start:Snapped
  end:Snapped
}

interface State extends Travel {
  prev?:State
  node:RoadNode
  g:number
  f:number
}
class Queue {
  a:State[]=[]
  push(s:State){
    const a=this.a
    let i=a.length
    while(i>0&&s.f<a[(i-1)>>1].f){
      a[i]=a[(i-1)>>1]
      i=(i-1)>>1
    }
    a[i]=s
  }
  pop(){
    const a=this.a,root=a[0],tail=a.pop()!
    if(!a.length)return root
    let i=0
    while(i*2+1<a.length){
      let j=i*2+1
      if(j+1<a.length&&a[j+1].f<a[j].f)j++
      if(tail.f<=a[j].f)break
      a[i]=a[j];i=j
    }
    a[i]=tail
    return root
  }
}

type Scope='zoned'|'service'|undefined
function snap(roads:Roads,p:XZ,normal:boolean,scope:Scope,position?:Position){
  const contains=scope==='service'?inService:scope==='zoned'?inside:onMap
  const pad=scope?(position?1:20):7
  for(const radius of [45,145,440,960]){
    const q=roads.snap(p.x,p.z,radius,position?.y,normal,position?.heading)
    if(q&&contains(q.x,q.z,pad))return q
  }
  return null
}
// Service roads that run into a house, listed by scripts/alleys.mjs. One stays
// open to a trip that has no other way.
const walled=new Set(alleys)
function cost(road:Road){
  const limited=Math.min(road.idx<2?20:road.idx<4?37:road.idx<10?55:92,Math.max(10,road.limit))
  return (walled.has(road.id)?60:road.idx===0?1.75:road.idx<4?1.11:1)*92/limited
}
function turnCost(a:Travel,b:Travel){
  const bend=delta(angle(a),angle(b))
  const turn=Math.abs(bend)
  if(turn>2.75)return 220
  if(turn<.36)return 0
  return turn*(bend<0?47:24)+(a.seg.road.name!==b.seg.road.name?6:0)
}
function routeFrom(start:Snapped,end:Snapped,goal:Destination,path:Travel[]):Route {
  const legs:Leg[]=[],points:XZ[]=[{x:start.x,z:start.z}]
  let along=0
  for(let i=0;i<path.length;i++){
    const tr=path[i]
    const last=points[points.length-1],next=i===path.length-1?end:to(tr)
    const distance=dist(last,next)
    if(distance<.01)continue
    const p={x:next.x,z:next.z}
    legs.push({...tr,start:last,end:p,distance,along})
    points.push(p)
    along+=distance
  }
  return {destination:goal,legs,points,distance:along,start,end}
}
// A* with partial start/end segments. At turn restrictions the incoming edge
// is part of the key, so an illegal turn does not mask a different legal approach.
function find(start:Snapped,end:Snapped,goal:Destination,heading:number,scope:Scope){
  const approach = (rev:boolean)=>!goal.curb||goal.heading===undefined||
    Math.cos(end.seg.angle+(rev?Math.PI:0)-goal.heading)>.25
  const forward=Math.cos(start.seg.angle-heading)*(start.t>end.t?-1:1)>-.23
  if(start.seg===end.seg&&approach(start.t>end.t)&&(forward||!goal.curb)&&(end.t>=start.t||!start.seg.road.one)){
    return routeFrom(start,end,goal,[{seg:start.seg,rev:start.t>end.t}])
  }
  const q=new Queue(),score=new Map<RoadNode|Segment,number>(),against=new Map<RoadNode|Segment,number>()
  let finish:State|undefined,distGoal=Infinity
  const offer=(prev:State|undefined,seg:Segment,rev:boolean,g:number)=>{
    const node=rev?seg.a:seg.b
    if(scope&&node[scope]===false)return
    const d=g+Math.hypot(node.x-end.x,node.z-end.z)
    const key=seg
    const scores=rev?against:score
    if((scores.get(key)??Infinity)<=g||d>=distGoal)return
    scores.set(key,g)
    q.push({node,prev,seg,rev,g,f:d})
  }
  const init=(rev:boolean)=>{
    const length=start.seg.length*(rev?start.t:1-start.t)
    const reverse=Math.cos(start.seg.angle-heading)*(rev?-1:1)<-.23
    // A Yugo cannot make a U-turn from the curb on most two-way streets.
    // Preserve the reverse option for a car facing a genuine dead end.
    offer(undefined,start.seg,rev,length*cost(start.seg.road)+(reverse?(goal.curb?250000:6000):0))
  }
  init(false)
  if(!start.seg.road.one)init(true)
  while(q.a.length){
    const a=q.pop()
    if(a.f>=distGoal)break
    const n=a.node
    if(a.g>(a.rev?against:score).get(a.seg)!)continue
    for(const seg of n.links){
      const rev=seg.b===n
      if(rev&&seg.road.one||!permitted(a,seg))continue
      // Avoid sending drivers down service spurs to bypass a turn ban.
      if(a.seg===seg)continue
      const next={seg,rev}
      if(Math.abs(delta(angle(a),angle(next)))>2.65&&Math.max(a.seg.road.width,seg.road.width)<10.5)continue
      const signal=vehicleControl(n,a.seg)
      const control=(signal&1?31:signal&4?16:0)
      const g=a.g+turnCost(a,next)+control
      if(seg===end.seg&&approach(rev)){
        const finishCost=g+seg.length*(rev?1-end.t:end.t)*cost(seg.road)
        if(finishCost<distGoal){
          finish={...next,prev:a,node:to(next),g:finishCost,f:finishCost}
          distGoal=finishCost
        }
      }else offer(a,seg,rev,g+seg.length*cost(seg.road))
    }
  }
  if(!finish)return null
  const line:Travel[]=[]
  for(let p:State|undefined=finish;p;p=p.prev)line.push({seg:p.seg,rev:p.rev})
  return routeFrom(start,end,goal,line.reverse())
}
export function routeBetween(roads:Roads,car:Position,goal:Destination){
  if(!onMap(goal.x,goal.z,10))return null
  if(goal.fare&&!inService(goal.x,goal.z,20))return null
  // Allow a driver who left mid-fare to navigate back to the service area.
  const scope=goal.fare&&inService(car.x,car.z)?'service':
    inside(car.x,car.z,1)&&inside(goal.x,goal.z,20)?'zoned':undefined
  const start=snap(roads,car,false,scope,car),end=goal.curb?roads.snap(goal.x,goal.z,24,undefined,true,goal.heading):snap(roads,goal,true,scope)
  if(!start||!end||goal.fare&&!inService(end.x,end.z,20))return null
  const route=find(start,end,goal,car.heading,scope)
  if(route)return route
  if(start.seg.road.idx<2){
    const other=snap(roads,car,true,scope,car)
    if(other)return find(other,end,goal,car.heading,scope)
  }
  return null
}
export type Direction='left'|'right'|'straight'|'uTurn'|'destination'|'slightLeft'|'slightRight'|'circle'
export interface Maneuver {
  direction:Direction
  distance:number
  remaining:number
  street:string
}
export function lengthLabel(m:number) {
  return m>=995?(m/1000).toFixed(1)+' km':Math.max(0,Math.round(m/(m>180?10:5)))*(m>180?10:5)+' m'
}

export class Navigation {
  route?:Route
  line?:XZ[]
  step?:Maneuver
  private index=0
  private since=0
  private lost=0
  /** How often the driver has left the suggested route. */
  detours=0
  private retry=0
  constructor(public roads:Roads,private notify:(s:string)=>void){}
  clear(){this.route=undefined;this.line=undefined;this.step=undefined}
  use(route:Route){
    this.route=route;this.line=route.points.slice()
    this.index=this.since=this.lost=this.retry=0
    this.step=undefined
  }
  update(dt:number,p:Position){
    const route=this.route
    if(!route)return
    this.since+=dt;this.retry-=dt
    if(this.step&&this.since<.12)return
    const {legs,distance,destination}=route
    if(!legs.length||dist(p,route.end)<(destination.curb?6:15)&&Math.abs(p.y-route.end.y)<3.5){
      this.notify('Arrived · '+destination.title);this.clear();return
    }
    let nearest=Infinity,best=this.index,along=0
    for(let i=Math.max(0,this.index-5);i<Math.min(this.index+25,legs.length);i++){
      const a=legs[i],t=factor(p.x,p.z,a.start,a.end)
      const d=(p.x-mix(a.start.x,a.end.x,t))**2+(p.z-mix(a.start.z,a.end.z,t))**2
      const measure=d+2.3*(1-Math.cos(angle(a)-p.heading))+.05*Math.abs(i-this.index)
      if(measure<nearest){nearest=measure;best=i;along=a.along+a.distance*t}
    }
    this.lost=nearest>19**2?this.lost+this.since:0
    this.since=0
    if(this.lost>.86&&this.retry<=0){
      const reroute=routeBetween(this.roads,p,route.destination)
      if(reroute){
        this.use(reroute);this.detours++;this.notify('Route updated')
        return
      }
      this.retry=5
    }
    this.index=best
    this.line=[{x:p.x,z:p.z},...route.points.slice(best+1)]
    const remaining=distance-along
    if(Math.abs(delta(p.heading,angle(legs[best])))>2.35&&nearest<220&&!(legs[best].seg.road.bits&8)){
      this.step={direction:'uTurn',street:legs[best].seg.road.name||'Rejoin route',distance:0,remaining}
      return
    }
    let firstRound=-1
    for(let i=best+1;i<legs.length;i++){
      const a=legs[i-1],b=legs[i],r=b.seg.road
      if(r.bits&8){
        if(firstRound===-1)firstRound=i
        continue
      }
      const circle=firstRound!==-1||!!(a.seg.road.bits&8)
      const bend=delta(angle(a),angle(b))
      const deg=Math.abs(bend)*180/Math.PI
      const name=r.name
      if(!circle&&(deg<24||deg<46&&(to(a).links.length<3||name===a.seg.road.name)))continue
      let street=name
      for(let j=i+1;j<legs.length&&legs[j].along-b.along<115&&!street;j++)street=legs[j].seg.road.name
      const direction:Direction=circle?'circle':deg>148?'uTurn':deg<52?bend>0?'slightRight':'slightLeft':bend>0?'right':'left'
      const next=firstRound>=0?legs[firstRound].along:b.along
      this.step={direction,distance:Math.max(0,next-along),street:street||destination.title,remaining}
      return
    }
    this.step={direction:'destination',street:destination.title,distance:remaining,remaining}
  }
}

