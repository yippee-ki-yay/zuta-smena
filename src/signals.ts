import type {RoadNode,Segment} from './geo'

// The two halves of the 32-second cycle are normally selected by heading.
// At an oblique intersection both streets can fall in the same half.
export const secondPhase=(bearing:number)=>Math.cos(bearing*2-.32)<0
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

export function coordinateSignals(nodes:Iterable<RoadNode>){
  for(const n of nodes){
    if(n.links.length<3||n.direction)continue
    const arms=n.links.filter(s=>s.road.idx>=2)
    const incoming=arms.filter(s=>!s.road.one||s.b===n)
    if(incoming.length<2||arms.some(s=>s.road.bits&8))continue
    if(incoming.some(s=>secondPhase(s.angle)!==secondPhase(incoming[0].angle)))continue
    // Keep the approach furthest from the phase boundary on its old
    // schedule. The crossing street takes the other half of the cycle.
    const weight=(s:Segment)=>Math.abs(Math.cos(s.angle*2-.32))
    const main=incoming.reduce((a,b)=>weight(a)>=weight(b)?a:b)
    const across=(s:Segment)=>Math.abs(main.dx*s.dx+main.dz*s.dz)<.66
    if(!incoming.some(across))continue
    // Some crossings (Kralja Milana / Resavska) are mapped only by
    // their approach lights. Require a light on every incoming arm.
    const bars=new Map(arms.map(s=>[s,armSignals(n,s)]))
    if(!(n.signal&1)&&(incoming.length<3||!incoming.every(s=>bars.get(s)!.length)))continue
    for(const arm of arms){
      // A split exit can bend away from its incoming carriageway.
      // Keep the two halves of the same street on the same phase.
      const approach=arm.road.one&&arm.a===n&&arm.road.name
        ?incoming.find(s=>s.road.name===arm.road.name)??arm:arm
      const axis=main.angle+(across(approach)?Math.PI/2:0)
      assign(n,arm,axis)
      for(const bar of bars.get(arm)!)for(const s of bar.links)if(s.road.idx>=2)assign(bar,s,axis)
    }
  }
}
