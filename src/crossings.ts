import {closestT,type Road,type RoadNode,type Roads,type Segment,type XZ} from './geo'
import {lanesOf} from './lanes'
import {vehicleControl} from './signals'

// A signal may be mapped at the actual stop bar, or at the centre of a
// four-way junction. Queue on the approach side of the crossing road.
export function stopLine(n:RoadNode,s:Segment){
  let offset=n.signal&2?3.3:.9
  if(n.links.length<3)return offset
  for(const q of n.links){
    if(q===s||q.road.idx<2||q.road.bridge!==s.road.bridge)continue
    const cross=Math.abs(s.dx*q.dz-s.dz*q.dx)
    if(cross<.54)continue
    offset=Math.max(offset,Math.min(9.5,q.road.width*.5/Math.max(.77,cross)+.16))
  }
  return offset
}

// The map has a node for every crossing and every light, often several within
// a few metres: one per half of a street, one for the light and one for the
// zebra. Draw the approach that vehicles actually obey.

/** Half the length of the stripes. */
const depth=(s:Segment)=>s.road.idx>=6?2.3:1.72
/** Two stop lines closer than this are one. */
const APART=14
type Span=[from:number,to:number]
export interface Zebra {n:RoadNode;s:Segment;depth:number;/** Width of a stripe, and the middle of each. */wide:number;at:number[]}

