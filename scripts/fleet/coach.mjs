// Small workshop primitives shared by the G 63 and the Golf II.
// All points are metres in the fleet's +X right, -Z forward convention.
import {PI,v,dx,dy,dz,signs,white,MATTE,BODY,STEEL} from './kit.mjs'
const {min,max,sin,cos}=Math
const tau=PI*2,chrome='d8dadb',alloy='a7abb0'

// Rounded profiles seen from each panel's outside. Rings all use the
// same vertex count so a painted corner stays continuous through a bevel.
function rounded(halfW,halfH,r,n){
  const pts=[]
  for(let k=0;k<4;k++){
    const x=(halfW-r)*(k===0||k===3?1:-1),y=(halfH-r)*(k<2?1:-1)
    for(let j=0;j<=n;j++){
      const a=(k+j/n)*PI*.5
      pts.push([x+r*cos(a),y+r*sin(a)])
    }
  }
  return pts
}

function panel(m,origin,right,up,normal){
  const at=(x,y,z=0)=>origin.clone().addScaledVector(right,x).addScaledVector(up,y).addScaledVector(normal,z)
  function patch(x,y,z,w,h,color,kind=MATTE){
    m.quad(at(x-w/2,y-h/2,z),at(x+w/2,y-h/2,z),at(x+w/2,y+h/2,z),at(x-w/2,y+h/2,z),color,normal,kind)
  }
  function face(x,y,z,w,h,r,color,kind=MATTE,n=2){
    if(r<=0)return patch(x,y,z,w,h,color,kind)
    const pts=rounded(w/2,h/2,min(r,w/2,h/2),n)
    const center=m.vertex(at(x,y,z),color,kind,.5,.5)
    const ids=pts.map(([u,t])=>m.vertex(at(x+u,y+t,z),color,kind,.5+u/w,.5+t/h))
    for(let i=0;i<ids.length;i++)m.tri(center,ids[i],ids[(i+1)%ids.length],normal)
  }
  function rim(x,y,z,w,h,r,inset,depth,color,kind=MATTE,n=2){
    const a=rounded(w/2,h/2,r,n)
    const b=rounded(w/2-inset,h/2-inset,max(.001,r-inset),n)
    m.grid(a.length,1,(_u,t,i)=>{
      const [du,dv]=(t?b:a)[i%a.length]
      return at(x+du,y+dv,z+t*depth)
    },color,(_u,_t,i)=>{
      const [u,t]=a[i%a.length]
      return normal.clone().multiplyScalar(inset).addScaledVector(right,u*depth).addScaledVector(up,t*depth)
    },kind)
  }
  function lathe(x,y,profile,count,color,kind=MATTE){
    m.grid(count,profile.length-1,(u,_t,_i,j)=>{
      const [r,d]=profile[j]
      return at(x+r*cos(u*tau),y+r*sin(u*tau),d)
    },color,(u,_t,_i,j)=>{
      const [r0,z0]=profile[j-1],[r1,z1]=profile[j]
      return normal.clone().multiplyScalar(r0-r1)
        .addScaledVector(right,cos(u*tau)*(z1-z0)).addScaledVector(up,sin(u*tau)*(z1-z0))
    },kind)
  }
  function disc(x,y,z,r,count,color,kind=MATTE,depth=0){
    const center=m.vertex(at(x,y,z+depth),color,kind,.5,.5)
    const ring=Array.from({length:count},(_,i)=>{
      const u=cos(tau*i/count),t=sin(tau*i/count)
      return m.vertex(at(x+u*r,y+t*r,z),color,kind,.5+.5*u,.5+.5*t)
    })
    for(let j=0;j<count;j++)m.tri(center,ring[j],ring[(j+1)%count],normal)
  }
  function star(x,y,z,r,count){
    const fine=count>15
    disc(x,y,z,r,count,'101419',STEEL,r*.036)
    lathe(x,y,[[r,z],[r*.935,z+r*.062],[r*.854,z+r*.056]],count,chrome,STEEL)
    for(let i=0;i<3;i++){
      const a=PI*.5+tau*i/3
      const point=(angle,l,h)=>at(x+r*l*cos(angle),y+r*l*sin(angle),z+r*h)
      const start=m.vertex(point(a,0,.159),chrome,STEEL)
      const tip=m.vertex(point(a,.915,.067),white,STEEL)
      const p=m.vertex(point(a+PI/3,.147,.044),alloy,STEEL)
      const q=m.vertex(point(a-PI/3,.147,.044),alloy,STEEL)
      m.tri(start,tip,p,normal)
      m.tri(start,q,tip,normal)
    }
    if(fine)lathe(x,y,[[r*1.032,z-r*.018],[r,z+r*.05]],count,alloy,STEEL)
  }
  return {at,patch,face,rim,lathe,disc,star}
}

const front=(m,z)=>panel(m,v(0,0,z),dx(-1),dy(),dz(-1))
const back=(m,z)=>panel(m,v(0,0,z),dx(),dy(),dz())
const sidePanel=(m,x,s)=>panel(m,v(x,0,0),dz(-s),dy(),dx(s))
const topPanel=(m,y)=>panel(m,v(0,y,0),dx(),dz(-1),dy())

// A stack of transverse sections. Keep flat panel normals separate from
// the edge radii. The roof, sill end caps and bumpers use the same loft.
function hull(m,rows,n,color=white,kind=BODY,cap=true,bottom=false){
  const rings=rows.map(([y,w,a,b,r])=>rounded(w,(b-a)*.5,r,n).map(([x,z])=>v(x,y,z+(a+b)/2)))
  const size=rings[0].length
  for(let j=1;j<rows.length;j++){
    const low=rings[j-1],high=rings[j]
    for(let i=0;i<size;i++){
      const k=(i+1)%size
      const p=low[i],q=low[k]
      const normal=v(q.z-p.z,0,p.x-q.x)
      m.quad(p,q,high[k],high[i],color,normal,kind)
    }
  }
  for(const s of signs){
    if(s===1?!cap:!bottom)continue
    const row=s===1?rings.at(-1):rings[0]
    const center=m.vertex(v(0,row[0].y,(row[0].z+row[size/2].z)*.5),color,kind)
    const ids=row.map(p=>m.vertex(p,color,kind))
    for(let i=0;i<size;i++)m.tri(center,ids[i],ids[(i+1)%size],dy(s))
  }
}

export {panel,front,back,sidePanel,topPanel,hull}
