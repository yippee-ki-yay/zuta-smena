// The old pier with gates A, and the control tower of 1962 behind it.
import {pi} from './kit.mjs'
import {PIER_A,shell,gates,roof,stand} from './airport-terminal-kit.mjs'
import {level,ribbon,WHITE} from './airport-kit.mjs'
export const site=[-13376,-878]
export default function pier(m){
  const hall=shell(m,site,PIER_A,10.4,(w,g,i)=>gates(m,w,g,i))
  roof(m,site,hall,[[-11820,6290,7,9,2],[-11820,6330,7,12,2.2],[-11820,6368,7,8,2]])
  ;[[6243,'a320','magenta'],[6296,'a319','serbia'],[6349,'a320','white'],[6402,'a319','serbia']].forEach(([t,type,col])=>
    stand(m,site,-11775,t,'d',type,col,[-11799,t+15]))
  m.at(-13372-site[0],0,-931.6-site[1],-1.02,()=>{
    const g=level(m,site)
    m.box(0xc9c5b8,0,g+3.4,0,18.5,8.2,12)
    m.box(0xd3cfc2,0,g+15,0,6.4,27,6.4)
    if(m.near)for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{for(let y=9;y<26;y+=3.3)m.reflect(()=>m.wall(0x3f525e,0,g+y,3.22,1.6,1.5))})
    m.lathe(0xbdb9ad,0,g,0,[[4.6,27],[6.6,29.4],[6.6,30.6]],8,pi/8,false)
    const cab=()=>m.lathe(0x3a5261,0,g,0,[[5.6,30.6],[6.4,34]],8,pi/8,false)
    m.near?m.reflect(cab):cab()
    if(m.near)m.radial(8,0,0,()=>m.rod(WHITE,[0,g+30.6,5.62],[0,g+34,6.42],.12,4),pi/8)
    m.lathe(WHITE,0,g,0,[[6.4,34],[7.1,34.1],[7.1,34.8],[0,35.3]],8,pi/8,false)
    m.rod(0xc4c9cb,[0,g+35,0],[0,g+41,0],.14,6,.05)
  })
}
