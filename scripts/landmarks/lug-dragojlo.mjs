import {pi,range} from './kit.mjs'
import {site} from './zemun-kit.mjs'
import {plot} from './east-plots.mjs'
import {rail} from './hram-kit.mjs'
import {doors,edge,paving,steps} from './istok-kit.mjs'
import {ribbon} from './ustanicka-kit.mjs'
import {sign} from './lettering.mjs'
import {house,fence} from './lug-kit.mjs'

const anchor=[5900,3792],blue=0x275586,steel=0x426389
// Way 291963618. Keep the steelwork over the boulevard above the
// vehicle envelope. The two stair flights meet different ground levels.
function crossing(m){
  site(m,anchor).local(5854.75,3794.095,.695,g=>{
    const y=g(0)+5.89
    m.box(steel,0,y-.23,0,2.17,.46,21.72)
    for(const s of [-1,1]){
      m.at(s*1.01,y,0,pi/2,()=>rail(m,0,0,0,21.68,1.23,blue))
      const z=s*9.91
      for(const u of [-.89,.89]){
        const h=g(u,z)-.23
        m.box(blue,u,(y+h)/2,z,.24,y-h,.24)
        m.rod(steel,[u,y-1.92,z],[u,y-.34,z-2.22*s],.099,5)
      }
      const n=32,run=9.33,foot=g(run+1,z)+.04
      for(let i=0;i<n;i++){
        const x=1+(i+.5)*run/n,h=y-(y-foot)*(i+1)/n
        m.box(i%2?steel:0x717e84,x,h-.055,z,run/n+.016,.11,1.92)
        if(m.near)for(const u of [-.94,.94])m.box(blue,x,h+.55,z+u,.05,1.37,.05)
      }
      for(const u of [-.96,.96])for(const h of [-.17,.44,1.12])
        m.rod(blue,[1,y+h,z+u],[1+run,foot+h,z+u],h<0?.144:.047,6)
    }
  })
}

function wing(m,id,floors){
  const {plan,low,high}=plot(anchor,id),top=1+3.69*floors
  m.plan(0xe6d7ac,plan,low-.86,top,0x82796b)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0x735548,0,top,.09,w+.18,.27,.27,'bd')
    if(w<3)return
    const entrance=floors===3&&i===9
    m.box(0x938779,0,.11,.044,w,1.76,.117,'bd')
    const count=Math.max(1,Math.floor(w/3.43)),pitch=w/count
    for(let j=0;j<floors;j++){
      if(!j&&entrance){
        doors(m,0,.87,0,4.89,4,blue)
        m.box(blue,0,3.92,1.37,w+.45,.29,3.07)
        m.box(0x324465,0,4.38,.084,w-.13,.73,.15)
        if(m.near)sign(m,0xfaf5eb,'ОШ ДРАГОЈЛО ДУДИЋ',0,4.22,.18,.315,.143,0,.98)
        steps(m,anchor,6.14,.88,3.35)
        continue
      }
      range(count,(-w+pitch)/2,(w-pitch)/2,x=>{
        const y=2.92+3.69*j
        if(!j&&high>1.98&&i<7)return
        ribbon(m,x,y,pitch*.814,2.1,3,0xf2efe4)
        m.box(0xc7c1ad,x,y-1.103,.094,pitch*.857,.12,.26,'bd')
      })
    }
  }))
}
export default function dragojlo(m){
  wing(m,423624223,3)
  wing(m,1247685652,2)
  crossing(m)
  site(m,anchor).local(5882,3790,.696,g=>{
    paving(m,anchor,0,0,45,4)
    steps(m,anchor,4.65,g(0,2)+.12,12.6,2,0,2)
    for(const s of [-1,1])m.rod(0xb2a68c,[s*2.39,g(0,2)+.2,2],[s*2.39,g(0,14.6)+.12,14.6],.19,4)
  })
  fence(m,anchor,[5871,3795],[5875,3798],0x386748,.85,.14)
  fence(m,anchor,[5881,3803],[5912,3829],0x994335,1.67,.33)
  house(m,anchor,422864129,1,2,0xd7bfac)
  house(m,anchor,422864130,1,1,0xd7bc91,'PEKARA')
  house(m,anchor,422864135,1,1,0xe8d9cb,'KIOSK')
  house(m,anchor,422864136,1,3,0xc88868)
}
