import {inRing,onSeg,type Road,type Roads,type Segment} from '../geo'
import {granite} from './sites.json'
import {SETTS,COBBLES,PLAIN,SLABS,GRANITE,BLOCKS,WALK,centre} from './ground'
import {isStone,oldCity,setts} from './lists'

/** Footway of a street as it is laid today: concrete slabs in the centre and
 * along the boulevards, plain asphalt in the side streets around them. */
export function footway(road:Pick<Road,'name'|'idx'>,x:number,z:number){
  if(road.name==='Zeleni venac'||road.name==='Pariska')return BLOCKS
  if(road.name==='Bulevar despota Stefana')return WALK
  return road.idx>=6||inRing(x,z,centre)?SLABS:WALK
}
/** How far a stone street stops short of the asphalt one it runs into. */
function mouth(s:Segment,atStart:boolean){
  let cut=0
  for(const q of (atStart?s.a:s.b).links){
    if(q===s||isStone(q.road.id)||q.road.idx<2||q.elevated)continue
    const cross=Math.abs(s.dx*q.dz-s.dz*q.dx)
    if(cross>.4)cut=Math.max(cut,q.road.width*.5/cross)
  }
  return cut
}
/** Strips of ground for the control map of a tile, relative to its corner. */
export function groundPaths(roads:Roads,ox:number,oz:number){
  const out:number[]=[]
  const centreTile=oldCity(ox+512)
  // Only carry the stone finish west. The verges and footways there
  // belong to the Novi Beograd terrain pass.
  if(!centreTile&&(ox+512< -4110||ox> -3580||oz+512< -4460||oz> -3950))return new Float32Array(out)
  const near=[...roads.grid.within(ox+256,oz+256,280)].filter(s=>!s.elevated&&!s.road.tunnel&&s.length>.15)
  const row=(ax:number,az:number,bx:number,bz:number,w:number,kind:number,angle=0)=>out.push(ax-ox,az-oz,bx-ox,bz-oz,w,kind,angle)
  // The motorway and its slip roads have shoulders of asphalt, not footways.
  if(centreTile)for(const s of near)if(s.road.idx>1&&s.road.idx<10){
    const kind=footway(s.road,s.a.x,s.a.z)
    if(kind!==SLABS&&inRing(s.a.x,s.a.z,centre)||kind!==WALK&&!inRing(s.a.x,s.a.z,centre))
      row(s.a.x,s.a.z,s.b.x,s.b.z,s.road.width+(s.road.idx>=6?14:10),kind)
  }
  for(const line of granite)for(let i=2;i<line.length;i+=2){
    const [ax,az,bx,bz]=line.slice(i-2,i+2)
    if(Math.abs((ax+bx)/2-ox-256)<330&&Math.abs((az+bz)/2-oz-256)<330)row(ax,az,bx,bz,17,GRANITE)
  }
  if(centreTile)for(const s of near)row(s.a.x,s.a.z,s.b.x,s.b.z,s.road.width-.6,PLAIN)
  for(const s of near){
    if(!isStone(s.road.id))continue
    const from=mouth(s,true)||-.4,to=s.length-(mouth(s,false)||-.4)
    if(to-from<.3)continue
    const a=onSeg(s,from/s.length),b=onSeg(s,to/s.length)
    row(a.x,a.z,b.x,b.z,s.road.width+.25,setts.has(s.road.id)?SETTS:COBBLES,Math.atan2(s.dz,s.dx))
  }
  return new Float32Array(out)
}
