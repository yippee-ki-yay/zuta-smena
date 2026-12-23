import {clearance,inside} from './area'
import {clamp,closestT,dist,laneOffset,onSeg,type Segment,type Roads,type XZ} from './geo'
import {routeBetween, type Position} from './navigation'

// Find the actual outbound crossing for a roadside board. The inward lane
// of a divided avenue must not display an exit sign.
export function zoneExit(s:Segment){
  if(s.road.idx<2||s.road.tunnel||s.a.routable===s.b.routable)return
  const rev=!s.a.routable
  if(rev&&s.road.one)return
  let start=rev?1:0,end=1-start
  for(let k=0;k<11;k++){
    const t=(start+end)/2,p=onSeg(s,t)
    if(inside(p.x,p.z,20))start=t
    else end=t
  }
  return {t:(start+end)/2,rev,heading:s.angle+(rev?Math.PI:0)}
}

// Predict exits on the current course, so a driver travelling along the edge
// or following a legal turn in the last block does not get constant warnings.
export function leavingZone(p:XZ&{speed:number,heading:number}){
  const speed=Math.abs(p.speed)
  if(speed<1.5||inside(p.x,p.z,165))return false
  const d=Math.sign(p.speed)*clamp(speed*5.5,38,165)
  return !inside(p.x+Math.sin(p.heading)*d,p.z-Math.cos(p.heading)*d)
}

const centre={x:447.55,z:-98.13,title:'Narodna skupština',detail:'Trg Nikole Pašića'}

// Prefer the inbound carriageway of the same street. If the street is
// one-way, take a nearby legal street with a way back into the centre.
// This runs only if the driver ignores the boundary on the phone.
export function returnLane(roads:Roads,p:Position):Position|undefined{
  return search(roads,p,470)??search(roads,p,1000)
}
function search(roads:Roads,p:Position,radius:number){
  const old=roads.snap(p.x,p.z,42,p.y,false,p.heading)?.seg.road
  const candidates:{spot:Position,score:number}[]=[]
  for(const seg of roads.grid.within(p.x,p.z,radius)){
    const r=seg.road
    if(r.idx<2||r.tunnel||seg.length<4.5||r.bits&8)continue
    const t=clamp(closestT(seg,p.x,p.z),.15,.85)
    let best:{spot:Position,score:number}|undefined
    for(const u of [t,.5,.85,.15]){
      const n=onSeg(seg,u)
      const margin=clearance(n.x,n.z)
      if(margin<72||margin>radius)continue
      if((seg.a.signal||seg.a.links.length>2)&&u*seg.length<9)continue
      if((seg.b.signal||seg.b.links.length>2)&&(1-u)*seg.length<9)continue
      const gain=clearance(n.x+seg.dx*45,n.z+seg.dz*45)-margin
      const rev=gain<0
      if(rev&&r.one||Math.abs(gain)<(radius>500?3:9))continue
      const lane=onSeg(seg,u,(rev?-1:1)*laneOffset(r,rev))
      const y=roads.height(seg,u)
      if(roads.ground(lane.x,lane.z,y).surface!=='road')continue
      const heading=seg.angle+(rev?Math.PI:0)
      const score=dist(lane,p)+(old&&old.name&&old.name===r.name?-60:0)
        +Math.abs(y-p.y)*.65+(seg.elevated?30:0)+(r.idx<4?14:0)-Math.abs(gain)*1.4
      if(!best||score<best.score)best={spot:{...lane,y,heading},score}
    }
    if(best)candidates.push(best)
  }
  candidates.sort((a,b)=>a.score-b.score)
  for(const {spot} of candidates.slice(0,28)){
    const route=routeBetween(roads,spot,centre)
    if(route&&route.legs.length&&Math.cos(route.legs[0].seg.angle+(route.legs[0].rev?Math.PI:0)-spot.heading)>.5)return spot
  }
}
