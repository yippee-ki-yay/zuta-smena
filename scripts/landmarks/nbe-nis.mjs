// NIS headquarters and the shared congress pavilion, Milentija Popovića 1–3.
// The bronze mirror-glass twin of the Hyatt. Sources are in nbe-landmarks.md.
import {rad} from './kit.mjs'
import {around,edge,place,lamp} from './nbe-kit.mjs'
import {under} from './novi-kit.mjs'
import {sign} from './lettering.mjs'

const X=-1889.2,Z=-364.8,{level}=place(X,Z),lv=(x,z)=>level(X+x,Z+z)
const glass=0x8c7a5c,sky=0x86959b,frame=0x3d382f,brown=0x7a6658,white=0xdedbd0,Y0=3.3,Y1=32.9
const block=[[-49.2,34.4],[-25.7,29.6],[-14.6,11.3],[-4.6,9.2],[25.6,28.9],[49.2,24.1],[-41,-34.4],[-32.1,8.4]]
const hall=[[-98.6,-16.7],[-91.2,-11.5],[-96.5,-5.5],[-92.4,18.5],[-63.2,37.4],[-54,35.1],[-34.1,.2],[-38.8,-2.6],[-41.1,-15.3],[-50.7,-21.2],[-45.5,-29.1]]

function facade(m,w){
  // Two rows of small square panes to a floor.
  const n=m.near,cols=Math.max(1,Math.round(w/1.72)),rows=18,H=Y1-Y0
  const c=n?Math.max(1,Math.round(cols/2)):Math.max(1,Math.round(cols/6)),r=n?9:3
  // Bronze mirror: the low panes hold a warm, broken skyline of the blocks
  // opposite, and the ones above it hold the sky.
  m.reflect(()=>{let edge=r*.5;for(let i=0;i<c;i++){if(i%3===0)edge=r*(.35+.35*m.random());for(let j=0;j<r;j++)m.wall(m.shade(j<edge?glass:j<edge+1?0x8b8b7e:sky,.09),-w/2+(i+.5)*w/c,Y0+(j+.5)*H/r,.03,w/c,H/r)}})
  if(!n){for(let i=0;i<=c;i++)m.wall(frame,-w/2+i*w/c,(Y0+Y1)/2,.07,.16,H);for(let j=0;j<=6;j++)m.wall(frame,0,Y0+j*H/6,.07,w,.16);return}
  for(let i=0;i<=cols;i++)m.wall(frame,-w/2+i*w/cols,(Y0+Y1)/2,.06,.085,H)
  for(let j=0;j<=rows;j++)m.wall(frame,0,Y0+j*H/rows,.065,w,.085)
}
function tower(m){
  around(m,block,w=>facade(m,w))
  m.plan(0x77756c,block,Y1-.35,Y1-.05)
  around(m,block,w=>m.box(0x5b574e,0,Y1+.05,-.1,w+.1,.35,.3,'d'))
  under(m,0x4b463e,block,Y0)
  // Dark set-back base with white fins, and the entrance under the south tip.
  const core=block.map(([x,z])=>[x*.93+(-6)*.07,z*.93])
  m.plan(0x57504a,core,-1.2,Y0+.1)
  around(m,core,w=>{if(w<6)return
    m.reflect(()=>{const k=m.near?Math.round(w/2.4):1;for(let i=0;i<k;i++)m.wall(m.shade(0x3d4648,.12),-w/2+(i+.5)*w/k,1.75,.05,w/k-.14,2.7)})
    if(m.near)for(let i=0;i<=w/4.8;i++)m.box(white,-w/2+i*4.8,1.7,.3,.35,3.3,.6,'bd')
  })
  // Set-back lift core that rises in the angle between the wings.
  m.at(-22,0,3,33*rad,()=>{m.box(0x6d675c,0,Y1+1.4,0,12,2.8,8,'d');m.reflect(()=>m.wall(sky,0,Y1+1.2,4.05,11,1.6))
    if(m.near){m.lathe(0xd9d8d0,-3,Y1+3.6,0,[[.1,0],[1.1,.5],[1.35,1.1]],10,0,true);m.rod(0x9a9c98,[-3,Y1+2.8,0],[-3,Y1+3.7,0],.09,5);m.rod(0x9a9c98,[3,Y1+2.8,1],[3,Y1+6.2,1],.06,4)}})
}
function pavilion(m){
  // Heavy sloping fascia of brown panels over a dark glazed ground floor.
  const cx=hall.reduce((s,p)=>s+p[0],0)/hall.length,cz=hall.reduce((s,p)=>s+p[1],0)/hall.length
  const q=hall.map(([x,z])=>[cx+(x-cx)*.88,cz+(z-cz)*.88])
  m.plan(0x3b3632,q,-1,4.2,0x3b3632)
  around(m,q,w=>{if(w<4)return;m.reflect(()=>{const k=m.near?Math.round(w/2.6):1;for(let i=0;i<k;i++)m.wall(m.shade(0x475155,.12),-w/2+(i+.5)*w/k,1.9,.05,w/k-.12,3.2)})})
  under(m,0x5a4b40,hall,4.1)
  around(m,hall,(w,a,b)=>{
    const mirror=(a[1]+b[1])/2<cz-4
    if(mirror)m.reflect(()=>{const k=m.near?Math.max(1,Math.round(w/1.8)):1;for(let i=0;i<k;i++)for(let j=0;j<(m.near?3:1);j++){const r=m.near?3:1;m.wall(m.shade(0x7f8579,.1),-w/2+(i+.5)*w/k,4.1+(j+.5)*5.2/r,.02,w/k-.08,5.2/r-.08)}})
    else m.dressed(()=>m.wall(brown,0,6.7,.02,w,5.2),2)
    m.box(0x4f433a,0,9.4,0,w+.1,.35,.3,'d');m.box(0x4f433a,0,4.15,0,w+.05,.25,.2)
  })
  m.plan(0x6d655b,hall,9,9.35)
  if(m.near)m.at(cx+4,9.3,cz-1,33*rad,()=>{m.box(0x83786b,0,.7,0,22,1.4,12,'d');m.reflect(()=>{for(const s of [-1,1])m.face(0x6d8187,[-11,1.4,s*6],[11,1.4,s*6],[8,3.4,0],[-8,3.4,0]);for(const s of [-1,1])m.face(0x6d8187,[11,1.4,s*6],[-11,1.4,s*6],[-8,3.4,0],[8,3.4,0])})})
}
function front(m){
  // Company flags and a low sign beside the footpath.
  for(let i=0;i<3;i++){
    const x=-60+i*4,z=41-i*1.2,y=lv(x,z)
    m.rod(0xd4d5d1,[x,y-.3,z],[x,y+8.6,z],.055,m.near?6:4)
    const P=[[x+.08,y+4.9,z],[x+1.75,y+4.75,z+.12],[x+1.75,y+8.25,z+.12],[x+.08,y+8.4,z]]
    m.face(0xf1f0eb,...P);m.face(0xf1f0eb,...[...P].reverse())
    if(m.near)for(const s of [1,-1])m.at(x+.9,y+6.8,z+.07+s*.03,s>0?0:Math.PI,()=>{sign(m,0xb52a35,'NIS',0,-.35,0,.42,.2,0,1.05);m.wall(0xb52a35,0,.55,0,.9,.14);m.wall(0x243f78,0,.3,0,.6,.1)})
  }
  edge(m,block[0],block[1],w=>m.at(-w/2+5,0,.2,0,()=>{if(m.near)m.lit(()=>sign(m,0xf0eee4,'NIS',0,2.35+Y0,0,1.7,.2,0,1.05));else m.wall(0xe4e2d8,0,3.2+Y0,0,4.6,1.2)}))
  for(const [x,z] of [[-20,38.5],[8,23]])lamp(m,x,lv(x,z),z,4,1)
}
export default function build(m){tower(m);pavilion(m);front(m)}
