// Cloth, skin and hair as they look from close by, in real measure: normal in
// red and green, roughness in blue, pigment in alpha.
import {sin,cos,abs,min,max,exp,sqrt,PI,hypot,clamp,dice} from './shape.mts'

export const SIZE=256
/** Centimetres across one picture, which the shaders know too. */
const n=SIZE,TAU=2*PI
type Height=(u:number,v:number)=>[relief:number,pigment:number,rough?:number]
/** Smooth luck from -1 to 1 that repeats, `k` by `m` lumps to a picture. */
function mist(seed:number,k:number,m=k){
  const rng=dice(seed),g=Float32Array.from({length:k*m},()=>rng()*2-1),s=(t:number)=>t*t*(3-2*t)
  return (u:number,v:number)=>{
    const x=(u%1+1)%1*k,y=(v%1+1)%1*m,i=Math.floor(x)%k,j=Math.floor(y)%m,a=s(x-Math.floor(x)),b=s(y-Math.floor(y))
    const at=(p:number,q:number)=>g[(q%m)*k+p%k]
    return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
  }
}
/** Cells like those of hide: how far to the nearest border. */
function cells(seed:number,k:number){
  const rng=dice(seed),p=Array.from({length:k*k},()=>[rng(),rng(),rng()])
  return (u:number,v:number)=>{
    const x=u*k,y=v*k,i=Math.floor(x),j=Math.floor(y);let a=9,b=9,id=0
    for(let q=-1;q<=1;q++)for(let r=-1;r<=1;r++){
      const c=p[((j+q+k)%k)*k+(i+r+k)%k],d=hypot(i+r+c[0]-x,j+q+c[1]-y)
      if(d<a){b=a;a=d;id=c[2]}else if(d<b)b=d
    }
    return [b-a,id]
  }
}
const stitch=(k:number,m:number,fuzz:number,seed:number):Height=>{
  const wool=mist(seed,128),uneven=mist(seed+1,k,m/2)
  return (u,v)=>{
    const x=(u*k)%1-.5,y=(v*m)%1-.5;let h=0
    // Each stitch is two strands that lean together.
    for(const s of [-1,1])for(const o of [-1,0,1]){const d=(x-s*(.24+(y+o)*.28))/.17,l=(y+o)/.72;h=max(h,exp(-d*d)*sqrt(max(0,1-l*l)))}
    return [h*.9+fuzz*wool(u,v)+.12*uneven(u,v),(h-.55)*.55+.25*fuzz*wool(u,v)+.10*uneven(u,v)]
  }
}
const twill=(k:number,slub:number,seed:number):Height=>{
  const fine=mist(seed,128),long=mist(seed+1,64,6),wide=mist(seed+2,8,48)
  return (u,v)=>{const d=.5+.5*sin(TAU*k*(u+v)),t=slub*(long(u,v)*.7+wide(u,v)*.3);return [d*.5+.25*fine(u,v)+.2*t,(d-.5)*.35+t+.16*fine(u,v)]}
}
const layers:Height[]=[
  // Skin: pores, and the fine net between them.
  (()=>{const c=cells(11,44),f=mist(12,96),w=mist(13,9);return (u,v)=>{const [d,id]=c(u,v);return [min(.45,d)*1.1+.22*f(u,v),.16*w(u,v)+.10*f(u,v)+(id>.9?-.10:0),.3*w(u,v)]}})(),
  // Hair, along v.
  (()=>{const a=mist(21,90,4),b=mist(22,128,7),c=mist(23,24,3);return (u,v)=>{const h=.55*a(u,v)+.35*b(u,v)+.3*c(u,v);return [h,h*.75]}})(),
  stitch(26,30,.12,31),
  twill(46,.16,41),
  // Leather.
  (()=>{const c=cells(51,30),d=cells(52,64),w=mist(53,5);return (u,v)=>{const [a,i]=c(u,v),[b]=d(u,v);return [min(.3,a)*2.2+min(.3,b)*.6,.35*min(.3,a)-.08+.18*w(u,v)+.1*(i-.5),-.3*w(u,v)]}})(),
  // Brushed metal.
  (()=>{const a=mist(61,6,128);return (u,v)=>[.2*a(u,v),.1*a(u,v)]})(),
  // Smooth.
  (()=>{const a=mist(71,32);return (u,v)=>[.03*a(u,v),.05*a(u,v)]})(),
  // Woollen cloth: felted, with a hint of its weave and stray hairs.
  (()=>{const a=mist(81,128),b=mist(82,40),c=mist(83,110,14),d=mist(84,14,110);return (u,v)=>{const s=max(0,c(u,v)-.35)+max(0,d(u,v)-.35);return [.35*a(u,v)+.35*b(u,v)+.6*s+.12*sin(TAU*32*u)*sin(TAU*32*v),.22*a(u,v)+.22*b(u,v)+.35*s]}})(),
  // Nylon: crinkled, with a fine grid against tearing.
  (()=>{const a=mist(91,7),b=mist(92,15),c=mist(93,30);return (u,v)=>{const k=abs(a(u,v)+.5*b(u,v)),g=max(0,cos(TAU*20*u)-.93)+max(0,cos(TAU*20*v)-.93);return [2.6*k+.7*b(u,v)+.3*c(u,v)+1.4*g,.10*k+.5*g,.25*a(u,v)]}})(),
  // A thick pullover.
  stitch(13,16,.16,101),
  // Denim: a white thread under the blue one.
  twill(38,.34,111),
]
export function cloth(){
  return layers.map(f=>{
    const h=new Float32Array(n*n),ink=new Float32Array(n*n),dull=new Float32Array(n*n),out=new Uint8Array(n*n*4),encode=(v:number)=>Math.round(clamp(v)*255)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const [a,b,c=0]=f(x/n,y/n);h[y*n+x]=a;ink[y*n+x]=b;dull[y*n+x]=c-.25*a}
    let mean=0;for(const v of ink)mean+=v/n/n
    let flat=0;for(const v of dull)flat+=v/n/n
    const at=(x:number,y:number)=>h[((y+n)%n)*n+(x+n)%n]
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const j=(y*n+x)*4,u=at(x-1,y)-at(x+1,y),v=at(x,y-1)-at(x,y+1),k=.5/sqrt(1+u*u+v*v)
      // Every picture is neither lighter nor darker than plain cloth.
      out[j]=encode(.5+u*k);out[j+1]=encode(.5+v*k);out[j+2]=encode(.5+dull[y*n+x]-flat);out[j+3]=encode(.5+ink[y*n+x]-mean)
    }
    return out
  })
}