class Crossings {
  private zebras=new Map<RoadNode,Zebra|undefined>()
  private stops=new Map<Segment,[boolean|undefined,boolean|undefined]>()
  private pauses=new Map<Road,Span[]>()
  constructor(private roads:Roads){}
  private marked(n:RoadNode){return !!(n.signal&2)&&n.links[0]?.road.idx>0}
  /** Whether a point lies on the stripes of a zebra, or between them. */
  private on(z:Zebra,p:XZ,pad:number){
    const x=p.x-z.n.x,y=p.z-z.n.z,t=x*z.s.dx+y*z.s.dz,o=y*z.s.dx-x*z.s.dz
    return Math.abs(t)<z.depth+pad&&o>z.at[0]-z.wide/2-pad&&o<z.at[z.at.length-1]+z.wide/2+pad
  }
  private meets(n:RoadNode){
    const s=n.links[0]
    return n.links.some(q=>q.road.idx>1&&Math.abs(q.dx*s.dx+q.dz*s.dz)<.7)
  }
  /** The middle of a junction, when its arms have zebras of their own. */
  private amid(n:RoadNode){
    if(!this.meets(n))return false
    let arms=0
    for(const s of n.links){
      if(s.road.idx<2)continue
      let q=s,m=s.a===n?s.b:s.a,gone=s.length
      while(gone<30&&!this.marked(m)){
        const next=m.links.filter(e=>e!==q&&e.road.idx>1)
        if(next.length!==1)break
        q=next[0];gone+=q.length;m=m===q.a?q.b:q.a
      }
      if(gone<30&&this.marked(m)&&!this.meets(m))arms++
    }
    return arms>1
  }
  private before(a:RoadNode,b:RoadNode){
    const r=a.links[0].road,q=b.links[0].road
    return r.idx-q.idx||r.width-q.width||a.key-b.key
  }
  private around(p:XZ,reach:number){
    const found=new Set<RoadNode>()
    for(const s of this.roads.grid.within(p.x,p.z,reach))for(const n of [s.a,s.b])if(this.marked(n)&&Math.hypot(n.x-p.x,n.z-p.z)<reach)found.add(n)
    return found
  }
  /** Whether two of them are on one level. */
  private level(s:Segment,q:Segment){return s.elevated===q.elevated||s.a===q.a||s.a===q.b||s.b===q.a||s.b===q.b}
  /** The stripes painted at a node. Of two zebras that overlap, the one across
   * the wider street stays whole. */
  zebra(n:RoadNode):Zebra|undefined{
    if(this.zebras.has(n))return this.zebras.get(n)
    let result:Zebra|undefined
    if(this.marked(n)&&!this.amid(n)){
      const s=n.links[0],hw=s.road.width*.5,count=Math.max(3,Math.floor((2*hw-.5)/.95)),w=(2*hw-.55)/count
      const all=Array.from({length:count},(_,i)=>(i+.5-count/2)*w),d=depth(s),others:Zebra[]=[]
      for(const m of this.around(n,hw+16))if(m!==n&&this.before(m,n)>0&&this.level(s,m.links[0])){const z=this.zebra(m);if(z)others.push(z)}
      const free=all.filter(o=>[-.95,-.5,0,.5,.95].every(t=>{
        const p={x:n.x+s.dx*d*t-s.dz*o,z:n.z+s.dz*d*t+s.dx*o}
        return !others.some(z=>this.on(z,p,w*.26))
      })&&this.paved(n.x-s.dz*o,n.z+s.dx*o))
      if(free.length===count||free.length>=3&&free.length>count*.4)result={n,s,depth:d,wide:w*.52,at:free}
    }
    this.zebras.set(n,result)
    return result
  }
  private paved(x:number,z:number){
    for(const s of this.roads.grid.at(x,z)){
      const t=closestT(s,x,z)
      if(Math.hypot(x-s.a.x-(s.b.x-s.a.x)*t,z-s.a.z-(s.b.z-s.a.z)*t)<s.road.width/2+.1)return true
    }
    return false
  }
  private held(n:RoadNode,s:Segment){
    const sign=n===s.b?1:-1
    return !!(vehicleControl(n,s)&5)&&s.road.idx>1&&(!s.road.one||sign>0)
  }
  /** Whether a stop line is painted for those who come to n along s. */
  stop(n:RoadNode,s:Segment):boolean{
    if(!this.held(n,s))return false
    let known=this.stops.get(s)
    if(!known)this.stops.set(s,known=[undefined,undefined])
    const i=n===s.b?1:0
    return known[i]??=this.first(n,s)&&this.free(n,s)
  }
  /** Those who have just stopped at one line do not need another. */
  private first(n:RoadNode,s:Segment){
    let m=n===s.b?s.a:s.b,q=s,gone=s.length
    for(let i=0;i<8&&gone<APART;i++){
      const next=m.links.filter(e=>e!==q&&e.road.idx>1)
      if(next.length!==1)return true
      q=next[0]
      if(this.stop(m,q))return false
      gone+=q.length;m=m===q.b?q.a:q.b
    }
    return true
  }
  /** Not on a zebra, nor on the lanes of another street. */
  private free(n:RoadNode,s:Segment){
    const {d,off,half}=this.bar(n,s)
    for(const t of [-.6,0,.6]){
      const o=off+half*t,p={x:s.a.x+s.dx*d-s.dz*o,z:s.a.z+s.dz*d+s.dx*o}
      for(const m of this.around(p,s.road.width+16)){
        const z=this.zebra(m)
        if(z&&this.level(s,z.s)&&this.on(z,p,.3))return false
      }
      if(!t&&lanesOf(this.roads).covers(s,p))return false
    }
    return true
  }
  /** Whether a point on a segment lies on the stripes of a zebra. */
  striped(s:Segment,p:XZ){
    for(const m of this.around(p,16)){const z=this.zebra(m);if(z&&this.level(s,z.s)&&this.on(z,p,.3))return true}
    return false
  }
  /** Where the stop line is: along the segment, to the side, half its length. */
  bar(n:RoadNode,s:Segment){
    const sign=n===s.b?1:-1,width=s.road.width*(s.road.one?1:.5)
    return {d:(sign===1?s.length:0)-sign*stopLine(n,s),off:s.road.one?0:sign*width*.5,half:(width-.39)/2}
  }
  /** Where the lane lines of a way pause: at junctions and crossings, and from a stop line on. */
  breaks(r:Road):Span[]{
    let spans=this.pauses.get(r)
    if(spans)return spans
    const all:Span[]=lanesOf(this.roads).of(r).gaps.map(([a,b])=>[a,b])
    let own=false
    for(const s of r.segments)for(const n of [s.a,s.b]){
      if(!this.stop(n,s))continue
      const at=s.along+this.bar(n,s).d,node=n===s.b?s.along+s.length:s.along
      all.push([Math.min(at-.19,node),Math.max(at+.19,node)]);own=true
    }
    if(!own)spans=all
    else{
      spans=[]
      for(const s of all.sort((a,b)=>a[0]-b[0])){
        const p=spans[spans.length-1]
        if(p&&s[0]-p[1]<7)p[1]=Math.max(p[1],s[1])
        else spans.push(s)
      }
    }
    this.pauses.set(r,spans)
    return spans
  }
}
const cache=new WeakMap<Roads,Crossings>()
export function crossingsOf(roads:Roads){
  let c=cache.get(roads)
  if(!c)cache.set(roads,c=new Crossings(roads))
  return c
}
