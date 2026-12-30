// Blue mirror wall between the two precast towers. Black fins, a folded
// parapet and a bank of small shopfronts under the projecting upper floor.
import {range} from './kit.mjs'
import {edge,paving} from './istok-kit.mjs'
import {ribbon} from './ustanicka-kit.mjs'
import {plot,block,row,shops,steel,red,ivory,green} from './poz-kit.mjs'
const origin=[-3597,3639]
function glass(m){
  const {plan,low}=plot(origin,330354380)
  m.plan(0x767472,plan,low-.84,12.69,0x535359)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===0){
      shops(m,origin,w,[['PONCHO',red,ivory,0x352c2a],['FOTO DISKONT',steel],['DR MAX',green],['COLLINA',0x3b3534,ivory,steel]],1.91)
      m.box(steel,0,3.44,.79,w,.62,1.76)
      const n=22,dx=w/n
      range(n,-(w-dx)/2,(w-dx)/2,(x,j)=>{
        const top=13.33-.091*Math.abs(x+3.35)
        for(let k=0;k<2;k++){
          const a=k===0?3.76:7.95,b=k===0?7.95:top
          m.reflect(()=>m.wall(m.shade(0x466783,.099),x,(a+b)/2,1.45,dx-.038,b-a-.056))
        }
        m.box(steel,x,top,1.19,dx+.042,.34,.84)
        if(m.near&&j%3===1)m.box(steel,x,7.73,1.53,.18,7.94,.37)
      })
      for(const s of [-1,1])m.box(steel,s*(w/2-.07),7.5,.69,.21,7.68,1.59)
      m.box(0x3b4249,0,7.94,1.46,w,.14,.14)
      if(m.near)paving(m,origin,0,2.13,w,3.91,0xb6afa6)
    }else for(let j=0;j<2;j++)ribbon(m,0,5.75+j*3.72,w-.52,2.03,Math.round(w/1.42))
  }))
}
export default function jugo(m){
  block(m,origin,38966797,9,0xb9a88d,0,[['MTS',red],['PEKARA',0xaa4538]], [1,3])
  glass(m)
  block(m,origin,404201489,9,0xaaa18e,0,[],[1,3])
  row(m,origin,404201490,0,[['APOTEKA',green]],4.05)
  const {plan,low}=plot(origin,330354780)
  m.plan(0xc8bfae,plan,low-.72,10.58,0x877c70)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0xe1dbce,0,10.42,.34,w+1.36,.48,1.15)
    range(11,-w*.43,w*.43,x=>ribbon(m,x,7.43,1.34,3.15,2))
    if(i===0){
      shops(m,origin,w,[['POŠTANSKA',0x224d89],['EDB',steel],['MOZZART',0x172a52,0xffc731]])
      m.box(steel,0,5.12,.66,w,.42,1.47)
    }
  }))
  block(m,origin,38966799,8,0xb4ab95,0,[],[1,3])
}
