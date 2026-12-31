import plan from './plan.json'
import {rings,type RawBuilding} from '../geo'
import type {Walk} from '../terrain'

// The land by the Sava and the Danube which the map only tags as residential,
// industrial or a construction site. Elsewhere in the city those become paved
// yards. Here the towers stand in lawns, the linear park is planted and the
// building plots are bare earth. Outlines come from scripts/waterfront/survey.py.
//
// Blue values around .43 of the control map mean bare ground: red
// then runs from dug earth to a dusty, compacted haul road.
type Ctx=OffscreenCanvasRenderingContext2D
export const EARTH='#94f26e',HAUL='#d2f26e'
const LAWN='#00f600',SLABS='#fff700'
interface Plot {ring:number[];west:number;east:number;north:number;south:number}
const plot=(ring:number[]):Plot=>{
  const x=ring.filter((_,i)=>i%2===0),z=ring.filter((_,i)=>i%2===1)
  return {ring,west:Math.min(...x),east:Math.max(...x),north:Math.min(...z),south:Math.max(...z)}
}
// The hard standing by the marina, the yard of the heating plant and the
// apron of the silos are worn gravel inside greener land.
export const yards=[
  [480,-2080,546,-2160,602,-2172,616,-2146,566,-2062,540,-2022,508,-2002,474,-2026,484,-2046],
  [742,-2062,800,-2076,818,-2050,806,-2006,764,-1992,744,-1966,724,-1990,736,-2020],
  [884,-2078,1050,-2042,1040,-1994,872,-2034]
].map(plot)
export const lawns=plan.ground.lawn.map(plot),sites=[...plan.ground.site,plan.station].map(plot)
/** Compacted tracks through the building plots: half width, then points. */
const tracks=[
  [3.2,-975,590,-970,640,-966,700,-962,760],[3,-970,650,-930,656,-896,672,-868,664],[2.6,-930,656,-925,690,-934,728],
  [3,-985,372,-960,430,-905,470,-880,500],[2.6,-860,765,-815,770,-775,735],
  [3.5,-760,-85,-690,-70,-600,-60],[3.5,-585,40,-520,30,-450,60,-400,40],[3,-520,30,-500,-40,-470,-90],
  [3.4,-1140,990,-1080,960,-1040,985,-1000,960],
  [4,-1330,1240,-1250,1190,-1180,1190,-1090,1270,-1000,1290],[3,-1250,1190,-1190,1290,-1120,1330],
  [3.2,300,-2115,350,-2090,400,-2060],[3,350,-2090,400,-2130,440,-2170],
  [3.6,262,-2030,330,-1985,410,-1945,488,-1910],[2.6,300,-2030,380,-1990,480,-1940]
]
const near=(p:Plot,ox:number,oz:number)=>p.east>ox&&p.west<ox+512&&p.south>oz&&p.north<oz+512
function fill(ctx:Ctx,p:Plot,ox:number,oz:number,color:string){
  if(!near(p,ox,oz))return
  ctx.beginPath()
  for(let i=0;i<p.ring.length;i+=2)ctx.lineTo(p.ring[i]-ox,p.ring[i+1]-oz)
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
/** Whether a tile uses the bare ground of the control map. */
export const hasSites=(ox:number,oz:number)=>[...sites,...yards].some(p=>near(p,ox,oz))
/** Replaces the paved plots, before the mapped gardens and paths go on top. */
export function plots(ctx:Ctx,ox:number,oz:number,buildings:RawBuilding[],trace:(shape:RawBuilding[5])=>void,walks:Walk[]){
  const grass=lawns.filter(p=>near(p,ox,oz))
  for(const p of grass)fill(ctx,p,ox,oz,LAWN)
  if(!grass.length&&!hasSites(ox,oz))return
  // A walk of slabs along each house, wider where it has shops.
  for(const b of buildings){
    if(b[4]&8||!grass.some(p=>inside(p,ox+rings(b[5])[0][0]*.1,oz+rings(b[5])[0][1]*.1,12)))continue
    trace(b[5]);ctx.strokeStyle=SLABS;ctx.lineWidth=b[7]?11:b[1]>3?7:2.4;ctx.stroke()
  }
  for(const p of sites)fill(ctx,p,ox,oz,EARTH)
  // Draw the Bristol walks into the terrain itself so their paving also
  // changes tyre contact and follows the slope across the tile seam.
  if(oz===-512&&(ox===-1024||ox===-512)){
    ctx.save()
    ctx.translate(-ox,-oz)
    ctx.lineJoin=ctx.lineCap='round'
    ctx.fillStyle=ctx.strokeStyle=SLABS
    for(const [width,...line] of plan.bristol){
      ctx.beginPath()
      for(let i=0;i<line.length;i+=2){
        const bx=line[i],bz=line[i+1]
        ctx.lineTo(bx,bz)
        // Only one block owns a pedestrian segment crossing the seam.
        if(i&&bx>=ox&&bx<ox+512)walks.push({ax:line[i-2],az:line[i-1],bx,bz})
      }
      ctx.lineWidth=width;ctx.stroke()
    }
    ctx.beginPath();ctx.arc(-535,-174,9,0,Math.PI*2);ctx.fill()
    ctx.restore()
  }
}
/** Yards and haul roads, over everything else but the kerbs. */
export function worn(ctx:Ctx,ox:number,oz:number){
  if(!hasSites(ox,oz))return
  for(const p of yards)fill(ctx,p,ox,oz,HAUL)
  ctx.save();ctx.strokeStyle=HAUL;ctx.lineCap=ctx.lineJoin='round'
  for(const [half,...line] of tracks){
    ctx.beginPath()
    for(let i=0;i<line.length;i+=2)ctx.lineTo(line[i]-ox,line[i+1]-oz)
    ctx.lineWidth=half*2;ctx.stroke()
  }
  ctx.restore()
}
function inside({ring,west,east,north,south}:Plot,x:number,z:number,pad=0){
  if(x<west-pad||x>east+pad||z<north-pad||z>south+pad)return false
  if(pad)return true
  let hit=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    if((ring[i+1]>z)!==(ring[j+1]>z)&&x<(ring[j]-ring[i])*(z-ring[i+1])/(ring[j+1]-ring[i+1])+ring[i])hit=!hit
  return hit
}
/** Land with its own planting, where no wild trees may seed themselves. */
export const tended=(x:number,z:number)=>lawns.some(p=>inside(p,x,z))||sites.some(p=>inside(p,x,z))||yards.some(p=>inside(p,x,z))
/** Half widths of the trails of Linijski park. */
export const trails=(Object.entries({gravel:1.7,track:1.25,cycle:1.6}) as [keyof typeof plan.trails,number][])
  .flatMap(([kind,half])=>plan.trails[kind].map(line=>({kind,half,line})))
/** Young trees beside the paths of the lawns, mostly maples and hornbeams. */
export const saplings=plan.trees.map(([x,z,h],i):[number,number,'maple'|'upright'|'oak'|'pine'|'linden',number]=>
  [x,z,z< -1900?(['upright','maple','pine','upright','oak'] as const)[i%5]:(['maple','upright','maple','linden','upright','maple'] as const)[i%6],h])
