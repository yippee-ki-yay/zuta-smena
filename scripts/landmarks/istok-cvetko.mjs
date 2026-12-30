// Pijaca Zvezdara. Street edge of the two commercial plots, and the
// covered produce yard at their eastern end. The aisles stay open.
import {pi,cos,sin,range,tint} from './kit.mjs'
import {plot} from './east-plots.mjs'
import {edge,level,paving} from './istok-kit.mjs'
import {shop} from './zemun-centre-kit.mjs'
import {heaps,flowers,parasol} from './pijaca-kit.mjs'
import {sign} from './lettering.mjs'
import {up,place} from './monument-kit.mjs'
const site=[3598,1852],cream=0xebe5d7,metal=0xb4b1a9,green=0x428043,iron=0x48524a
const bands=[0x6d2d23,0x37563e,0x686053,0x9c4333,0x827146,0x304243]
function frontage(m,w,names,seed){
  const step=w/names.length
  m.box(0x6a5b50,0,3.913,.17,w+.09,.199,.613,'b')
  for(let j=0;j<names.length;j++){
    const x=(j+.5)*step-w/2,c=bands[(j+seed)%bands.length]
    m.at(x,0,0,0,()=>{
      const y=Math.max(level(m,site,-step/2),level(m,site,step/2))+.054
      m.at(0,y,0,0,()=>shop(m,0,step-.21,names[j],c,3.58-y))
      m.box(0xbdb4a6,step/2-.109,1.517,.041,.23,4.64,.379,'bd')
      if((j+seed)%3===1){
        const awning=[[-step*.461,2.914,.27],[step*.461,2.914,.27],[step*.461,2.531,1.529],[-step*.461,2.531,1.529]]
        m.finish('canvas',()=>{up(m,c,...awning);m.face(tint(c,.72),...awning)})
        m.box(c,0,2.421,1.524,step*.922,.236,.074)
        if(m.near)m.wall(cream,0,2.361,1.58,step*.892,.035)
      }
      if(!m.near)return
      if(names[j]==='CVECE')m.at(-2.41,y,0,0,()=>flowers(m,4.14,0))
      if(names[j]==='VOCE'){
        m.box(0x947557,0,y+.44,.88,2.79,.867,.994)
        m.at(0,y,0,0,()=>heaps(m,2,.89,.924))
      }
      if(j%3===0)m.box(0xf0d9af,-step*.374,y+.557,.28,.714,1.092,.105)
    })
  }
}
function shops(m){
  const corner=plot(site,1247685514),row=plot(site,401626211)
  m.plan(0xcebc9f,corner.plan,corner.low-.72,3.93,0x805444)
  m.plan(0xe2d9ca,row.plan,row.low-.72,3.93,0x8e6755)
  edge(m,corner.plan,5,w=>frontage(m,w,['GRAND','PEKARA','KAFE','ROSTILJ','MENJACNICA'],2))
  edge(m,corner.plan,0,w=>frontage(m,w,['GRAND','SLOT CLUB'],3))
  edge(m,row.plan,3,w=>{
    frontage(m,w,['KIOSK','CVECE','PEKARA','MESARA','VOCE','KAFE','OBUCA','APOTEKA','HLEB','MESO'],0)
    for(const s of [-1,1]){
      const a=[-w/2,3.97,-5.52+s*5.75],b=[w/2,3.97,-5.52+s*5.75]
      m.finish('tiles',()=>up(m,0xb05c3d,a,b,[w/2,5.921,-5.52],[-w/2,5.921,-5.52]))
      if(m.near)range(9,-w/2+.65,w/2-.65,x=>m.rod(0x844630,[x,4,-5.52+s*5.75],[x,5.96,-5.52],.063,5))
    }
    for(const s of [-1,1])m.at(s*w/2,0,-5.52,-s*pi/2,()=>{
      m.tri(0xdab590,[-5.75,3.91,0],[5.75,3.91,0],[0,5.921,0])
    })
  })
  edge(m,row.plan,2,w=>frontage(m,w,['PEKARA','MESARA'],1))
  // Back counters face the approaches to the green market.
  edge(m,row.plan,1,w=>frontage(m,w,['','SIR','', 'MESO','','JAJA','','KAFE','',''],3))
}
function vault(m,x,z,end,w,y){
  const p=(t,v)=>[x-w*cos(t)/2,y+sin(t)*1.584,v]
  const n=m.near?12:6
  for(let j=0;j<n;j++){
    const a=pi*j/n,b=pi*(j+1)/n
    const q=[p(a,z),p(b,z),p(b,end),p(a,end)]
    m.finish('canvas',()=>{m.face(0xeee8d9,...q);m.face(0xbcb5a8,...q.reverse())})
  }
  const count=Math.ceil((end-z)/6.1)
  range(count+1,z,end,(v,i)=>{
    if(i===0||i===count||m.near)m.arch(metal,x,y,v,w/2,1.584,.094,.149,n)
    for(const s of [-1,1]){
      const a=x+s*(w/2-.09)
      m.rod(metal,[a,level(m,site,a,v)-.24,v],[a,y+.039,v],.073,6)
      if(!m.near)continue
      m.rod(metal,[a,y-1.28,v],[a-s*.939,y+.94,v],.046,6)
      if(i===0)m.box(iron,a,y,(end+z)/2,.16,.15,end-z)
    }
    if(m.near){
      m.rod(metal,[x,y+1.55,v],[x,y+.52,v],.035,5)
      m.lit(()=>m.box(0xfff3d2,x,y+.513,v,1.574,.083,.13))
    }
  })
}
function counters(m,x,z,n,seed){
  for(let i=0;i<n;i++){
    const v=z+i*3,y=level(m,site,x,v)
    m.at(x,y,v,pi/2,()=>{
      m.box(i%3?0x667b6b:0x996646,0,.346,0,2.831,1.262,2.204,'d')
      m.box(0xc3c6bd,0,1.011,0,2.936,.092,2.319)
      if(!m.near)return
      for(const s of [-1,1]){
        if(i===0&&s===1&&seed%3===1)m.at(-1.31,1.024,0,0,()=>flowers(m,2.62,0,.204))
        else heaps(m,i+seed+s,s*.587)
        m.box(0x6e4b32,0,1.101,s*1.071,2.8,.14,.052)
        m.box(cream,.716,1.31,s*.957,.32,.208,.038)
      }
    })
  }
}
export default function market(m){
  shops(m)
  // Follow the shop doors around the bend, keeping the tram reservation
  // and the grass strip between the pavement and the tracks intact.
  m.at(-86,0,-31,.496,()=>{
    paving(m,site,67,4.44,137,10.1,0xb7ada0,.072)
    for(const x of [9,28,51,76,97,119]){
      const y=level(m,site,x,6.29)
      m.box(0x84796d,x,y+.23,6.29,2.73,.717,.96)
      m.finish('foliage',()=>m.box(0x496432,x,y+.746,6.29,2.58,.368,.884))
      if(m.near)m.finish('flowers',()=>m.box(0xce523e,x,y+.947,6.29,2.52,.104,.821))
    }
  })
  const base=place(...site)
  parasol(m,base,3632.4,1879.9,0xb1412b,1.86)
  parasol(m,base,3656.2,1892.3,0xf2e3be,1.91)
  m.at(30.1,0,21.1,.499,()=>{
    paving(m,site,20,3.522,50,9.04,0xafa79a,.084)
    const top=5.13
    for(let i=0;i<5;i++){
      vault(m,4+i*8,-35.1,0,8,top)
      counters(m,4+i*8,-32.4,11,i)
    }
    for(let i=0;i<2;i++){
      vault(m,44.42+i*8.84,-29.33,-6.03,8.84,top)
      counters(m,44.42+i*8.84,-27.3,7,i+5)
    }
    m.box(green,20,4.515,.081,16,1.1,.208)
    m.box(cream,20,5.121,.09,16,.114,.24)
    if(m.near)sign(m,cream,'PIJACA ZVEZDARA',20,4.258,.208,.539,.146)
  })
}
