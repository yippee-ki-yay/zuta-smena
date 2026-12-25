// The mouths of the foot underpasses of Novi Beograd: where the ground opens
// and what frames each opening. Pure data, shared with the terrain worker.
// Positions follow OpenStreetMap and aerials. Some are moved by a metre or two
// to keep the same strip of ground between them and the kerbs of the game.

/** canopy: steel and glass over the stairs. slot: low walls with a beam.
 * rail: a kerb with a bar railing, beside the ovals at the Arena. */
export type Style='canopy'|'slot'|'rail'
export interface Well {
  style:Style
  /** Middle of the deep end, and the unit vector from there up the stairs. */
  x:number;z:number;ux:number;uz:number
  length:number
  /** Clear width between the side walls, and the thickness of those. */
  width:number;wall:number
  look:number
  /** The opening in the ground, to the middle of the walls. */
  ring:number[]
}
type Row=[style:Style,look:number,deepX:number,deepZ:number,topX:number,topZ:number]
const size:Record<Style,[number,number]>={canopy:[3.3,.5],slot:[3,.35],rail:[2.4,.3]}
const rows:Row[]=[
  // Jurija Gagarina, Blok 61 to Blok 44 (ways 276996850, 316214504, 316214505).
  ['canopy',0,-5970.3,796.4,-5982.8,800],['canopy',0,-5963.8,794.5,-5951.4,790.7],
  ['canopy',0,-5959.4,838.9,-5971.6,842.6],['canopy',0,-5952.8,836.9,-5940.5,833.2],
  // Bulevar Mihajla Pupina at Ušće (169670174, 169670182, 169670183).
  ['canopy',1,-2023.6,-567.5,-2032.7,-571.5],['canopy',1,-2017.8,-564.9,-2008.7,-560.8],
  ['canopy',1,-2048.6,-528.9,-2057.6,-533],['canopy',1,-2042.4,-526.2,-2033.3,-521.9],
  // The motorway at Bežanijska kosa (257846108).
  ['slot',0,-5642.7,-1905.8,-5630.4,-1899.9],['slot',0,-5669.3,-1859.9,-5657.5,-1852.9],
  // At Blok 30 and Studentski grad (698895039).
  ['slot',0,-4769.3,-1351.2,-4758.6,-1344.7],['slot',0,-4800.4,-1301.3,-4787.7,-1295.4],
  // At Sava Centar (118597160).
  ['slot',1,-2234.8,280.7,-2245.1,273.7],['slot',1,-2267.5,330.5,-2278.6,323.5],
  // The oval at Španskih boraca (202745204, 200851920).
  ['rail',0,-3347.8,-314.9,-3354,-304.6],['rail',0,-3319.3,-296.8,-3326.3,-286.2],
  ['rail',0,-3268.1,-435.3,-3260.9,-446.1],['rail',0,-3241.8,-418.8,-3235,-429.8],
  // The oval at Antifašističke borbe (202791783, 202791784).
  ['rail',0,-3018.2,-102.5,-3023.9,-93],['rail',0,-2990.3,-82.4,-2996.1,-72.4],
  ['rail',0,-2937,-223,-2931.1,-233.1],['rail',0,-2911.6,-206.9,-2904.8,-217]
]
export const wells:Well[]=rows.map(([style,look,x,z,tx,tz])=>{
  const length=Math.hypot(tx-x,tz-z),ux=(tx-x)/length,uz=(tz-z)/length,[width,wall]=size[style]
  const v=(width+wall)/2,ring=[[-wall/2,-v],[length,-v],[length,v],[-wall/2,v]].flatMap(([a,b])=>[x+ux*a-uz*b,z+uz*a+ux*b])
  return {style,look,x,z,ux,uz,length,width,wall,ring}
})
/** The passages at the ovals come up for air between the two legs of each
 * approach. Points of the open pit: first the edge toward the grass, then
 * along one leg to the ring, along the ring and back along the other leg.
 * `first` and `last` are the corners where the ring edge starts and ends. */
export interface Pit {ring:number[];first:number;last:number}
export const pits:Pit[]=[
  {ring:[-3337,-306,-3330,-301.4,-3327.2,-304.7,-3321.2,-309.4,-3327.4,-312.3,-3334.9,-317.9,-3335.6,-314.4,-3337.4,-309.5],first:3,last:5},
  {ring:[-3255.2,-430.9,-3251.8,-429,-3254.7,-421.3,-3256,-415.3,-3260.5,-418.6,-3266.2,-421.6],first:3,last:5},
  {ring:[-3009.5,-94.7,-2999.1,-88.7,-2994.8,-93.2,-2990.9,-96.3,-3000.2,-101.3,-3005.6,-105.3],first:3,last:5},
  {ring:[-2925,-218.2,-2922.3,-216.1,-2926,-202.5,-2932,-207.1,-2936.1,-209.2,-2931.7,-212.2],first:2,last:4}
]
/** Outlines in the building survey which are really these canopies. */
export const canopyOutlines=new Set([434025368,434025370,434025373,434025374])

