// Bajrakli džamija, Gospodar Jevremova 11a. The street front runs along x
// from the minaret; z points to the street. Sources are in old-town.md.
import {pi,tau,sin,cos,tint} from './kit.mjs'
import {place,band,walls,sides} from './old-kit.mjs'

const X=-211,Z=-1341,{at,level}=place(X,Z),O=[-217.97,-1343.35],yaw=Math.atan2(10.78,3.59),F=level(-216,-1338)
const stone=0xdccaa6,trim=0xc9ad7c,cap=0x84786a,lead=0x8b97a3,shaft=0xb09c90,copper=0x74ad95,dark=0x23282c,bar=0x6d3a2c
const W=11.36,D=13.62
// Pointed arch as a fan of points, optionally as a raised ring.
const ogive=(w,h,n)=>{
  const a=w/2,r=(a*a+h*h)/(2*a),e=Math.asin(Math.min(1,h/r)),p=Array.from({length:n+1},(_,i)=>[r-a-r*cos(e*i/n),r*sin(e*i/n)])
  return [...p,...p.slice(0,-1).reverse().map(([x,y])=>[-x,y])]
}
function pointed(m,x,b,z,w,h,{fill=dark,ring=trim,wide=.2,out=.1,rise=w*.8,pane=h,bars=true}={}){
  const n=m.near?6:3,p=ogive(w,rise,n),q=ogive(w+2*wide,rise+wide*1.25,n),y=b+h-rise,f=(a,d)=>[x+a[0],y+a[1],z+d]
  for(let i=1;i<p.length;i++){m.tri(pane<h?tint(stone,.97):fill,[x,y,z+.02],f(p[i],.02),f(p[i-1],.02));if(m.near)m.face(ring,f(p[i-1],out),f(p[i],out),f(q[i],out),f(q[i-1],out))}
  m.wall(pane<h?tint(stone,.97):fill,x,(b+y)/2,z+.02,w,y-b);if(pane<h)m.wall(fill,x,b+pane/2,z+.03,w*.8,pane)
  if(!m.near)return
  for(const s of sides)m.box(ring,x+s*(w+wide)/2,(b+y)/2,z+out/2,wide,y-b,out,'btd')
  if(bars){for(let i=-1;i<2;i++)m.box(bar,x+i*w*.25,b+pane/2,z+.07,.045,pane,.045,'btd');for(let i=1;i<5;i++)m.box(bar,x,b+pane*i/5,z+.07,w*.8,.045,.045,'btd')}
}
// Odd stones of the repairs, a hair in front of the ashlar.
function patches(m,w,y0,y1,z,count){
  if(!m.near)return
  for(let i=0;i<count;i++){
    const b=.35+.5*m.random(),x=(m.random()-.5)*(w-b),y=y0+Math.floor((y1-y0)/.3*m.random())*.3+.15,c=[0xc6a472,0xc0ad8c,0xe4d6b8,0xb3a07e,0xcdac7a][Math.floor(m.random()*5)]
    m.wall(c,x,y,z,b,.27)
  }
}
export default function build(m){
  const o=at(...O),oct=(r,x,z)=>Array.from({length:8},(_,i)=>[x+r*sin(pi/8+i*pi/4),z+r*cos(pi/8+i*pi/4)])
  m.at(o[0],F,o[1],yaw,()=>{
    const cube=[[0,0],[W,0],[W,-D],[0,-D]],cx=W/2,cz=-D/2,R=6.5,drum=oct(R,cx,cz)
    m.dressed(()=>{
      walls(m,stone,cube,-2,8.9,{cols:4});walls(m,stone,drum,8.9,13.7,{foot:.7,head:.7,cols:4})
      // Shallow bay under each flat side of the drum.
      for(const [x,z,a,l] of [[cx,0,0,1],[cx,-D,pi,1],[W,cz,-pi/2,1],[0,cz,pi/2,1]])m.at(x,0,z,a,()=>m.box(stone,0,4,.12*l,5.3,11.9,.24,'bd'))
      m.lathe(stone,-1.04,-2,1.06,[[1.5,0],[1.45,4.6]],8,pi/8,false)
    })
    band(m,cap,cube,8.9,9.15,.32);for(const [x,z,a] of [[cx,0,0],[cx,-D,pi],[W,cz,-pi/2],[0,cz,pi/2]])m.at(x,0,z,a,()=>m.box(cap,0,10.05,0,5.7,.22,1.1))
    band(m,cap,drum,13.7,13.95,.35)
    m.lathe(lead,cx,13.9,cz,[[5.9,0],[5.5,.7],[4.4,1.45],[2.7,2],[1,2.25],[0,2.3]],m.near?32:14)
    if(m.near)m.at(cx,13.93,cz,0,()=>m.radial(24,0,0,()=>{for(const [a,b] of [[[5.5,.7],[4.4,1.45]],[[4.4,1.45],[2.7,2]]])m.rod(tint(lead,.85),[0,a[1],a[0]],[0,b[1],b[0]],.03,3)}))
    for(const [x,z,a,w] of [[cx,.004,0,W],[W+.004,cz,-pi/2,D],[-.004,cz,pi/2,D]])m.at(x,0,z,a,()=>{for(const s of sides)m.at(s*(w/2+2.65)/2,0,0,0,()=>patches(m,(w-5.4)/2,.3,8.7,.01,46));patches(m,5.2,4,9.8,.25,24)})
    m.at(cx,0,cz,0,()=>m.radial(8,R*cos(pi/8),0,()=>patches(m,4.6,10,13.5,.012,16)));m.at(cx,0,cz,0,()=>m.radial(8,R*cos(pi/8),0,()=>pointed(m,0,10.1,.02,.85,1.9)))
    // Street front: two windows above, barred ones low under blind arches.
    for(const s of sides)pointed(m,cx+s*.95,5,.26,.85,2.5,{pane:1.65})
    for(const x of [2.1,W-1.6])pointed(m,x,.7,.03,1.5,2.7,{pane:1.55,wide:.26})
    for(const [x,z,a,w] of [[W,cz,-pi/2,D],[0,cz,pi/2,D],[cx,-D,pi,W]])m.at(x,0,z,a,()=>{for(const s of sides){pointed(m,s*w*.34,.7,.03,1.4,2.7,{pane:1.55,wide:.26});pointed(m,s*.95,5,.26,.85,2.5,{pane:1.65})}})
    minaret(m,-1.04,1.06)
  })
}
function minaret(m,x,z){
  const n=m.near?16:8
  m.lathe(shaft,x,2.6,z,[[1.5,0],[1.02,1.9],[1.08,2],[1.08,2.15],[.98,2.2],[.95,9.6]],n)
  m.lathe(shaft,x,12.2,z,[[.95,0],[1.06,.05],[1.06,.25],[1.2,.45],[1.2,.65],[1.42,.95],[1.42,2.35],[1.3,2.35],[1.3,1.3],[.8,1.3]],n)
  m.lathe(shaft,x,13.4,z,[[.86,0],[.84,5.4]],n);m.lathe(copper,x,18.8,z,[[.98,-.05],[.92,.1],[.5,2.4],[.05,5],[0,5.1]],n)
  m.ball(copper,x,24.1,z,.14,.2,.14,7,5);if(m.near)m.arch(copper,x,24.75,z+.03,.24,.24,.07,.06,12,0,-.35*pi,1.35*pi)
  // Door to the balcony, a small plain green flag and strings of lamps.
  m.at(x,0,z,0,()=>{
    m.wall(dark,0,14.4,.88,.5,1.6)
    if(!m.near)return
    m.rod(0x3c4042,[-1.3,14.2,.5],[-2.1,16.1,.9],.03,5);for(const f of [0,1])m.at(-2.05,15.65,.9,f*pi,()=>m.wall(0x2d7a55,f?.45:-.45,-.25,0,.9,.6))
    for(let i=0;i<8;i++){const a=tau*i/8;for(let k=0;k<3;k++)m.ball(0xf0d8a4,sin(a)*1.52,14.3-k*.3,cos(a)*1.52,.08,.08,.08,5,3)}
    for(const y of [6.4,11])m.wall(dark,.2,y,.99,.08,.5)
  })
}
