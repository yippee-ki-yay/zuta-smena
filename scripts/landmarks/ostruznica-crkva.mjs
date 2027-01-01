// Sveti Nikola in Ostružnica. Yellow walls with courses of red, a tall arch of
// glass over the door. The front looks along +z, to the west.
import {pi} from './kit.mjs'
import {gable,archWindow,cross,facing,quad,level,pose,railing} from './gray-kit.mjs'
export const site=[-11056.9,9013.5]
const YELLOW=0xe9b04a,PALE=0xf0cf83,RED=0xb8452c,WHITE=0xf1ece0
export default function nikola(m){
  m.at(0,0,0,facing(-.888,-.459),()=>{
    const g=level(m,site),W=10.3,D=17,E=7.6,R=3.7
    m.box(YELLOW,0,g+E/2-.4,0,W,E+.8,D,'dt')
    m.box(0xa99f90,0,g-.05,0,W+.2,1.1,D+.2,'d')
    gable(m,0xc0603a,W,D,g+E,R,{over:.45,wall:YELLOW})
    // An apse behind the altar.
    const n=m.near?14:8
    m.lathe(YELLOW,0,g,-D/2,[[3,-.6],[3,5.4]],n,0);m.lathe(RED,0,g,-D/2,[[3.05,5.1],[3.25,5.4]],n,0)
    m.finish('tiles',()=>m.lathe(0xc0603a,0,g,-D/2,[[3.35,5.4],[0,7.6]],n,0,false))
    const courses=(w,z,top)=>{for(let y=1.1;y<top;y+=.62)m.box(RED,0,g+y,z,w,.13,.05,'blr')}
    for(const s of [-1,1])m.at(0,0,0,s*pi/2,()=>{
      const z=W/2
      courses(D-.1,z+.02,E-.3)
      for(const x of [-8.1,-2.85,2.85,8.1]){m.box(PALE,x,g+E/2,z+.08,.95,E-.2,.3,'b');for(const k of [-1,1])m.box(RED,x+k*.56,g+E/2,z+.05,.17,E-.2,.2,'b')}
      m.box(RED,0,g+E-.25,z+.12,D+.1,.34,.4,'b')
      for(const x of [-6.4,-4.6,-.9,.9,4.6,6.4]){
        m.box(YELLOW,x,g+3.6,z+.06,1.4,3.4,.08,'b')
        archWindow(m,x,g+2.3,z+.11,.8,2.5,.4,0x7e2f22,0x3c3f44)
        if(m.near)m.arch(RED,x,g+4.4,z+.2,.45,.45,.13,.12,10,2.15)
      }
    })
    m.at(0,0,D/2,0,()=>{
      courses(W-.1,.02,E)
      for(let y=E+.35;y<E+R-.5;y+=.62)m.box(RED,0,g+y,.02,W*(1-(y-E)/R)-.3,.13,.05,'blr')
      for(const s of [-1,1]){
        m.box(PALE,s*(W/2-.5),g+E/2,.1,1,E-.2,.34,'b')
        quad(m,RED,[s*(W/2+.3),g+E-.35,.3],[0,g+E+R-.1,.3],[0,g+E+R+.25,.3],[s*(W/2+.3),g+E,.3],[0,0,1])
      }
      // The arch: door below, white bars above.
      m.archFill(YELLOW,0,g+6,.1,1.95,1.95,14,6);m.arch(RED,0,g+6,.24,1.75,1.75,.32,.2,16,6)
      const glass=()=>m.archFill(0x4b555c,0,g+6,.15,1.55,1.55,14,2.6)
      m.near?m.reflect(glass):glass()
      for(const x of [-1.05,-.52,0,.52,1.05])m.box(WHITE,x,g+3.5+(2.4+Math.sqrt(2.4-x*x))/2,.2,.13,2.4+Math.sqrt(2.4-x*x),.09,'b')
      m.box(WHITE,0,g+3.25,.22,3.3,.4,.24,'b')
      m.wall(0x54291d,0,g+1.6,.17,1.9,2.9);if(m.near){m.wall(0x2e1610,0,g+1.6,.19,.05,2.9);for(const s of [-1,1])m.box(WHITE,s*1.1,g+1.6,.2,.28,3,.16,'b')}
      m.box(WHITE,0,g+E+1.9,.14,1.1,.6,.1,'b')
      for(let k=0;k<3;k++)m.box(0xb9b0a2,0,g+.05-k*.16,.7+k*.32,4+k*.5,.3,1.4+k*.6,'d')
    })
    cross(m,0,g+E+R+.2,D/2-.2,1.5)
  })
  // The house for candles, by the road.
  pose(m,site,-11065.5,9027.5,facing(-.9,-.44),g=>{
    m.box(PALE,0,g+1.5,0,4.6,3.6,4.7,'d')
    for(const x of [-2.15,2.15])m.box(RED,x,g+1.5,2.36,.34,3.3,.12,'b')
    m.wall(0x5a2c1f,0,g+1.2,2.38,1.1,2.2)
    gable(m,0xc0603a,4.6,4.7,g+3.3,1.3,{over:.35,wall:PALE})
    cross(m,0,g+4.7,2.2,.8)
  })
}
