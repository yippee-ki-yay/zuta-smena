import {signalAxis} from '../signals'
import {apron} from '../apron'
import {widened} from '../kerbs'
import {customGarden} from '../landmarks/streets'
import {footway} from '../city-trees/rows'
import {plazaBeds} from '../gardens'
import {underDeck} from '../motorway/crossings'
import type { Block, City } from '../city'
import { Buckets, clamp, d2Seg, delta, onSeg, tileAt, type Segment, type XZ } from '../geo'
import type { Collider } from '../physics'

export type PathKind='footway'|'sidewalk'|'zebra'
export interface Path extends XZ {
  dx:number; dz:number; length:number; heading:number
  kind:PathKind; signal?:number
}

export function along(p:Path,x:number,z:number){
  return (x-p.x)*p.dx+(z-p.z)*p.dz
}
export function offset(p:Path,x:number,z:number){
  return (z-p.z)*p.dx-(x-p.x)*p.dz
}
function path(x:number,z:number,dx:number,dz:number,length:number,kind:PathKind,signal?:number):Path {
  return {x,z,dx,dz,length,kind,signal,heading:Math.atan2(dx,-dz)}
}
export function onPath(p:Path,d:number,off:number):XZ{
  return {x:p.x+p.dx*d-p.dz*off,z:p.z+p.dz*d+p.dx*off}
}
export function distance2(p:Path,x:number,z:number) {
  const over=along(p,x,z)
  return offset(p,x,z)**2+(over<0?over:over>p.length?over-p.length:0)**2
}

function hit(w:Collider,x:number,z:number,y:number,r:number){
  if(y+1.84<w.y||y>w.y+w.height+.24)return false
  if(w.kind==='wall'){
    const ax=x-w.x1,az=z-w.z1,dx=w.x2-w.x1,dz=w.z2-w.z1
    const t=clamp((dx*ax+dz*az)/(dx*dx+dz*dz||1))
    return (ax-dx*t)**2+(az-dz*t)**2<(r+(w.thickness||0)*.5)**2
  }
  const ox=x-w.x,oz=z-w.z
  // People walk round the bed of a tree, not only round its stem.
  if(w.kind==='pole')return ox*ox+oz*oz<((w.bed??w.radius)+r)**2
  const a=Math.sin(w.heading),b=Math.cos(w.heading)
  return Math.abs(ox*b+oz*a)<w.width*.5+r&&Math.abs(ox*a-oz*b)<w.length*.5+r
}

/** Walks are real footways. Fill unmapped sidewalks only on the paved strip
 * alongside surface streets. A zebra is the only route allowed onto asphalt. */
