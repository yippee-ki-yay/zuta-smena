// The three round towers above Mostar, finished by 2024. White rings run
// round every storey; how many upright strips cross the glass changes with
// the side, and two storeys of the tallest tower part like an eyelid.
import {lerp,sin,cos,tau,pi,abs} from './kit.mjs'
import {site,rounded,run,strip,ledge,panes,bars,patch,cap,roof,plant,seg} from './shl-kit.mjs'

const X=-615,Z=1118,{p,y:level}=site(X,Z)
const white=0xe9edf0,under=0xb4babd,dark=0x34383c
const drumA=[[-672.9,1111.6],[-672.9,1113.7],[-671.9,1117.4],[-669.6,1121.6],[-666.8,1125.4],[-664.2,1128.2],[-660.1,1131],[-655.2,1133.6],[-651.8,1134.5],[-648.5,1134.3],[-645.5,1132.9],[-643.4,1131],[-642.2,1128.2],[-642.1,1125],[-643.5,1119.9],[-646.3,1115.1],[-650.1,1110.4],[-655.4,1106.4],[-661,1103.8],[-664.5,1103.4],[-667.6,1104.2],[-670.6,1106.3],[-672.5,1109.6]].map(p)
const wing=[[-709.4,1089.9],[-694.6,1072.8],[-660.5,1101.4],[-650.1,1110.4],[-664.2,1128.2]].map(p)
const home=[[-576.8,1115],[-575.6,1119.6],[-573.7,1121.9],[-571.1,1123.4],[-567.8,1124],[-564.6,1123.6],[-561.5,1122.2],[-556.9,1117.8],[-551.8,1112.2],[-548.9,1108],[-547.5,1104.6],[-547.2,1101.8],[-548.5,1098.5],[-550.9,1095.7],[-553.5,1094.2],[-557.5,1092.8],[-560.2,1093.2],[-563,1094.6],[-566.1,1097.6],[-570.4,1102.2],[-575,1108.4],[-576.5,1111.5]].map(p)
const homeLow=[[-554,1096],[-551.6,1080.4],[-535.9,1093.8],[-551,1110]].map(p)
const link=[[-650.1,1099.8],[-614.4,1058.6],[-574.1,1093.5],[-587,1108.4],[-612.7,1086.2],[-635.5,1112.4]].map(p)

// Smooth outline: every corner shares one averaged normal.
function smooth(pts){
  const s=rounded(pts)
  return s.map((q,i)=>{
    const a=s[(i+s.length-1)%s.length].na,b=s[(i+1)%s.length].na
    const mean=(u,v)=>{const x=u[0]+v[0],z=u[1]+v[1],l=Math.hypot(x,z);return [x/l,z/l]}
    return {...seg(q.a,q.b,mean(a,q.na),mean(q.na,b))}
  })
}
// Angle that a wall faces, 0 to the south and growing eastwards.
const facing=s=>Math.atan2(s.na[0]+s.nb[0],s.na[1]+s.nb[1])
const turn=(a,b)=>Math.atan2(sin(a-b),cos(a-b))

