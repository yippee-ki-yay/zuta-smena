import type {RoadNode,Segment} from './geo'

// The two halves of the 32-second cycle are normally selected by heading.
// At an oblique intersection both streets can fall in the same half.
export const secondPhase=(bearing:number)=>Math.cos(bearing*2-.32)<0
// A short link from a signalised zebra to the centre of the same junction
// has no second stop in either direction. Cars enter at the zebra and can
// clear the junction after a turn. Pedestrians still use the light phase.
const insideLights=new WeakSet<Segment>()
export const insideJunction=(s:Segment)=>insideLights.has(s)
export function vehicleControl(n:RoadNode,s:Segment){
  if(n.direction&&n.direction!==(s.b===n?1:-1))return 0
  return insideJunction(s)?n.signal&~1:n.signal
}

// Street furniture uses a representative segment for both directions.
// Check the actual incoming arm when the pole faces the other way.
export function repeatsLight(n:RoadNode,s:Segment,sign:number){
  return n.links.some(q=>insideLights.has(q)&&
    (q.b===n?1:-1)*sign*(q.dx*s.dx+q.dz*s.dz)>.84)
}

const axes=new WeakMap<RoadNode,Map<Segment,number>>()
export function signalAxis(node:RoadNode,seg:Segment,bearing=seg.angle){
  return axes.get(node)?.get(seg)??bearing
}
function assign(n:RoadNode,s:Segment,axis:number){
  let map=axes.get(n)
  if(!map)axes.set(n,map=new Map())
  map.set(s,axis)
}

// A stop bar and a zebra may be mapped separately. Keep the close
// pair together, without crossing another intersection or following a
// long street to the next set of lights.
function armSignals(n:RoadNode,s:Segment){
  const bars:RoadNode[]=[]
  let reach=30
  for(let d=s.length;d<reach;d+=s.length){
    n=s.a===n?s.b:s.a
    const links=n.links.filter(q=>q.road.idx>=2)
    if(links.length!==2)break
    const next=links[0]===s?links[1]:links[0]
    if(n.signal&1){
      if(!bars.length)reach=Math.min(reach,d+14)
      bars.push(n)
    }
    s=next
  }
  return bars
}

// Segment geometry may run backwards along a two-way street.
function through(n:RoadNode,s:Segment,next:Segment){
  const aligned=(s.b===n)===(next.a===n)
  return s.road.one===next.road.one&&(aligned||!s.road.one)&&
    (aligned?1:-1)*(s.dx*next.dx+s.dz*next.dz)>.84
}

// Walk back to the outer stop bar, including short geometry segments
// and a separately mapped zebra. Do not join two nearby intersections
// through a shared light, change carriageways or override a directed light.
function lightPath(n:RoadNode,s:Segment,bars:RoadNode[],reach:number,first=reach){
  if(!bars.length||bars.some(b=>b.direction))return
  const path:Segment[]=[]
  let distance=0
  while(n!==bars.at(-1)){
    distance+=s.length
    if(distance>reach||s.elevated||s.road.bits&8)return
    path.push(s)
    n=s.a===n?s.b:s.a
    if(n.links.length!==2||n===bars[0]&&distance>first)return
    const next=n.links[0]===s?n.links[1]:n.links[0]
    if(next.elevated||next.road.bits&8||!through(n,s,next))return
    s=next
  }
  const far=s.a===n?s.b:s.a
  if(insideJunction(s)||s.length<14&&far.signal&1)return
  return path
}

