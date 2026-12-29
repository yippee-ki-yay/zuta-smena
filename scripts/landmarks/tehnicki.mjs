import {survey,opening} from './ground.mjs'
// Technical Faculty building, Bulevar kralja Aleksandra 73. Sources are listed in tehnicki.md.
import {pi,tau,round} from './kit.mjs'
import {edge} from './banovo-kit.mjs'
import {windowArc,pediment} from './ornament.mjs'
import {place,sides,seated,balustrade} from './monument-kit.mjs'

const {at,level}=place(1278,486)
const stone=0xb6a690,rust=0x9a8a75,trim=0xbfb09a,sash=0xeeeae0,glass=0x4c5c64,deep=0x6f6150
const y0=level(1262,500)+.5
const ring=[[1196.9,469.3],[1202.1,460.9],[1208.8,465],[1233.4,424.8],[1229.9,422.6],[1235.1,414.2],[1249,422.7],[1247.1,425.9],[1346.3,486.3],[1348.7,482.5],[1362.3,490.8],[1357.1,499.3],[1353.3,497],[1328.8,536.8],[1334.9,540.6],[1329.6,549.2],[1311.9,538.5],[1317.1,529.9],[1318,530.4],[1321,525.4],[1287.7,505.1],[1283.7,511.6],[1251.5,491.9],[1255.2,485.9],[1221.7,465.5],[1218.6,470.6],[1219.9,471.4],[1214.5,480.1]]
const courts=[[[1329.4,488.5],[1340.9,495.5],[1329.5,514.1],[1318,507.1]],[[1300.1,472.2],[1314.3,480.9],[1302.8,499.5],[1288.6,490.8]],[[1266.2,451.9],[1280.5,460.7],[1269,479.3],[1254.8,470.5]],[[1240,436.2],[1251.5,443.2],[1240.1,461.8],[1228.6,454.8]]]

