import {Buckets,dist,TILE,type XZ} from '../geo'

export const STREET=0,YARD=1,PARTY=2
export type Side=typeof STREET|typeof YARD|typeof PARTY

const within=(x:number,z:number,ring:XZ[])=>{
  let c=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c
  }
  return c
}
type Way=[x:number,z:number,dx:number,dz:number,half:number]
const gapTo=([ax,az,dx,dz,half]:Way,x:number,z:number)=>{
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-ax-t*dx,z-az-t*dz)-half
}
interface House {id:number;ring:XZ[];x1:number;x2:number;z1:number;z2:number}
/** Knows for each wall of a tile whether it looks at a street, a yard or the side of a neighbour. */
export class Plots {
  private houses=new Buckets<House>(24)
  private roads=new Buckets<Way>(32)
  /** Footpaths, alleys and the garden walls built so far. */
  private taken=new Buckets<Way>(16)
  /** Roads as ax, az, bx, bz, width, lanes, class, oneway relative to the origin of the tile. */
  constructor(r:ArrayLike<number>=[],private ox=0,private oz=0){
    for(let i=0;i<r.length;i+=8){
      const x=r[i]+ox,z=r[i+1]+oz,u=r[i+2]+ox,v=r[i+3]+oz,half=r[i+4]/2
      // Every wall within reach of the kerb finds the road in its own cell.
      this.roads.insert([x,z,u-x,v-z,half],x,z,u,v,half+24)
    }
  }
  /** Driveways laid so far, from a gate to the house: ax, az, bx, bz, width. */
  readonly drives:number[][]=[]
  add(id:number,ring:XZ[]){
    const xs=ring.map(p=>p.x),zs=ring.map(p=>p.z)
    const h={id,ring,x1:Math.min(...xs),x2:Math.max(...xs),z1:Math.min(...zs),z2:Math.max(...zs)}
    this.houses.insert(h,h.x1,h.z1,h.x2,h.z2)
  }
  /** Keeps a strip free of garden walls. */
  reserve(ax:number,az:number,bx:number,bz:number,half:number){this.taken.insert([ax,az,bx-ax,bz-az,half],ax,az,bx,bz,half+1)}
  /** Room for a garden wall. Gardens end at the seam, for the next tile cannot see them. */
  open({x,z}:XZ){
    const u=x-this.ox,v=z-this.oz
    return u>.2&&v>.2&&u<TILE-.2&&v<TILE-.2&&!this.covered(x,z,-1)&&this.roadway(x,z)>2.2&&!this.taken.at(x,z).some(w=>gapTo(w,x,z)<.4)
  }
  covered(x:number,z:number,except:number){
    return this.houses.at(x,z).some(h=>h.id!==except&&x>h.x1&&x<h.x2&&z>h.z1&&z<h.z2&&within(x,z,h.ring))
  }
  /** Distance to the nearest edge of a carriageway. */
  roadway(x:number,z:number){
    let best=Infinity
    for(const w of this.roads.at(x,z))best=Math.min(best,gapTo(w,x,z))
    return best
  }
  clearOfWays(x:number,z:number,margin:number){
    return this.roadway(x,z)>margin&&!this.taken.at(x,z).some(w=>gapTo(w,x,z)<margin)
  }
  /** Metres from a wall to the kerb it looks at, or nothing within 24 m. */
  kerb(a:XZ,b:XZ,id:number):number|undefined{
    const l=dist(a,b),nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l,mx=(a.x+b.x)/2,mz=(a.z+b.z)/2
    let best:number|undefined
    for(const [rx,rz,dx,dz,half] of this.roads.at(mx,mz)){
      const ax=rx-mx,az=rz-mz
      const t=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz||1)))
      const x=ax+t*dx,z=az+t*dz,d=Math.hypot(x,z),out=x*nx+z*nz
      if(out<d*.7||d-half>24)continue
      const gap=Math.max(0,d-half)
      if(best===undefined||gap<best)best=gap
    }
    if(best!==undefined)for(const k of [.3,.7])if(this.covered(mx+nx*best*k,mz+nz*best*k,id))return
    return best
  }
  sides(id:number,ring:XZ[]):Side[]{
    return ring.map((a,i)=>{
      const b=ring[(i+1)%ring.length],l=dist(a,b)
      if(l<.6)return YARD
      const nx=(b.z-a.z)/l*.8,nz=-(b.x-a.x)/l*.8
      let hidden=0
      for(const t of [.15,.5,.85])hidden+=+this.covered(a.x+(b.x-a.x)*t+nx,a.z+(b.z-a.z)*t+nz,id)
      if(hidden>1)return PARTY
      return this.kerb(a,b,id)===undefined?YARD:STREET
    })
  }
}

