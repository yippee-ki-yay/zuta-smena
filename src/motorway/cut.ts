// The motorway through Novi Beograd runs in a shallow cut wherever a boulevard
// crosses it, so the boulevards stay level, and climbs evenly through the edge
// of the plateau at Bežanijska kosa. The height map shows neither. Depths are
// estimates from Panoramax street views of 2024 to 2026 and the headroom signs.
// Shared by the terrain worker, wheels and traffic: no road graph in here.

// The axis between the carriageways is straight to half a metre.
const X=-2163.9,Z=359.9,EX=-.8409,EZ=-.5412
/** Metres along the motorway toward Zagreb, and across it toward Zemun. */
export const along=(x:number,z:number)=>(x-X)*EX+(z-Z)*EZ
export const across=(x:number,z:number)=>(z-Z)*EX-(x-X)*EZ
/** Level of the lanes at some distances along. Between two cuts there is
 * nothing: the lanes lie on the ground of the height map. */
const floors:[number,number][][]=[
  [[205,74.7],[325,71.1],[372,71.1],[520,74.2]],              // Milentija Popovića
  [[1795,75.2],[1922,71.1],[1970,71.1],[2100,74.7]],          // Bulevar umetnosti
  [[2205,74.1],[2320,70.9],[2372,70.9],[2490,73.6],[2640,73.9],[2732,72],[2776,72],[2925,76.2]], // Omladinskih, Narodnih heroja
  [[3400,79.2],[3549,83.8],[3700,88.4],[3860,93.2],[3910,94.1],[4010,96.3]]  // Bežanijska kosa
]
const FLAT=16.4,REACH=46
function floor(u:number){
  for(const f of floors){
    const n=f.length-1
    if(u<=f[0][0]||u>=f[n][0])continue
    let i=1
    while(f[i][0]<u)i++
    const [a,ya]=f[i-1],[b,yb]=f[i],t=(u-a)/(b-a)
    // The long climb is one even grade. Elsewhere the lanes dip gently.
    return ya+(yb-ya)*(f===floors[3]?t:t*t*(3-2*t))
  }
}
/** Metres of bank to each metre of height. */
const RUN=2
export const place=(u:number,v:number)=>({x:X+u*EX-v*EZ,z:Z+u*EZ+v*EX})
/** Turns the first axis of a box along the motorway. */
export const YAW=Math.atan2(EZ,EX)
export function motorwayCut(x:number,z:number,source:number){
  const v=across(x,z)
  if(v>REACH||v<-REACH)return source
  const u=along(x,z),y=floor(u)
  return y===undefined?source:Math.min(source,y+Math.max(0,Math.abs(v)-FLAT)/RUN)
}
/** Beside the foot of a bank, where a long triangle of verge would lie above
 * the ground. */
export function onFoot(x:number,z:number){
  const v=Math.abs(across(x,z))-FLAT
  if(v>7||v<-7)return false
  const u=along(x,z)
  return floors.some(f=>u>f[0][0]&&u<f.at(-1)![0])
}
/** Squares of the ground mesh that the foot of a bank passes through. */
export function onCut(x:number,z:number,size:number){
  const cx=x+size/2,cz=z+size/2,r=size*.71
  if(Math.abs(across(cx,cz))>REACH+r)return false
  const u=along(cx,cz)
  return floors.some(f=>u>f[0][0]-r&&u<f.at(-1)![0]+r)
}
