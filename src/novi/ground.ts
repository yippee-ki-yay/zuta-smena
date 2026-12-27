import {bloksIn,noviEast} from './bloks'
import courts from './courts.json'
import {crossings} from '../motorway/crossings'
import {place} from '../motorway/cut'
import {random,rings,type RawBuilding} from '../geo'
import {WILD} from '../city-things/ground'

// The land between the buildings of Novi Beograd. The survey only tags a
// blok as "residential", which elsewhere in the city means a paved yard.
// Here it is lawn, crossed by asphalt paths, with asphalt car parks, sports
// courts and the bare tracks people have worn into the grass.
//
// In the control map red is paving and green is contact shade. On these
// tiles blue adds two more finishes, see the ground shader in materials.ts:
export const LAWN='#0df000',ASPHALT='#ffe85c',TRACK='#4ae424',SLABS='#fff700'
// Playgrounds are lawn here: src/novi/props.ts lays the soft floor on top.
const COURT=['#ffee74','#ffee74','#ffee8c','#0df800','#0df000']
type Ctx=OffscreenCanvasRenderingContext2D
export const isNovi=(ox:number)=>ox+512<=noviEast
/** Zemun, on the same side of the river, keeps its paved yards. */
export const hasBloks=(ox:number,oz:number)=>bloksIn(ox,oz).length>0

function outline(ctx:Ctx,ring:number[],ox:number,oz:number){
  ctx.beginPath()
  for(let i=0;i<ring.length;i+=2)ctx.lineTo(ring[i]-ox,ring[i+1]-oz)
  ctx.closePath()
}
/** Replaces the paved ground of the residential polygons. */
export function lawns(ctx:Ctx,ox:number,oz:number){
  if(!isNovi(ox))return
  for(const b of bloksIn(ox,oz)){
    outline(ctx,b.ring,ox,oz)
    ctx.fillStyle=b.yard?WILD:LAWN
    ctx.fill()
  }
}
// The motorway and its service roads pass below the two oval junctions at the
// Arena. The survey calls the ground inside them a square; most of it is grass.
const ovals=[[-3003,-152,-2993,-171,-2980,-188,-2960,-202,-2941,-205,-2926,-194,-2919,-176,-2925,-150,-2936,-131,-2955,-109,-2977,-100,-2997,-107,-3008,-121,-3007,-140],
  [-3332,-366,-3323,-385,-3309,-401,-3289,-416,-3270,-417,-3253,-402,-3249,-390,-3255,-365,-3268,-341,-3286,-322,-3304,-313,-3324,-318,-3338,-336,-3338,-351]]
export function ovalGround(ctx:Ctx,ox:number,oz:number){
  if(ox!==-3584&&ox!==-3072||oz!==-512&&oz!==0)return
  ctx.fillStyle=LAWN
  for(const ring of ovals){outline(ctx,ring,ox,oz);ctx.fill()}
}
/** A concrete walk hugs each building. Shops keep a wider paved front. */
export function aprons(ctx:Ctx,ox:number,oz:number,buildings:RawBuilding[],trace:(shape:RawBuilding[5])=>void){
  if(!isNovi(ox))return
  const near=bloksIn(ox,oz)
  if(!near.length)return
  const rng=random(ox*7+oz*3)
  ctx.save()
  ctx.lineJoin='round'
  // Straight tracks from the entrances to the closest road or path.
  ctx.setLineDash([5,1.1,9,.7]);ctx.lineCap='round'
  for(const b of buildings){
    if(b[1]<4||b[4]&8||!b[10]?.length)continue
    const ring=rings(b[5])[0]
    for(const [edge,at] of b[10]){
      const i=edge*2,j=(i+2)%ring.length
      if(i+1>=ring.length||rng()>.45)continue
      const ax=ring[i]*.1,az=ring[i+1]*.1,dx=ring[j]*.1-ax,dz=ring[j+1]*.1-az,l=Math.hypot(dx,dz)
      if(l<1)continue
      const x=ax+dx*at*.001,z=az+dz*at*.001,bend=(rng()-.5)*14,far=16+rng()*22
      ctx.beginPath();ctx.moveTo(x,z)
      ctx.quadraticCurveTo(x+dz/l*far*.5+dx/l*bend,z-dx/l*far*.5+dz/l*bend,x+dz/l*far+dx/l*bend*2.4,z-dx/l*far+dz/l*bend*2.4)
      ctx.strokeStyle=TRACK;ctx.lineWidth=.75+rng()*.5;ctx.stroke()
    }
  }
  ctx.setLineDash([])
  for(const b of buildings){
    if(b[4]&8)continue
    const shops=!!b[7]
    trace(b[5])
    ctx.strokeStyle=shops||b[3]===8||b[3]===9?SLABS:b[1]<3?ASPHALT:SLABS
    ctx.lineWidth=shops?11:b[3]===8||b[3]===9?9:b[1]<3?4:3.2
    ctx.stroke()
  }
  ctx.restore()
}
/** Basketball, small football and tennis courts, and playground surfacing. */
export function playgrounds(ctx:Ctx,ox:number,oz:number){
  if(!isNovi(ox))return
  for(const [,kind,...ring] of courts){
    let inside=false
    for(let i=0;i<ring.length&&!inside;i+=2)inside=ring[i]>ox-20&&ring[i]<ox+532&&ring[i+1]>oz-20&&ring[i+1]<oz+532
    if(!inside)continue
    outline(ctx,ring,ox,oz)
    ctx.fillStyle=COURT[kind];ctx.fill()
    if(kind===3){ctx.strokeStyle=TRACK;ctx.lineWidth=.5;ctx.stroke()}
  }
}
/** Grass on the banks below the bridges over the motorway: the mapped walks
 * there run on the decks. */
export function trenches(ctx:OffscreenCanvasRenderingContext2D,ox:number,oz:number){
  ctx.fillStyle=LAWN
  for(const c of crossings)for(const k of [-1,1]){
    const ring=[[c.edge[0]-2,16.6],[c.edge[1]+2,16.6],[c.edge[1]+2,31],[c.edge[0]-2,31]].map(([u,v])=>place(u,k*v))
    if(ring.every(p=>p.x<ox-40||p.z<oz-40||p.x>ox+552||p.z>oz+552))continue
    ctx.beginPath()
    for(const p of ring)ctx.lineTo(p.x-ox,p.z-oz)
    ctx.fill()
  }
}
