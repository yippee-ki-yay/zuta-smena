// Muzej savremene umetnosti at Ušće, Ivan Antić and Ivanka Raspopović, 1965.
// Six marble cubes stand corner to corner in a 3 x 2 grid. Each top corner is
// cut off by a sloping rooflight through the middles of two sides.
// Sources are listed in nbe-landmarks.md.
import {rad,lerp} from './kit.mjs'
import {glazing,rail,reeds,lamp,place} from './nbe-kit.mjs'
import {up,away} from './monument-kit.mjs'

const X=-1392,Z=-1066.1,yaw=52.2*rad,c0=Math.cos(yaw),s0=Math.sin(yaw),{level}=place(X,Z)
const lv=(x,z)=>level(X+c0*x-s0*z,Z+s0*x+c0*z)
const marble=0xfbf5e9,green=0x6c7365,dark=0x4e554a,sky=0x33505f,glass=0x59777d,frame=0x565e54
const A=4.7,P=9.4,H=20.5,L=H-A,F=14.1,BASE=1.5,LINK=10.4,W=.78

// corners k=0 front, 1 right, 2 back, 3 left; q is the middle of a side.
const dir=[[0,1],[1,0],[0,-1],[-1,0]],add2=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
function cube(m,x,z,bands,open){
  const C=dir.map(d=>[x+d[0]*P,z+d[1]*P]),Q=C.map((p,k)=>add2(p,C[(k+1)%4])),ref=[x,12,z]
  const n=m.near
  for(let k=0;k<4;k++){
    const c=C[k],free=open.includes(k)
    for(const [q,back] of [[Q[k],false],[Q[(k+3)%4],true]]){
      // Outer corners hang over the ground floor, inner ones start at the roof.
      const y0=free?bands[0][0]:LINK
      const f=(col,a,b,o=0)=>{
        const nx=(back?-1:1)*(q[1]-c[1]),nz=(back?1:-1)*(q[0]-c[0]),l=Math.hypot(nx,nz),e=[nx/l*o,nz/l*o]
        const s=(c[0]+e[0]-x)**2+(c[1]+e[1]-z)**2>=(c[0]-x)**2+(c[1]-z)**2?1:-1
        const p=(t,y)=>[lerp(c[0],q[0],t)+e[0]*s,y,lerp(c[1],q[1],t)+e[1]*s]
        away(m,col,ref,p(0,a),p(1,a),p(1,b===null?H:b),p(0,b===null?L:b))
      }
      m.dressed(()=>f(marble,y0,null),n?3:0)
      for(const [a,b] of bands)if(free)f(green,a,b,.05)
      // Dark drip edge along the slope and the green pier in the middle.
      if(n){const d=[(q[0]-x)*.012,(q[1]-z)*.012];m.rod(dark,[c[0]+d[0],L+.03,c[1]+d[1]],[q[0]+d[0],H+.03,q[1]+d[1]],.1,4)}
    }
    if(free)m.tri(dark,[c[0],bands[0][0],c[1]],[Q[k][0],bands[0][0],Q[k][1]],[Q[(k+3)%4][0],bands[0][0],Q[(k+3)%4][1]])
    if(free)m.tri(dark,[c[0],bands[0][0],c[1]],[Q[(k+3)%4][0],bands[0][0],Q[(k+3)%4][1]],[Q[k][0],bands[0][0],Q[k][1]])
    // Rooflight with a white grid.
    const a=Q[(k+3)%4],b=Q[k]
    m.reflect(()=>up3(m,sky,[c[0],L,c[1]],[a[0],H,a[1]],[b[0],H,b[1]]))
    if(n){
      const g=(u,v)=>[lerp(c[0],lerp(a[0],b[0],v),u),lerp(L,H,u)+.05,lerp(c[1],lerp(a[1],b[1],v),u)]
      for(const u of [.25,.5,.75])m.rod(0xa9b1ad,g(u,0),g(u,1),.035,3)
      for(let j=1;j<8;j++){
        const v=j/8,t=Math.abs(v-.5)*2
        m.rod(0xa9b1ad,[lerp(a[0],b[0],v),H+.05,lerp(a[1],b[1],v)],[lerp(lerp(a[0],b[0],v),c[0],1-t),lerp(H,L,1-t)+.05,lerp(lerp(a[1],b[1],v),c[1],1-t)],.035,3)
      }
    }
  }
  up(m,0x8d8f88,...Q.map(q=>[q[0],H,q[1]]))
  // Ridge beams and full-height piers at the middles of the sides.
  for(let k=0;k<4;k++){
    const a=Q[k],b=Q[(k+1)%4],w=Math.hypot(a[0]-b[0],a[1]-b[1]),mid=add2(a,b)
    m.box(green,mid[0],H-.02,mid[1],k%2?w+.3:.5,.62,k%2?.5:w+.3)
    m.box(0xe8e7df,mid[0],H+.33,mid[1],k%2?w+.4:.62,.1,k%2?.62:w+.4)
    const out=Math.abs(a[1])>F-.2||Math.abs(a[0])>2*P+A-.2
    m.box(green,a[0],(H+(out?-.8:LINK))/2,a[1],W,H-(out?-.8:LINK),W,'td')
  }
}
function up3(m,col,a,b,c){const n=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);n>0?m.tri(col,a,b,c):m.tri(col,a,c,b)}

