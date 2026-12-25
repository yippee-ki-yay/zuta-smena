// Beogradska zadruga, known as Geozavod, Karađorđeva 48. Three fronts share
// one set of bays; each is built in its own frame with x to the right.
import {pi,tau,sin,cos,tint} from './kit.mjs'
import {place,grow,band,walls,arched,square,clock,figure,mould,bow,fill,box4,sides} from './old-kit.mjs'
import {sign} from './lettering.mjs'

const X=-660,Z=-362,{at,level}=place(X,Z),F=level(-645,-362)+.1
const plan=[[-699.85,-369.59],[-688.79,-367.21],[-687.27,-373.84],[-678.58,-371.95],[-677.8,-375.71],[-672.28,-374.55],[-666.77,-373.39],[-666.04,-368.91],[-684.7,-361.91],[-679.03,-348.13],[-661.52,-354.84],[-660.41,-352.66],[-669.1,-341.88],[-656.59,-335.95],[-636.43,-363.66],[-639.3,-371.61],[-642.16,-379.52],[-669.95,-385.23],[-694.51,-390.28]]
const stone=0xd2c7b4,lit=0xdfd5c3,dark=0xb3a792,bronze=0x33332f,green=0xbfe0d3,glass=0x3b464c,frame=0xd9d6cd,wood=0x5f3f29,iron=0x24272a,cloth=0x25272b,red=0x9c2b30
const H=16.6,CORNICE=[[-.1,.02],[0,.3],[.3,.42],[.36,.95],[.68,1.05],[.8,0]],BAND=[[0,.02],[.06,.26],[.26,.32],[.36,.02]],P={glass:true,col:glass,trim:lit,frame,out:.14}

