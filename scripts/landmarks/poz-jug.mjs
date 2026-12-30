// At the Trebevićka approach the red brick block ends in a tall open
// balcony stack. The opposing slab is pale, with a terracotta stair panel.
import {range} from './kit.mjs'
import {edge,doors} from './istok-kit.mjs'
import {corners,plot,flats,sill,ivory,steel} from './poz-kit.mjs'
const origin=[-3630,4150],brick=0x9e4c36
export default function jug(m){
  for(const [id,east] of [[404569368,true],[208733691,false]]){
    const {plan,high,low}=plot(origin,id),base=high+2.83,n=east?7:5,top=base+n*2.93
    if(east)plan.splice(2,2,...corners(origin,'south'))
    m.plan(east?brick:0xd5c9b4,plan,low-.89,top,0x756856)
    plan.forEach((_,i)=>edge(m,plan,i,w=>{
      if(w<4)return
      if((east&&i===12)||(!east&&i===6)){
        m.box(brick,0,(top+low)/2,.23,w,top-low,.54)
        if(east){
          m.box(0x4c3e34,0,base+10,.68,8.11,20.5,.98)
          for(let j=0;j<n;j++){
            const y=base+j*2.93
            m.box(ivory,0,y,1.18,8.5,.23,2.62)
            range(5,.39,1.21,t=>m.wall(steel,0,y+t,2.56,8.13,.053))
          }
          for(const x of [-4,0,4])m.box(ivory,x,base+10.42,2.53,.34,21.39,.38)
          for(const x of [-2,2])m.box(0x59554d,x,top+.37,1.48,4.3,.43,3.17)
        }else{
          flats(m,w*.51,base,n)
          m.box(ivory,0,top+.72,.23,w,1.32,.73)
        }
      }else flats(m,w,base,n,{balcony:true,paint:east?0xa98474:ivory})
      if(w>15)doors(m,0,sill(m,origin,0,3),.08,2.82,3)
      m.box(steel,0,top,.19,w,.3,.6)
    }))
  }
}