// Ground floor bay between two piers, 9.4 m wide.
function bay(m,top,cols=4,rows=2){
  const w=2*A-W,g=m.near
  m.box(green,0,(BASE-.35)-.02,0,w,.36,.3,'b')
  m.wall(dark,0,.2,-.12,w,1.9)
  if(g){
    // Basement windows between louvres.
    for(let i=0;i<6;i++){
      const x=-w/2+(i+.5)*w/6
      if(i%3===1)for(let j=0;j<4;j++)m.wall(0x8c897c,x,.28+j*.2,-.08,w/6-.2,.12)
      else m.reflect(()=>m.wall(0x27343a,x,.58,-.08,w/6-.25,.86))
    }
  }
  m.box(green,0,0,0,w,.3,.2,'b')
  glazing(m,w,BASE,top,cols,rows,{glass,frame,bar:.12,vary:.1,z:-.1})
}
function side(m,units,entry){
  // z=0 is the glass line. Units come from left to right.
  units.forEach((top,i)=>{
    const x=(i-(units.length-1)/2)*2*P
    m.at(x,0,0,0,()=>bay(m,top))
    if(i===units.length-1)return
    m.at(x+P,0,0,0,()=>{
      const w=2*A-W,high=entry===i?13.1:LINK
      if(entry===i){
        // Recessed doors in the shade of the canopy.
        m.wall(0x3a4040,0,3.1,-1.3,w,3.3)
        for(const s of [-1,1])m.box(green,s*(w/2-1),3.1,-.65,2,3.3,1.3,'td')
        m.box(0xc9c4b6,0,BASE-.1,-.6,w,.2,1.5)
        m.at(0,0,-1.25,0,()=>glazing(m,5.2,BASE,4.6,6,2,{glass:0x3f5357,frame:0x23282a,bar:.1}))
        m.lit(()=>m.wall(0xf3e6c4,0,4.45,-1.18,4.9,.1))
        glazing(m,w,4.9,high-.6,4,4,{glass,frame,bar:.12,z:-.1})
        m.box(green,0,4.75,-.5,w,.3,1.2,'b')
      }else bay(m,6.9,4,3)
      if(entry!==i){m.box(green,0,7.15,0,w,.5,.3,'b');glazing(m,w,7.4,high-.55,4,2,{glass,frame,bar:.12,z:-.1})}
      m.box(green,0,high-.27,-.1,w,.56,.5,'b')
      m.box(0x767a72,0,high-.1,-A,2*P-.4,.2,2*A,'d')
      if(entry===i){m.box(green,-w/2,(LINK+high)/2,-A/2,.3,high-LINK,A,'td');m.box(green,w/2,(LINK+high)/2,-A/2,.3,high-LINK,A,'td')}
    })
  })
}
function canopy(m){
  const n=m.near,x=P,z0=F+.2,z1=F+34,fy=(x,z)=>lv(x,z)
  m.box(green,x,5.2,(z0+z1)/2,5.4,.95,z1-z0,'d');m.box(0x8b9185,x,5.7,(z0+z1)/2,5.6,.12,z1-z0+.1)
  m.at(x,0,0,0,()=>m.face(0xd6d3c6,[-2.6,4.72,z1-.1],[-2.6,4.72,z0],[2.6,4.72,z0],[2.6,4.72,z1-.1]))
  // Three flights with long landings, exactly as deep as the slope of the lawn.
  const g=fy(x,z1+2),top=BASE,steps=n?12:3,rise=(top-g)/steps
  let z=z1+1.6,y=g
  for(let f=0;f<3;f++){
    for(let i=0;i<steps/3;i++){
      y+=rise;const d=.36*12/steps
      m.box(i%2?0xd9d4c6:0xcfcabb,x,y-.5,(z+z0)/2-0,5,1,z-z0,'bd');z-=d
    }
    z-=9
  }
  for(const s of [-1,1])m.box(0x858a80,x+s*2.62,(g+.1+.0)/2,(z0+z1+1.8)/2,.3,.5,z1-z0+1.6,'d')
  for(let i=0;i<7;i++){
    const zz=z1-1-i*(33/7)
    for(const s of [-1,1])m.rod(0xf1f0ea,[x+s*2.3,-.4,zz],[x+s*2.3,4.75,zz],.07,n?6:4)
  }
  if(n){
    m.lit(()=>{for(let i=0;i<8;i++){const zz=z1-2.2-i*4;m.face(0xfff0cf,[x-.08,4.69,zz],[x-.08,4.69,zz-.9],[x+.08,4.69,zz-.9],[x+.08,4.69,zz])}})
    for(const s of [-1,1]){rail(m,0xf1f0ea,[x+s*2.2,g+.2,z1+1],[x+s*2.2,g+.7,z1-2],.95,2);rail(m,0xf1f0ea,[x+s*2.2,.9,z1-11],[x+s*2.2,BASE,z0+3],.95,5)}
    // Name of the museum by the door.
    m.lit(()=>{for(let j=0;j<4;j++)m.wall(0xf2efe4,x-3.3,3.6-j*.22,F-.02,1.1-.2*j,.09)})
  }
}
function terrace(m){
  // South-eastern end: concrete terrace, stair and the store below it.
  const x=2*P+A,c=0x8a8b80
  m.at(x,0,-3,0,()=>{
    m.box(c,5.5,1.25,-2,10,.5,15);m.box(0x7c7d73,5,.1,-3,7,2.2,11,'td');m.box(0x57584f,8.52,.25,-3,.06,1.8,2.4)
    if(!m.near)return
    for(let i=0;i<9;i++)m.box(0x9b9c91,5.5+(i%2)*0,1.2-i*.19,6+i*.34,3.6,.19,.36)
    for(const s of [-1,1]){m.box(0x5b5d55,5.5+s*1.95,.9-.1,7.4,.18,1.5,3.2);}
    for(const [a,b] of [[[10.4,1.5,-9.4],[10.4,1.5,5.4]],[[.6,1.5,-9.4],[10.4,1.5,-9.4]],[[7.5,1.5,5.4],[10.4,1.5,5.4]],[[.6,1.5,5.4],[3.5,1.5,5.4]]])rail(m,0x4a4d49,a,b,1.05,7,.04)
  })
}
// Original abstract pieces for the sculpture lawn. They only suggest the
// steel, stone and bronze works that stand around the museum.
function works(m){
  const at=(x,z,fn)=>m.at(x,lv(x,z)-.1,z,0,fn)
  at(-20,30,()=>{m.box(0xbab4a5,0,.4,0,1.6,1,1.2);m.dressed(()=>{m.box(0xe2dccd,0,1.7,0,.9,1.9,.7);m.box(0xe2dccd,.12,3.1,.05,.55,1.1,.5)},3);if(m.near)for(const s of [-1,1]){m.rod(0x6e6554,[.1+s*.15,3.6,0],[s*.75,4.7,.1],.07,5,.03);m.rod(0x6e6554,[s*.75,4.7,.1],[s*.6,5.7,.1],.05,5,.02)}})
  at(22,33,()=>{for(let i=0;i<5;i++){const t=i*.62;m.rod(0x9c3a2c,[Math.cos(t)*1.7,0,Math.sin(t)*1.7],[Math.cos(t+2.1)*1.5,3.3-.2*i,Math.sin(t+2.1)*1.5],.11,m.near?7:4)}})
  at(-33,12,()=>{m.box(0x8f9088,0,.25,0,2.4,.7,1.4);m.at(0,0,0,.4,()=>{m.box(0x53605f,0,1.7,0,.35,2.4,1.7);m.box(0x53605f,.6,2.5,0,1.5,.35,1)})})
  at(-14,-30,()=>{m.box(0x9d978a,0,.3,0,1.3,.8,1.3);m.ball(0x4a4238,0,1.7,0,.85,1.15,.6,m.near?12:6,m.near?8:4,.2,.3);m.ball(0x4a4238,.35,2.9,0,.45,.6,.4,m.near?10:5,m.near?6:4)})
  at(-2,-34,()=>{m.rod(0xc7cbc9,[-1.4,0,0],[.5,4.6,.2],.1,m.near?6:4);m.rod(0xc7cbc9,[1.4,0,.3],[-.4,4.2,-.2],.1,m.near?6:4);m.rod(0xc7cbc9,[-1.2,2.7,-.1],[1.5,3.1,.2],.08,m.near?6:4)})
}
export default function build(m){
  m.at(0,0,0,yaw,()=>{
    const low=[[6,7.4]],mid=[[3.6,5],[8.1,9.4]],strip=[[7.6,8.9]]
    for(const [i,f,b] of [[-1,low,strip],[0,low,low],[1,mid,strip]]){
      const e=i<0?[3]:i>0?[1]:[]
      cube(m,i*2*P,P,f,[0,...e]);cube(m,i*2*P,-P,b,[2,...e])
    }
    // Core below the cubes and the flat roofs between them.
    up(m,0x7e8179,[-2*P,LINK-.05,-P],[2*P,LINK-.05,-P],[2*P,LINK-.05,P],[-2*P,LINK-.05,P])
    m.at(0,0,F,0,()=>side(m,[6,6,3.6],1))
    m.at(0,0,-F,Math.PI,()=>side(m,[7.6,6,7.6],-1))
    m.at(2*P+A,0,0,-Math.PI/2,()=>side(m,[3.6,7.6],-1))
    m.at(-2*P-A,0,0,Math.PI/2,()=>side(m,[7.6,6],-1))
    canopy(m);terrace(m);works(m)
    for(let i=0;i<11;i++){const x=-24+i*1.9+m.random(),z=F+4+3*m.random();reeds(m,x,lv(x,z)-.1,z,1.5)}
    for(const [x,z] of [[-20,F+20],[1,F+20.5],[27,F+20],[33,F+2]])lamp(m,x,lv(x,z),z,4.4,2)
  })
}
