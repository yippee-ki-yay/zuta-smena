// Tower at Pariske komune 18, Blok 5: grey stone cladding over a long white
// shopping podium, with the Soccer sign on the roof.
import {place,inset,soffit,side,pane,glow,cooler,board,text,shopfront} from './nbw-kit.mjs'

const ox=-4126,oz=-1871,stone=0xaeaaa0,joint=0x8f8c83,white=0xe6e6e1,brick=0xdad9d2
export default m=>{
  const s=place(m,ox,oz)
  podium(m,s)
  s.block(411176387,edge(s.outline(411176387)),(w,d)=>tower(m,w,d))
  s.block(411176386,edge(s.outline(411176386)),(w,d)=>lowrise(m,w,d))
}
/** Wall which looks at Pariske komune. */
const edge=pts=>{
  let e=0,best=-9
  pts.forEach(([x,z],i)=>{const [a,b]=pts[(i+1)%pts.length],l=Math.hypot(a-x,b-z),k=(-(b-z)*-.515+(a-x)*.857)/l*(l>8?1:0);if(k>best){best=k;e=i}})
  return e
}
function window(m,x,y,w,h){
  const r=m.random(),z=.04
  if(m.near)m.wall(white,x,y,z,w+.16,h+.16)
  if(r<.42)m.wall([0xeceae3,0xdedcd4,0xe4e2da][Math.floor(r*7)],x,y,z+.02,w,h)
  else{
    pane(m,0x45545a,x,y,z+.02,w,h)
    if(m.near){
      m.wall(white,x,y,z+.035,.07,h)
      if(r<.75)m.wall(0xe6e4dc,x,y+h*.27,z+.04,w,h*.46)
    }
  }
  if(m.near&&m.random()<.24)cooler(m,x+w*.5+.55,y-.35,.02)
}
function tower(m,w,d){
  const y0=8.1,H=2.72,n=13,top=y0+n*H
  m.dressed(()=>m.box(stone,0,(top+.3)/2,0,w,top+.3,d,'d'),2)
  for(let k=0;k<4;k++)side(m,w,d,k,s=>{
    for(let f=0;f<n;f++){
      const y=y0+H*(f+.5)+.12
      if(!m.near&&f%2)continue
      if(k%2){
        for(const e of [-1,1])window(m,e*s*.315,y,1.9,m.near?1.35:3)
        balcony(m,s*.18,y,H,f)
      }else{
        for(const u of [-.31,.33])window(m,u*s,y,1.15,m.near?1.25:3)
        for(const u of [-.05,.045])window(m,u*s,y,1.35,m.near?1.3:3)
      }
      if(m.near&&f)m.wall(joint,0,y0+H*f,.012,s,.03)
    }
  })
  // White glazed attic below a thin dark roof with a projecting fin.
  m.box(0x3e4143,0,top+.42,0,w+.5,.24,d+.5,'')
  m.box(white,0,top+1.65,0,w-1.4,2.3,d-1.4,'d')
  for(let k=0;k<4;k++)m.at(0,0,0,0,()=>side(m,w-1.4,d-1.4,k,s=>{
    const c=Math.round(s/1.5)
    for(let i=0;i<c;i++)pane(m,0x4c5a61,s*((i+.5)/c-.5),top+1.75,.03,s/c-.24,1.5)
  }))
  m.box(0x4a4c4d,0,top+2.95,0,w-.3,.26,d-.3,'')
  m.box(0xb8b6ae,-w/2-.2,top+1.2,d*.2,2.2,.18,d*.4,'')
  m.box(0x77766f,0,top+4,-1,7,2,5,'d')
  roofSign(m,top+3.5,w,d)
}
function balcony(m,w,y,H,f){
  m.wall(0x504c46,0,y,.03,w*1.5,H-.2)
  pane(m,0x3d4a50,0,y+.1,.05,w*1.1,H-.7)
  if(!m.near){m.box(0x74746f,0,y-.75,.6,w*1.6,.95,1.2,'b');return}
  m.box(0x9b9890,0,y-H/2+.02,.65,w*1.6,.14,1.35,'b')
  const closed=f%5===2
  m.box(closed?0xd9d8d2:[0x6f7470,0x7e7c74,0x676c6b][f%3],0,y-H/2+.55,1.28,w*1.6,.9,.06,'')
  for(const e of [-1,1])m.box(0x74746f,e*w*.8,y-H/2+.55,.65,.05,.9,1.3,'')
  if(closed){
    pane(m,0x5e747b,0,y+.42,1.29,w*1.5,1.3)
    for(let i=0;i<5;i++)m.wall(white,w*1.55*(i/4-.5),y+.42,1.32,.08,1.35)
    m.box(white,0,y+H/2-.12,.65,w*1.6,.1,1.35,'b')
  }else if(f%3===1)m.face([0xb8783f,0x5f7f86,0xa8a08a][f%4%3],[-w*.8,y+.75,1.75],[w*.8,y+.75,1.75],[w*.8,y+1.22,.1],[-w*.8,y+1.22,.1])
}
function roofSign(m,y,w,d){
  // Two faces on a steel frame at the corner seen from the boulevard.
  for(const k of [0,1])side(m,w-1.2,d-1.2,k,s=>{
    const t=0x6a7072
    for(const h of [-.4,1.5,4.4])m.box(t,0,y+h,-.2,s,.07,.07,'')
    if(m.near)for(let i=0;i<=6;i++){
      const x=s*(i/6-.5);m.box(t,x,y+2.2,-.2,.07,4.5,.07,'')
      if(i%2)m.rod(t,[x,y+4.3,-.2],[x,y,-2.6],.04,3)
    }
    text(m,0xf2f5f0,'SOCCER',0,y+3,-.03,s*1.02,2.95,true,.42)
    text(m,0x1f8a46,'SOCCER',0,y+3,.05,s*1.02,2.9,true,.27)
    if(m.near)text(m,0xf0f3f1,'SOCCERBET',0,y+.8,0,s*.75,.8,true,.19)
  })
}
function lowrise(m,w,d){
  const H=2.85,top=15.9
  m.box(0xb9b3a3,0,top/2,0,w,top,d,'d');m.box(0x8d8a80,0,top+.12,0,w+.3,.26,d+.3,'')
  for(const k of [0,1,3])side(m,w,d,k,s=>{
    const n=Math.round(s/3.2)
    for(let f=0;f<(k===0?2:4);f++)for(let i=0;i<n;i++)window(m,s*((i+.5)/n-.5),k===0?10+H*f+.2:4.4+H*f,1.7,1.35)
  })
}
function podium(m,s){
  const pts=s.outline(411176385),y=s.floor(pts),L=p=>s.local(p),low=inset(pts,1.7),up=inset(pts,2.6),e=edge(pts)
  m.at(0,y,0,0,()=>{
    m.plan(0x55585a,L(low),-1,3.2)
    m.plan(brick,L(pts),3.05,4.75,0x8f8e88)
    m.plan(0x26292b,L(inset(pts,.7)),4.7,5.3)
    m.plan(0x6d5c4c,L(inset(pts,-.15)),5.2,5.55,0x9c9b95)
    m.plan(0x3a3e41,L(up),5.5,7.6)
    m.plan(0x989b9b,L(inset(pts,1.7)),7.5,8.15,0x85847d)
    soffit(m,0xb5b4ac,L(pts),3.05);soffit(m,0x5d5046,L(inset(pts,-.15)),5.2);soffit(m,0x83868a,L(inset(pts,1.7)),7.5)
  })
  s.walls(low,y,(w,i)=>{
    if(w<9)return
    const n=Math.round(w/5.2),p=w/n
    for(let k=0;k<n;k++)m.at(p*(k+.5)-w/2,0,0,0,()=>i===e||w>20?shopfront(m,p-.5,2.75,.04,{frame:0xd5d8d5,glass:0x53636a}):m.wall(0xc9c8c1,0,1.6,.03,p-.3,3))
    if(m.near)for(let k=0;k<=n;k++)m.box(0xc6c5be,p*k-w/2,1.52,1.1,.36,3.05,.36,'td')
    glow(m,0xf6e6be,0,2.95,.08,w*.9,.1)
  })
  s.walls(pts,y,(w,i)=>{
    // Courses of white brick.
    if(m.near)for(let k=1;k<6;k++)m.wall(0xc6c5bd,0,3.05+k*.28,.012,w,.025)
    if(i!==e)return
    ;[['BANCA INTESA',0xf1f1ec,0x2d6a4f,.3],['AIK BANKA',0xf1f1ec,0x28456f,.12],['ХЛЕБ',0x3b2a22,0xf2e4c4,-.13]]
      .forEach(([t,b,c,u])=>board(m,t,u*w,3.55,.02,1.8+t.length*.5,.8,b,c))
  })
  s.walls(up,y,(w)=>{
    if(w<5)return
    const n=Math.round(w/2.4)
    for(let i=0;i<n;i++)pane(m,0x3b4a52,w*((i+.5)/n-.5),6.85,.04,w/n-.3,1.1)
    m.wall(0xdddedb,0,5.95,.05,w,.5)
    if(m.near)for(let k=0;k<3;k++)m.wall(0x8f9290,0,5.8+k*.16,.06,w,.04)
  })
}
