// The white corner opposite the park has wraparound bands and a tall
// vertical stair window between the two projecting wings.
import {edge,level} from './istok-kit.mjs'
import {range} from './kit.mjs'
import {ribbon} from './banovo-kit.mjs'
import {corners,plot,block,row,flats,shops,ivory,steel} from './poz-kit.mjs'
const origin=[-3472,3340]
export default function park(m){
  const {plan,low}=plot(origin,404523588)
  plan.splice(9,2,...corners(origin,'park'))
  m.plan(0xdcd5c6,plan,low-.81,21.23,0x8b857d)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w<3)return
    if(i===5){
      ribbon(m,0x414c53,0,11.26,.08,w-.29,19.45,7)
      range(7,2.72,20.66,y=>m.box(ivory,0,y,.72,w,.16,1.63))
    }else{
      const wrap=[2,3,7,8].includes(i)
      flats(m,w,4.16,6,{band:wrap,step:2.79,paint:ivory})
      m.box(ivory,0,21.16,.44,w+.85,.28,1.21)
      if(wrap)shops(m,origin,w,[[i===8?'VIGO':'',steel]])
      if(i===8&&m.near){
        // Colour panels along the shop plinth.
        range(15,-w*.46,w*.46,(x,j)=>{
          const y=level(m,origin,x,.4)+.28
          m.tri([0x377f8c,0x9f4679,0xa4a049,0x524683][j%4],[x-.64,y,.37],[x+.63,y,.37],[x+.32,y+1+j%3*.38,.37])
        })
      }
    }
  }))
  row(m,origin,404524766,4,[['STREET WEAR',steel],['INTERMEZZO',0x724535]],6.55)
  row(m,origin,404524767,2,[['KAFETERIJA',0x353131,ivory,steel]],4.05)
  row(m,origin,989682653,2,[['AIK BANKA',0x275050]],6.82)
  block(m,origin,404524768,15,0xb6aa95,2,[],[1,2,3])
}
