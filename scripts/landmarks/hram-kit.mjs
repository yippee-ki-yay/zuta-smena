// World coordinates in metres, with the same unmodified OSM terrain sample
// used by the wheels. The base pose of each landmark includes a .115 m lift.
import {surface} from './savski-common.mjs'
import {cos,sin,range,tint} from './kit.mjs'
import {disc,baguette} from './slavija-east-kit.mjs'
export {disc,baguette}
export const chapel=[654.05,1253.11],parish=[605.4,1252.27],library=[588.51,1395.73]
export const monuments=[610.4,1319.8],terraces=[643.4,1340.5],garage=[621.8,1440.5]
export const north=[578.63,1212.22],corner=[678.52,1200.41]
export const sides=[-1,1],ash=0x807e76,brass=0xb89960,ivory=0xe8e3d6,white=0xf4f3eb,black=0x252c31,copper=0x79a598,slate=0x515657
export const level=([x,z],u,v)=>surface(u,v)-surface(x,z)+.02
export function site(m,anchor){
  const y=surface(...anchor)
  const height=(x,z)=>surface(x,z)-y+.02
  const vertex=(x,z,h=0)=>[x-anchor[0],height(x,z)+h,z-anchor[1]]
  const pose=(x,z,a,fn)=>m.at(x-anchor[0],height(x,z),z-anchor[1],a,fn)
  const local=(x,z,a,fn)=>{
    const c=cos(a),s=sin(a)
    const g=(u,v=0)=>height(x+u*c-v*s,z+u*s+v*c)
    m.at(x-anchor[0],0,z-anchor[1],a,()=>fn(g))
  }
  return {height,vertex,pose,local}
}

// Ground point in the same 2d frame as a mesh block.
export function basis(x,z,a){
  return (u,v)=>[x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v]
}
export function rail(m,x,y,z,w,h=.89,c=0x636361,n=0){
  m.box(c,x,y+h,z,w,.041,.056,'bd')
  if(!m.near)return
  range(n||Math.ceil(w/1.29)+1,x-w/2,x+w/2,u=>m.box(c,u,y+h*.5,z,.048,h,.056,'td'))
  m.box(c,x,y+h*.26,z,w,.047,.038,'bd')
  if(!n)range(Math.ceil(w/.218),x-w/2+.113,x+w/2-.113,u=>m.wall(c,u,y+h*.609,z+.008,.033,h*.709))
}

// Patinated standing seams and a crisp folded eave on each side of a roof.
export function roofSheet(m,width,depth,topWidth,height,c=copper,count=18){
  const p=(u,t)=>[u*((1-t)*width+t*topWidth),t*height,depth*(1-t)]
  m.face(c,p(-.5,0),p(.5,0),p(.5,1),p(-.5,1))
  if(!m.near)return
  for(let i=0;i<count;i++){
    const r=(i+.403)/count-.5,d=.031/width
    const pt=(u,t)=>p(u,t).map((v,j)=>v+(j===1?.027:j===2?.017:0))
    m.face(tint(c,.72),pt(r-d,0),pt(r+d,0),pt(r+d,1),pt(r-d,1))
  }
}
export function drain(m,x,l,t,d,r=.074,c=ash){
  m.rod(c,[x,l,d],[x,t,d],r,m.near?7:4)
  if(m.near)for(let v=l+.835;v<t;v+=2.823)m.rod(tint(c,.715),[x,v,d],[x,v+.092,d],r*1.137,6)
}
export function warningLight(m,x,y,z,s=.115){
  m.box(black,x,y,z,s*1.323,s*.45,s,'b')
  m.lit(()=>m.wall(0xffdcac,x,y,z+s*.527,s,s*.268))
}

