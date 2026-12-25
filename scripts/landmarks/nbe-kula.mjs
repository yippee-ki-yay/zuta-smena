// Central tower of Staro sajmište, 1937, as restored from 2022 to 2024.
// Sources are listed in nbe-landmarks.md.
import {pi,tau,rad,sin,cos,lerp} from './kit.mjs'
import {around,glazing,rail,apron,lamp,place} from './nbe-kit.mjs'
import {up} from './monument-kit.mjs'

const X=-1400.7,Z=-303.7,yaw=60*rad,c0=cos(yaw),s0=sin(yaw),{level}=place(X,Z)
const lv=(x,z)=>level(X+c0*x-s0*z,Z+s0*x+c0*z)
const white=0xf3f0e7,shade=0xe4e0d5,black=0x262220,glass=0x46545a,stone=0x9b9a93,deck=0xb7b4ac
const R=11.45,G=4.25,D=11.2,WT=22.4,UT=35.4,TOP=39.4,N=20

function strips(m){
  const w=2*R*Math.tan(pi/N)
  m.lathe(white,0,0,0,[[R,-1],[R,D]],N,pi/N,false)
  // Inside of the parapet and the paved terrace.
  m.lathe(white,0,0,0,[[R,D],[R-.4,D]],N,pi/N,false)
  m.lathe(shade,0,0,0,[[R-.4,D],[R-.4,D-1]],N,pi/N,false)
  m.finish('slabs',()=>m.lathe(deck,0,D-1,0,[[R-.4,0],[0,.12]],N,pi/N,false))
  m.lathe(white,0,0,0,[[R,G-.1],[R+.95,G-.1],[R+.95,G+.22],[R,G+.3]],N,pi/N,false)
  m.radial(N,R*cos(0),0,i=>{
    for(const [y,h] of [[5.75,1.25],[8.95,1.35]]){
      if(m.near)m.box(black,0,y,.03,2.82,h+.16,.06,'b')
      m.reflect(()=>{for(let k=0;k<(m.near?4:1);k++){const W=2.7/(m.near?4:1);m.wall(m.shade(glass,.1),-1.35+(k+.5)*W,y,.07,W-(m.near?.07:0),h)}})
      if(m.near){m.box(shade,0,y-h/2-.14,.1,2.95,.1,.2,'b')}
    }
  })
  // Twenty ribs run from the ground to just above the parapet.
  m.radial(N,R/cos(pi/N),0,()=>m.box(white,0,(D-.7)/2+.05,.1,.52,D+1.3,.62,'d'),pi/N)
  if(m.near)m.radial(N,R-.2,0,()=>{for(const y of [.28,.52])m.rod(0x74797a,[-w/2,D+y,0],[w/2,D+y,0],.03,4)})
}
function openings(m){
  // Black grid doors of the ground floor, all round the ring.
  m.radial(N,R,0,(i,a)=>{
    const k=((a+pi)%tau)-pi
    if(Math.abs(k)<.62)return
    if(i%2===0||Math.abs(k)<1.3){if(m.near)glazing(m,2.75,.35,3.75,5,6,{glass:0x4b595e,frame:black,bar:.06});else m.reflect(()=>m.wall(glass,0,2,.05,2.75,3.4))}
    else {m.reflect(()=>m.wall(glass,0,2.75,.05,2.5,1.1));if(m.near)for(const x of [-.62,0,.62])m.box(black,x,2.75,.07,.07,1.1,.05,'b')}
  })
}
// Star-shaped tower: a square with white corners and glazed prisms that
// break through the middle of each side.
function tower(m){
  const s=3.35,b=D-1,g=1.55,poke=1.5
  const pts=[[-s,s],[s,s],[s,-s],[-s,-s]]
  around(m,pts,(w,a,c)=>{
    // Two white wings beside the glass.
    for(const e of [-1,1]){
      const x=e*(g+s)/2
      m.wall(white,x,(b+WT)/2,0,s-g,WT-b);m.wall(stone,x,b+.35,.03,s-g,.7)
    }
    const p=[[-g,0],[0,poke],[g,0]]
    for(const [q,r] of [[p[0],p[1]],[p[1],p[2]]]){
      const l=Math.hypot(r[0]-q[0],r[1]-q[1])
      m.at((q[0]+r[0])/2,0,(q[1]+r[1])/2,Math.atan2(r[1]-q[1],r[0]-q[0]),()=>{
        m.wall(white,0,b+.65,0,l,1.3);m.wall(white,0,WT-.55,0,l,1.1)
        const y0=b+1.3,y1=WT-1.1
        if(m.near){
          // The stair zigzags dimly behind the glass.
          m.reflect(()=>m.wall(glass,0,(y0+y1)/2,.02,l,y1-y0,1,4))
          for(let i=0;i<5;i++){const h=(y1-y0)/5,y=y0+i*h,k=i%2?1:-1
            m.face(0x6f7676,[-l/2,y+(k<0?.25:h-.4),.03],[l/2,y+(k<0?h-.4:.25),.03],[l/2,y+(k<0?h-.2:.45),.03],[-l/2,y+(k<0?.45:h-.2),.03])}
          for(let i=0;i<=3;i++)m.wall(black,-l/2+i*l/3,(y0+y1)/2,.06,i%3?.07:.14,y1-y0)
          for(let j=0;j<=17;j++)m.wall(black,0,lerp(y0,y1,j/17),.065,l,j%17?.06:.14)
        }else m.reflect(()=>m.wall(glass,0,(y0+y1)/2,.02,l,y1-y0,1,4))
      })
    }
    up(m,shade,[-g,WT,0],[0,WT,poke],[g,WT,0],[0,WT,-.1])
  })
  up(m,deck,...pts.map(([x,z])=>[x,WT,z]))
  if(m.near)around(m,pts.map(([x,z])=>[x*.95,z*.95]),w=>rail(m,0x74797a,[-w/2,WT,0],[w/2,WT,0],.75,2,.025))
  // Upper shaft: glass between four radial walls.
  const u=1.52,y0=WT,y1=UT-.5,q=[[-u,u],[u,u],[u,-u],[-u,-u]]
  around(m,q,w=>{
    const W=w-.3
    m.wall(white,0,UT-.2,.0,w,.9);m.wall(white,0,y0+.25,0,w,.5)
    m.reflect(()=>m.wall(glass,0,(y0+y1)/2,.0,W,y1-y0,1,m.near?4:3))
    if(!m.near)return
    // Landings and ladders seen dimly through the glass.
    for(let i=0;i<4;i++){const h=(y1-y0)/4,y=y0+i*h,k=i%2?1:-1
      m.wall(0x767c7b,0,y+h-.1,.02,W,.2)
      m.face(0x636a6b,[k*W/2-.1,y,.02],[k*W/2+.1-k*.1,y,.02],[-k*W/2+.1,y+h-.2,.02],[-k*W/2-.1+k*.1,y+h-.2,.02])}
    for(let i=0;i<=4;i++)m.wall(black,-W/2+i*W/4,(y0+y1)/2,.05,i%4?.06:.13,y1-y0)
    for(let j=0;j<=26;j++)m.wall(black,0,lerp(y0,y1,j/26),.055,W,j%26?.055:.13)
  })
  for(let k=0;k<4;k++)m.at(0,0,0,pi/4+k*pi/2,()=>m.box(white,0,(WT+UT-.4)/2,u*1.414+.4,.42,UT-WT-.4,1.35,'d'))
  // Open lantern, slab and flagpole.
  m.box(white,0,UT+.18,0,3.3,.36,3.3)
  for(const x of [-1,1])for(const z of [-1,1])m.box(white,x*1.38,(UT+TOP)/2,z*1.38,.42,TOP-UT,.42,'td')
  m.box(white,0,TOP+.2,0,3.42,.9,3.42);m.box(white,0,TOP+.8,0,2.5,.36,2.5,'d')
  if(m.near)around(m,q,w=>rail(m,0x74797a,[-w/2,UT+.36,0],[w/2,UT+.36,0],.75,2,.025))
  m.rod(0x4d5254,[0,TOP+.9,0],[0,TOP+4.6,0],.06,m.near?6:4,.025)
}
// Five-sided entrance wing with a shop-like front, stairs on both sides.
function wing(m){
  const r=R+4.4,f=a=>[sin(a)*r,cos(a)*r],i0=.63,p=[-i0,-.21,.21,i0].map(f)
  const inner=[[sin(i0)*(R-1),cos(i0)*(R-1)],[-sin(i0)*(R-1),cos(i0)*(R-1)]],pts=[...p,...inner]
  m.plan(white,pts,-.9,G+.2,deck)
  const n=m.near
  around(m,pts,(w,a,b)=>{
    if(Math.hypot(...a)<R||Math.hypot(...b)<R){m.box(white,0,G+.35,0,w+.1,.9,.3,'d');return}
    m.box(white,0,G+.35,.0,w+.12,.95,.34,'d');m.box(white,0,G-.35,.22,w+.4,.2,.7,'b')
    m.box(stone,0,-.05,.05,w,.5,.12,'b')
    const W=w-1.1
    if(!n){m.reflect(()=>m.wall(glass,0,2,.05,W,2.9));return}
    m.at(0,0,0,0,()=>glazing(m,W,.95,3.5,7,4,{glass:0x4b595e,frame:black,bar:.07}))
    m.reflect(()=>m.wall(0x3d494d,0,2.05,.1,1.5,2));m.wall(0x2f2b28,0,.6,.1,1.5,.95)
    for(const x of [-.75,0,.75])m.box(black,x,1.6,.12,.09,2.9,.07,'b')
    for(const y of [2.4,3.05])m.wall(black,0,y,.16,1.5,.07)
  })
  // Wide curved steps up to the two entrances beside the wing.
  for(const s of [-1,1])for(let k=0;k<5;k++){
    const A=.63,B=1.18,rr=R+1.6+(4-k)*.52,y=-.32+k*.15,n=m.near?6:3
    for(let i=0;i<n;i++){
      const u=s*lerp(A,B,i/n),v=s*lerp(A,B,(i+1)/n),P=(a,q,h)=>[sin(a)*q,h,cos(a)*q]
      const o=s>0?[u,v]:[v,u]
      m.face(k%2?0xdcd8cb:0xd0ccbf,P(o[0],rr,y-.6),P(o[1],rr,y-.6),P(o[1],rr,y),P(o[0],rr,y))
      m.face(0xd9d5c8,P(o[0],rr,y),P(o[1],rr,y),P(o[1],R,y),P(o[0],R,y))
      if(i===n-1){const a=v;for(const z of [0,1]){const t=[P(a,R,y-.6),P(a,rr,y-.6),P(a,rr,y),P(a,R,y)];m.face(0xc9c5b8,...(z?t:t.reverse()))}}
    }
  }
  if(n)for(const s of [-1,1])m.at(sin(s*.9)*(R+.02),0,cos(s*.9)*(R+.02),-s*.9,()=>m.lit(()=>{for(const x of [-1.2,1.2])m.wall(0xffe9bf,x,4.02,.5,.5,.07)}))
}
export default function build(m){
  m.at(0,0,0,yaw,()=>{
    strips(m);openings(m);m.at(0,0,0,pi/4,()=>tower(m));wing(m)
    // Paved forecourt between the two flights of steps.
    apron(m,'slabs',0xc6c0b2,[[-15,R+.5],[15,R+.5],[13,R+10],[-13,R+10]],lv,8,4,.05)
    for(const [x,z] of [[-13,17],[13,17]])lamp(m,x,lv(x,z),z,5,1)
    // Information panel of the memorial centre by the path.
    const y=lv(10.5,19)
    m.at(10.5,y,19,-.3,()=>{m.box(0x35393a,0,1.25,0,1.5,2,.1);for(const s of [-1,1])m.box(0x35393a,s*.65,.1,0,.08,1,.08)
      if(m.near){m.wall(0xe9e5da,0,1.3,.06,1.36,1.8);m.wall(0x6e2a2a,0,2.02,.07,1.36,.32);for(let j=0;j<6;j++)m.wall(0x77746c,-.1,1.6-j*.16,.07,1-.12*(j%3),.05)}})
  })
}
