// Coordinates in metres. Local façades look towards positive Z.
// A positive plan rotation turns local +X towards +Z when looking down at the map.
import { Vector3 as V, ShapeUtils, Vector2 } from 'three'

export const pi = Math.PI, tau = 2*pi, rad = pi/180
export const { sin, cos, abs, floor, round, pow, sqrt, atan2 } = Math
export const lerp = (a,b,t) => a+(b-a)*t
export const mix = (a,b,t) => ([16,8,0].reduce((c,i) => c | round(lerp((a>>i)&255, (b>>i)&255,t))<<i,0))
export const tint = (a,t) => mix(a,t<1?0:0xffffff,t<1?1-t:t-1)
export const v = a => new V(...a)
export const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const between = (a,b,t) => [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
export const ring = (n,fx) => Array.from({length:n},(_,i)=>fx(tau*i/n,i))
export function range(n,a,b,fx) {
  for (let i=0;i<n;i++) fx(lerp(a,b,n>1?i/(n-1):.5),i)
}
// Surfaces with an image in public/textures/finish, in the order of runtime.ts.
export const finishes=['sheet','canvas','boards','asphalt','slabs','foliage','shelves','tiles','flowers','fruit']
export class MeshBook {
  constructor(near) {
    this.near=near
    this.pos=[0,0,0]
    this.yaw=0
    this.c=1; this.s=0
    this.buckets=Array.from({length:10+finishes.length},()=>[])
    this.kind=0
    // Direction of paving and boards on level surfaces, in radians.
    this.grain=0
    this.seed=374
  }
  random(){
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return this.seed/4294967296
  }
  shade(col,amount=.04){
    return tint(col,1+amount*(2*this.random()-1))
  }
  reflect(fn){
    const saved=this.kind
    this.kind=1
    fn()
    this.kind=saved
  }
  lit(fn){
    this.dressed(fn,8)
  }
  dressed(fn,style=2){
    const saved=this.kind
    this.kind=style
    fn()
    this.kind=saved
  }
  finish(name,fn){
    const kind=finishes.indexOf(name)
    if(kind<0)throw Error('Unknown finish '+name)
    this.dressed(fn,10+kind)
  }
  here([x,y,z]) {
    return [this.pos[0]+this.c*x-this.s*z,this.pos[1]+y,this.pos[2]+this.s*x+this.c*z]
  }
  direct([x,y,z]) {
    return [this.c*x-this.s*z,y,this.s*x+this.c*z]
  }
  at(x,y,z,angle,fn){
    const pos=this.pos, yaw=this.yaw,c=this.c,s=this.s
    this.pos=this.here([x,y,z]); this.yaw+=angle
    this.c=cos(this.yaw); this.s=sin(this.yaw)
    fn()
    this.pos=pos; this.yaw=yaw; this.c=c; this.s=s
  }
  radial(n,r,y,fn,phase=0){
    for(let i=0;i<n;i++) {
      const a=tau*i/n+phase
      this.at(sin(a)*r,y,cos(a)*r,-a,()=>fn(i,a))
    }
  }
  // Geometry is wound toward the visible side. Optional smooth normals allow
  // seamless cylindrical stonework while retaining sharp architectural corners.
  tri(col,a,b,c,na,nb,nc) {
    // Leaves are mapped facet by facet, so clipped shrubs show no streaks.
    if(!na||this.kind===10+finishes.indexOf('foliage')){
      const u=v(b).sub(v(a)), n=u.cross(v(c).sub(v(a)))
      if(n.lengthSq()<1e-15)return
      na=nb=nc=n.normalize().toArray()
    }
    this.buckets[this.kind].push([col,this.here(a),this.here(b),this.here(c),this.direct(na),this.direct(nb),this.direct(nc)])
  }
  face(col,a,b,c,d,na,nb,nc,nd) {
    this.tri(col,a,b,c,na,nb,nc)
    this.tri(col,a,c,d,na,nc,nd)
  }
  wall(col,x,y,z,w,h,cols=1,rows=1) {
    const dw=w/cols,dh=h/rows
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const a=x-w/2+i*dw,b=y-h/2+j*dh
      this.face(col,[a,b,z],[a+dw,b,z],[a+dw,b+dh,z],[a,b+dh,z])
    }
  }
  box(col,x,y,z,w,h,d,skip='') {
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,f=z+d/2,k=z-d/2
    const a=[l,b,f],j=[r,b,f],c=[r,t,f],e=[l,t,f]
    const A=[l,b,k],J=[r,b,k],C=[r,t,k],E=[l,t,k]
    if(!skip.includes('f'))this.face(col,a,j,c,e)
    if(!skip.includes('b'))this.face(col,J,A,E,C)
    if(!skip.includes('r'))this.face(col,j,J,C,c)
    if(!skip.includes('l'))this.face(col,A,a,e,E)
    if(!skip.includes('t'))this.face(col,e,c,C,E)
    if(!skip.includes('d'))this.face(col,A,J,j,a)
  }
  // Surface of revolution. Profile runs from bottom to top; a change in
  // radius at constant Y generates a clean flat moulding or ledge.
  lathe(col,x,y,z,profile,n=24,phase=0,smooth=true) {
    const pt=([r,h],a)=>[x+sin(a)*r,y+h,z+cos(a)*r]
    const normal=([r,h],[R,H],a)=>new V((H-h)*sin(a),r-R,(H-h)*cos(a)).normalize().toArray()
    for(let j=1;j<profile.length;j++){
      const p=profile[j-1],q=profile[j]
      for(let i=0;i<n;i++){
        const a=tau*i/n+phase,b=tau*(i+1)/n+phase
        const m=smooth?normal(p,q,a):undefined,g=smooth?normal(p,q,b):undefined
        if(p[0]>0)this.tri(col,pt(p,a),pt(p,b),pt(q,b),m,g,g)
        if(q[0]>0)this.tri(col,pt(p,a),pt(q,b),pt(q,a),m,g,m)
      }
    }
  }
  drum(col,x,y,z,r,h,n=20,rt=r,phase=0,smooth=n>12) {
    this.lathe(col,x,y,z,[[0,-h/2],[r,-h/2],[rt,h/2],[0,h/2]],n,phase,smooth)
  }
  // Tapered tube with circular or faceted cross-section between arbitrary points.
  rod(col,a,b,r,n=7,rt=r,caps=false) {
    const d=v(b).sub(v(a)).normalize(), u=new V(abs(d.x)>.8?0:1,abs(d.x)>.8?1:0,0).cross(d).normalize(),w=d.clone().cross(u)
    const dir=t=>u.clone().multiplyScalar(cos(t)).addScaledVector(w,sin(t)).toArray()
    const pt=(p,f,R)=>add(p,f.map(k=>k*R))
    for(let i=0;i<n;i++){
      const f=dir(tau*i/n),g=dir(tau*(i+1)/n)
      const aa=pt(a,f,r),bb=pt(a,g,r),cc=pt(b,g,rt),dd=pt(b,f,rt)
      if(n>=7)this.face(col,aa,bb,cc,dd,f,g,g,f)
      else this.face(col,aa,bb,cc,dd)
      if(caps){this.tri(col,a,bb,aa);this.tri(col,b,dd,cc)}
    }
  }
  ball(col,x,y,z,rx,ry=rx,rz=rx,n=10,l=6,tilt=0,roll=0){
    const rotate=([X,Y,Z])=>{
      const Y1=Y*cos(tilt)-Z*sin(tilt), Z1=Y*sin(tilt)+Z*cos(tilt)
      return [X*cos(roll)-Y1*sin(roll),X*sin(roll)+Y1*cos(roll),Z1]
    }
    const sample=(i,j)=>{
      const a=tau*i/n,t=pi*(j/l-.5),fx=sin(a)*cos(t),fy=sin(t),fz=cos(a)*cos(t)
      return [add([x,y,z],rotate([fx*rx,fy*ry,fz*rz])),rotate(new V(fx/rx,fy/ry,fz/rz).normalize().toArray())]
    }
    for(let i=0;i<n;i++)for(let j=0;j<l;j++){
      const [a,m]=sample(i,j),[b,g]=sample(i+1,j),[c,k]=sample(i+1,j+1),[d,h]=sample(i,j+1)
      if(j>0)this.tri(col,a,b,c,m,g,k)
      if(j<l-1)this.tri(col,a,c,d,m,k,h)
    }
  }
  // Closed plan extrusion. The order of the original OSM ring is arbitrary.
  plan(col,points,b,t,roof=col,holes=[]) {
    const p=points.map(([x,z])=>new Vector2(x,z))
    if(ShapeUtils.isClockWise(p))p.reverse()
    const inner=holes.map(loop=>loop.map(([x,z])=>new Vector2(x,z)))
    for(const hole of inner)if(!ShapeUtils.isClockWise(hole))hole.reverse()
    const all=p.concat(...inner)
    for(const [a,c,d] of ShapeUtils.triangulateShape(p,inner)){
      const top=i=>[all[i].x,t,all[i].y]
      this.tri(roof,top(a),top(d),top(c))
    }
    for(const loop of [p,...inner])for(let i=0;i<loop.length;i++){
      const a=loop[i],q=loop[(i+1)%loop.length]
      this.face(col,[q.x,b,q.y],[a.x,b,a.y],[a.x,t,a.y],[q.x,t,q.y])
    }
  }
  archFill(col,x,y,z,rx,ry=rx,n=14,lower=0) {
    const pt=t=>[x+rx*cos(t),y+ry*sin(t),z]
    for(let i=0;i<n;i++)this.tri(col,[x,y,z],pt(pi*i/n),pt(pi*(i+1)/n))
    if(lower>0)this.wall(col,x,y-lower/2,z,rx*2,lower)
  }
  arch(col,x,y,z,rx,ry,w,d,n=14,lower=0,from=0,to=pi) {
    const pt=(t,h,k)=>[x+(rx+h)*cos(t),y+(ry+h)*sin(t),z-k]
    for(let i=0;i<n;i++){
      const a=lerp(from,to,i/n),b=lerp(from,to,(i+1)/n)
      this.face(col,pt(a,0,0),pt(a,w,0),pt(b,w,0),pt(b,0,0))
      if(d>0){
        this.face(col,pt(a,w,d),pt(b,w,d),pt(b,w,0),pt(a,w,0))
        this.face(col,pt(b,0,d),pt(a,0,d),pt(a,0,0),pt(b,0,0))
      }
    }
    if(lower)for(const s of [-1,1]) this.box(col,x+s*(rx+w/2),y-lower/2,z-d/2,w,lower,d,'btd')
  }
  // Front-facing pediment with sloping trim, rear cap and an optional roof.
  gable(col,x,y,z,w,h,d,roof=col) {
    const a=[x-w/2,y,z],b=[x+w/2,y,z],c=[x,y+h,z]
    const a1=add(a,[0,0,-d]),b1=add(b,[0,0,-d]),c1=add(c,[0,0,-d])
    this.tri(col,a,b,c)
    this.tri(col,b1,a1,c1)
    this.face(roof,c,b,b1,c1);this.face(roof,a,c,c1,a1)
  }
}
