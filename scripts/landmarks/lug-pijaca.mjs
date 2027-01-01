import {range} from './kit.mjs'
import {plot} from './east-plots.mjs'
import {edge,paving,level,doors} from './istok-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {site} from './zemun-kit.mjs'
import {heaps,flowers,parasol} from './pijaca-kit.mjs'
import {sign} from './lettering.mjs'
import {ribbon} from './ustanicka-kit.mjs'
import {house,power} from './lug-kit.mjs'

const anchor=[7462,5103],steel=0x44524f,white=0xf2eee2,red=0xc52e2f
function market(m){
  // The 46 m strip follows Kopaonička. The service lane to Maxi runs
  // down its east edge. Leave two aisles and a break across the middle.
  site(m,anchor).local(7446.21,5082.49,1.274,g=>{
    m.finish('slabs',()=>paving(m,anchor,22.74,-5.62,45.4,11.6,0xa9a7a1,.064))
    for(const [z,n] of [[-1.54,13],[-5.51,12],[-9.47,13]]){
      for(let i=0;i<n;i++){
        const x=2.81+i*3.04+(i>=6?3.01:0),seed=i+Math.round(-z)
        m.at(x,g(x,z)+.06,z,0,()=>{
          m.box(0x637972,0,.39,0,2.78,.94,1.05,'d')
          m.box(0xafb9b6,0,.92,0,2.94,.109,1.25)
          if(m.near){
            for(const s of [-1,1]){
              m.box(steel,s*1.37,1.62,0,.071,1.67,.074)
              for(const t of [-1,1])m.rod(steel,[s*1.37,2,0],[s*1.37,2.37,t*.78],.033,5)
              m.box(steel,0,.81,s*.546,2.75,.11,.051)
            }
            if(seed%8===0)m.at(-1.42,0,0,0,()=>flowers(m,2.74,.97,0))
            else if(seed%7!==0)heaps(m,seed,0,.995)
          }
          if(z===-1.54&&i%3===0){
            parasol(m,{at:(u,v)=>[u,v],level:()=>0},0,0,seed%2?0xd6a569:0xe2c196,1.57)
          }else{
            m.finish('sheet',()=>m.box(seed%3?0xe6e1ce:0xabbcba,0,2.46,0,3,.099,1.93))
            m.box(0x376157,0,2.36,0,2.96,.154,1.98)
          }
        })
      }
    }
  })
}
function maxi(m){
  const {plan,low,high}=plot(anchor,438200017)
  const top=high+5.44
  m.plan(0xc4c3c1,plan,low-1,top,0xa9a8a5)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0x787777,0,top,.047,w+.135,.149,.224)
    m.box(red,0,top-2.32,.071,w,.54,.144,'bd')
    if(m.near)range(Math.round(w/1.42),.24-w/2,w/2-.24,x=>m.wall(0xa4a5a7,x,top-1.12,.026,.026,2.09))
    if(i===1)return
    const y=Math.max(level(m,anchor,-w/2),level(m,anchor,w/2))+.075
    m.at(0,y,0,0,()=>shop(m,0,w-.21,'',0xa4a7a6,top-y-2.63))
    if(i===2)return
    const x=i===3?-w*.24:0
    doors(m,x,y,.29,5.84,4,0xadada5,3.05)
    m.box(0x9f9fa0,x,top-2.64,1.41,8.94,.245,3.24)
    m.box(red,x,top-1.28,.287,7.8,2.45,.57)
    if(m.near){
      m.lit(()=>sign(m,white,'MAXI',x,top-1.91,.594,1.32,.19,.137))
      m.wall(0x568737,x-.2,top-2.13,.603,5.54,.145)
      for(const s of [-1,1])m.box(0x848482,x+s*4.19,(y+top-2.8)/2,2.73,.157,top-2.39-y,.169)
    }
  }))
}
function sumadija(m){
  const {plan,low,high}=plot(anchor,1316498513)
  m.plan(0xd1c1ac,plan,low-.75,high+8.22,0x655750)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    const g=Math.max(level(m,anchor,-w/2),level(m,anchor,w/2))+.09
    const n=Math.floor(w/3.57)
    for(const h of [5.83,8.87])range(n,1.93-w/2,w/2-1.93,x=>ribbon(m,x,h+1.12,1.24,1.68,2))
    m.box(0x453c39,0,(low+4.85)/2,.04,w,5.12-low,.088,'bd')
    if(i!==0&&i!==5&&i!==1)return
    for(const s of [-1,1]){
      const x=s*w*.235
      doors(m,x,g,.11,w*.396,4,0x393939,2.97)
      if(m.near){
        m.wall(0x3c6737,x,g+2.28,.37,w*.381,.47)
        sign(m,white,'МАРКЕТ',x,g+2.14,.391,.25)
      }
    }
    m.box(0xcab9a6,0,5.29,.146,w,1.58,.292,'bd')
    if(m.near)sign(m,0xad3129,'ШУМАДИЈА МАРКЕТ',0,4.92,.34,.68,.164,0,1.045)
  }))
}
export default function pijaca(m){
  market(m)
  maxi(m)
  sumadija(m)
  house(m,anchor,438210620,1,2,0xd7bc9c)
  house(m,anchor,438210622,1,3,0xb96c4a,'',true)
  house(m,anchor,438210623,1,2,0xe6d2af,'PEKARA')
  house(m,anchor,438210625,1,2,0xf2dbc1,'MESARA')
  house(m,anchor,438200011,2,2,0xe3d2c3,'KAFE')
  power(m,anchor,[[7438.1,5083.2],[7444,5109],[7454,5141],[7463,5172]])
}
