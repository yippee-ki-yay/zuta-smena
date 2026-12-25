// Univerzitetska biblioteka „Svetozar Marković“, Bulevar kralja Aleksandra 71.
// x runs along the boulevard from the portico, z towards it. See old-town.md.
import {pi,sin,cos,tint} from './kit.mjs'
import {place,up,box4,walls,arched,square,mould,fill,urn,fence,sides} from './old-kit.mjs'
import {sign} from './lettering.mjs'

const X=1165,Z=430,{at,level}=place(X,Z),O=[1153.36,439.82],D=[11.68,6.97],yaw=Math.atan2(D[1],D[0]),F=level(1159,446)+1.5
const c0=cos(yaw),s0=sin(yaw),world=(x,z)=>[O[0]+c0*x-s0*z,O[1]+s0*x+c0*z],ground=(x,z)=>level(...world(x,z))-F
const beige=0xe6d2b6,white=0xf0ebe0,joint=0xc9c1b2,trim=0xf0dfc6,base=0xcdb497,glass=0x55686b,frame=0xeeece4,copper=0x8fae9f,granite=0xb3a99b,iron=0x2b2d2f
const C=6.8,B=-7.3,H=11.6,EAVE=[[-1.35,.02],[-1.25,.16],[-1.1,.18],[-1.05,.05],[-.3,.05],[-.25,.25],[0,.3],[.04,.85],[.34,.95],[.42,0]]
const W={glass:true,col:glass,frame,trim,out:.14,wide:.24}

