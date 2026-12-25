// Shared parts for the famous buildings between Ušće and Staro sajmište.
import {tint,lerp} from './kit.mjs'
import {edge} from './novi-kit.mjs'
import {place} from './monument-kit.mjs'
export {edge,place}

// Walk a plan so that local +z of every side is the outside.
export function around(m,pts,fn){
  let s=0
  pts.forEach(([x,z],i)=>{const [u,v]=pts[(i+1)%pts.length];s+=x*v-u*z})
  const p=s<0?pts:[...pts].reverse()
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];edge(m,a,b,w=>fn(w,a,b,i))})
}
// Gridded glass between y0 and y1. Every pane keeps its own tone, so that
// rooms light up one by one at night.
export function glazing(m,w,y0,y1,cols,rows,{glass=0x4b6470,frame=0x2b2a28,bar=.09,vary=.09,z=.02,sill=true}={}){
  const near=m.near,c=near?cols:Math.max(1,Math.round(cols/3)),r=near?rows:Math.max(1,Math.round(rows/3))
  const dw=w/c,dh=(y1-y0)/r
  m.reflect(()=>{for(let i=0;i<c;i++)for(let j=0;j<r;j++)
    m.wall(m.shade(glass,vary),-w/2+(i+.5)*dw,y0+(j+.5)*dh,z,dw,dh)})
  if(!near){if(bar>.05){for(let i=0;i<=c;i++)m.wall(frame,-w/2+i*dw,(y0+y1)/2,z+.03,bar*1.6,y1-y0)
    for(let j=0;j<=r;j++)m.wall(frame,0,y0+j*dh,z+.03,w,bar*1.6)};return}
  for(let i=0;i<=c;i++)m.wall(frame,-w/2+i*dw,(y0+y1)/2,z+.035,i%c?bar:bar*1.5,y1-y0)
  for(let j=sill?0:1;j<=r;j++)m.wall(frame,0,y0+j*dh,z+.045,w,bar)
}
// Tubular handrail along a sloping line.
export function rail(m,col,a,b,h=1,posts=4,r=.035){
  if(!m.near)return
  const p=(t,y)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+y,lerp(a[2],b[2],t)]
  for(const y of [h,h*.55])m.rod(col,p(0,y),p(1,y),r,4)
  for(let i=0;i<=posts;i++)m.rod(col,p(i/posts,0),p(i/posts,h),r,4)
}
// Level apron that follows the mapped ground. f gives the terrain height.
export function apron(m,name,col,pts,f,nx=8,nz=6,lift=-.06){
  const [a,b,c,d]=pts,q=(u,v)=>{
    const x=lerp(lerp(a[0],b[0],u),lerp(d[0],c[0],u),v),z=lerp(lerp(a[1],b[1],u),lerp(d[1],c[1],u),v)
    return [x,f(x,z)+lift,z]}
  if(!m.near){nx=Math.ceil(nx/4);nz=Math.ceil(nz/4)}
  m.finish(name,()=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const A=q(i/nx,j/nz),B=q((i+1)/nx,j/nz),C=q((i+1)/nx,(j+1)/nz),D=q(i/nx,(j+1)/nz)
    const up=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2])>0
    up?m.face(col,A,B,C,D):m.face(col,D,C,B,A)}})
}
// Clump of dry ornamental grass, a fan of tapering blades.
export function reeds(m,x,y,z,s=1){
  const n=m.near?16:5
  for(let i=0;i<n;i++){
    const a=i*2.4,r=.25+.5*m.random(),h=s*(.9+.6*m.random()),c=m.shade([0xb29866,0x9c8250,0xc2ab7b][i%3],.1)
    const X=x+Math.sin(a)*r*s,Z=z+Math.cos(a)*r*s,w=m.near?.16:.4
    const t=[X+Math.sin(a)*h*.45,y+h,Z+Math.cos(a)*h*.45],l=[X-w*Math.cos(a),y,Z+w*Math.sin(a)],e=[X+w*Math.cos(a),y,Z-w*Math.sin(a)]
    m.tri(c,l,e,t);m.tri(tint(c,.85),e,l,t)
  }
}
export function lamp(m,x,y,z,h=4.2,balls=1,col=0x6d7271){
  m.rod(col,[x,y-.3,z],[x,y+h,z],.07,m.near?6:4)
  const o=balls>1?[-.38,.38]:[0]
  if(balls>1&&m.near)m.rod(col,[x-.38,y+h,z],[x+.38,y+h,z],.04,4)
  m.lit(()=>{for(const d of o)m.ball(0xf2ead2,x+d,y+h+.22,z,.24,.24,.24,m.near?8:5,m.near?6:4)})
}
