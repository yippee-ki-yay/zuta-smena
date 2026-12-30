// The north approach to the tram stop at Šumarski fakultet.
import {range} from './kit.mjs'
import {edge} from './istok-kit.mjs'
import {ribbon,entrance} from './banovo-kit.mjs'
import {plot,block,flats,sill,stone,ivory,steel} from './poz-kit.mjs'
const origin=[-3100,3034],slate=0x534a4a
function turret(m){
  m.at(19,-.5,-15.9,0,()=>{
    m.lathe(ivory,0,0,0,[[0,3.03],[1.43,3.34],[1.43,13.26],[1.63,13.48],[1.63,13.74],[1.27,13.81]],24)
    m.lathe(slate,0,0,0,[[1.36,13.81],[1.43,14.42],[1.31,15.28],[.89,16.09],[.32,16.57],[0,16.68]],24)
    m.rod(slate,[0,16.44,0],[0,17.86,0],.168,8,.016)
    m.radial(8,1.44,0,()=>{
      for(const y of [5.58,10.65]){
        m.wall(0x665a4b,0,y+.87,0,.51,1.74)
        m.archFill(0x484439,0,y+1.74,.025,.255,.35,8)
        m.reflect(()=>m.wall(0x465362,0,y+.85,.024,.38,1.61))
      }
    })
  })
}
export default function sumarski(m){
  block(m,origin,727119007,9,0xb77960,4,[['NON STOP FITNESS',steel,0xffc835],['JAVA',0x604539]], [4,9])
  block(m,origin,1214032063,6,0xb58a7e,0)
  for(const id of [404312589,404312590,404312591]){
    const {plan,low}=plot(origin,id),parish=id===404312589,nave=id===404312590,top=parish?10.24:nave?11.81:10.87
    const plinth=parish?2.98:2.35
    m.plan(0x726e64,plan,low-.71,plinth)
    m.plan(ivory,plan,plinth,top,0x786963)
    plan.forEach((_,i)=>edge(m,plan,i,w=>{
      if(w<4)return
      m.box(stone,0,top,.21,w+.44,.24,.63)
      if(parish){
        const n=Math.ceil(w/4.2)
        range(n,-w*.39,w*.39,x=>{
          m.archFill(0x514c45,x,5.38,.06,.76,.79,11)
          ribbon(m,0x505b5b,x,4.52,.081,1.52,1.76,2,stone)
          ribbon(m,0x455662,x,8.28,.072,1.54,2.21,2,stone)
        })
        if(i===0)entrance(m,0,sill(m,origin,0,2.88),.06,2.63,2.79)
      }else{
        const n=Math.ceil(w/3.1)
        range(n,-w*.411,w*.411,(x,j)=>{
          m.rod(stone,[x,top-1.86,.02],[x,top-1.86,.17],.45,12,.45,true)
          m.rod(steel,[x,top-1.86,.18],[x,top-1.86,.23],.34,12,.34,true)
          if(j%2||nave)ribbon(m,0x545957,x,top-5.39,.081,.85,2.99,1,stone)
        })
        m.box(stone,0,top-3.27,.03,w,.18,.29)
        if(nave&&i===2){
          entrance(m,0,sill(m,origin,0,2.06),.16,2.06,2.44)
          m.box(slate,0,top+.97,0,.099,2.28,.13)
          m.box(slate,0,top+1.39,0,1.19,.1,.13)
        }
      }
    }))
  }
  turret(m)
  const {plan,high,low}=plot(origin,404312592)
  m.plan(0xe0c79e,plan,low-.9,high+17.41,0x9f5846)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(w>4)flats(m,w,high+2.4,5,{balcony:i===0||i===2})
    m.box(ivory,0,high+17.4,.19,w+.21,.29,.55)
  }))
}
