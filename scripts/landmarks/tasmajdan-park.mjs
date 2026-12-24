// Tašmajdan park: flower beds, the star fountain and Don Kihot. Sources are in tasmajdan.md.
import {readFileSync} from 'node:fs'
import {tau,pi,sin,cos,lerp} from './kit.mjs'
import {edge} from './banovo-kit.mjs'
import {place,up,sides} from './monument-kit.mjs'

const {at,level}=place(850,90)
const plan=JSON.parse(readFileSync(new URL('tasmajdan-plan.json',import.meta.url),'utf8'))
const granite=0x9b9a94,dark=0x5d5f5e,bronze=0x3c3b34

function bed(m,[a,b]){
  // Banded planting that follows the fall of the promenade.
  const n=m.near?24:6,len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len],v=[-u[1],u[0]]
  const w=(s,t)=>[a[0]+u[0]*s+v[0]*t,a[1]+u[1]*s+v[1]*t]
  const p=(s,t,h)=>{const q=w(s,t),[x,z]=at(...q);return [x,level(...q)+h,z]}
  const strip=(col,t0,t1,h)=>{
    for(let i=0;i<n;i++)up(m,col,p(len*i/n,t0,h),p(len*(i+1)/n,t0,h),p(len*(i+1)/n,t1,h),p(len*i/n,t1,h))
  }
  m.finish('foliage',()=>strip(0xa6cf80,-3.1,3.1,.16))
  const bands=[[0xdd7a2f,-2.2,-1.3],[0x5b78b8,-1.1,-.3],[0xcf5a86,.3,1.1],[0xe0a63a,1.3,2.2]]
  m.finish('flowers',()=>bands.forEach(([c,s,t],i)=>strip(c,s,t,.27+i%2*.03)))
  for(const t of [-3.15,3.15])for(let i=0;i<n;i++){
    const f=p(len*i/n,t,0),g=p(len*(i+1)/n,t,0)
    const h=y=>r=>[r[0],r[1]+y,r[2]],lo=h(-.1),hi=h(.24)
    for(const r of [0,1])m.face(granite,...(r?[lo(f),lo(g),hi(g),hi(f)]:[lo(g),lo(f),hi(f),hi(g)]))
    up(m,granite,hi(f),hi(g),p(len*(i+1)/n,t*.955,.24),p(len*i/n,t*.955,.24))
  }
  if(!m.near)return
  for(const [c,s,t] of bands)for(let i=Math.round(len*(t-s)*1.6);i>0;i--){
    // A few taller heads break the flat outline of each band.
    const q=p(len*m.random(),lerp(s,t,m.random()),.33+.05*m.random()),r=.045+.025*m.random()
    m.lathe(m.shade(m.random()<.1?0xeee7da:c,.17),q[0],q[1],q[2],[[r*.3,-.05],[r,0],[0,.04]],5,m.random()*3,false)
  }
  for(let d=5;d<len-3;d+=9.5)for(const r of sides){
    // Benches on both sides of the bed, facing it.
    const q=w(d,r*6.1),[x,z]=at(...q)
    m.at(x,level(...q),z,Math.atan2(u[1],u[0])+(r>0?pi:0),()=>{
      for(let i=0;i<3;i++)m.box(0x4a3426,0,.45,-.18+i*.17,1.9,.05,.13);for(let i=0;i<3;i++)m.box(0x4a3426,0,.62+i*.16,-.31-i*.04,1.9,.12,.05)
      for(const e of sides){m.box(0x2a2c2c,e*.8,.2,-.05,.07,.5,.5,'d');m.rod(0x2a2c2c,[e*.8,.4,-.27],[e*.8,1.02,-.44],.03,4)}
    })
  }
}
function star(m,x,y,z,r,h,turn){
  // Eight-pointed granite basin with a central column of water.
  const n=16,q=(k,f)=>{const a=tau*k/n+turn;return [x+sin(a)*r*(k%2?.72:1)*f,z+cos(a)*r*(k%2?.72:1)*f]}
  for(let k=0;k<n;k++){
    const [a,b]=q(k,1),[c,d]=q(k+1,1),[e,f]=q(k,.86),[g,i]=q(k+1,.86)
    m.face(k%2?dark:0x6a6c6a,[a,y-1.4,b],[c,y-1.4,d],[c,y+h,d],[a,y+h,b])
    up(m,granite,[a,y+h,b],[c,y+h,d],[g,y+h,i],[e,y+h,f]);m.face(0x74817f,[g,y+h-.4,i],[e,y+h-.4,f],[e,y+h,f],[g,y+h,i])
    m.reflect(()=>up(m,0x3f8f9c,[e,y+h-.2,f],[g,y+h-.2,i],[x,y+h-.2,z],[x,y+h-.2,z]))
  }
  m.lathe(0xe2f0f3,x,y+h-.2,z,[[.34,0],[.2,.8],[.17,1.9],[.05,2.6],[0,2.7]],m.near?8:5)
  if(m.near)for(let k=0;k<12;k++){
    const a=tau*k/12+turn,s=t=>[x+sin(a)*r*.68*(1-t),y+h-.15+3.4*t*(1-t),z+cos(a)*r*.68*(1-t)]
    for(let j=0;j<4;j++)m.rod(0xdcedf1,s(j/4),s((j+1)/4),.02,3)
  }
}
function fountain(m){
  const [x0,z0,x1,z1]=plan.fountain,L=Math.hypot(x1-x0,z1-z0)
  const u=[(x1-x0)/L,(z1-z0)/L],w=(s,t)=>[x0+u[0]*s-u[1]*t,z0+u[1]*s+u[0]*t],h=s=>level(...w(s,0))
  edge(m,at(x0,z0),at(x1,z1),()=>{
    // Granite steps run down between two lines of planters.
    const n=9
    for(let i=0;i<n;i++){
      const s=(i+.5)*L/n,y=Math.max(h(s-L/n/2),h(s+L/n/2),level(...w(s,5)),level(...w(s,-5)))
      m.finish('slabs',()=>m.box(i%2?0xd3cfc3:0xdedacd,s,y-.55,0,L/n+.02,1.3,11.4,'d'))
      if(m.near){m.box(0x8f8d85,s-L/n/2+.12,y+.105,0,.12,.012,11.4,'d')
        // Cobbled margins beside the basins.
        for(const t of sides)for(let k=0;k<5;k++)m.box(0x83817a,s,y+.106,t*(3.5+k*.22),L/n,.012,.04,'d')}
    }
    ;[3.4,10.2,17,23.9].forEach((s,i)=>star(m,s,Math.max(h(s-3),h(s+3))+.12,0,3.3,.75,i%2*pi/8))
    for(const s of [0,6.8,13.6,20.4,27])for(const t of sides){
      const y=level(...w(s,t*6.6))
      m.box(0xd0cdc3,s,y+.35,t*6.6,3.4,.9,1.4,'d');m.box(0x2f3232,s,y+.58,t*6.6,3.44,.12,1.44,'td');m.finish('flowers',()=>m.box([0xd8485a,0xe3a43a,0x8a72c8][(s|0)%3],s,y+.86,t*6.6,3.1,.2,1.1,'d'))
      if(m.near)for(let k=0;k<14;k++)m.ball(m.shade([0xc4384a,0x4c6a35,0x6a5aa8,0x4c6a35,0xe3a43a][(k+(s|0))%5],.14),s+(m.random()-.5)*2.9,y+.93+m.random()*.07,t*6.6+(m.random()-.5)*.95,.12,.11,.12,5,3)
    }
    // Tall banner in the national colours by the lower steps.
    const y=level(...w(27.6,-8.4))
    m.rod(0xe2e3df,[27.6,y-.2,-8.4],[27.6,y+8.6,-8.4],.06,m.near?7:4,.04)
    for(const [i,c] of [0xb72740,0x223c71,0xf3f1ea].entries())for(const r of [0,pi])
      m.at(28.35,y+6.4,-8.4,r,()=>m.wall(c,(r?-1:1)*(i-1)*.44,0,.012,.44,3.9,1,m.near?4:1))
  })
}
function kihot(m){
  // Lean bronze rider with a raised lance on a gaunt horse.
  const [x,z]=at(847.9,54.5),y=level(847.9,54.5),k=m.near?7:4
  m.at(x,y,z,-.9,()=>{
    m.box(0xa9a69b,0,.12,0,3.6,.6,1.9,'d');m.box(0xb7b4a9,0,.5,0,2.9,.3,1.3,'d')
    const rod=(a,b,r,t=r)=>m.rod(m.shade(bronze,.06),a,b,r,k,t,true)
    const ball=(a,b,c,r,h,d)=>m.ball(bronze,a,b,c,r,h,d,k+1,m.near?6:4)
    for(const [a,b] of [[-.75,.2],[-.7,-.22],[.72,.2],[.82,-.22]]){rod([a,1.95,b],[a+.14,1.25,b*1.1],.1,.06);rod([a+.14,1.25,b*1.1],[a-.02,.66,b*1.1],.06,.045);ball(a+.03,.69,b*1.1,.11,.06,.08)}
    rod([-.85,2.05,0],[.8,2.12,0],.27,.24);ball(-.82,2.06,0,.3,.31,.27)
    rod([.75,2.2,0],[1.3,2.95,0],.2,.11);rod([1.24,2.98,0],[1.72,2.66,0],.13,.07);rod([-1.05,2.15,0],[-1.35,1.35,0],.06,.03)
    for(const s of sides){rod([-.05,2.42,s*.2],[.28,1.95,s*.36],.1,.08);rod([.28,1.95,s*.36],[.16,1.3,s*.34],.07,.05);rod([-.02,3.25,s*.2],[s>0?.42:.3,s>0?3.05:2.85,s*.42],.07,.05)}
    rod([-.08,2.35,0],[-.02,3.3,0],.17,.2);ball(0,3.62,0,.13,.2,.13);m.drum(bronze,0,3.8,0,.24,.04,k+2,.2)
    rod([.42,.75,.46],[.36,5.2,.4],.028,.012)
    m.at(.32,2.85,-.5,0,()=>m.drum(bronze,0,0,0,.3,.06,k+2))
  })
}
export default function build(m){
  const {fountain:[a,b,c,d]}=plan;m.grain=Math.atan2(d-b,c-a)
  for(const b of plan.beds)bed(m,b);fountain(m);kihot(m)
}
