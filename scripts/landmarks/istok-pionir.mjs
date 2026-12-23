// Aleksandar Nikolić Hall. The inclined stands, exposed landings and split
// roof are independent of the eight-sided brick shell (OSM way 146348530).
import { pi, range, lerp, tint } from './kit.mjs'
import { sign } from './lettering.mjs'
import { edge, skin, scale, glass, level, doors, steps, flags, plate } from './istok-kit.mjs'

const site=[1980.7,-614.7]
const plan=[[-36.1,32.4],[-36,-34.3],[-20.7,-39.4],[16.2,-39.8],[36.1,-31.4],[35.7,32.5],[16.6,39.7],[-18.6,38.8]]
const concrete=0xb6b2a7, gray=0x83827b, blue=0x125388, navy=0x143b5c
const gold=0xe3a730, dark=0x263b48, white=0xf6edda

function deck(m) {
  // Sections along the span. End bays stop short of the central roof.
  const ridge=[
    [-36.8,12,33.3],[-33.9,13.8,34.4],[-32.7,13.8,34.7],[-28.8,13,36.4],
    [-26,15.3,37.4],[-24,15.3,38.3],[-19.9,14.6,40.4],[-17,17.7,40.6],
    [-14,17.7,40.6],[-12.6,18.9,40.6],[12.6,18.9,40.6],[14,17.7,40.6],
    [17,17.7,40.6],[19.9,14.6,40.4],[24,15.3,38.3],[26,15.3,37.4],
    [28.8,13,36.4],[32.7,13.8,34.7],[33.9,13.8,34.4],[36.8,12,33.3]
  ]
  const base=11.86
  for(let i=0;i<ridge.length-1;i++){
    const [l,a,d]=ridge[i], [r,b,e]=ridge[i+1]
    const cap=[1,4,7,11,14,17].includes(i)
    const slope=[2,3,5,6,12,13,15,16].includes(i)
    const colour=cap?gold:slope?0x436782:0x929695
    m.face(colour,[l,a,d],[r,b,e],[r,b,-e],[l,a,-d])
    for(const s of [-1,1]){
      const q=[[l,base,s*d],[r,base,s*e],[r,b,s*e],[l,a,s*d]]
      m.face(cap?gold:slope?blue:0x566976,...s<0?q.reverse():q)
      if(m.near){
        m.rod(cap?0xf3c642:0xb8b8b3,[l,a,s*d],[r,b,s*e],.122,4)
        const n=Math.ceil((r-l)/.73)
        for(let j=1;j<n;j++){
          const x=lerp(l,r,j/n), y=lerp(a,b,j/n), z=lerp(d,e,j/n)
          m.at(x,(y+base)/2,s*(z+.045),s<0?pi:0,
            ()=>m.wall(cap?0xd39626:slope?0x164571:0x455764,0,0,0,.038,y-base))
        }
      }
    }
    if(!m.near) continue
    for(let x=l+.24;x<r-.1;x+=1.21){
      const t=(x-l)/(r-l),y=lerp(a,b,t),z=lerp(d,e,t)
      m.rod(tint(colour,.86),[x,y,-z],[x,y,z],.058,4)
    }
  }
  for(const s of [-1,1]){
    m.at(0,0,0,s<0?pi:0,()=>{
      glass(m,()=>m.wall(0x344e5d,0,15.22,40.64,23.91,4.67))
      for(const y of [12.82,17.61])m.box(0x3675ac,0,y,40.96,24.24,.26,.92,'b')
      if(!m.near)return
      range(17,-11.86,11.86,(x,i)=>{
        m.box(0x97a6ab,x,15.24,40.73,.095,4.59,.19,'b')
        if(i<16&&i%5===1)m.lit(()=>m.wall(0x806651,x+.76,14.12,40.67,1.35,2.19))
      })
      m.wall(0xa9aeb2,0,15.3,40.79,23.72,.092)
      for(const k of [-1,1]){
        m.box(gold,k*15.33,17.95,35.75,3.48,2.27,10.06,'d')
        m.box(0xecc65b,k*15.33,19.13,35.75,3.72,.16,10.4,'d')
        m.wall(0x4d544e,k*15.33,17.98,40.82,2.42,1.16)
        range(5,17.57,18.42,y=>m.wall(0x9a9480,k*15.33,y,40.89,2.56,.106))
      }
    })
  }
  if(!m.near)return
  // Antenna and microwave reflectors on the projecting plant mezzanine.
  m.box(gray,-15,18.18,19,6,1.6,9,'d')
  m.rod(0xa1a7aa,[-15,18.7,18],[-15,26,18],.116,6,.068)
  for(let k=0;k<3;k++) {
    const y=20.03+1.66*k,x=k%2?-14.21:-15.76
    m.rod(gray,[-15,y,18],[x,y,18],.067,5)
    m.ball(0xe0ded6,x,y,18,.32,.84,.84,9,5,.3,-.2)
  }
}

