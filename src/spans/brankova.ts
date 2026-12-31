const fade=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Brankova crosses the slip road from Zeleni venac on an overpass just before
// Brankov most. The 16 m DEM averages the two levels, which left the lower
// lanes painted across the upper ones. Sink the slip road, its loop and the
// foot of Pop Lukina to their real level. Shared by the terrain worker, wheel
// probes and traffic, so it must not depend on the road graph.
//
// Each floor follows a street: [x, z, height, half width, slope of the banks].
const floors=[
  // Pop Lukina down to the overpass, under it, and round to the bridge.
  [[-540,-489,90.85,5.2,.18],[-540,-503,90.2,5.2,.18],[-541.7,-508.3,90.05,5.2,.18],[-543.1,-517.7,89.4,5.2,.18],[-545,-525.8,88.75,5.2,.18],
    [-546.6,-531.6,88.3,5.2,.3],[-550.7,-542.3,87.55,5.2,.5],[-555.2,-550.5,87.2,5.8,.6],[-561.1,-560.8,86.95,6.4,.7],[-573.3,-577.4,86.65,6.4,.7],
    [-578.2,-582.4,86.65,6.6,.7],[-581.4,-585.5,86.68,6.6,.7],[-586,-588.3,86.75,6.6,.7],[-591.4,-590.9,86.85,6.6,.7],[-597,-592.9,87,6.6,.7],
    [-602,-593.7,87.16,6.6,.7],[-607.4,-593.9,87.37,6.4,.7],[-614,-592.9,87.6,6,.7],[-619.7,-591.1,87.8,5.4,.7],[-624.4,-589,87.98,5,.7],
    [-633,-583.9,88.25,5,.7],[-643.3,-574.8,87.75,5,.7],[-653.7,-565.6,86.77,5,.7]],
  // The exit from the bridge to Zeleni venac, and the link between the two.
  [[-612.4,-532.8,87.95,5.2,.3],[-602,-531.1,88,5.2,.3],[-590.8,-529.5,88.1,5.2,.3],[-575.1,-528,88.2,5.2,.27],[-569,-526.8,88.22,5.2,.24],
    [-563.2,-525.6,88.4,5.2,.24],[-556.3,-522.7,88.87,5.2,.24],[-549.6,-518.2,89.4,5.2,.24],[-541.7,-508.3,90.05,5.2,.2]],
  [[-575.1,-528,88.2,2.6,.2],[-568,-529.3,88.22,2.6,.2],[-564.7,-530.5,88.2,2.6,.2],[-558.3,-535.3,87.95,3.4,.3],[-555.1,-544.7,87.45,4.2,.4],[-555.2,-550.5,87.2,4.2,.5]]
]
// The foot of the retaining wall, from the loop (OSM way 1371309523 and its
// neighbours) past both abutments to the corner of the VOX building.
export const wall=[
  [-630.6,-593.5],[-622.2,-597.9],[-618.7,-599.2],[-609.6,-600.7],[-602.7,-600.7],[-598.2,-600.1],[-565,-593],[-564.8,-582.2],
  [-558.2,-573.6],[-557.1,-565],[-550.6,-557],[-549.4,-549.5],[-526,-546.5]
]
// Behind it the streets keep their height. The last leg runs inside houses.
const upper=[...wall,[-527,-509],[-527,-494],[-500,-480],[-380,-480],[-380,-720],[-645,-720]]
const WEST=-672,EAST=-505,NORTH=-618,SOUTH=-476
// The ground steps up this far behind the face, so that no triangle of the
// 1 m terrain grid reaches through the wall.
const BACK=1.45,LEDGE=1.95

// West, east, north and south edges of the two decks.
const slabs=[[-582.4,-547.6,-565.2,-550.4],[-587.5,-554.9,-573.4,-564.7]]
const near=(x:number,z:number,ax:number,az:number,bx:number,bz:number)=>{
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
  return [Math.hypot(x-ax-dx*t,z-az-dz*t),t]
}
/** Share of the original ground kept: 0 below the wall, 1 behind its ledge. */
function held(x:number,z:number){
  let inside=false,d=LEDGE
  for(let i=0,j=upper.length-1;i<upper.length;j=i++){
    const [ax,az]=upper[i],[bx,bz]=upper[j]
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside
    d=Math.min(d,near(x,z,ax,az,bx,bz)[0])
  }
  return inside?fade((d-BACK)/(LEDGE-BACK)):0
}
/** One even grade for both carriageways across the overpass. The hillside
 * tilts sideways, which left a lip of up to .4 m at the ends of the decks. */
