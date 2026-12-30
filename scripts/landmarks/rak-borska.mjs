import {range,pi} from './kit.mjs'
import {edge,paving,steps,level,doors} from './istok-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {crates,heaps} from './pijaca-kit.mjs'
import {sign} from './lettering.mjs'
import {block,sill,steel,white} from './rak-kit.mjs'
import {power} from './lug-kit.mjs'

const anchor=[-395,6355],green=0x287959,yellow=0xffc025
const row=[
  [392101344,'РИБАРНИЦА',0x314975,0xe3dbcd],
  [391916141,'TRAFIKA',0x314568,0xc9b290],
  [391913899,'HOMER',0xb52c28,0xefcb95],
  [392150933,'ЛЕСКОВАЧКИ',0x472f22,0xbda18a],
  [391916924,'APOTEKA',green,0xe7bb84],
]
// Raised shop thresholds and the shared pavement descend towards Vukasovićeva.
function kiosks(m){
  for(const [id,name,band,col] of row){
    const pharmacy=name==='APOTEKA',grill=name==='HOMER'
    const plan=block(m,anchor,id,5.26,col)
    edge(m,plan,0,w=>{
      const y=sill(m,anchor,w)+.38
      steps(m,anchor,w,y,2.42,1.59)
      m.at(0,y,0,0,()=>shop(m,0,w-.13,'',band,3.01))
      m.box(steel,0,5.2,.98,w+.18,.19,2.41)
      m.box(band,0,5.53,2.05,w-.12,.94,.36)
      m.box(steel,0,5.08,1.02,w,.15,2.29)
      if(!m.near)return
      m.lit(()=>sign(m,white,name,0,5.32,2.249,Math.min(.47,(w-.33)/name.length),.165,0,1.01))
      if(pharmacy){
        for(const a of [0,pi/2]){
          m.at(w*.31,6.64,2.07,a,()=>{
            for(const [b,h] of [[.36,1.39],[1.39,.36]])m.lit(()=>m.box(green,0,0,0,b,h,.133))
          })
        }
      }else if(grill){
        m.drum(yellow,.09,y+1,1.38,.093,1.76,7)
        m.drum(yellow,.09,y+1.18,1.38,.51,.087,14)
        for(const s of [-1,1]){
          m.drum(yellow,s*.73,y+.44,1.31,.051,.93,6)
          m.drum(yellow,s*.73,y+.94,1.31,.255,.1,10)
          m.box(0xaf7451,s*3.36,y+.29,1.24,.96,.58,.71)
          m.ball(0x627634,s*3.36,y+1.06,1.24,.47,.94,.44,8,5)
        }
      }else if(id===391916141){
        m.finish('shelves',()=>m.box(0xc28456,1.88,y+.87,.42,1.32,1.68,.47))
      }else if(id===392150933){
        m.box(band,0,4.91,2.08,3.83,.47,.31)
        sign(m,white,'СКАРА',0,4.78,2.26,.282)
      }
    })
  }
  // Small market footprint between the fish shop and the newsstand.
  m.at(29.32,0,4.5,.295,()=>{
    paving(m,anchor,0,0,7.73,8.31)
    for(const s of [-1,1])m.at(0,0,s*2.35,s===1?pi:0,()=>{
      m.finish('canvas',()=>m.box(0xe9e1c8,0,4.17,0,7.56,.18,2.62))
      for(const x of [-3.58,0,3.58])m.box(green,x,2.62,0,.1,3.45,.1)
      for(const x of [-1.84,1.84]){
        const y=level(m,anchor,x)
        m.box(0x568470,x,y+.35,0,3.51,1.18,1.36)
        if(m.near)m.at(x,0,0,0,()=>heaps(m,x>0?2:1,0,y+.958))
      }
    })
  })
  power(m,anchor,[[-362,6344],[-372,6374],[-382,6396]])
}

function maxi(m){
  const plan=block(m,anchor,284596433,4.38,0x9d9990)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0x464343,0,4,.042,w+.24,1,.26)
    if(i===1||i===0)return
    const n=i===3?3:2,dx=w/n
    range(n,(dx-w)/2,(w-dx)/2,(x,k)=>m.at(x,0,0,0,()=>{
      const y=sill(m,anchor,dx)
      m.at(0,y,0,0,()=>shop(m,0,dx-.11,'',0x696a67,3.8-y))
      if(m.near&&k===1)m.finish('shelves',()=>m.wall(0xd6cbb1,0,y+1.2,.149,dx*.795,1.87))
      if(k)return
      m.box(0xc83230,0,4.03,.264,4.93,1.32,.37)
      if(m.near)m.lit(()=>sign(m,white,'MAXI',0,3.57,.472,.86,.21,.11))
      if(i===4)doors(m,0,y,.32,4.81,4,steel)
    }))
  }))
  const grill=block(m,anchor,391916137,3.54,0xe6e1cc)
  edge(m,grill,2,w=>{
    const y=sill(m,anchor,w)
    m.at(0,y,0,0,()=>shop(m,0,w-.09,'TRI BRATA',0x216548,3.44-y))
    m.box(0x2b6b4c,0,3.31,.73,w+.13,.188,1.78)
    if(m.near)m.at(-2.72,0,0,0,()=>crates(m,1.72,y,1.13))
  })
}
export default function borska(m){
  kiosks(m)
  maxi(m)
}
