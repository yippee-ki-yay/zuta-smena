// Vaznesenjska crkva with its free-standing bell tower, Admirala Geprata.
// x runs along the front, z out of it. Sources are in old-town.md.
import {pi,tau,sin,cos,tint} from './kit.mjs'
import {place,up,band,box4,walls,arched,square,mould,fill,hanging,fence,edge,hip,sides} from './old-kit.mjs'

const X=114,Z=233,{at,level}=place(X,Z),O=[116.34,238.17],yaw=Math.atan2(11.79,12.9),F=level(116,239)+.35
const wall=0xd3cfc3,trim=0xeae5d9,copper=0x86b29d,patina=0xa3a988,wood=0x4b2c22,glass=0x39434a,gold=0xd8a83a,dark=0x25282a
const EAVE=[[0,.02],[.05,.2],[.2,.26],[.26,.45],[.46,.52],[.5,.55],[.58,0]],W={col:glass,frame:wood,bars:5}
const cross=(m,x,y,z,s=1)=>{m.ball(gold,x,y+.2*s,z,.24*s,.24*s,.24*s,8,5);m.box(gold,x,y+1*s,z,.12*s,1.5*s,.12*s);m.box(gold,x,y+1.25*s,z,.78*s,.13*s,.12*s)}
// Eight-sided lantern with one window on each side under a bell-shaped copper cap.
function turret(m,x,y,z,r,h,cap=1){
  const f=r*cos(pi/8),k=r*1.3*cap
  m.lathe(wall,x,y,z,[[r,0],[r,h*.5],[r,h]],8,pi/8,false)
  m.lathe(trim,x,y+h,z,[[r,-.12],[r*1.12,.02],[r*1.2,.14*r]],8,pi/8,false)
  m.lathe(copper,x,y+h+.14*r,z,m.near?[[r*1.24,0],[r*.98,k*.16],[r*.84,k*.4],[r*.62,k*.68],[r*.3,k*.88],[r*.1,k*.98],[r*.16,k*1.08],[0,k*1.2]]:[[r*1.24,0],[r*.84,k*.4],[r*.3,k*.88],[0,k*1.15]],8,pi/8,false)
  m.at(x,y,z,0,()=>m.radial(8,f,0,()=>arched(m,0,h*.22,.03,r*.3,h*.62,{...W,bars:3,trim:m.near?trim:undefined,out:.05,wide:.08})))
  return y+h+.14*r+k*1.15
}
// Square bay with a blind arch, a tall window and hanging arches below the eave.
function blind(m,w,H){
  m.archFill(tint(wall,.95),0,H-3.4,.02,w*.29,w*.29,m.near?12:6,H-3.4);m.arch(trim,0,H-3.4,.16,w*.29,w*.29,w*.12,.16,m.near?12:6,H-3.4+1)
  arched(m,0,3.4,.05,.92,3.7,{...W,trim:wood,out:.08,wide:.08});hanging(m,trim,[-w/2+.1,H-.3],[w/2-.1,H-.3],0)
}
function church(m){
  const H=10,g=8.74
  // Cross-shaped body between four corner bays.
  walls(m,wall,box4(13.4,22,0,-11.6),-3,9.6,{roof:copper});band(m,trim,box4(13.4,22,0,-11.6),9.5,9.8,.3,copper)
  for(const s of sides)for(const [z,d] of [[-2.65,5.3],[-20.9,5.2]]){
    const w=5.3,x=s*(g-w/2);walls(m,wall,box4(w,d,x,z),-3,H);band(m,trim,box4(w,d,x,z),H,H+.5,.5,copper)
    cross(m,x,turret(m,x,H+.5,z,1.75,2.9),z)
    if(z>-9)m.at(x,0,0,0,()=>blind(m,w,H))
    m.at(s*g,0,z,-s*pi/2,()=>blind(m,d,H))
  }
  // Middle of the front: hanging arches climb the gable.
  const n=[[-3.6,9.9],[0,11.4],[3.6,9.9]]
  m.box(wall,0,4.4,-1.2,7,14,1.2,'bd');m.at(0,0,-.6,0,()=>{
    fill(m,wall,n,7,.01);mould(m,trim,n,EAVE);hanging(m,trim,[-3.4,9.75],[0,11.2],0);hanging(m,trim,[0,11.2],[3.4,9.75],0)
    m.archFill(dark,0,8.35,.03,.42,.42,8);m.archFill(dark,0,8.35,.03,-.42,-.42,8);m.arch(wood,0,8.35,.12,.42,.42,.1,.1,m.near?16:8,0,0,tau)
  })
  // Long low saddle roof in patchy patina, with the back gable over the apse.
  for(const s of sides)up(m,s>0?patina:tint(patina,.93),[0,12.1,.1],[s*3.7,10.5,.1],[s*3.7,10.5,-9],[0,12.1,-9]),up(m,s>0?patina:tint(patina,.93),[0,12.1,-9],[s*7.1,9.75,-9],[s*7.1,9.75,-22.9],[0,12.1,-22.9])
  m.at(0,0,-22.65,pi,()=>{fill(m,wall,[[-6.7,9.7],[0,11.9],[6.7,9.7]],9.5,.01);mould(m,trim,[[-6.9,9.5],[0,11.75],[6.9,9.5]],EAVE.map(([a,c])=>[a*.6,c*.6]))})
  porch(m)
  // Side fronts, the wide main apse and a lower one on each side of it.
  for(const s of sides)m.at(s*6.72,0,-11.7,-s*pi/2,()=>{for(const x of [-3.1,0,3.1])arched(m,x,3.4,.04,1,x?3.7:4.6,{...W,trim,out:.08,wide:.2});hanging(m,trim,[-6,9.4],[6,9.4],0)})
  const q=m.near?20:10,apse=(x,z,r,h,rise)=>{m.lathe(wall,x,0,z,[[r,-3],[r,.4],[r,h*.5],[r,h]],q,0,false);m.lathe(trim,x,h,z,[[r,-.1],[r+.25,.12],[r+.3,.32]],q,0,false);m.lathe(copper,x,h+.3,z,[[r+.36,0],[r*.96,.1]],q,0,false);m.lathe(patina,x,h+.4,z,[[r*.97,0],[0,rise]],q,0,false)}
  apse(-.4,-22.4,5.4,8.7,1.9);for(const a of [-pi/4,0,pi/4])m.at(-.4+sin(pi+a)*5.36,0,-22.4+cos(pi+a)*5.36,-(pi+a),()=>arched(m,0,2.8,.04,.8,3.4,{...W,trim,out:.08,wide:.2}))
  for(const s of sides){apse(s*6.2,-23.1,1.9,5.2,.8);m.at(s*6.2,0,-25,pi,()=>arched(m,0,2.2,.06,.6,2.2,{...W,trim,out:.06,wide:.12}));m.at(s*6.2,0,-23.52,pi,()=>m.arch(trim,0,5.7,.12,2,2,.25,.12,m.near?12:6))}
  walls(m,wall,box4(7,7,0,-11.7),9.8,12.4,{foot:.4,head:.4,roof:copper});band(m,trim,box4(7,7,0,-11.7),12.3,12.6,.25,copper)
  cross(m,0,turret(m,0,12.6,-11.7,3.1,4.6),-11.7,1.3)
}
function porch(m){
  const w=5,z=1.5,l=[[-w/2-.35,5.7],[0,6.75],[w/2+.35,5.7]]
  walls(m,trim,box4(w,2.6,0,z-1.3),-2,5.75);m.at(0,0,z,0,()=>{
    fill(m,trim,[[-w/2,5.8],[0,6.7],[w/2,5.8]],5.6,.01);mould(m,trim,l,EAVE);hanging(m,trim,[-w/2+.1,5.55],[0,6.5],0,.55);hanging(m,trim,[0,6.5],[w/2-.1,5.55],0,.55)
    m.archFill(wood,0,3.4,.03,1.45,1.45,m.near?14:7,3.4);m.arch(tint(trim,.95),0,3.4,.1,1.45,1.45,.5,.1,m.near?14:7,3.4);m.archFill(gold,0,3.55,.06,1.2,1.2,m.near?14:6,.25)
    if(m.near){
      m.ball(0xf0cf78,0,4.3,.08,.38,.38,.03,12,6);m.ball(0x8d2c29,0,3.72,.09,.7,.42,.05,10,5);m.ball(0x2a4d5c,.22,3.75,.12,.2,.42,.05,8,5);m.ball(0x4a2d1f,0,4.3,.11,.2,.27,.04,8,5);m.ball(0xb98a62,0,4.26,.13,.13,.19,.04,7,5)
      m.box(0x2f1d17,0,3.12,.1,2.9,.2,.12);m.box(0x2f1d17,0,1.5,.08,.08,3,.08);for(const s of sides)for(const y of [.8,2.2])m.box(0x17181a,s*.65,y,.1,1,.07,.05)
    }
    for(let i=0;i<4;i++)m.box(i%2?0xb8b3a7:0xc6c1b5,0,-.09-i*.17,.6+i*.17,4.2+i*.3,.17,1.2+i*.34)
  })
  for(const s of sides)up(m,copper,[0,7.32,z+.55],[s*2.9,6.25,z+.55],[s*2.9,6.25,-.7],[0,7.32,-.7])
  cross(m,0,7.2,z,.75)
}
function tower(m){
  const w=6.5,b=level(102.7,220.5)-F,r=2.15,p=box4(w,w)
  m.at(-21.94,b,-3.86,0,()=>{
    walls(m,0xaba699,box4(w+.36,w+.36),-2,1,{foot:.6,head:.4});walls(m,0xd0cabc,p,1,19.4)
    walls(m,0xd0cabc,box4(w-1,w-1),19.4,20.6,{foot:.3,head:.3});m.plan(copper,box4(w-.9,w-.9),20.55,20.7,copper)
    m.radial(4,w/2,0,i=>{
      const n=m.near?14:7
      for(const s of sides){m.box(0xd8d2c5,s*2.75,9.8,.08,1,17.6,.16,'bd');m.at(0,0,.12,0,()=>mould(m,trim,s<0?[[-3.35,17.6],[-2.1,17.6]]:[[2.1,17.6],[3.35,17.6]],EAVE))}
      // Round gable over three openings on two columns.
      m.archFill(0xd8d2c5,0,17.6,.17,r+.9,r+.72,n);m.archFill(tint(wall,.94),0,17.5,.19,r-.1,r-.15,n,3.4);m.arch(trim,0,17.6,.42,r+.1,r-.05,.62,.4,n)
      for(const x of [-1.25,0,1.25]){arched(m,x,14.2,.21,x?.72:.84,x?3.7:4.4,{col:dark});if(m.near)for(let k=0;k<9;k++)m.wall(0x4a4c4b,x,14.5+k*.32,.25,x?.7:.82,.05)}
      for(const x of [-.63,.63])m.lathe(trim,x,14.2,.28,[[.17,0],[.12,.15],[.12,2],[.24,2.3],[.24,2.5]],m.near?8:4)
      m.box(trim,0,14.05,.24,4.6,.16,.36,'b')
      if(i!==0)arched(m,0,7.2,.03,.72,2.6,{col:dark,trim:tint(wall,.9),out:.05,wide:.1})
    })
    cross(m,0,turret(m,0,20.7,0,2.35,.6,.85),0)
    // Gabled doorway towards the street.
    m.at(0,0,w/2,0,()=>{
      m.box(trim,0,2,.5,3,5,1,'bd');fill(m,trim,[[-1.7,4.3],[0,5.5],[1.7,4.3]],4,1.01);m.at(0,0,1,0,()=>mould(m,trim,[[-1.85,4.2],[0,5.45],[1.85,4.2]],EAVE.map(([a,c])=>[a*.7,c*.6])))
      for(const s of sides)up(m,copper,[0,5.86,1.3],[s*1.9,4.6,1.3],[s*1.9,4.6,0],[0,5.86,0])
      m.archFill(wood,0,2.5,1.03,.8,.8,m.near?10:5,2.4);m.arch(trim,0,2.5,1.16,.8,.8,.3,.14,m.near?10:5,2.4);arched(m,0,7.6,.03,.72,2.4,{col:dark,trim:tint(wall,.9),out:.05,wide:.1})
    })
  })
}
// Low parish house west of the tower: white walls, one storey, old brown tiles.
const PARISH=[[61.5,213.46],[89.34,235.81],[95.08,228.06],[85.1,219.84],[77.51,214.3],[89.13,203.39],[81.35,195.27],[67.07,207.99]]
function parish(m){
  const p=PARISH.map(q=>at(...q)),b=level(75,213)+.4
  walls(m,0xe6e3da,p,b-3,b+3.7);hip(m,0x935747,p,b+3.7,{run:4,rise:2.5})
  p.forEach((q,i)=>edge(m,q,p[(i+1)%8],w=>{for(let k=0,n=Math.floor(w/2.9);k<n;k++)square(m,(k+.5-n/2)*2.9,b+1,.02,1.05,1.7,{col:glass,trim:0xd4d0c4,frame:0x3b2f29,bars:3,out:.06})}))
}
function yard(m){
  // Benches with red-brown slats round the small lawn, and black lamps.
  for(const [x,z,a] of [[-14.2,1.5,.25],[-13.6,6.4,.1],[-19,8.6,-.2]]){
    const c=cos(yaw),s=sin(yaw),y=level(O[0]+c*x-s*z,O[1]+s*x+c*z)-F
    m.at(x,y,z,a,()=>{for(const u of [-1.2,0,1.2])m.box(0x9d9d98,u,.35,0,.14,.95,.5,'b');for(let i=0;i<3;i++)m.box(0x7d4028,0,.47,-.16+i*.17,3,.05,.13);for(const h of [.72,.92])m.box(0x7d4028,0,h,-.27,3,.12,.05)})
  }
  for(const [x,z] of [[-10,9.2],[7.5,7.6]]){
    const c=cos(yaw),s=sin(yaw),y=level(O[0]+c*x-s*z,O[1]+s*x+c*z)-F
    m.lathe(0x1f2122,x,y,z,[[.17,-.2],[.13,.5],[.055,.7],[.045,3.2]],m.near?8:4);m.lathe(0x1f2122,x,y+3.2,z,[[.05,0],[.2,.1],[.26,.5],[.3,.55],[.05,.85]],m.near?6:4,0,false)
  }
}
export default function build(m){
  const o=at(...O)
  m.at(o[0],F,o[1],yaw,()=>{church(m);tower(m);yard(m)});parish(m)
  for(const p of [[[94.1,238.01],[106.4,247.6]],[[110.1,250.7],[119.26,258.79],[154.55,289.05]]])fence(m,at,level,p,{wall:.35,rail:1.15,stone:0xbab5a8,pier:.42})
}
