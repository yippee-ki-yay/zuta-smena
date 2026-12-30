// North bank, around the Druga kuća terrace.
import {range,sin} from './kit.mjs'
import {tilePlots} from './tile-plots.mjs'
import {edge,doors,paving} from './istok-kit.mjs'
import {site} from './hram-kit.mjs'
import {sign} from './lettering.mjs'
import {glazing} from './south-kit.mjs'
import {umbrella,table,lounger} from './ada-beach-kit.mjs'
const anchor=[-4375,2420],wood=0x755440,white=0xf2eee2,green=0x21645a
const plot=tilePlots([[-9,4]])
export default function plaza(m){
  const {local}=site(m,anchor)
  for(const [id,i,label] of [[466079328,4,'DRUGA KUCA'],[465975615,2,'KAFE'],[465975614,2,'STREET CAFFE']]){
    const {plan,low}=plot(anchor,id)
    m.plan(wood,plan,low-.41,3.92,0x6c6058)
    plan.forEach((_,k)=>edge(m,plan,k,w=>{
      if(w<4)return
      glazing(m,w-.41,1.94,2.45,.035)
      range(Math.ceil(w/2.3),.14-w/2,w/2-.14,x=>m.box(wood,x,1.77,.17,.21,4.19,.33))
      m.box(wood,0,3.6,.19,w+.19,.88,.51)
      if(i!==k)return
      doors(m,0,.145,.23,3.1,3)
      m.lit(()=>sign(m,white,label,0,3.38,.478,.48,.14))
      m.finish('canvas',()=>m.box(white,0,3.04,1.76,w+.1,.19,3.63))
      m.finish('boards',()=>paving(m,anchor,0,2.06,w,4.13,0xb99775,.106))
      for(const s of [-1,1]){
        m.box(wood,s*(w/2-.21),1.52,3.4,.18,3.21,.18)
        if(m.near)m.at(w*.31*s,.08,2.17,0,()=>table(m))
      }
    }))
  }
  // Keep the centre of the mapped promenade open between the two terraces.
  local(-4386,2423,-.253,g=>{
    for(let j=-14;j<=19;j++){
      const x=4.62*j,z=6.16
      if(j===-5||j===7||j===12)continue
      m.at(x,g(x,z)+.07,z,0,()=>{
        umbrella(m,j<0?green:0xe1ded0)
        if(m.near)table(m)
      })
      if(j>=15||j===-14)continue
      for(const v of (j>8?[10.56,14.81]:[10.56])){
        if((j+3)*7%11===0)continue
        m.at(x,g(x,v)+.02,v,.18*sin(j*37),()=>{
          umbrella(m,j<4?green:0xd8bc85)
          if(m.near)for(const s of [-1,1])lounger(m,s*.82)
        })
      }
    }
  })
}
