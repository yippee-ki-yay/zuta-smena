// Hotel Metropol Palace, Bulevar kralja Aleksandra 69. Sources are listed in tehnicki.md.
import {pi} from './kit.mjs'
import {edge,word} from './banovo-kit.mjs'
import {place,sides} from './monument-kit.mjs'

const {at,level}=place(1080,355)
const stone=0xddd2bd,pale=0xebe7dd,dark=0x4e473f,glass=0x4f6b7c,blue=0x5f87a3,brown=0xa8875f,metal=0xaeb2b2
const floor=level(1070,368)

// Slab along the boulevard: eight regular floors, two of close-set loggias,
// a row of slits and an open frame on the roof.
function slab(m){
  const depth=15.5
  edge(m,at(1049.9,348.1),at(1092.5,374.1),w=>m.at(0,floor,0,0,()=>{
    m.box(stone,w/2,17.4,-depth/2,w,37.4,depth,'d')
    const n=14,b=w/n
    for(const back of [0,1])m.at(back?w:0,0,back?-depth:0,back*pi,()=>{
      for(let f=0;f<8;f++){
        const y=6.9+f*3.05
        if(!m.near){m.reflect(()=>m.wall(glass,w/2,y,.05,w-1.6,1.5));for(let i=0;i<=n;i++)m.wall(stone,b*i,y,.08,b*.55,1.6);continue}
        for(let i=0;i<n;i++){
          const x=b*(i+.5)
          m.reflect(()=>m.wall(glass,x,y,.03,1.55,1.95))
          m.box(pale,x,y+1.03,.06,1.75,.12,.12,'b');m.box(pale,x,y-1.03,.09,1.85,.12,.18,'b')
          for(const s of sides)m.wall(0x6d6f6c,x+s*.76,y,.05,.07,1.95)
          m.wall(0x6d6f6c,x+.2,y,.05,.06,1.95)
          if(back)continue
          for(const h of [-.88,-.6,-.32])m.box(0x59605f,x,y+h,.2,1.6,.05,.05,'b')
        }
      }
      for(let f=0;f<2;f++){
        const y=30.9+f*2.75
        m.wall(dark,w/2,y,.04,w-.8,2.35)
        m.reflect(()=>m.wall(glass,w/2,y+.1,.06,w-1.2,1.75))
        for(let i=0;i<=n*(m.near?3:1);i++)m.box(i%3?0x82705a:stone,.4+(w-.8)*i/(n*(m.near?3:1)),y,.12,i%3?.42:.62,2.4,.22,'b')
      }
      m.box(pale,w/2,29.35,.08,w,.24,.26,'b');m.box(pale,w/2,35.1,.08,w,.24,.26,'b')
      if(m.near)for(let i=0;i<n;i++)for(let k=0;k<4;k++)m.wall(dark,b*(i+.5)+(k-1.5)*.36,35.75,.03,.16,.85)
    })
    m.box(stone,w/2,36.3,-depth/2,w,.7,depth,'d')
    // Roof pergola.
    for(const z of [-.3,-depth+.3])m.box(stone,w/2,38.9,z,w,.55,.6)
    for(let i=0;i<=n;i++){
      m.box(stone,b*i-(i?i===n?.3:0:-.3),37.7,-.3,.5,2.2,.55,'td')
      if(m.near)m.box(stone,b*i-(i?i===n?.3:0:-.3),38.9,-depth/2,.4,.4,depth-1)
    }
    m.reflect(()=>m.box(0x3e5563,w/2,37.6,-depth/2-1,w-6,2,depth-7,'d'))
    // Glazed lounges on either side of the entrance.
    for(const [a,z]of [[.8,20],[41,w-.6]])for(const [y,h]of [[1.5,2.6],[4.35,1.3]]){
      m.reflect(()=>m.wall(0x4b5a60,(a+z)/2,y,.06,z-a,h))
      const k=Math.round((z-a)/2.4);if(m.near)for(let i=0;i<=k;i++)m.box(pale,a+(z-a)*i/k,y,.12,.16,h,.2,'b')
      m.box(pale,(a+z)/2,y+h/2+.12,.2,z-a,.2,.45,'b')
    }
  }))
}
function entry(m){
  edge(m,at(1067.7,359.1),at(1084.1,369.1),w=>m.at(0,floor,0,0,()=>{
    m.box(brown,w/2,1.9,2,14.4,6,4.2,'td')
    for(const [x,k]of [[-4.7,2.7],[0,4.2],[4.7,2.7]]){
      m.reflect(()=>m.wall(0x3d3a33,w/2+x,1.75,4.13,k,3.2))
      if(m.near)for(let i=0;i<=3;i++)m.box(0x2c2a27,w/2+x+(i/3-.5)*k,1.75,4.17,.09,3.2,.09)
    }
    // Canopy over the drive, on slim columns clear of the lane.
    m.box(metal,w/2,5.2,4.9,w+1,.75,9.8);m.box(0xd9d6cc,w/2,4.8,4.9,w+.4,.08,9.2)
    for(const x of [4,w-4])m.drum(metal,x,2,9.3,.2,5.8,m.near?10:6)
    m.lit(()=>word(m,0xf2f0e8,'METROPOL PALACE',w/2,5.75,9.55,1.25,.16,1.02))
    if(m.near)for(let i=0;i<5;i++){
      const x=3+i*(w-6)/4
      m.rod(0xd6d8d8,[x,5.5,6.6],[x,11.2,6.6],.045,5)
      m.face([0xb12e3a,0x2b4a86,0xb12e3a,0x3c69a6,0x27437e][i],[x,9,6.6],[x+.42,8.6,6.75],[x+.75,10.5,6.5],[x,11,6.6])
      m.face([0xb12e3a,0x2b4a86,0xb12e3a,0x3c69a6,0x27437e][i],[x,11,6.59],[x+.75,10.5,6.49],[x+.42,8.6,6.74],[x,9,6.59])
    }
  }))
  // Planted bed in the turning circle.
  const [x,z]=at(1061,374)
  m.at(x,level(1061,374),z,.55,()=>{
    m.lathe(0xd8d4c8,0,-.6,0,[[1.9,0],[1.9,1.1],[1.65,1.1]],m.near?20:8)
    // Clipped shrubs above low planting.
    m.finish('foliage',()=>{
      m.drum(0x9cc47e,0,.45,0,1.65,.2,m.near?16:8)
      if(m.near)for(let i=0;i<9;i++)m.ball(m.shade(0x7fb06c,.14),i?1.12*Math.sin(i*pi/4):0,i?.72:1,i?1.12*Math.cos(i*pi/4):0,i?.46:.62,i?.4:.6,i?.46:.62,8,5)
    })
  })
}
const wing=[[1081.1,392.6],[1107.5,408.7],[1147.2,344.1],[1120.2,327.6],[1105.4,351.5],[1092.5,374.1]]
function east(m){
  const base=level(1100,398)
  const pts=wing.map(p=>at(...p))
  m.plan(pale,pts,base-4,base+13.6,0xaaa79e)
  // Two glass floors sit back slightly from the white walls.
  m.reflect(()=>m.plan(blue,pts.map(([x,z])=>[x*.985+.3,z*.985]),base+13.6,base+20.6,0x8c9296))
  const face=(p,q,draw)=>edge(m,at(...p),at(...q),w=>m.at(0,base,0,0,()=>draw(w)))
  const strips=(w,skip=0)=>{
    const n=Math.round((w-skip)/2.1),b=(w-skip-1)/n
    for(const [y,h]of [[3.1,1.25],[5.1,.7],[7,1.5],[11.2,2.1]]){
      if(!m.near){m.reflect(()=>m.wall(glass,skip+(w-skip)/2,y,.05,w-skip-1,h));continue}
      for(let i=0;i<n;i++){
        m.reflect(()=>m.wall(glass,skip+.5+b*(i+.5),y,.05,b-.42,h))
        m.box(0xf0ebdf,skip+.5+b*(i+.5),y-h/2-.07,.1,b-.3,.12,.2,'b')
      }
    }
  }
  const grid=w=>{
    const n=Math.round(w/2.4)
    if(m.near)for(let i=0;i<=n;i++)m.wall(0x3f5564,w*i/n,17.1,.42,.07,7)
    for(const y of [13.7,15.9,18.2,20.55])m.box(0x3f5564,w/2,y,.4,w,.08,.08,'b')
  }
  face([1092.5,374.1],[1081.1,392.6],w=>{strips(w,1.5);grid(w)})
  face([1081.1,392.6],[1107.5,408.7],w=>{
    grid(w)
    // Blank wall, large picture window and a row of black and gold doors.
    m.reflect(()=>m.wall(glass,5.6,6.4,.06,7.4,5.4));m.box(0xf3efe5,5.6,3.6,.12,7.9,.2,.3,'b')
    m.box(0xf3efe5,5.6,9.2,.12,7.9,.2,.3,'b')
    for(let i=0;i<7;i++)m.wall(i===2?0xb08d45:0x25231f,12+i*2.5,1.4,.07,1.9,2.9)
    m.box(0xf0ebdf,w*.68,3.35,.2,18.6,.3,.5,'b')
    for(let i=0;i<(m.near?8:4);i++)m.reflect(()=>m.wall(glass,11.6+i*(m.near?2.45:4.9),7.6,.06,m.near?1.5:3,1.8))
  })
  face([1107.5,408.7],[1147.2,344.1],w=>{strips(w);grid(w)})
  face([1147.2,344.1],[1120.2,327.6],w=>{strips(w);grid(w)})
  face([1120.2,327.6],[1105.4,351.5],w=>{strips(w);grid(w)})
}
function west(m){
  const base=level(1042,350),pts=[[1034.9,347.2],[1046.3,354.1],[1070,317.1],[1058,309.7]].map(p=>at(...p))
  m.plan(0x55605a,pts,base-4,base+9.4,0x8f8f88)
  const face=(p,q)=>edge(m,at(...p),at(...q),w=>m.at(0,base,0,0,()=>{
    m.box(0x47524d,w/2,9.3,.05,w+.3,.4,.4,'b')
    for(const y of [2,6.3])m.wall(0xb8a98d,w/2,y,.05,w-3,2.4)
    if(m.near)for(let k=0;k<11;k++)for(const y of [2,6.3])m.box(0x7d705b,w/2,y-1.1+k*.22,.1,w-3,.06,.1,'b')
  }))
  face([1034.9,347.2],[1046.3,354.1]);face([1058,309.7],[1034.9,347.2])
}
export default function build(m){slab(m);entry(m);east(m);west(m)}
