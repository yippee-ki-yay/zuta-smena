// Konak kneginje Ljubice, Kneza Sime Markovića 8. Sources are listed in konak.md.
import {pi,tau,sin,cos,lerp} from './kit.mjs'
import {edge} from './banovo-kit.mjs'
import {place,up,away,sides} from './monument-kit.mjs'

const {at,level}=place(-614,-790)
const white=0xf3efe4,trim=0xfaf6ec,brown=0x3b2a22,tile=0x96685a,glass=0x3b4a50,rail=0x7a3c30
const D=19.4,T=8,y0=level(-608,-797)+.35

function window_(m,x,y,w=1.15,h=1.75,hood=true){
  m.reflect(()=>m.wall(glass,x,y,.03,w,h))
  if(!m.near)return
  for(const s of [-1,0,1])m.box(brown,x+s*(w/2-.03),y,.06,s?.12:.08,h,.09,'b')
  for(const f of [-.5,-.17,.17,.5])m.box(brown,x,y+f*h,.06,w,.08,.08,'b')
  if(hood)m.arch(trim,x,y+h/2-.12,.12,w/2+.05,.42,.13,.12,8,0,.16*pi,.84*pi)
  m.box(trim,x,y-h/2-.12,.12,w+.35,.14,.26,'b')
}
function walls(m,w){
  m.box(white,w/2,(T-3.5)/2,-D/2,w,T+3.5,D,'td')
  const front=(len,n,centre)=>{
    for(let i=0;i<n;i++){
      const x=len*(i+.5)/n;if(centre&&Math.abs(x-len/2)<4.4)continue
      window_(m,x,6.05);window_(m,x,1.95)
      if(m.near)for(const s of sides)m.rod(trim,[x+s*.52,4.95,.07],[x+s*.26,4.35,.07],.055,4)
    }
    m.box(trim,len/2,3.95,.08,len+.1,.2,.2,'b');m.box(0xd0cabc,len/2,.35,.07,len+.12,.3,.2,'b')
    m.box(trim,len/2,T-.25,.06,len,.22,.16,'b')
  }
  front(w,10,true)
  m.at(w,0,-D,pi,()=>front(w,10,false))
  m.at(w,0,0,-pi/2,()=>front(D,6,false));m.at(0,0,-D,pi/2,()=>front(D,6,false))
}
function roof(m,w){
  // Low hipped tile roof with a wide timber eave.
  const o=1.25,a=[-o,T,o],b=[w+o,T,o],c=[w+o,T,-D-o],d=[-o,T,-D-o],h=T+3.7
  const p=[8.5,h,-D/2],q=[w-8.5,h,-D/2]
  m.finish('tiles',()=>{up(m,tile,a,b,q,p);up(m,tile,c,d,p,q);up(m,tile,b,c,q,q);up(m,tile,d,a,p,p)})
  m.box(brown,w/2,T-.12,-D/2,w+2*o,.22,D+2*o)
  if(!m.near)return
  for(const [e,f]of [[a,p],[b,q],[c,q],[d,p],[p,q]])m.rod(0x7a625a,e,f,.14,5)
}
// Rounded oriel under an arched eave, the best known part of the front.
function oriel(m,w){
  const c=w/2,R=4.25,back=2.1,A=.52*pi/1.55,n=m.near?16:7
  const s=x=>{const t=Math.max(0,1-Math.abs(x)/6.3);return t*t*(3-2*t)*.62+t*.38}
  const curve=x=>T+2*s(x)
  const p=(a,r,y)=>[c+sin(a)*r,y,cos(a)*r-back]
  for(let i=0;i<n;i++){
    const a=lerp(-A,A,i/n),b=lerp(-A,A,(i+1)/n),ref=[c,5,-back-3]
    const f=(r,g,l,h)=>away(m,white,ref,p(a,r,l),p(b,r,l),p(b,g,h),p(a,g,h))
    away(m,white,ref,p(a,R,4.35),p(b,R,4.35),p(b,R,curve(sin(b)*R)-.1),p(a,R,curve(sin(a)*R)-.1))
    f(R*.82,R,3.35,4.35);f(R*.6,R*.82,2.95,3.35)
    if(m.near){f(R+.12,R+.12,4.3,4.5);f(R+.09,R+.09,4.72,4.82)}
  }
  for(let i=0;i<5;i++){
    const a=lerp(-A,A,(i+.5)/5),[x,,z]=p(a,R+.01,0)
    m.at(x,0,z,-a,()=>window_(m,0,6.1,1.12,1.9,false))
  }
  const N=m.near?22:8
  for(let i=0;i<N;i++){
    const x=lerp(-6.3,6.3,i/N),u=lerp(-6.3,6.3,(i+1)/N),z=v=>1.25+2*s(v)
    const a=[c+x,curve(x),z(x)],b=[c+u,curve(u),z(u)]
    m.finish('tiles',()=>up(m,tile,a,b,[c+u,curve(u)+.6*s(u),-6.4],[c+x,curve(x)+.6*s(x),-6.4]))
    away(m,brown,[c,6,-9],a,b,[b[0],b[1]-.36,b[2]],[a[0],a[1]-.36,a[2]])
    away(m,brown,[c,40,0],[a[0],a[1]-.36,a[2]],[b[0],b[1]-.36,b[2]],[c+u,curve(u)-.36,-1.5],[c+x,curve(x)-.36,-1.5])
  }
  if(m.near)m.at(c,9.05,R-back+.08,0,()=>{m.ball(0xcdc4b0,0,0,0,.34,.46,.1,9,6);m.ball(0xcdc4b0,0,.5,0,.26,.18,.1,8,5)})
  // Door and stone steps.
  m.box(0x201914,c,1.3,.05,1.75,2.7,.2,'b');m.arch(trim,c,2.55,.2,.95,.38,.16,.2,m.near?10:5)
  for(let i=0;i<5;i++)m.box(0x9b9384,c,-.12-i*.17,.7+i*.32,2.9+i*.65,.18,1.4+i*.64)
  if(m.near)m.lit(()=>m.box(0xf0d9a0,c+1.4,2.4,.25,.22,.36,.22))
}
function chimney(m,x,z,top){
  m.box(white,x,(9+top)/2,z,1,top-9,1,'td')
  m.box(trim,x,top,z,1.3,.18,1.3)
  m.lathe(white,x,top+.08,z,[[.6,0],[.6,1.25]],8,pi/8,false)
  m.lathe(trim,x,top+1.3,z,[[.76,0],[.76,.12],[.5,.42],[.2,.62],[.1,.95],[0,1]],m.near?12:8)
  if(m.near)m.radial(4,.565,0,()=>m.archFill(0x2c2825,0,top+.85,.02,.15,.15,6,.45),0,x)
}
function top(m,w){
  // Belvedere and chimney stacks.
  const x=w/2,z=-D/2
  m.lathe(white,x,T+2.6,z,[[2.6,0],[2.6,4.7]],8,pi/8,false)
  m.lathe(brown,x,T+7.15,z,[[2.4,0],[3.45,.02],[3.45,.16]],8,pi/8,false)
  m.finish('tiles',()=>m.lathe(tile,x,T+7.3,z,[[3.5,0],[.25,1.35],[0,1.4]],8,pi/8,false))
  m.at(x,0,z,0,()=>{m.radial(8,2.42,0,()=>{m.reflect(()=>m.wall(0x34302c,0,T+6.1,.03,1.4,1.5));if(m.near)m.box(brown,0,T+6.1,.05,.09,1.5,.07)})})
  for(const [u,v,h]of [[-4.6,3.4,13.6],[4.6,3.4,13.6],[-4.8,-3.6,13.2],[4.8,-3.6,13.2],[-9.6,1.2,12.2],[9.6,1.2,12.2]])
    m.at(x+u,0,z+v,0,()=>chimney(m,0,0,h))
}
// Brick kerb and red iron fence towards the street, open at the mapped path.
export const fence=[[-583.2,-794.4],[-595.3,-806.8],[-597.5,-809],[-621.4,-833.4]]
function garden(m){
  for(const i of [0,2]){
    const [p,q]=[fence[i+1],fence[i]],len=Math.hypot(p[0]-q[0],p[1]-q[1]),n=Math.max(1,Math.round(len/4))
    for(let k=0;k<n;k++){
      const f=t=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)],a=f(k/n),b=f((k+1)/n)
      edge(m,at(...a),at(...b),w=>{
        const y=Math.min(level(...a),level(...b)),t=u=>y+2.25-.55*sin(pi*u)
        m.dressed(()=>m.box(0xcfa184,w/2,y+.1,0,w,1.1,.42,'d'),4);m.box(0xb0745a,w/2,y+.7,0,w,.12,.54)
        m.rod(rail,[0,y+.6,0],[0,y+2.75,0],.07,5)
        if(!m.near)return
        for(let j=0;j<8;j++)m.rod(rail,[w*j/8,t(j/8),0],[w*(j+1)/8,t((j+1)/8),0],.035,4)
        for(let j=1;j<14;j++){const u=j/14;m.rod(rail,[w*u,y+.7,0],[w*u,t(u),0],.014,3)}
        m.ball(rail,0,y+2.82,0,.11,.17,.11,6,4)
      })
    }
  }
}
export default function build(m){
  edge(m,at(-597.3,-787.6),at(-618.1,-806.1),w=>m.at(0,y0,0,0,()=>{walls(m,w);roof(m,w);oriel(m,w);top(m,w)}))
  garden(m)
}
