// Crkva Svetog Aleksandra Nevskog, Cara Dušana 63. Front faces west; x runs
// along it, z out of it. Sources are in old-town.md.
import {pi,tau,sin,cos,tint} from './kit.mjs'
import {place,up,band,grow,box4,walls,arched,around,mould,fill,barrel,domed,fence,sides} from './old-kit.mjs'

const X=478,Z=-1160,{at,level}=place(X,Z),O=[466.71,-1158.42],yaw=Math.atan2(9.12,1.14),F=level(464,-1158.8)+1
const cream=0xe6dac2,carve=0xc6b797,grey=0xb3ab9b,copper=0x9fcfb8,edge=0x6d8f80,dark=0x24282b,wood=0x4a3729
const CORNICE=[[0,.02],[.08,.22],[.3,.26],[.38,.5],[.55,.58],[.6,0]]
// Wave of the gables: round in the middle, sweeping out at both ends.
const wave=(w,y,h,n)=>Array.from({length:n+1},(_,i)=>{const u=-1+2*i/n;return [u*w/2,y+h*Math.pow(.5+.5*cos(pi*u),.85)]})

function gabled(m,w,z0,z1,y,h,roofed=true){
  const n=m.near?18:8,l=wave(w,y,h,n),e=wave(w+.7,y,h,n)
  m.at(0,0,z0,0,()=>{fill(m,cream,l,y-.6,.01);mould(m,carve,e,CORNICE)})
  if(roofed)for(let i=1;i<=n;i++)up(m,tint(copper,i%2?1:.94),[e[i-1][0],e[i-1][1]+.6,z0+.45],[e[i][0],e[i][1]+.6,z0+.45],[e[i][0],e[i][1]+.6,z1],[e[i-1][0],e[i-1][1]+.6,z1])
}
const stripes=(m,p,y0,y1)=>{if(m.near)for(let y=y0;y<y1;y+=.95)around(m,p,w=>m.wall(grey,0,y,.015,w,.32))}
// Tracery of interlaced stone bands in a round window.
function rose(m,x,y,z,r){
  const n=m.near?18:8
  m.archFill(dark,x,y,z,r,r,n/2);m.archFill(dark,x,y,z,-r,-r,n/2);m.arch(carve,x,y,z+.22,r,r,r*.3,.24,n,0,0,tau)
  if(!m.near)return
  for(let i=0;i<4;i++){const a=tau*i/4+pi/4;m.arch(cream,x+cos(a)*r*.42,y+sin(a)*r*.42,z+.12,r*.42,r*.42,r*.1,.1,12,0,0,tau)}
  m.arch(cream,x,y,z+.14,r*.55,r*.55,r*.1,.1,16,0,0,tau);m.arch(cream,x,y,z+.12,r*.24,r*.24,r*.08,.1,10,0,0,tau)
  for(let i=0;i<4;i++){const a=tau*i/4;m.rod(cream,[x+cos(a)*r*.2,y+sin(a)*r*.2,z+.08],[x+cos(a)*r,y+sin(a)*r,z+.08],r*.05,4)}
}
const column=(m,x,y0,y1,z,r)=>m.lathe(cream,x,y0,z,m.near?[[r*1.6,0],[r*1.6,.25],[r,.45],[r*.92,y1-y0-.9],[r*1.1,y1-y0-.8],[r*1.75,y1-y0-.1],[r*1.75,y1-y0]]:[[r*1.2,0],[r,y1-y0-.8],[r*1.7,y1-y0]],m.near?10:5)

