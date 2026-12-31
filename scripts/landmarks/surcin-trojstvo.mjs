// Presveto Trojstvo, the Catholic church on Vojvođanska: ochre walls, salmon
// bands and a sharp brown spire over the street front, which looks along +z.
import {pi} from './kit.mjs'
import {gable,archWindow,clock,cross,quad,level,railing} from './gray-kit.mjs'
export const site=[-13275.8,1673.8]
const OCHRE=0xf2d59d,SALMON=0xe3a27b,BROWN=0x7a6255
export default function trojstvo(m){
  m.at(0,0,0,-.178,()=>{
    const g=level(m,site),W=11.2,D=20.4,E=8.2,n=m.near?16:8
    m.box(OCHRE,0,g+E/2-.3,0,W,E+.6,D,'dt')
    m.box(0xa79a89,0,g+.1,0,W+.16,1.5,D+.16,'d')
    m.lathe(OCHRE,0,g,-D/2,[[3.8,-.6],[3.8,E-1.4]],n,0);m.lathe(SALMON,0,g,-D/2,[[3.85,E-1.9],[4.1,E-1.4],[4.1,E-1.3]],n,0)
    m.finish('tiles',()=>m.lathe(0xb5633f,0,g,-D/2,[[4.15,E-1.35],[0,E+1.6]],n,0,false))
    gable(m,0xb5633f,W,D,g+E,3.9,{over:.4,wall:OCHRE})
    for(const s of [-1,1])m.at(0,0,0,s*pi/2,()=>{
      const z=W/2
      m.box(SALMON,0,g+E-.3,z,D+.1,.5,.24,'b')
      for(const x of [-9.7,-4.9,0,4.9,9.7])m.box(SALMON,x,g+E/2+.2,z,.6,E-1,.2,'b')
      for(const x of [-7.3,-2.45,2.45,7.3]){
        archWindow(m,x,g+2.9,z+.03,1.3,3.4,.65,0xe9e1d2)
        if(m.near)m.arch(SALMON,x,g+5.65,z+.12,.72,.72,.17,.13,12,2.75)
      }
    })
    // A raking cornice on both halves of the front.
    const f=D/2
    for(const s of [-1,1]){
      quad(m,SALMON,[s*2.2,g+E+2.1,f+.22],[s*(W/2+.1),g+E-.35,f+.22],[s*(W/2+.1),g+E+.1,f+.22],[s*2.2,g+E+2.55,f+.22],[0,0,1])
      m.box(SALMON,s*4.6,g+E/2-.2,f+.05,.6,E-.6,.24,'b')
      m.box(SALMON,s*3.9,g+E-.45,f+.1,W/2-2.1,.4,.3,'b')
    }
    m.at(0,0,f-1.3,0,()=>{
      const w=4.4,H=19.6
      m.box(OCHRE,0,g+H/2-.3,0,w,H+.6,w,'dt')
      m.box(0xa79a89,0,g+.1,0,w+.18,1.5,w+.18,'d')
      m.box(SALMON,0,g+10,0,w+.1,1.5,w+.1);m.box(SALMON,0,g+12.3,0,w+.3,.3,w+.3)
      m.box(SALMON,0,g+18.7,0,w+.16,.8,w+.16);m.box(0xe8cfa1,0,g+19.4,0,w+.7,.4,w+.7)
      for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
        const z=w/2
        for(const s of [-1,1])m.box(SALMON,s*(z-.32),g+15.4,z,.55,6,.18,'b')
        // Louvres under a blind arch.
        m.box(0x5b3524,0,g+14.7,z+.02,1.35,2.6,.1,'b')
        if(m.near){for(let k=0;k<9;k++)m.box(0x7a4a33,0,g+13.6+k*.28,z+.08,1.25,.07,.07,'b');m.arch(SALMON,0,g+16.4,z+.1,1.15,1.15,.16,.12,12,2.9)}
        clock(m,0,g+18.6,z+.12,.42)
      })
      m.at(0,0,w/2,0,()=>{
        m.archFill(0x5d3a28,0,g+2.7,.03,.95,.95,12,2.6);m.arch(SALMON,0,g+2.7,.16,1,1,.25,.18,12,2.6)
        if(m.near)m.wall(0x38231a,0,g+1.5,.06,.05,2.7)
        archWindow(m,0,g+5.2,.03,1.1,2.8,.55,0xe9e1d2,0xc9d2cc)
        m.box(0xb9b0a2,0,g+.05,.7,3,.5,1.5,'d')
      })
      // The foot of the spire flares over the cornice.
      const k=m.near?8:4,p=pi/k,o=k===4?1.32:1.12
      m.lathe(BROWN,0,g,0,[[2.65*o,19.5],[1.75*o,20.8],[1.35*o,22],[.12,29.6]],k,p,false)
      if(m.near)for(let i=0;i<8;i++){const a=i*pi/4+p;m.rod(0x695248,[Math.sin(a)*1.35*o,g+22,Math.cos(a)*1.35*o],[Math.sin(a)*.12,g+29.6,Math.cos(a)*.12],.05,3)}
      cross(m,0,g+29.5,0,1.5,0x3d3a38)
    })
  })
  railing(m,site,[[-13285.6,1688.6],[-13277,1690.1],null,[-13273,1690.8],[-13262.6,1692.6]],{wall:0xe6e1d6,pier:0xd88a3c,bar:0x4b3a31,h:1.5})
}
