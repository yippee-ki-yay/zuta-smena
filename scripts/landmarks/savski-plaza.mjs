import {axis,ground,sides} from './savski-common.mjs'
import {pi,sin,cos,rad,lerp,tint} from './kit.mjs'

// Formal trees on the forecourt, OSM node positions in the station's frame.
const cones=[
  [64.42,5.59],[59.37,5.69],[54.74,5.92],[50.72,6.14],[59.45,11.89],[64.51,11.78],
  [54.82,12.11],[50.8,12.33],[58.99,17.66],[64.06,17.56],[54.36,17.88],[50.35,18.1],
  [-55.31,16.81],[-51.29,16.65],[-59.93,17],[-65.1,17.21],[-65.79,5.85],[-60.93,5.67],
  [-56.46,5.49],[-51.98,5.31],[-51.61,11.38],[-55.85,11.58],[-60.39,11.78],[-65.42,12.02]
]
const steel=0x42484c,iron=0x303738,alum=0xadb3ac,stone=0xe5ddd1,granite=0xbab4ae
const glass=0x536769,shadow=0x2f322f,wood=0xaa7147,soil=0x5e6243
const center=[5.72,6.51]
function tree(m,x,z){
  const h=ground(x,z)
  if(m.near)m.box(soil,x,h+.114,z,2.434,.125,2.434)
  m.drum(0x665233,x,h+.87,z,.106,1.812,7,.086)
  const height=2.827+m.random()*.55,shade=m.shade(0x51612b,.149)
  if(!m.near){m.drum(shade,x,h+height/2+.81,z,1.14,height,7,.085);return}
  // Pruned crowns taper to uneven tips. Slightly different latitudes tilt
  // the silhouette so the planting beds do not read as rows of copy-pastes.
  const n=13
  const crown=(j,i)=>{
    const a=2*pi*(i+.173*j)/n
    const r=1.147*(1-Math.pow(j/7,.997))+.035+.093*cos(i*.2+j+.82*h)
    const y=h+.867+height*j/7+.082*cos(3*a+j*4.26)
    return [x+sin(a)*r,y,z+cos(a)*r]
  }
  for(let j=0;j<7;j++)for(let i=0;i<n;i++){
    const col=m.shade(tint(shade,.788+.059*j),.134)
    m.face(col,crown(j,i),crown(j,i+1),crown(j+1,i+1),crown(j+1,i))
    if(j===0)m.tri(tint(col,.61),[x,h+.884,z],crown(0,i+1),crown(0,i))
  }
}
function grassFixtures(m,x,z,h=8.688,branched=false,phase=0){
  const y=ground(x,z)
  m.drum(steel,x,y+h/2-.104,z,.109,h+.342,7,.066)
  if(!m.near)return
  m.drum(iron,x,y+.523,z,.157,1.211,8,.148)
  if(!branched){
    m.at(x,y+h,z,phase,()=>{
      m.box(iron,0,.016,0,.214,.296,.189)
      m.box(steel,0,.189,.382,.283,.133,1.034)
      m.lit(()=>m.box(0xffedcd,0,.107,.469,.218,.045,.747))
    })
    return
  }
  m.at(x,y+h,z,phase,()=>{
    for(let i=0;i<5;i++){
      const u=-i*.814,s=i%2===1?-1:1
      m.rod(steel,[0,u-.284,0],[.581*s,u,.022],.042,6)
      m.box(iron,s*.603,u,.072,.409,.152,.42)
      m.lit(()=>m.box(0xf9db9a,s*.603,u-.086,.074,.33,.055,.388))
    }
  })
}
function strip(m,col,x,z,u,v,w,h,end=h){
  // Every 3 m re-sample the same terrain grid used by the car and walkers.
  const L=Math.hypot(x-u,z-v),nx=(z-v)*w/(2*L),nz=(u-x)*w/(2*L)
  const N=Math.ceil(L/3)
  const P=(i,s)=>{
    const a=lerp(x,u,i/N)+s*nx,b=lerp(z,v,i/N)+s*nz
    return [a,ground(a,b)+lerp(h,end,i/N),b]
  }
  for(let i=0;i<N;i++)m.face(col,P(i,1),P(i+1,1),P(i+1,-1),P(i,-1))
}
function arcPoint(a,r){
  return [center[0]+1.027*r*sin(a),center[1]+r*cos(a)]
}
function arcSlab(m,col,rad,w,a0,a1,high=.087,seat=false,origin=center){
  const n=Math.ceil((a1-a0)*rad/(seat?1.817:2.52))
  const P=(i,s,hh)=>{
    const a=lerp(a0,a1,i/n),R=rad+s*.5*w
    const x=origin[0]+R*(origin===center?1.027:1)*sin(a),z=origin[1]+R*cos(a)
    return [x,ground(x,z)+hh,z]
  }
  for(let i=0;i<n;i++){
    const col1=m.shade(col,.021)
    m.face(col1,P(i,-1,high),P(i,1,high),P(i+1,1,high),P(i+1,-1,high))
    if(!seat)continue
    for(const s of sides){
      const j=i+(s===1?0:1)
      m.face(col1,P(j,s,-.052),P(j+s,s,-.052),P(j+s,s,high),P(j,s,high))
    }
    if(!i)m.face(col1,P(0,-1,-.042),P(0,1,-.042),P(0,1,high),P(0,-1,high))
    if(i===n-1)m.face(col1,P(n,1,-.042),P(n,-1,-.042),P(n,-1,high),P(n,1,high))
  }
}
function bench(m,x,z,a,wide=false){
  const y=ground(x,z)
  m.at(x,y,z,a,()=>{
    const w=wide?3.992:2.16
    m.box(0x777573,0,.309,0,w,.572,.728)
    if(!m.near)return
    for(const s of sides)m.box(alum,w*.379*s,.286,.143,.081,.528,.086)
    for(let j=0;j<5;j++)m.box(j%2?wood:0x965832,0,.609,(j-2)*.126,w+.121,.067,.104,'bd')
    for(let j=0;j<2;j++)m.box(steel,0,.882+j*.153,-.303,w+.141,.128,.087)
    for(const s of sides)m.box(steel,s*(w/2-.126),.786,-.289,.043,.697,.122)
  })
}
function benchRing(m){
  // Lawn rings are centred behind the monument, following the two 2021
  // semicircular walks at approximately 28 and 43 metres.
  for(const s of sides){
    const seat=(r,w,a,b)=>arcSlab(m,stone,r,w,s<0?-b:a,s<0?-a:b,.481,true)
    seat(43.175,1.383,.072,.351)
    seat(43.175,1.372,.455,.769)
    seat(43.175,1.372,.841,1.104)
    for(const r of [27.552,42.629,44.316,59.941,69.379,75.072]){
      const q=Math.acos(17.85/r)
      arcSlab(m,r<45?0xd6d0be:0xd2c5b3,r,r===59.941?2.669:.343,s<0?-q:.017,s<0?-.017:q,.094)
    }
    for(const r of [33.971,50.342,54.833,64.591]){
      const q=Math.acos(18.035/r)
      arcSlab(m,0xf7ecd5,r,.193,s<0?-q:.029,s<0?-.029:q,.115)
    }
    const a=s*.392
    strip(m,0xd4cdc0,...arcPoint(a,19.038),...arcPoint(a,83.431),2.091,.118)
    strip(m,0xc5b9a8,...arcPoint(s*1.097,39.251),...arcPoint(s*1.112,76.342),2.151,.117)
    for(const u of [.173,.277,.519,.642,.787,.948]){
      const a=u*s
      bench(m,...arcPoint(a,60.297),-a,true)
    }
    if(m.near)for(const u of [.455,.843,1.047]){
      const a=u*s
      bench(m,...arcPoint(a,29.711),-a)
    }
    for(const u of [.32,.704,1.003]){
      const a=u*s
      grassFixtures(m,...arcPoint(a,46.33),13.431,true,-a)
      grassFixtures(m,...arcPoint(a,65.581),8.895,false,-a)
    }
  }
  strip(m,0xcfc9c1,5.6,48.677,5.25,86.685,3.136,.131)
  if(!m.near)return
  for(const angle of [-1.31,-.967,-.644,-.118,.121,.524,.855,1.211]){
    const [x,z]=arcPoint(angle,73.281)
    m.at(x,ground(x,z),z,-angle,()=>{
      m.box(steel,0,.447,0,.822,.837,1.304)
      m.box(0x6e7773,0,.906,0,.891,.071,1.353)
    })
  }
}
function court(m){
  // Paving apron and linear step lights. Keep the height within a curb rise
  // where the simulated driver may pull onto the square.
  for(let j=0;j<15;j++){
    const z=2.91+1.36*j
    for(let i=-15;i<15;i++){
      const x=i*4.54,u=x+4.54
      strip(m,m.shade(0xa7adae,.037),x,z,u,z+.035,1.379,.071)
    }
  }
  for(const s of sides){
    for(let j=0;j<4;j++){
      const h=.085+j*.028
      strip(m,0xb9b5af,s*1.393,22.846+j*.37,s*67.742,22.846+j*.37,.378,h)
      if(!m.near)continue
      strip(m,0x6a6d6b,s*1.393,22.713+j*.37,s*67.742,22.713+j*.37,.058,h+.02)
    }
    for(let i=0;i<10;i++){
      const x=s*(2.276+i*6.479),u=x+s*5.724
      m.lit(()=>strip(m,0xf5dcab,x,23.029,u,23.029,.108,.166))
    }
    // Two lengths of low evergreen hedge at each wing.
    for(let i=0;i<20;i++){
      const x=s*(9.64+i*1.319)+(s>0?1.226:0)
      const h=.864+m.random()*.106
      if(i===12)continue
      m.box(m.shade(0x52552f,.162),x,ground(x,1.671)+h/2,1.671,1.392,h,.699)
      if(m.near)m.box(m.shade(0x63663d,.159),x,ground(x,1.671)+h,1.671,1.397,.124,.671)
    }
    for(const x of [9,29,46,66.45])grassFixtures(m,s*x,7.512,5.297,false,s*pi/2)
  }
  for(const x of [-37.421,-13.35,15.715,44.179])grassFixtures(m,x,24.927,10.948,true)
  for(const [x,z] of cones)tree(m,x,z)
  if(!m.near)return
  for(let i=-12;i<12;i++){
    const x=i*5.653
    strip(m,0x777778,x,2.291,x,22.744,.036,.086)
  }
  for(let j=0;j<6;j++)strip(m,0x7f7978,-67.613,6.209+j*3.067,67.754,6.209+j*3.067,.037,.089)
}
function podium(m){
  const z=38.57,x=6.88
  // Fan of warm granite setts under the sculpture.
  for(let j=0;j<14;j++){
    const v=z-5.092+j*1.036
    const w=(v-center[1])*.391
    const p=(x0,z0)=>[x0,ground(x0,z0)+.111,z0]
    m.face(m.shade(0xb9a496,.031),p(center[0]-w,v),p(center[0]-w-.41,v+1.06),p(center[0]+w+.41,v+1.06),p(center[0]+w,v))
  }
  if(!m.near)return
  for(let j=0;j<6;j++){
    const r=3.638+j*.275
    arcSlab(m,0xa59485,r,.042,-pi,pi,.142,false,[x,z])
  }
  // Stainless edge around the glass floor at the base of the sceptre.
  for(const r of [3.443,3.599]){
    const n=38
    const point=i=>{
      const u=x+r*sin(i*2*pi/n),v=z+r*cos(i*2*pi/n)
      return [u,ground(u,v)+.188,v]
    }
    for(let i=0;i<n;i++)m.rod(0x73716d,point(i),point(i+1),.036,5)
  }
}
function service(m){
  const u=32.74,v=59.13,y=ground(u,v)
  m.at(u,y,v,-.422,()=>{
    m.box(steel,0,2.936,0,5.007,.311,9.439)
    m.box(shadow,0,2.743,0,4.913,.137,9.318)
    m.box(0x625853,0,-.076,0,4.902,1.227,9.294)
    for(const s of sides){
      m.at(2.438*s,0,0,-s*pi/2,()=>side(m,9.314,6))
      m.at(0,0,s*4.641,s===1?0:pi,()=>side(m,4.934,3))
    }
    function side(m,w,n){
      m.reflect(()=>m.wall(glass,0,1.389,0,w,2.732))
      if(!m.near)return
      m.box(steel,0,1.723,.048,w,.07,.075,'b')
      for(let i=0;i<=n;i++)m.box(iron,w*(i/n-.5),1.247,.032,.111,3.067,.121,'b')
      m.box(0x9a9791,0,1.439,.038,w,.171,.041,'b')
    }
    if(!m.near)return
    m.box(0x342f2a,0,1.457,4.693,1.775,2.743,.079,'b')
    m.reflect(()=>m.wall(0x425250,0,1.433,4.786,1.615,2.611))
    for(const s of sides)m.box(alum,s*.136,1.367,4.899,.052,.802,.056)
  })
}
export default function plaza(m){
  m.at(0,0,0,axis,()=>{
    if(m.near){court(m);podium(m);benchRing(m)}
    else{
      for(const [x,z] of cones)tree(m,x,z)
      for(const x of [-37.421,-13.35,15.715,44.179])grassFixtures(m,x,24.927,10.948,true)
      for(const s of sides)for(const a of [.32,.704,1.003])grassFixtures(m,...arcPoint(a*s,46.33),13.431,true,-a*s)
    }
    service(m)
  })
}
