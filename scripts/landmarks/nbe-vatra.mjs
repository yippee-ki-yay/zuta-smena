// Večna vatra, 2000: a white obelisk with a bronze flame in Park prijateljstva.
// Sources are listed in nbe-landmarks.md.
import {tau,sin,cos} from './kit.mjs'
import {place} from './nbe-kit.mjs'

const X=-1935.1,Z=-1147.5,{level}=place(X,Z)
export default function build(m){
  m.at(0,0,0,.55,()=>{
    const w=0xe9e6dc,n=m.near
    m.finish('slabs',()=>m.box(0xb9b4a7,0,-.4,0,17,1.1,17,'d'))
    m.box(0xd6d2c6,0,.3,0,10.4,.6,10.4,'d');m.box(w,0,1.9,0,7.4,2.9,7.4,'d');m.box(w,0,3.6,0,5.9,.7,5.9,'d')
    // Tapered shaft with a shallow recess on each side.
    const a=2,b=1.12,y0=3.9,y1=26.2
    for(let k=0;k<4;k++)m.at(0,0,0,k*Math.PI/2,()=>{
      const p=(u,t,d=0)=>{const r=a+(b-a)*t;return [u*r,y0+(y1-y0)*t,r+d]}
      m.face(w,p(-1,0),p(1,0),p(1,1),p(-1,1))
      m.face(0xd3cfc3,p(-.36,.02,.02),p(.36,.02,.02),p(.36,.97,.02),p(-.36,.97,.02))
      if(!n)return
      for(let i=1;i<9;i++){const t=i/9;m.face(0xc7c3b7,p(-1,t,.025),p(1,t,.025),p(1,t+.0025,.025),p(-1,t+.0025,.025))}
      m.wall(0xc9c5ba,0,2.1,3.72,3.4,1.5);m.wall(0x8d6d4a,0,2.1,3.73,1.5,.9)
      // Faded paint left on the base.
      for(let i=0;i<4;i++)m.wall(m.shade([0x6e7f96,0x9a8f84,0x7d8f78,0xa88a86][(i+k)%4],.1),-2.9+i*1.9+.5*m.random(),.95+.2*m.random(),3.715,1.1,.32)
    })
    m.box(w,0,26.45,0,2.75,.5,2.75)
    // Bronze flame, about five metres tall: three rings of curling tongues.
    for(const [c,r,h,k] of [[7,.95,2.6,1.25],[6,.7,3.8,.8],[4,.35,5,.35]])for(let i=0;i<c;i++){
      const t=tau*(i+r)/c,s=n?6:4,at=(u,q)=>[sin(t+u*.7)*(r+k*sin(u*2.4)*.55),26.6+h*u*q,cos(t+u*.7)*(r+k*sin(u*2.4)*.55)]
      m.rod(m.shade(0x3d3a33,.12),at(0,1),at(.5,1),.5,s,.42);m.rod(m.shade(0x47433a,.12),at(.5,1),at(1,1),.42,s,.03)
    }
  })
}
