// Three tileable linear material maps in a single fetch. Red channel is
// moulded vinyl, green is the seat weave, blue is denim / floor felt.
import sharp from 'sharp'
const n=512,out=Buffer.alloc(n*n*3)
let seed=1981
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
const byte=x=>Math.max(0,Math.min(255,Math.round(x*255)))
function field(samples){
  const data=Float32Array.from({length:samples*samples},()=>rnd()-.5)
  const at=(x,y)=>data[(y%samples)*samples+x%samples]
  return (u,v)=>{
    const X=u*samples,Y=v*samples,x=Math.floor(X),y=Math.floor(Y)
    const mix=(a,b,f)=>a+(b-a)*f*f*(3-2*f)
    return mix(mix(at(x,y),at(x+1,y),X-x),mix(at(x,y+1),at(x+1,y+1),X-x),Y-y)
  }
}
const dot=field(168),rub=field(32),fibre=field(61),wear=field(7),fuzz=field(220)
const {PI,sin,cos,abs}=Math
for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=x/n,v=y/n,i=3*(y*n+x)
  const web=dot(u,v),patch=rub(u,v),patina=wear(u,v),grain=rnd()-.5
  const noisy=fuzz(u,v)
  const ridges=.5-1.72*abs(web)
  out[i]=byte(.476+.68*ridges+.31*grain+.16*patch+.11*patina+.11*noisy)
  const bend=fibre(u,v)*.22
  const cord=cos(2*PI*(u*129+v*18)+bend)
  const ribs=sin(2*PI*(u*51+v*48)+bend)
  const yarn=sin(2*PI*(v*64)+bend)
  out[i+1]=byte(.496+.17*cord+.17*ribs+.09*yarn+.05*patina+.33*grain+.26*noisy+.102*patch)
  out[i+2]=byte(.498+.215*sin(2*PI*(u*117-v*92)+bend)+.32*grain+.21*patch+.15*patina+.48*noisy)
}
await sharp(out,{raw:{width:n,height:n,channels:3}}).webp({lossless:true,effort:6}).toFile('public/yugo/trim.webp')
