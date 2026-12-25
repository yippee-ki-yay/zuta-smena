// Fontana, Pariske komune 13: the local centre of Blok 1 from 1967. White
// bands wrap a dark ground floor and an open gallery on red columns.
import {place,inset,soffit,pane,glow,board,cooler,shopfront,tint,cos,sin,pi} from './nbw-kit.mjs'

const ox=-4029,oz=-1721
const white=0xe9e8e2,dark=0x36383a,red=0x96302c,cream=0xe9d8a4,roof=0x8d8d87
export default m=>{
  const s=place(m,ox,oz),pts=s.outline(199775263),y=s.floor(pts),L=p=>s.local(p)
  const low=inset(pts,1.3),up=inset(pts,2.1),rim=inset(pts,.25)
  m.at(0,y,0,0,()=>{
    m.plan(dark,L(low),-1,3.2)
    m.plan(white,L(rim),3.1,4.55,0xa7a59d)
    m.plan(0x3b3634,L(up),4.4,6.9)
    m.plan(white,L(pts),6.75,7.95,roof)
    soffit(m,0xb9b7ae,L(rim),3.1);soffit(m,0xc9c7be,L(pts),6.75)
    // Thin dark flashing along both bands.
    if(m.near)m.plan(0x55575a,L(inset(pts,-.03)),7.88,7.98,roof)
    // Hall roof in cream and yellow behind the bands.
    m.at(-4041-ox,0,-1722-oz,-1.29,()=>{
      m.box(cream,0,8.9,0,20,2,12.5,'d');m.box(0xe3b948,0,9.75,0,20.1,.5,12.6,'d')
      if(m.near)for(const u of [-6,0,6])m.box(0xa7aaa8,u,10.3,-2,1.6,.7,1.6,'d')
    })
  })
  s.walls(low,y,(w,i)=>ground(m,w,i))
  s.walls(up,y,(w,i)=>gallery(m,w,i))
  // Every shop has one sign, two to a long wall, longest walls first.
  const long=rim.map(([a,b],i)=>[Math.hypot(rim[(i+1)%rim.length][0]-a,rim[(i+1)%rim.length][1]-b),i]).sort((a,b)=>b[0]-a[0]).slice(0,4).map(q=>q[1])
  s.walls(rim,y,(w,i)=>signs(m,w,long.indexOf(i)))
  cup(m,s)
}
function ground(m,w,i){
  if(w<3.6){m.wall(tint(dark,.8),0,1.6,.02,w,3.2);return}
  const n=Math.max(1,Math.round(w/6)),p=w/n
  for(let k=0;k<n;k++){
    const u=p*(k+.5)-w/2
    if((k+i)%5===4)m.wall(0x8c2f2a,u,1.6,.03,p-.6,3)
    else if((k*3+i)%7===3){
      m.wall(0x4a4c4c,u,1.45,.03,p-1.2,2.7)
      if(m.near)for(let j=1;j<9;j++)m.wall(0x5d6060,u,j*.3,.04,p-1.2,.04)
    }else m.at(u,0,0,0,()=>shopfront(m,p-.7,2.85,.04,{frame:0xc3c6c2,glass:0x485659}))
  }
  if(m.near)for(let k=0;k<=n;k++)m.box(0x2d2f31,p*k-w/2,1.55,.9,.34,3.1,.34,'td')
}
function gallery(m,w,i){
  if(w<3){m.wall(red,0,5.65,.02,w,2.3);return}
  const n=Math.max(1,Math.round(w/3.3)),p=w/n
  for(let k=0;k<n;k++){
    const u=p*(k+.5)-w/2,q=(k*2+i*3)%9
    if(q<2)m.wall(red,u,5.65,.02,p,2.3)
    else if(q===2)m.wall(cream,u,5.65,.02,p,2.3)
    else{
      pane(m,0x3f4f55,u,5.65,.04,p-.14,2.2)
      if(m.near){m.wall(0x2c2f31,u,5.65,.06,.07,2.3);m.wall(0x2c2f31,u,6.15,.06,p,.06)}
    }
    if(m.near&&q===2)cooler(m,u,5.2,.02)
  }
  for(let k=0;k<=n;k++){
    m.box(red,p*k-w/2,5.65,1.25,.24,2.3,.24,'td')
    if(m.near&&k%2)m.box(0x2a2c2d,p*k-w/2,6.35,1.42,.2,.3,.1,'')
  }
}
const names=[['ТОРНИК',0x2463ad,0xffffff],['MAXI',0x1b4fa3,0xffffff],['ПОШТА 11172',0xe5b92e,0x20232a],['KAFETERIJA',0x2c2a28,0xe9dfc8],['LARA PHARM',0x2f8e57,0xffffff],['GASTRO PUB FONTANA',0x2a2521,0xe2b56a]]
function signs(m,w,k){
  if(w<11)return
  const list=k===0?[0,3]:k===1?[1,2]:k===2?[4]:k===3?[5]:[]
  list.forEach((n,j)=>{
    const [s,b,c]=names[n],q=1.6+s.length*.42
    board(m,s,w*((j+.5)/list.length-.5)-1,3.8,.02,q,.84,b,c)
  })
  glow(m,0xf6e2b2,0,3.12,-.6,w*.8,.07)
}
/** Faceted mosaic cup above a lower basin, on the lawn by the street. */
function cup(m,s){
  const x=-4011,z=-1739.5,blue=[0x6fa3cc,0x8fbad6,0x7fb0d2,0xa6cddd,0x6699c4,0xb9d9e2]
  m.at(x-ox,s.level(x,z)+.05,z-oz,.5,()=>{
    const ring=(R,Q,n,ph)=>Array.from({length:n},(_,i)=>[R*cos(2*pi*i/n+ph),Q*sin(2*pi*i/n+ph)])
    const band=(a,ya,b,yb,shade=1)=>a.forEach((p,i)=>{
      const j=(i+1)%a.length,L=m.near?5:1,H=m.near?3:1
      const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
      for(let u=0;u<L;u++)for(let v=0;v<H;v++){
        const at=(u,v)=>{const c=mix(mix(a[i],a[j],u/L),mix(b[i],b[j],u/L),v/H);return [c[0],ya+(yb-ya)*v/H,c[1]]}
        m.face(tint(blue[(u*2+v*3+i)%6],shade),at(u+1,v),at(u,v),at(u,v+1),at(u+1,v+1))
      }
    })
    const flat=(p,y,c,dy)=>m.reflect(()=>{for(let i=1;i<p.length-1;i++)m.tri(c,[p[0][0],y,p[0][1]],[p[i+1][0],y,p[i+1][1]],[p[i][0],y,p[i][1]])})
    const a=ring(4.3,3.6,6,.2),b=ring(3.95,3.28,6,.2)
    band(a,-.2,a,.5);band(a,.5,b,.5,1.12);band(b.slice().reverse(),.1,b.slice().reverse(),.5,.8)
    flat(b,.3,0x6d8a62)
    const c=ring(.36,.36,8,0),d=ring(2.35,2.05,6,.35),e=ring(2.45,2.14,6,.35),f=ring(2.2,1.9,6,.35)
    band(c,.2,c,1.15,.9)
    const o=ring(.5,.44,6,.35)
    o.forEach((p,i)=>{const j=(i+1)%6;m.face(0xb4ac90,[o[j][0],1.12,o[j][1]],[p[0],1.12,p[1]],[d[i][0],1.72,d[i][1]],[d[j][0],1.72,d[j][1]])})
    band(d,1.72,e,2.02);band(e,2.02,f,2.02,1.15);flat(f,1.99,0x74a9a6)
    if(m.near)m.lit(()=>{for(const t of [.5,2.4,4.3])for(let j=0;j<3;j++)m.rod(0xb9d2d8,[(2.3+.05*j)*cos(t),1.95-.52*j,(2+.05*j)*sin(t)],[(2.35+.05*j)*cos(t),1.43-.52*j,(2.05+.05*j)*sin(t)],.03,3)})
  })
}