// The stop line and pedestrian lights may also be separate on an
// uninterrupted street. A small bend between them (Karađorđeva) can
// otherwise put the second light on the opposite half of the cycle.
function pairCrossings(n:RoadNode){
  for(const s of n.links){
    if(s.a!==n||s.road.idx<2||s.length>=14||insideJunction(s))continue
    const bars=armSignals(n,s)
    if(!bars.length)continue
    // A single stop bar on a two-way street between closely spaced
    // junctions can belong to the junction at the other end.
    if(!s.road.one&&bars.some(b=>b.signal!==n.signal)&&
      [n,...bars].some(b=>b.links.some(q=>q.length<14&&(q.a===b?q.b:q.a).links.length>2)))continue
    const before=n.links[0]===s?n.links[1]:n.links[0]
    if(before.elevated||before.road.bits&8||insideJunction(before)||!through(n,before,s))continue
    const path=lightPath(n,s,bars,14)
    if(!path)continue
    for(const q of path)insideLights.add(q)
    const axis=signalAxis(n,before)
    for(const bar of [n,...bars])for(const q of bar.links)assign(bar,q,axis)
  }
}

export function coordinateSignals(nodes:Iterable<RoadNode>){
  const crossings:RoadNode[]=[]
  for(const n of nodes){
    if(n.links.length===2&&n.signal&1&&!n.direction)crossings.push(n)
    if(n.links.length<3||n.direction)continue
    const arms=n.links.filter(s=>s.road.idx>=2)
    const incoming=arms.filter(s=>!s.road.one||s.b===n)
    if(!incoming.length||arms.length<3||arms.some(s=>s.road.bits&8))continue
    const bars=new Map(arms.map(s=>[s,armSignals(n,s)]))
    const controlled=!!(n.signal&1)||incoming.length>=3&&incoming.every(s=>bars.get(s)!.length)
    const allPaired=controlled&&incoming.every(s=>bars.get(s)!.length>=2)
    const paths=new Map<Segment,Segment[]>()
    for(const [arm,lights] of bars){
      const path=lightPath(n,arm,lights,24,arm.road.one?24:18)
      if(path)paths.set(arm,path)
    }
    for(const [arm,path] of paths){
      // A divided boulevard may have no light at the centre. Require
      // matching bars on the same carriageway across this one junction.
      const zebra=bars.get(arm)!.some(b=>b.signal===3)
      const paired=arm.road.name&&arms.some(other=>{
        if(!paths.has(other)||arm.road.name!==other.road.name||!through(n,arm,other))return false
        const oppositeZebra=bars.get(other)!.some(b=>b.signal===3)
        return arm.road.one?zebra||oppositeZebra:controlled&&zebra&&oppositeZebra
      })
      if(!paired&&!((n.signal&1||allPaired)&&zebra))continue
      for(const q of path)insideLights.add(q)
    }
    if(!controlled&&!paths.size)continue
    const samePhase=incoming.every(s=>secondPhase(s.angle)===secondPhase(incoming[0].angle))
    // Keep the approach furthest from the phase boundary on its old
    // schedule. The crossing street takes the other half of the cycle.
    const weight=(s:Segment)=>Math.abs(Math.cos(s.angle*2-.32))
    const main=incoming.reduce((a,b)=>weight(a)>=weight(b)?a:b)
    const across=(s:Segment)=>Math.abs(main.dx*s.dx+main.dz*s.dz)<.66
    const split=controlled&&samePhase&&incoming.some(across)
    for(const arm of arms){
      // A split exit can bend away from its incoming carriageway.
      // Keep the two halves of the same street on the same phase.
      // A median link can carry the same name as both carriageways.
      // Prefer the through lane, then fall back to a named split exit.
      const approach=arm.road.name&&incoming.find(s=>s.road.name===arm.road.name&&
        (s===arm||through(n,s,arm)))||
        (arm.road.one&&arm.a===n&&arm.road.name&&incoming.find(s=>s.road.name===arm.road.name))||arm
      // Even a slight bend can put a stop bar on the opposite phase
      // from the intersection (the south approach on Takovska).
      if(!split&&!insideJunction(arm))continue
      const axis=split?main.angle+(across(approach)?Math.PI/2:0):approach.angle
      assign(n,arm,axis)
      for(const bar of bars.get(arm)!)for(const s of bar.links)if(s.road.idx>=2)assign(bar,s,axis)
    }
  }
  for(const n of crossings)pairCrossings(n)
}
