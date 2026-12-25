// Topčider railway station: one low pink storey with an open porch towards
// the tracks. x runs along that side, z out of it. Sources are in old-town.md.
import {tint} from './kit.mjs'
import {place,up,under,around,band,walls,square,mould,fill,clock,sides} from './old-kit.mjs'
import {sign} from './lettering.mjs'

const X=-1841,Z=3677.6,{at,level}=place(X,Z),O=[-1835.97,3684.19],yaw=Math.atan2(-13.52,-.8),F=level(...O)+.35
const pink=0xe2b9a3,cream=0xe6ddca,dark=0x2b2c2d,plate=0xa9bccb,ink=0x20242a,L=13.54,D=10.4
const W={col:0x3a4348,frame:dark,trim:cream,bars:3,out:.08,wide:.24}

function board(m,x,y,z,word,w){m.box(ink,x,y,z,w,.72,.12,'b');m.box(plate,x,y,z+.02,w-.14,.58,.12,'b');if(m.near)sign(m,ink,word,x,y-.16,z+.1,.32,.16)}
function lamp(m,x,y,z){m.box(dark,x,y+.1,z+.2,.05,.05,.4);m.lathe(dark,x,y+.1,z+.4,[[.05,0],[.14,.12],[.19,.5],[.21,.54],[.03,.8]],m.near?6:4,0,false);m.box(0xd9d2bb,x,y+.42,z+.4,.27,.3,.27)}
const hood=(m,x,y,w)=>{m.box(cream,x,y,.14,w,.12,.32);m.box(cream,x,y+.12,.2,w+.14,.1,.42)}

// Old asphalt between the porch and the road.
function apron(m){
  const c=Math.cos(yaw),s=Math.sin(yaw),p=(x,z)=>{const X=O[0]+c*x-s*z,Z=O[1]+s*x+c*z,q=at(X,Z);return [q[0],level(X,Z)+.05,q[1]]}
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){const x=-3+i*3.32,z=.3+j*3.1;up(m,(i*3+j)%4?0x6d6c69:0x7b7a76,p(x,z+3.1),p(x+3.32,z+3.1),p(x+3.32,z),p(x,z))}
}
export default function build(m){
  apron(m)
  const o=at(...O),H=4.35
  // Room to the left of the porch and the doors behind the columns.
  const body=[[0,-2.3],[4.5,-2.3],[4.5,-3.4],[L,-3.4],[L,-D],[0,-D]],roof=[[0,-2.3],[4.5,-2.3],[4.5,0],[L,0],[L,-D],[0,-D]]
  m.at(o[0],F,o[1],yaw,()=>{
    walls(m,pink,body,-1.6,H);band(m,0xb9b0a0,body,-1.6,.08,.07)
    m.plan(cream,roof,H-.55,H,cream);under(m,0xd7b09b,roof,H-.55)
    band(m,cream,roof,H,H+.16,.14);band(m,cream,roof,H+.16,H+.42,.42)
    // Balustrade round the flat roof.
    m.plan(cream,roof,H+.42,H+.62,0x8d8a82)
    around(m,roof,w=>{
      const n=Math.max(1,Math.round(w/2.2)),d=w/n
      m.box(cream,0,H+1.36,-.14,w,.16,.3);for(let i=0;i<=n;i++)m.box(cream,-w/2+i*d+(i?i===n?-.2:0:.2),H+.95,-.14,.4,.7,.3,'bt')
      if(m.near)for(let i=0;i<n;i++)for(let k=0;k<6;k++)m.lathe(cream,-w/2+(i+.5)*d+(k-2.5)*(d-.6)/6,H+.6,-.14,[[.07,0],[.11,.22],[.05,.5],[.08,.7]],6);else m.box(tint(cream,.72),0,H+.95,-.16,w,.7,.06,'bt')
    })
    // Four smooth columns on a pale floor.
    m.box(0xd8d3c6,9,-.12,-1.6,9.4,.24,3.9,'d')
    for(const [x,z] of [[4.95,-.42],[7.65,-.42],[10.35,-.42],[13.05,-.42]]){
      m.box(cream,x,.1,z,.62,.24,.62,'b');m.lathe(cream,x,.2,z,[[.29,0],[.25,.12],[.25,1.6],[.21,3.3],[.27,3.36]],m.near?14:7,0,false);m.box(cream,x,3.66,z,.62,.16,.5)
      if(m.near)for(const s of sides)m.lathe(cream,x+s*.27,3.5,z,[[.12,0],[.12,.2]],8)
    }
    m.box(cream,4.72,1.95,-2.2,.44,3.7,.44,'bt')
    m.at(0,0,-3.4,0,()=>{
      for(const x of [5.9,8,10.1]){
        const w=x===5.9?1.5:1.15;square(m,x,.05,.03,w,2.75,{...W,sill:false})
        m.box(dark,x,.55,.1,w,.9,.05);m.box(dark,x,1.4,.1,.1,2.7,.05);m.box(dark,x,2.15,.1,w,.1,.05)
        const g=[[x-w/2-.42,3.05],[x,3.55],[x+w/2+.42,3.05]];fill(m,cream,g,3.02,.1);m.at(0,0,.08,0,()=>mould(m,cream,g,[[0,0],[.16,.03],[.18,.12],[0,.16]]))
      }
      square(m,12.3,.95,.03,.85,1.9,W);hood(m,12.3,3.05,1.35);for(const x of [7,9.1,11.2])m.box(cream,x,1.95,.06,.36,3.8,.12,'bt')
    })
    m.at(2.25,0,-2.3,0,()=>{square(m,.1,1,.03,1.25,2,W);hood(m,.1,3.25,1.9);lamp(m,-1.4,2.5,0);for(const x of [-2.05,2.05])m.box(tint(pink,1.05),x,2,.03,.36,3.9,.06,'bt')})
    board(m,6.3,H-.12,.16,'ТОПЧИДЕР',3);board(m,11.7,H-.12,.16,'TOPČIDER',2.6)
    m.box(ink,9,H-.1,.14,.74,.74,.2,'b');clock(m,9,H-.1,.26,.3)
    // Plain windows of the ends and the back, with the name on the south end.
    around(m,body,(w,a,b)=>{
      if(w<6||a[1]>-4&&b[1]>-4)return
      const n=w>12?4:2;for(let i=0;i<n;i++){const x=(i+.5-n/2)*w/n;square(m,x,1,.03,1.1,2,W);hood(m,x,3.25,1.7)}
      if(n===2){lamp(m,0,2.5,0);if(b[0]<1||a[0]<1)board(m,0,H-.12,.1,'TOPČIDER',2.4)}
    })
  })
}
