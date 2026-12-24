// Hala 1 of the Belgrade Fair. Survey and photographs are listed in sajam.md.
import {tau,pi,sin,cos,lerp} from './kit.mjs'
import {word} from './banovo-kit.mjs'

const pale=0xc2bdb1,shade=0x7b756c,steel=0xb0b0aa
// Level of the public floor, glass drum and roof edge above the car park.
const deck=4.45,drum=12.9,roof=20.65

export default function build(m){
  const n=m.near?80:32,bays=m.near?40:16
  // The undercroft is set back below the projecting public floor.
  m.lathe(0x38383a,0,0,0,[[49.6,-1.9],[49.6,deck]],n)
  m.lathe(pale,0,0,0,[[49.6,deck-.42],[57.4,deck-.36],[57.4,deck+.16],[50.9,deck+.2]],n,0,false)
  m.lathe(shade,0,0,0,[[51,drum-1.2],[56.4,drum]],n)
  m.lathe(pale,0,0,0,[[56.4,drum],[57.35,drum+.02],[57.45,drum+.62],[57.1,drum+.62]],n,0,false)
  // The outer ring of glass leans out slightly to the edge of the roof.
  m.lathe(pale,0,0,0,[[57.65,roof-.18],[58.35,roof-.12],[58.35,roof+.3],[56.9,roof+.42],[47.6,roof+1.55],[47.6,roof+2.5],[46.7,roof+2.62]],n,0,false)
  m.radial(n,1,0,()=>{
    const k=pi/n,low=57.15,high=57.7,b=drum+.6,t=roof-.17
    const p=(r,y,s)=>[s*r*sin(k),y,r*cos(k)-1]
    m.reflect(()=>m.face(0x59646a,p(low,b,-1),p(low,b,1),p(high,t,1),p(high,t,-1)))
    if(!m.near)return
    for(const f of [.02,.36,.69]){
      const r=lerp(low,high,f)+.05,y=lerp(b,t,f)
      m.box(steel,0,y,r*cos(k)-1,2*r*sin(k),.085,.09,'b')
    }
    for(const s of [-1,-.33,.33]){
      const q=(r,y)=>[s*r*sin(k),y,r*cos(k)-.94]
      m.rod(steel,q(low,b),q(high,t),.05,4)
    }
  })
  // Recessed foyer glazing between the dark splayed piers.
  m.radial(bays,1,0,i=>{
    const k=pi/bays,r=51.4,w=2*r*sin(k),z=r*cos(k)-1,h=drum-1.15-deck
    m.reflect(()=>m.wall(i%7===3?0x59595a:0x566063,0,deck+h/2,z,w,h))
    if(!m.near)return
    if(i%7===3)m.wall(0x8b8882,0,deck+h/2,z+.05,w*.82,h)
    else{
      for(let j=1;j<6;j++)m.wall(steel,w*(j/6-.5),deck+h/2,z+.07,.07,h)
      for(let j=1;j<4;j++)m.wall(steel,0,deck+h*j/4,z+.08,w,.07)
    }
    // Railing at the outer edge of the public floor.
    const a=57.1,rw=2*a*sin(k)
    m.wall(0xa4a8a6,0,deck+1.12,a*cos(k)-1,rw,.07)
    for(let j=0;j<8;j++)m.wall(0xa4a8a6,rw*(j/8-.5),deck+.65,a*cos(k)-1.01,.05,.98)
  })
  m.radial(bays,1,0,()=>{
    m.box(0x827b71,0,(deck+drum-1.1)/2,51.8,1.05,drum-1.1-deck,1.7,'td')
    m.box(0x79736a,0,(deck-1.9)/2,53,.62,deck+1.9,.72,'td')
    if(!m.near)return
    // Folded soffit: each pier spreads into two ribs below the glass ring.
    for(const s of [-1,1]){
      m.tri(0x716b62,...(s>0
        ?[[0,drum-2.3,52.1],[4.15,drum-.05,55.2],[0,drum-.1,55.35]]
        :[[0,drum-2.3,52.1],[0,drum-.1,55.35],[-4.15,drum-.05,55.2]]))
      m.rod(0x8a8379,[0,drum-2.2,52.2],[s*4.1,drum-.12,55.2],.17,4)
    }
  },pi/bays)
  // Shallow dome with precast ribs and dark glazed strips between them.
  const profile=[0,1,2,3,4,5].map(i=>{const t=i/5;return [lerp(46.6,9.6,t),roof+2.6+11.2*(1-(1-t)**2)]})
  const steps=m.near?profile:[profile[0],profile[2],profile[5]]
  m.lathe(m.near?0x70777a:0x979a97,0,0,0,steps,n)
  m.lathe(pale,0,0,0,[[9.9,roof+13.6],[9.9,roof+14.7],[8.7,roof+15.05],[0,roof+15.75]],m.near?40:16)
  if(m.near){
    m.radial(80,1,0,()=>{
      for(let j=1;j<profile.length;j++){
        const [r,y]=profile[j-1],[R,Y]=profile[j],a=r*sin(tau/80)*.27,b=Math.max(.17,R*sin(tau/80)*.27)
        const p=(x,h,z)=>[x,h,z-1]
        m.face(0xbfbdb3,p(-a,y+.4,r),p(a,y+.4,r),p(b,Y+.4,R),p(-b,Y+.4,R))
        m.face(0x96948c,p(a,y+.4,r),p(a,y,r),p(b,Y,R),p(b,Y+.4,R))
        m.face(0x96948c,p(-a,y,r),p(-a,y+.4,r),p(-b,Y+.4,R),p(-b,Y,R))
      }
    })
    for(let j=1;j<5;j++)m.lathe(0xaaa9a1,0,0,0,[[profile[j][0]+.09,profile[j][1]+.05],[profile[j][0]-.2,profile[j][1]+.3]],80,0,false)
  }
  // The orange numeral stands on the roof towards the main fairground entrance.
  m.at(54.7*.93,0,-54.7*.36,-Math.atan2(.93,-.36),()=>{
    const orange=0xe0662a
    m.box(orange,.25,roof+3.55,0,1.15,5.4,.7)
    m.box(orange,-.75,roof+5.75,0,1.15,1,.7)
  })
  // Main doors at both fairground approaches.
  for(const a of [1.94,-2.2])m.at(sin(a)*50.6,0,cos(a)*50.6,-a,()=>{
    m.box(0xb8b5ac,0,deck-.62,3.2,13,.5,6.2)
    m.reflect(()=>m.wall(0x3f4f58,0,1.55,.12,10.5,3.1))
    if(!m.near)return
    for(let i=0;i<=8;i++)m.box(steel,(i-4)*1.31,1.55,.2,.08,3.1,.1,'bd')
    m.lit(()=>word(m,0xb9bab4,'HALA 1',0,deck-.83,6.35,.46,.16,1.1))
  })
}