// Upper public concourse, splayed concrete stair cheek walls and railings.
function stair(m,x,width,height,reach) {
  const land=2.24,low=level(m,site,x,reach)-.04
  m.at(x,0,0,0,()=>{
    if(m.near)steps(m,site,width,height,reach,land)
    else m.face(concrete,[-width/2,low,reach],[width/2,low,reach],
      [width/2,height,land],[-width/2,height,land])
    const pt=(u,v,t)=>[u,lerp(height,low,t)+v,lerp(land,reach,t)]
    for(const s of [-1,1]){
      const a=s*width/2,b=a+s*.37
      for(const u of [a,b]){
        const q=[pt(u,-.65,1),pt(u,-.65,0),pt(u,.75,0),pt(u,.75,1)]
        m.face(m.shade(concrete),...(u===b)===(s===1)?q:q.reverse())
      }
      for(const v of [-.65,.75]){
        const q=[pt(a,v,1),pt(b,v,1),pt(b,v,0),pt(a,v,0)]
        m.face(v<0?gray:concrete,...s*v>0?q:q.reverse())
      }
      m.box(gray,(a+b)/2,low+.05,reach,.37,1.4,.12)
      m.box(concrete,(a+b)/2,height+.19,land/2,.37,1.09,land,'b')
      if(m.near){
        m.box(gray,(a+b)/2,(height+low)/2-.86,land-.53,.47,height-low,1.06,'t')
        m.rod(navy,pt(a,1,1),pt(a,1,0),.056,5)
        range(7,0,1,t=>m.rod(navy,pt(a,.68,t),pt(a,1,t),.043,4))
      }
    }
    if(m.near){
      m.rod(0xa6a59b,pt(0,.98,1),pt(0,.98,0),.051,6)
      range(7,0,1,t=>m.rod(0x8f9089,pt(0,-.38,t),pt(0,1,t),.051,4))
    }
  })
}

function end(m,front) {
  const y=front?5.14:4.41
  m.box(concrete,0,y-.31,1.34,33,.62,2.74,'b')
  for(const s of [-1,1])stair(m,12.4*s,6.3,y,10.09)
  glass(m,()=>m.wall(dark,0,y+1.68,.08,33.3,3.37))
  m.box(blue,0,y+3.49,1.39,34.8,.52,2.84,'b')
  if(!m.near)return
  range(10,-16.18,16.18,u=>m.box(concrete,u,y+1.57,.32,.32,3.36,.68,'btd'))
  for(const s of [-1,1]){
    doors(m,s*12.4,y,.26,5.82,6)
    m.box(0xa7a398,8.46*s,y+1.78,1.88,.44,3.6,.55,'td')
    m.lit(()=>m.wall(0xfadabe,12.4*s,y+3.5,2.847,5.64,.083))
    m.wall(gold,s*15.59,y+1.73,.79,.96,1.44)
    sign(m,navy,String((front?1:3)+(s>0?1:0)),s*15.59,y+1.37,.86,.72)
  }
  m.box(concrete,0,y+.26,2.63,18.4,.66,.3)
  range(13,-9.1,9.1,u=>m.box(navy,u,y+.78,2.66,.061,.44,.068,'td'))
  m.box(navy,0,y+1.03,2.66,18.34,.06,.07)
  m.box(navy,0,10.17,1.02,30.6,1.99,2.15,'b')
  m.box(gold,0,11.19,1.05,30.69,.12,2.22,'b')
  const name=front?'ХАЛА АЛЕКСАНДАР НИКОЛИЋ':'ХАЛА ПИОНИР'
  m.lit(()=>sign(m,white,name,0,9.65,2.145,1.064,.127,0,1.08))
  for(const s of [-1,1])m.box(concrete,s*7.73,(y-2)/2,2,.61,y+2,.81,'td')
  if(front){
    const x=(.5-.534)*35.21
    steps(m,site,10.7,1.23,2.66,1.49,x)
    doors(m,x,1.23,.035,8.02,6)
    plate(m,'39',x+4.39,2.91,.12)
    m.lit(()=>sign(m,white,'УЛАЗ',x,y-.42,2.764,.258,.152))
    flags(m,site,4.7,5.65)
  } else {
    m.box(0x535c61,0,1.31,.19,9.12,5.2,.41,'b')
    range(21,-.91,3.44,v=>m.wall(0x787f7f,0,v,.435,8.73,.136))
  }
}

