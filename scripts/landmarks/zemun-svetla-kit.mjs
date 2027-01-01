// Suspended double luminaires and tapered stone tubs on the rebuilt Glavna.
import {lights,pots} from '../../src/landmarks/zemun-centre.ts'
import {site,sides,iron} from './zemun-kit.mjs'
export function svetla(m,anchor,lower,upper){
  const {pose}=site(m,anchor)
  for(const [x,z,a] of pots)if(z>=lower&&z<upper)pose(x,z,a,()=>{
    if(Math.round(-x)%3!==0){
      m.drum(0x6a4e36,0,1.617,0,.054,1.53,6,.038)
      m.finish('foliage',()=>{
        m.ball(0x3b572d,0,2.598,0,.738,1.124,.716,7,5)
        if(m.near)for(let i=0;i<9;i++){
          const a=i*2.4,r=.438
          m.ball(m.shade(0x597635,.17),r*Math.sin(a),1.973+i*.158,r*Math.cos(a),.434,.562,.426,6,4)
        }
      })
    }
    m.box(0x9b988d,0,.038,0,.951,.367,.951,'d')
    m.lathe(0xcac7bb,0,0,0,[[.639,.18],[.784,.798],[.866,.821],[.866,.958],[.7,.958],[.7,.854],[0,.854]],4,Math.PI/4,false)
    if(m.near)m.finish('foliage',()=>{
      for(let i=0;i<6;i++)m.ball(m.shade(0x688044,.24),m.random()*.67-.34,.98,m.random()*.67-.34,.241,.18,.218,5,3)
    })
  })
  if(!m.near)return
  for(const [x,z,a,d] of lights)if(z>=lower&&z<upper)pose(x,z,a,()=>{
    for(const s of sides){
      const r=d+4.15
      const pt=t=>[0,7.31+.741*t*t,s*t*r]
      for(let k=0;k<6;k++)m.rod(iron,pt(k/6),pt((k+1)/6),.014,4)
      m.box(iron,0,7.24,s*1.354,.38,.147,.953)
      m.lit(()=>m.box(0xffeac5,0,7.156,s*1.354,.316,.046,.891))
    }
  })
}
