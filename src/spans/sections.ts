import {mix,type Segment,type RoadNode} from '../geo'
import {Builder,type P,UP} from '../mesh'
import type {Collider} from '../physics'
export type AddCollider=(w:Collider)=>void
export type Section=(d:number,r:number,h:number)=>P

// A mitre through the node, rather than two unrelated rectangles, keeps the
// kerb, parapet and tunnel face joined even on curved interchange ramps.
// Where a side street joins, the deck goes on into the one of its own width.
function normal(s:Segment,n:RoadNode){
  let x=-s.dz,z=s.dx,score=-1
  for(const q of n.links){
    if(q===s||!q.elevated)continue
    const f=(q.a===n)===(s.a===n)?-1:1
    const dot=(s.dx*q.dx+s.dz*q.dz)*f
    const fit=dot-Math.abs(q.road.width-s.road.width)*.02
    if(dot>.72&&fit>score){
      x=(-s.dz-q.dz*f)/(1+dot)
      z=(s.dx+q.dx*f)/(1+dot)
      score=fit
    }
  }
  return [x,z]
}
export function frame(s:Segment):Section{
  const [ax,az]=normal(s,s.a),[bx,bz]=normal(s,s.b)
  return (d,r,h)=>{
    const t=d/s.length
    return [s.a.x+s.dx*d+mix(ax,bx,t)*r,mix(s.ya,s.yb,t)+h,s.a.z+s.dz*d+mix(az,bz,t)*r]
  }
}
export function flat(b:Builder,p:Section,l:number,r:number,h:number,d:number,e:number,col:number,k=0,phase=0){
  if(l<r)[l,r]=[r,l]
  b.quad(p(d,l,h),p(e,l,h),p(e,r,h),p(d,r,h),col,k,[l,d+phase,r,e+phase],1,k===4||k===16||k===17?undefined:UP)
}
export function wall(b:Builder,p:Section,r:number,h:number,v:number,d:number,e:number,col:number,k=0,phase=0,ao=1){
  b.quad(p(d,r,h),p(d,r,v),p(e,r,v),p(e,r,h),col,k,[d+phase,h,e+phase,v],ao)
}
export function beam(b:Builder,p:Section,r:number,w:number,h:number,v:number,d:number,e:number,col:number,k=0){
  wall(b,p,r-w/2,h,v,d,e,col,k,0,.68)
  wall(b,p,r+w/2,h,v,d,e,col,k,0,.68)
  flat(b,p,r-w/2,r+w/2,v,d,e,col,k)
  flat(b,p,r+w/2,r-w/2,h,d,e,col,k)
}
export function barrier(add:AddCollider,id:string,p:Section,r:number,d:number,e:number,thickness:number,h:number,cap?:number){
  const a=p(d,r,0),b=p(e,r,0)
  const y=Math.min(a[1],b[1])-.16,high=Math.max(a[1],b[1])+h
  add({kind:'wall',id,x1:a[0],z1:a[2],x2:b[0],z2:b[2],y,height:Math.max(.62,Math.min(high,cap??Infinity)-y),thickness})
}
export function run(s:Segment,gap:number,fn:(d:number)=>void,offset=0){
  for(let d=Math.ceil((s.along-offset)/gap)*gap-s.along+offset;d<s.length-.00001;d+=gap)fn(d)
}
