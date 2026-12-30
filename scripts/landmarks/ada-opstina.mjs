import garage from '../../src/landmarks/cukarica-garage.json' with {type:'json'}
// Šumadijski trg. The public entrance spans two almost collinear edges
// of the footprint. The two neighbours sit at quite different grades.
import {range} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {steps,doors,edge,level} from './istok-kit.mjs'
import {sign} from './lettering.mjs'
import {rail} from './hram-kit.mjs'
import {glazing,white,frame} from './south-kit.mjs'

const anchor=[-3505,3023],plot=tilePlots([[-7,5],[-7,6]])
const stone=0xd9bfaa,trim=0x763c31,slate=0x565759
function civic(m,w){
  const y=2.51
  m.box(stone,0,8.3,.29,w,16,.7)
  m.box(slate,0,4.47,.73,13.25,4.9,.49)
  doors(m,0,y,.95,10.75,8,frame,3.49)
  m.box(0x43434b,0,6.21,2.09,13.86,.83,3.94)
  steps(m,anchor,12.27,y,5.23,1.49)
  glazing(m,13.21,8.04,3.13,.69,1.24)
  m.box(slate,0,7.18,.87,13.58,.94,.49)
  m.box(trim,0,9.82,.88,15.68,.44,1.32)
  for(const s of [-1,1]){
    m.box(trim,s*7.42,8.33,.61,.34,15.92,.74)
    m.box(stone,s*8.99,8.3,.73,2.75,15.87,.39)
    m.box(0xc7b29e,s*10.11,8.3,.89,.19,15.87,.45)
    m.box(slate,s*5.57,4.33,3.5,.31,3.88,.28)
    m.box(white,s*7.26,1.61,2.59,2.09,2.11,3.46)
    if(m.near)range(8,2.56,15.82,t=>m.wall(0xb29884,s*8.97,t,.948,2.77,.048))
  }
  for(let j=-4;j<=4;j++){
    const t=j*1.51,top=17.51+Math.sqrt(Math.max(0,3.78**2-t*t))*.58
    m.at(t,0,.82,0,()=>glazing(m,1.49,(top+10)/2,top-10,0,1.45))
    m.box(trim,t-.742,(top+10)/2,.95,.114,top-10,.32)
    m.box(trim,t,top,1.08,1.52,.28,.64)
    range(4,11.93,16.58,u=>m.wall(white,t,u,.946,1.49,.079))
  }
  for(const s of [-1,1]){
    m.box(trim,s*3.79,14.39,1.11,.39,9.08,.63)
    m.box(trim,s*7.12,13.85,1.11,.38,8.09,.63)
  }
  m.arch(trim,0,17.46,1.12,3.79,2.4,.32,.58,18)
  if(m.near){
    sign(m,0x665542,'ОПШТИНА',-8.77,5.05,.996,.316,.177)
    sign(m,0x665542,'ЧУКАРИЦА',-8.77,4.49,.996,.314,.177)
    m.lit(()=>range(5,-4.5,4.5,x=>m.box(white,x,5.76,2.96,.18,.08,.29)))
  }
}
function offices(m,id,post){
  const {plan,low}=plot(anchor,id),top=post?12.99:16.12
  m.plan(post?0xd7c89c:stone,plan,low-.85,top,0x965644)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(!post&&(i===8||i===9))return
    m.box(white,0,top,.41,w+.51,.33,1.1)
    if(w<5)return
    const n=Math.round(w/3.27),dx=w/n
    for(let j=0;j<3;j++){
      const y=top-2-j*3.24
      range(n,(dx-w)/2,(w-dx)/2,x=>m.at(x,0,0,0,()=>{
        glazing(m,post?dx*.87:dx*.64,y,2.08,.038,1.23)
        m.box(white,0,y-1.11,.17,dx*.89,.14,.39)
      }))
    }
    if(post){
      range(n+1,-w/2,w/2,x=>m.box(white,x,5.92,.29,.37,14.36,.51))
      // Tile mansard with arched dormers.
      m.finish('tiles',()=>m.face(0xb96143,[-w/2,top,.48],[w/2,top,.48],[w/2,top+2.79,-1.44],[-w/2,top+2.79,-1.44]))
      range(n,(dx-w)/2,(w-dx)/2,x=>{
        m.box(white,x,top+.87,.01,1.82,1.74,.55)
        m.archFill(frame,x,top+1.42,.32,.739,.67,8,1.38)
        m.arch(white,x,top+1.42,.37,.74,.68,.163,.23,9)
        m.wall(white,x,top+1.05,.41,.089,2)
      })
    }
    if(post&&i===6){
      const y=Math.max(level(m,anchor,-4),level(m,anchor,4))+.49
      doors(m,0,y,.3,7.54,6,frame,3.5)
      m.box(0xf4b836,0,y+3.77,.87,9.1,.96,1.97)
      sign(m,frame,'ПОШТА',0,y+3.52,1.88,.54,.18)
      steps(m,anchor,8.13,y,3.39)
    }
  }))
  if(!post)edge(m,[plan[8],plan[10]],0,w=>civic(m,w))
  else{
    const inset=plan.map(([x,z])=>[.94*x-.06*37,.94*z+.06*4])
    m.plan(0x945640,inset,top-.05,top+2.77,0xb25e41)
  }
}
function deck(m){
  const {plan,low}=plot(anchor,404277667)
  const opening=garage.map(([x,z])=>[x-anchor[0],z-anchor[1]])
  const lower=[...opening,...plan.slice(2)]
  // A recessed dark ground storey keeps the existing parking collision
  // perimeter. The open upper lot has white bays and a thin steel parapet.
  m.plan(0x383d40,lower,low-.64,5.81)
  m.plan(0x77797b,plan,5.8,6.63,0x64666a)
  edge(m,opening,2,w=>{
    m.box(0x282f33,0,3.42,.05,w,4.58,.13)
    range(15,1.24,5.47,y=>m.wall(slate,0,y,.13,w,.22))
  })
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0xbdbbb3,0,6.21,.12,w,.94,.39)
    rail(m,0,6.66,.065,w,1.11,slate,Math.round(w/2.17)+1)
    range(Math.round(w/4)+1,-w/2,w/2,x=>{
      if(i===0&&x>w/2-6)return
      m.box(0x999991,x,3.34,i===0?-.64:-.25,.41,6.28,.43)
    })
    if(i===0||i===2){
      range(19,-w*.45,w*.45,x=>m.box(white,x,6.65,-2.78,.09,.04,5.41))
      range(18,-w*.425,w*.425,(x,j)=>{
        if((j+i*2)%4===1)return
        const paint=[0x39414c,0xb2aba3,0x913e35,white,0x465570][(j+i)%5]
        m.box(paint,x,7.23,-2.78,1.77,.86,4.14)
        m.box(frame,x,7.89,-2.68,1.58,.64,2.35)
        m.box(paint,x,8.24,-2.68,1.59,.13,2.04)
        for(const s of [-1,1])for(const t of [-1,1])m.rod(0x252427,[x+.7*s,6.99,-2.78+t*1.3],[x+.94*s,6.99,-2.78+t*1.3],.338,8,.33,true)
      })
    }
  }))
}
export default function opstina(m){
  offices(m,404277665,false)
  offices(m,404277668,true)
  deck(m)
}
