// The control tower of 2021, 75 m high, beside the centre of SMATSA.
import {range,pi,sin,cos,tau} from './kit.mjs'
import {level,ribbon,PANEL,WHITE,GRAPHITE} from './airport-kit.mjs'
export const site=[-13562,-1063]
export default function toranj(m){
  const g=level(m,site),n=m.near?32:16,yaw=.86
  m.at(0,0,0,yaw,()=>{
    m.box(0xb9bab6,0,g+2,0,17.4,5.4,17.4)
    for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>ribbon(m,0x3b5060,0,g+2.7,8.75,15,2.7,10))
    m.box(WHITE,0,g+4.9,0,18,.5,18)
  })
  // A round shaft with four fins that open towards the cabin.
  m.lathe(0xd8d9d5,0,g,0,[[4.9,4],[4.3,20],[4,40],[4.3,54],[6.4,60]],n)
  m.radial(4,0,0,()=>{
    m.box(WHITE,0,g+30,4.5,1,52,1.3)
    if(m.near)m.reflect(()=>range(12,8,52,y=>m.wall(0x3b5060,1.6,g+y,4.42,.7,2.2)))
  },yaw)
  m.lathe(PANEL,0,g,0,[[6.4,60],[8.3,61.5],[8.3,64.6],[7.7,65.2]],n)
  const windows=(r0,r1,y,h)=>{
    m.reflect(()=>m.lathe(0x32495a,0,g,0,[[r0,y],[r1,y+h]],m.near?16:8,0,false))
    if(m.near)m.radial(16,0,0,()=>m.rod(0xe9ebea,[0,g+y,r0+.03],[0,g+y+h,r1+.03],.1,4))
  }
  m.near&&m.reflect(()=>m.lathe(0x3b5060,0,g,0,[[8.36,62.2],[8.36,64]],n))
  m.drum(0x8b8f90,0,g+65.3,0,8.6,.3,n)
  m.radial(m.near?24:8,8.5,0,()=>m.rod(0xc9cccc,[0,g+65.4,0],[0,g+66.5,0],.04,4))
  m.lathe(0xc9cccc,0,g,0,[[8.5,66.45],[8.5,66.55]],n)
  windows(6.6,7.8,65.4,4.4)
  m.lathe(WHITE,0,g,0,[[7.8,69.8],[8.5,70],[8.5,70.7],[5,71.6],[0,71.8]],n)
  m.rod(0xd8dada,[0,g+71.6,0],[0,g+75,0],.12,6)
  m.ball(0xc03a2d,0,g+75,0,.24)
  for(const s of [-1,1])m.rod(0xd8dada,[s*2.4,g+71.4,1],[s*2.4,g+73.7,1],.06,5)
}
