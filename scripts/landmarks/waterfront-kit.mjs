import {pi,cos,sin,tint,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {surface} from './savski-common.mjs'

// Buildings which meet at the mall seam share an absolute roof datum.
// Ground fittings, shop thresholds and the public paving follow local grades.
export const anchors={
  galerija:[-1107,683,75.32],
  galerijasava:[-1170,855,75.32],
  regis:[-1047,506,74],
  bristol:[-598.4,-307.1,78.947],
}
export const sides=[-1,1],chalk=0xe3dfd5,cream=0xd4c9b5,mushroom=0xb5a894
export const black=0x26292d,silver=0xb7bac0,steel=0x5d6066,glass=0x435869,white=0xfffdf4
export const brass=0xae8b54,warm=0xffdc9e,sand=0xb6997a,wood=0x795039,stone=0x8b877e
export function atSite(m,id,fn){
  const [x,z,y]=m.origin=anchors[id]
  m.at(-x,y-surface(x,z),-z,0,fn)
}
export function p(m,x=0,z=0){
  const [a,,b]=m.here([x,0,z])
  return [m.origin[0]+a,m.origin[1]+b]
}
export function ground(m,x=0,z=0){
  const [a,b]=p(m,x,z)
  return surface(a,b)-surface(m.origin[0],m.origin[1])-m.pos[1]+.014
}
export function along(m,[x,z],[X,Z],fn){
  const w=Math.hypot(X-x,Z-z)
  if(w<.01)return
  m.at((x+X)/2,0,(z+Z)/2,Math.atan2(Z-z,X-x),()=>fn(w))
}
export function record(m,x,z,w,d,h,a=0){
  if(m.layout)m.layout.boxes.push([...p(m,x,z),m.yaw+a,w,d,h])
}
export function tree(m,x,z,h,kerb=0){
  if(m.layout)m.layout.trees.push([...p(m,x,z),h,kerb])
}
export function lit(m,col,text,x,y,z,h,weight=.126,pitch=1.115,italic=0){
  m.lit(()=>sign(m,col,text,x,y,z,h,weight,italic,pitch))
}
export function strip(m,c,x,y,z,w,h,d=.21){
  if(m.near)m.box(c,x,y,z-d/2,w,h,d,'b')
  else m.wall(c,x,y,z,w,h)
}
export function frame(m,c,x,y,z,w,h,wid=.113,depth=.174){
  for(const k of sides){
    strip(m,c,x+k*w/2,y,z,wid,h+wid,depth)
    strip(m,c,x,y+k*h/2,z,w-wid,wid,depth)
  }
}
export function glassPane(m,x,b,t,z,w,n=2,mat=glass,trim=black,transom=0){
  const h=t-b,y=(t+b)*.5
  m.reflect(()=>m.wall(mat,x,y,z,w,h))
  if(!m.near)return
  for(let i=1;i<n;i++)strip(m,trim,x+w*(i/n-.5),y,z+.056,.059,h,.085)
  if(transom)strip(m,trim,x,transom,z+.055,w,.079,.084)
}
export function overlay(m,x,b,t,z,w,kind,u=.024,v=.976){
  if(!m.layout||!m.near)return
  const [x1,,z1]=m.here([x-w/2,0,z]),[x2,,z2]=m.here([x+w/2,0,z])
  m.layout.windows.push([x1,z1,x2,z2,b+m.pos[1],t+m.pos[1],kind,u,v])
}
// A seam of joints and faintly varied rectangular limestone slabs.
export function panels(m,x,b,t,z,w,c,rows=6,cols=4){
  if(!m.near){m.wall(c,x,(b+t)/2,z,w,t-b);return}
  m.wall(tint(c,.78),x,(b+t)/2,z,w,t-b)
  const h=(t-b)/rows,d=w/cols
  m.dressed(()=>{
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      m.wall(m.shade(c,.052),x+d*(j-(cols-1)/2),b+h*(i+.5),z+.012,d-.027,h-.026)
    }
  },9)
}
// Terrain-following rectangular paving or metal drainage covers.
export function pave(m,x,z,w,d,c,dy=.024,n=1,v=1){
  if(!m.near)return
  for(let i=0;i<n;i++)for(let j=0;j<v;j++){
    const a=x+w*(i/n-.5),b=a+w/n,q=z+d*(j/v-.5),r=q+d/v
    const pt=(u,s)=>[u,ground(m,u,s)+dy,s]
    m.face(n*v>2?m.shade(c,.054):c,pt(a,r),pt(b,r),pt(b,q),pt(a,q))
  }
}
export function bollard(m,x,z,h=.88,c=black){
  if(!m.near)return
  const y=ground(m,x,z)
  m.drum(c,x,y+h/2,z,.071,h,7)
  m.drum(silver,x,y+h-.063,z,.077,.037,7)
  record(m,x,z,.16,.16,h)
}
export function treeBed(m,x,z,h,w=2.4,d=2.4,grasses=false){
  tree(m,x,z,h)
  if(!m.near)return
  const y=ground(m,x,z)
  pave(m,x,z,w,d,steel,.044)
  pave(m,x,z,w-.19,d-.19,grasses?0x6f6850:0x494745,.067)
  if(!grasses){
    for(let i=0;i<7;i++)pave(m,x+(i-3)*w/9,z,.024,d-.22,0x69635b,.084)
    return
  }
  const n=Math.min(34,Math.ceil(w*d*2.45))
  for(let i=0;i<n;i++){
    const u=x+(m.random()-.5)*(w-.32),v=z+(m.random()-.5)*(d-.29)
    const r=.17+.18*m.random(),L=m.shade(i%3?0x989452:0x687145,.18)
    for(let j=0;j<3;j++){
      const a=j*2.1+i*2.71,dx=r*cos(a),dz=r*sin(a)
      m.tri(L,[u-dz*.46,y,v+dx*.46],[u+dz*.46,y,v-dx*.46],[u+dx,y+r*1.76,v+dz])
    }
  }
}
export function lamp(m,x,z,h=5.5,d=1.13){
  if(!m.near)return
  const y=ground(m,x,z)
  m.box(black,x,y+h*.5,z,.136,h,.143)
  m.box(black,x+d*.5,y+h,z,d+.168,.14,.158)
  m.lit(()=>m.box(warm,x+d*.67,y+h-.078,z,d*.69,.045,.127))
  record(m,x,z,.16,.16,h)
}
export function bench(m,x,z,w=2.27,angle=0){
  if(!m.near)return
  const y=ground(m,x,z)
  m.at(x,y,z,angle,()=>{
    for(const k of sides)m.box(0xb77945,k*(w/2-.075),.206,0,.118,.486,.607)
    for(let i=0;i<5;i++)m.box(m.shade(0xc18b54,.137),0,.45,.118*(i-2),w,.067,.108)
    for(const k of sides)m.box(0x885e3a,k*(w/2-.076),.693,-.24,.083,.426,.11)
    for(let i=0;i<3;i++)m.box(m.shade(0xba7d43,.08),0,.61+.121*i,-.197,w,.105,.081)
    record(m,0,0,w,.58,.9)
  })
}
export function plant(m,x,z,s=1,c=0x4b4942){
  if(!m.near)return
  const y=ground(m,x,z)
  m.drum(c,x,y+s*.526,z,.335*s,1.085*s,10,s*.477)
  m.drum(0x302e25,x,y+s*1.066,z,s*.412,.041,9)
  m.drum(0x725744,x,y+1.26*s,z,.052*s,.49*s,5)
  m.ball(m.shade(0x516526,.087),x,y+1.74*s,z,.487*s,.482*s,.492*s,7,4)
  record(m,x,z,.77*s,.77*s,s*1.24)
}
export function rail(m,x,z,y,w,h=1.1,n=8){
  m.box(black,x,y+h,z,w,.059,.062)
  if(!m.near)return
  m.box(steel,x,y+.11,z,w,.041,.042)
  for(let i=0;i<=n;i++)m.box(steel,x+w*(i/n-.5),y+h/2,z,.045,h,.048)
}

