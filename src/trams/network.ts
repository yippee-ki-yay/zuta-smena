import {signalAxis} from '../signals'
import {interlock,type Stretch} from './interlock'
import {Buckets,clamp,dist,heading,mix,type XYZ,type XZ,type Roads} from '../geo'

type PathData=[id:number, flags:number, points:number[]]
type Direction=[id:number, ref:string, to:string, paths:number[], stops:[number,number,string][], back:number]
export type Island=[cyrillic:string,yaw:number,length:number,depth:number]
type StopData=[x:number,z:number,label:string,code:string,refs:string[],island?:Island]
export type TramData=[PathData[],Direction[],StopData[]]
export interface RailPoint extends XYZ {d:number}
export interface Edge {a:RailPoint;b:RailPoint;id:number;flags:number;rightA:XZ;rightB:XZ}
export interface Platform extends XZ {label:string;code:string;refs:string[];island?:Island}
export interface Schedule {id:number; ref:string; destination:string; display:number}
export interface Marker {d:number;stop?:string;speed?:number;signal?:number}
export const ada=new Set([144000331,503600613])
export const viaduct=new Map([
  // Relative grade to each rail route. Ramps join the outside ends of the
  // 920 m Ada Bridge and merge at the southern grade-separated junction.
  [404212270,[0,90.25,4.2]],[404212576,[90.25,0,4.2]],
  [503600550,[89,89.85,1.4]],[616117827,[89.85,89,1.4]],
  [593948555,[0,89,.68]],[593948554,[89,0,.68]],
  [390494770,[0,80.15,.11]],[41377498,[80.15,0,.11]],
  [390494769,[80.15,79.8,.07]],[41377499,[79.8,80.15,.07]],
  [390494768,[79.8,78.68,0]],[701715097,[78.68,79.8,0]],
  [701715098,[78.68,0,0]],[806512366,[0,78.68,0]],
  [503609129,[78.68,0,0]],[806512367,[0,78.68,0]],
  [41377500,[0,0,1.82]],[41377501,[0,0,1.82]],
  [392188116,[0,0,1.75]],[41411849,[0,0,1.75]],
  [41311042,[0,0,1.41]],[390494780,[0,0,1.41]]
])
// Grades solved with the decks and streets they cross. The table above is the
// starting point for scripts/spans/levels.mjs.
function height(roads:Roads,p:XZ){
  return roads.land.at(p.x,p.z)+.028
}
const wrap=(s:number,n:number)=>s<0?s+n:s>=n?s-n:s
function at(points:RailPoint[],s:number):XYZ{
  let i=0,j=points.length-1
  while(i+1<j){const m=(i+j)>>1;if(points[m].d>s)j=m;else i=m}
  const a=points[i],b=points[j],u=clamp((s-a.d)/(b.d-a.d||1))
  return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u)}
}
export function buildPath(roads:Roads,id:number,raw:number[]) {
  const points:RailPoint[]=[]
  // Tangents are capped on long straights to keep the tracks centred in
  // their surveyed reservation, including short S bends on triangular wyes.
  const v:XZ[]=[]
  for(let i=0;i<raw.length;i+=2)v.push({x:raw[i]*.01,z:raw[i+1]*.01})
  function emit(x:number,z:number) {
    const d=points.length?dist(points[points.length-1],{x,z}):0
    if(d<.04&&points.length)return
    points.push({x,z,y:height(roads,{x,z}),d:points.length?points[points.length-1].d+d:0})
  }
  emit(v[0].x,v[0].z)
  for(let i=1;i<v.length;i++){
    const a=v[i-1],b=v[i],p=v[i-2]??a,q=v[i+1]??b
    const l=dist(a,b),steps=Math.max(1,Math.ceil(l/3.2))
    const r=Math.min(1,8/(l||1))
    for(let k=1;k<=steps;k++){
      const t=k/steps,curve=(axis:keyof XZ)=>{
        const delta=b[axis]-a[axis],base=a[axis]+t*delta
        const m0=(b[axis]-p[axis])*l/(dist(p,a)+l||1)-delta
        const m1=(q[axis]-a[axis])*l/(dist(b,q)+l||1)-delta
        return base+clamp(r*t*(1-t)*((1-t)*m0-t*m1),-.39,.39)
      }
      emit(curve('x'),curve('z'))
    }
  }
  const profile=viaduct.get(id),solved=roads.land.levels?.trams?.[id]
  if(solved)points.forEach((p,i)=>{p.y=Math.max(p.y,solved[i]/100)})
  else if(profile){
    const a=points[0],b=points[points.length-1]
    for(const p of points){
      const t=p.d/b.d
      p.y=Math.max(p.y,mix(profile[0]||a.y,profile[1]||b.y,t)+profile[2]*Math.sin(Math.PI*t))
    }
  }
  return points
}
export function closest(e:{a:XYZ;b:XYZ},p:XZ){
  const x=e.b.x-e.a.x,z=e.b.z-e.a.z
  return clamp(((p.x-e.a.x)*x+(p.z-e.a.z)*z)/(x*x+z*z||1))
}
const distanceSq=(a:XZ,b:XZ)=> (a.x-b.x)**2+(a.z-b.z)**2
export function railDist(e:Edge,p:XZ){
  const {a,b}=e,t=closest(e,p)
  return (p.x-mix(a.x,b.x,t))**2+(p.z-mix(a.z,b.z,t))**2
}
export class Circuit {
  line:RailPoint[]=[]
  length=0
  events:Marker[]=[]
  changes:number[]=[]
  services:Schedule[]=[]
  /** Where trams on this line and on another track have to take turns. */
  shared:Stretch[]=[]
  constructor(paths:RailPoint[][],pair:Direction[],road:Roads,counter:number){
    for(const [id,ref,dest,ways,stops] of pair){
      const start=this.line.length
      this.changes.push(this.length)
      this.services.push({id,ref,destination:dest,display:counter++})
      for(const w of ways){
        const p=paths[Math.abs(w)-1]
        for(let i=0;i<p.length;i++){
          const {x,y,z}=p[w>0?i:p.length-1-i]
          const last=this.line[this.line.length-1]
          if(last){
            const gap=dist(last,{x,z})
            if(gap<.01)continue
            if(gap>4)throw new Error('Tram route break '+id+' at '+x+', '+z)
            this.length+=gap
          }
          this.line.push({x,y,z,d:this.length})
        }
      }
      for(const [u,v,label] of stops){
        let best=10*10,d=-1
        const p={x:u*.01,z:v*.01}
        for(let i=Math.max(1,start);i<this.line.length;i++){
          const a=this.line[i-1],b=this.line[i]
          if(distanceSq(p,a)>15**2)continue
          const t=closest({a,b},p)
          const q=distanceSq(p,{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)})
          if(q<best){best=q;d=mix(a.d,b.d,t)}
        }
        if(d>=0)this.events.push({d,stop:label})
      }
    }
    const a=this.line[0],b=this.line[this.line.length-1]
    if(dist(a,b)>.1)throw new Error('Tram loop is open '+pair[0][0])
    const stops=this.events.map(m=>m.d)
    this.events=this.events.filter((m,i)=>!stops.some((d,j)=>j<i&&this.separation(d,m.d)<60))
    this.plan(road)
  }
  private plan(roads:Roads) {
    // Ahead-of-vehicle braking marks for lateral acceleration and signals.
    const triggered=new Set<number>()
    for(let i=0;i<this.line.length-1;i+=1){
      const p=this.line[i],a=this.at(p.d-5.5),b=this.at(p.d+5.5)
      const ang=heading(a,b)
      const v=heading(p,b)-heading(a,p)
      const turn=Math.abs(Math.atan2(Math.sin(v),Math.cos(v)))
      if(turn>.041)this.events.push({d:p.d,speed:clamp(Math.sqrt(5.5*1.18/turn),3.6,12.5)})
      for(const s of roads.grid.at(p.x,p.z)){
        if(s.elevated||s.road.idx<2||Math.abs(Math.cos(s.angle-ang))<.76)continue
        const q=Math.cos(s.angle-ang)>0?s.b:s.a
        if(!(q.signal&1)||triggered.has(q.key)||distanceSq(q,p)>28)continue
        if(q.direction&&q.direction!==(q===s.b?1:-1))continue
        triggered.add(q.key)
        const d=wrap(p.d+(q.x-p.x)*Math.sin(ang)-(q.z-p.z)*Math.cos(ang),this.length)
        // A single signal cluster should regulate one approach.
        if(this.events.some(e=>e.signal!==undefined&&this.separation(e.d,d)<26))continue
        this.events.push({d,signal:signalAxis(q,s,ang)})
      }
    }
    this.events.sort((a,b)=>a.d-b.d)
  }
  service(d:number){return this.services[wrap(d,this.length)<this.changes[1]?0:1]}
  separation(a:number,b:number){
    const d=Math.abs(a-b)
    return Math.min(d,this.length-d)
  }
  relative(d:number,from:number){
    return wrap(d-from+this.length/2,this.length)-this.length/2
  }
  at(d:number){return at(this.line,wrap(d,this.length))}
  firstEvent(d:number){
    let a=0,b=this.events.length
    while(a<b){const i=a+b>>1;if(this.events[i].d<d)a=i+1;else b=i}
    return a
  }
}
export interface Occupation {circuit:Circuit;d:number}
export class TramNetwork {
  edges=new Buckets<Edge>(32)
  services:Schedule[]=[]
  loops:Circuit[]=[]
  stops:Platform[]=[]
  private islands=new Buckets<{x:number;z:number;c:number;s:number;half:number;side:number}>(32)
  seeds=new Buckets<Occupation>(128)
  constructor(roads:Roads,raw:TramData){
    const [ways,directions,stops]=raw
    const paths:RailPoint[][]=[]
    for(const [id,flags,raw] of ways){
      if(ada.has(id)){paths.push([]);continue}
      const path=buildPath(roads,id,raw)
      paths.push(path)
      // Shared mitres keep the two running faces continuous around bends.
      const sides=path.map((p,i)=>{
        const a=path[i-1]??p,b=path[i+1]??p
        const h=i?heading(a,p):heading(p,b)
        const k=i<path.length-1?heading(p,b):h
        const scale=1/Math.max(1.38,1+Math.cos(h-k))
        return {x:scale*(Math.cos(h)+Math.cos(k)),z:scale*(Math.sin(h)+Math.sin(k))}
      })
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i]
        this.edges.insert({a,b,id,flags,rightA:sides[i-1],rightB:sides[i]},a.x,a.z,b.x,b.z,6.4)
      }
    }
    for(const r of directions){
      const q=directions.find(x=>x[0]===r[5])!
      if(!q||q[0]<r[0])continue
      const c=new Circuit(paths,[r,q],roads,this.services.length)
      this.loops.push(c)
      this.services.push(...c.services)
      for(let d=0;d<c.length;d+=28){
        const p=c.at(d)
        this.seeds.insert({circuit:c,d},p.x,p.z)
      }
    }
    interlock(this.loops)
    for(const [u,v,label,code,refs,island] of stops){
      const x=u*.01,z=v*.01
      this.stops.push({x,z,label,code,refs,island})
      if(!island)continue
      const [,yaw,len,depth]=island,c=Math.cos(yaw),s=Math.sin(yaw),half=len/2
      this.islands.insert({x,z,c,s,half,side:depth/2},x-half*c,z-half*s,x+half*c,z+half*s,5)
    }
  }
  // Keep generated bus stops, trees and catenary supports off platforms.
  onIsland(x:number,z:number,pad=0){
    for(const a of this.islands.at(x,z)){
      const dx=x-a.x,dz=z-a.z
      if(Math.abs(dx*a.c+dz*a.s)<=a.half+pad&&Math.abs(dz*a.c-dx*a.s)<=a.side+pad)return true
    }
    return false
  }
  near(x:number,z:number,r=1.6,y?:number){
    const p={x,z}
    for(const e of this.edges.at(x,z)){
      if(y!==undefined&&Math.abs(.5*(e.a.y+e.b.y)-y)>2.9)continue
      if(railDist(e,p)<r*r)return true
    }
    return false
  }
}
