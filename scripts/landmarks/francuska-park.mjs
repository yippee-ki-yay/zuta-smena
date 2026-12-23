// Graded lawns on either side of the marked path through the island.
// The ring tested by the pedestrian system is the visible stone edge.
import {ShapeUtils,Vector2} from 'three'
import {relative} from './ground.mjs'
import {francuskaBeds,francuskaBed} from '../../src/landmarks/francuska-beds.ts'
import {both,pi} from './francuska-kit.mjs'

const cx=124.55,cz=-764.21
const lawn=0x758343
const place=([x,z],h=.128)=>[x-cx,relative(x,z,cx,cz)+h,z-cz]
const halfway=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5]
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
function patch(m,a,b,c){
  const u=len(a,b),v=len(b,c),w=len(c,a)
  if(Math.max(u,v,w)<(m.near?4.921:10.154)){
    m.tri(m.shade(lawn,.035),place(a),place(c),place(b))
    return
  }
  if(w>=u&&w>=v)[a,b,c]=[c,a,b]
  else if(v>=u)[a,b,c]=[b,c,a]
  const d=halfway(a,b)
  patch(m,a,d,c)
  patch(m,d,b,c)
}
function rim(m,a,b){
  const l=len(a,b)
  if(l>4.917){
    const p=halfway(a,b)
    rim(m,a,p)
    rim(m,p,b)
    return
  }
  const u=.17*(b[1]-a[1])/l,v=-.17*(b[0]-a[0])/l
  const bump=p=>[p[0]+u,p[1]+v]
  const p=place(a,.161),q=place(b,.161),r=place(bump(b),.161),s=place(bump(a),.161)
  m.face(0xaca18a,p,q,r,s)
  m.face(0x7e745e,place(a,-.081),place(b,-.081),q,p)
}
function bunch(m,x,y,z,d,berry=false){
  // Short layered sprays. Double-faced tapered blades break up the hedge
  // silhouette at street level with very little vertex work.
  m.ball(m.shade(0x405329,.141),x,y+d*.341,z,d*.81,d*.48,d*.741,6,3)
  for(let k=0;k<19;k++){
    const a=k*2.399
    const r=d*(.243+m.random()*.753)
    const h=d*(.973-.464*r/d+.432*m.random())
    const u=Math.sin(a),v=Math.cos(a),w=.076+m.random()*.053
    const p=[x+.216*r*u,y+.174*d,z+.216*r*v],q=[x+r*u,y+h,z+r*v]
    const l=[x+r*u*.654-v*w,y+h*.845,z+r*v*.654+u*w],b=[x+r*u*.648+v*w,y+h*.721,z+r*v*.648-u*w]
    const color=m.shade(k%2?0x718544:0x536b31,.163)
    m.face(color,p,b,q,l)
    m.face(color,p,l,q,b)
    if(berry&&k%5===2)m.ball(k%2?0xb94943:0xdb9a52,...q,.041,.029,.044,4,3)
  }
}

export function garden(m){
  for(const ring of francuskaBeds){
    const v=ring.map(([x,z])=>new Vector2(x,z))
    for(const [a,b,c]of ShapeUtils.triangulateShape(v,[]))patch(m,ring[a],ring[b],ring[c])
    for(let i=0;i<ring.length;i++)rim(m,ring[i],ring[(i+1)%ring.length])
  }
  m.at(0,0,0,.946,()=>{
    m.dressed(()=>m.box(0xb6ab93,0,.096,0,2.759,.308,2.475,'d'),9)
    if(!m.near)return
    for(const s of both)for(let i=-4;i<=4;i++){
      const x=s*(1.739+m.random()*.227),z=i*.429
      bunch(m,x,.155,z,.486+m.random()*.231,true)
      bunch(m,x+s*.461,.143,z+.074,.283+m.random()*.284)
    }
  })
  if(!m.near)return
  for(let j=0;j<71;j++){
    const x=120+54*m.random(),z=-788+32*m.random()
    if(!francuskaBed(x,z)||Math.hypot(x-cx,z-cz)<3.5)continue
    const [a,b,c]=place([x,z],.123)
    bunch(m,a,b,c,.45+m.random()*.629,j%7===0)
  }
  // Sparse tuft clusters near the perimeter. The smooth ground remains
  // a continuous surface under the trees and the small planted groups.
  for(let i=0;i<849;i++){
    const x=119+55*m.random(),z=-788+33*m.random()
    if(!francuskaBed(x,z)||Math.hypot(x-cx,z-cz)<1.94)continue
    const [a,b,c]=place([x,z],.106)
    for(let j=0;j<3;j++){
      const t=j*2*pi/3+x
      const dx=Math.cos(t),dz=Math.sin(t),r=.069
      const p=[a-r*dx,b,c-r*dz],q=[a+r*dx,b,c+r*dz],u=[a-.12*dz,b+.103+.194*m.random(),c+.12*dx]
      const color=m.shade(0x717e36,.231)
      m.tri(color,p,q,u)
      m.tri(color,q,p,u)
    }
  }
}
