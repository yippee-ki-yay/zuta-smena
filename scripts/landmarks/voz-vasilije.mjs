// Saint Basil of Ostrog in Banjica, 2001–2003: red brick with pale arched
// surrounds, a domed bell tower at the west end and a ribbed dome.
import {pi} from './kit.mjs'
import {cross} from './brdo-kit.mjs'
import {turns,level,lancet,lunette,drum,quad} from './voz-kit.mjs'
export const site=[1491,5338]
const BRICK=0xab765c,PALE=0xe4dfd2,ROOF=0x454c4b,DOME=0x5d6f63,GLASS=0x3c3f3d,GOLD=0xc9a457
const sheet=(m,pts,out=[0,1,0])=>quad(m,ROOF,...pts,out)
export default function vasilije(m){
  const g=level(m,site)+.3
  // A raised pale panel with a window, one long arch down to the plinth.
  const bay=(x,z,w,y,h,lights=2)=>{
    m.archFill(PALE,x,g+y+h-w/2,z+.03,w/2,w/2,12,y+h-w/2-.3)
    const k=lights>2?.42:.36;for(let i=0;i<lights;i++)lancet(m,x+(i-(lights-1)/2)*(k+.14),g+y-.2+(lights>2&&i!==1?-.0:0),z+.05,k,h*.62+(lights>2&&i===1?.35:0),{trim:0xcfc8b8,glass:GLASS,t:.05})
  }
  const belt=(x,z,w,y=2.9)=>m.box(0xcfc6b4,x,g+y,z+.06,w,.22,.16,'b')
  m.box(0xa9a396,1,g-.5,0,31,1,13,'d')
  // Narthex, arms, choir and apse on the mapped plan.
  m.box(BRICK,-7.6,g+3.6,0,7.2,8,12,'dt');m.box(BRICK,-7.6,g+8,0,7.2,2.6,7.6,'dt')
  m.box(BRICK,6.7,g+3.7,0,7,8.2,12.8,'dt');m.box(BRICK,6.7,g+8.3,0,7,2.4,8,'dt')
  for(const [x,w,a,b,t] of [[-7.6,7.2,6,3.8,7.6],[6.7,7,6.4,4,7.8]])for(const s of [-1,1]){
    sheet(m,[[x-w/2-.2,g+t-.05,s*(a+.35)],[x+w/2+.2,g+t-.05,s*(a+.35)],[x+w/2+.2,g+t+1,s*(b-.1)],[x-w/2-.2,g+t+1,s*(b-.1)]],[0,1,s]);m.box(PALE,x,g+t-.16,s*(a+.12),w+.3,.22,.4)
    sheet(m,[[x-w/2-.2,g+t+1.7,s*(b+.3)],[x+w/2+.2,g+t+1.7,s*(b+.3)],[x+w/2+.2,g+t+2.9,0],[x-w/2-.2,g+t+2.9,0]],[0,1,s]);m.box(PALE,x,g+t+1.6,s*(b+.1),w+.3,.2,.4)
    const p=[[x+(x<0?-w/2:w/2),g+t+1.6,s*b],[x+(x<0?-w/2:w/2),g+t+1.6,0],[x+(x<0?-w/2:w/2),g+t+2.9,0]];m.tri(BRICK,...(s*x>0?p.slice().reverse():p).map(q=>q));m.tri(BRICK,...(s*x>0?p:p.slice().reverse()))
  }
  for(const yaw of [0,pi])m.at(0,0,0,yaw,()=>{
    const f=yaw?-1:1
    bay(f*-9.2,6,1.25,3.1,2.9,1);bay(f*-5.9,6,1.7,3.1,2.9);belt(f*-7.6,6,7.2);bay(f*6.9,6.4,1.5,3.1,2.9);belt(f*6.7,6.4,7)
    // The arm with its curved gable, tall window and side door.
    m.at(f*-.5,0,0,0,()=>{
      m.box(BRICK,0,g+4.4,4,8,9.8,8,'dt');lunette(m,BRICK,8,g+9.3,2.3,8,8,ROOF,{rim:PALE,over:.35});for(const s of [-1,1])m.box(PALE,s*3.95,g+9.2,8.1,.7,.2,.5)
      belt(-2.9,8,2.3);belt(2.9,8,2.3)
      m.archFill(PALE,0,g+8.2,8.03,1.62,1.62,14,4.6);if(m.near)m.arch(0x98624c,0,g+8.2,8.05,1.95,1.95,.24,.14,14,4.8)
      for(const i of [-1,0,1])lancet(m,i*.62,g+5.8,8.06,.44,i?1.9:2.5,{trim:0xcfc8b8,glass:GLASS,t:.06})
      m.box(PALE,0,g+1.9,8.2,2.9,4,.5,'d');m.lathe(ROOF,0,g+3.95,8.1,[[1.75,0],[1.3,.45],[0,.75]],12,0);m.archFill(0xcfc8b8,0,g+3.3,8.47,.95,.6,10,.1)
      m.box(0x5a3322,0,g+1.3,8.46,1.35,2.6,.08);if(m.near){m.box(0x3f2216,0,g+1.3,8.52,.05,2.6,.04);for(const s of [-1,1])m.rod(PALE,[s*1.15,g+.1,8.5],[s*1.15,g+3,8.5],.14,8)}
      for(let k=0;k<3;k++)m.lathe(0xb5afa2,0,g-.45+k*.15,8.3,[[2.9-k*.5,-.4],[2.9-k*.5,.15],[0,.16]],m.near?20:8)
    })
  })
  m.at(10.1,0,0,-pi/2,()=>{
    const R=5.2,n=m.near?28:12;m.lathe(BRICK,0,g,0,[[R,-.9],[R,6.6]],n);m.lathe(0xcfc6b4,0,g,0,[[R+.02,2.8],[R+.14,2.85],[R+.14,3.05],[R,3.1]],n);m.lathe(PALE,0,g,0,[[R,6.4],[R+.3,6.55],[R+.3,6.8]],n);m.lathe(ROOF,0,g,0,[[R+.35,6.8],[3.2,8],[0,8.5]],n)
    for(const a of [-.95,0,.95])m.at(0,0,0,a,()=>bay(0,R+.02,1.3,3.1,2.7))
  })
  // The dome on its stepped base.
  m.at(-.5,0,0,0,()=>{
    m.box(BRICK,0,g+11.1,0,7.6,2.2,7.6,'d');m.box(PALE,0,g+12.1,0,7.9,.2,7.9);for(const a of turns(4))m.at(0,0,0,a,()=>quad(m,ROOF,[-3.95,g+12.2,3.95],[3.95,g+12.2,3.95],[2.9,g+12.9,2.9],[-2.9,g+12.9,2.9],[0,1,1]))
    drum(m,g+12.7,3.05,4.9,{wall:BRICK,trim:PALE,roof:DOME,glass:GLASS,sides:8,cap:1.9,win:.5,arches:true});cross(m,0,g+19.5,0,1.7,GOLD)
  })
  // Bell tower with a round window and a portal below the open belfry.
  m.at(-12.6,0,0,0,()=>{
    m.box(BRICK,0,g+7.4,0,5,15.8,5.4,'dt');m.box(PALE,0,g+11.3,0,5.3,.22,5.7);m.box(BRICK,0,g+13.2,0,4.9,3.9,5.3)
    for(const a of turns(4))m.at(0,0,0,a,()=>{const side=Math.abs(Math.sin(a))>.5,z=side?2.48:2.68,w=side?5.4:5
      lunette(m,BRICK,w,g+15.2,.75,z,z,ROOF,{rim:PALE,over:.25})
      m.archFill(PALE,0,g+13.9,z+.06,1.35,1.35,12,1.9);if(m.near)m.arch(0x98624c,0,g+13.9,z+.04,1.7,1.7,.22,.12,12,2)
      for(const i of [-1,0,1])lancet(m,i*.72,g+12.1,z+.08,.5,i?1.9:2.5,{trim:0xcfc8b8,glass:0x1f2424,t:.07});belt(0,z,w)
    })
    m.lathe(DOME,0,g+15.9,0,[[1.95,-.3],[1.95,.1],[1.7,.9],[1,1.5],[0,1.75]],m.near?20:8);cross(m,0,g+17.6,0,1.4,GOLD)
    m.at(-2.5,0,0,pi/2,()=>{
      m.rod(PALE,[0,g+8.3,0],[0,g+8.3,.16],1.05,m.near?20:8,1.05,true);m.reflect(()=>m.rod(0x3a4650,[0,g+8.3,.16],[0,g+8.3,.2],.72,16,.72,true));if(m.near){m.box(PALE,0,g+8.3,.22,.1,1.4,.05);m.box(PALE,0,g+8.3,.22,1.4,.1,.05)}
      m.box(PALE,0,g+3.9,.5,3.7,.35,1.3);lunette(m,PALE,3.9,g+4.05,.95,1.2,1.2,PALE);for(const s of [-1,1])for(const x of [1.5,1.05])m.rod(PALE,[s*x,g,.85],[s*x,g+3.75,.85],.16,m.near?9:5)
      m.archFill(0x8a7f9a,0,g+4.15,1.22,.7,.55,10,0);m.box(0x3e2a20,0,g+1.45,.08,1.7,2.9,.12);m.box(0xb5afa2,0,g-.3,1.3,5,.5,3,'d');m.box(0xaaa497,0,g-.55,2.6,6,.5,2,'d')
    })
  })
}
