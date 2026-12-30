import {range,pi} from './kit.mjs'
import {plot} from './east-plots.mjs'
import {doors,edge,paving,plate,steps} from './istok-kit.mjs'
import {rail} from './hram-kit.mjs'
import {flag} from './zemun-centre-kit.mjs'
import {house,fence,power} from './lug-kit.mjs'

const anchor=[4780,3659],black=0x24272c,white=0xf4f1ea
function band(m,x,y,w,h,n){
  m.box(black,x,y,.04,w,h,.125,'b')
  if(!m.near)return
  const pitch=w/n
  range(n,x-(w-pitch)/2,x+(w-pitch)/2,(u,i)=>{
    m.reflect(()=>m.wall(i%4===0?0x1c2c3a:0x273341,u,y,.119,pitch-.087,h-.13))
    if(i%4===0)range(14,y-h*.45,y+h*.45,v=>m.wall(black,u,v,.129,pitch-.062,.044))
  })
}
export default function bosanska(m){
  const {plan,low}=plot(anchor,551351845)
  // Recess the southern entrance under the cantilevered upper floor.
  const lower=[[-13.2,4],...plan.slice(1,7),[-5.35,5.98]]
  m.plan(white,lower,low-1,3.04)
  m.plan(white,plan,3.03,6.85,0xbebdb7)
  edge(m,plan,7,w=>m.box(0xe7ded1,0,3.045,-2.81,w,.144,5.63))
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(black,0,6.87,.012,w+.05,.063,.102)
    if(i===0){
      band(m,-.62,5.12,18.96,1.84,12)
      band(m,-3.21,1.94,13.88,1.45,9)
      paving(m,anchor,1,2.5,24,5)
      rail(m,-2,.02,1.01,10.45,.9,black)
      if(m.near){
        flag(m,4.7,2.68,.1)
        plate(m,'29',5.53,2.14,.12)
      }
    }else if(w>5){
      band(m,0,5.09,w*.74,1.77,Math.round(w/2))
      if(i===4||i===3||i===5)band(m,0,2.03,w*.78,1.48,Math.round(w/2))
    }
  }))
  edge(m,lower,7,()=>{
    doors(m,0,-.52,0,5,4,black,3.22)
    steps(m,anchor,5.82,-.5,5.64,2.53)
    for(const s of [-1,1])m.box(0xaaa9a5,s*3.28,.97,2.46,.39,4.24,.39)
    m.finish('boards',()=>m.box(0xd69b29,1,-.18,4.38,4.42,.94,1.05))
    if(m.near)range(13,-1,3,x=>m.ball(m.shade(0x5e772c,.17),x,.34,4.38,.28,.28,.38,6,4))
    m.lit(()=>range(4,-2.71,2.71,x=>m.drum(0xffefd3,x,3.01,3.56,.116,.047,8)))
  })
  edge(m,plan,5,()=>m.at(6,0,1.18,pi/2,()=>{
    m.box(black,0,3.21,0,3.34,7.53,3.38)
    band(m,0,3.62,3.19,6.45,3)
  }))
  house(m,anchor,422924428,2,2,0xe8d3b6)
  house(m,anchor,422924429,2,2,0xdec6af)
  house(m,anchor,422806123,0,2,0xe8dbcb)
  house(m,anchor,1250818104,0,1,0xe8dece)
  fence(m,anchor,[4754,3661],[4763,3623],0x5e6a52,1.64,.71)
  fence(m,anchor,[4763,3673],[4779,3677])
  power(m,anchor,[[4751.7,3670.3],[4759,3645],[4763.1,3619]])
}
