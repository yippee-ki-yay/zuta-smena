import {range} from './kit.mjs'
import {plot} from './east-plots.mjs'
import {doors,edge,paving,level,steps} from './istok-kit.mjs'
import {ribbon,condenser} from './ustanicka-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {house,power} from './lug-kit.mjs'
import {sign} from './lettering.mjs'

const anchor=[7790,4955],stone=0x787575,cream=0xe7e3d6,red=0xbf1f2b
function curtain(m,x,w,y){
  const n=Math.ceil(w/1.86)
  m.box(0x292c31,x,y+5.87,.071,w,5.53,.126,'bd')
  for(let j=0;j<4;j++){
    const h=y+3.84+j*1.36
    range(n,x-w/2+w/(2*n),x+w/2-w/(2*n),u=>{
      m.reflect(()=>m.wall(m.shade(0x33424d,.14),u,h,.154,w/n-.034,1.32))
    })
    m.box(cream,x,h-.67,.177,w,.057,.058,'bd')
  }
}
function clinic(m){
  const {plan,low}=plot(anchor,294191305)
  const y=-.49,top=y+12.28
  m.plan(cream,plan,low-.9,top,0x777878)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0x716f6b,0,top,.087,w+.24,.24,.276,'bd')
    m.box(stone,0,(y+low+2.55)/2,.039,w,y+4.55-low,.105,'bd')
    if(w<3)return
    const n=Math.floor(w/3.27)
    range(n,1.76-w/2,w/2-1.76,(x,k)=>{
      for(const h of [1.64,4.61,7.14,10.52]){
        if((i===0||i===3)&&h<9)continue
        if(h===1.64&&i===2)continue
        ribbon(m,x,h+y,1.61,1.51,2,0xf0efeb)
      }
      if(m.near&&k%4===1)condenser(m,x-.42,y+9.25)
    })
    if(i===0||i===3)curtain(m,0,w,y)
    if(i===0){
      for(const x of [-3.99,-1.32,1.32,3.99])ribbon(m,x,y+1.72,1.35,1.44,2)
      paving(m,anchor,0,2.17,w,4.41)
    }
    if(i!==3)return
    paving(m,anchor,0,3.44,14,7.2)
    doors(m,0,y,.09,6.84,6,0x464746,3.1)
    steps(m,anchor,7.32,y,4.29,2.37)
    for(const s of [-1,1])m.box(red,s*3.72,y+2.37,.31,.51,4.86,.74)
    m.box(red,0,y+4.41,.31,7.74,.91,.74)
    if(m.near)sign(m,0xffffff,'ДОМ ЗДРАВЉА',0,y+4.17,.702,.444,.152)
    m.box(0xb8b7b3,0,y+3.4,2.56,9.23,.26,5.29)
    for(const s of [-1,1])m.box(0x838084,s*4.37,y+1.37,4.83,.114,4.17,.114)
    m.lit(()=>range(4,-3,3,x=>m.drum(0xffeed4,x,y+3.26,2.7,.164,.042,8)))
  }))
}
function aman(m){
  const {plan,low,high}=plot(anchor,438396945)
  const top=high+10.4
  m.plan(0xd9c6ac,plan,low-.72,top,0x786d64)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    m.box(0x84503e,0,top,.077,w+.22,.32,.245)
    for(const y of [top-1.77,top-4.81])
      range(6,2-w/2,w/2-2,x=>ribbon(m,x,y,2.33,1.62,3))
    const foot=Math.max(level(m,anchor,-w/2),level(m,anchor,w/2))+.08
    if(i!==0&&i!==3)return
    m.at(0,foot,0,0,()=>shop(m,0,w-.2,'',0x24518d,top-foot-7.21))
    m.box(0x2a5389,0,top-6.99,.25,w+.05,1.57,.52)
    m.box(0xe2bb41,0,top-7.77,.26,w+.05,.12,.55)
    if(m.near)m.lit(()=>sign(m,0xfffbeb,'АМАН',0,top-7.53,.544,1.05,.18))
    doors(m,0,foot,.24,5.3)
  }))
}
export default function petra(m){
  clinic(m)
  aman(m)
  house(m,anchor,1245513895,2,2,0xe6c7a9)
  house(m,anchor,438127218,2,2,0xe7d7bb)
  house(m,anchor,438396944,2,2,0xd3a486)
  power(m,anchor,[[7762,4933],[7782,4930],[7799.9,4925]])
}