/** Moves every side of a closed outline inwards by its own distance. Fails where a side would vanish. */
export function inset(ring:XZ[],by:(i:number)=>number):XZ[]|undefined{
  const n=ring.length,lines=ring.map((a,i)=>{
    const b=ring[(i+1)%n],l=dist(a,b)||1,u=(b.x-a.x)/l,v=(b.z-a.z)/l,d=by(i)
    return {x:a.x-v*d,z:a.z+u*d,u,v,d}
  })
  const out=lines.map((q,i)=>{
    const p=lines[(i+n-1)%n],k=p.u*q.v-p.v*q.u
    // Nearly straight joints slide along the normal.
    if(Math.abs(k)<.08)return {x:ring[i].x-q.v*Math.max(p.d,q.d),z:ring[i].z+q.u*Math.max(p.d,q.d)}
    const t=((q.x-p.x)*q.v-(q.z-p.z)*q.u)/k
    return {x:p.x+p.u*t,z:p.z+p.v*t}
  })
  for(let i=0;i<n;i++){
    const a=out[i],b=out[(i+1)%n],q=lines[i]
    if((b.x-a.x)*q.u+(b.z-a.z)*q.v<Math.min(.35,.5*dist(ring[i],ring[(i+1)%n]))||dist(a,ring[i])>9)return
  }
  return out
}

export interface Rounded {ring:XZ[];sides:Side[];arc:number;steps:number;length:number;centre:XZ;move:(edge:number,offset:number)=>[number,number]}
/** Replaces the sharpest open corner between two streets with an arc. The
 * edges of shops and doors move with the walls they belong to. */
export function rounded(ring:XZ[],sides:Side[],radius:number):Rounded|undefined{
  const n=ring.length
  let best=-1,score=0
  for(let i=0;i<n;i++){
    const h=(i+n-1)%n,j=(i+1)%n
    if(sides[h]!==STREET||sides[i]!==STREET)continue
    const a=ring[h],p=ring[i],b=ring[j],la=dist(a,p),lb=dist(p,b)
    const turn=((p.x-a.x)*(b.z-p.z)-(p.z-a.z)*(b.x-p.x))/(la*lb),along=((p.x-a.x)*(b.x-p.x)+(p.z-a.z)*(b.z-p.z))/(la*lb)
    if(turn<.75||Math.abs(along)>.66)continue
    const short=Math.min(la,lb)
    if(short>radius*1.4+3&&short>score){score=short;best=i}
  }
  if(best<0)return
  const i=best,h=(i+n-1)%n,j=(i+1)%n,a=ring[h],p=ring[i],b=ring[j],la=dist(a,p),lb=dist(p,b)
  const u=(p.x-a.x)/la,v=(p.z-a.z)/la,s=(b.x-p.x)/lb,t=(b.z-p.z)/lb,turn=Math.atan2(u*t-v*s,u*s+v*t)
  const cut=radius*Math.tan(turn/2),steps=5,cx=p.x-u*cut-v*radius,cz=p.z-v*cut+u*radius
  const arc=Array.from({length:steps+1},(_,k)=>{
    const w=turn*k/steps,c=Math.cos(w),q=Math.sin(w)
    // Start at the point of tangency and turn about the centre of the arc.
    return {x:cx+(v*c+u*q)*radius,z:cz+(v*q-u*c)*radius}
  })
  const move=(edge:number,offset:number):[number,number]=>{
    if(edge===h)return [edge<i?edge:edge+steps,Math.min(970,offset*la/(la-cut))]
    if(edge===i)return [edge+steps,Math.max(30,(offset*lb-cut*1000)/(lb-cut))]
    return [edge<i?edge:edge+steps,offset]
  }
  return {ring:[...ring.slice(0,i),...arc,...ring.slice(i+1)],sides:[...sides.slice(0,i),...Array<Side>(steps).fill(STREET),...sides.slice(i)],
    arc:i,steps,length:radius*turn,centre:{x:cx,z:cz},move}
}