function rect(m,x,y,w,h,z=.04){
  m.reflect(()=>m.wall(glass,x,y,z,w,h))
  if(!m.near)return
  for(const s of sides)m.box(sash,x+s*w/2,y,z+.03,.1,h,.08,'b')
  m.wall(sash,x,y,z+.05,.09,h);m.wall(sash,x,y+h*.2,z+.05,w,.09)
  m.box(trim,x,y-h/2-.1,z+.1,w+.5,.18,.3,'b')
}
// One vertical bay of the long façades.
function bay(m,x,w){
  const k=Math.min(1.55,w*.42)
  const [y,h]=opening(m,x,.45,.04,k,.8)
  if(h>=.4)rect(m,x,y,k,h)
  rect(m,x,3.8,k,2.5)
  rect(m,x,8.6,k,2.9)
  windowArc(m,x,11.7,.02,k*.95,2.15,glass,trim,sash,false)
  for(const s of w>3?sides:[0])rect(m,x+s*.72,17.7,w>3?1.05:k,1.6)
  if(!m.near)return
  for(const s of sides){
    m.box(trim,x+s*(k/2+.24),8.6,.1,.28,3,.24,'b')
    for(let i=0;i<4;i++)m.box(rust,x+s*(k/2+.26),7.5+i*.72,.15,.44,.34,.3,'b')
  }
  m.gable(trim,x,10.3,.34,k+1.15,.52,.34,deep);m.box(trim,x,10.22,.2,k+1.2,.17,.4,'b')
  m.box(trim,x,6.98,.18,k+.9,.16,.42,'b')
}
function courses(m,w){
  m.box(trim,w/2,6.5,.16,w+.3,.36,.44,'b')
  m.box(trim,w/2,15.2,.22,w+.4,.42,.62,'b');m.box(trim,w/2,15.62,.42,w+.8,.36,1,'b')
  m.box(trim,w/2,19.5,.18,w+.3,.3,.5,'b')
  if(!m.near)return
  for(let i=0;i<9;i++)m.wall(0x5d5244,w/2,-.9+i*.82,.025,w,.075)
  const n=round(w/.75);for(let i=0;i<n;i++)m.box(trim,(i+.5)*w/n,15.33,.62,.26,.22,.36,'b')
}
function facades(m){
  const n=ring.length
  for(let i=0;i<n;i++){
    const p=ring[(i+1)%n],q=ring[i]
    // The projecting centre has its own order.
    if(p[0]===1251.5&&q[0]===1283.7)continue
    edge(m,at(...p),at(...q),w=>m.at(0,y0,0,0,()=>{
      courses(m,w)
      const c=Math.max(1,round(w/3.7));if(w<2.8)return
      for(let k=0;k<c;k++)bay(m,w*(k+.5)/c,w/c)
      if(w>5)balustrade(m,trim,.2,w-.2,19.6,-.25,1.05,m.near?.6:1)
    }))
  }
}
function statue(m,x,y,z,s=1){
  m.box(trim,x,y+.35,z,1.1*s,.7,1.1*s,'d')
  m.lathe(0xd8cbb4,x,y+.7,z,[[.42*s,0],[.3*s,.8*s],[.38*s,1.35*s],[.13*s,1.62*s],[0,1.64*s]],m.near?10:6)
  m.ball(0xd8cbb4,x,y+.7+1.82*s,z,.19*s,.24*s,.2*s,m.near?8:5,5)
  if(m.near)m.rod(0xd8cbb4,[x+.32*s,y+.7+1.3*s,z],[x+.5*s,y+.7+.7*s,z+.2*s],.09*s,5)
}
function centre(m){
  edge(m,at(1251.5,491.9),at(1283.7,511.6),w=>m.at(0,y0,0,0,()=>{
    const c=w/2,H=8.7,Z=1.4
    // Lower storey with three deep arches between rusticated piers.
    m.dressed(()=>{for(const [a,b]of [[-H,-6.3],[-3.7,-1.3],[1.3,3.7],[6.3,H]])m.box(rust,c+(a+b)/2,2.1,Z/2,b-a,9,Z,'d')})
    for(const x of [-5,0,5]){
      const r=1.32,s=3.55,N=m.near?10:5
      for(let i=0;i<N;i++){
        const a=pi*i/N,b=pi*(i+1)/N,p=t=>[c+x+r*Math.cos(t),s+r*Math.sin(t)]
        const [u,v]=p(a),[g,h]=p(b);m.face(rust,[g,h,Z],[u,v,Z],[u,6.6,Z],[g,6.6,Z])
      }
      m.arch(deep,c+x,s,Z+.05,r,r,.34,Z,N);m.archFill(0x2b2723,c+x,s,.06,r,r,N,s+1)
      if(m.near){m.wall(0x54402f,c+x,1.1,.1,1.9,3.2);m.reflect(()=>m.wall(glass,c+x,1.6,.13,1.4,1.7));m.box(trim,c+x,s+r+.35,Z+.12,.55,.75,.35)}
    }
    m.box(trim,c,6.62,Z/2+.15,H*2+.5,.42,Z+.4)
    balustrade(m,trim,c-7,c-3.1,6.85,Z-.1);balustrade(m,trim,c-1.9,c+1.9,6.85,Z-.1);balustrade(m,trim,c+3.1,c+7,6.85,Z-.1)
    for(const x of [-7.6,-2.5,2.5,7.6]){
      m.box(trim,c+x,7.4,.8,1.25,1.2,1.2)
      m.lathe(trim,c+x,8,.8,[[.56,0],[.56,.16],[.48,.3],[.41,6.1],[.52,6.2],[.6,6.5]],m.near?16:8)
      m.box(trim,c+x,14.65,.8,1.35,.32,1.25)
    }
    for(const x of [-5,0,5])windowArc(m,c+x,7.4,.03,2.3,5.4,glass,trim,sash)
    if(m.near)for(const x of [-5,0,5])m.box(trim,c+x,13.7,.08,2.8,1,.18,'b')
    m.box(trim,c,15.4,.45,H*2+.7,1.25,2.2)
    m.box(trim,c,16.15,.62,H*2+1.2,.32,2.7)
    pediment(m,stone,c,16.3,1.75,H*2+1,2.5,4,deep)
    if(m.near)for(let i=-3;i<=3;i++)m.ball(stone,c+i*.95,16.8+(3-Math.abs(i))*.27,1.86,.42,.45+(3-Math.abs(i))*.08,.16,7,5)
    m.box(stone,c,18.2,-3,H*2+1,3.4,4.6);for(const s of sides)statue(m,c+s*8.3,19.9,-1.2,1.1)
    for(const s of sides){
      const u=c+s*11.35,o=c+s*16
      // Large window with an oculus above.
      windowArc(m,u,.2,.05,2,4.7,glass,rust,sash);windowArc(m,u,7.5,.04,2.7,5.3,glass,trim,sash)
      m.arch(trim,u,14,.14,.5,.5,.22,.14,m.near?14:6,0,0,tau);m.archFill(0x2f3638,u,14,.05,.5,.5,8);m.archFill(0x2f3638,u,14,.05,-.5,-.5,8)
      balustrade(m,trim,u-1.6,u+1.6,6.85,.25)
      bay(m,o,4)
      for(const x of [-2.4,2.4])m.box(trim,u+x,10.8,.12,.75,8,.26,'b')
      m.box(stone,(u+o)/2,17.6,-3.4,8.6,3.6,6.8);balustrade(m,trim,Math.min(u-2,o-2.4),Math.max(u+2,o+2.4),19.4,-.2,1.05,.6)
      statue(m,c+s*13.6,20.2,-.4)
    }
    // Shallow steps to the forecourt.
    for(let i=0;i<4;i++)m.box(0xb7aa95,c,-.32-i*.17,Z+.8+i*.38,16+i*.8,.17,1.6+i*.76)
    courses(m,w)
  }))
}
function forecourt(m){
  // Tesla sits beside the west recess. The low balustrades enclose the lawns.
  edge(m,at(1214.5,480.1),at(1251.5,491.9),w=>m.at(0,y0-.55,0,0,()=>{
    const g=.05;balustrade(m,0x9c8f7e,1.5,w-9,g-.2,-1.2,1)
    m.box(0x8b8a84,w-4.8,g+.45,-1.3,2.5,1.5,2.5,'d');m.box(0x9b9a93,w-4.8,g+1.3,-1.3,2.1,.25,2.1)
    seated(m,0x46574f,w-4.8,g+1.4,-1.3,1.05,false)
  }))
  edge(m,at(1283.7,511.6),at(1311.9,538.5),w=>m.at(0,y0-.55,0,0,()=>balustrade(m,0x9c8f7e,5,w-1,-.15,-.8,1)))
}
export default function build(m){
  survey(m,1278,486)
  const p=ring.map(q=>at(...q)),h=courts.map(c=>c.map(q=>at(...q)))
  m.dressed(()=>m.plan(rust,p,y0-6,y0+6.5,rust,h))
  m.plan(stone,p,y0+6.5,y0+19.6,0x8a8177,h)
  facades(m);centre(m);forecourt(m)
}
