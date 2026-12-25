// Hyatt Regency Beograd, Ivan Antić, 1990. Two mirror-glass slabs with acute
// ends stand on a pink stone podium. Sources are listed in nbe-landmarks.md.
import {sin,lerp,tint,rad} from './kit.mjs'
import {around,edge,place,lamp} from './nbe-kit.mjs'
import {under} from './novi-kit.mjs'
import {up,away} from './monument-kit.mjs'
import {sign} from './lettering.mjs'

const X=-2016.4,Z=-344.4,{level}=place(X,Z),lv=(x,z)=>level(X+x,Z+z)
const stone=0xb59d8c,pale=0xc9bba9,roof=0x9a978f,glass=0x6f8b9e,frame=0x9fabae,dark=0x3a444b
const Y0=8.4,Y1=36.4,POD=6.6
const long=[[19.5,-40.7],[22.5,-11.9],[-8.3,39.7],[-32.7,46.7]]
const wing=[[15.9,-.8],[52.6,21.5],[28.6,27.2],[7,14]]
const podium=[[-52.6,-8.1],[-50.1,4.3],[-45.8,21.3],[-40.5,42.3],[-32.7,46.7],[-21.7,43.6],[-9.8,50.5],[8.9,45.9],[11.2,42.4],[17.5,31.9],[19.2,36.9],[26.2,40.8],[32.5,39.8],[36.5,31.9],[34.6,25.8],[52.6,21.5],[24.5,4.4],[19.5,-40.7],[12.3,-30.4],[-17.4,-50.5],[-29.9,-48.1],[-38.1,-35.4],[-35.7,-32.7]]
const centre=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length]