export class Routes {
  paths:Path[]=[]
  grid=new Buckets<Path>(15)
  private blocks:Block[]=[]
  private x=Infinity
  private z=Infinity
  constructor(private city:City){}
  clear(x:number,z:number,cross=false,r=.29,allowGrass=false) {
    const tile=this.city.tiles.get(tileAt(x,z))
    if(!tile)return false
    const cover=tile.sample(x,z)
    if(cover===3||cover===4||(!cross&&!allowGrass&&cover!==1))return false
    if(underDeck(x,z)||apron(x,z,.28)||plazaBeds(x,z)||customGarden(x,z)||Math.hypot(x-498.74,z-835.63)<22.4)return false
    const roads=this.city.roads
    if(!cross){
      for(const s of roads.grid.at(x,z)){
        if(!s.elevated&&d2Seg(s,x,z)<(s.road.width*.5+r+.065+widened(s,x,z))**2)return false
      }
    }
    const y=roads.land.at(x,z)
    if(!cross&&this.city.trams?.containsRail(x,z,1.61+r,y))return false
    if(this.city.festive?.taken(x,z,r))return false
    for(const block of this.blocks){
      if(Math.abs(block.ox+256-x)>422||Math.abs(block.oz+256-z)>422)continue
      for(const w of block.walls.at(x,z))if(hit(w,x,z,y,r))return false
    }
    return true
  }
  private add(p:Path){
    this.paths.push(p)
    this.grid.insert(p,p.x,p.z,p.x+p.dx*p.length,p.z+p.dz*p.length,4)
  }
  /** Restrict long spans to the active district. Discard blocked parts at
   * intersections and around poles or street furniture. Runtime motion checks
   * again with each person's actual lateral offset. A `spare` line only fills
   * the gaps of an earlier one beside it. Returns whether a tree was in the way. */
  private include(a:XZ,b:XZ,kind:PathKind,spare=false){
    const length=Math.hypot(b.x-a.x,b.z-a.z)
    if(length<5.5)return false
    const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length
    const center=(this.x-a.x)*dx+(this.z-a.z)*dz
    const reach2=204**2-((this.x-a.x)*dz-(this.z-a.z)*dx)**2
    if(reach2<0)return false
    const reach=Math.sqrt(reach2),lo=Math.max(0,center-reach),hi=Math.min(length,center+reach)
    if(hi-lo<5.5)return false
    const n=Math.ceil((hi-lo)/1.65),step=(hi-lo)/n
    let start=-1,tree=false
    for(let j=0;j<=n+1;j++){
      const d=lo+j*step,x=a.x+dx*d,z=a.z+dz*d
      let valid=j<=n&&this.clear(x,z)
      if(j<=n&&!valid)tree||=!!this.city.tiles.get(tileAt(x,z))?.walls.at(x,z).some(w=>w.kind==='pole'&&w.bed&&hit(w,x,z,w.y,.29))
      if(valid&&spare)valid=!this.grid.at(x,z).some(p=>p.kind===kind&&Math.abs(p.dx*dx+p.dz*dz)>.89&&distance2(p,x,z)<1.15**2)
      if(valid&&kind==='sidewalk'){
        // A narrow traffic median has two kerbs but no longitudinal sidewalk.
        if(!this.clear(x-dz*1.05,z+dx*1.05)&&!this.clear(x+dz*1.05,z-dx*1.05))valid=false
        for(const p of this.grid.at(x,z)){
          if(p.kind==='footway'&&Math.abs(p.dx*dx+p.dz*dz)>.89&&distance2(p,x,z)<3**2){valid=false;break}
        }
      }
      if(valid){
        if(start<0)start=d
      }else if(start>=0){
        if(d-step-start>=5.45)this.add(path(a.x+dx*start,a.z+dz*start,dx,dz,d-step-start,kind))
        start=-1
      }
    }
    return tree
  }
  private crossings(s:Segment) {
    for(const n of [s.a,s.b]){
      if(!(n.signal&2)||n.links[0]!==s||s.road.idx<1)continue
      if((n.x-this.x)**2+(n.z-this.z)**2>198**2)continue
      const dx=-s.dz,dz=s.dx,ln=s.road.width*.5+1.27
      for(const side of [0,.78,-.78]){
        const x=n.x-dx*ln-dz*side,z=n.z-dz*ln+dx*side
        if(!this.clear(x,z)||!this.clear(x+dx*ln*2,z+dz*ln*2))continue
        let ok=true
        for(let j=.5;j<ln*2;j+=.81){
          if(!this.clear(x+j*dx,z+j*dz,true)){ok=false;break}
        }
        if(!ok)continue
        this.add(path(x,z,dx,dz,ln*2,'zebra',(n.signal&1)?signalAxis(n,s):undefined))
        break
      }
    }
  }
  refresh(pos:XZ,force=false){
    if(!force&&(this.x-pos.x)**2+(this.z-pos.z)**2<46**2&&this.blocks.length===this.city.tiles.size)return false
    this.x=pos.x;this.z=pos.z
    this.blocks=Array.from(this.city.tiles.values())
    this.grid.cells.clear()
    this.paths.length=0
    for(const b of this.blocks){
      if(Math.abs(b.ox+256-pos.x)>514||Math.abs(b.oz+256-pos.z)>514)continue
      for(const w of b.props.walks){
        if(!this.include({x:w.ax,z:w.az},{x:w.bx,z:w.bz},'footway'))continue
        // Past the trees that stand in the mapped line, on one side of them.
        const l=Math.hypot(w.bx-w.ax,w.bz-w.az)||1,u=(w.bx-w.ax)/l*1.2,v=(w.bz-w.az)/l*1.2
        for(const k of [1,-1]){
          const n=this.paths.length
          this.include({x:w.ax-v*k,z:w.az+u*k},{x:w.bx-v*k,z:w.bz+u*k},'footway')
          if(this.paths.length>n)break
        }
      }
    }
    const segments=this.city.roads.grid.within(pos.x,pos.z,212)
    for(const s of segments){
      if(s.elevated||s.road.tunnel||s.road.bridge||s.road.idx>9)continue
      this.crossings(s)
      if(s.road.idx<1||s.length<6)continue
      for(const side of [1,-1]){
        // Behind the mown strip or the beds of the trees, where there are any.
        const lines=footway(this.city.roads,s,side)
        lines.forEach((d,i)=>{
          const off=side*(s.road.width*.5+d)
          this.include(onSeg(s,0,off),onSeg(s,1,off),'sidewalk',i>0)
        })
      }
    }
    return true
  }
  /** Continue through a connected path rather than reversing at every OSM node.
   * Test the short connector too, to avoid cutting corners through buildings. */
  next(origin:XZ,current:Path,heading:number,rng:()=>number) {
    let best:{p:Path;dir:number}|undefined
    let score=-Infinity
    for(const p of this.grid.at(origin.x,origin.z)){
      if(p===current)continue
      const raw=along(p,origin.x,origin.z)
      let d=clamp(raw,0,p.length)
      if(p.kind==='zebra')d=raw<p.length*.5?0:p.length
      const t=onPath(p,d,0),gap=Math.hypot(origin.x-t.x,origin.z-t.z)
      if(gap>3.8)continue
      if(p.kind===current.kind&&gap<.09&&Math.abs(p.dx*current.dx+p.dz*current.dz)>.999&&raw>1&&raw<p.length-1)continue
      let good=true
      for(let j=.35;j<=gap;j+=.42){
        if(!this.clear(origin.x+(t.x-origin.x)*j/gap,origin.z+(t.z-origin.z)*j/gap)){good=false;break}
      }
      if(!good)continue
      for(const dir of [1,-1]){
        if((dir===1?p.length-d:d)<3.5)continue
        const angle=Math.abs(delta(heading,p.heading+(dir<0?Math.PI:0)))
        if(angle>2.77&&p.kind!=='zebra')continue
        const rank=2.2-angle*.76-gap*.69+rng()*1.9+(p.kind==='zebra'?.65:0)
        if(rank>score){best={p,dir};score=rank}
      }
    }
    return best
  }
}

