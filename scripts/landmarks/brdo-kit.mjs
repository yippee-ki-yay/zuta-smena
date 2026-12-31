// Shared parts for the destinations on Banovo brdo beyond Požeška.
import {atan2,range,lerp} from './kit.mjs'
import {level} from './istok-kit.mjs'
import {ribbon} from './banovo-kit.mjs'
export {level,ribbon}

const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
/** A quad that shows its face towards `out`. */
export function quad(m,col,a,b,c,d,out){
  const p=minus(c,a),q=minus(d,b)
  const s=(p[1]*q[2]-p[2]*q[1])*out[0]+(p[2]*q[0]-p[0]*q[2])*out[1]+(p[0]*q[1]-p[1]*q[0])*out[2]
  if(s>=0)m.face(col,a,b,c,d);else m.face(col,d,c,b,a)
}
/** Draw at a place on the map. Local +z is the front, yaw turns +x towards +z. */
export const pose=(m,[cx,cz],x,z,yaw,fn)=>m.at(x-cx,0,z-cz,yaw,()=>fn(level(m,[cx,cz])))
/** The yaw that turns the front, +z, towards a direction on the map. */
export const facing=(dx,dz)=>atan2(-dx,dz)
/** Each wall of an outline from tilePlots, seen from outside: width, index and the way it faces. */
export function walls(m,plan,draw){
  plan.forEach((a,i)=>{
    const b=plan[(i+1)%plan.length],w=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(w>.3)m.at((a[0]+b[0])/2,0,(a[1]+b[1])/2,atan2(a[1]-b[1],a[0]-b[0]),()=>{const [x,,z]=m.direct([0,0,1]);draw(w,i,x,z)})
  })
}
/** An outline pushed in by d metres, corner by corner. */
export function inset(plan,d){
  const n=plan.length,area=plan.reduce((s,[x,z],i)=>{const [u,v]=plan[(i+1)%n];return s+x*v-u*z},0),k=Math.sign(area)*d
  const line=i=>{const a=plan[i],b=plan[(i+1)%n],w=Math.hypot(b[0]-a[0],b[1]-a[1]),t=[(b[0]-a[0])/w,(b[1]-a[1])/w];return {p:[a[0]-t[1]*k,a[1]+t[0]*k],t}}
  return plan.map((a,i)=>{
    const {p,t}=line((i+n-1)%n),{p:q,t:u}=line(i),c=t[0]*u[1]-t[1]*u[0]
    if(Math.abs(c)<.03)return q
    const s=((q[0]-p[0])*u[1]-(q[1]-p[1])*u[0])/c
    return [p[0]+t[0]*s,p[1]+t[1]*s]
  })
}
/** A slope all round an outline, flat on top. */
export function mansard(m,col,plan,y,rise,depth,over=.4,flat=0x77736d){
  const o=inset(plan,-over),t=inset(plan,depth),s=Math.sign(plan.reduce((v,[x,z],k)=>{const [a,b]=plan[(k+1)%plan.length];return v+x*b-a*z},0))
  plan.forEach((_,i)=>{
    const j=(i+1)%plan.length,dx=o[j][0]-o[i][0],dz=o[j][1]-o[i][1],w=Math.hypot(dx,dz)
    if(w>.3)quad(m,col,[o[i][0],y,o[i][1]],[o[j][0],y,o[j][1]],[t[j][0],y+rise,t[j][1]],[t[i][0],y+rise,t[i][1]],[s*dz/w,1,-s*dx/w])
  })
  m.plan(0xd9d3c8,o,y-.2,y+.02,flat);m.plan(flat,t,y,y+rise,flat)
}
/** A hipped roof over a box, ridge along the longer side. */
export function hip(m,col,w,d,y,rise,over=.8,soffit=0x5b3a28){
  const a=w/2+over,b=d/2+over,rx=Math.max(0,a-b),rz=Math.max(0,b-a),t=y+rise
  m.finish('tiles',()=>{for(const s of [-1,1]){
    quad(m,col,[-a,y,s*b],[a,y,s*b],[rx,t,s*rz],[-rx,t,s*rz],[0,1,s])
    quad(m,col,[s*a,y,-b],[s*a,y,b],[s*rx,t,rz],[s*rx,t,-rz],[s,1,0])
  }})
  m.box(soffit,0,y-.13,0,2*a,.26,2*b,'t')
}
/** Shop windows between dark posts, with the ceiling lights of the room behind. */
export function shop(m,x,y,z,w,h,frame=0x3b3e40){
  m.reflect(()=>m.wall(0x46525a,x,y+h/2,z,w,h))
  m.lit(()=>m.wall(0xf0dcae,x,y+h*.84,z+.02,w*.94,h*.1))
  const n=Math.max(1,Math.round(w/1.5))
  if(m.near)for(let i=0;i<=n;i++)m.box(frame,x-w/2+i*w/n,y+h/2,z+.04,.08,h,.09,'bt')
  m.box(frame,x,y+h,z+.05,w+.1,.12,.12,'b')
}
/** Upright ribs over cladding. */
export function ribs(m,col,w,y,h,z=0,step=1.1){
  if(m.near)for(let x=-w/2+step/2;x<w/2;x+=step)m.box(col,x,y+h/2,z,.09,h,.05,'btd')
}
/** A guard rail between two points at their own heights. */
export function guard(m,col,a,b,h=1.05,step=.32){
  const w=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(w/2.2)),k=Math.max(1,Math.round(w/step))
  const p=(t,y)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+y,lerp(a[2],b[2],t)]
  m.rod(col,p(0,h),p(1,h),.045,4);if(!m.near)return
  m.rod(col,p(0,.14),p(1,.14),.025,3)
  for(let i=0;i<=n;i++)m.rod(col,p(i/n,0),p(i/n,h),.035,4)
  for(let i=0;i<k;i++)m.rod(col,p((i+.5)/k,.14),p((i+.5)/k,h),.014,3)
}
/** A strip that lies on the ground: fn(u,v) gives a local point for u, v from 0 to 1. */
export function drape(m,site,col,nu,nv,fn,lift=0){
  const at=(i,j)=>{const [x,z]=fn(i/nu,j/nv);return [x,level(m,site,x,z)+lift,z]}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)quad(m,typeof col==='function'?col(i,j):col,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),[0,1,0])
}
/** A football pitch in local axes, goals at ±z, laid over the ground. */
export function pitch(m,site,w,l,{turf=[0x3f7a3a,0x478542],side=[w+6,l+6],full=true}={}){
  const [W,L]=side,nu=m.near?Math.round(W/6):4,nv=m.near?Math.round(L/6):6
  drape(m,site,(i,j)=>turf[j%2],nu,nv,(u,v)=>[W*(u-.5),L*(v-.5)],.07)
  if(!m.near)return
  const white=0xf0f3ee,line=(x0,z0,x1,z1,t=.12)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(d/4)),a=(z0-z1)/d*t/2,b=(x1-x0)/d*t/2;drape(m,site,white,n,1,(u,v)=>[lerp(x0,x1,u)+a*(2*v-1),lerp(z0,z1,u)+b*(2*v-1)],.1)}
  const x=w/2,z=l/2,arc=(cz,r,a0,a1)=>{const n=20;for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n);line(Math.sin(a)*r,cz+Math.cos(a)*r,Math.sin(b)*r,cz+Math.cos(b)*r)}}
  for(const s of [-1,1]){
    line(-x,s*z,x,s*z);line(s*x,-z,s*x,z)
    const big=Math.min(20.15,w*.3),bd=full?16.5:9
    line(-big,s*(z-bd),big,s*(z-bd));for(const k of [-1,1])line(k*big,s*z,k*big,s*(z-bd))
    if(full){line(-9.16,s*(z-5.5),9.16,s*(z-5.5));for(const k of [-1,1])line(k*9.16,s*z,k*9.16,s*(z-5.5))}
    const g=full?3.66:2.5,h=full?2.44:2,y=k=>level(m,site,k*g,s*z)
    for(const k of [-1,1]){m.rod(white,[k*g,y(k),s*z],[k*g,y(k)+h,s*z],.06,6);m.rod(white,[k*g,y(k)+h,s*z],[k*g,y(k),s*(z+1.9)],.035,4)}
    m.rod(white,[-g,y(-1)+h,s*z],[g,y(1)+h,s*z],.06,6)
  }
  line(-x,0,x,0);arc(0,full?9.15:5,0,2*Math.PI)
}
/** A cross with a ball under it. */
export function cross(m,x,y,z,h,col=0xd9ab4b,turn=0){
  m.at(x,y,z,turn,()=>{m.ball(col,0,.05,0,h*.12,h*.12,h*.12,m.near?8:5,4);m.box(col,0,h/2,0,h*.08,h,h*.08);m.box(col,0,h*.66,0,h*.5,h*.08,h*.08)})
}
/** A floodlight mast with a rack of lamps. +z is the way it shines. */
export function floodlight(m,y,h=27){
  m.rod(0x8f969a,[0,y,0],[0,y+h,0],.42,m.near?10:5,.2)
  m.at(0,y+h,.35,0,()=>{
    for(const u of [-1,1])m.box(0x8f969a,u*1.7,1.5,0,.1,4,.1)
    for(let j=0;j<4;j++){m.box(0x8f969a,0,.1+j*.95,0,3.9,.09,.09);if(m.near)for(let i=0;i<5;i++){m.box(0x5d6468,-1.6+i*.8,.42+j*.95,.18,.6,.56,.26);m.lit(()=>m.wall(0xfaf6e8,-1.6+i*.8,.42+j*.95,.32,.48,.44))}else m.wall(0xe8e8e0,0,.45+j*.95,.1,3.6,.5)}
    m.box(0x777e82,0,-.5,-.1,3.4,.1,1.3)
  })
}
/** A tall flag beside a showroom. */
export function banner(m,y,h,col,word,draw,w=1.35){
  m.rod(0xdfe2e3,[0,y,0],[0,y+h,0],.07,6,.05)
  m.box(col,w/2+.1,y+h-2.1,0,w,3.9,.05);if(m.near&&draw)for(const r of [0,Math.PI])m.at(w/2+.1,y+h-2.1,0,r,()=>draw())
}
export {range}
