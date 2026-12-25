import {cab} from '../cars/shape'
import {clamp} from '../geo'
import * as T from 'three'

const V=T.Vector3
// A little clear of the bumpers and doors of the car, in cabin metres.
const box=()=>({front:-2.244+cab.nose,back:2.239+cab.tail,side:1.183+cab.wider/2})
const {abs,hypot}=Math
const distance=(a:T.Vector3,b:T.Vector3)=>hypot(a.x-b.x,a.z-b.z)

// Intersect a segment with the expanded body of the car in its local frame.
// A path may follow one of the boundary lines but cannot cross the interior.
function blocked(a:T.Vector3,b:T.Vector3){
  const {front,back,side}=box()
  let u=0,v=1
  for(const [k,low,high] of [['x',-side+.01,side-.01],['z',front+.01,back-.01]] as const){
    const d=b[k]-a[k]
    if(abs(d)<.00001){
      if(a[k]<low||a[k]>high)return false
      continue
    }
    const entry=(low-a[k])/d,exit=(high-a[k])/d
    u=Math.max(u,Math.min(entry,exit))
    v=Math.min(v,Math.max(entry,exit))
    if(u>=v)return false
  }
  return true
}

export function outsideCab(q:T.Vector3){
  const {front,back,side}=box()
  if(abs(q.x)>=side||q.z<=front||q.z>=back)return q
  const d=side-abs(q.x)
  if(q.z-front<d)q.z=front
  else if(back-q.z<d)q.z=back
  else q.x=q.x<0?-side:side
  return q
}

/** Shortest collision-free route between rider and door. Handles a car
 * stopped well short of the mark or facing the opposite direction. */
export class CabPath{
  private points:T.Vector3[]=[]
  length=0
  constructor(from:T.Vector3,to:T.Vector3){
    const {front,back,side}=box()
    const p=[outsideCab(from.clone()),outsideCab(to.clone()),
      new V(side,0,back),new V(side,0,front),new V(-side,0,back),new V(-side,0,front)]
    const cost=[0,Infinity,Infinity,Infinity,Infinity,Infinity]
    const prev=p.map(()=>-1),known=new Set<number>()
    for(let i=0;i<p.length;i++){
      let k=-1
      for(let j=0;j<p.length;j++)if(!known.has(j)&&(k<0||cost[j]<cost[k]))k=j
      if(k===1)break
      known.add(k)
      for(let j=0;j<p.length;j++){
        if(known.has(j)||blocked(p[k],p[j]))continue
        const d=cost[k]+distance(p[j],p[k])
        if(d<cost[j]){cost[j]=d;prev[j]=k}
      }
    }
    if(!Number.isFinite(cost[1])){cost[1]=distance(p[0],p[1]);prev[1]=0}
    for(let i=1;i!==-1;i=prev[i])this.points.unshift(p[i])
    this.length=cost[1]
  }
  continueTo(end:T.Vector3){
    const next=new CabPath(this.points[this.points.length-1],end)
    this.points.push(...next.points.slice(1))
    this.length+=next.length
  }
  point(d:number){
    for(let i=1;i<this.points.length;i++){
      const a=this.points[i-1],b=this.points[i],l=distance(a,b)
      if(d<=l)return a.clone().lerp(b,clamp(d/Math.max(.001,l)))
      d-=l
    }
    return this.points[this.points.length-1].clone()
  }
  yaw(d:number){
    const a=this.point(d-.267),b=this.point(d+.313)
    return Math.atan2(a.x-b.x,a.z-b.z)
  }
}

