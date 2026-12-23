import {ground as worldHeight} from './ground.mjs'
import {sin,cos,tau,lerp} from './kit.mjs'

// The site drops roughly two metres along the long fountain. Sample the
// same bilinear heightfield as Heights.at so the planting follows the paths.
const ground=worldHeight
export function landscape(m,x,z,build){
  const h=ground(x,z)
  const y=(u,v)=>ground(u,v)-h+.036
  m.at(-x,0,-z,0,()=>build(y))
}
const green=0x476332, boxwood=0x2f4b32, leaf=0x58783b, scarlet=0xce352a, yellow=0xfcd543
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const point=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)]
const row=(a,t)=>{
  const f=t*(a.length-1),k=Math.min(a.length-2,Math.floor(f))
  return point(a[k],a[k+1],f-k)
}
// Three faces per clump. At street level the small variations catch the
// sunlight differently. Far views retain the larger colour patterns.
export function bloom(m,x,y,z,c,r=.127){
  r*=.67+m.random()*.57
  const t=tau*m.random(),p=[x,y+r*.67,z]
  const pt=a=>[x+r*sin(a),y,z+r*cos(a)]
  const a=pt(t),b=pt(t+tau/3),d=pt(t-tau/3)
  const col=m.shade(c,.18)
  m.tri(col,a,b,p)
  m.tri(col,b,d,p)
  m.tri(col,d,a,p)
}
export function border(m,y,a,b,formal=false){
  // The profile goes from one edge of the hedge to the other. Corner
  // returns remain mitred where the adjacent OSM line segments turn.
  const detail=m.near
  const profile=!detail?[
    [0,-.1,boxwood],[0,.23,formal?0x476332:0x9b412f],[1,.23,boxwood],[1,-.1],
  ]:formal?[
    [0,-.07,boxwood],[0,.3,green],[.05,.39,leaf],[.24,.39,green],
    [.29,.23,0x843728],[.71,.23,boxwood],[.76,.39,leaf],[.95,.39,green],[1,.3,boxwood],[1,-.07],
  ]:[
    [0,-.07,boxwood],[0,.19,green],[.04,.256,0xad9d3b],[.23,.253,green],
    [.26,.14,0x773728],[.74,.14,green],[.77,.253,0xad9d3b],[.96,.256,green],[1,.19,boxwood],[1,-.07],
  ]
  const section=(a,b)=>profile.map(([t,h])=>{
    const [x,z]=point(a,b,t)
    return [x,y(x,z)+h,z]
  })
  const n=Math.max(a.length,b.length)-1
  let A=a[0],B=b[0],prev=section(A,B)
  for(let i=0;i<n;i++){
    const C=row(a,(i+1)/n),D=row(b,(i+1)/n)
    const len=(dist(A,C)+dist(B,D))*.5
    const flip=(C[1]-A[1])*(B[0]-A[0])<(C[0]-A[0])*(B[1]-A[1])
    const steps=Math.max(1,Math.ceil(len/(detail?1.1:4)))
    for(let j=1;j<=steps;j++){
      const next=section(point(A,C,j/steps),point(B,D,j/steps))
      for(let k=0;k<prev.length-1;k++){
        const p=[prev[k],next[k],next[k+1],prev[k+1]]
        m.face(m.shade(profile[k][2],.055),...(flip?p.reverse():p))
      }
      if((i===0&&j===1||i===n-1&&j===steps)&&a[0]!==a.at(-1)){
        const pts=i?next:prev
        for(let k=1;k<pts.length-1;k++){
          const p=[pts[0],pts[k],pts[k+1]]
          m.tri(green,...((i===0)===flip?p.reverse():p))
        }
      }
      prev=next
    }
    if(detail){
      const rows=formal?[[.48,.214,scarlet,.16,.19]]:[
        [.13,.235,yellow,.18,.12],[.37,.134,scarlet,.195,.175],[.61,.128,0xc6232b,.195,.153],[.87,.235,yellow,.18,.114],
      ]
      for(const [cross,h,c,r,w] of rows){
        const q=point(A,B,cross),s=point(C,D,cross),cnt=Math.ceil(dist(q,s)/.267)
        for(let j=0;j<cnt;j++){
          const t=(j+.2+.6*m.random())/cnt
          const [x,z]=point(point(A,C,t),point(B,D,t),cross+(m.random()-.5)*w)
          bloom(m,x,y(x,z)+h+m.random()*.037,z,c,r)
        }
      }
    }
    A=C;B=D
  }
}
export function bouquet(m,y,x,z,r,main=false){
  const n=m.near?48:24,base=main?.23:.34
  const profile=[
    [0,base+.053,0xb2262c],[.34,base+.045,main?0xb29b32:0x753234],
    [.868,base,green],[.9,base+.063,leaf],[.965,base+.068,green],[1,base-.035,boxwood],[1,-.12],
  ]
  const section=a=>profile.map(([t,h])=>{
    const u=x+r*t*cos(a),v=z+r*t*sin(a)
    return [u,y(u,v)+h,v]
  })
  let prev=section(0)
  for(let i=1;i<=n;i++){
    const next=section(tau*i/n)
    for(let k=0;k<prev.length-1;k++)m.face(m.shade(profile[k][2]),prev[k],next[k],next[k+1],prev[k+1])
    prev=next
  }
  if(!m.near)return
  const count=Math.ceil(r*r*52)
  // A golden-angle distribution keeps the spacing regular without rows.
  for(let i=0;i<count;i++){
    const q=Math.sqrt(i/count)*.872,a=i*2.399963+(.5-m.random())*.024
    const u=x+r*q*cos(a),v=z+r*q*sin(a)
    const color=main&&q>.34?(Math.abs(sin(3*a+.38))<.094?green:yellow):scarlet
    bloom(m,u,y(u,v)+base+.033-q*.038+.047*m.random(),v,color,.17)
  }
}
// Inset each side along its normal. Scaling about a centroid would take
// the pool outside the rim at the deep re-entrant corners of the park basin.
function copingEdge(p,d){
  const n=p.length
  let area=0
  const normals=p.map(([x,z],i)=>{
    const [u,v]=p[(i+1)%n]
    area+=x*v-z*u
    const len=Math.hypot(u-x,v-z)
    return [(z-v)/len,(u-x)/len]
  })
  return p.map(([x,z],i)=>{
    const [a,b]=normals[(i+n-1)%n],[c,e]=normals[i]
    const t=Math.sign(area)*d/(1+a*c+b*e)
    return [x+t*(a+c),z+t*(b+e)]
  })
}
export function pool(m,y,outline,rough=false){
  const level=Math.max(...outline.map(p=>y(...p)))+(rough?.123:.182)
  const offset=rough?.339:.372
  const inner=copingEdge(outline,offset)
  const rim=rough?0xaaa398:0xb5ada5
  const coping=level+(rough?.115:.172)
  m.plan(0x827b70,outline,level-1.21,level-.055,0x687a72)
  m.plan(rim,outline,level-.059,coping,0xbcb2a5,[inner])
  m.reflect(()=>m.plan(rough?0x558982:0x4a9eaa,inner,level-.072,level))
  if(m.near){
    const out=copingEdge(outline,-.034),inside=copingEdge(outline,offset+.021)
    for(let i=0;i<out.length;i++){
      const A=inside[i],B=inside[(i+1)%out.length],C=out[i],D=out[(i+1)%out.length]
      const steps=Math.ceil(dist(C,D)/(rough?.41:1.08))
      for(let j=0;j<steps;j++){
        const a=(j+.013)/steps,b=(j+.987)/steps
        const slab=[point(A,B,a),point(A,B,b),point(C,D,b),point(C,D,a)]
        m.plan(0x998f81,slab,coping-.084,coping+.052+m.random()*(rough?.044:.012),m.shade(0xccc3af,rough?.145:.055))
      }
    }
  }
  return level
}
export function foam(m,x,y,z,r){
  m.reflect(()=>{
    m.lathe(0xd3eff1,x,y,z,[[r*.64,.012],[r*.78,.034],[r*.92,.012]],10)
    m.lathe(0x90d1d6,x,y,z,[[r*1.24,.006],[r*1.37,.017],[r*1.57,.006]],12)
  })
}

