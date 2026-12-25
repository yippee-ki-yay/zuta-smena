// Hala sportova Ranko Žeravica, Pariske komune 20: a drum behind concrete ribs.
import {pane,glow,text,tint,pi,cos,sin} from './nbw-kit.mjs'

// Circle 204171742, centre -4243.5, -1962.5.
const R=31.1,N=24
const concrete=0xcfcabd,shade=0x9e998d
export default m=>{
  const glass=R-1.5,top=12.6
  m.lathe(0x3b3f40,0,0,0,[[glass,-1],[glass,top+.6]],m.near?48:24)
  // Shallow roof with a pale worn rim.
  m.lathe(0x9fa19c,0,0,0,[[R+1.5,top+1.25],[R-3,top+1.7],[R*.5,top+3],[0,top+3.4]],m.near?48:24)
  m.lathe(concrete,0,0,0,[[R+1.62,top+.55],[R+1.62,top+1.3]],m.near?48:24)
  const at=(i,r,y=0)=>{const a=2*pi*i/N;return [sin(a)*r,y,cos(a)*r]}
  const seg=2*(R+.1)*sin(pi/N)
  for(let i=0;i<N;i++){
    // The rim soffit folds down to every rib and up between them.
    const a=at(i,R+1.6,top+.55),b=at(i+.5,R+1.6,top+.55),c=at(i+1,R+1.6,top+.55)
    const u=at(i,glass,top-.55),v=at(i+.5,glass,top+.3),w=at(i+1,glass,top-.55)
    m.face(0xb9b3a5,a,u,v,b);m.face(0xb9b3a5,b,v,w,c)
    const mid=2*pi*(i+.5)/N,rr=(R+.1)*cos(pi/N)
    m.at(sin(mid)*rr,0,cos(mid)*rr,-mid,()=>bay(m,seg,i))
    const g=2*pi*i/N
    m.at(sin(g)*R,0,cos(g)*R,-g,()=>{
      m.box(concrete,0,top/2+.1,-.35,.5,top+.4,.95,'bd')
      if(m.near)m.face(concrete,[-.25,8.4,.13],[.25,8.4,.13],[.25,top+.5,1.5],[-.25,top+.5,1.5])
      if(m.near)for(const e of [-1,1]){
        const t=[[e*.25,8.4,.13],[e*.25,top-.4,.13],[e*.25,top+.5,1.5]]
        m.tri(shade,...(e>0?[t[0],t[1],t[2]]:[t[0],t[2],t[1]]));
        m.tri(shade,...(e>0?[t[0],t[2],t[1]]:[t[0],t[1],t[2]]))
      }
    })
  }
  entrance(m)
  masts(m,top)
}
function bay(m,w,i){
  // Dark band of glass above, slats below, and a set-back ground floor.
  pane(m,0x27323a,0,10.35,-1.1,w-.4,3.3)
  if(m.near){
    for(const y of [9.55,10.4,11.2])m.wall(0x8b979d,0,y,-1.06,w-.4,.06)
    for(const x of [-1.4,1.4])m.wall(0x6d787e,x,10.35,-1.07,.06,3.3)
  }
  m.box(0xdcded9,0,8.62,.02,w,.2,.22,'')
  m.wall(0x34373a,0,5.85,-.32,w,5.3)
  if(m.near){
    for(let j=0;j<17;j++)m.box(tint(0xb8b7b0,.92+.12*m.random()),0,3.3+j*.315,.04,w,.1,.12,'b')
    for(const x of [-w*.25,0,w*.25])m.box(0x8b8d8a,x,5.9,-.06,.06,5.4,.08,'b')
  }else for(let j=0;j<4;j++)m.wall(0x85857f,0,3.8+j*1.3,.02,w,.62)
  const front=i<=4||i>=21
  pane(m,front?0x47565b:0x4c5254,0,1.55,-1.2,w-.4,2.8)
  if(!m.near)return
  for(let k=0;k<4;k++)m.wall(0xb4b2a8,w*(k/4-.38),1.55,-1.17,.08,2.8)
  glow(m,0xf0d9a6,0,2.75,-1.16,w-1.2,front?.12:.06)
  if(i===1||i===2||i===3||i===22){
    // Café awnings on the side towards the street.
    m.finish('canvas',()=>m.face(0xf6ecd2,[-w/2+.2,2.45,2.9],[w/2-.2,2.45,2.9],[w/2-.2,3.35,.12],[-w/2+.2,3.35,.12]))
    m.wall(0xf0e4c6,0,2.33,2.9,w-.4,.26)
    m.face(0xb5ab95,[-w/2+.2,3.32,.12],[w/2-.2,3.32,.12],[w/2-.2,2.42,2.88],[-w/2+.2,2.42,2.88])
  }
}
function entrance(m){
  // Flat concrete roof on slim posts over the steps, east side.
  const a=2.02,r=R+4.4
  m.at(sin(a)*r,0,cos(a)*r,-a,()=>{
    m.box(concrete,0,6.1,.6,15,.62,10.4,'')
    m.box(0x7d7f7c,0,6.45,.6,14.4,.1,9.8,'d')
    for(const x of [-6,0,6])m.rod(0xb6b2a6,[x,-.3,4.6],[x,5.8,4.6],.24,m.near?8:4)
    for(let i=0;i<5;i++)m.box(tint(0xb9b4a6,1-.03*i),0,.12+i*.24,2.6-i*.8,13,.24,1.2,'bd')
    m.box(0xb9b4a6,0,.6,-3,13,1.2,5.6,'bd')
    pane(m,0x3d4d53,0,3.4,-3.6,12,4.3)
    if(m.near)for(let i=0;i<=8;i++)m.wall(0xc4c6c1,12*(i/8-.5),3.4,-3.56,.1,4.3)
    text(m,0xf4ead0,'HALA SPORTOVA',0,6.1,5.84,8.6,.46,true)
    glow(m,0xf5dfae,0,5.72,3,11,.08)
  })
}
function masts(m,top){
  for(const [a,h] of [[.45,4.4],[.95,3.6],[1.25,3.8],[3.6,4.2]]){
    const x=sin(a)*(R-.6),z=cos(a)*(R-.6)
    m.rod(0xc6cacb,[x,top,z],[x,top+h+1.2,z],.09,m.near?6:3)
    if(m.near)for(let k=0;k<3;k++)m.at(x,top+h,z,k*2.1+a,()=>m.box(0xdfe2e2,0,0,.34,.28,1.5,.14,''))
  }
}
