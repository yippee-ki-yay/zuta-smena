// TC Stankom between Toše Jovanovića and Stevana Brakusa: cream shops on two
// levels behind galleries, red steel masts with round lamps, green mansards,
// and a court under a red timbered roof.
import {tilePlots} from './tile-plots.mjs'
import {sign} from './lettering.mjs'
import {walls,mansard,inset,level,pose,facing,quad,guard,shop} from './brdo-kit.mjs'
export const site=[-3872,4120]
const plot=tilePlots([[-8,7],[-8,8]])
const CREAM=0xd9cdb4,SLAB=0xc3bcae,RED=0xc4252c,GREEN=0x7f9a80,FRAME=0x5a4a3c,RAIL=0xd9dcd8
const FASCIA=[0xe8e2d2,0x7c1f28,0xb7d3c4,0xd9a441,0xe6e6e0,0x2d5f86]
const WORDS=[['SALON',0x2c4a86],['APOTEKA',0x2f7d4b],['KAFE',0x5a3524],['PEKARA',0x8c3b1d],['OPTIKA',0x24456f],['KNJIGE',0x6d2323],['FRIZER',0x3b3b3b],['SERVIS',0x9a2a2a]]
const UP=3.35,EAVES=6.5
const lamp=(m,x,y,z)=>{m.rod(RED,[x-.42,y,z],[x+.42,y,z],.05,5);for(const s of [-1,1]){m.rod(RED,[x+s*.42,y,z],[x+s*.42,y+.2,z],.045,5);m.lit(()=>m.ball(0xf6f1e2,x+s*.42,y+.42,z,.24,.24,.24,m.near?10:6,m.near?8:4))}}
const mast=(m,x,y,z,h,lit=true)=>{m.rod(RED,[x,y,z],[x,y+h,z],.11,m.near?8:5);if(lit){lamp(m,x,y+2.4,z+.16);lamp(m,x,y+5.6,z+.16)}}
let word=0
// The lower terrace on Toše Jovanovića has its own floor level.
function block(m,id,open,west){
  const {plan,low,high}=plot(site,id),f=west?low+(high-low)*.3:high+.12,o=inset(plan,-.02)
  m.plan(CREAM,o,low-.6,f+EAVES,0x6f7471)
  mansard(m,GREEN,plan,f+EAVES+.1,2.5,1.5,.5,0x6f7471)
  walls(m,plan,(w,i,nx,nz)=>{
    if(w<4)return
    const e=open(nx,nz,w),n=Math.max(1,Math.round(w/4.2)),k=w/n
    // A brown band under the eaves, all the way round.
    m.box(0x9a8462,0,f+EAVES-.35,.05,w,.7,.12,'b')
    for(let j=0;j<n;j++){
      const x=-w/2+(j+.5)*k,q=word++
      m.box(CREAM,x-k/2,f+3.2,.12,.34,6.4,.26,'b')
      shop(m,x,f+.1,.05,k-.6,2.45,FRAME);shop(m,x,f+UP+.12,.05,k-.6,2.2,FRAME)
      m.box(FASCIA[q%6],x,f+2.86,.16,k-.4,.5,.2,'b');m.box(FASCIA[(q*5+2)%6],x,f+UP+2.62,.16,k-.4,.44,.2,'b')
      if(m.near&&e&&q%2===0){const [t,c]=WORDS[(q>>1)%8];m.box(0xf1eee4,x,f+2.86,.27,k-.8,.44,.04,'b');sign(m,c,t,x,f+2.72,.3,.29,.17)}
      // Attic windows with their own little gables.
      if(j%2===0||n<3)m.at(x,f+EAVES+.1,-.05,0,()=>{
        const h=1.75,b=1.35
        m.box(0x8fa08c,0,h/2,-.75,2*b,h,1.7,'t');m.reflect(()=>m.wall(0x3d4b54,0,h/2+.1,.12,2*b-.35,h-.4))
        if(m.near)for(const u of [-.42,.42])m.box(0xe9e6db,u,h/2+.1,.15,.09,h-.4,.08,'b')
        for(const s of [-1,1])quad(m,0x4d555b,[0,h+.6,.32],[0,h+.6,-1.7],[s*(b+.2),h,-1.7],[s*(b+.2),h,.32],[s,2,0])
        m.tri(0xe9e6db,[-b-.2,h,.3],[b+.2,h,.3],[0,h+.6,.3])
      })
    }
    if(!e)return
    // The gallery and the masts that carry it.
    m.box(SLAB,0,f+UP-.12,.85,w,.26,1.7);guard(m,RAIL,[-w/2,f+UP,1.62],[w/2,f+UP,1.62],1.05,.24)
    if(m.near||w>12)for(let j=0;j<=Math.round(w/5.4);j++){const x=-w/2+.4+(w-.8)*j/Math.round(w/5.4),y=level(m,site,x,1.75);mast(m,x,y-.3,1.75,f+EAVES+1-y,e>1)}
  })
}
function gate(m,x,z,yaw,w,deep,y0=0){
  // A gabled truss over a passage, the name in front.
  pose(m,site,x,z,yaw,()=>{
    const g=level(m,site)+y0,h=7.3,top=h+2.1
    for(const s of [-1,1])for(const d of [0,.62])m.rod(RED,[s*(w/2-d),level(m,site,s*w/2,.4)-.3,.4-d],[s*(w/2-d),g+h+.5,.4-d],.12,m.near?8:5)
    const n=m.near?Math.round(deep/1.5):2
    for(let i=0;i<=n;i++){const q=-i*deep/n;for(const s of [-1,1])m.rod(RED,[s*w/2,g+h,q],[0,g+top,q],.08,4);m.rod(RED,[-w/2,g+h,q],[w/2,g+h,q],.08,4);if(m.near){m.rod(RED,[0,g+h,q],[0,g+top,q],.06,4);for(const s of [-1,1])m.rod(RED,[s*w/4,g+h+1.05,q],[0,g+h,q],.05,4)}}
    for(const s of [-1,1])quad(m,0x9fb2b6,[s*(w/2+.2),g+h+.06,0],[s*(w/2+.2),g+h+.06,-deep],[0,g+top+.12,-deep],[0,g+top+.12,0],[s,2,0])
    m.box(0xeceae2,0,g+h+.35,.62,w+4,1.05,.24)
    for(const s of [-1,1]){const u=s*(w/2+2),p=[[u-.75,g+h-.1,.78],[u+.75,g+h-.1,.78],[u,g+h+1.3,.78]];m.tri(0xb7232a,...p);m.tri(0xb7232a,p[1],p[0],p[2]);m.tri(0x3a3f45,[u-.3,g+h+.18,.8],[u+.3,g+h+.18,.8],[u,g+h+.75,.8])}
    if(m.near)sign(m,RED,'STANKOM CENTAR',-.05,g+h+.12,.8,.5,.2)
    // First-floor bridge with its board.
    m.box(SLAB,0,g+UP-.12,-.6,w-.3,.26,1.9);guard(m,RAIL,[-w/2,g+UP,.3],[w/2,g+UP,.3],1.05,.2)
    m.box(0x4a5157,0,g+UP-.62,.34,w*.62,.66,.1);if(m.near)sign(m,0xe07a28,'MAXIMUS',0,g+UP-.76,.42,.32,.2)
  })
}
export default function stankom(m){
  word=0
  block(m,403457783,(nx,nz,w)=>w>30?(nx>0?2:.6):.6)
  block(m,403457784,(nx,nz,w)=>nx>.5?2:w>10?.6:0)
  block(m,403457782,(nx,nz,w)=>nx<-.5?2:0,true)
  block(m,403457785,(nx,nz,w)=>nx<-.5?2:w>8?.6:0,true)
  block(m,403457786,(nx,nz,w)=>nx<-.5||nz>.5?2:.6,true)
  block(m,1261408369,(nx,nz,w)=>nz>.4&&w>6?2:0)
  // Roofs over the passages on Stevana Brakusa and on Toše Jovanovića.
  gate(m,-3850.4,4111.8,facing(.79,-.61),5.6,19)
  gate(m,-3898.2,4135.2,facing(-.97,-.24),4.9,20,.4)
  // The court: a glazed roof on red trusses, and the round stage.
  const court=plot(site,403457787),top=Math.max(...[-3850,-3870,-3880].map(x=>level(m,site,x+3872,4130-4120)))+8.2
  const c=inset(court.plan,.4)
  for(let i=0;i<9;i++)pose(m,site,-3882+i*3.35,4112+i*4.55,facing(.6,.8),()=>{
    const w=[5,9,13,17,19,18,15,11,6][i]/2,cx=[1,1.5,2,1,0,0,0,-1,-1][i]
    for(const s of [-1,1]){m.rod(RED,[cx+s*w,top-1.1,0],[cx,top+1,0],.08,4);m.rod(RED,[cx+s*w,level(m,site,cx+s*w,0)-.2,0],[cx+s*w,top-1.1,0],.1,m.near?7:4);if(m.near){m.rod(RED,[cx+s*w/2,top-.05,0],[cx+s*w/2,top-1.1,0],.05,4);if(i%2)lamp(m,cx+s*w,level(m,site,cx+s*w,0)+2.4,.15)}}
    m.rod(RED,[cx-w,top-1.1,0],[cx+w,top-1.1,0],.08,4)
  })
  m.plan(0xa9bdc0,c,top+.95,top+1.05,0xa9bdc0)
  pose(m,site,-3869,4139,0,g=>{for(let r=0;r<2;r++)m.lathe(0x9c9a94,0,g,0,[[4.8-r*.55,-.8],[4.8-r*.55,.2+r*.2],[0,.2+r*.2]],m.near?28:12)
    m.rod(RED,[0,g,0],[0,top+1,0],.16,8);if(m.near)for(let i=0;i<9;i++){const a=i*.7;m.at(Math.cos(a)*3.2,g+.4,Math.sin(a)*3.2,0,()=>{m.drum(0x3a3d3b,0,.2,0,.3,.36,8);m.finish('foliage',()=>m.ball([0x4f7a42,0x6b8d4a,0x8a4a3a][i%3],0,.62,0,.38,.4,.38,7,5))})}})
}
