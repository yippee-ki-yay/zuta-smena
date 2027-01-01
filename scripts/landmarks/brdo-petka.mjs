// Sveta Petka Paraskeva above Radnička, Čukarička padina: white barrel vaults
// that meet in a cross, four corner towers and five bronze domes.
import {pi,range} from './kit.mjs'
import {level,cross,pose,facing} from './brdo-kit.mjs'
export const site=[-4206.8,3837.6]
const WHITE=0xf3f1ec,DOME=0x5d5349,BAND=0x94815f,GOLD=0xd2a94c,DARK=0x3a4148
export default function petka(m){
  m.at(0,0,0,.496,()=>{
    const g=level(m,site),n=m.near?20:10
    // Mound and plinth.
    m.box(0xa49a8b,0,g+.1,0,16.2,1.7,16.2,'d')
    m.box(WHITE,0,g+5.2,0,14.4,10,14.4,'dt')
    // The arms: +x is the altar in the east, -x the porch in the west.
    const arm=(yaw,half,len,top,face)=>m.at(0,0,0,yaw,()=>{
      const r=half,y=g+top-r
      m.archFill(WHITE,0,y,len,r,r,n,top-r+.7)
      m.arch(WHITE,0,y,len,r-.02,r-.02,.03,len,n,top-r+.7)
      // Low ribs run over the vault.
      if(m.near)for(const z of [8.6,10,11.4])if(z<len)m.arch(0xe5e2da,0,y,z,r+.12,r+.12,.14,.4,n,top-r+.6)
      face(len,y,r)
    })
    const front=(z,y,r)=>{
      m.box(0xa49a8b,0,g+.1,z-.4,2*r+.5,1.7,1.4,'b')
      // A bronze band runs up both sides and round the arch.
      m.arch(BAND,0,y,z+.05,r*.74,r*.74,.62,.12,n,y-g-.9)
      m.archFill(0xefece5,0,y-.15,z+.07,r*.58,r*.58,n,y-g-1.1)
      m.reflect(()=>m.rod(GOLD,[0,y+.3,z+.05],[0,y+.3,z+.16],1.32,m.near?24:10,1.32,true))
      if(m.near){m.box(WHITE,0,y+.3,z+.2,.16,2.64,.1,'b');m.box(WHITE,0,y+.3,z+.2,2.64,.16,.1,'b');m.arch(BAND,0,y+.3,z+.2,1.3,1.3,.14,.12,24,0,0,2*pi)}
      m.archFill(0x4b3527,0,g+2.6,z+.12,1.05,1.05,12,1.75);if(m.near)m.arch(WHITE,0,g+2.6,z+.2,1.1,1.1,.22,.16,12,1.75)
      if(m.near)for(const s of [-1,1])for(let k=0;k<3;k++)m.box(BAND,s*(2+k*.62),y-3.1,z+.1,.13,1.7,.06,'b')
    }
    arm(0,4.55,12,10.4,front);arm(pi,4.55,12,10.4,front)
    arm(pi/2,4.1,14.6,9.4,front)
    arm(-pi/2,4.1,10.6,9.6,()=>{})
    m.at(10.4,0,0,0,()=>{m.lathe(WHITE,0,g,0,[[3.6,-.6],[3.6,7.2]],n);m.lathe(0xe5e2da,0,g,0,[[3.72,7.1],[3.72,7.5]],n);m.lathe(DOME,0,g,0,[[3.7,7.5],[3,9],[1.7,10.1],[0,10.5]],n)
      for(const a of [-.8,0,.8])m.at(0,0,0,-pi/2+a,()=>m.reflect(()=>m.archFill(DARK,0,g+5,3.63,.34,.34,8,2.2)))})
    // Corner towers with a round window and a slit of light below it.
    for(const [sx,sz] of [[-1,-1],[-1,1],[1,-1],[1,1]])m.at(sx*5.05,0,sz*5.05,0,()=>{
      m.box(WHITE,0,g+5.7,0,4.3,11.4,4.3,'d')
      m.lathe(WHITE,0,g,0,[[2.3,11.2],[2.42,11.4],[2.3,11.7]],n);m.lathe(DOME,0,g,0,[[2.34,11.7],[2.2,12.6],[1.55,13.5],[.7,14],[0,14.15]],n)
      cross(m,0,g+14.1,0,1.7,GOLD)
      for(const [yaw,on] of [[0,sz>0],[pi,sz<0],[-pi/2,sx>0],[pi/2,sx<0]])if(on)m.at(0,0,0,yaw,()=>{
        m.reflect(()=>m.rod(DARK,[0,g+10.1,2.1],[0,g+10.1,2.2],.74,m.near?16:8,.74,true));if(!m.near)return
        m.box(WHITE,0,g+10.1,2.22,.1,1.48,.05,'b');m.box(WHITE,0,g+10.1,2.22,1.48,.1,.05,'b')
        m.box(0x8d8160,0,g+5.4,2.16,.26,6.4,.06,'b')
        for(const s of [-1,1])m.box(0xe5e2da,s*1.1,g+5.6,2.2,.34,9.6,.24,'b')
      })
    })
    // The drum: an arcade of eight pairs of windows under the great dome.
    m.at(0,1.1,0,0,()=>{
    m.lathe(WHITE,0,g,0,[[5.3,8],[5.3,11],[4.75,11.1],[4.75,14.4]],m.near?32:12)
    range(16,0,2*pi,a=>m.at(0,0,0,a,()=>{
      m.reflect(()=>m.archFill(DARK,0,g+13.2,4.78,.36,.36,8,1.7))
      if(m.near)m.arch(WHITE,0,g+13.25,4.86,.62,.62,.28,.34,10,2)
    }))
    m.lathe(0xe5e2da,0,g,0,[[4.8,14.1],[5.15,14.3],[5.15,14.5]],m.near?32:12)
    m.lathe(DOME,0,g,0,[[5.05,14.5],[4.8,15.7],[4,17],[2.8,17.95],[1.4,18.5],[0,18.65]],m.near?32:12)
    cross(m,0,g+18.6,0,2.5,GOLD)
    })
  })
  // The parish house beside it.
  pose(m,site,-4181,3805.3,facing(-.87,.5),y=>{
    m.box(0xefebe2,0,y+3,0,21,7.6,12.6,'dt')
    m.box(0x8f8172,0,y+6.7,0,22,.3,13.8);for(const s of [-1,1]){m.face(0x6a5a4e,...(s>0?[[-11,6.8,6.9],[11,6.8,6.9],[8,9.8,0],[-8,9.8,0]]:[[11,6.8,-6.9],[-11,6.8,-6.9],[-8,9.8,0],[8,9.8,0]]).map(([a,b,c])=>[a,y+b,c]))
      const q=[[s*11,y+6.8,6.9],[s*11,y+6.8,-6.9],[s*8,y+9.8,0]];m.tri(0x6a5a4e,...(s>0?q:[q[1],q[0],q[2]]))}
    for(const s of [0,pi])m.at(0,0,0,s,()=>{for(const h of [1.9,5])for(let x=-8.4;x<9;x+=2.8)m.reflect(()=>m.archFill(DARK,x,y+h+.3,6.33,.55,.4,8,1.1))})
  })
}
