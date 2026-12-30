// Miška Kranjca 12. The colonnade and the sign follow the front wing,
// while the rear offices sit one storey higher on the rising ground.
import {range} from './kit.mjs'
import {edge,doors,flags,level,paving,steps} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {sign} from './lettering.mjs'
import {block,offices,hedge,white,steel} from './rak-kit.mjs'

const anchor=[-1160,7455],red=0x9b4836,concrete=0xbcb8aa
function portico(m,w){
  const deck=4.08
  // Suspended fascia on outward-splayed pairs, matching the long arrival walk.
  m.box(white,0,deck,4.15,w+.78,.77,2.37)
  m.box(0x55504a,0,deck-.47,4.18,w+.57,.19,2.14)
  const bays=8,dx=w/bays
  range(bays+1,-w/2+.19,w/2-.19,(x,k)=>{
    const y=level(m,anchor,x,4.22)
    for(const s of [-1,1])m.rod(concrete,[x,y-.31,4.12],[x+s*.65,deck-.35,4.19],.19,4)
    if(!m.near||k===bays)return
    m.wall(0x979494,x,deck,5.346,.036,.75)
    m.lit(()=>m.box(0xffefcc,x+dx/2,deck-.58,4.19,1.4,.05,.29))
  })
  m.box(steel,0,deck-.19,1.65,w,.34,3.31)
  doors(m,0,.03,0,6.2,6,steel,3.36)
  steps(m,anchor,6.88,.05,6.71,1.55)
  m.finish('slabs',()=>paving(m,anchor,0,17.5,5.72,21.88,0xbcbab0))
  for(const s of [-1,1]){
    paving(m,anchor,s*13.1,2.55,19.4,5.1)
    for(let i=0;i<7;i++){
      const x=(5.07+2.67*i)*s
      ribbon(m,x,1.82,2.6,2.49,2,steel)
    }
    if(!m.near)continue
    for(let i=0;i<7;i++){
      const z=8.3+i*2.37,y=level(m,anchor,3.64*s,z)
      m.box(concrete,3.11*s,y,z,.22,.31,2.39)
      m.ball(m.shade(0x76903c,.19),3.86*s,y+.17,z,.74,.48,1.32,8,4)
      m.finish('flowers',()=>m.ball(0xe0b74c,3.67*s,y+.42,z,.55,.36,.91,7,4))
    }
  }
  flags(m,anchor,5.85,15.5,1.57)
  const y=level(m,anchor,6,25.1)
  m.box(0xada99e,6,y+1.34,25.1,5.1,3.29,.64)
  m.box(0x868279,6,y+1.32,25.45,5.12,.055,.09)
  if(m.near){
    sign(m,white,'ОПШТИНА',6,y+1.56,25.51,.535,.145,0,1.07)
    sign(m,white,'РАКОВИЦА',6,y+.56,25.51,.522,.145,0,1.07)
    hedge(m,14,level(m,anchor,14,8),8,15)
    for(const x of [-19,-12.2,-6.3,10,15,18]){
      const t=level(m,anchor,x,9.4)
      m.drum(0x4f4030,x,t+1.24,9.4,.105,2.6,6)
      m.finish('foliage',()=>m.lathe(0x3f662e,x,t,9.4,[[0,.15],[1.01,.55],[.87,2.73],[.56,4.18],[0,5.55]],10))
    }
  }
}

export default function opstina(m){
  const plan=block(m,anchor,391898313,14.72,concrete)
  offices(m,anchor,plan,14.72,4,[0,2])
  for(const i of [0,2])edge(m,plan,i,w=>{
    m.box(red,0,12.76,.15,w+.34,4.15,.45,'bd')
    if(m.near)range(152,.21-w/2,w/2-.21,x=>m.wall(0x8b483b,x,12.73,.379,.024,3.92))
    m.box(0x753c32,0,10.83,.34,w+.51,.26,.55,'bd')
    m.box(steel,0,15.12,.31,w+1.28,.31,1.5)
    m.box(0x493732,0,14.85,.31,w+.3,.42,.48)
    range(15,1.61-w/2,w/2-1.61,(x,k)=>{
      for(const y of [5.59,8.83])ribbon(m,x,y,3.02,1.86,3,white)
      m.at(x,0,.368,0,()=>{
        ribbon(m,0,12.61,1.33,1.93,1,0x97654a)
        if(!m.near)return
        if(k%3===1)condenser(m,.95,12.07)
        m.box(white,0,14.89,.11,.113,.45,.28)
      })
      if(m.near&&k%4===2)condenser(m,x,7.29)
    })
    if(i===0)portico(m,w)
    else ribbon(m,0,3.38,w-1,1.12,26)
  })
  for(const [id,h,floors] of [[1318974664,12.4,3],[392306861,11.67,2]]){
    const rear=block(m,anchor,id,h,0xd8cbb3)
    offices(m,anchor,rear,h,floors)
    edge(m,rear,0,w=>m.box(red,0,h-.22,.14,w+.28,.66,.39))
  }
}