export const brankovaHeight=(x:number)=>91.5+.0707*(x+587.5)
function bed(x:number,z:number,source:number){
  const w=fade((x+622)/28)*fade((-520-x)/23)*fade((z+584)/10)*fade((-541-z)/9)
  return source+(brankovaHeight(x)-source)*w
}
export function brankova(x:number,z:number,source:number){
  if(x<WEST||x>EAST||z<NORTH||z>SOUTH)return source
  source=bed(x,z,source)
  let y=source
  for(const f of floors){
    let best=1e6,floor=source
    for(let i=1;i<f.length;i++){
      const a=f[i-1],b=f[i],[d,t]=near(x,z,a[0],a[1],b[0],b[1])
      if(d>=best)continue
      best=d
      floor=a[2]+(b[2]-a[2])*t+(a[4]+(b[4]-a[4])*t)*Math.max(0,d-a[3]-(b[3]-a[3])*t)
    }
    y=Math.min(y,floor)
  }
  // The last bend below the bridge and the merge share a broad apron.
  // Its nearest centreline changes at an angle, so use one smooth grade
  // from the crest of the loop right through the merge instead.
  if(x<-616&&x>-666&&z<-558&&z>-600){
    const along=-(x+633)*.767+(z+583.9)*.642
    const across=(x+633)*.642+(z+583.9)*.767
    const apron=88.19-.00205*along*along
    const f=fade((x+666)/12)*fade((-616-x)/10)*fade((z+600)/6)*fade((-558-z)/6)
    const lane=fade((11-Math.abs(across))/5)
    const merge=fade((-637-x)/11)*fade((z+577)/9)
    const approach=86.75+.082*(x+653.7)
    const target=apron+(approach-apron)*merge
    y+=(target-y)*f*Math.max(lane,merge)
  }
  if(y<source)y+=(source-y)*held(x,z)
  else y=source
  // The map holds pavement and kerbs below the decks. Keep them under the slab
  // near its ends, where the ground comes up to the level of the lanes.
  // Leave the last terrain vertex at each approach on the road plane.
  // A fractional edge here pulled its asphalt triangles down under the deck.
  // The upper approach rounds the corner of the wall at Pop Lukina.
  if(x>-556&&x<-554&&z>-566&&z<-564)
    y+=(brankovaHeight(x)-y)*fade(1-Math.abs(x+555))*fade(1-Math.abs(z+565))
  const low=brankovaHeight(x)-.8
  if(y>low)for(const [x0,x1,z0,z1] of slabs){
    y+=Math.min(0,low-y)*fade((x-Math.ceil(x0))/.75)*fade((Math.floor(x1)-x)/.75)*fade((z-z0)/.9)*fade((z1-z)/.9)
  }
  return y
}
const wallDistance=(x:number,z:number)=>{
  let d=1e6
  for(let i=1;i<wall.length;i++)d=Math.min(d,near(x,z,wall[i-1][0],wall[i-1][1],wall[i][0],wall[i][1])[0])
  return d
}
/** Ground too steep for the regular terrain grid. */
export function brankovaSteep(x:number,z:number,size:number){
  if(x>-520||x+size<-640||z>-535||z+size<-610)return false
  if(slabs.some(([x0,x1,z0,z1])=>x<x1&&x+size>x0&&z<z1&&z+size>z0))return true
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)if(wallDistance(x+i*size/8,z+j*size/8)<3)return true
  return false
}
export const onBrankovaBank=(x:number,z:number)=>x>-645&&x<-520&&z>-606&&z<-530&&(wallDistance(x,z)<4||slabs.some(([x0,x1,z0,z1])=>x>x0-1&&x<x1+1&&z>z0-1&&z<z1+1))

/** The mapped decks of the two carriageways. */
export const overpass=new Set([41235874,41235876])
