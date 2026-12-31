// Shared parts for the villages and shops beyond the taxi zone.
import {atan2,range,lerp,pi} from './kit.mjs'
import {quad,level,edge,ribbon} from './airport-kit.mjs'
import {archWindow} from './zemun-kit.mjs'
export {quad,level,edge,ribbon,archWindow}
export const CLAY=0xb4613d,GOLD=0xd9ab4b,STONE=0xb9b0a2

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
/** A gable roof with its ridge along z, from the walls at height y. */
export function gable(m,col,w,d,y,rise,{over=.45,wall,z=0,hip=0}={}){
  const h=w/2+over,l=d/2+over,drop=rise*over/(w/2),e=y-drop,r=y+rise,t=.16
  for(const s of [-1,1]){
    m.finish('tiles',()=>quad(m,col,[s*h,e+t,z-l],[s*h,e+t,z+l],[0,r+t,z+l-hip],[0,r+t,z-l+hip],[s,1,0]))
    quad(m,0x6f5341,[s*h,e,z-l],[s*h,e,z+l],[0,r,z+l-hip],[0,r,z-l+hip],[-s,-1,0])
    quad(m,0xe3dccf,[s*h,e-.08,z-l],[s*h,e-.08,z+l],[s*h,e+t,z+l],[s*h,e+t,z-l],[s,0,0])
    if(hip)m.finish('tiles',()=>{const q=[[-h,e+t,z+s*l],[h,e+t,z+s*l],[0,r+t,z+s*(l-hip)]];m.tri(col,...(s>0?q:[q[1],q[0],q[2]]))})
    else{
      const f=z+s*d/2
      if(wall!==undefined){const q=[[-w/2,y,f],[w/2,y,f],[0,r,f]];m.tri(wall,...(s>0?q:[q[1],q[0],q[2]]))}
      for(const k of [-1,1])quad(m,0xe3dccf,[k*h,e-.1,z+s*l],[0,r-.1,z+s*l],[0,r+t,z+s*l],[k*h,e+t,z+s*l],[0,0,s])
    }
  }
}
export function cross(m,x,y,z,h,col=GOLD,turn=0){
  m.at(x,y,z,turn,()=>{
    m.ball(col,0,.05,0,h*.13,h*.13,h*.13,m.near?8:5,4)
    m.box(col,0,h/2,0,h*.09,h,h*.09)
    m.box(col,0,h*.64,0,h*.56,h*.085,h*.085)
  })
}
/** A clock face on a wall. */
export function clock(m,x,y,z,r){
  m.rod(0xf2eee2,[x,y,z],[x,y,z+.09],r,m.near?20:8,r,true)
  if(!m.near)return
  for(let i=0;i<12;i++)m.at(x,y,z+.1,0,()=>{const a=i*pi/6;m.rod(0x2d2a28,[Math.sin(a)*r*.72,Math.cos(a)*r*.72,0],[Math.sin(a)*r*.9,Math.cos(a)*r*.9,0],r*.045,3)})
  m.rod(0x24211f,[x,y,z+.12],[x+r*.38,y+r*.28,z+.12],r*.06,3);m.rod(0x24211f,[x,y,z+.12],[x-r*.12,y+r*.74,z+.12],r*.045,3)
}
/** Low wall with stone piers and iron bars, between points on the map. Gaps are gates. */
export function railing(m,at,points,{wall=0xcbb79a,pier=0xc49a7c,bar=0x2e2f31,h=1.75,solid=.55,step=3.2}={}){
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    if(!a||!b)continue
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(w/step)),k=w/n
    for(let j=0;j<=n;j++){
      const x=lerp(a[0],b[0],j/n),z=lerp(a[1],b[1],j/n)
      pose(m,at,x,z,atan2(b[1]-a[1],b[0]-a[0]),g=>{
        m.box(pier,0,g+h/2-.1,0,.42,h+.4,.42,'d');m.box(0xe6dfd0,0,g+h+.16,0,.56,.12,.56)
        if(j===n)return
        const u=level(m,at,k/2)
        m.box(wall,k/2,u+solid/2-.25,0,k-.4,solid+.5,.26,'d')
        for(const y of [solid+.12,h-.12])m.box(bar,k/2,u+y,0,k-.4,.05,.05)
        if(m.near)for(let t=.45;t<k-.3;t+=.24)m.box(bar,t,u+(solid+h)/2,0,.025,h-solid,.025,'td')
      })
    }
  }
}
/** A clipped evergreen, narrow like the thujas by a church door. */
export const thuja=(m,x,y,z,h=2.6,r=.55)=>m.finish('foliage',()=>m.lathe(0x4a6b3c,x,y,z,[[r*.7,0],[r,h*.25],[r*.8,h*.6],[r*.35,h*.88],[0,h]],m.near?9:5,x*3))
/** Shop windows between dark posts, with the ceiling lights of the room behind. */
export function shop(m,x,y,z,w,h,frame=0x3b3e40){
  m.reflect(()=>m.wall(0x46525a,x,y+h/2,z,w,h))
  m.lit(()=>m.wall(0xf0dcae,x,y+h*.8,z+.02,w*.96,h*.17))
  const n=Math.max(1,Math.round(w/1.5))
  if(m.near)for(let i=0;i<=n;i++)m.box(frame,x-w/2+i*w/n,y+h/2,z+.04,.09,h,.09,'bt')
  m.box(frame,x,y+h,z+.05,w+.1,.14,.12,'b');m.box(frame,x,y+.12,z+.05,w+.1,.24,.12,'bd')
}
export const each=(n,a,b,fn)=>range(n,a,b,fn)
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
/** A tiled slope all round an outline, flat on top. */
export function mansard(m,col,plan,y,rise,depth,over=.5,flat=0x77736d){
  const o=inset(plan,-over),t=inset(plan,depth)
  m.finish('tiles',()=>plan.forEach((_,i)=>{
    const j=(i+1)%plan.length,dx=o[j][0]-o[i][0],dz=o[j][1]-o[i][1],w=Math.hypot(dx,dz)
    if(w<.3)return
    const s=Math.sign(plan.reduce((v,[x,z],k)=>{const [a,b]=plan[(k+1)%plan.length];return v+x*b-a*z},0))
    quad(m,col,[o[i][0],y,o[i][1]],[o[j][0],y,o[j][1]],[t[j][0],y+rise,t[j][1]],[t[i][0],y+rise,t[i][1]],[s*dz/w,1,-s*dx/w])
  }))
  m.plan(0xd9d3c8,o,y-.22,y+.02,flat)
  m.plan(flat,t,y,y+rise,flat)
}
/** A hipped roof over a box, ridge along the longer side. */
export function hip(m,col,w,d,y,rise,over=.8,soffit=0x5b3a28){
  const a=w/2+over,b=d/2+over,rx=Math.max(0,a-b),rz=Math.max(0,b-a),t=y+rise
  m.finish('tiles',()=>{
    for(const s of [-1,1]){
      quad(m,col,[-a,y,s*b],[a,y,s*b],[rx,t,s*rz],[-rx,t,s*rz],[0,1,s])
      quad(m,col,[s*a,y,-b],[s*a,y,b],[s*rx,t,rz],[s*rx,t,-rz],[s,1,0])
    }
  })
  m.box(soffit,0,y-.13,0,2*a,.26,2*b,'t')
}
/** Corrugated cladding: thin upright ribs over a plain wall. */
export function ribs(m,col,w,y,h,z=0,step=1.1){
  if(m.near)for(let x=-w/2+step/2;x<w/2;x+=step)m.box(col,x,y+h/2,z,.09,h,.05,'btd')
}
/** An open steel stair along a wall, down from a landing at height y. */
export function stair(m,x,y,z,run,foot=0,dir=1,col=0x9ea3a6){
  const n=m.near?Math.round((y-foot)/.36):1
  m.box(col,x-dir*1.1,y,z,2.4,.14,1.5)
  for(const s of [-1,1]){
    m.rod(col,[x,y-.05,z+s*.72],[x+dir*run,foot,z+s*.72],.12,4)
    m.rod(col,[x,y+1,z+s*.72],[x+dir*run,foot+1,z+s*.72],.05,4)
    m.box(col,x-dir*1.1,y+1,z+s*.72,2.4,.07,.07);m.rod(col,[x-dir*2.1,foot,z+s*.72],[x-dir*2.1,y+1,z+s*.72],.08,4)
  }
  if(m.near)for(let i=0;i<n;i++)m.box(col,x+dir*run*(i+.5)/n,y-(y-foot)*(i+.5)/n,z,.32,.06,1.4)
}
