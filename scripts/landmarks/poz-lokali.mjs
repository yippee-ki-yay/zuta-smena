// Paired gables on the west side. Each pediment follows its own surveyed
// street angle, including the small change of direction at the centre of 98a.
import {range,pi,cos,sin} from './kit.mjs'
import {edge} from './istok-kit.mjs'
import {ribbon,entrance} from './banovo-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,shops,sill,ivory,steel,red} from './poz-kit.mjs'
const origin=[-3646,3658],trim=0xc7beae
function arches(m,x,y,z,r){
  m.lit(()=>{
    for(const s of [-1,1]){
      const pt=a=>[x+s*r*.48+r*.495*cos(a),y+1.49*r*sin(a),z]
      for(let i=0;i<12;i++)m.rod(0xffc820,pt(pi*i/12),pt(pi*(i+1)/12),.101*r,5)
    }
  })
}
function gable(m,w,y,peak){
  const point=(i,depth)=>[i*w/2,y+(i?0:peak),depth]
  m.tri(ivory,point(-1,.12),point(1,.12),point(0,.12))
  for(const s of [-1,1]){
    m.face(0x975244,point(0,.14),point(s,.14),point(s,-8),point(0,-8))
    m.rod(trim,point(0,.31),point(s,.31),.205,5)
  }
  const r=Math.min(1.52,w*.153)
  m.archFill(0x887e6d,0,y,.18,r,r,15)
  m.archFill(trim,0,y,.19,r-.29,r-.29,14)
  m.box(ivory,0,y,.23,w+.18,.34,.54)
}
function pair(m,id,front,restaurant){
  const {plan,low,high}=plot(origin,id),top=high+7.77
  m.plan(ivory,plan,low-.94,top,0x76564d)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(!front.includes(i)){
      if(w>7)ribbon(m,0x41454a,0,top-2.44,.064,w-.59,1.92,Math.round(w/1.79))
      return
    }
    const n=w>15?2:1,span=w/n
    range(n,(span-w)/2,(w-span)/2,(u,j)=>m.at(u,0,0,0,()=>{
      gable(m,span,top,2.97)
      const y=sill(m,origin,0,span)
      for(const s of [-1,1]){
        m.box(trim,s*(span/2-.29),(y+top)/2,.29,.61,top-y+.54,.79)
        m.box(ivory,s*(span/2-.29),y+.32,.4,.82,.85,.91)
      }
      if(!restaurant){
        shops(m,origin,span,[[j?'MAXI':'PEKARA',j?red:0x8c4c28,ivory,0x733022]])
        ribbon(m,0x51473e,0,top-1.72,.09,span-1.68,2.94,5)
        return
      }
      ribbon(m,0x242b2c,0,y+1.47,.12,span-1.13,2.81,6)
      entrance(m,0,y,.26)
      for(const s of [-1,1]){
        const x=s*span*.31
        ribbon(m,0x424340,x,top-2.03,.13,2.17,3.67,2)
        m.box(trim,x,top-3.72,.35,2.45,.36,.52)
      }
      range(5,top-3.32,top-.58,t=>m.wall(trim,0,t,.16,span*.37,.044))
      m.box(0x344331,0,y+3.36,.69,span-1.07,.95,1.67)
      if(m.near)range(6,y+2.94,y+3.76,t=>m.wall(0x576049,0,t,1.541,span-1.18,.029))
      if(i===2)m.lit(()=>sign(m,ivory,'MCDONALDS',0,y+3.31,1.57,.68,.194))
      else arches(m,0,y+3.06,1.6,.65)
    }))
    if(restaurant&&i===2){
      m.box(ivory,-w/2,top,.55,2.74,2.74,.39)
      arches(m,-w/2,top-.76,.79,1.04)
    }
  }))
}
export default function lokali(m){
  pair(m,404528449,[8],false)
  pair(m,404528450,[2,3],true)
  for(const [id,tenants] of [
    [404528454,[['GIROS',0x31618a],['',steel]]],
    [404528455,[['SLATKOTEKA',0x985773],['',steel]]],
    [330355268,[['',0x7c2027],['',steel]]],
    [330355271,[['MOZZART',0x14244e,0xfac33e],['BONATTI',steel],['TWO GUYS',red]]]
  ]){
    const {plan,low,high}=plot(origin,id)
    m.plan(0xe1d6bc,plan,low-.67,high+7.36,0x65615a)
    edge(m,plan,2,w=>{
      shops(m,origin,w,tenants)
      range(2,-w/4,w/4,x=>m.at(x,0,0,0,()=>{
        gable(m,w/2,high+7.33,1.83)
        ribbon(m,0x514f4a,0,high+5.55,.21,w*.4,2.82,5)
      }))
    })
  }
}