function facade(m,w){
  const n=m.near,cols=Math.max(1,Math.round(w/3.6)),rows=9,dw=w/cols,dh=(Y1-Y0)/rows
  // Each square of the grid is one room with a mirrored pane.
  m.reflect(()=>{
    if(n)for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)m.wall(m.shade(tint(glass,.94+.012*j),.09),-w/2+(i+.5)*dw,Y0+(j+.5)*dh,.03,dw,dh)
    else {const c=Math.max(1,Math.round(cols/3));for(let i=0;i<c;i++)for(let j=0;j<3;j++)m.wall(m.shade(glass,.08),-w/2+(i+.5)*w/c,Y0+(j+.5)*(Y1-Y0)/3,.03,w/c,(Y1-Y0)/3)}
  })
  const step=n?1:2
  for(let i=0;i<=cols;i+=step)m.wall(frame,-w/2+i*dw,(Y0+Y1)/2,.07,n?.15:.26,Y1-Y0)
  for(let j=0;j<=rows;j+=step)m.wall(frame,0,Y0+j*dh,.08,w,n?.17:.3)
  if(!n)return
  // Finer inner frame of every square.
  for(let i=0;i<cols;i++)for(const s of [.17,.83])m.wall(0x80909a,-w/2+(i+s)*dw,(Y0+Y1)/2,.05,.05,Y1-Y0)
  for(let j=0;j<rows;j++)m.wall(0x80909a,0,Y0+(j+.2)*dh,.055,w,.05)
}
function slab(m,pts){
  around(m,pts,w=>facade(m,w))
  up(m,roof,...pts.map(([x,z])=>[x,Y1-.05,z]))
  around(m,pts,w=>m.box(0x8d979a,0,Y1+.08,-.1,w+.1,.4,.35,'d'))
  // Stone soffit that slopes back to the podium.
  const [cx,cz]=centre(pts),q=pts.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz),k=Math.max(.5,1-5/d);return [cx+(x-cx)*k,cz+(z-cz)*k]})
  pts.forEach((a,i)=>{const j=(i+1)%pts.length,b=pts[j]
    away(m,pale,[cx,Y1,cz],[a[0],Y0,a[1]],[b[0],Y0,b[1]],[b[0],Y0-.55,b[1]],[a[0],Y0-.55,a[1]])
    away(m,tint(pale,.82),[cx,Y1,cz],[a[0],Y0-.55,a[1]],[b[0],Y0-.55,b[1]],[q[j][0],POD-.3,q[j][1]],[q[i][0],POD-.3,q[i][1]])})
}
function base(m){
  const n=m.near
  m.plan(stone,podium,-1.2,POD,roof)
  around(m,podium,(w,a,b)=>{
    const f=Math.min(lv(...a),lv(...b)),W=w-1.2
    m.dressed(()=>m.wall(stone,0,(POD-1.2)/2,.03,w,POD+1.2),3)
    m.box(pale,0,POD+.2,.02,w+.15,.75,.4,'d');m.box(0x8f7868,0,.15,.06,w,.8,.14,'b')
    if(W<4)return
    // Bronze strip windows between the stone courses.
    m.reflect(()=>{const k=n?Math.max(1,Math.round(W/2.1)):1;for(let i=0;i<k;i++)m.wall(m.shade(0x44535c,.12),-W/2+(i+.5)*W/k,3.35,.07,W/k-(n?.12:0),1.7)})
    m.box(pale,0,4.35,.08,w,.22,.2,'b');m.box(pale,0,2.38,.08,w,.18,.2,'b')
  })
  // Glass pyramids over the lobby and the ballroom.
  pyramid(m,-24,-24,25,20,6.2,-31);pyramid(m,-28,12,13,20,4,-31)
}
function pyramid(m,x,z,w,d,h,deg){
  m.at(x,POD,z,deg*rad,()=>{
    const t=.34,a=[[-w/2,d/2],[w/2,d/2],[w/2,-d/2],[-w/2,-d/2]],b=a.map(([u,v])=>[u*t,v*t]),n=m.near
    a.forEach((p,i)=>{
      const j=(i+1)%4,c=n?5:1,at=(u,v)=>[lerp(lerp(p[0],a[j][0],u),lerp(b[i][0],b[j][0],u),v),h*v+.4,lerp(lerp(p[1],a[j][1],u),lerp(b[i][1],b[j][1],u),v)]
      m.reflect(()=>{for(let k=0;k<c;k++)for(let r=0;r<(n?3:1);r++)away(m,m.shade(0x8ba7b4,.1),[0,-5,0],at(k/c,r/(n?3:1)),at((k+1)/c,r/(n?3:1)),at((k+1)/c,(r+1)/(n?3:1)),at(k/c,(r+1)/(n?3:1)))})
      if(n){for(let k=0;k<=c;k++)m.rod(0xd6d9d6,at(k/c,0),at(k/c,1),.07,4);for(let r=1;r<3;r++)m.rod(0xd6d9d6,at(0,r/3),at(1,r/3),.05,4)}
      else m.rod(0xd6d9d6,at(0,0),at(0,1),.12,3)
    })
    m.plan(pale,b,h+.3,h+.75);m.plan(pale,a,-.2,.45,0x8d8a82)
  })
}
// Letters are read from outside the building.
function name(m,a,b,t){
  edge(m,a,b,w=>{m.at(t*w,0,.16,0,()=>{
    const s=()=>{sign(m,0x2b3b46,'HYATT',0,Y1-3.4,0,2.35,.17,0,1.35);sign(m,0x2b3b46,'REGENCY',0,Y1-5.35,0,1.35,.17,0,1.4)}
    if(m.near)s();else m.wall(0x3a4a55,0,Y1-2.9,0,13,1.4)
    if(m.near)m.at(0,0,.05,0,()=>m.lit(()=>{sign(m,0xeaf2f6,'HYATT',0,Y1-3.36,0,2.3,.07,0,1.36);sign(m,0xeaf2f6,'REGENCY',0,Y1-5.32,0,1.32,.07,0,1.42)}))
  })})
}
function entrance(m){
  // Flat concrete canopy over the hotel drive, OSM 1293941252, and the doors.
  const q=canopy
  m.plan(pale,q,4.95,5.75,0xaaa69b)
  under(m,0xd9d1c2,q,4.94)
  if(m.near)m.lit(()=>{for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x=lerp(-53.5,-46.5,j)+i*2.1,z=lerp(-2,20,i/3)
    m.face(0xffedc6,[x-.35,4.9,z+.35],[x-.35,4.9,z-.35],[x+.35,4.9,z-.35],[x+.35,4.9,z+.35])}})
  edge(m,[-50.1,4.3],[-45.8,21.3],w=>{
    const W=w-2
    m.reflect(()=>{for(let i=0;i<8;i++)m.wall(m.shade(0x5c6f76,.1),-W/2+(i+.5)*W/8,1.9,.12,W/8-.1,3.7)})
    if(!m.near)return
    for(let i=0;i<=8;i++)m.box(0x6b5a48,-W/2+i*W/8,1.9,.16,.1,3.8,.1,'b')
    m.box(0x6b5a48,0,2.75,.17,W,.12,.1,'b');m.lit(()=>m.wall(0xffe2ac,0,3.62,.2,W-.3,.14))
  })
}
const canopy=[[-56.9, 14.2], [-51.6, 34.7], [-40.4, 42.3], [-45.8, 21.2], [-50.1, 4.3]]
function garden(m){
  // Rubble stone planters with clipped shrubs step down to the crossroads.
  const box=(x,z,w,d,h,a)=>{const y=lv(x,z);m.at(x,y,z,a,()=>{
    m.dressed(()=>m.box(0xc9b28e,0,h/2-.3,0,w,h+.6,d,'d'),2);m.box(0x8a8578,0,h+.04,0,w+.16,.12,d+.16,'d')
    m.finish('foliage',()=>{const n=Math.max(2,Math.round(w/(m.near?1.5:4)));for(let i=0;i<n;i++)m.ball(m.shade(0x7c9159,.12),-w/2+(i+.5)*w/n,h+.35,(m.random()-.5)*d*.3,w/n*.62,.55+.35*m.random(),d*.46,m.near?7:5,m.near?5:3)})
  })}
  const a=-57*rad
  for(const [x,z,w,d,h] of [[-52,-31,17,2.6,1.1],[-57.5,-34.5,20,2.2,.6],[-45,-46,8,2.4,1]])box(x,z,w,d,h,a)
  // Stone sign at the foot of the drive and a row of flags.
  m.at(-71,lv(-71,5),5,-59*rad+Math.PI,()=>{m.box(0xd7d2c5,0,1.3,0,3.2,3.1,.5);if(m.near)for(const s of [0,Math.PI])m.at(0,0,0,s,()=>{sign(m,0x2d3e4a,'HYATT',0,1.75,.27,.5,.15,0,1.2);sign(m,0x2d3e4a,'REGENCY',0,1.25,.27,.27,.15,0,1.2)})})
  for(let i=0;i<5;i++){
    const x=-60.5+i*.3,z=-24+i*3.6,y=lv(x,z)
    m.rod(0xc9cccb,[x,y-.3,z],[x,y+9,z],.06,m.near?6:4)
    const c=[0xf3f2ec,0x27477c,0xf3f2ec,0xa92a34,0xf3f2ec][i],k=m.near?4:2
    for(let j=0;j<k;j++){const f=t=>[x-.1-t*1.9,.25*sin(t*5+i),z+.55*t]
      const [A,o,B]=f(j/k),[C,o2,E]=f((j+1)/k),t=[[A,y+7.6+o,B],[C,y+7.6+o2,E],[C,y+8.9+o2,E],[A,y+8.9+o,B]];m.face(c,...t);m.face(c,...t.reverse())}
  }
  for(const [x,z] of [[-63,-28],[-48,-52],[-20,-58]])lamp(m,x,lv(x,z),z,4,2)
}
export default function build(m){
  base(m);slab(m,long);slab(m,wing);entrance(m);garden(m)
  // Lift cores behind the parapets.
  m.at(15,0,7,31*rad,()=>{m.box(0xa7a298,0,Y1+1.5,0,13,3,7,'d');if(m.near){m.box(0x7f827f,-3,Y1+3.3,0,3,.7,3,'d');m.rod(0x8b9192,[5,Y1+3,1],[5,Y1+7,1],.06,4)}})
  m.at(-4.5,0,16,-59*rad,()=>m.box(0xa7a298,0,Y1+1,0,9,2,6,'d'))
  if(m.near)for(let i=0;i<4;i++)m.rod(0x8b9192,[-26+i*.8,Y1,38+i*.4],[-26+i*.8,Y1+2.6,38+i*.4],.05,4)
  name(m,wing[2],wing[1],.15);name(m,long[1],long[0],.18)
}