const cells=new Map<number,(Well|Pit)[]>()
for(const w of [...wells,...pits]){
  const xs=w.ring.filter((_,i)=>i%2===0),zs=w.ring.filter((_,i)=>i%2)
  for(let i=Math.floor((Math.min(...xs)-6)/32);i<=Math.floor((Math.max(...xs)+6)/32);i++)
    for(let j=Math.floor((Math.min(...zs)-6)/32);j<=Math.floor((Math.max(...zs)+6)/32);j++){
      const key=i*65536+j,list=cells.get(key)
      if(list)list.push(w);else cells.set(key,[w])
    }
}
function within(ring:number[],x:number,z:number,pad:number){
  let odd=false
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1],dx=bx-ax,dz=bz-az
    if((az>z)!==(bz>z)&&x<dx*(z-az)/dz+ax)odd=!odd
    if(!pad)continue
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
    if((x-ax-dx*t)**2+(z-az-dz*t)**2<pad*pad)return true
  }
  return odd
}
/** Whether a point lies in a mouth, or within `pad` metres of one (up to 6). */
export function isWell(x:number,z:number,pad=.6){
  const list=cells.get(Math.floor(x/32)*65536+Math.floor(z/32))
  return !!list?.some(w=>within(w.ring,x,z,pad))
}
/** The survey has the stop of Blok 44 inside a canopy. It stands at the kerb,
 * in front of the gap between the pair. */
export const stopBeside=(x:number,z:number):[number,number]=>x=== -5973&&Math.abs(z-794.8)<.05?[-5965.9,798.6]:[x,z]

type Ctx=OffscreenCanvasRenderingContext2D
const PAVED='#fff700',ASPHALT='#ffe85c'
// Paved ground round the canopies, out to the kerb, and the paths that join
// the moved slots to the footways.
const paved=[
  [-5985.5,797.2,-5949.6,786.4,-5948.4,791.6,-5984,803.2],[-5973.6,838.8,-5939.6,828.4,-5937.2,837.6,-5972.4,848],
  [-2036,-574.4,-2006,-560.8,-2009,-554.6,-2038,-567],[-2060.5,-536.4,-2030.4,-522.4,-2033.4,-516.4,-2061,-529]
]
const paths=[[-5631.3,-1900.3,-5625,-1897.4],[-5658.3,-1853.4,-5652,-1849.7],[-4759.4,-1345.2,-4752.6,-1341.1],[-4788.6,-1295.8,-4782,-1292.7],
  [-2244.3,274.2,-2249.4,270.8],[-2277.8,324,-2283,320.7]]
const near=(ring:number[],ox:number,oz:number)=>ring[0]>ox-60&&ring[0]<ox+572&&ring[1]>oz-60&&ring[1]<oz+572
function outline(ctx:Ctx,ring:number[],ox:number,oz:number,closed=true){
  ctx.beginPath()
  for(let i=0;i<ring.length;i+=2)ctx.lineTo(ring[i]-ox,ring[i+1]-oz)
  if(closed)ctx.closePath()
}
/** Paves the approaches, before the ground is sampled. */
export function wellPaving(ctx:Ctx,ox:number,oz:number){
  ctx.fillStyle=PAVED;ctx.strokeStyle=ASPHALT
  for(const ring of paved)if(near(ring,ox,oz)){outline(ctx,ring,ox,oz);ctx.fill()}
  ctx.lineCap='butt';ctx.lineWidth=3.6
  for(const p of paths)if(near(p,ox,oz)){ctx.beginPath();ctx.moveTo(p[0]-ox,p[1]-oz);ctx.lineTo(p[2]-ox,p[3]-oz);ctx.stroke()}
}
/** Cuts the openings in the control map and marks them as built over, which
 * keeps walkers, plants and parked cars out. */
export function wellHoles(ctx:Ctx,ox:number,oz:number,samples:Uint8Array){
  for(const w of [...wells,...pits]){
    const {ring}=w
    if(!near(ring,ox,oz))continue
    // The shader cuts at half of full blue. Asphalt beside the opening has
    // blue of its own, which would move that line. The threshold covers it at
    // the top of the stairs.
    if('style' in w)outline(ctx,[2,3,0,1,6,7,4,5].map(i=>ring[i]),ox,oz,false)
    else outline(ctx,ring,ox,oz)
    ctx.lineJoin='miter';ctx.lineCap='butt';ctx.lineWidth=2.4
    ctx.strokeStyle='style' in w&&w.style==='canopy'?PAVED:'#0df000';ctx.stroke()
    outline(ctx,ring,ox,oz)
    ctx.fillStyle='#ffffff';ctx.fill()
    // A pit is measured to the face of its walls. Its hole ends inside them,
    // or slivers of the ragged edge would show through.
    if(!('style' in w)){ctx.strokeStyle='#ffffff';ctx.lineWidth=.32;ctx.stroke()}
    const xs=ring.filter((_,i)=>i%2===0),zs=ring.filter((_,i)=>i%2)
    for(let z=Math.max(oz,Math.floor(Math.min(...zs)));z<=Math.min(oz+511,Math.max(...zs));z++)
      for(let x=Math.max(ox,Math.floor(Math.min(...xs)));x<=Math.min(ox+511,Math.max(...xs));x++)
        if(within(ring,x+.5,z+.5,0))samples[(z-oz)*512+x-ox]=4
  }
}
