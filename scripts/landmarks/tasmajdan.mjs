// Open pools and the glazed swimming hall of SRC Tašmajdan. Sources are in tasmajdan.md.
import {readFileSync} from 'node:fs'
import {cos,sin,lerp,pi} from './kit.mjs'
import {word} from './banovo-kit.mjs'
import {up,away,sides} from './monument-kit.mjs'
import {ground} from './ground.mjs'

// Local +x follows the 50 m pool to the glass hall, +z climbs to the park.
const X=1003.25,Z=74.45,yaw=.7359,c=cos(yaw),s=sin(yaw)
const plan=JSON.parse(readFileSync(new URL('tasmajdan-plan.json',import.meta.url),'utf8'))
const base=ground(X,Z),D=124.95-base,low=122.75-base
const land=(x,z)=>ground(X+x*c-z*s,Z+x*s+z*c)-base
const paving=0xb9b4a8,stone=0xcfcabd,cream=0xe3dcc6,timber=0x5e483b,steel=0x8f999b,white=0xeceae3
const water=0x1184c6,hedge=0x86b878

function basin(m,x,z,w,d,y){
  // Water stands just below a pale stone coping.
  const t=.55
  for(const k of sides){m.box(stone,x,y+.04,z+k*(d+t)/2,w+2*t,.22,t,'d');m.box(stone,x+k*(w+t)/2,y+.04,z,t,.22,d,'d')}
  // lighting.ts adds the ripples, and the glow of the pool lights after dark.
  m.reflect(()=>up(m,water,[x-w/2,y+.05,z-d/2],[x+w/2,y+.05,z-d/2],[x+w/2,y+.05,z+d/2],[x-w/2,y+.05,z+d/2]))
}
function ladder(m,x,z,a,y){
  m.at(x,y,z,a,()=>{for(const k of sides){m.rod(steel,[k*.27,.1,-.15],[k*.27,.95,0],.025,4);m.rod(steel,[k*.27,.95,0],[k*.27,.1,.4],.025,4)}})
}
function hall(m){
  // Glass front below a folded white roof, 64 metres wide.
  const x0=29.6,x1=88.6,z0=-36.4,z1=27.2,L=x1-x0,W=z1-z0,cx=(x0+x1)/2,cz=(z0+z1)/2
  const foot=-6,top=D+12.2,n=m.near?10:5
  m.box(0xc9c5ba,cx,(foot+D+.35)/2,cz,L,D+.35-foot,W,'d')
  const wing=[[x0+4,z0],[x0+6.6,-51.6],[x1+1,-38],[x1,z0]]
  m.plan(0xd4d0c4,wing,foot,D+7.2,0x9b9d99)
  // Windows of the office wing towards Ilije Garašanina.
  const dx=x1+1-x0-6.6,dz=13.6,l=Math.hypot(dx,dz)
  m.at(x1+1,0,-38,Math.atan2(-dz,-dx),()=>{for(const h of [D+1.6,D+5])m.reflect(()=>m.wall(0x3c4a50,l/2,h,.06,l-3,1.7,m.near?12:1));m.box(0xb9b5a9,l/2,D+3.3,.05,l,.3,.2)})
  const glass=(w,h)=>{
    m.reflect(()=>m.wall(0x3f6b6c,0,h/2,0,w,h,m.near?Math.round(w/5):1))
    if(!m.near)return
    for(let i=0;i<=Math.round(w/3.2);i++)m.box(0x5d696a,-w/2+i*w/Math.round(w/3.2),h/2,.06,.11,h,.16,'bt')
    for(let k=1;k<6;k++)m.box(0x66716f,0,h*k/6,.05,w,.08,.12,'b')
  }
  const H=top-D-.35
  m.at(x0,D+.35,cz,pi/2,()=>glass(W,H))
  m.at(cx,D+.35,z1,0,()=>glass(L,H));m.at(x1,D+.35,cz,-pi/2,()=>glass(W,H));m.at(cx,D+.35,z0,pi,()=>glass(L,H))
  // Glow of the indoor pool behind the front at night.
  m.lit(()=>{for(let i=0;i<5;i++)m.at(x0-.03,D+1.5,cz-W/2+(i+.5)*W/5,pi/2,()=>m.wall(0x7fb0a4,0,1.1,0,W/5-1.4,.16))})
  for(let i=0;i<n;i++){
    const a=z0-.8+(W+1.6)*i/n,b=z0-.8+(W+1.6)*(i+1)/n,q=(a+b)/2,l=x0-1.1,r=x1+1.1,f=1.25
    m.finish('sheet',()=>{
    up(m,0xf4f2ea,[l,top+2.4,a],[r,top+2.4,a],[r,top+2.4+f,q],[l,top+2.4+f,q])
    up(m,0xf4f2ea,[l,top+2.4+f,q],[r,top+2.4+f,q],[r,top+2.4,b],[l,top+2.4,b])
    })
    for(const x of [l,r]){
      const ref=[cx,top,q]
      away(m,white,ref,[x,top-.5,a],[x,top-.5+f,q],[x,top+2.4+f,q],[x,top+2.4,a])
      away(m,0xe4e2da,ref,[x,top-.5+f,q],[x,top-.5,b],[x,top+2.4,b],[x,top+2.4+f,q])
      const inner=x===l?x0:x1
      for(const [u,v] of [[a,q],[q,b]])away(m,0x9a988f,[cx,top+20,q],[x,top-.5+(u===a?0:f),u],[x,top-.5+(v===b?0:f),v],[inner,top-.5+(v===b?0:f),v],[inner,top-.5+(u===a?0:f),u])
    }
  }
  for(const z of [z0-.8,z1+.8])away(m,white,[cx,top,cz],[x0-1.1,top-.5,z],[x1+1.1,top-.5,z],[x1+1.1,top+2.4,z],[x0-1.1,top+2.4,z])
  if(m.near)for(const z of [-9,-2,5])m.at(x0-.35,D+6.4,z,pi/2,()=>{m.box(0xc62a34,0,0,0,1.3,3.4,.06);m.box(0xf0eee8,0,.8,-.04,.8,.5,.02)})
}
function pavilion(m){
  // Two floors at the shallow end: an open gallery below a strip of windows.
  const y=D+.05,L=35
  m.at(-44,y,9.3,-pi/2,()=>{
    m.box(0xcfc7b0,0,1.4,-5.3,L,8,5.4,'d')
    m.box(cream,0,5.1,-4,L,3.5,8);m.box(0xb8b09b,0,6.98,-4,L+.7,.28,8.7)
    const n=m.near?17:1
    for(let i=0;i<n;i++)m.reflect(()=>m.wall(0x35434c,-L/2+(i+.5)*L/n,5.15,.03,L/n-.5,1.5))
    for(let i=0;i<=11;i++)m.box(cream,-L/2+.3+i*(L-.6)/11,1.7,-.3,.42,3.5,.42,'td')
    if(!m.near)return
    for(let i=0;i<=17;i++)m.box(0xd8d0ba,-L/2+i*L/17,5.15,.06,.34,1.6,.1)
    m.box(0xd2cab4,0,4.25,.1,L,.16,.24);m.box(0x3b3f3e,0,1.9,-2.55,L-1,2.6,.1)
    m.lit(()=>{for(let i=0;i<6;i++)m.wall(0xe9d9a8,-14+i*5.6,3.1,-2.48,2.2,.18)})
  })
}
function terrace(m){
  // Dark timber seating up the slope, a flag row and floodlights behind it.
  const x0=-25,x1=26.5,rows=m.near?13:4,z0=13.5,z1=26.6,rise=4.5
  for(let i=0;i<rows;i++){
    const a=lerp(z0,z1,i/rows),b=lerp(z0,z1,(i+1)/rows),h=D+rise*(i+1)/rows
    m.finish('boards',()=>m.box(timber,(x0+x1)/2,(h+D-1.5)/2,(a+b)/2,x1-x0,h-D+1.5,b-a,'bd'))
    if(m.near)for(const x of [-12,.5,13.5])m.box(0x2f2520,x,h+.012,(a+b)/2,.12,.03,b-a,'d')
  }
  const top=D+rise
  m.box(paving,(x0+x1)/2,top-1.4,28.2,x1-x0+1,2.9,3.2,'d')
  m.finish('foliage',()=>m.box(hedge,(x0+x1)/2,top+.55,29.2,x1-x0,1.1,1,'d'))
  // Grass bank down to the park.
  for(let i=0;i<8;i++){
    const a=lerp(x0-.5,x1+.5,i/8),b=lerp(x0-.5,x1+.5,(i+1)/8),e=x=>[x,land(x,39)-.12,39]
    up(m,0x5d7842,[a,top,29.7],[b,top,29.7],e(b),e(a))
  }
  for(const [x,k] of [[x0-.5,-1],[x1+.5,1]])away(m,0x55703d,[0,top,33],[x,top,29.7],[x,land(x,39)-.12,39],[x,D-3,39],[x,D-3,29.7])
  for(let i=0;i<11;i++){const x=-14+i*2.6;m.rod(0xdedfda,[x,top-.1,28.2],[x,top+7.5,28.2],.05,m.near?6:3,.03)}
  for(const x of [-21,22])mast(m,x,30.6,top-1.6)
}
function mast(m,x,z,y){
  const H=21,r=h=>lerp(.75,.42,h/H)
  if(!m.near){m.box(0xb5bab8,x,y+H/2,z,.5,H,.5);m.box(0x5c6363,x,y+H+.5,z,2.6,1.3,.5);return}
  for(const a of sides)for(const b of sides)m.rod(0xc3c7c5,[x+a*r(0),y,z+b*r(0)],[x+a*r(H),y+H,z+b*r(H)],.06,4)
  for(let i=0;i<14;i++){
    const h=i*H/14,q=h+H/14
    for(const k of sides){
      const f=i%2?1:-1
      m.rod(0xb7bcba,[x-f*r(h),y+h,z+k*r(h)],[x+f*r(q),y+q,z+k*r(q)],.03,3);m.rod(0xb7bcba,[x+k*r(h),y+h,z+f*r(h)],[x+k*r(q),y+q,z-f*r(q)],.03,3)
    }
  }
  m.box(0x5c6363,x,y+H+.05,z,3,.12,1.1)
  for(const h of [.45,1.05])for(let i=0;i<5;i++){m.box(0x454b4c,x-1.2+i*.6,y+H+h,z,.46,.42,.35);const f=z>0?-1:1;m.at(x-1.2+i*.6,y+H+h,z+f*.19,f>0?0:pi,()=>m.lit(()=>m.wall(0xf1efdf,0,0,0,.38,.34)))}
}
function deck(m){
  m.plan(0xc2bdb0,plan.deck,-5,D,paving);m.plan(0xb4afa2,plan.lower,-5,low,paving)
  m.finish('slabs',()=>{m.plan(0xd8d2c4,plan.deck,D-.02,D+.015);m.plan(0xd8d2c4,plan.lower,low-.02,low+.015)})
  basin(m,0,0,50,21.4,D);basin(m,7,-42,22,10,low)
  // Pilasters on the retaining walls above the car park.
  if(m.near)for(const ring of [plan.deck,plan.lower])ring.forEach((p,i)=>{
    const q=ring[(i+1)%ring.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]),y=ring===plan.deck?D:low
    m.at(p[0],0,p[1],Math.atan2(q[1]-p[1],q[0]-p[0]),()=>{for(let k=0;k<=l;k+=4)m.box(0xcac5b8,k,y-2.6,0,.4,5,.3);m.box(0xd2cdc0,l/2,y-.1,0,l,.24,.5)})
  })
  // Clipped hedges and a railing along the outer walls.
  const line=(pts,y)=>pts.slice(1).forEach((p,i)=>{
    const a=pts[i],l=Math.hypot(p[0]-a[0],p[1]-a[1])
    m.at(a[0],y,a[1],Math.atan2(p[1]-a[1],p[0]-a[0]),()=>m.finish('foliage',()=>{m.box(hedge,l/2,.6,0,l,1.25,.9,'d');if(m.near)for(let k=.6;k<l;k+=1.2)m.ball(m.shade(hedge,.12),k,1.15,0,.72,.3,.5,6,4)}))
  })
  line([[-51.4,-8],[-34,-16.4],[-35,-30]],D);line([[-35.4,-30.4],[-36,-36.6],[0,-58.4],[33,-49.5]],low)
  // Steps between the terraces.
  for(let i=0;i<7;i++)m.box(stone,-20,D-.16-i*(D-low)/7,-30.2-i*.36,5,.33,.4,'d')
  if(!m.near){m.box(0xdedbd2,0,D+.35,-20,46,.5,6,'d');return}
  for(const x of [-14,24])mast(m,x,-28.4,D)
  m.rod(steel,[-17,D+1,-29.8],[29,D+1,-29.8],.03,4);for(let i=0;i<=23;i++)m.rod(steel,[-17+i*2,D,-29.8],[-17+i*2,D+1,-29.8],.022,3)
  // Dark lines on the pool floor, starting blocks, ladders and the red
  // lifeguard chairs. The lines share the ripples of the water around them.
  m.reflect(()=>{for(let i=0;i<8;i++){
    const z=-9.36+i*2.675,line=(a,b,c,d)=>up(m,0x0c3f74,[a,D+.056,c],[b,D+.056,c],[b,D+.056,d],[a,D+.056,d])
    line(-22.8,22.8,z-.14,z+.14);for(const k of sides)line(k*22.95-.15,k*22.95+.15,z-.5,z+.5)
  }})
  for(let i=0;i<8;i++)for(const k of sides)m.box(0xe5e4de,k*25.9,D+.36,-9.4+i*2.675,.42,.5,.5,'d')
  for(const [x,z,a] of [[-22,-10.7,pi],[22,-10.7,pi],[-22,10.7,0],[22,10.7,0]])ladder(m,x,z,a,D)
  for(const [x,z] of [[-8,12.1],[27.6,-4]]){
    for(const a of sides)for(const b of sides)m.rod(0xc22a30,[x+a*.55,D,z+b*.55],[x+a*.3,D+2.2,z+b*.3],.045,4)
    m.box(0xc22a30,x,D+2.2,z,.8,.1,.8);m.box(0xe9e7e0,x,D+2.55,z+.3,.7,.7,.08)
  }
  // Loungers and closed parasols on the sunny side.
  for(let r=0;r<4;r++)for(let i=0;i<22;i++){
    const x=-27+i*2.4,z=-15.2-r*3.2
    m.box(0xe8e6df,x,D+.34,z,.62,.07,1.35);m.at(x,D+.36,z-.65,0,()=>m.face(0xdfddd5,[-.31,0,0],[.31,0,0],[.31,.55,-.5],[-.31,.55,-.5]))
    m.face(0xd4d2ca,[x+.31,D+.36,z-.65],[x-.31,D+.36,z-.65],[x-.31,D+.91,z-1.15],[x+.31,D+.91,z-1.15])
    if(i%2===r%2){m.rod(0xc9c7bf,[x+1.1,D,z],[x+1.1,D+2.9,z],.04,5);m.lathe(0xf0eee6,x+1.1,D+1.1,z,[[.2,0],[.24,.6],[.12,1.5],[0,1.85]],7)}
  }
  // The children's pool keeps its mushroom of water.
  m.rod(steel,[7,low,-42],[7,low+1.3,-42],.09,7);m.lathe(0xd8eef2,7,low+.1,-42,[[1.9,0],[1.75,.65],[1.1,1.25],[.2,1.45],[0,1.45]],14)
  for(let i=0;i<8;i++){m.box(0x7d7a72,-10+i*5.6,low+.25,-34,1,.5,1,'d');m.finish('foliage',()=>m.ball(m.shade(hedge,.12),-10+i*5.6,low+.85,-34,.5,.55,.5,7,5))}
}
export default function build(m){
  m.grain=yaw
  m.at(0,0,0,yaw,()=>{
    deck(m);terrace(m);pavilion(m);hall(m)
    // Name on the park side of the street front.
    m.at(89.75,D+13.6,-4,-pi/2,()=>m.lit(()=>word(m,0x1f5c86,'SRC TAŠMAJDAN',0,.1,.02,1.1,.17)))
  })
}
