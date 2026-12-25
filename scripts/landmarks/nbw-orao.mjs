// The Orao of Airport City. It stood on a mast until 2025 and now lies in
// pieces on the car park, wings on the ground, behind a green site fence.
import {place,painted,sin,cos,pi} from './nbw-kit.mjs'

const silver=0xb9bdba,pale=0xd6d5c8,dull=0x8f9795,green=0x1f5c46,steel=0x333d45
export default m=>{
  place(m,-5211.5,-465.2)
  // Nose towards -Z, which points north-east.
  m.at(0,.06,0,.68,()=>{
    body(m)
    if(m.near)wings(m)
    fence(m)
  })
}
function body(m){
  // Stations: along, centre height, half width, half height.
  const S=[[-6.4,1.52,.03,.03],[-5.6,1.56,.24,.25],[-4.6,1.66,.44,.46],[-3.5,1.76,.55,.62],[-2.3,1.8,.68,.7],[-.6,1.8,.86,.7],[1.4,1.76,.87,.66],[3.6,1.74,.74,.58],[5.3,1.76,.56,.47],[5.9,1.76,.44,.4]]
  const n=m.near?14:8
  const pt=([z,y,a,b],t)=>{const c=cos(t),s=sin(t),e=.82;return [Math.sign(c)*Math.abs(c)**e*a,y+Math.sign(s)*Math.abs(s)**e*b,z]}
  for(let i=1;i<S.length;i++)for(let j=0;j<n;j++){
    const a=2*pi*j/n,b=2*pi*(j+1)/n,g=t=>[cos(t),sin(t),0]
    const col=m.near?[silver,pale,dull,silver,0xc6c8c2][(i*3+j*2+(i*j)%3)%5]:silver
    m.face(col,pt(S[i-1],a),pt(S[i],a),pt(S[i],b),pt(S[i-1],b),g(a),g(a),g(b),g(b))
  }
  m.at(0,0,5.9,0,()=>{for(const e of [-.24,.24])m.wall(0x22282a,e,1.76,.02,.36,.5)})
  // Canopy, spine and the two intakes.
  m.reflect(()=>m.ball(0x7b8d8c,0,2.2,-2.95,.42,.5,1.15,m.near?12:6,m.near?6:4))
  m.ball(silver,0,2.2,-.1,.44,.48,3.5,m.near?10:5,m.near?6:4)
  if(m.near)for(const z of [-3.35,-2.35])m.box(pale,0,2.44,z,.72,.34,.06,'')
  for(const e of [-1,1]){
    m.ball(pale,e*.86,2,-1.15,.34,.42,.95,m.near?10:6,m.near?6:4)
    m.rod(pale,[e*.9,2,-1.95],[e*.88,2,-1.2],.36,m.near?10:6,.4)
    m.at(e*.9,2,-1.94,pi,()=>{for(let i=0;i<8;i++){const t=i*pi/4,u=t+pi/4;m.tri(0x343c3e,[0,0,0],[.35*cos(t),.35*sin(t),0],[.35*cos(u),.35*sin(u),0])}})
  }
  // Swept fin with the tricolour, faces on both sides.
  const fin=[[1.9,2.1],[5.2,2.1],[5.95,4.2],[4.6,4.25]]
  for(const e of [-1,1]){
    const q=fin.map(([z,y])=>[e*(y<3?.1:.04),y,z]);m.face(silver,...(e>0?q.reverse():q))
    ;[0xb23b3a,0xe9e8e2,0x35618f].forEach((c,i)=>{
      const y=3.1+i*.12,r=[[4.3,y],[4.95,y],[4.99,y+.12],[4.34,y+.12]].map(([z,h])=>[e*.105,h,z])
      m.face(c,...(e>0?r.reverse():r))
    })
  }
  m.face(pale,[.04,4.25,4.6],[-.04,4.25,4.6],[-.04,4.2,5.95],[.04,4.2,5.95])
  m.face(dull,[-.1,2.1,1.9],[-.04,4.25,4.6],[.04,4.25,4.6],[.1,2.1,1.9])
  m.face(dull,[.1,2.1,5.2],[.04,4.2,5.95],[-.04,4.2,5.95],[-.1,2.1,5.2])
  // Transport frame.
  for(const e of [-.6,.6])m.box(steel,e,.48,2.2,.2,.22,6.4,'')
  for(const z of [-.7,1.9,4.9]){m.box(steel,0,.5,z,1.5,.2,.22,'');m.box(steel,0,.88,z,.5,.6,.2,'')}
  if(m.near)for(const e of [-.72,.72])for(const z of [-.4,4.4])m.rod(0x1c1e1f,[e-.1,.27,z],[e+.1,.27,z],.27,8,.27,true)
}
function wings(m){
  const wing=(pts,y,tilt,col)=>{
    const h=([x,z])=>y+x*tilt
    const top=pts.map(p=>[p[0],h(p),p[1]]);m.face(col,...top);m.face(dull,...top.map(([x,y,z])=>[x,y-.16,z]).reverse())
    for(let i=0;i<4;i++){const a=top[i],b=top[(i+1)%4],d=q=>[q[0],q[1]-.16,q[2]];m.face(dull,a,d(a),d(b),b)}
    return h
  }
  const left=wing([[-2.75,-4.9],[-2.35,-.7],[.1,.7],[-.2,-3.1]],.44,.045,pale)
  wing([[2.8,-1.5],[.1,-4.2],[.3,-.6],[2.6,1.7]],.42,-.05,0xc7cac4)
  wing([[-2.6,1.4],[-2.5,4.2],[-.9,4.6],[-.8,2.2]],.34,.02,silver)
  // Black lettering which was once read from below.
  painted(m,0x23272a,'AIRPORT',(u,v)=>[-1.62-v,left([-1.62-v,0])+.03,-1.5-u*1],.62,.18)
  painted(m,0x23272a,'CITY',(u,v)=>[-.72-v,left([-.72-v,0])+.03,-1.5-u],.55,.18)
}
function fence(m){
  const w=6.4,d=14.2,H=2
  for(const [x,z,a,l] of [[-w/2,0,pi/2,d],[w/2,0,pi/2,d],[0,-d/2,0,w],[0,d/2,0,w]])m.at(x,0,z,a,()=>{
    const n=Math.round(l/2.6)
    for(let i=0;i<=n;i++){
      const u=l*(i/n-.5)
      m.box(green,u,H/2-.05,0,.07,H+.3,.07,'d')
      if(m.near)m.box(0xb7b2a6,u,.09,0,.75,.18,.26,'d')
    }
    for(const y of [.22,H+.06])m.box(green,0,y,0,l,.05,.05,'')
    if(!m.near)return
    // Diamond mesh, drawn once for each side.
    const step=.36,k=Math.floor((l+H)/step)
    for(const e of [-1,1])for(let i=1;i<k;i++){
      const s=-l/2-H+i*step
      let a=[s,.15],b=[s+H,H+.1]
      if(a[0]<-l/2)a=[-l/2,.15-l/2-s]
      if(b[0]>l/2)b=[l/2,H+.1-(s+H-l/2)]
      const t=.009,q=[[a[0]-t,a[1]+t,0],[a[0]+t,a[1]-t,0],[b[0]+t,b[1]-t,0],[b[0]-t,b[1]+t,0]].map(([x,y])=>[e*x,y,0])
      m.face(green,...q);m.face(green,...q.slice().reverse())
    }
  })
}