function office(m){
  const [cx,cz]=p([-606.5,1138.3]),rx=19.4,rz=21.4,y=level(-606.5,1138.3),N=m.near?64:24
  const segs=smooth(Array.from({length:N},(_,i)=>{const a=tau*i/N;return [cx+sin(a)*rx,cz+cos(a)*rz]}))
  const foot=y+7.6,H=4,floors=29,glass=0x5d7284
  strip(m,0x2a3036,segs,y-2.5,y,-.4)
  m.reflect(()=>segs.forEach(s=>patch(m,m.shade(0x40515c,.12),s,0,1,y-.3,foot,-.4)))
  // Two storeys of white piers carry the lowest ring.
  segs.forEach((s,i)=>{if(m.near||i%2===0)patch(m,white,s,.36,.62,y-.3,foot,-.1)})
  const cut=k=>k===16||k===24
  // The lower edge of an opening dips to one side and climbs to the other.
  const lens=(s,t)=>{const d=turn(Math.atan2(lerp(s.na[0],s.nb[0],t),lerp(s.na[1],s.nb[1],t)),-1.12)/.56;return abs(d)<1?{on:cos(d*pi/2)**2,d}:null}
  for(let k=0;k<=floors;k++){
    const h=foot+k*H,flat=(s,t)=>{const q=lens(s,t);return q&&cut(k)?-1.5*q.on*(1-.5*q.d):q&&cut(k-1)?.75*q.on:0}
    segs.forEach(s=>{
      const e=.32,P=(t,v,o)=>[lerp(s.a[0],s.b[0],t)+(t?s.nb:s.na)[0]*o,v+flat(s,t),lerp(s.a[1],s.b[1],t)+(t?s.nb:s.na)[1]*o]
      const na=[s.na[0],0,s.na[1]],nb=[s.nb[0],0,s.nb[1]]
      m.face(white,P(0,h,e),P(1,h,e),P(1,h+1.15,e),P(0,h+1.15,e),na,nb,nb,na)
      if(!m.near)return
      m.face(under,P(0,h,0),P(1,h,0),P(1,h,e),P(0,h,e))
      if(k>22)return
      m.face(white,P(0,h+1.15,e),P(1,h+1.15,e),P(1,h+1.15,0),P(0,h+1.15,0))
    })
    if(k===floors)break
    const lo=h+1.1,hi=h+H+.05
    segs.forEach((s,i)=>{
      const a=facing(s),q=cut(k)&&lens(s,.5)
      if(q&&q.on>.12){
        // Terrace behind the opening.
        patch(m,m.shade(0x8c867b,.06),s,0,1,lo-1.4,hi+.7,-2.2);ledge(m,0xa7a196,[s],lo-1.2,-2.2,.1);ledge(m,0x77736b,[s],hi+.6,-2.2,.1,false)
        return
      }
      m.reflect(()=>patch(m,m.shade(k%9===4?0x7d8f98:glass,.13),s,0,1,lo-(cut(k)&&lens(s,.5)?1.2:0),hi,0))
      // Upright strips crowd together on the southeast half.
      const dense=turn(a,.95),n=m.near?2:1
      for(let j=0;j<n;j++){
        const r=m.random(),many=abs(dense)<1.45
        if(r>(many?.86:.2))continue
        const w=(many?.13+.16*m.random():.07)*(m.near?1:.5),t=(j+.2+.6*m.random())/n
        patch(m,white,s,Math.max(0,t-w),Math.min(1,t+w),lo,hi,.12)
      }
    })
  }
  // Crown: dark upright fins below the last ring.
  const h=foot+floors*H+1.1,top=132+y
  strip(m,0x3a3733,segs,h,top-1.1)
  segs.forEach(s=>{for(let j=0;j<(m.near?2:1);j++)patch(m,m.shade(0x6a6259,.2),s,j*.5+.08,j*.5+.3,h,top-1.1,.18)})
  strip(m,white,segs,top-1.2,top,.35);ledge(m,white,segs,top,-.6,.35);strip(m,under,segs,top-1.2,top-1.2,.35)
  cap(m,0x8e8d88,segs.map(s=>s.a),top-1.4)
  plant(m,cx,top-1.4,cz,18,18,6)
}
// The two residential towers: rings with single windows between white fields.
function flats(m,pts,y,foot,floors,H,loggia,fill,seedling){
  const segs=smooth(pts),peri=segs.reduce((n,s)=>n+s.l,0),top=foot+floors*H
  strip(m,0x2a3036,segs,y-2.5,y,-.5)
  m.reflect(()=>segs.forEach(s=>patch(m,m.shade(0x40515c,.12),s,0,1,y-.3,foot,-.5)))
  for(let k=0;k<seedling;k++)m.random()
  strip(m,white,segs,foot,top,0)
  for(let k=0;k<=floors;k++){
    const h=foot+k*H,last=k===floors
    strip(m,white,segs,h-.1,h+(last?1.3:.95),.3)
    if(m.near)ledge(m,under,segs,h-.1,0,.3,false)
    if(last){ledge(m,white,segs,h+1.3,-.5,.3);break}
    segs.forEach(s=>{
      const a=facing(s),n=Math.max(1,Math.round(s.l/(m.near?1.55:4.5)))
      const deep=abs(turn(a,loggia+(k>floors-4?-.16:0)))<.21
      if(deep){
        patch(m,m.shade(dark,.12),s,0,1,h+.95,h+H-.1,.06)
        if(m.near)patch(m,0x9aa2a6,s,0,1,h+.95,h+1.15,.12)
        return
      }
      for(let i=0;i<n;i++){
        if(m.random()>fill)continue
        const w=.12+.05*m.random()
        m.reflect(()=>patch(m,m.shade(0x46525c,.16),s,i/n+.5/n-(m.near?.42/n:.34/n),i/n+.5/n+(m.near?w*2.4/n:.34/n),h+.95,h+H-.12,.05))
      }
    })
  }
  cap(m,0x8e8d88,segs.map(s=>s.a),top+.5)
  const c=pts.reduce(([a,b],[x,z])=>[a+x/pts.length,b+z/pts.length],[0,0])
  m.box(0xc9cccc,c[0],top+1.9,c[1],9,2.8,7,'d');plant(m,c[0],top+.5,c[1],16,12,4)
  return peri
}
// Low buildings with white bands and long windows between them.
function banded(m,pts,y,foot,rows,H,glass){
  const segs=rounded(pts),top=foot+rows*H
  strip(m,white,segs,y-4,top+.8);ledge(m,white,segs,top+.8,-.35,0)
  cap(m,0x96958f,pts,top+.1)
  for(let k=0;k<rows;k++){
    const a=foot+k*H+1,b=foot+(k+1)*H-.25,long=segs.filter(s=>s.l>5)
    panes(m,long,a,b,.05,{w:2.6,glass,vary:.14})
    if(m.near)bars(m,white,long,a,b,.09,2.6,.36,true)
  }
  if(foot>y+2)panes(m,segs.filter(s=>s.l>5),y+.3,foot-.4,.05,{w:3.2,glass:0x40515c})
}
export default function skyline(m){
  office(m)
  const ya=level(-650,1130),yh=level(-565,1120)
  flats(m,drumA,ya,ya+4.4,22,3,.1,.62,3)
  banded(m,wing,level(-690,1090),level(-690,1090)+4.2,3,3.2,0x4a5863)
  flats(m,home,yh,yh+4.8,26,3,2.2,.55,11)
  banded(m,homeLow,yh,yh+4.8,3,3.2,0x4a5863)
  banded(m,link,level(-612,1080),level(-612,1080)+4.2,2,3.6,0x50636f)
}
