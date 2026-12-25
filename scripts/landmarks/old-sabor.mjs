// Saborna crkva, Kneza Sime Markovića 3. Sources are listed in old-town.md.
import {pi,sin,cos,lerp,tint} from './kit.mjs'
import {place,up,away,band,box4,arched,square,clock,urn,loft,chamfer,fence,walls,sides} from './old-kit.mjs'
import {cross,mosaic} from './church.mjs'

const X=-633.6,Z=-883.1,yaw=Math.atan2(.725,.689),{at,level}=place(X,Z)
const cream=0xf0e4ca,trim=0xf5ecd8,base=0xc9c1b1,skirt=0x55524e,copper=0x9fcfb2,rib=0x7fb298,dark=0x2f5d52,gold=0xd9a936,shutter=0x34302c
const W=9.3,L=35.2,T=13,F=1.5,A=8,C=-5.4,G=[0x2f6355,0x38705f]
const apse=(r,n,k=1)=>Array.from({length:n+1},(_,i)=>{const a=pi*i/n;return [r*cos(a),-L-r*sin(a)*k]})
const body=(m,o=0)=>[[-W-o,o],[W+o,o],...apse(W+o,m.near?18:8)]

function nave(m){
  walls(m,cream,body(m),-5,T-.8)
  m.plan(base,body(m,.16),-5,1.1,trim)
  band(m,trim,body(m),10.9,11.15,.12);band(m,trim,body(m),T-.85,T-.5,.32);band(m,trim,body(m),T-.5,T-.1,.75,skirt)
  // Low dark skirt, then the green barrel vault with its half dome.
  const n=m.near?18:8,q=m.near?12:6
  const eave=body(m,.72),inner=[[-7.7,-1.2],[7.7,-1.2],...apse(7.7,n)]
  eave.forEach((a,i)=>{const j=(i+1)%eave.length;up(m,skirt,[a[0],T-.1,a[1]],[eave[j][0],T-.1,eave[j][1]],[inner[j][0],T+.95,inner[j][1]],[inner[i][0],T+.95,inner[i][1]])})
  const p=(i,z)=>{const a=pi*i/q;return [7.45*cos(a),T+.9+4*sin(a),z]},Z0=-A-.8,zs=m.near?6:1
  for(let i=0;i<q;i++)for(let j=0;j<zs;j++)up(m,i%2?copper:tint(copper,.96),p(i,lerp(Z0,-L,j/zs)),p(i+1,lerp(Z0,-L,j/zs)),p(i+1,lerp(Z0,-L,(j+1)/zs)),p(i,lerp(Z0,-L,(j+1)/zs)))
  if(m.near)for(let j=0;j<=16;j++)for(let i=0;i<q;i++)m.rod(rib,p(i,lerp(Z0,-L,j/16)),p(i+1,lerp(Z0,-L,j/16)),.035,3)
  const d=(i,j)=>{const a=pi*i/n,b=pi/2*j/6;return [7.45*cos(a)*cos(b),T+.9+4*sin(b),-L-7.45*sin(a)*cos(b)]}
  for(let i=0;i<n;i++)for(let j=0;j<6;j+=m.near?1:3)up(m,tint(copper,.97+.03*(i%2)),d(i,j),d(i+1,j),d(i+1,j+(m.near?1:3)),d(i,j+(m.near?1:3)))
  if(m.near){for(let i=0;i<=n;i++)for(let j=0;j<6;j++)m.rod(rib,d(i,j),d(i,j+1),.035,3);m.lathe(dark,0,T+4.8,-L,[[.5,0],[.22,.5],[.12,1.1],[.3,1.4],[0,1.75]],8)}
}
// Tall shuttered window in a shallow arched niche.
function bay(m,round){
  if(round){
    if(m.near)m.arch(trim,0,8.3,.14,1.55,1.55,.24,.14,12,.5)
    m.archFill(tint(cream,.86),0,8.3,.03,1.5,1.5,m.near?10:5,.1)
    if(m.near)m.arch(tint(trim,.9),0,8.3,.09,.62,.62,.12,.08,8)
  }
  square(m,0,3.5,.03,1.9,4.7,{col:shutter,trim,frame:0x4a443d,bars:5})
}
function flank(m,s){
  // Pilaster pairs between five bays; the side door is under the third.
  for(const [i,z] of [-4.6,-11.6,-17.8,-24,-30.8].entries())m.at(s*W,0,z,-s*pi/2,()=>{
    if(i===2){
      if(m.near)m.arch(trim,0,8.3,.14,1.55,1.55,.24,.14,12,.5)
      m.archFill(tint(cream,.86),0,8.3,.03,1.5,1.5,m.near?10:5,.1)
      square(m,0,5,.03,1.9,3.2,{col:shutter,trim,frame:0x4a443d,bars:3})
      square(m,0,.1,.05,1.7,3.3,{col:0x5b3a27,trim,wide:.3,out:.25,sill:false})
      m.box(trim,0,3.95,.3,2.8,.24,.7);m.box(base,0,-1.6,1.1,3.2,3.4,2.2,'d')
    }else bay(m,i%2===1)
  })
  for(const z of [-.7,-7.4,-8.7,-14.2,-21.3,-27.2,-28.5,-34.6])m.box(trim,s*(W+.08),(T-.85)/2,z,.36,T-.85,.95,'td')
  if(m.near)for(const z of [-8.05,-34.05])m.rod(0x3c3733,[s*(W+.3),0,z],[s*(W+.3),T-.8,z],.08,5)
}
function front(m){
  for(const x of [-8.55,-3.6,3.6,8.55])m.box(trim,x,(T-.85)/2,.06,1.25,T-.85,.4,'td')
  // Door with a cornice, three icons on gold ground and the mosaic gable.
  square(m,0,.1,.05,2.5,4.6,{col:0x4a2e1e,trim,wide:.42,out:.3,sill:false})
  m.box(trim,0,5.35,.35,4.1,.3,.85)
  for(let i=0;i<5;i++)m.box(i%2?0xbab3a5:0xc6bfb0,0,-.1-i*.34,1.6+i*.36,5+i*.7,.34,3.2+i*.72,'d')
  for(const [x,y,w,h] of [[-6.05,4.6,2.1,3.6],[6.05,4.6,2.1,3.6],[0,6.4,2.3,3.5]]){
    square(m,x,y,.04,w,h,{col:0xb9913f,trim,wide:.24,out:.2})
    if(m.near){m.ball(0x7c3230,x,y+h*.42,.06,w*.26,h*.3,.05,8,5);m.ball(0x3a4a66,x+.12,y+h*.36,.09,w*.17,h*.22,.04,8,5);m.ball(0xc89a72,x,y+h*.76,.08,.24,.3,.05,8,5);m.arch(0xe8c65a,x,y+h*.76,.09,.33,.38,.07,0,12,0,0,2*pi)}
  }
  const g=[[-W-.75,.75],[W+.75,.75]]
  m.gable(trim,0,T-.1,.62,2*W+1.3,3.55,3.2,skirt)
  const t=(x,y)=>[x,T+.3+y,.66]
  m.tri(0xc39a42,t(-6.7,0),t(6.7,0),t(0,2.45))
  if(m.near){
    m.at(0,T-.55,.68,0,()=>mosaic(m,0,.75,0,1.05,0xc39a42,0x35507a))
    for(const s of sides)for(const [x,c] of [[2.2,0x7a3a36],[3.5,0x51657f]])m.ball(c,s*x,T+.85,.68,.4,.5,.05,7,5)
  }
  for(const s of sides){
    const a=[s*g[1][0],T+.02,.7],b=[0,T+3.62,.7]
    m.rod(trim,a,b,.22,m.near?6:4);m.rod(skirt,[a[0],a[1]+.2,.45],[0,b[1]+.2,.45],.26,4)
  }
}
// Stepped attic behind the gable with stone urns and scroll buttresses.
function attic(m){
  m.box(cream,0,T+1.7,-1.6,16.4,3.6,2.6,'d');m.box(trim,0,T+3.6,-1.6,16.9,.26,3,'')
  m.box(cream,0,T+4.5,-1.6,12.4,1.8,2.4,'d');m.box(trim,0,T+5.45,-1.6,12.9,.24,2.8,'')
  for(const s of sides){
    urn(m,trim,s*7.4,T+3.72,-1.5,1.15);urn(m,trim,s*5.75,T+5.56,-1.5,1.15)
    const n=m.near?8:3,c=t=>[s*(A/2+1.75*(1-sin(t*pi/2))),T+5.5+3.4*(1-cos(t*pi/2))]
    for(let i=0;i<n;i++){
      const a=c(i/n),b=c((i+1)/n),r=[0,T+4,-1.6]
      for(const [u,v] of [[-.9,1],[-2.3,-1]])away(m,cream,[0,T,u-v],[a[0],a[1],u],[b[0],b[1],u],[s*A/2,b[1],u],[s*A/2,a[1],u])
      away(m,trim,r,[a[0],a[1],-.8],[b[0],b[1],-.8],[b[0],b[1],-2.4],[a[0],a[1],-2.4])
    }
  }
}
function tower(m){
  const H=24.6,E=36.4,B=7.5
  m.at(0,0,C,0,()=>{
    walls(m,cream,box4(A,A),T,H)
    band(m,trim,box4(A,A),H-1.1,H-.85,.1);band(m,trim,box4(A,A),H-.4,H,.3);band(m,trim,box4(A,A),H,H+.45,.62)
    walls(m,cream,box4(B,B),H,E+.3)
    band(m,trim,box4(B,B),H+.45,H+1.1,.22)
    band(m,trim,box4(B,B),E-.5,E-.1,.3);band(m,trim,box4(B,B),E-.1,E+.3,.72,G[0])
    m.radial(4,0,0,()=>{
      m.archFill(shutter,0,21.1,A/2+.03,1.15,.95,m.near?10:5);if(m.near)m.arch(trim,0,21.1,A/2+.16,1.15,.95,.2,.16,10)
      const z=B/2
      for(const s of sides)m.box(trim,s*(z-.55),(H+E)/2+.3,z+.05,1.1,E-H-1.6,.3,'td')
      if(m.near)for(const s of sides){for(let j=0;j<3;j++)m.box(trim,s*(z-.55),E-1.25+j*.26,z+.16+j*.06,1.2+j*.14,.26,.36,'b');m.box(trim,s*1.75,H+5.3,z+.08,.5,5.2,.24,'td')}
      // Balustrade, louvred opening and the clock under one arch.
      m.box(shutter,0,H+4.75,z-.02,2.05,4.3,.1,'bd');m.box(trim,0,H+2.5,z+.18,4,.22,.5,'b');m.box(trim,0,H+1.25,z+.14,4,.2,.4,'b')
      if(m.near){for(let i=0;i<7;i++)m.lathe(trim,-1.35+i*.45,H+1.35,z+.2,[[.09,0],[.16,.3],[.07,.75],[.12,1.05]],6);for(let i=0;i<9;i++)m.wall(0x514b44,0,H+2.85+i*.45,z+.05,2,.1);m.wall(0x514b44,0,H+4.75,z+.06,.1,4.3)}
      m.arch(trim,0,H+8.55,z+.2,1.72,1.72,.3,.2,m.near?16:7,.9);clock(m,0,H+8.6,z+.08,1.02)
      m.gable(trim,0,E+.3,z+.62,B+1.3,1.5,2.4,G[0])
      if(m.near)m.gable(tint(cream,.9),0,E+.5,z+.65,B-1,1,.1)
    })
    spire(m,E+.3)
  })
}
function spire(m,y){
  const k=m.near?6:1,near=m.near,S=chamfer(k,.36),n=S.length,rows=k+1
  // Gilded gadroons alternate with the patina on the broad sides.
  const gilt=(a,b)=>near?i=>i%rows===k?a:i%rows%2?a:b:a
  loft(m,0,y,0,S,[[3.95,0],[3.95,1.1,G[1]],[3.4,1.35,gold],[2.95,1.75,G[0]],[2.55,2.6,G[1]],[2.35,3.6,G[0]],[2.5,4.1,G[0]],
    [3.5,4.35,G[0]],[3.95,4.95,G[1]],[3.95,5.5,gilt(G[0],gold)],[3.55,6.25,gilt(G[1],gold)],[2.7,6.9,G[1]],[2.2,7.35,G[0]],[1.95,7.75,gold],[1.72,8,G[0]],
    [1.6,8.2,G[0]],[1.55,10.6,G[1]],[1.8,10.75,gold],[2.25,10.95,G[0]],[2.2,11.2,G[1]],[1.45,11.7,G[0]],[1.15,12.2,G[1]],
    [1.6,12.5,G[0]],[1.72,12.95,gilt(G[0],gold)],[1.5,13.4,gilt(G[1],gold)],[1.05,13.8,G[1]],[.8,14.3,G[0]],[.62,15.4,G[1]],[.42,17.1,G[0]],[.62,17.25,gold],[.6,17.45,gold],[.2,17.7,G[0]],[.16,18,gold]])
  m.radial(4,0,y,()=>{
    // Gold relief on the flare, louvres in the lantern.
    const w=(c,b,h,z0,z1,l,o=.05)=>m.face(c,[-l,b,z0+o],[l,b,z0+o],[l,b+h,z1+o],[-l,b+h,z1+o])
    w(gold,2.05,1.35,2.75,2.36,1);if(near){w(G[0],2.2,1.05,2.72,2.4,.82,.09);m.ball(gold,-.36,2.75,2.62,.24,.4,.1,6,4);m.ball(gold,.36,2.75,2.62,.24,.4,.1,6,4)}
    w(0x1f3a35,8.6,1.75,1.6,1.56,.62)
    if(!near)return
    for(let i=0;i<6;i++)w(0x3c7565,8.68+i*.28,.12,1.6,1.57,.58,.07)
    for(const s of sides)m.box(gold,s*.8,9.4,1.62,.12,1.9,.1,'b')
    for(let i=-1;i<2;i++)m.ball(gold,i*.55,14.6-.35*Math.abs(i),.85,.12,.3,.08,5,4)
  })
  m.radial(4,0,y,()=>{
    // Scrolls with gilded urns on the four corners.
    m.at(0,0,3.75,0,()=>{
      m.lathe(gold,0,1.35,.1,[[.3,0],[.14,.35],[.38,.65],[.38,1.15],[.1,1.45],[.12,1.65],[0,1.85]],near?8:4)
      if(near)m.at(0,1.5,-.35,pi/2,()=>m.arch(G[1],-.35,.3,.18,.3,.3,.22,.36,10,0,0,1.6*pi))
    })
    if(near)m.lathe(gold,0,11.1,1.95,[[.16,0],[.07,.2],[.2,.4],[.2,.7],[0,1]],6)
  },pi/4)
  m.ball(gold,0,y+18.5,0,.6,.58,.6,near?12:6,near?8:4)
  // The cross stands parallel to the front.
  cross(m,0,y+19,0,3.1,0xe0ac3a)
}
// Stone wall and railing of the churchyard, with tall gate piers.
export const yard=[[[-647.5,-886],[-655.7,-896.3]],[[-636.8,-874.6],[-630.2,-867.5],[-622.7,-859.97],[-618.2,-859.8],[-604.2,-873.9]],[[-600.4,-877.7],[-578.7,-898.1]]]
function garden(m){
  for(const p of yard)fence(m,at,level,p,{tip:0xb59a4a})
  for(const [x,z] of [[-604.2,-873.9],[-600.4,-877.7]]){const [u,v]=at(x,z),y=level(x,z);m.at(u,0,v,yaw+pi/2,()=>{m.box(0xd8d2c4,0,y+1.4,0,1,4,1,'d');m.box(0xe5dfd2,0,y+3.45,0,1.35,.24,1.35);m.box(0xe5dfd2,0,y+3.7,0,1.1,.26,1.1)})}
}
export default function build(m){
  m.at(0,F,0,yaw,()=>{nave(m);for(const s of sides)flank(m,s);
    for(const t of [.22*pi,pi/2,.78*pi])m.at(W*cos(t),0,-L-W*sin(t),Math.atan2(-cos(t),-sin(t)),()=>bay(m,true))
    front(m);attic(m);tower(m)})
  garden(m)
}
