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
  [[205,74.7],[325,71.1],[372,71.1],[520,74.6]],              // Milentija Popovića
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
  if(y===undefined)return source
  const cut=Math.min(source,y+Math.max(0,Math.abs(v)-FLAT)/RUN)
  // Fade the last few centimetres of the Narodnih heroja cut into the
  // original surface before the eastbound entry lane crosses the seam.
  return u>2905&&u<2925?cut+(source-cut)*(u-2905)/20:cut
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

// The slip lanes leave the motorway before the bank rises. Carry the
// grade of the carriageway out past their outer kerb, then blend back
// into the bank. Use the same profile for the terrain and the wheels,
// after the map's bridge corrections (which include the old bank).
// [start, full width from, full width to, end, half width]
const slips=[
  [205,222,272,309,22.8],   // Milentija Popovića
  [423,445,494,520,21],
  [1976,1997,2078,2100,27], // Bulevar umetnosti
  [2205,2226,2276,2314,23], // Omladinskih brigada
  [3930,3955,3988,4010,23]  // Partizanske avijacije
]
export function rampBed(x:number,z:number,ground:number){
  const v=Math.abs(across(x,z))
  if(v>REACH)return ground
  const u=along(x,z)
  for(const [start,a,b,end,width] of slips){
    if(u<=start||u>=end)continue
    const weight=Math.min(1,(u-start)/(a-start),(end-u)/(end-b),(width+18-v)/18)
    if(weight<=0)return ground
    const y=floor(u)!
    return ground+(y-ground)*weight
  }
  return ground
}
