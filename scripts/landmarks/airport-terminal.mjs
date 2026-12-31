// The central building, from three periods. North to south along the upper road:
// the hall of 2023 with rhombs of blue glass, the grey wall with the name on
// its roof, and the hall of 1962 under folded concrete.
import {range,atan2,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {d,e,HALL,shell,gates,roof,onRoof,stand} from './airport-terminal-kit.mjs'
import {ribbon,WHITE,GRAPHITE,quad} from './airport-kit.mjs'
export const site=[-13290,-1098]
const TOP=11.5,NEW=16.4,SOFFIT=9.1
const BLACK=0x23272b,GREY=0x8b8d8c,SEAM=0x6b6e6f,GREEN=0x8fa593,CONCRETE=0xd8d1c1
const local=([x,z])=>[x-site[0],z-site[1]]
/** The ends of a wall of the outline, seen from the road: right, then left. */
const NORTH=[[-13338.2,-1094.6],[-13375.3,-1152.6]],MIDDLE=[[-13356,-1053.8],[-13332.6,-1091.1]]
const from=([a,b])=>(x,z)=>{
  const l=Math.hypot(a[0]-b[0],a[1]-b[1]),u=[(a[0]-b[0])/l,(a[1]-b[1])/l]
  return local([(a[0]+b[0])/2+u[0]*x-u[1]*z,(a[1]+b[1])/2+u[1]*x+u[0]*z])
}
// The pavement between the wall and the upper road, which climbs from the north:
// place along the wall, distance to the kerb, height of the deck.
const PATH=[
  ...[[-34.4,5.6,2.62],[-32,5.6,2.75],[-22.2,5.7,3.24],[-12.4,5.6,3.68],[-2.7,5.6,4.05],[7.1,5.5,4.34],[14.3,6.5,4.49],[22.5,7.7,4.55]].map(([x,z,y])=>[from(NORTH)(x,0),from(NORTH)(x,z),y]),
  [from(NORTH)(34.4,0),from(NORTH)(31.6,11),4.55],
  ...[[-16,8.8,4.52],[-3.4,6.1,4.5],[.6,4.1,4.48],[6.1,2.6,4.42],[17.6,2,4.15],[21.9,1.8,4]].map(([x,z,y])=>[from(MIDDLE)(x,0),from(MIDDLE)(x,z),y])]
const deck=x=>{
  const k=PATH.findIndex(p=>from(NORTH)(x,0)[1]<=p[0][1])
  return k<1?PATH[Math.max(k,0)][2]:PATH[k][2]
}
function path(m){
  for(let i=1;i<PATH.length;i++){
    const [a,b,y]=PATH[i-1],[c,f,v]=PATH[i],p=([x,z],h)=>[x,h,z]
    m.finish('slabs',()=>quad(m,0xb3aca2,p(a,y),p(b,y),p(f,v),p(c,v),[0,1,0]))
    quad(m,0x8f8b84,p(a,y-.4),p(b,y-.4),p(f,v-.4),p(c,v-.4),[0,-1,0])
  }
}
/** Glass doors in a dark frame. */
function doors(m,x,y,z,w,h,frame=0xdfe3e2){
  const n=Math.round(w/1.15)
  m.lit(()=>m.wall(0xf6dfb2,x,y+h/2,z,w,h))
  if(!m.near)return
  for(let i=0;i<=n;i++)m.box(frame,x-w/2+i*w/n,y+h/2,z+.05,.1,h,.1,'bt')
  m.box(frame,x,y+h,z+.06,w+.1,.16,.14,'b')
}
/** The hall of 2023. Its glass leans out over a black canopy. */
function modern(m,w,g){
  const base=SOFFIT+1.1,H=NEW-base,lean=1.9,pitch=w/22,rise=H/1.5
  ribbon(m,0x3f5868,0,g+1.6,.07,w-.4,2.5,Math.round(w/2.8),0x6d777d,0)
  const up=()=>m.wall(0x2b3d49,0,g+(SOFFIT+2.9)/2,.06,w,SOFFIT-2.9,m.near?22:1)
  m.near?m.reflect(up):up()
  range(6,-w/2+6,w/2-7,x=>doors(m,x,deck(x),.14,5.6,2.6,0x3b4247))
  // The roof over the pavement and the first lane.
  const q=(x,y,z)=>[x,g+y,z],a=-w/2-1,b=w/2+3,out=11.2
  quad(m,BLACK,q(a,SOFFIT,0),q(b,SOFFIT,0),q(b,SOFFIT+.35,out),q(a,SOFFIT+.35,out),[0,-1,0])
  quad(m,0x34393d,q(a,SOFFIT+1.1,0),q(b,SOFFIT+1.1,0),q(b,SOFFIT+.8,out),q(a,SOFFIT+.8,out),[0,1,0])
  quad(m,0x2d3236,q(a,SOFFIT+.35,out),q(b,SOFFIT+.35,out),q(b,SOFFIT+.8,out),q(a,SOFFIT+.8,out),[0,0,1])
  for(const [x,s] of [[a,-1],[b,1]])quad(m,BLACK,q(x,SOFFIT,0),q(x,SOFFIT+.35,out),q(x,SOFFIT+.8,out),q(x,SOFFIT+1.1,0),[s,0,0])
  range(9,-w/2+2.6,w/2-3,x=>{
    m.box(BLACK,x,g+(SOFFIT+deck(x))/2,2.9,.5,SOFFIT-deck(x)+.2,.5,'dt')
    if(m.near)m.lit(()=>{for(const z of [1.6,5,8])quad(m,0xfff1cf,...[[-.25,-.25],[.25,-.25],[.25,.25],[-.25,.25]].map(([i,j])=>[x+3.4+i,g+SOFFIT-.03+(z+j)*.031,z+j]),[0,-1,0])})
  })
  // Rhombs on a plane that leans forward. v runs from the canopy to the roof.
  const on=(u,v,o=0)=>[u,g+base+v,.3+lean*v/H+o]
  const blues=[0x2c5c9b,0x26508c,0x3566a4,0x2f5890,0x24497d]
  const glass=()=>{
    if(!m.near)return quad(m,0x2c5891,on(-w/2,0),on(w/2,0),on(w/2,H),on(-w/2,H),[0,0,1])
    for(let r=0;r<=3;r++)for(let i=0;i<=22;i++){
      // Even rows sit between two seams, odd rows across them.
      const c=-w/2+(i+(r%2?0:.5))*pitch,v=r*rise/2
      if(r%2===0&&i===22)continue
      const pts=[[c-pitch/2,v],[c,v-rise/2],[c+pitch/2,v],[c,v+rise/2]].map(([u,t])=>[Math.max(-w/2,Math.min(w/2,u)),t])
      const col=r>=2?[0x4d5d6b,0x55646f,0x475764][(i*2+r)%3]:blues[(i*3+r*2)%5]
      if(r===0)m.tri(col,on(...pts[0]),on(...pts[2]),on(...pts[3]))
      else if(r===3)m.tri(col,on(...pts[0]),on(...pts[1]),on(...pts[2]))
      else m.face(col,on(...pts[0]),on(...pts[1]),on(...pts[2]),on(...pts[3]))
    }
  }
  m.near?m.reflect(glass):glass()
  if(m.near)for(let i=-2;i<=22;i++)for(const s of [-1,1]){
    // Seams run the full height, cut off at the ends of the wall.
    let p=[-w/2+(i+(s<0?1.5:0)+.5)*pitch,0],q2=[p[0]+s*1.5*pitch,H]
    const cut=(a,b,x)=>[x,lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))]
    for(const x of [-w/2,w/2]){
      const k=Math.sign(x),A=p[0]*k>w/2,B=q2[0]*k>w/2
      if(A&&B){p=null;break}
      if(A)p=cut(p,q2,x);else if(B)q2=cut(p,q2,x)
    }
    if(p&&Math.abs(q2[1]-p[1])>.2)m.rod(0x18222c,on(...p,.02),on(...q2,.02),.055,3)
  }
  const name='НИКОЛА ТЕСЛА БЕОГРАД'
  m.lit(()=>[...name].forEach((c,k)=>{
    if(c===' ')return
    const v=rise*1.02,u=-w/2+(k+1.5)*pitch
    m.at(u,g+base+v-.62,.42+lean*v/H,0,()=>sign(m,0xf4f6f6,c,0,0,.12,1.3,.16))
  }))
  // The building behind the glass, above the lower roof.
  const back=-27
  m.box(0x9da2a4,0,g+(TOP+NEW)/2,(back+.3)/2,w,NEW-TOP+.2,-back+.3,'fd')
  for(const s of [-1,1])m.face(0x59483a,...(s>0?[on(w/2,0),[w/2,g+base,-.1],[w/2,g+NEW,-.1],on(w/2,H)]:[[-w/2,g+base,-.1],on(-w/2,0),on(-w/2,H),[-w/2,g+NEW,-.1]]))
  m.box(BLACK,0,g+NEW+.2,1.1,w+.3,.45,2.6)
  if(m.near)range(11,-w/2+2,w/2-2,x=>{m.rod(BLACK,[x,g+NEW+.4,2.2],[x,g+NEW+.75,3],.05,4);m.box(0xd8dde0,x,g+NEW+.7,3.05,.5,.16,.3)})
}
/** The grey metal wall, with a frieze of rhombs and the name on its roof. */
function middle(m,w,g){
  m.box(GREY,0,g+(TOP+3)/2,.1,w,TOP-3,.3,'b')
  ribbon(m,0x3f5868,0,g+1.5,.07,w-.4,2.4,Math.round(w/2.8),0x6d777d,0)
  m.box(0xd5d6d3,0,g+4.9,.27,w,.3,.1,'b')
  if(m.near){
    const n=Math.round(w/2.75),k=w/n
    for(let i=1;i<n;i++)m.wall(SEAM,-w/2+i*k,g+6.1,.26,.05,5.7)
    for(const y of [6.4,7.7])m.wall(SEAM,0,g+y,.26,w,.05)
    m.wall(0x7b7d7d,0,g+9.05,.262,w,.34)
    for(let i=0;i<n;i++)for(const s of [-1,1])m.rod(0x747777,[-w/2+(i+.5-s/2)*k,g+9.25,.27],[-w/2+(i+.5+s/2)*k,g+11.3,.27],.07,3)
  }
  m.box(0x7b7d7d,0,g+TOP+.05,.1,w+.2,.3,.5)
  if(w<20)return
  doors(m,-14.5,4.52,.3,7.4,2.7)
  // Letters on rhombs, in two rows that touch at their corners.
  const pitch=2.3,rows=['BELGRADE  AIRPORT ','  NIKOLA  TESLA   ']
  rows.forEach((row,r)=>[...row].forEach((c,k)=>{
    if(c===' ')return
    const x=(k-8.5)*pitch,y=g+TOP+(r?2.5:4.8),h=1.12
    for(const s of [1,-1])quad(m,0x4a4e50,[x-h,y,s*.05],[x,y-h,s*.05],[x+h,y,s*.05],[x,y+h,s*.05],[0,0,s])
    m.lit(()=>sign(m,0xf4f4ef,c,x,y-.52,.09,1.04,.17))
  }))
  if(m.near)rows[0].split('').forEach((c,k)=>{
    if(c===' '&&rows[1][k]===' ')return
    const x=(k-8.5)*pitch
    m.rod(0xb9bdbf,[x,g+TOP,-.15],[x,g+TOP+4.6,-.15],.05,4)
    m.rod(0xb9bdbf,[x,g+TOP,-2],[x,g+TOP+3.2,-.15],.045,4)
    m.rod(0xb9bdbf,[x-1.1,g+TOP+3.65,-.12],[x+1.1,g+TOP+3.65,-.12],.04,4)
  })
}
/** The hall of 1962: two folds of roof meet over the middle, a smaller zigzag shades the doors. */
function old(m,w,g){
  const h=x=>TOP+.3+2.6*Math.abs(x)/(w/2),bays=8,k=w/bays,back=-20
  m.wall(0x9aa79b,0,g+5,.03,w,10)
  range(bays,-w/2+k/2,w/2-k/2,(x,i)=>{
    if(i>2&&i<6)doors(m,x,0,.14,k-1,2.7)
    else m.reflect(()=>m.wall([0x6d5a4c,0x35648f,0x4d4f52][i%3],x,g+1.45,.14,k-.8,2.5))
    m.reflect(()=>m.wall(0x46565c,x,g+3.7,.14,k-.8,1.5))
    const l=x-k/2+.4,r=x+k/2-.4,y=6.2
    m.reflect(()=>m.face(0x42535c,[l,g+y,.14],[r,g+y,.14],[r,g+h(r)-.3,.14],[l,g+h(l)-.3,.14]))
    if(!m.near)return
    for(const u of [1,2])m.box(0xe5e8e4,lerp(l,r,u/3),g+(y+h(lerp(l,r,u/3))-.3)/2,.2,.09,h(lerp(l,r,u/3))-.3-y,.1,'bt')
    for(const u of [0,.25,.5,.75])m.rod(0xe5e8e4,[l,g+lerp(y,h(l)-.3,u),.2],[r,g+lerp(y,h(r)-.3,u),.2],.05,4)
    if(i>2&&i<6)m.lit(()=>{m.wall(0x2d3234,x,g+3.35,.22,2.6,.55);sign(m,0xf3c531,'TERMINAL',x,g+3.2,.26,.27,.17)})
  })
  for(let i=0;i<=bays;i++){const x=-w/2+i*k;m.box(GREEN,x,g+h(x)/2,.25,.62,h(x),.5,'bt')}
  // Side walls between the lower roof and the folds, then the folds themselves.
  for(const s of [-1,1]){
    const x=s*w/2,y=g+TOP-.5,t=g+h(x)
    m.reflect(()=>quad(m,0x42535c,[x,y,0],[x,y,back],[x,t,back],[x,t,0],[s,0,0]))
    const tip=s*(w/2+1.7),A=[tip,g+h(tip)+.1,3.9],B=[0,g+h(0)+.1,1.7],C=[0,g+h(0)+.1,back],D=[tip,g+h(tip)+.1,back],up=p=>[p[0],p[1]+.45,p[2]]
    m.finish('boards',()=>quad(m,0xc9b394,A,B,C,D,[0,-1,0]))
    quad(m,0xb4b2aa,up(A),up(B),up(C),up(D),[0,1,0])
    quad(m,CONCRETE,A,B,up(B),up(A),[0,0,1]);quad(m,CONCRETE,A,D,up(D),up(A),[s,0,0]);quad(m,CONCRETE,C,D,up(D),up(C),[0,0,-1])
    m.face(0x9aa79b,...(s>0?[[w/2,y,back],[0,y,back],[0,g+h(0)+.1,back],[w/2,t,back]]:[[0,y,back],[-w/2,y,back],[-w/2,t,back],[0,g+h(0)+.1,back]]))
  }
  // The canopy: low at the ends and in the middle.
  const n=4,c=w/n,hy=i=>i%2?5.9:4.4,z=5.4
  for(let i=0;i<n;i++){
    const l=-w/2+i*c,r=l+c,a=hy(i),b=hy(i+1),p=(x,y,zz)=>[x,g+y,zz]
    m.finish('boards',()=>quad(m,0xc9b394,p(l,a,.2),p(r,b,.2),p(r,b-.3,z),p(l,a-.3,z),[0,-1,0]))
    quad(m,0xb4b2aa,p(l,a+.4,.2),p(r,b+.4,.2),p(r,b,z),p(l,a,z),[0,1,0])
    quad(m,CONCRETE,p(l,a-.3,z),p(r,b-.3,z),p(r,b,z),p(l,a,z),[0,0,1])
    if(i===0||i===n-1){const s=i?1:-1,x=i?r:l,y=i?b:a;quad(m,CONCRETE,p(x,y,.2),p(x,y-.3,z),p(x,y,z),p(x,y+.4,.2),[s,0,0])}
  }
}
export default function terminal(m){
  const hall=shell(m,site,HALL,TOP,(w,g,i,along,across)=>{
    if(i===57)return modern(m,w,g)
    if(i===55||i===56)return middle(m,w,g)
    if(i===53)return old(m,w,g)
    const land=along<-.4||across>.75
    if(!land||w<2.5){
      gates(m,w,g,i)
      if(w>=2.2)ribbon(m,0x47606f,0,g+10.3,.07,w-.4,1.5,Math.max(1,Math.round(w/2.6)),0xe3e6e6,0)
      return
    }
    ribbon(m,0x4d6a7a,0,g+2.6,.07,w-.4,4.3,Math.max(1,Math.round(w/2.6)),0xd7dbdc,0)
    m.box(WHITE,0,g+5.2,.2,w,.7,.6,'b')
    ribbon(m,0x54748a,0,g+8.3,.07,w-.4,5.2,Math.max(1,Math.round(w/2.6)),0xe6e9e9,.5)
  })
  const {g,top}=hall
  path(m)
  roof(m,site,hall,[[-11932,6028,16,12,2.6],[-11934,6051,12,10,2.2],[-11895,6022,20,10,2.6],[-11888,6048,9,9,2.2],[-11850,6220,18,9,2.8],[-11825,6215,9,12,2.4]])
  // Long skylights across the hall.
  range(4,6035,6140,t=>{
    const s=-11846,x=d[0]*s+e[0]*t-site[0],z=d[1]*s+e[1]*t-site[1]
    if(!onRoof(site,hall.plan,s,t,56,5))throw Error('Skylight past the wall at '+t)
    m.at(x,top,z,atan2(d[1],d[0]),()=>{
      for(const s of [-1,1]){const f=()=>quad(m,0x5b7a8c,[-28,.2,s*2.4],[28,.2,s*2.4],[28,1.9,0],[-28,1.9,0],[0,1,s]);m.near?m.reflect(f):f()}
      for(const s of [-1,1])m.tri(WHITE,[s*28,.2,s*2.4],[s*28,.2,-s*2.4],[s*28,1.9,0])
    })
  })
  // Stands along the east side.
  ;[[6034,'a320','serbia'],[6087,'a319','serbia'],[6140,'a320','yellow'],[6193,'a319','serbia']].forEach(([t,type,col])=>
    stand(m,site,-11775,t,'d',type,col,[-11799,t+15]))
}