function frameOf(m,p,q,fn){
  const a=at(...p),b=at(...q)
  m.at(a[0],F,a[1],Math.atan2(b[1]-a[1],b[0]-a[0]),()=>fn(Math.hypot(b[0]-a[0],b[1]-a[1])))
}
// Rusticated courses of the ground floor between two openings.
function courses(m,a,b){
  if(!m.near)return
  for(let i=0;i<6;i++)m.box(i%2?stone:lit,(a+b)/2,1.05+i*.62,.06,b-a,.52,.12,'b')
}
// Pair of scrolled brackets below the cornice, over a carved mask.
function brackets(m,x,mask=1){
  for(const s of mask>1||!m.near?[0]:[-.36,.36]){
    m.box(lit,x+s,H-.65,.4,.36,1.25,.78,'b');m.box(lit,x+s,H-1.6,.22,.3,.9,.42,'b')
    if(m.near){m.ball(lit,x+s,H-.35,.8,.19,.24,.14,6,4);m.ball(lit,x+s,H-2,.3,.17,.3,.16,6,4)}
  }
  if(!m.near)return
  m.ball(lit,x,H-2.75,.12,.5,.7,.22,8,5);m.ball(lit,x,H-2.6,.34,.2,.27,.18,7,5)
  for(let i=0;i<3;i++)m.ball(dark,x,H-3.45-i*.34,.1,.3-i*.08,.22,.14,6,4)
}
// Small gable with a shell over a first floor window.
function pediment(m,x,y,w){
  m.box(lit,x,y,.22,w,.2,.44);m.gable(lit,x,y+.1,.2,w,.5,.4)
  if(m.near){m.ball(lit,x,y+.4,.42,.3,.34,.12,7,4);for(const s of sides)m.box(lit,x+s*(w/2-.2),y-.45,.16,.2,.75,.3,'bt')}
}
function bay(m,x,w,{banner=true}={}){
  square(m,x,1.25,.02,1.75,2.6,{...P,out:.2,wide:.2,bars:0})
  if(m.near){
    for(let i=-4;i<5;i++)m.rod(iron,[x+i*.19,1.3,.12],[x+i*.19,3.8,.12],.018,3)
    for(const y of [1.7,2.6,3.5])m.box(iron,x,y,.12,1.7,.04,.04)
    m.wall(0x2b2a28,x,.5,.17,.6,.35)
  }
  square(m,x,6.7,.02,1.25,3.05,{...P,bars:2,wide:.22});pediment(m,x,10.25,2.3)
  m.box(lit,x,6.2,.1,1.9,.7,.2,'b')
  arched(m,x,11.35,.02,1.25,2.75,{...P,wide:.24});if(m.near){m.box(lit,x,14.35,.2,.7,.4,.3,'b');m.box(lit,x,11,.1,1.7,.4,.2,'b')}
  courses(m,x-w/2+.02,x-1.12);courses(m,x+1.12,x+w/2-.02)
  for(let i=-1;i<2;i++)square(m,x+i*.95,H+.95,-.5,.72,.62,{...P,trim:undefined,bars:0})
  if(m.near)for(let i=0;i<8;i++)m.box(lit,x-w/2+(i+.5)*w/8,H-.12,.28,.22,.24,.5,'b')
}
function pier(m,x,flag){
  m.box(stone,x,8.4+2.4,.07,.95,10.2,.14,'btd');brackets(m,x)
  if(m.near){m.ball(lit,x,4.9,.1,.42,.4,.16,7,4);m.box(lit,x,4.25,.14,.8,.8,.2,'b')}
  if(!flag)return
  // Plain banner hung square to the wall.
  m.box(cloth,x,10,.95,.05,4,1.05);m.box(red,x,7.2,.95,.05,1.6,1.05);for(const y of [6.45,11.95])m.rod(iron,[x,y,0],[x,y,1.5],.03,4)
  if(m.near)for(const s of sides)m.box(0xe8ebe8,x+s*.03,11.2,.95,.02,.42,.42)
}
// Corner pavilion: arched cornice, small attic window and a carved panel.
function pavilion(m,x,w,words){
  m.box(stone,x,11,.12,w,11.2,.24,'bd');for(const s of sides)brackets(m,x+s*(w/2-.75))
  const line=bow(x,H-.02,w-2.6,1.35,m.near?12:4);fill(m,stone,line,H-1,.24)
  m.at(0,0,.18,0,()=>mould(m,lit,[[x-w/2,H],...line,[x+w/2,H]],CORNICE))
  m.box(stone,x,H+1.05,-.5,w,2,.7,'bd')
  arched(m,x,H-1.5,.26,.95,1.1,{col:0x202326,trim:lit,out:.16,wide:.24})
  arched(m,x,1.2,.02,1.55,3.2,{...P,out:.24,wide:.26,bars:3})
  courses(m,x-w/2+.02,x-1);courses(m,x+1,x+w/2-.02)
  if(!words){square(m,x,6.7,.26,1.25,3.05,{...P,wide:.22});m.at(0,0,.24,0,()=>pediment(m,x,10.25,2.3));arched(m,x,11.35,.26,1.25,2.75,{...P,wide:.24});return}
  m.wall(dark,x,11.5,.26,3.4,4.7);m.box(lit,x,11.45,.34,2.9,2.3,.2,'b');m.box(lit,x,12.75,.42,2.7,.2,.36)
  if(m.near){
    m.ball(lit,x,13.35,.4,.42,.42,.14,8,5);for(const s of sides){m.ball(lit,x+s*.85,13.15,.38,.42,.22,.12,7,4);m.ball(lit,x+s*1.35,10.3,.36,.3,.3,.14,7,4)}
    sign(m,0x857b6c,'ОДЕЉЕЊЕ',x,12.05,.46,.26);sign(m,0x857b6c,'ЗА',x,11.65,.46,.2);sign(m,0x857b6c,'БАНКАРСТВО',x,11.15,.46,.3)
  }
}
function long(m,L,{n,left,right,words,flags}){
  mould(m,lit,[[0,5.35],[L,5.35]],BAND);mould(m,lit,[[left,H],[L-right,H]],CORNICE)
  m.box(stone,L/2,.35,.12,L,1.9,.24,'bd')
  const w=(L-left-right)/n
  for(let i=0;i<n;i++)bay(m,left+(i+.5)*w,w)
  for(let i=left?1:0;i<n+(right?0:1);i++)pier(m,left+i*w,flags)
  if(flags)for(const x of [left+.35,L-right-.35])pier(m,x,true)
  m.box(lit,(left+L-right)/2,H+1.85,-.4,L-left-right,.22,.6)
  if(left)pavilion(m,left/2,left,false);if(right)pavilion(m,L-right/2,right,words)
}
// Front with the great arch.
function front(m){
  const n=m.near?20:8,b=5.9,r=3.25,y=10.4
  mould(m,lit,[[-8.44,5.35],[8.44,5.35]],BAND);m.box(stone,0,.35,.12,16.9,1.9,.24,'bd')
  // Fan glazing in a carved band.
  m.reflect(()=>m.archFill(glass,0,y,.04,r,r+.1,n,y-b));m.arch(lit,0,y,.34,r,r+.1,.75,.4,n,y-b)
  if(m.near){
    m.arch(dark,0,y,.4,r+.22,r+.32,.3,.08,n,y-b);m.arch(iron,0,y,.1,1.5,1.55,.08,.06,16)
    for(let i=1;i<10;i++){const a=pi*i/10;m.rod(iron,[-cos(a)*1.5,y+sin(a)*1.55,.08],[-cos(a)*r,y+sin(a)*(r+.1),.08],.035,3)}
    m.arch(iron,0,y,.1,2.4,2.5,.05,.05,18)
    for(let i=0;i<15;i++){const a=pi*(i+.5)/15;m.ball(lit,-cos(a)*(r+.4),y+sin(a)*(r+.5),.42,.17,.17,.1,5,4)}
    m.ball(lit,0,y+r+.85,.5,.55,1,.3,9,6);for(const s of sides)m.ball(lit,s*.6,y+r+.5,.42,.4,.6,.2,7,5)
  }
  // Stone doorway group in the foot of the arch.
  m.box(stone,0,8,.2,5.6,4.3,.3,'b');m.box(lit,0,10.2,.3,5.8,.25,.5)
  for(const [x,w] of [[-1.95,.8],[0,1.45],[1.95,.8]]){m.box(wood,x,7.7,.36,w+.1,3.5,.06,'bd');m.reflect(()=>{for(const s of w>1?[-.36,.36]:[0])m.wall(glass,x+s,7.8,.41,w>1?.52:.6,3)});if(m.near)for(const s of sides)m.lathe(lit,x+s*(w/2+.2),6,.45,[[.16,0],[.12,.2],[.12,3.4],[.2,3.7]],7)}
  m.box(lit,0,10.75,.45,2.4,.9,.5,'b');m.gable(lit,0,11.2,.45,2.9,.75,.6);if(m.near)m.ball(lit,0,11.4,.8,.4,.35,.12,8,5)
  // Balcony on two brackets over the portal.
  m.box(lit,0,5.75,.85,6.3,.34,1.7,'b');balcony(m)
  for(const s of sides){m.box(lit,s*1.75,5,.6,.55,1.2,1.2,'b');if(m.near)m.ball(lit,s*1.75,4.45,.75,.28,.45,.4,7,5)}
  m.archFill(0x2a1d16,0,2.8,.05,1.05,1.05,m.near?12:6,2.6);m.arch(lit,0,2.8,.42,1.05,1.05,.5,.44,m.near?14:6,2.6)
  if(m.near){m.wall(iron,0,1.7,.08,.06,3);for(const s of sides)m.arch(iron,s*.5,2.9,.1,.32,.5,.05,.04,8,2.2)}
  for(let i=0;i<3;i++)m.box(0xb9b3a6,0,-.05-i*.16,.8+i*.17,3.4+i*.5,.16,1.6+i*.34)
  for(const s of sides){
    courses(m,...(s<0?[-8.4,-6.7]:[6.7,8.4]));courses(m,...(s<0?[-5.2,-1.7]:[1.7,5.2]))
    if(m.near){m.ball(lit,s*3,2.8,.16,.45,.75,.12,9,5);m.ball(dark,s*3,2.8,.24,.26,.45,.1,8,5)}
    // Dated plaque, then a niche with a dark figure.
    m.box(lit,s*5.95,3.95,.16,1.3,.85,.28,'b');if(m.near){sign(m,dark,s<0?'1905':'1907',s*5.95,3.8,.31,.34);m.ball(lit,s*5.95,4.65,.2,.5,.36,.2,8,4)}
    m.at(s*6.3,0,.03,0,()=>{
      m.archFill(tint(dark,.75),0,12,0,.72,.72,m.near?10:5,2.5);m.arch(lit,0,12,.3,.72,.72,.34,.3,m.near?10:5,1);m.box(lit,0,9.35,.35,1.6,.26,.8);m.ball(lit,0,8.75,.2,.55,.75,.4,8,5)
      figure(m,bronze,0,9.5,.35,2.7,[-.1,.55,.2],s<0?[.2,.35,.1]:[.12,.7,.18])
    })
    for(const u of [4.85,7.75])brackets(m,s*u,2)
    m.box(lit,s*6.3,14.4,.12,1.05,1.7,.24,'b');if(m.near)sign(m,dark,'1882',s*6.3,14.5,.26,.26)
    // Broken pediment with a shield on the cornice.
    const q=bow(s*6.3,H+.7,3.5,.75,m.near?10:4);fill(m,stone,q,H+.5,.3);m.at(0,0,.1,0,()=>mould(m,lit,q,CORNICE.map(([a,c])=>[a*.6,c*.85])))
    if(m.near){m.ball(lit,s*6.3,H+1.35,1,.6,.75,.25,9,6);m.ball(dark,s*6.3,H+1.3,1.2,.3,.42,.12,8,5)}
    // Urn blocks at the ends of the attic.
    m.box(stone,s*5.25,H+1.75,-.1,1.05,2.4,1.1);m.box(lit,s*5.25,H+3.05,-.1,1.3,.24,1.35);m.box(lit,s*5.25,H+3.75,-.1,.75,1.2,.75,'b');m.box(lit,s*5.25,H+4.4,-.1,1,.2,1)
    m.box(stone,s*7,H+1.2,-.6,2.9,1.9,.7,'bd')
    m.rod(iron,[s*4.1,.2,.5],[s*4.1,10.2,1.1],.045,5)
  }
  // Cornice and attic follow the arch; raised letters run below it.
  const c=bow(0,H,8.6,1.9,m.near?16:6),t=bow(0,H+1.7,9.4,1.9,m.near?16:6)
  fill(m,stone,c,H-1.5,.04);mould(m,lit,[[-8.44,H],...c,[8.44,H]],CORNICE)
  fill(m,stone,t,H-.5,-.05);m.at(0,0,-.1,0,()=>mould(m,lit,t,[[-.1,.02],[0,.3],[.25,.35],[.3,-.8]]))
  if(m.near){
    for(let i=0;i<19;i++){const u=-3.9+i*.433,k=bow(0,H,8.6,1.9,20),v=k[Math.round((u+4.3)/8.6*20)][1];if(Math.abs(u)>.9)m.box(dark,u,v+1.3,0,.16,.75,.1,'b')}
    const word='БЕОГРАДСКА ЗАДРУГА',R=(4.3*4.3+1.9*1.9)/3.8
    ;[...word].forEach((l,i)=>{if(l===' ')return;const u=(i-8.5)*.41;sign(m,0x5d564b,l,u,H-1+Math.sqrt(R*R-u*u)-R+1.9,.09,.44,.17)})
    for(let i=0;i<24;i++){const u=-4.1+i*8.2/23;m.box(lit,u,H-.15+Math.sqrt(R*R-u*u)-R+1.9,.42,.2,.22,.62,'b')}
  }
  // Clock pedestal and the bronze group.
  m.box(lit,0,H+3.1,.1,1.9,3.2,1.1,'b');m.box(lit,0,H+4.8,.1,2.4,.28,1.5);if(m.near)for(const s of sides)m.ball(lit,s*1.15,H+2.5,.2,.4,.9,.35,8,5)
  clock(m,0,H+3.1,.68,.72,0x1f4f8c,0xe8e4d6);m.arch(lit,0,H+3.1,.82,.72,.72,.2,.18,m.near?16:8,0,0,tau)
  figure(m,bronze,0,H+4.9,.05,3.3,[-.22,1.05,.05],[.24,.5,.14]);figure(m,bronze,-.72,H+4.9,.25,1.7,[-.12,.95,.1],[.16,.5,.2]);figure(m,bronze,.75,H+4.9,.2,1.9,[-.16,.6,.2],[.2,.42,.16])
}
function balcony(m){
  m.box(lit,0,6.92,1.6,6.3,.16,.26);for(const s of sides)m.box(lit,s*3.05,6.4,.95,.2,1.1,1.5,'b')
  if(!m.near){m.box(stone,0,6.4,1.6,6.2,1,.1);return}
  for(let i=0;i<4;i++)m.box(lit,-3.05+i*2.033,6.4,1.6,.3,1,.3,'b')
  for(let i=0;i<21;i++)if(i%7)m.lathe(lit,-3.05+i*.2905,5.95,1.6,[[.07,0],[.11,.3],[.05,.62],[.09,.88]],6)
}
// Scaled mansard with two bell-shaped shoulders and a taller middle.
function mansard(m){
  const base=box4(2,2),side=[[1,0],[.99,1.1],[.94,2.1],[.84,3.1],[.68,3.9],[.56,4.3]]
  const roof=(x,z,w,d,h,prof,cap)=>{
    const p=base.map(([a,b])=>[x+a*w,z+b*d]),mid=[x,z]
    m.dressed(()=>{for(let j=1;j<prof.length;j++){
      const [a,u]=prof[j-1],[b,v]=prof[j],f=(k,s,y)=>[mid[0]+(p[k][0]-mid[0])-Math.sign(p[k][0]-mid[0])*(1-s)*d*1.05,y+h,mid[1]+(p[k][1]-mid[1])*s]
      for(let i=0;i<4;i++){const k=(i+1)%4;m.face(green,f(i,a,u),f(k,a,u),f(k,b,v),f(i,b,v))}
    }},7)
    const [s,y]=prof.at(-1),q=box4(2*(w-(1-s)*d*1.05),2*d*s,x,z)
    m.plan(green,q,h+y-.1,h+y+cap*.6,green);band(m,tint(green,1.08),q,h+y+cap*.6,h+y+cap,.35);m.plan(tint(green,.95),q,h+y+cap,h+y+cap+.12,tint(green,.95))
  }
  roof(0,-4.6,8.1,3.9,H+2.1,side,1);roof(0,-4.4,4.9,3.8,H+2.1,[[1,0],[1,1.6],[.96,3.2],[.88,4.8],[.76,6.2],[.7,6.6]],1.3)
  m.lathe(green,0,H+10,-4.4,[[.4,0],[.25,.5],[.32,.8],[.06,1.3],[.03,3.4]],m.near?8:4)
}
// Clipped trees and cones in square planters on the south-east footway.
function forecourt(m){
  const pot=(x,z,s)=>{m.box(0x2f3335,x,.35,z,s,1.1,s);m.box(0x55432f,x,.91,z,s-.12,.04,s-.12)}
  frameOf(m,[-656.59,-335.95],[-636.43,-363.66],()=>{
    for(let i=0;i<6;i++){const x=3+i*5,z=3.1,y=level(...world(x,z))-F;m.at(x,y,z,0,()=>{pot(0,0,1.35);m.rod(0x5b4632,[0,.9,0],[0,1.6,0],.07,6);m.finish('foliage',()=>m.ball(0x3c5a30,0,2.25,0,.95,.85,.95,m.near?12:6,m.near?8:4));if(m.near)for(let k=0;k<10;k++)m.ball(0xb53128,sin(k*.63)*.5,1,cos(k*.63)*.5,.16,.14,.16,5,3)})}
  })
  frameOf(m,[-636.43,-363.66],[-642.16,-379.52],L=>{for(const s of sides)m.at(L/2+s*4.2,0,1.7,0,()=>{pot(0,0,1.1);m.finish('foliage',()=>m.lathe(0x36522c,0,.9,0,[[.62,0],[.66,.3],[.3,1.9],[0,2.9]],m.near?12:6,0,false))})})
}
const world=(x,z)=>{const a=[-656.59,-335.95],l=Math.hypot(20.16,27.71),c=20.16/l,s=-27.71/l;return [a[0]+c*x-s*z,a[1]+s*x+c*z]}
export default function build(m){
  const pts=plan.map(p=>at(...p))
  m.at(0,F,0,0,()=>{
    walls(m,stone,pts,-2.5,H-.3,{roof:0x77756f});m.plan(stone,grow(pts,-.5),H-.4,H+1.85,0x77756f)
    // The bank hall and the rear blocks, plain.
    const hall=[[-684.7,-361.91],[-679.03,-348.13],[-661.52,-354.84],[-666.04,-368.91]].map(p=>at(...p));walls(m,0xc9c2b4,hall,H,20.5,{roof:0x4c4b48,foot:.6,head:.6})
  })
  frameOf(m,[-656.59,-335.95],[-636.43,-363.66],L=>long(m,L,{n:6,left:4,right:6.2,words:true,flags:true}))
  frameOf(m,[-636.43,-363.66],[-642.16,-379.52],L=>m.at(L/2,0,0,0,()=>{front(m);mansard(m)}))
  frameOf(m,[-642.16,-379.52],[-694.51,-390.28],L=>long(m,L,{n:10,left:6.2,right:4,words:false}))
  // Yard sides, plain.
  for(let i=0;i<13;i++)frameOf(m,plan[i],plan[(i+1)%plan.length],L=>{if(L>8)for(let k=0,n=Math.round(L/4);k<n;k++)for(const y of [1.4,6.7,11.3])square(m,(k+.5)*L/n,y,.02,1.25,2.6,{...P,trim:undefined})})
  forecourt(m)
}
