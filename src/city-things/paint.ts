import {alphabet,transitLanes} from '../markings'
import {onSeg,type Road,type Roads,type XZ} from '../geo'
import {Builder,UP,type P} from '../mesh'
import {taxiParkingReserved} from '../taxi/stops'
import {isStone,oldCity} from './lists'
import {ranks} from './sites.json'

// Yellow paint at the kerb: the zigzag in front of a bus stop and the bays of
// a taxi rank. Drawn with the lane markings of the tile, so it wears as they do.
const yellow=0xe3b02e
/** The kerb beside a point: which road, how far along it and on which side. */
function kerbAt(roads:Roads,p:XZ,reach:number){
  const q=roads.snap(p.x,p.z,reach,undefined,true)
  if(!q||q.seg.elevated||q.seg.road.tunnel||q.seg.road.bits&8)return
  const {seg}=q,road=seg.road,off=(p.z-q.z)*seg.dx-(p.x-q.x)*seg.dz
  // Tram stops are mapped on the rails, in the middle of the street.
  if(Math.abs(off)<road.width*.5-.4)return
  return {road,at:seg.along+q.t*seg.length,side:off>0?1:-1}
}
/** Trim a stretch of road so that it ends before junctions and crossings. */
function between(road:Road,at:number,lo:number,hi:number,gap=5):[number,number]{
  let d=0
  for(let i=0;i<road.points.length;i++){
    const n=road.points[i]
    if(i)d+=Math.hypot(n.x-road.points[i-1].x,n.z-road.points[i-1].z)
    const end=i===0||i===road.points.length-1
    if(!n.signal&&n.links.filter(s=>!s.elevated).length<3&&!end)continue
    const room=n.signal||n.links.length>2?gap:.5
    if(d<=at)lo=Math.max(lo,d+room);else hi=Math.min(hi,d-room)
  }
  return [lo,hi]
}
export function kerbPaint(b:Builder,roads:Roads,stops:readonly {kind:number;x:number;z:number}[],ox:number,oz:number){
  const point=(road:Road,d:number,off:number):P=>{
    const s=road.segments.find(s=>s.along+s.length>=d)??road.segments[road.segments.length-1],p=onSeg(s,(d-s.along)/s.length,off)
    return [p.x,roads.land.at(p.x,p.z)+.036,p.z]
  }
  const stroke=(road:Road,d0:number,o0:number,d1:number,o1:number,w=.14)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(d1-d0,o1-o0)/2.4)),l=Math.hypot(d1-d0,o1-o0),u=(o1-o0)/l*w/2,v=(d1-d0)/l*w/2
    for(let i=0;i<n;i++){
      const [a,c,o,q]=[d0+(d1-d0)*i/n,d0+(d1-d0)*(i+1)/n,o0+(o1-o0)*i/n,o0+(o1-o0)*(i+1)/n]
      b.quad(point(road,a+u,o-v),point(road,c+u,q-v),point(road,c-u,q+v),point(road,a-u,o+v),yellow,5,undefined,1,UP)
    }
  }
  const done:XZ[]=[]
  for(const p of stops){
    if(p.kind!==3||!oldCity(p.x)||done.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<16))continue
    const k=kerbAt(roads,p,14)
    if(!k||isStone(k.road.id)||k.road.width<4.4)continue
    const {road,at,side}=k,ahead=side>0||road.one?1:-1
    const [lo,hi]=between(road,at,Math.max(1,at-(ahead>0?21:5)),Math.min(road.length-1,at+(ahead>0?5:21)))
    if(hi-lo<8)continue
    done.push(p)
    const lane=side>0?1<<(road.lanes-1):1,lettered=!!((transitLanes[road.id]??0)&lane)
    const near=road.width/2-.34,far=near-Math.min(2.1,road.width/road.lanes-.95)
    for(let d=lo,i=0;d<hi-1;d+=2,i++){
      // Leave the words of a bus lane alone.
      if(lettered&&Math.abs(((d+1-road.length*.5)%42+63)%42-21)<4.6)continue
      // Rails along the kerb leave no room for it.
      const rail=point(road,d+1,side*(near+far)/2)
      if(roads.railAt?.(rail[0],rail[2],1.5,rail[1]))continue
      stroke(road,d,side*(i%2?near:far),Math.min(d+2,hi),side*(i%2?far:near))
    }
  }
  for(const [x,z] of ranks){
    if(x<ox||z<oz||x>=ox+512||z>=oz+512)continue
    const k=kerbAt(roads,{x,z},16)
    if(!k||isStone(k.road.id)||k.road.width<5.6)continue
    const {road,at,side}=k,[lo,hi]=between(road,at,Math.max(1,at-9),Math.min(road.length-1,at+9)),near=road.width/2-.16,far=near-2.05
    const n=Math.min(3,Math.floor((hi-lo)/5.4)),ahead=side>0||road.one?1:-1
    for(let i=0;i<n;i++){
      const d=lo+i*5.4,mid=point(road,d+2.7,side*(near+far)/2)
      // The bays where the player's own passengers wait stay clear.
      if(taxiParkingReserved(mid[0],mid[2]))continue
      for(const [e,s] of [[d,1],[d+5.4,-1]]){
        stroke(road,e,side*near,e,side*far);stroke(road,e,side*far,e+s*1.1,side*far)
      }
      for(let j=0;j<4;j++)for(const line of alphabet['TAXI'[j]])for(let q=1;q<line.length;q++){
        const at=([u,v]:number[]):[number,number]=>[d+2.7+ahead*(v*1.7-.85),side*(near+far)/2+ahead*((j-1.5)*.42+(u-.5)*.3)]
        stroke(road,...at(line[q-1]),...at(line[q]),.085)
      }
    }
  }
}
