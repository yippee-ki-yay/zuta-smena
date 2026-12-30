// Factory frontage and the railway retaining wall on Patrijarha Dimitrija.
import {range} from './kit.mjs'
import {site} from './zemun-kit.mjs'
import {edge,doors,level} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {block,offices,steel,white} from './rak-kit.mjs'

const anchor=[-1123,6725],ash=0xbeb6a6,iron=0x644030
function mill(m){
  const plan=block(m,anchor,392129133,10.3,0xaaa292,0x8f8e84)
  // Long roof lights over the workshop behind the administrative strip.
  edge(m,plan,0,w=>{
    for(let i=0;i<11;i++){
      const x=(i-5)*11.4
      m.finish('sheet',()=>m.box(0x777c79,x,10.55,-36,5.81,.57,35))
      m.box(0xc2bcb0,x,10.97,-36,5.42,.53,34.76)
    }
    const extent=w*.84
    m.at(-w/2+extent/2,0,0,0,()=>{
      m.box(0xd4c8b0,0,8.37,.09,extent,14.39,.34,'bd')
      m.box(0xc8bba5,0,12.74,-6.73,extent,5.74,13.54)
      m.box(0x68655d,0,15.64,-6.73,extent+.35,.24,14.12)
      const dx=extent/24
      range(24,(dx-extent)/2,(extent-dx)/2,(x,i)=>{
        const tower=i===1||i===11||i===22
        if(tower){
          m.box(0xc4ae90,x,7.71,.92,dx+.69,17.94,1.92,'bd')
          m.box(steel,x,16.69,.88,dx+.92,.21,2.33)
        }
        m.at(x,0,tower?1.92:.27,0,()=>{
          for(let j=0;j<4;j++){
            const y=3.07+3.42*j
            if(!j&&tower)doors(m,0,level(m,anchor,0)+.21,0,3.58,4,iron)
            else {
              ribbon(m,0,y,tower?2.53:3.52,1.86,3,white)
              m.box(ash,0,y-1,.094,3.76,.118,.26,'bd')
              if(m.near&&(i+2*j)%13===0)condenser(m,1.23,y-1.38)
            }
          }
        })
        if(m.near&&!tower)m.box(0xafa899,x+dx/2,7.95,.297,.124,15.19,.17)
      })
    })
    m.box(0x85827b,0,.52,.37,w,1.94,.52)
    m.box(steel,0,1.55,.34,w,.17,.68)
  })
  for(const i of [1,2,3,4,5])edge(m,plan,i,w=>{
    const n=Math.round(w/5.6)
    range(n,2.8-w/2,w/2-2.8,x=>{
      ribbon(m,x,7.36,4.49,2.23,5,steel)
      m.box(ash,x-2.33,5,.09,.34,10.56,.39)
    })
  })
  const shed=block(m,anchor,392129130,9.92,0xb3a795)
  shed.forEach((_,i)=>edge(m,shed,i,w=>{
    m.box(steel,0,9.91,.07,w+.22,.28,.29)
    range(Math.floor(w/5.86),3-w/2,w/2-3,(x,k)=>{
      ribbon(m,x,7.33,4.98,2.46,6,steel)
      if(i===0||i===5){
        if(k%3===0){
          m.finish('sheet',()=>m.box(0x6e7875,x,2.33,.063,4.62,5.69,.18,'bd'))
          if(m.near)range(13,.25,4.91,y=>m.wall(steel,x,y,.173,4.58,.047))
        }else ribbon(m,x,3.12,4.52,2.42,5,iron)
      }
    })
  }))
  offices(m,anchor,block(m,anchor,391990602,13.23,0xe5d7c1),13.23,4)
}

function embankment(m){
  // Local x follows the straight section of the road. Individual
  // deck joints follow the grade, with a lower parapet at either end.
  site(m,anchor).local(-1122.3,6622.3,Math.atan2(164.6,-72.2),g=>{
    const h=x=>g(x,5.67)+Math.min(2.19,.032*x+.42,.034*(221-x)+.31)
    const track=(x,z,dy=0)=>[x,h(x)+dy,z]
    for(let i=0;i<55;i++){
      const x=4*i,y=h(x+2)
      m.box(m.shade(0x978f80,.074),x+2,y-2.37,9.07,4.003,4.75,7.38,'d')
      m.box(0xc3b7a6,x+2,y+.02,5.58,4.01,.19,.57)
      m.finish('asphalt',()=>m.box(0x9b998f,x+2,y+.146,9.52,4,.31,7.36,'d'))
      for(const t of [.37,.96])m.rod(iron,track(x,5.55,t),track(x+4,5.55,t),.058,5)
      if(!m.near)continue
      for(const k of [x,x+2])m.rod(iron,track(k,5.55,.07),track(k,5.55,.96),.042,5)
      for(const z of [8.24,9.68,11.54,12.98])m.rod(steel,track(x,z,.47),track(x+4,z,.47),.076,5)
      for(const k of [.36,1.18,2,2.82,3.64])m.box(0x716251,x+k,y+.325,10.57,.191,.128,6.16)
    }
    range(7,2,218,(x,i)=>{
      const y=h(x)
      for(const t of [-.19,.19])m.box(steel,x+t,y+3.99,6.56,.089,8.36,.16)
      if(m.near)range(13,.3,7.92,t=>m.box(steel,x,y+t,6.56,.39,.059,.12))
      m.rod(steel,[x,y+7.01,6.55],[x,y+7.01,12.66],.073,6)
      m.rod(steel,[x,y+5.69,6.55],[x,y+7.01,9.89],.064,5)
      if(!i)return
      for(const z of [8.94,12.23])for(const t of [6.11,7.04]){
        m.rod(steel,track(x-36,z,t),track(x,z,t),.023,4)
        if(m.near&&t===6.11)m.rod(steel,track(x,z,t),track(x,z,7.04),.027,4)
      }
    })
  })
}
export default function industrija(m){
  mill(m)
  embankment(m)
}
