// Beograd Centar at Prokop: the deck over the tracks and the parts that its
// three sites share. Sources in sava-hills.md.
import {lerp} from './kit.mjs'
import {ground} from './ground.mjs'
import {run,patch,bars,cap,plant,roof,rounded} from './shl-kit.mjs'

const outline=[[-762.9,1794],[-738,1697],[-733.7,1698.2],[-732.6,1693.9],[-684.8,1705.8],[-682.7,1698.6],[-604,1715.2],[-556.8,1730.5],[-516.4,1748],[-476,1767.4],[-441.2,1787.5],[-432.4,1792.8],[-372.6,1830.3],[-363.2,1837.2],[-366,1841.7],[-344.6,1855.6],[-324.2,1875.2],[-332.2,1886],[-330.2,1887.7],[-353.1,1924.7],[-360,1935.3],[-378.2,1964.3],[-388.8,1958.5],[-447.8,1921],[-501.8,1886],[-540.3,1863.5],[-561,1853.4],[-582.2,1844.5],[-598.9,1838.4],[-642.4,1825.2],[-756.7,1795.8]]
const along=([x,z])=>(x+540)*.846+(z-1864)*.533
/** Top of the deck above sea level: level in the west, then up with the street. */
export const deck=p=>106.55+2.75*Math.max(0,Math.min(1,(along(p)+20)/125))
/** Floor of the hall and of the buildings beside it. */
export const datum=107.2
const lineW=[[-617,1833],[-590,1719]],lineE=[[-488,1895],[-440,1788]]
const beside=([a,b],p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
// Part of a polygon where f is positive.
function clip(pts,f){
  const out=[]
  pts.forEach((p,i)=>{
    const q=pts[(i+1)%pts.length],a=f(p),b=f(q)
    if(a>=0)out.push(p)
    if(a>=0!==b>=0){const t=a/(a-b);out.push([lerp(p[0],q[0],t),lerp(p[1],q[1],t)])}
  })
  return out
}
const part={
  west:q=>clip(q,p=>-beside(lineW,p)),
  middle:q=>clip(clip(q,p=>beside(lineW,p)),p=>-beside(lineE,p)),
  east:q=>clip(q,p=>beside(lineE,p))
}
const onEdge=(a,b)=>outline.some((p,i)=>{
  const q=outline[(i+1)%outline.length],l=Math.hypot(q[0]-p[0],q[1]-p[1])
  return [a,b].every(r=>Math.abs((q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))/l<.02&&Math.abs(Math.hypot(r[0]-p[0],r[1]-p[1])+Math.hypot(r[0]-q[0],r[1]-q[1])-l)<.02)
})
// Upright wall whose top and bottom may slope; a on the left from outside.
export function slope(m,col,a,b,a0,b0,a1,b1){m.face(col,[a[0],a0,a[1]],[b[0],b0,b[1]],[b[0],b1,b[1]],[a[0],a1,a[1]])}

export function platform(m,place,name,finish){
  const {p,zero,X,Z}=place,beam=0x9b9992,area=part[name](outline)
  // The street rises along the deck, so its top is laid in three planes.
  const pieces=[clip(area,q=>-20-along(q)),clip(clip(area,q=>along(q)+20),q=>105-along(q)),clip(area,q=>along(q)-105)]
  for(const piece of pieces){
    if(piece.length<3)continue
    m.finish(finish,()=>cap(m,finish==='slabs'?0xb4b3ad:0x8d8d8b,piece.map(p),(x,z)=>deck([x+X,z+Z])-zero))
    piece.forEach((q,i)=>{
      const w=piece[(i+1)%piece.length],l=Math.hypot(w[0]-q[0],w[1]-q[1])
      if(l<.3||!onEdge(q,w))return
      // The outline runs with the outside on its left, so walls take b first.
      const n=[(w[1]-q[1])/l,-(w[0]-q[0])/l],A=p(w),B=p(q),ya=deck(w)-zero,yb=deck(q)-zero
      const ga=ground(...w)-zero,gb=ground(...q)-zero,inset=(r,d)=>[r[0]-n[0]*d,r[1]-n[1]*d]
      if(n[1]>.5){slope(m,beam,A,B,Math.min(ga,ya)-1,Math.min(gb,yb)-1,ya,yb);return}
      slope(m,beam,A,B,ya-1.7,yb-1.7,ya+.95,yb+.95)
      const ia=inset(A,.3),ib=inset(B,.3)
      slope(m,beam,ib,ia,yb,ya,yb+.95,ya+.95)
      m.face(0xb4b2ab,[A[0],ya+.95,A[1]],[B[0],yb+.95,B[1]],[ib[0],yb+.95,ib[1]],[ia[0],ya+.95,ia[1]])
      // Dark space under the deck, and columns where no track passes.
      const da=inset(A,5),db=inset(B,5)
      slope(m,0x2b2c2c,da,db,ga-2,gb-2,ya-1.7,yb-1.7)
      m.face(0x4a4a48,[A[0],ya-1.7,A[1]],[da[0],ya-1.7,da[1]],[db[0],yb-1.7,db[1]],[B[0],yb-1.7,B[1]])
      if(n[1]>-.5)return
      const c=Math.max(1,Math.round(l/12))
      for(let k=0;k<c;k++){
        const t=(k+.5)/c,u=inset([lerp(A[0],B[0],t),lerp(A[1],B[1],t)],1.2),lo=lerp(ga,gb,t)-1,hi=lerp(ya,yb,t)-1.7
        if(m.near)m.drum(beam,u[0],(lo+hi)/2,u[1],.6,hi-lo,10);else m.box(beam,u[0],(lo+hi)/2,u[1],1.1,hi-lo,1.1,'td')
      }
    })
  }
}
// Offices with sea-green panels and blue windows in wide and narrow groups.
const teal=0x5f9a90,blue=0x2f4468
export function offices(m,pts,y0,{h=25.9,screen=()=>false,units=5}={}){
  const segs=rounded(pts),rows=6,base=4.4,H=(h-base-1)/rows
  segs.forEach(s=>{
    patch(m,0x3b4548,s,0,1,y0-1.5,y0+base);patch(m,teal,s,0,1,y0+base,y0+h+.6)
    if(s.l<3.9)return
    m.reflect(()=>{const n=Math.max(1,Math.round(s.l/(m.near?3.6:12)));for(let i=0;i<n;i++)patch(m,m.shade(0x39484f,.15),s,(i+.05)/n,(i+.95)/n,y0+.2,y0+base-.7,.04)})
    if(screen(s)){
      // Rust-red fins hang in front of the street side.
      patch(m,rust,s,0,1,y0+base+.6,y0+h+1.4,.5)
      if(m.near)for(let i=0,n=Math.round(s.l/.8);i<n;i++)patch(m,m.shade(rustLight,.1),s,(i+.15)/n,(i+.6)/n,y0+base+.6,y0+h+1.4,.62)
      const [o,q]=[0,1].map(t=>[lerp(s.a[0],s.b[0],t),lerp(s.a[1],s.b[1],t)]),out=r=>[r[0]+s.na[0]*.6,r[1]+s.na[1]*.6],lo=y0+base+.6,hi=y0+h+1.4
      slope(m,rust,out(q),q,lo,lo,hi,hi);slope(m,rust,o,out(o),lo,lo,hi,hi)
      return
    }
    const unit=8.6,n=Math.max(1,Math.round(s.l/unit)),w=1/n
    for(let j=0;j<rows;j++){
      const y=y0+base+j*H+.75
      for(let i=0;i<n;i++)for(const [a,b,k] of [[.07,.64,4],[.74,.92,1]]){
        const c=m.near?k:1
        for(let q=0;q<c;q++)m.reflect(()=>patch(m,m.shade(blue,.18),s,(i+lerp(a,b,q/c))*w,(i+lerp(a,b,(q+1)/c))*w,y,y+H-.95,.04))
        if(m.near)for(let q=1;q<k;q++)patch(m,0x24323a,s,(i+lerp(a,b,q/k))*w-.04/s.l,(i+lerp(a,b,q/k))*w+.04/s.l,y,y+H-.95,.07)
      }
      if(m.near)patch(m,0x3f6e67,s,0,1,y-.42,y-.34,.03)
    }
    if(m.near)bars(m,0x3f6e67,[s],y0+base,y0+h,.03,2.15,.06)
  })
  roof(m,0xa7a59c,pts,y0+h,teal,.6)
  const c=pts.reduce(([a,b],[x,z])=>[a+x/pts.length,b+z/pts.length],[0,0])
  plant(m,c[0],y0+h,c[1],10,12,m.near?units:2)
}
export const rust=0xb4522a,rustLight=0xcd652f
// Long screen of upright fins between a lower and an upper curve.
export function fins(m,at,length,low,high,{pitch=.56,back=true,step=3}={}){
  const n=Math.round(length/(m.near?step:step*2.4))
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n,P=at(a),Q=at(b),k=m.near?.12:0
    const A=[P[0]-P[2]*k,P[1]-P[3]*k],B=[Q[0]-Q[2]*k,Q[1]-Q[3]*k]
    slope(m,m.near?rust:0xc05a2b,A,B,low(a),low(b),high(a),high(b))
    if(back)slope(m,0x6e3a2a,B,A,low(b),low(a),high(b),high(a))
  }
  if(!m.near)return
  for(let i=0,c=Math.round(length/pitch);i<c;i++){
    const t=(i+.5)/c,[x,z,nx,nz]=at(t),w=pitch*.27,o=.16,l=low(t),h=high(t)
    // Left and right edge of the fin, in front and where it meets the panel.
    const [L,R,l0,r0]=[[-w,o],[w,o],[-w,-.12],[w,-.12]].map(([u,v])=>[x+nz*u+nx*v,z-nx*u+nz*v])
    slope(m,m.shade(rustLight,.1),L,R,l,l,h,h)
    slope(m,0xad4e28,R,r0,l,l,h,h);slope(m,0xad4e28,l0,L,l,l,h,h)
  }
}
// Point and outward normal at a share t of a polyline, walls seen from its right.
export function track(pts,offset=0){
  const s=run(pts),L=s.reduce((n,q)=>n+q.l,0),nodes=pts.map((_,i)=>{
    const a=s[Math.max(0,i-1)].na,b=s[Math.min(s.length-1,i)].na,l=Math.hypot(a[0]+b[0],a[1]+b[1]);return [(a[0]+b[0])/l,(a[1]+b[1])/l]
  })
  const at=t=>{
    let d=t*L,i=0
    while(i<s.length-1&&d>s[i].l){d-=s[i].l;i++}
    const k=d/s[i].l,x=lerp(nodes[i][0],nodes[i+1][0],k),z=lerp(nodes[i][1],nodes[i+1][1],k),l=Math.hypot(x,z),n=[x/l,z/l]
    return [lerp(s[i].a[0],s[i].b[0],k)+n[0]*offset,lerp(s[i].a[1],s[i].b[1],k)+n[1]*offset,...n]
  }
  at.total=L
  return at
}
