import {range} from './kit.mjs'
import {edge} from './istok-kit.mjs'
import {ribbon} from './banovo-kit.mjs'
import {plot,shops,row,block,flats,steel,ivory,red,green} from './poz-kit.mjs'
const origin=[-3643,3834]
function city(m){
  const {plan,low}=plot(origin,330354831)
  m.plan(0xb5826e,plan,low-.91,23.28,0x70645d)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===2){
      flats(m,w,5.14,6)
      return
    }
    if(i===0)shops(m,origin,w,[['CITY HALL',steel],['SAC',red],['JOVANOVIC',0x5a3b39]])
    // Narrow mirrored columns flank the wide central strip. The arched
    // overhang on the south end faces the trams from the Roda junction.
    const n=i===0?3:1,span=w/n
    range(n,(span-w)/2,(w-span)/2,(x)=>{
      const d=i===3?1.48:.51
      for(let j=0;j<6;j++){
        const y=5.72+j*3.14
        for(const t of [-1,0,1]){
          const u=x+t*span*.359,b=t?span*.116:span*.35
          const z=t?.1:d
          m.box(0x495152,u,y,z*.5,b,3.16,z)
          ribbon(m,0x49677b,u,y,z+.025,b,3.09,t?1:3,steel,.74)
        }
        if(m.near)m.wall(0x885e55,x,y+1.54,.042,span,.045)
      }
      if(i===3)range(11,-.44,.44,t=>{
        const z=2.21-6*t*t
        m.box(0x674d40,x+t*span,23.22,z/2,span*.09,.69,z)
      })
      else m.box(0x745344,x,23.19,.48,span,.49,1.23)
    })
  }))
}
export default function kijevska(m){
  row(m,origin,330354832,0,[['DIOPTA',steel]],6.72)
  city(m)
  block(m,origin,330355058,9,0xaca395,0,[['DUKI DASO',steel],['DEUS',0x343441]], [1,3])
  row(m,origin,330355057,0,[['PRIMA',green],['BALKAN BET',0x2e3645,0xffcd49],['YU SORBON',red]],8.78)
  row(m,origin,330355059,0,[['PLANIKA',steel]],6.37)
  block(m,origin,330355060,9,0xb3a58a,0,[['LUKA',0x372e2b],['TWO GUYS',red]], [1,3])
  row(m,origin,330355274,2,[['LILLY',0x1477a4],['',steel]],4.19)
  row(m,origin,330355272,2,[['A1',red],['POLY COFFEE',steel,ivory,steel],['LULU',green]],7.66,ivory)
}
