import {inService} from '../area'
import {delta,dist,type RoadNode,type Roads,type Segment,type XZ} from '../geo'

interface Reach{node:RoadNode;seg:Segment;heading:number;seconds:number;guess:number}
// Fitted to 206 routes driven flat out by the stock Yugo in the physics, on an
// empty level road, and within about 12% of nearly all of them.
const pace=23.7,sharp=3.1,launch=7
/** The least time the stock Yugo needs between two stops when the driver
 * ignores the limits, the lights, one-way signs and banned turns. */
export function flatOut(roads:Roads,from:XZ&{heading:number},to:XZ&{heading:number}):number|undefined{
  const start=roads.snap(from.x,from.z,24,undefined,true,from.heading),end=roads.snap(to.x,to.z,24,undefined,true,to.heading)
  if(!start||!end)return
  if(start.seg===end.seg)return launch+dist(from,to)/pace
  const best=new Map<RoadNode,number>(),open:Reach[]=[]
  const offer=(seg:Segment,node:RoadNode,length:number,before?:Reach)=>{
    const heading=seg.angle+(node===seg.a?Math.PI:0)
    const bend=before&&Math.cos(delta(before.heading,heading))<.88?sharp:0
    // Alleys and yards are slow going.
    const seconds=(before?.seconds??launch)+bend+length/(seg.road.idx<2?pace/2:pace)
    if(seconds>=(best.get(node)??Infinity)||!inService(node.x,node.z,1))return
    best.set(node,seconds)
    const r={node,seg,heading,seconds,guess:seconds+dist(node,to)/pace}
    let lo=0,hi=open.length
    while(lo<hi){const m=lo+hi>>1;if(open[m].guess>r.guess)lo=m+1;else hi=m}
    open.splice(lo,0,r)
  }
  offer(start.seg,start.seg.a,dist(start,start.seg.a))
  offer(start.seg,start.seg.b,dist(start,start.seg.b))
  for(let r=open.pop();r;r=open.pop()){
    if(r.seconds>best.get(r.node)!)continue
    if(r.node===end.seg.a||r.node===end.seg.b)return r.seconds+dist(r.node,end)/pace
    for(const seg of r.node.links)if(seg!==r.seg)offer(seg,seg.a===r.node?seg.b:seg.a,seg.length,r)
  }
}