function side(m,w,west) {
  const span=w-4
  const y=4.71
  m.box(concrete,0,y-.31,1.19,span,.62,2.59,'b')
  glass(m,()=>m.wall(dark,0,y+1.58,.074,span,3.21))
  m.box(blue,0,8.33,.78,span+.9,.74,1.74,'b')
  if(!m.near)return
  range(12,-span/2,span/2,(x,i)=>{
    m.box(gray,x,1.56,1.18,.61,5.95,.82,'td')
    m.rod(concrete,[x,1.94,1.12],[x,4.47,2.39],.43,4)
    m.rod(concrete,[x,4.57,.31],[x,11.78,2.84],.54,4,.76)
    m.box(concrete,x,11.48,1.57,1.06,.72,3.54,'b')
    if(i===11)return
    const u=x+span/22
    if(i%3===2)doors(m,u,y,.14,3.76,4)
    else {
      if(i%3===0)m.lit(()=>m.wall(0x9e815b,u,y+1.49,.146,span/11-.62,2.65))
      for(const s of [-1,0,1])m.wall(0x79888d,u+s*1.21,6.27,.226,.087,3.03)
      m.wall(0x929c9b,u,6.73,.217,span/11-.57,.074)
    }
    m.box(blue,u,10.08,.51,span/11-.55,2.27,1.14,'b')
    m.wall(navy,u,10.38,1.105,span/11-1.14,1.12)
    range(4,9.94,10.79,v=>m.wall(0x386487,u,v,1.16,span/11-.94,.128))
    m.box(0x9a978c,u,y+.33,2.39,span/11,.76,.28,'lr')
    m.box(navy,u,y+1.05,2.47,span/11,.089,.077,'lr')
    for(const s of [-1,0,1])m.wall(0x68747a,u+s*1.58,y+.84,2.51,.084,.43)
    if(i%2===0)m.lit(()=>m.wall(0xf2cd8d,u,4.31,2.477,1.6,.068))
    m.box(i%2?0x505c60:0x575451,u,1.95,.21,span/11-1.31,3.02,.46,'b')
    range(9,.76,3.25,v=>m.wall(0x707572,u,v,.466,span/11-1.57,.12))
  })
  if(west){
    const x=span/11*3
    m.box(0x7d2e24,x,2.56,.76,4.07,2.93,1.53,'b')
    m.lit(()=>m.wall(0xd6a873,x,2.48,1.56,3.38,1.33))
    m.box(white,x,1.81,1.71,3.89,.16,.51,'b')
    m.box(0xb04430,x,3.59,1.82,4.37,.82,1.12,'b')
    sign(m,white,'ПАЛАЧИНКЕ',x,3.41,2.419,.362)
    range(6,x-1.4,x+1.4,u=>m.box(m.shade(white,.21),u,2.048,1.68,.35,.34,.13,'b'))
  }
}

export default function pionir(m){
  skin(m,()=>m.plan(m.near?0xdac0a2:0x905743,plan,-2.72,11.62))
  m.plan(gray,scale(plan,1.005),-2.81,1.02)
  m.plan(0xa5a49f,scale(plan,1.03),11.5,11.89)
  deck(m)
  plan.forEach((_,i)=>edge(m,plan,i,w=>{
    if(i===0||i===4)side(m,w,!i)
    else if(i===6||i===2)end(m,i===6)
    else{
      m.box(concrete,0,4.71,.43,w+.4,.72,1.03,'b')
      if(!m.near)return
      range(4,1.12-w/2,w/2-1.12,u=>{
        m.box(concrete,u,5.71,.24,.48,12.41,.65,'bd')
        m.reflect(()=>m.wall(0x395462,u,9.09,.618,.33,3.23))
      })
      for(const s of [-1,1])m.box(blue,s*1.84,6.94,.16,1.93,3.52,.41,'b')
      m.box(gold,0,7.41,.18,.81,4.34,.46,'b')
    }
  }))
}
