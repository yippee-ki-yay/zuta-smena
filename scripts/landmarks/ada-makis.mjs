// Makiš, south of the lake. Open-front terraces face the narrow promenade.
import {pi,range,sin} from './kit.mjs'
import {site} from './hram-kit.mjs'
import {edge,level,doors,paving} from './istok-kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {glazing,frame,white} from './south-kit.mjs'
import {umbrella,table,lounger} from './ada-beach-kit.mjs'
const anchor=[-5552,3060],timber=0x6c4328,cream=0xe2b879
const plot=tilePlots([[-11,5],[-11,6]])
function cafe(m,id,front,h){
  const {plan,low}=plot(anchor,id)
  m.plan(timber,plan,low-.51,h,0x61463a)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w<4)return
    const y=Math.max(level(m,anchor,-w/2),level(m,anchor,w/2))+.19
    m.box(0x88583d,0,h,.43,w+.52,.42,1.36)
    glazing(m,w-.26,y+1.64,2.67)
    if(h>6){
      glazing(m,w-.23,5.21,1.95,.11)
      m.box(timber,0,4.09,.44,w,.28,1.24)
    }
    if(i!==front)return
    doors(m,0,y,.14,3.45,3,frame,2.91)
    const width=w+.18
    m.finish('boards',()=>paving(m,anchor,0,2.61,width,5.36,0xbb8f69,.134))
    m.finish('boards',()=>m.box(timber,0,h-.08,2.51,width,.51,5.6))
    range(4,.27-w/2,w/2-.27,x=>m.box(timber,x,(h+low)/2,4.81,.31,h-low+.36,.31))
    if(id===466141571){
      m.lit(()=>sign(m,white,'SUNSET 1999',0,h-.245,5.343,.42,.17))
    }else{
      const p=(i,t)=>[width*(i/12-.5),h+.35+1.65*sin(pi*i/12)+t,5.41]
      for(let i=0;i<12;i++){
        m.face(0x855335,p(i,0),p(i+1,0),p(i+1,.38),p(i,.38))
        m.rod(0xac7d4e,p(i,0),p(i+1,0),.079,5)
      }
      m.box(0x392c26,0,3.72,2.61,w+.06,.2,5.76)
    }
    for(const s of [-1,1]){
      const x=s*(w/2-.99)
      m.drum(0x986c4e,x,y-.25,5.1,.49,.89,8,.64)
      m.finish('foliage',()=>m.ball(0x588038,x,y+1.36,5.09,.88,1.17,.88,8,5))
      if(m.near)m.at(s*w*.292,.135,2.39,0,()=>table(m))
    }
  }))
}
export default function makis(m){
  cafe(m,466141570,0,6.67)
  cafe(m,466141571,0,3.93)
  const {local}=site(m,anchor)
  local(-5552,3060,-.427,g=>{
    range(12,-26,23.5,(x,i)=>{
      if(i===3||i===9)return
      m.at(x,g(x,-4.9),-4.9,pi,()=>{
        umbrella(m,i<4?0xf2ece2:cream)
        if(m.near)table(m)
      })
      for(const v of [-10,-14.55]){
        if(i%4===1&&v< -13)continue
        m.at(x,g(x,v),v,pi+.083*sin(i*24),()=>{
          umbrella(m,cream)
          if(m.near)for(const s of [-1,1])lounger(m,s*.86)
        })
      }
    })
  })
}
