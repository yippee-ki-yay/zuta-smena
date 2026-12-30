import type {RoadNode,Segment} from './geo'

// The two halves of the 32-second cycle are normally selected by heading.
// At an oblique intersection both streets can fall in the same half.
export const secondPhase=(bearing:number)=>Math.cos(bearing*2-.32)<0
// A short link from a signalised zebra to the centre of the same junction
// has no second stop in either direction. Cars enter at the zebra and can
// clear the junction after a turn. Pedestrians still use the light phase.
const insideLights=new WeakSet<Segment>()
export function vehicleControl(n:RoadNode,s:Segment){
  if(n.direction&&n.direction!==(s.b===n?1:-1))return 0
  return insideLights.has(s)?n.signal&~1:n.signal
}

// Street furniture uses a representative segment for both directions.
// Check the actual incoming arm when the pole faces the other way.
export function repeatsLight(n:RoadNode,s:Segment,sign:number){
  return n.links.some(q=>insideLights.has(q)&&
    (q.b===n?1:-1)*sign*(q.dx*s.dx+q.dz*s.dz)>.9)
}

function linkZebras(n:RoadNode){
  for(const s of n.links){
    if(s.length>=14||s.road.idx<1||s.elevated)continue
    const z=s.a===n?s.b:s.a
    if(z.signal!==3||z.direction||z.links.length!==2)continue
    const other=z.links[0]===s?z.links[1]:z.links[0]
    if(other.road.one!==s.road.one||other.elevated||Math.abs(s.dx*other.dx+s.dz*other.dz)<.9)continue
    const far=other.a===z?other.b:other.a
    if(other.length<14&&far.signal&1)continue
    insideLights.add(s)
  }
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

export function coordinateSignals(nodes:Iterable<RoadNode>){
  for(const n of nodes){
    if(n.links.length<3||n.direction)continue
    const arms=n.links.filter(s=>s.road.idx>=2)
    if(n.signal===1&&arms.length>=3&&!arms.some(s=>s.road.bits&8))linkZebras(n)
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
