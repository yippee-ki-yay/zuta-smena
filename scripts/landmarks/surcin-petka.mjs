// Sveta Petka in Surčin: a pink baroque church, its clock tower to the west
// under a black onion spire. Local +x points along the nave to the east.
import {range,pi} from './kit.mjs'
import {gable,archWindow,clock,cross,quad,level,CLAY} from './gray-kit.mjs'
export const site=[-14928,2052.4]
const PINK=0xf0b3a8,WHITE=0xf2ebe2,BLACK=0x33383a,yaw=-.108
export default function petka(m){
  m.at(0,0,0,yaw,()=>{
    const g=level(m,site),n=m.near?20:10,W=10.4,E=8.4
    // The nave, with an apse as wide as itself.
    m.box(PINK,-.3,g+E/2-.3,0,17.4,E+.6,W,'dt')
    m.lathe(PINK,8.4,g,0,[[W/2-.15,-.6],[W/2-.15,E]],n,0)
    m.lathe(0xb7aa9d,8.4,g,0,[[W/2,-.6],[W/2,.9],[W/2-.15,1]],n,0)
    m.lathe(WHITE,8.4,g,0,[[W/2-.1,E-.7],[W/2+.05,E-.6],[W/2+.05,E-.35],[W/2+.35,E],[W/2+.35,E+.12]],n,0)
    m.finish('tiles',()=>m.lathe(CLAY,8.4,g,0,[[W/2+.4,E+.1],[0,E+5.1]],n,0,false))
    for(const s of [0,pi])m.at(-.3,0,0,s,()=>{
      const z=W/2
      m.box(0xb7aa9d,0,g+.15,z,17.5,1.6,.26,'b')
      m.box(WHITE,0,g+E-.5,z,17.5,.28,.3,'b');m.box(WHITE,0,g+E-.12,z+.1,17.6,.24,.56,'b')
      for(const x of [-8.4,-4.2,0,4.2,8.4])m.box(WHITE,x,g+4.4,z,.7,7.2,.24,'b')
      for(const x of [-6.3,-2.1,2.1,6.3]){
        archWindow(m,x,g+2.7,z+.03,1.35,3.5,.67,0xece5da)
        if(m.near){m.arch(WHITE,x,g+5.53,z+.14,.74,.74,.2,.15,12,2.85);m.box(WHITE,x,g+2.55,z+.12,1.9,.2,.3,'b')}
      }
    })
    m.at(-.3,0,0,pi/2,()=>gable(m,CLAY,W,17.4,g+E,5,{over:.4,wall:PINK}))
    for(let i=0;i<5;i++){const a=pi/2+(i-2)*.62;m.at(8.4,0,0,-a,()=>{if(i%2===0)archWindow(m,0,g+3,W/2-.1,1.1,2.9,.55,0xece5da);else m.box(WHITE,0,g+4.4,W/2-.16,.6,7.2,.2,'b')})}
    // The tower.
    m.at(-10.5,0,0,0,()=>{
      const w=5,H=22.6
      m.box(PINK,0,g+H/2-.3,0,w,H+.6,w,'dt')
      m.box(0xb7aa9d,0,g+.15,0,w+.25,1.6,w+.25,'d')
      for(const [y,o] of [[9.2,.36],[15.6,.36],[21.9,.3],[22.5,.7]])m.box(WHITE,0,g+y,0,w+o,.3,w+o)
      for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
        const z=w/2
        for(const [y,h] of [[5,7.6],[12.4,6],[18.75,5.9]])for(const s of [-1,1])m.box(WHITE,s*(z-.36),g+y,z,.62,h,.24,'b')
        if(i!==3){
          archWindow(m,0,g+10.6,z+.03,1.3,3.5,.65,0x3a3230,0x2c2825)
          archWindow(m,0,g+16.3,z+.03,1.6,3.6,.8,0x4a352d,0x2c2825)
          if(m.near)for(const [y,r,l] of [[13.45,.72,2.9],[19.1,.88,2.9]])m.arch(WHITE,0,g+y,z+.13,r,r,.2,.14,12,l)
          clock(m,0,g+21,z+.06,.72)
        }
        // The cornice curls up over the clock.
        m.arch(WHITE,0,g+21.4,z+.36,1,1,.26,.5,m.near?12:6,0)
      })
      // The door faces west.
      m.at(0,0,0,pi/2,()=>{
        const z=w/2
        m.archFill(0x5d3827,0,g+3.2,z+.03,1.05,1.05,12,3.1);m.arch(WHITE,0,g+3.2,z+.2,1.1,1.1,.3,.22,12,3.1)
        if(m.near){m.wall(0x3a2219,0,g+1.7,z+.06,.05,3.2);for(let k=0;k<3;k++)m.box(0xb9afa3,0,g+.35-k*.17,z+.35+k*.32,3.2+k*.5,.17,.7+k*.3)}
        archWindow(m,0,g+5.3,z+.03,1.1,2.6,.55,0xece5da)
      })
      const k=m.near?16:8
      m.lathe(BLACK,0,g,0,[[0,22.6],[3.75,22.62],[3.3,23.3],[2.5,23.9],[2.35,24.4],[2.95,25.2],[3.05,26],[2.6,26.9],[1.6,27.6],[1.15,28.2],[1.1,30.6],[1.5,30.8],[1.35,31.3],[.75,31.9],[.42,33],[.12,35.2],[0,35.3]],k,pi/k)
      if(m.near)m.radial(8,1.13,g+29.4,()=>m.wall(0x1c1f20,0,0,.03,.4,1.6))
      cross(m,0,g+35.2,0,2)
    })
  })
}
