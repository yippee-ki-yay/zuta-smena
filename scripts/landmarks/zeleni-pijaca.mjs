// Pijaca Zeleni venac. Sources are listed in zeleni-pijaca.md.
import {pi,tau,sin,cos,lerp} from './kit.mjs'
import {edge} from './banovo-kit.mjs'
import {place,up,away,sides} from './monument-kit.mjs'
import {heaps} from './pijaca-kit.mjs'

const X=-200,Z=-375,{at,level}=place(X,Z)
const red=0x8b363c,deep=0x6d272e,white=0xe9e3d4,cream=0xd9d1be,glass=0x36444a,green=0x2f7a50,steel=0x8f9a94

// Polygonal roof whose eaves swell into an arch in the middle of every side.
function wave(m,n,outer,inner,wall,y,bump,rise,phase=0){
  const steps=m.near?10:4,f=1/cos(pi/n)
  const swell=t=>(.5-.5*cos(tau*t))**1.25
  for(let i=0;i<n;i++){
    const a=tau*i/n+phase,b=tau*(i+1)/n+phase
    const p=(t,r,h)=>[lerp(sin(a),sin(b),t)*r*f,h,lerp(cos(a),cos(b),t)*r*f]
    for(let k=0;k<steps;k++){
      const s=k/steps,t=(k+1)/steps,h=y+bump*swell(s),g=y+bump*swell(t)
      const hi=y+rise+bump*.25*swell(s),gi=y+rise+bump*.25*swell(t)
      up(m,m.near&&k%2?0x853238:red,p(s,outer,h),p(t,outer,g),p(t,inner,gi),p(s,inner,hi))
      away(m,deep,[0,y,0],p(s,outer,h),p(t,outer,g),p(t,outer,g-.34),p(s,outer,h-.34))
      const q=[p(s,outer,h-.34),p(t,outer,g-.34),p(t,wall,g-.34),p(s,wall,h-.34)]
      away(m,cream,[0,y+40,0],...q)
      away(m,white,[0,y,0],p(s,wall,y-.6),p(t,wall,y-.6),p(t,wall,g-.3),p(s,wall,h-.3))
    }
  }
}
// Mansard lantern clad in white panels with red diamonds.
function checker(m,y,r0,r1,h,phase=pi/4){
  const nu=4,nv=5
  for(let i=0;i<4;i++){
    const a=tau*i/4+phase,b=tau*(i+1)/4+phase
    const p=(u,v,k=0)=>{const r=lerp(r0,r1,v)*Math.SQRT2+k;return [lerp(sin(a),sin(b),u)*r,y+h*v,lerp(cos(a),cos(b),u)*r]}
    away(m,m.near?0xe8dfd2:0xbd8f8b,[0,y,0],p(0,0),p(1,0),p(1,1),p(0,1))
    if(!m.near)continue
    for(let j=0;j<nu;j++)for(let k=0;k<nv;k++){
      const u=(j+.5)/nu,v=(k+.5)/nv
      away(m,m.shade(red,.05),[0,y,0],p(u-.5/nu,v,.03),p(u,v-.5/nv,.03),p(u+.5/nu,v,.03),p(u,v+.5/nv,.03))
    }
    m.rod(deep,p(0,0),p(0,1),.09,4)
  }
  m.at(0,0,0,phase-pi/4,()=>{
    m.box(deep,0,y+h+.1,0,r1*2+.9,.26,r1*2+.9)
    m.lathe(red,0,y+h+.2,0,[[(r1+.35)*Math.SQRT2,0],[.35,.75],[0,.8]],4,pi/4,false)
  })
}
function turret(m,x,z,yaw,w){
  const [u,v]=at(x,z),y=level(x,z)
  m.at(u,y,v,yaw,()=>{
    m.box(white,0,1.2,0,w,6.4,w,'td')
    wave(m,4,w/2+1.15,w*.3,w/2,4.35,1.25,1.7,pi/4)
    checker(m,6.1,w*.31,w*.2,3.1)
    if(!m.near)return
    m.radial(4,w/2,0,()=>{
      m.reflect(()=>m.wall(glass,0,1.45,.03,w*.62,2.5))
      m.box(white,0,1.45,.06,.14,2.5,.08);m.box(green,0,2.82,.1,w*.68,.24,.2)
      m.lit(()=>m.wall(0xf0dfae,0,4.6,.05,.7,.42))
    })
  })
}

