import {cos, sin, tint, mix, range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {siteFrame} from './savski-common.mjs'

export const towerAnchor=[572.67,884.19]
export const blockAnchor=[604.4,896.4]
export const garniAnchor=[533.12,890]
export const bankAnchor=[519,914]
export const maikhanaAnchor=[559.1,765.3]
export const steel=0x85949d
export const graphite=0x343d44
export const white=0xf2f3e9
export const faces=[-1,1]

// Run a callback in the local frame of each polygon edge. Use the sampled
// pavement value for steps and ground-floor pilasters on these steep streets.
export function facade(m,anchor,plan){
  const frame=siteFrame(m,anchor,plan)
  return {...frame,all:fn=>plan.forEach((_,i)=>frame.face(i,(w,y)=>fn(w,y,i)))}
}

// Place a sill that follows both ends of a sloping pavement.
export function band(m,c,x,width,z,g,top,bottom=0){
  const a=x-width/2,b=x+width/2
  m.face(c,[a,g(a,z)+bottom,z],[b,g(b,z)+bottom,z],[b,g(b,z)+top,z],[a,g(a,z)+top,z])
}
export function baguette(m,c,a,b,r){
  const [x,y,z]=a,dx=b[0]-x,dy=b[1]-y,dz=b[2]-z
  const n=Math.hypot(dx,dy,dz),p=dy/n*r,q=dx/n*r
  m.face(c,[x+p,y-q,z],[x+p+dx,y-q+dy,z+dz],[x-p+dx,y+q+dy,z+dz],[x-p,y+q,z])
}
export function disc(m,c,x,y,z,r,n=16){
  const p=a=>[x+cos(a)*r,y+sin(a)*r,z]
  for(let i=0;i<n;i++)m.tri(c,[x,y,z],p(i*Math.PI*2/n),p((i+1)*Math.PI*2/n))
}
export function lettering(m,c,title,x,y,z,size,bold=.14,spacing=1.13){
  if(m.near||size>.67)sign(m,c,title,x,y,z,size,bold,0,spacing)
}
export function signBox(m,c,text,col,x,y,z,w,h,size){
  m.box(c,x,y,z,w,h,.18,'b')
  m.lit(()=>lettering(m,col,text,x,y-size/2,z+.117,size,.139,1.02))
  if(m.near)for(const s of faces)m.wall(tint(c,s>0?1.33:.64),x,y+s*(h/2-.033),z+.104,w,.044)
}

// Aluminum framing stays thin at a distance. Small awning windows hinge
// out of the otherwise flat unitized wall in the construction photos.
export function glass(m,x,y,z,w,h,col,open=false){
  if(!open||!m.near){
    m.reflect(()=>m.wall(col,x,y,z,w,h))
    return
  }
  const a=x-w/2,b=x+w/2,bottom=y-h/2,top=y+h/2,d=.22
  m.wall(0x152031,x,y,z,w,h)
  m.reflect(()=>m.face(mix(col,0x96abce,.31),[a,bottom,z+d],[b,bottom,z+d],[b,top,z+.01],[a,top,z+.01]))
  m.face(0x13212b,[a,bottom,z],[b,bottom,z],[b,bottom,z+d],[a,bottom,z+d])
  m.box(0x273542,x,bottom+.026,z+d,w,.058,.06,'tb')
  for(const u of [a,b])m.rod(0x2d3c4b,[u,top,z+.016],[u,bottom,z+d],.026,4)
}

export function mullions(m,width,height,base,paneCount,crossCount,depth,frame=steel,t=.065){
  const top=base+height
  if(!m.near){
    if(width>9)range(Math.ceil(paneCount*.5)+1,-width/2,width/2,x=>m.wall(frame,x,base+height/2,depth+.05,t*1.6,height))
    return
  }
  range(paneCount+1,-width/2,width/2,x=>{
    m.wall(tint(frame,.56),x,base+height/2,depth+.018,t+.03,height)
    m.box(frame,x,base+height/2,depth+.042,t,height,.052,'btd')
  })
  range(crossCount+1,base,top,y=>{
    m.wall(tint(frame,.45),0,y,depth+.023,width,t+.019)
    m.wall(tint(frame,.86),0,y+.016,depth+.032,width,t*.75)
  })
}
export function lintel(m,width,y,z,c=graphite,height=.1,depth=.15){
  m.box(c,0,y,z,width,height,depth,'b')
  if(m.near)m.wall(tint(c,.67),0,y-height*.5-.065,z-.03,width,.12)
}

export function glazing(m,width,base,top,nx,ny,z=.03,light=false){
  const w=width/nx,h=(top-base)/ny
  if(!m.near){
    glass(m,0,(base+top)/2,z,width,top-base,light?0x7796a8:0x34424e)
    return
  }
  range(nx,w*.5-width*.5,width*.5-w*.5,(x,i)=>range(ny,base+h*.5,top-h*.5,(y,j)=>{
    const c=mix(light?0x536a79:0x2d3841,light?0x899cab:0x44505a,j/ny)
    glass(m,x,y,z,w,h,m.shade(c,.073))
    if(!light&&j===0&&m.random()<.27)m.wall(0x8e8271,x,y-.18,z+.008,w*.82,.168)
  }))
  mullions(m,width,top-base,base,nx,ny,z,light?steel:graphite)
}
export function topGear(m,x,y,z,w,h,d){
  m.box(0x777773,x,y+h/2,z,w,h,d,'d')
  m.box(0xb4b4aa,x,y+h,z,w+.18,.13,d+.19,'d')
  if(!m.near)return
  for(const s of faces)range(7,.11,h-.105,p=>m.box(0x475059,x,y+p,z+s*d*.5,w-.25,.087,.069,'td'))
}

