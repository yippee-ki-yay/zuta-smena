// Shared parts for the big buildings on the hills above the Sava: BIGZ,
// the Skyline towers, the Clinical Centre, Beograd Centar and Ineks.
// Sources in sava-hills.md.
import {ShapeUtils,Vector2} from 'three'
import {lerp,sin,cos,tint} from './kit.mjs'
import {ground} from './ground.mjs'

// World metres to the site's own frame, and pavement heights in it.
export const site=(X,Z)=>({
  X,Z,
  p:([x,z])=>[x-X,z-Z],
  y:(x,z)=>ground(x,z)-ground(X,Z),
  // Height above sea level of the site's zero, as src/landmarks/layer.ts sets it.
  zero:ground(X,Z)+.115
})
// Outline with rounded corners as wall segments, walked with the outside on
// the viewer's side and a on the left. r gives a radius for every corner.
export function rounded(pts,r=()=>0,n=5){
  let s=0
  pts.forEach(([x,z],i)=>{const [u,v]=pts[(i+1)%pts.length];s+=x*v-u*z})
  const idx=pts.map((_,i)=>i)
  const order=s<0?idx:idx.reverse(),out=[]
  const ends=order.map((k,i)=>{
    const p=pts[k],a=pts[order[(i+order.length-1)%order.length]],b=pts[order[(i+1)%order.length]],R=r(k)
    const u=unit(a,p),v=unit(p,b)
    if(!R)return {in:p,out:p,arc:[]}
    const t=R*Math.tan(Math.abs(Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]))/2)
    const A=[p[0]-u[0]*t,p[1]-u[1]*t],B=[p[0]+v[0]*t,p[1]+v[1]*t],m=[-u[1],u[0]],o=[-v[1],v[0]]
    const c=[A[0]-m[0]*R,A[1]-m[1]*R],a0=Math.atan2(m[1],m[0])
    let d=Math.atan2(o[1],o[0])-a0;d=Math.atan2(sin(d),cos(d))
    const at=i=>{const q=a0+d*i/n;return [[c[0]+cos(q)*R,c[1]+sin(q)*R],[cos(q),sin(q)]]}
    return {in:A,out:B,arc:Array.from({length:n},(_,i)=>seg(at(i)[0],at(i+1)[0],at(i)[1],at(i+1)[1]))}
  })
  ends.forEach((e,i)=>{
    const f=ends[(i+1)%ends.length]
    out.push(...e.arc)
    if(Math.hypot(f.in[0]-e.out[0],f.in[1]-e.out[1])>.01)out.push({...seg(e.out,f.in),corner:order[i]})
  })
  return out
}
const unit=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/l,(b[1]-a[1])/l]}
export function seg(a,b,na,nb){
  const [x,z]=unit(a,b),n=[-z,x]
  return {a,b,na:na??n,nb:nb??n,l:Math.hypot(b[0]-a[0],b[1]-a[1]),curved:!!na}
}
// Open run of walls through points, a on the left seen from outside.
export const run=pts=>pts.slice(1).map((b,i)=>seg(pts[i],b))
const on=(s,t,y,o)=>{const n=[lerp(s.na[0],s.nb[0],t),lerp(s.na[1],s.nb[1],t)];return [lerp(s.a[0],s.b[0],t)+n[0]*o,y,lerp(s.a[1],s.b[1],t)+n[1]*o]}
const dir=(s,t)=>{const x=lerp(s.na[0],s.nb[0],t),z=lerp(s.na[1],s.nb[1],t),l=Math.hypot(x,z);return [x/l,0,z/l]}
export function patch(m,col,s,t0,t1,y0,y1,o=0){
  const q=[on(s,t0,y0,o),on(s,t1,y0,o),on(s,t1,y1,o),on(s,t0,y1,o)]
  if(s.curved){const a=dir(s,t0),b=dir(s,t1);m.face(col,...q,a,b,b,a)}else m.face(col,...q)
}
export const strip=(m,col,segs,y0,y1,o=0)=>segs.forEach(s=>patch(m,col,s,0,1,y0,y1,o))
// Level ledge between two offsets, seen from above or from below.
export const ledge=(m,col,segs,y,o0,o1,up=true)=>segs.forEach(s=>{
  const q=[on(s,0,y,o1),on(s,1,y,o1),on(s,1,y,o0),on(s,0,y,o0)]
  m.face(col,...(up===(o1>o0)?q:q.reverse()))
})
// Glass in single panes, each with its own tone so rooms light one by one.
export function panes(m,segs,y0,y1,o,{w=2.4,glass=0x3b547a,vary=.12,rows=1}={}){
  m.reflect(()=>segs.forEach(s=>{
    const n=Math.max(1,Math.round(s.l/(m.near?w:w*4))),r=m.near?rows:1
    for(let i=0;i<n;i++)for(let j=0;j<r;j++)patch(m,m.shade(glass,vary),s,i/n,(i+1)/n,lerp(y0,y1,j/r),lerp(y0,y1,(j+1)/r),o)
  }))
}
// Upright bars at an even pitch along the walls.
export function bars(m,col,segs,y0,y1,o,pitch,t=.1,ends=false){
  segs.forEach(s=>{
    const n=Math.max(1,Math.round(s.l/pitch)),k=t/2/s.l
    for(let i=ends?0:1;i<n+(ends?1:0);i++)patch(m,col,s,Math.max(0,i/n-k),Math.min(1,i/n+k),y0,y1,o)
  })
}
// Single windows spread evenly over a flat wall.
export function windows(m,s,y0,y1,{pitch=4,w=1.6,o=.03,glass=0x3a4654,frame=0x2d3338,inset=.8,split=1}={}){
  const n=Math.max(1,Math.floor((s.l-inset)/pitch))
  if(!m.near){m.reflect(()=>{for(let i=0;i<n;i+=2){const c=(i+1)/n;patch(m,glass,s,Math.max(.01,c-w/s.l),Math.min(.99,c+w/s.l),y0,y1,o)}});return}
  for(let i=0;i<n;i++){
    const c=(i+.5)/n,h=w/2/s.l
    m.reflect(()=>patch(m,m.shade(glass,.14),s,c-h,c+h,y0,y1,o))
    for(let k=1;k<=split;k++)patch(m,frame,s,c-h+2*h*k/(split+1)-.03/s.l,c-h+2*h*k/(split+1)+.03/s.l,y0,y1,o+.02)
  }
}
// Flat roof with a parapet around it.
export function roof(m,col,pts,y,edge,h=.7,t=.35){
  m.plan(col,pts,y-.05,y)
  const segs=rounded(pts)
  strip(m,edge,segs,y-.1,y+h);ledge(m,edge,segs,y+h,-t,0)
  strip(m,tint(edge,.8),segs.map(s=>({...s,a:s.b,b:s.a,na:s.nb.map(v=>-v),nb:s.na.map(v=>-v)})),y,y+h,t)
}
// Polygon seen from above or from below, at one height or following y(x,z).
export function cap(m,col,pts,y,up=true){
  const p=pts.map(([x,z])=>new Vector2(x,z))
  if(ShapeUtils.isClockWise(p))p.reverse()
  const at=i=>[p[i].x,typeof y==='function'?y(p[i].x,p[i].y):y,p[i].y]
  for(const [a,b,c] of ShapeUtils.triangulateShape(p,[]))up?m.tri(col,at(a),at(c),at(b)):m.tri(col,at(a),at(b),at(c))
}
// Thin slab with a visible underside.
export function slab(m,col,pts,y0,y1,below=tint(col,.75)){
  m.plan(col,pts,y0,y1);cap(m,below,pts,y0,false)
}
// Ventilation units on a flat roof: a few boxes with a dark grille.
export function plant(m,x,y,z,w,d,n=4){
  for(let i=0;i<n;i++){
    const u=x+(m.random()-.5)*w,v=z+(m.random()-.5)*d,a=1.6+m.random()*2.6,b=1.4+m.random()*2,h=1+m.random()*1.3
    m.box(m.shade(0xb4b7b6,.1),u,y+h/2,v,a,h,b,'d')
    if(m.near)m.box(0x5b6064,u,y+h+.12,v,a*.6,.24,b*.6,'d')
  }
}
