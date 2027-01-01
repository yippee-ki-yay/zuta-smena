// The long hospital wings run parallel to the sloping service road.
// Retain the old projecting ward and model the panelled Serdar Jola elevation.
import drive from '../../src/landmarks/dedinje-drive.json' with {type:'json'}
import {edge,steps} from './istok-kit.mjs'
import {range} from './kit.mjs'
import {condenser} from './ustanicka-kit.mjs'
import {ribbon,entrance,lightbox} from './banovo-kit.mjs'
import {plot,building,sill,white,slate} from './ded-kit.mjs'
const at=[33,3434],red=0xad2e3a,grey=0xc7c5c1

function panel(m,w,b,t){
  if(!m.near)return
  const n=Math.ceil(w/1.87)
  range(n+1,-w/2,w/2,x=>m.wall(0x999ea0,x,(t+b)/2,.018,.026,t-b))
  range(13,b,t,y=>m.wall(0x999ea0,0,y,.021,w,.029))
}
function portal(m,w){
  const x=w*.21,b=sill(m,at,8.52,x),t=b+3.49
  m.box(red,x,t,.47,9.38,.92,.94)
  lightbox(m,x,t,1,9.14,.91,red,'INSTITUT DEDINJE')
  // The eastern end of the hospital apron falls away below the threshold.
  steps(m,at,5.43,b,1.96,.89,x)
  entrance(m,x,b,.19,4.3,2.99)
  if(m.near)for(const side of [-1,1]){
    const u=x+side*2.58
    m.rod(slate,[u,b+.93,.21],[u,b+.93,.89],.041)
    const foot=sill(m,at,.18,u,1.91)
    m.rod(slate,[u,b+.93,.89],[u,foot+.89,1.91],.041)
    m.rod(slate,[u,foot+.89,1.91],[u,foot-.11,1.91],.041)
    m.rod(slate,[u,b+.93,.89],[u,b,.89],.041)
  }
  for(const u of [-4.52,4.52])m.box(red,x+u,b+1.37,.25,.27,3.44,.6)
}
export default function institut(m){
  building(m,at,377787396,18.89,0xbcbab0,(i,w,y,t)=>{
    if(w<3.25||i===15||i===16)return
    const n=Math.ceil(w/1.63)
    for(let j=0;j<5;j++){
      const h=y+2.22+j*3.51
      ribbon(m,0x50636a,0,h,.065,w-.64,1.93,n)
      if(m.near)range(Math.ceil(w/8),-w*.37,w*.37,x=>condenser(m,x,h-1.22))
    }
    m.box(grey,0,t-2.14,.46,w,4.31,1.11)
    ribbon(m,0x3e525e,0,t-2.21,1.05,w-.93,1.65,n)
    if(i===14){
      lightbox(m,0,t+.71,.3,11.74,1.65,0xe6e4e0,'DEDINJE',0x294872)
      m.box(0x364d85,0,y+3.63,.86,5.37,.21,1.79)
      entrance(m,0,sill(m,at,5),.19,3.6)
    }
  })
  // The service lane is under an overhang. Use the same recessed wall for
  // the collision ring, the base of the ward and the edge of the soffit.
  const {plan,low,high:y}=plot(at,914393316),ceiling=y+4.4,t=y+21.89
  const [a,b,c,d,e,,g,h]=plan
  const [u,v]=drive.map(([x,z])=>[x-at[0],z-at[1]])
  m.plan(0xaaa7a2,[a,b,c,u,v,g,h],low-.77,ceiling)
  m.plan(grey,plan,ceiling,t,0x818383)
  m.face(0x797a75,...[u,d,e,v].map(([x,z])=>[x,ceiling,z]))
  edge(m,[u,v],0,w=>{
    range(13,-w*.46,w*.46,x=>{
      m.box(0x787d82,x,ceiling-2.73,.029,.31,5.43,.091)
      m.box(0x999fa0,x,ceiling-.11,2.62,.3,.22,5.44)
      if(m.near)m.lit(()=>m.box(white,x,ceiling-.24,2.68,.14,.045,1.78))
    })
  })
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===1||i===4||w<3.4)return
    panel(m,w,ceiling,t)
    if(i===2){
      const b=ceiling+.14
      m.box(red,-w*.422,(t+b)/2,.12,w*.134,t-b+.23,.48)
      ribbon(m,0x597485,-w*.218,(b+t-1)/2,.082,w*.35,t-1-b,4,slate,0)
      for(let j=1;j<6;j++){
        const h=y+1.93+3.47*j
        ribbon(m,0x526b79,w*.155,h,.082,w*.16,1.61,2,slate)
        m.box(white,-w*.218,h+1.08,.142,w*.35,.11,.14)
      }
      portal(m,w)
    }else if(i===3){
      // Two runs of ribbon glazing, separated by the red stair and lift core.
      for(const [x,width] of [[-w*.296,w*.366],[w*.266,w*.446]]){
        for(let j=1;j<5;j++)ribbon(m,0x455e6a,x,y+2.44+j*3.63,.092,width,2.04,Math.ceil(width/1.58))
        m.box(white,x,t-1.35,.19,width+.85,2.45,.46)
      }
      m.box(red,-w*.062,(t+ceiling)/2,.13,w*.083,t-ceiling+.32,.35)
      ribbon(m,0x6d8491,-w*.062,y+12.54,.36,2.96,15.56,2,slate,0)
      range(5,y+5.21,y+19.15,h=>m.box(slate,-w*.062,h,.42,3.09,.13,.2))
    }else for(let j=0;j<5;j++)ribbon(m,0x4c5f6b,0,y+2.66+j*3.63,.08,w*.69,1.81,Math.ceil(w/2.15))
  }))
}
