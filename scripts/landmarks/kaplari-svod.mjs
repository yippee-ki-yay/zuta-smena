// Mihajla Pupina 30–32. The upper party wall straddles way 508955384.
// Retain the original stair positions as the ground floor pulls back.
import {kaplariFootings} from '../../src/landmarks/kaplari-footings.ts'
import {atSite,footprint,edges,wall,roof,iron,poured,alabaster,sides} from './kaplari-kit.mjs'
import {gallery,threshold} from './kaplari-meandar.mjs'

function passage(m,w,g,y){
  wall(m,w,y-1,g,0x848278)
  if(!m.near)return
  m.wall(0x5a5a51,0,y+.358,.021,w,1.037)
  m.wall(0x865640,0,y+.944,.032,w,.164)
  for(const s of sides){
    const x=s*(w*.5-.272)
    m.box(0x615f55,x,(g+y)*.5-.2,.053,.53,g-y+.4,.173,'btd')
    for(let j=0;j<6;j++)m.wall(j%2?0x9f3429:alabaster,x,y+.43+.246*j,.156,.317,.244)
    m.box(iron,s*3.64,g-.81,.06,1.53,.687,.109,'b')
    for(let j=0;j<6;j++)m.wall(poured,s*3.64,g-.554-j*.098,.128,1.437,.045)
  }
  for(let j=-2;j<=2;j++)m.box(0x75736a,j*2.606,(g+y)*.5,.045,.158,g-y+.23,.12,'btd')
  m.box(iron,0,g-.318,.105,w,.104,.112,'b')
  m.box(0x65655f,0,g-.121,.141,w,.259,.354,'b')
}

function end(m,id){
  const b=footprint(m,id),y=b.level+3.213,num=Number(b.address),right=num===30
  const [base]=kaplariFootings[id]
  const cut=right?0:3
  const inset=Math.hypot(b.p[cut][0]-base[cut][0],b.p[cut][1]-base[cut][1])
  const exposed=i=>i===3||i===(right?2:1)
  roof(m,b)
  m.face(0x86857c,...b.p.map(([x,z])=>[x,y-.034,z]))
  edges(m,b,(i,w)=>{
    if(exposed(i))gallery(m,w,y,b.h,num,i)
    else {
      wall(m,w,y-.043,b.h-.059,0x918d81)
      // The final return at no. 43 covers all but the first 4.4 m.
      if(right&&i===1)m.at(w*.5-2.194,0,0,0,()=>{
        for(let k=0;k<4;k++){
          m.box(0xb9b5a9,0,y+k*2.984+.62,.413,4.369,1.236,.953,'b')
          m.reflect(()=>m.wall(0x4e6068,0,y+k*2.984+2.04,.056,4.182,1.61))
        }
        m.box(poured,0,b.h-.446,.37,4.39,.89,.934,'b')
      })
    }
  })
  edges(m,{...b,p:base},(i,w)=>{
    if(i===(right?0:2))passage(m,w,y,b.low)
    else if(exposed(i)){
      const x=(.5-b.doors[0][1]*.001)*(w+inset)+(right?-.5:.5)*inset
      threshold(m,b,w,x,y,i===3)
    }else wall(m,w,b.low-1,y,0x8e897f)
  })
  const [[x,z],,,[u,v]]=b.p
  m.at(b.x,0,b.z,Math.atan2(v-z,u-x),()=>{
    const side=right?-1:1
    const edge=side*Math.hypot(u-x,v-z)*.5
    for(const j of [-6.56,6.56]){
      m.box(0x959387,edge-side*inset*.5,y-.058,j,inset+.06,.245,.494,'t')
    }
    m.box(0x79786e,0,b.h+.584,-.7,3.7,1.192,2.37,'d')
    if(!m.near)return
    m.box(poured,0,b.h+1.214,-.7,4.02,.158,2.62,'d')
    for(let j=-2;j<=2;j++){
      const d=edge-side*inset*.55
      m.box(0x7d7b72,d,y-.056,j*2.61,inset*.923,.083,.135,'t')
      if(j%2===0){
        m.box(iron,d,y-.123,j*2.61,.299,.095,1.34,'t')
        m.lit(()=>m.box(0xffdb9a,d,y-.192,j*2.61,.194,.068,1.178,'t'))
      }
    }
  })
}
export default function build(m){
  atSite(m,-2342.6,-407.3,()=>{
    end(m,516512532)
    end(m,516512531)
  })
}
