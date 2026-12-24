// The 16 m DEM averages the motorway at Autokomanda with the flyovers and the
// street junction above it, which left the lanes a metre or two under the
// slabs. Lower the motorway to its real level. Shared by the terrain worker,
// wheel probes and traffic, so it must not depend on the road graph.
const X=576.5,Z=2071.8,EX=.7002,EZ=.714
const LOW=90.05,TOP=94.9
const fade=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)

/** Metres along the motorway toward Niš, and across it toward the junction. */
export const along=(x:number,z:number)=>(x-X)*EX+(z-Z)*EZ
export const across=(x:number,z:number)=>(x-X)*EZ-(z-Z)*EX
export const place=(u:number,v:number)=>({x:X+u*EX+v*EZ,z:Z+u*EZ-v*EX})

// The level floor widens east of the decks, where the slip road runs in. The
// junction side is steep behind a wall between the two slopes.
const edge=(u:number)=>6.9+10.4*Math.min(1,Math.max(0,(u-12)/70))
const run=(u:number)=>1.6+4.4*fade((-72-u)/18)+12.4*fade((u+8)/28)
function side(u:number,v:number){
  return v>0?1-fade((v-edge(u))/run(u)):1-fade((-18-v)/6)
}
export function underpass(x:number,z:number,source:number){
  const u=along(x,z),v=across(x,z)
  if(u<-225||u>155||v<-24||v>32)return source
  const floor=LOW+(TOP-LOW)*fade((-32-u)/175)+2.65*fade((u-5)/95)
  const weight=fade((u+225)/55)*fade((155-u)/55)*side(u,v)
  return Math.min(source,source+(floor-source)*weight)
}
/** Banks too steep for the regular terrain grid. */
export function steep(x:number,z:number,size:number){
  const reach=size*.75
  const cx=x+size*.5,cz=z+size*.5,u=along(cx,cz),v=across(cx,cz)
  if(u<-150-reach||u>80+reach||v<-24-reach||v>30+reach)return false
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
    const px=x+i*size/8,pz=z+j*size/8,a=along(px,pz),b=across(px,pz)
    if(a<-150||a>80)continue
    const w=side(a,b)
    if(w>.01&&w<.99)return true
  }
  return false
}
export const onBank=(x:number,z:number)=>{
  const u=along(x,z),v=across(x,z)
  return u>-150&&u<80&&v>-25&&v<32&&(v<-17||v>6)
}