const joints=(m,x,w,y0,y1,z=.012)=>{if(m.near)for(let y=y0;y<y1;y+=.52)m.wall(joint,x,y,z,w,.045)}
// Tall window of the ground floor below a smaller one with a baluster panel.
function windows(m,x){
  square(m,x,.7,.02,1.35,3,{...W,bars:3});square(m,x,5.9,.02,1.35,3,{...W,bars:3});m.box(trim,x,9.2,.16,2.1,.24,.36)
  if(m.near){m.box(trim,x,9.5,.14,.5,.55,.3);m.box(trim,x,3.95,.16,2.1,.2,.32);m.box(tint(base,1.02),x,5.35,.1,1.9,.95,.2);for(let i=-3;i<4;i++)m.lathe(white,x+i*.21,5.05,.24,[[.05,0],[.08,.15],[.04,.38],[.06,.5]],6)
    for(let i=-1;i<2;i+=2)m.wall(frame,x+i*.34,3,.075,.05,1.1)}
}
function column(m,x,z,r,h,rich){
  const n=m.near?14:7
  m.lathe(beige,x,0,z,[[r*1.42,0],[r*1.42,.18],[r*1.2,.3],[r*1.24,.42],[r,.55],[r*.97,h*.4],[r*.84,h-r*2.4]],n)
  if(!m.near){m.box(trim,x,h-r*1.1,z,r*2.4,r*2.2,r*2.4,'d');return}
  if(rich){
    // Corinthian capital: two rings of leaves and curled corners.
    m.lathe(trim,x,h-r*2.4,z,[[r*.9,0],[r*.86,.1],[r*.95,r*1.4],[r*1.25,r*2]],n);m.at(x,h-r*2.4,z,0,()=>{
      m.radial(8,r*.95,0,()=>m.ball(tint(base,1.05),0,r*.5,0,r*.24,r*.5,r*.2,5,4));m.radial(8,r*1.02,0,()=>m.ball(trim,0,r*1.15,0,r*.24,r*.5,r*.24,5,4),pi/8)
      m.radial(4,r*1.4,0,()=>m.ball(trim,0,r*1.85,0,r*.3,r*.3,r*.3,6,4),pi/4)})
    m.box(trim,x,h-r*.17,z,r*2.7,r*.34,r*2.7)
  }else{
    m.box(trim,x,h-r*.3,z,r*2.6,r*.5,r*2.2);for(const s of sides)for(const k of [0,1])m.at(x+s*r*1.02,h-r*.95,z,k*pi,()=>{m.archFill(trim,0,0,r*.95,r*.62,r*.62,7);m.archFill(trim,0,0,r*.95,-r*.62,-r*.62,7);m.arch(base,0,0,r*1.02,r*.36,r*.36,r*.12,.06,9,0,0,2*pi)})
    m.lathe(trim,x,h-r*2.4,z,[[r*.84,0],[r*1,r*.2],[r*1,r*1.9]],n)
  }
}
function blocks(m){
  const main=[[C-30.6,B],[C+30.6,B],[C+30.6,-16.2],[C-30.6,-16.2]],mid=box4(54,8,C,-18),rear=box4(38.4,18,C,-23.1)
  for(const p of [main,mid,rear]){walls(m,white,p,-3,H,{roof:copper});walls(m,base,p.map(([x,z])=>[C+(x-C)*1.004,z+(z>-10?.12:-.12)]),-3,-.1,{foot:.5,head:.4,roof:trim});m.plan(copper,p,H,H+.45,copper)}
  // Plain windows of the ends and the back.
  for(const s of sides)m.at(C+s*30.6,0,-11.75,-s*pi/2,()=>{windows(m,0);joints(m,0,4.4,.3,9.4);for(const u of sides){m.box(beige,u*3.3,5.2,.12,2.1,10.6,.24,'bd')};mould(m,trim,[[-4.45,H],[4.45,H]],EAVE)})
  for(const s of sides)m.at(C+s*19.2,0,-26,-s*pi/2,()=>{for(const x of [-4,0,4])windows(m,x)})
  m.at(C,0,-32.1,pi,()=>{for(let i=-3;i<4;i++)windows(m,i*5)})
}
function front(m){
  m.at(C,0,B,0,()=>{
    for(const s of sides){
      // Wing: three windows with pairs of Ionic columns between them.
      for(const x of [9.6,15.2,20.8]){windows(m,s*x);joints(m,s*x,2.9,.3,9.8)}
      for(const x of [12.4,18])for(const u of sides)column(m,s*x+u*.66,.55,.44,10.1)
      for(const x of [7.4,22.6])m.box(beige,s*x,5.1,.12,.9,10.2,.24,'bd')
      m.box(base,s*15.2,-1.6,.6,16.6,3.4,1.2,'b')
      mould(m,trim,s<0?[[-23,H],[-6.8,H]]:[[6.8,H],[23,H]],EAVE.map(([y,z])=>[y,z+1]));m.box(trim,s*15,H-.9,.5,16.2,1.4,1,'bd')
      // End pavilion with broad corner pilasters and carved corner blocks.
      m.at(s*26.7,0,0,0,()=>{
        m.box(white,0,5.7,.5,7.8,11.6,1,'bd');m.box(base,0,-1.6,.62,8.1,3.2,1.24,'bd')
        m.at(0,0,1,0,()=>{windows(m,0);joints(m,0,3.4,.3,9.6);for(const u of sides){m.box(beige,u*2.9,5.1,.12,2,10.2,.24,'bd');if(m.near)m.ball(trim,u*2.9,10.85,.2,.5,.42,.14,8,5)};mould(m,trim,[[-3.95,H],[3.95,H]],EAVE)})
        m.box(beige,0,H+.75,-1.6,7.6,1,4.6,'d')
        for(const u of sides){m.box(white,u*3.3,H+1.3,.3,.9,1.3,.9);if(m.near)m.ball(white,u*3.3,H+2.15,.3,.5,.4,.3,7,4)}
        if(m.near)for(let i=0;i<4;i++)m.box(0x353a38,0,H+1.5+i*.4,-1.6,5.2-i*.7,.12,3.2-i*.4);m.box(0x3d4341,0,H+2,-1.6,3.4,1.6,1.8,'d')
      })
    }
    if(m.near)for(let x=7.4;x<23;x+=.8)for(const s of sides)m.box(trim,s*x,H-.13,1.5,.3,.24,.5,'b')
  })
}
function portico(m){
  const h=11.2,hw=6.8
  m.at(C,0,0,0,()=>{
    m.box(tint(granite,1.06),0,-1.7,-3.4,13.6,3.4,7.8,'b')
    for(const x of [-5.7,-2,2,5.7]){m.box(base,x,.35,-1.1,1.9,2.4,1.9,'b');m.at(0,1.5,0,0,()=>column(m,x,-1.1,.66,h-1.5,true))}
    // Entrance wall: three tall arches over the doors.
    m.at(0,0,B+.12,0,()=>{
      m.box(beige,0,5.6,.05,13.4,11.2,.1,'bd')
      for(const x of [-3.9,0,3.9]){arched(m,x,5.9,.12,1.9,4,{...W,bars:3});m.box(trim,x,5.2,.22,2.4,.9,.24,'b');if(m.near)for(let i=-4;i<5;i++)m.lathe(white,x+i*.22,4.9,.36,[[.05,0],[.08,.15],[.04,.38],[.06,.5]],5);if(x)square(m,x,.6,.12,1.6,3,{...W,bars:3})}
      for(const x of [-6.1,-1.95,1.95,6.1])m.box(tint(beige,.96),x,5.2,.2,.9,10.4,.2,'bd')
      m.box(0x2e211a,0,1.8,.14,1.9,3.6,.1,'bd');for(const s of sides){m.box(trim,s*1.15,1.9,.2,.36,3.8,.26,'b');if(m.near){m.box(0x3d2a20,s*.46,1.3,.2,.8,2.3,.06);m.lathe(0x2f3436,s*1.6,3.75,.55,[[.05,.6],[.28,.2],[.05,.15],[.05,0]].reverse(),7,0,false)}}
      m.box(0xf2efe6,0,4.2,.24,3.1,.72,.1);if(m.near){sign(m,0x2a2a28,'УНИВЕРЗИТЕТСКА БИБЛИОТЕКА',0,4.24,.31,.15);sign(m,0x2a2a28,'СВЕТОЗАР МАРКОВИЋ',0,3.98,.31,.13)}
    })
    // Entablature, soffit and pediment with a carved field.
    m.box(beige,0,h+.6,-3.6,13,1.2,7.2,'t');m.box(tint(beige,.93),0,h-.02,-3.7,12.8,.06,7,'t')
    const top=h+1.75,e=EAVE.map(([y,z])=>[y,z])
    mould(m,trim,[[-hw,top],[hw,top]],e);for(const s of sides)m.at(s*(hw-.3),0,-3.6,-s*pi/2,()=>mould(m,trim,[[-3.6,top],[3.6,top]],e))
    m.box(beige,0,top-.5,-3.6,13,1.1,7.2,'d')
    const l=[[-hw-.9,top+.42],[0,top+3.1],[hw+.9,top+.42]]
    fill(m,tint(beige,.97),l,top+.3,.02);mould(m,trim,l,[[-.35,.03],[-.2,.35],[.05,.4],[.08,.85],[.36,.95],[.42,.95]])
    for(const s of sides)up(m,copper,[0,top+3.52,.95],[s*(hw+1),top+.84,.95],[s*(hw+1),top+.84,-9],[0,top+3.52,-9])
    if(m.near){
      for(let x=-6.6;x<6.7;x+=.75)m.box(trim,x,top-.13,.5,.3,.24,.5,'b')
      for(const x of [-5.7,-2,2,5.7]){m.arch(trim,x,h+.75,.12,.34,.34,.14,.12,12,0,0,2*pi);for(const s of sides)m.box(trim,x+s*.5,h+.7,.08,.14,.6,.12,'b')}
      for(let i=-4;i<5;i++)m.ball(trim,i*.55,top+.95+.32*(4-Math.abs(i))*.5,.08,.36,.26,.12,6,4)
      m.ball(white,0,top+4.05,.5,.55,.65,.25,8,5);for(const s of sides)m.ball(white,s*7.2,top+1.4,.5,.42,.5,.25,7,4)
    }
    // Steps between the pedestals and stone flower bowls.
    const n=Math.max(4,Math.round(-ground(C,1.6)/.17));for(let i=0;i<n;i++)m.box(i%2?granite:tint(granite,1.08),0,-.09-i*.17,.4+i*.17,12.6,.17,.8+i*.34)
    for(const s of sides)m.lathe(0xd9d0c0,s*7.6,ground(C+s*7.6,1.2),1.2,[[.3,-.2],[.2,.25],[.62,.6],[.7,.78]],m.near?10:5)
  })
}
// Iron railing with granite gate piers that carry urns.
function railing(m){
  for(let i=0;i<18;i++){const x=i<9?-23.6+i*2.87:14.2+(i-9)*2.87,y=ground(x,3.4);m.box(iron,x,y+.85,3.4,.26,1.7,.26,'d');m.lathe(iron,x,y+1.7,3.4,[[.2,0],[.24,.08],[.1,.18],[.2,.36],[.12,.54],[0,.6]],m.near?7:4)}
  for(const x of [2.2,11.4]){const y=ground(x,3.4);m.box(granite,x,y+.9,3.4,1.45,2.2,1.45,'d');m.box(tint(granite,1.06),x,y+2.1,3.4,1.1,.4,1.1,'d');m.box(granite,x,y+2.45,3.4,.75,.35,.75,'d');urn(m,tint(granite,.9),x,y+2.4,3.4,1.05)}
}
export default function build(m){
  const o=at(...O)
  m.at(o[0],F,o[1],yaw,()=>{blocks(m);front(m);portico(m);railing(m)})
  for(const [a,b] of [[-23.6,2.2],[11.4,37.2]])fence(m,at,level,[world(a,3.4),world(b,3.4)],{wall:.22,rail:1.25,stone:granite,iron,pier:0,gap:.2,step:3.3})
}
