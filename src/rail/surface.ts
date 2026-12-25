import {TILE,type Heights} from '../geo'
import {LAWN,TRACK} from '../novi/ground'
import {END,START,ballast,footprint,gaps,halfWidth,nearRailway,openingsIn,place,spot} from './ground'

// What the terrain worker paints and marks on the railway bank.

/** On the bank, on its slopes or in the cutting. */
export const onBank=(land:Heights,x:number,z:number)=>{
  if(!nearRailway(x,z,0))return false
  const {s,r}=spot(x,z)
  return s>START-1&&s<END+1&&Math.abs(r)<9||Math.abs(land.at(x,z)-land.at(x,z,1))>.3
}
type Ctx=OffscreenCanvasRenderingContext2D
const trace=(ctx:Ctx,ring:[number,number][],ox:number,oz:number)=>{
  ring.forEach(([x,z],i)=>i?ctx.lineTo(x-ox,z-oz):ctx.moveTo(x-ox,z-oz));ctx.closePath()
}
/** Grass over the paths and squares that the bank covers. */
export function bankGround(ctx:Ctx,ox:number,oz:number,land:Heights){
  if(!nearRailway(ox,oz,TILE))return
  const rows=footprint((x,z,side)=>land.at(x,z,side))
  ctx.save()
  // Under the bridges the streets and footways keep their ground.
  ctx.beginPath();ctx.rect(-60,-60,TILE+120,TILE+120)
  for(const {pieces} of openingsIn(ox,oz,TILE))for(const p of pieces)trace(ctx,p,ox,oz)
  ctx.clip('evenodd')
  ctx.beginPath()
  trace(ctx,[...rows.map(([s,a])=>place(s,a)),...rows.reverse().map(([s,,b])=>place(s,b))],ox,oz)
  ctx.fillStyle=LAWN;ctx.fill()
  ctx.restore()
  // Bare earth in and around the unfinished underpass.
  const {a,b}=gaps.umetnosti
  ctx.beginPath()
  trace(ctx,[place(a[2]+1,-31),place(b[2]+3,-30),place(b[2]-1,-24),place(b[0],0),place(b[3]-1,24),place(b[3]+4,31),place(a[3]-4,32),place(a[3]+1,24),place(a[0],0),place(a[2]+1,-24)],ox,oz)
  ctx.fillStyle=TRACK;ctx.fill()
}
/** Marks the track, and the grass below the bridges, as built on: no trees,
 * furniture or walkers there. */
export function bankSamples(samples:Uint8Array,ox:number,oz:number){
  if(!nearRailway(ox,oz,TILE))return
  for(let v=0;v<TILE;v++)for(let u=0;u<TILE;u++){
    const x=ox+u+.5,z=oz+v+.5
    // Cheap: the long straight, with room for the bend.
    const off=(x+4155)*.5424-(z+186)*.8401
    if(off>75||off< -36)continue
    const {s,r}=spot(x,z)
    if(s<START-1||s>END+9||Math.abs(r)>30)continue
    const k=v*TILE+u,p=samples[k]
    let near=Math.abs(r)<Math.max(ballast(s,r>0)+3.4,halfWidth(s,r>0)+1)
    for(const [name,g] of Object.entries(gaps)){
      if(s<Math.min(g.a[0],g.a[2],g.a[3])-1||s>Math.max(g.b[0],g.b[2],g.b[3])+1)continue
      // Footways pass below; the site is closed.
      near=name==='umetnosti'?Math.abs(r)<30:near&&p!==1&&p!==4
    }
    if(near)samples[k]=4
  }
}