function front(m){
  const n=m.near?16:7
  walls(m,cream,box4(9.2,8,0,-4),-3,12.4);band(m,cream,box4(9.2,8,0,-4),2.75,3.05,.16);stripes(m,box4(9.2,8,0,-4),.9,2.6)
  gabled(m,9.2,0,-8,12.4,2.5);for(const s of sides)m.at(s*4.6,0,-4,-s*pi/2,()=>mould(m,carve,[[-4,12.4],[4,12.4]],CORNICE))
  // Pilaster blocks beside a tall recess on columns; the arch frames the rose.
  for(const s of sides){
    m.box(cream,s*3.75,6.4,.18,1.9,7.1,.36,'bd');m.box(cream,s*3.75,1,.24,2,3.6,.48,'bd')
    m.at(s*3.65,0,.32,0,()=>mould(m,carve,[[-1.4,9.6],[1.4,9.6]],CORNICE));m.box(carve,s*3.65,9.9,.2,2.8,.6,.4,'d')
    m.box(cream,s*2.35,3.35,.3,.8,.6,.75,'b');column(m,s*2.35,3.6,9.6,.32,.23)
    m.at(s*4.6,0,-4,-s*pi/2,()=>arched(m,0,4,.04,.9,3,{col:dark,trim:carve,out:.12,wide:.3}))
  }
  m.arch(carve,0,10.2,.36,2.15,2.1,.6,.36,n,0);if(m.near){m.arch(cream,0,10.2,.46,2.6,2.55,.18,.2,n);for(let i=0;i<13;i++){const a=pi*(i+.5)/13;m.at(0,0,0,0,()=>m.box(carve,cos(a)*2.82,10.2+sin(a)*2.78,.42,.2,.2,.24,'b'))}}
  rose(m,0,10,.03,1.62)
  // Carved doorway with the saint in the lunette.
  m.box(wood,0,1.5,.05,1.9,3.1,.08,'bd');if(m.near){m.wall(dark,.42,1.5,.1,.8,2.9);for(const y of [.7,1.6,2.5])m.box(0x5c4635,-.46,y,.1,.62,.62,.06,'b')}
  m.arch(carve,0,3.75,.3,1.05,1.05,.62,.34,n,0);m.archFill(0xbcd8dc,0,3.75,.07,1.05,1.05,n)
  if(m.near){m.archFill(0x8fae6a,0,3.75,.08,1.05,.35,n);m.ball(0xb23a2e,0,4.15,.1,.34,.5,.05,8,5);m.ball(0x34496f,0,4.05,.13,.17,.42,.05,7,5);m.ball(0xd9ae42,0,4.62,.1,.19,.19,.04,9,5);m.ball(0xb98d68,0,4.6,.14,.1,.13,.04,7,5)}
  m.box(carve,0,3.42,.26,3.3,.62,.42,'b');for(const s of sides){m.box(carve,s*1.18,1.55,.18,.42,3.2,.3,'b');if(m.near){m.box(0x7a4a27,s*1.95,1.9,.5,.52,1,.08);m.wall(0xe9e4d8,s*1.95,1.9,.55,.36,.78)}}
  if(m.near)m.at(0,5.75,.12,0,()=>{m.box(carve,0,0,0,.16,.7,.12);m.box(carve,0,.1,0,.6,.16,.12)})
  // Stairs with rails, and stone flower bowls.
  for(let i=0;i<7;i++)m.box(i%2?0xc4bdb0:0xd2cbbd,0,-.09-i*.17,1.1+i*.16,4+i*.5,.17,2.2+i*.32)
  for(const s of sides){
    if(m.near)m.rod(0x2d2f31,[s*2.3,1,.55],[s*3.1,-.1,3.2],.04,5)
    m.lathe(0xd6cfc2,s*4.6,-1.25,1.9,[[.3,0],[.14,.25],[.16,.6],[.55,.95],[.6,1.05]],m.near?10:5);if(m.near)for(let i=0;i<9;i++)m.ball(0xe2b934,s*4.6+sin(i*.7)*.34,-.12,1.9+cos(i*.7)*.34,.15,.13,.15,5,3)
  }
}
function belfry(m){
  const q=box4(6.3,6.3,0,-3.7)
  walls(m,cream,box4(7,6.6,0,-3.7),13,16,{foot:.4,head:.4});band(m,carve,box4(7,6.6,0,-3.7),16,16.5,.3)
  walls(m,cream,q,16.5,22.2)
  m.at(0,0,-3.7,0,()=>m.radial(4,3.15,0,()=>{
    const n=m.near?14:6
    // Great arch on corner columns with three slim openings behind it.
    m.archFill(tint(cream,.93),0,19.7,.015,1.6,1.6,n,3.1);m.arch(carve,0,19.7,.3,1.6,1.6,.62,.3,n)
    for(const x of [-.75,0,.75])arched(m,x,17,.03,.52,2.9+(x?0:.4),{col:dark})
    if(m.near){for(const x of [-.375,.375])column(m,x,17,19.4,.14,.09);for(const s of sides)m.arch(carve,s*.55,20.45,.08,.28,.28,.1,.06,9,0,0,tau)
      for(let i=0;i<6;i++)m.box(0x3a2f27,0,17.3+i*.36,.045,2.1,.08,.03,'b')}
    for(const s of sides)for(const x of [1.95,2.75])column(m,s*x,16.6,19.6,.1,.2)
    for(const s of sides)m.box(carve,s*2.35,19.75,.12,1.5,.32,.5,'b')
    const l=wave(6.3,22,1.15,m.near?16:6);fill(m,cream,l,21.6,.01);mould(m,carve,wave(6.9,22,1.15,m.near?16:6),CORNICE)
    const e=wave(6.9,22.6,1.15,m.near?16:6)
    for(let i=1;i<e.length;i++)up(m,tint(copper,i%2?1:.94),[e[i-1][0],e[i-1][1],.45],[e[i][0],e[i][1],.45],[0,23.75,-3.15],[0,23.75,-3.15])
  }))
  m.lathe(copper,0,23.2,-3.7,[[1.7,0],[1.4,.5],[.7,.85],[0,.95]],m.near?16:8);m.box(0x2e4a63,0,24.9,-3.7,.14,1.7,.14);m.box(0x2e4a63,0,25.2,-3.7,1.05,.16,.14)
}
function body(m){
  const p=box4(15.4,26.4,0,-14.8)
  walls(m,cream,p,-3,10.4,{roof:copper});band(m,cream,p,2.75,3.05,.16);stripes(m,p,.9,2.6);band(m,carve,p,10.4,10.95,.42,copper)
  for(const s of sides){
    // West shoulders: rose over a slim window in one carved frame.
    m.at(s*6.15,0,-1.6,0,()=>{rose(m,0,8.1,.03,.55);if(m.near)m.arch(carve,0,8.1,.2,.8,.8,.2,.18,12);m.wall(carve,0,6.65,.03,1.2,.8);arched(m,0,3.7,.04,.55,2.4,{col:dark,trim:carve,out:.12,wide:.24})})
    m.lathe(copper,s*6.1,10.95,-3.4,[[1.7,0],[1.5,.5],[.9,.95],[0,1.15]],m.near?14:6)
    m.at(s*7.7,0,-7.5,-s*pi/2,()=>{for(const x of [-3.2,0,3.2]){rose(m,x,8.1,.03,.5);arched(m,x,3.7,.04,.6,2.6,{col:dark,trim:carve,out:.12,wide:.22})}})
    apse(m,s*6.7,-17.2,s)
  }
  apse(m,0,-26.7,0)
  barrel(m,0,-8,-26,3.9,10.9,3.3,{wall:cream,roof:copper,seam:edge});m.at(0,0,-17.2,pi/2,()=>barrel(m,0,8,-8,3.9,10.9,3.3,{wall:cream,roof:copper,seam:edge}))
  walls(m,cream,box4(9,9,0,-17.2),11,14.6,{foot:.4,head:.4,roof:copper});band(m,carve,box4(9,9,0,-17.2),14.6,14.9,.2,copper)
  domed(m,0,14.9,-17.2,4.1,5.2,{wall:cream,trim:carve,roof:copper,cap:edge,rise:3.6});m.box(0x2e4a63,0,24.6,-17.2,.14,1.9,.14);m.box(0x2e4a63,0,24.95,-17.2,1.1,.16,.14)
}
// Seven-sided apse under a half dome; side 0 stands behind the altar.
function apse(m,x,z,s){
  const r=4.45
  m.lathe(cream,x,0,z,[[r,-3],[r,1],[r,2.75],[r+.16,2.8],[r+.16,3.05],[r,3.1],[r,8.6],[r+.35,9],[r+.35,9.3]],m.near?16:10,pi/16,false)
  m.lathe(copper,x,9.3,z,[[r+.35,0],[r*.86,1.2],[r*.55,2.1],[0,2.6]],m.near?16:10,pi/16)
  if(m.near)m.lathe(grey,x,0,z,[[r+.012,1.2],[r+.012,1.5]],16,pi/16,false)
  const a=s?s*pi/2:pi,f=r*cos(pi/16)
  for(const d of [-pi/4,0,pi/4])m.at(x+sin(a+d)*f,0,z+cos(a+d)*f,-(a+d),()=>arched(m,0,3.7,.03,.7,3.4,{col:dark,trim:carve,out:.1,wide:.24}))
}
// The church shop beside the gate: a plain house under a hipped roof.
function shop(m){
  const p=[[458.79,-1146.58],[462.07,-1141.55],[467.73,-1144.88],[464.66,-1150.05]].map(q=>at(...q)),y=level(463,-1146),c=[p.reduce((s,q)=>s+q[0],0)/4,p.reduce((s,q)=>s+q[1],0)/4]
  walls(m,0xe9e4d8,p,y-1,y+3,{foot:.8,head:.8});band(m,0x9b8a72,p,y+2.95,y+3.1,.35)
  const e=grow(p,.4);e.forEach((q,i)=>{const r=e[(i+1)%4];up(m,tint(0xb8674a,i%2?1:.92),[q[0],y+3.1,q[1]],[r[0],y+3.1,r[1]],[c[0],y+4.7,c[1]],[c[0],y+4.7,c[1]])})
  around(m,p,(w,a,b,i)=>{if(i===3){m.box(wood,-1.2,y+1.1,.03,1,2.2,.08,'b');arched(m,1.2,y+1,.02,1,1.3,{col:dark,trim:carve,out:.06,wide:.12})}else for(const x of [-1.3,1.3])arched(m,x,y+1,.02,.9,1.3,{col:dark,trim:carve,out:.06,wide:.12})})
}
export const yard=[[[486.9,-1204.6],[456.68,-1175.73],[454.79,-1172.15],[454.14,-1169.17],[454.11,-1162.3]],[[454.86,-1155.9],[454.9,-1152.54],[458.79,-1146.58],[477.34,-1116.86],[482.41,-1115.82],[532.21,-1159.26]]]
export default function build(m){
  const o=at(...O)
  m.at(o[0],F,o[1],yaw,()=>{front(m);belfry(m);body(m)});shop(m)
  for(const p of yard)fence(m,at,level,p,{wall:.7,rail:.85,step:4.2,stone:0xe6e7e8,pier:.75,gap:.32})
}
