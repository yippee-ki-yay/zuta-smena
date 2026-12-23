// Generate a tileable, linear array of micro-surface maps for all vehicles.
// Run with node scripts/driver/surfaces.mjs. RG stores signed normal XY.
// B stores roughness variation around each finish's base. A stores cavities,
// small reflectance variations and water coverage in the final layer.
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

const size=128, area=size*size, bytes=Buffer.alloc(8*area*4)
let seed=3918
const next=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
const {sin,cos,sqrt,abs,exp,hypot,PI}=Math, tau=PI*2
const sat=x=>Math.max(0,Math.min(1,x))
const byte=x=>Math.round(sat(x)*255)
const lerp=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
function field(width,height=width){
  const values=Float32Array.from({length:width*height},()=>next()-.5)
  const at=(x,y)=>values[(y%height)*width+x%width]
  return (x,y)=>{
    const u=x*width,v=y*height,i=Math.floor(u),j=Math.floor(v)
    return lerp(lerp(at(i,j),at(i+1,j),u-i),lerp(at(i,j+1),at(i+1,j+1),u-i),v-j)
  }
}
const coarse=field(5),soft=field(14),medium=field(37),pores=field(72),fine=field(100)
const polish=field(5,96), fineGroove=field(4,57)
function layer(id,depth,fn){
  const heights=new Float32Array(area)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,j=4*(area*id+i)
    const [h,rough,dye]=fn(x/size,y/size)
    bytes[j+2]=byte(.5+rough)
    bytes[j+3]=byte(dye)
    heights[i]=h
  }
  const h=(x,y)=>heights[(x+size)%size+size*((y+size)%size)]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const j=4*(area*id+y*size+x)
    const dx=depth*(h(x-1,y)-h(x+1,y)),dy=depth*(h(x,y-1)-h(x,y+1))
    const f=.5/sqrt(dx*dx+dy*dy+1)
    bytes[j]=byte(.5+dx*f);bytes[j+1]=byte(.5+dy*f)
  }
}
// Orange peel, imperfect buffing and residual polish on old lacquer.
layer(0,1.1,(u,v)=>{
  const a=soft(u,v),b=medium(u,v),c=coarse(u,v),d=pores(u,v)
  const streak=Math.pow(2*abs(fineGroove(u,v)),5)
  return [.57*a+.43*b+.16*d+.094*streak,.52*c+.21*a+.15*b+.24*streak,.5+.26*c+.06*b-.22*streak]
})
// Stippled vinyl, rubber and moulded switchgear.
layer(1,1.3,(u,v)=>{
  const t=.45-abs(pores(u,v))*1.94+fine(u,v)*.45+medium(u,v)*.47
  return [t,.23*soft(u,v)-.42*t,.5+.63*t]
})
// Crossed yarn, with a slight offset between successive weft threads.
layer(2,1.07,(u,v)=>{
  const warp=sin(tau*(u*25+v*4)+.32*medium(u,v))
  const weft=sin(tau*(v*31+u*2)+.41*pores(u,v))
  const fibre=.32*warp+.26*weft+.17*warp*weft+.22*fine(u,v)
  return [fibre,.33*fibre+.17*soft(u,v),.5+.47*fibre+.15*medium(u,v)]
})
// Slightly polished ridges, matte hollows and skin pores.
layer(3,1.28,(u,v)=>{
  const ridge=abs(soft(u,v)+.19*medium(u,v))
  const grain=medium(u,v)+.33*pores(u,v)
  const pore=.76*Math.pow(sat(1.82*grain),3),crease=.34*exp(-1800*ridge*ridge)
  return [.28*grain-crease-pore,.31*coarse(u,v)+pore*.58+crease,.5+.16*grain-pore*.64-crease*.32]
})
// Brushed and stamped metals.
layer(4,1.5,(u,v)=>{
  const scratch=polish(u,v)+.5*fineGroove(u,v),spot=soft(u,v)
  return [scratch+.23*spot,.47*scratch+.18*spot,.5+.17*scratch+.12*spot]
})
// Float glass. The surface is much smoother than stamped metal.
layer(5,1.2,(u,v)=>{
  const wipe=.41*polish(u,v)+.4*soft(u,v)+.21*coarse(u,v)
  return [coarse(u,v)+.041*wipe,.64*wipe,.5+.18*wipe]
})
// Horizontal prismatic ribs behind a fluted lamp cover.
layer(6,.8,(u,v)=>{
  const x=cos(tau*u*19),y=cos(tau*v*9)
  const lens=x*.37+y*.27+sin(tau*v*27)*.084
  return [lens,-.25*x-.13*y,.5+lens*.56]
})
// Sparse beads on wet enamel, with smaller droplets at the fringes.
const rain=new Float32Array(area)
for(let i=0;i<384;i++){
  const cx=size*next(),cy=size*next(),r=.41+2.24*next()**4
  for(let y=Math.floor(cy-4);y<=cy+4;y++)for(let x=Math.floor(cx-4);x<=cx+4;x++){
    const k=(x+size)%size+size*((y+size)%size)
    const d=hypot(x-cx,(y-cy)*.87)/r
    rain[k]=Math.max(rain[k],sqrt(sat(1-d*d)))
  }
}
layer(7,1.52,(u,v)=>{
  const h=rain[area*v+u*size]
  return [h,-.43*h,h]
})
const payload=gzipSync(bytes,{level:9})
writeFileSync('public/yugo/surfaces.bin.gz',payload)
console.log(payload.length,'bytes. Raw',bytes.length,'bytes.')