// Curved market halls, as pairs of points on the street and yard walls.
const halls=[
  [[[-223.2,-409.2],[-211.2,-411.1]],[[-223.8,-406.7],[-212.9,-406.3]],[[-224.4,-402.6],[-213.9,-401.6]],[[-224.3,-397.1],[-213.8,-396.2]],[[-222.2,-386.9],[-212.3,-390.8]]],
  [[[-217.7,-375.7],[-207.9,-379.6]],[[-215.7,-371.9],[-205,-376.5]],[[-213.4,-368.8],[-202.1,-373.3]],[[-209,-364.6],[-198.7,-370.3]],[[-204.5,-361],[-193.8,-367.1]],[[-200.5,-359],[-191.9,-363.2]]],
  [[[-196,-347.9],[-185.6,-352.1]],[[-193.7,-342.3],[-183.3,-346.5]],[[-191.5,-336.6],[-181,-340.8]],[[-189.2,-331],[-178.8,-335.2]]],
  [[[-186.4,-361.5],[-189.3,-368.7]],[[-176.3,-365.4],[-179.1,-372.6]],[[-166.1,-369.3],[-169,-376.6]]]
]
function hall(m,run){
  const st=run.map(([a,b])=>{
    const p=at(...a),q=at(...b),g=Math.max(level(...a),level(...b))
    const o=(s,t,h)=>[lerp(p[0],q[0],s)+t*(p[0]-q[0])/9,g+h,lerp(p[1],q[1],s)+t*(p[1]-q[1])/9]
    return {o,g,p,q}
  })
  for(let i=1;i<st.length;i++){
    const a=st[i-1],b=st[i]
    const c=[(a.p[0]+b.q[0])/2,(a.g+b.g)/2+1,(a.p[1]+b.q[1])/2]
    for(const [s,t]of [[0,1],[1,-1]]){
      away(m,white,c,a.o(s,0,-3.5),b.o(s,0,-3.5),b.o(s,0,3.5),a.o(s,0,3.5))
      m.finish('sheet',()=>up(m,0x9c3e44,a.o(s,t*.9,3.35),b.o(s,t*.9,3.35),b.o(.5,0,5.5),a.o(.5,0,5.5)))
      away(m,deep,c,a.o(s,t*.9,3.1),b.o(s,t*.9,3.1),b.o(s,t*.9,3.37),a.o(s,t*.9,3.37))
      if(!m.near)continue
      // Shop windows and red fascia.
      const e=a.o(s,t*.05,0),f=b.o(s,t*.05,0),flip=s===0
      const [u,v]=flip?[e,f]:[f,e]
      edge(m,[u[0],u[2]],[v[0],v[2]],w=>{
        for(const back of [0,pi]){
          m.at(back?w:0,Math.max(a.g,b.g),0,back,()=>{
            m.reflect(()=>m.wall(glass,w/2,1.45,.05,w-.7,2.1))
            m.wall(red,w/2,2.78,.07,w-.2,.38)
            for(let k=0;k<=2;k++)m.wall(white,.35+(w-.7)*k/2,1.45,.09,.12,2.1)
          })
        }
      })
    }
    m.rod(deep,a.o(.5,0,5.52),b.o(.5,0,5.52),.13,5)
  }
  for(const e of [st[0],st.at(-1)]){
    const ref=st[e===st[0]?1:st.length-2].o(.5,0,1)
    away(m,white,ref,e.o(0,0,-3.5),e.o(1,0,-3.5),e.o(1,0,3.4),e.o(0,0,3.4))
    away(m,white,ref,e.o(0,0,3.4),e.o(1,0,3.4),e.o(.5,0,5.4),e.o(.5,0,5.4))
  }
}
function pavilion(m){
  // Two-storey octagon in the middle of the yard.
  const [x,z]=at(-195.1,-391.2),y=level(-195,-391)
  m.at(x,y,z,0,()=>{
    const oct=(r,b,t,col=white)=>m.lathe(col,0,b,0,[[r/cos(pi/8),0],[r/cos(pi/8),t-b],[0,t-b]],8,0,false)
    oct(6.1,-2.5,5)
    wave(m,8,8.5,5.9,6.6,5,1.15,1.75)
    oct(6.35,6.5,6.85,cream);oct(3.9,6.8,10.4)
    wave(m,4,5.1,2.4,3.7,10.2,1.35,1.75,pi/4)
    checker(m,11.75,2.6,1.55,3.9)
    if(m.near)m.radial(4,2.02,12.5,()=>{
      m.box(deep,0,1.15,.1,1.15,1.9,1,'d');m.reflect(()=>m.wall(glass,0,1.15,.63,.75,1.35))
      m.wall(red,0,1.15,.66,.07,1.35);m.box(red,0,2.15,.1,1.45,.14,1.4)
    })
    m.rod(steel,[0,16.2,0],[0,18.9,0],.045,4)
    for(let i=0;i<8;i++){const a=tau*i/8;m.drum(white,sin(a)*7.6,1.5,cos(a)*7.6,.24,7,m.near?9:5)}
    if(!m.near)return
    m.radial(8,6.12,0,i=>{
      for(const h of [1.35,3.55])m.reflect(()=>m.wall(glass,0,h,.03,3.7,h>2?.75:1.9))
      m.box(green,0,2.5,.1,4,.2,.2);m.wall(white,0,1.35,.06,.13,1.9)
      if(i%2)m.lit(()=>m.wall(0xf0dfae,0,5.45,.62,.5,.36))
    },pi/8)
    m.radial(8,6.15,6.85,()=>{
      m.box(cream,0,1,0,5.05,.16,.32);m.box(cream,0,.1,0,5.05,.18,.3)
      for(let k=0;k<12;k++)m.box(cream,-2.3+k*.418,.55,0,.15,.8,.15,'td')
    },pi/8)
    m.radial(8,3.92,6.85,()=>{
      m.reflect(()=>m.wall(glass,0,1.95,.03,2.5,1.75))
      for(const s of [-1,0,1])m.box(0x4b3f3b,s*.83,1.95,.06,.09,1.75,.07)
      m.wall(0x4b3f3b,0,2.2,.09,2.5,.07)
    },pi/8)
  })
}
function stall(m,x,z,yaw,k){
  const [u,v]=at(x,z)
  m.at(u,level(x,z),v,yaw,()=>{
    m.box(green,0,.4,0,2.3,1.1,1.05,'d');m.box(0xb9beba,0,.98,0,2.4,.07,1.15)
    if(!m.near)return
    heaps(m,k,0,1.04)
  })
}
function yard(m){
  // Lattice canopy between the halls and the lower street.
  const top=[[-227.3,-416.8],[-224.9,-405.9],[-225.4,-397.2],[-223.3,-386.8],[-219.6,-376.8],[-213.9,-368.1],[-208.7,-362.8],[-201.6,-358.6],[-198.4,-349.5],[-194.6,-340.9]]
  const n=top.length-1,low=t=>[lerp(-243.5,-212.3,t),lerp(-410.9,-333.3,t)]
  const h=t=>lerp(level(-230,-412),level(-206,-338),t)+5.9
  const pt=(i,s)=>{const [a,b]=top[i],[c,d]=low(i/n);const [x,z]=at(lerp(a,c,s),lerp(b,d,s));return [x,h(i/n)+.75*sin(pi*s),z]}
  const q=m.near?4:2
  for(let i=0;i<n;i++)for(let k=0;k<q;k++){
    const f=[pt(i,k/q),pt(i+1,k/q),pt(i+1,(k+1)/q),pt(i,(k+1)/q)]
    up(m,k%2?0xc5d2c6:0xd0dacf,...f)
    away(m,0xaebfb0,[f[0][0],f[0][1]+30,f[0][2]],...f.map(([x,y,z])=>[x,y-.06,z]))
  }
  if(!m.near)return
  for(let i=0;i<=n;i++){
    for(let k=0;k<q;k++)m.rod(0x3e7a58,pt(i,k/q).map((v,j)=>j===1?v-.3:v),pt(i,(k+1)/q).map((v,j)=>j===1?v-.3:v),.07,4)
    for(const s of [.04,.96]){const p=pt(i,s),g=level(p[0]+X,p[2]+Z);m.rod(0x3e7a58,[p[0],g-.2,p[2]],[p[0],p[1]-.2,p[2]],.09,6)}
  }
  for(let i=0;i<14;i++){const t=(i+.5)/14,a=low(t);stall(m,a[0]+4+(i%2)*3.4,a[1]+-1.2,-1.19,i)}
}
function stands(m,x,z,length,yaw){
  // Curved white shelters above double rows of green stalls.
  const c=cos(yaw),s=sin(yaw),n=Math.round(length/3)
  for(let i=0;i<n;i++){
    const d=(i-(n-1)/2)*3,px=x+c*d,pz=z+s*d,[u,v]=at(px,pz)
    for(const k of sides)stall(m,px-s*k*1.25,pz+c*k*1.25,yaw,i+k+1)
    m.at(u,level(px,pz),v,yaw,()=>{
      for(const k of sides)for(let j=0;j<3;j++){
        const p=t=>[2.75*sin(t)*k,2.55+.75*cos(t)]
        const a=p(j*pi/6),b=p((j+1)*pi/6)
        const q=[[-1.5,a[1],a[0]],[1.5,a[1],a[0]],[1.5,b[1],b[0]],[-1.5,b[1],b[0]]]
        up(m,0xdcdcd6,...q);away(m,0xb7b9b4,[0,30,0],...q.map(([x,y,z])=>[x,y-.04,z]))
      }
      if(m.near)for(const k of sides){m.rod(steel,[-1.5,-.3,k*.5],[-1.5,3.2,k*.5],.06,5);m.rod(steel,[-1.5,2.5,k*.5],[-1.5,2.75,k*2.5],.05,4)}
    })
  }
}
function corners(m){
  // Flat service blocks at both ends of the lower street.
  const block=(pts,h)=>{
    const g=Math.max(...pts.map(p=>level(...p))),q=pts.map(p=>at(...p))
    m.plan(white,q,g-4,g+h,0xa7a39a);m.plan(red,q,g+h,g+h+.4)
  }
  block([[-229.4,-371.8],[-216.2,-340.7],[-219.8,-329.8],[-226.4,-330.4],[-235,-369.8]],3)
  // Shops towards the lower street follow the slope of the pavement.
  const n=9,f=t=>[lerp(-235,-226.4,t),lerp(-369.8,-330.4,t)]
  for(let i=0;i<n;i++){
    const a=f(i/n),b=f((i+1)/n),y=Math.max(level(...a),level(...b))
    edge(m,at(...a),at(...b),w=>{
      m.box(cream,.2,y+1.2,.1,.5,4.4,.3,'b');const pane=()=>m.wall(i%3?0xf2efe6:glass,w/2+.1,y+1.35,.05,w-.6,2.5);if(i%3)m.finish('shelves',pane);else m.reflect(pane)
      m.box(green,w/2,y+2.85,.16,w,.55,.34,'b')
      if(!m.near)return
      m.box(0x3e4a45,w*.72,y+1.1,.08,1.1,2.3,.08,'b');m.wall(0x3e4a45,w*.36,y+1.35,.08,.08,2.5)
      m.lit(()=>m.wall(0xf0dfae,w/2,y+2.85,.35,w*.4,.2))
    })
  }
  block([[-237.7,-377.6],[-232.5,-379.6],[-238.7,-395.5],[-241.8,-394.5]],3.4)
  block([[-241.4,-424.9],[-243.6,-418.6],[-234.6,-415.3],[-230.1,-416.8],[-231.6,-422.1]],3.4)
}
export default function build(m){
  for(const h of halls)hall(m,h)
  turret(m,-215,-383.2,.38,9.6);turret(m,-193.4,-355.6,.38,9.6)
  turret(m,-219.6,-414.6,-.34,8.8);turret(m,-200.4,-331.4,.4,9.4)
  pavilion(m);yard(m);corners(m)
  stands(m,-175.5,-389,15,1.184);stands(m,-171,-352,9,1.184)
  stands(m,-181.5,-383.5,9,1.184);stands(m,-193,-407,9,.5)
}
