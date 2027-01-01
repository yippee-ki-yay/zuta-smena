import {range} from './kit.mjs'
import {edge,doors} from './istok-kit.mjs'
import {ribbon} from './ustanicka-kit.mjs'
import {sign} from './lettering.mjs'
import {plot,row,block,flats,shops,sill,steel,ivory,green} from './poz-kit.mjs'
const origin=[-3545,3463]
export default function dom(m){
  block(m,origin,404525521,4,0xdbad60,2,[['TEHNOMEDIA',steel],['YETTEL',0x243971,0xa6e935],['',0xbc2360]])
  row(m,origin,1292416143,4,[['CHICAGO',steel,ivory,0x302b27]],3.91)
  const red=plot(origin,404525523)
  m.plan(0xa4533c,red.plan,red.low-.57,16.18,0x7d5441)
  red.plan.forEach((_,i)=>edge(m,red.plan,i,w=>{
    if(w<4)return
    const front=i===6||i===8
    flats(m,w,4.04,4,{balcony:front,paint:0x944033})
    if(front){
      shops(m,origin,w,[[i===6?'AIK':'',steel]])
      m.box(0x753c32,0,4.17,.77,w,.27,1.72)
      m.box(0x843f2c,0,16,.54,w,.92,1.24)
    }
  }))
  block(m,origin,404202011,5,0xc7b69d,6,[['DELFI',0x94212b]])
  // The long clinic wing sits across the hill. High plinth, pale concrete
  // piers and four rows of paired white windows flank the dark lift core.
  const {plan,low}=plot(origin,38966851)
  m.plan(0xc2b69d,plan,low-.71,16.72,0x786e60)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w<4)return
    const count=Math.round(w/4.1),dx=w/count
    range(count,-(w-dx)/2,(w-dx)/2,(x,k)=>{
      for(let j=0;j<4;j++){
        const y=5.81+j*2.97
        ribbon(m,x,y,dx-.66,1.99,4,ivory)
        if(m.near)m.wall(0x807661,x,y-1.19,.114,dx-.55,.12)
      }
      m.box(0xb3a78e,x+dx/2-.13,10,.157,.29,13.87,.36)
      if(i!==7)return
      if(k===3){
        m.box(steel,x,9.1,.65,dx,18.49,1.47)
        range(26,.39,18.34,y=>m.box(0x999a91,x,y,.79,dx+.08,.082,1.39))
      }else{
        const y=sill(m,origin,x,dx)
        if(k===6)doors(m,x,y,.13,dx-.25,3)
        else ribbon(m,x,y+1.61,dx-.4,2.23,3)
      }
    })
    if(i===7){
      m.box(ivory,-4,3.78,1.08,8.3,.32,2.42)
      m.box(green,-4,4.19,2.17,8,.68,.32)
      m.lit(()=>sign(m,ivory,'DOM ZDRAVLJA',-4,4.01,2.36,.38))
      m.lit(()=>sign(m,ivory,'TILIA',w*.35,3.28,.25,.46))
    }
  }))
}
