import {prepareWest,westHeight} from './branko-west'
import {eastHeight} from './savamala'
import {extendDecks} from './levels'
import {brankovaHeight,overpass} from './brankova'
import {joinAutokomanda,raiseAutokomanda} from './autokomanda'
import {closestT,d2Seg,mix,type Roads,type Road,type RoadNode,type Segment,type XYZ} from '../geo'

// Straight cuts next to an underpass keep its crossing road at the terrain height.
// The same segments determine the asphalt geometry, wheel contacts and portal mask.
export const cuts=new WeakSet<Segment>()
const smooth=(t:number)=>t*t*(3-2*t)
const grade=(d:number,length:number)=>smooth(Math.min(1,Math.max(0,d/length)))
function profile(road:Road,fn:(d:number,n:RoadNode)=>number){
  for(const s of road.segments){
    s.elevated=true
    s.ya=fn(s.along,s.a)
    s.yb=fn(s.along+s.length,s.b)
  }
}
function river(roads:Roads,id:number,crest:number,north:number,south:number){
  const r=roads.byId.get(id)
  if(!r)return
  const a=r.segments[0],b=r.segments.at(-1)!
  const lo=a.ya,hi=b.yb
  profile(r,d=>crest-(crest-lo)*(1-grade(d,north))-(crest-hi)*(1-grade(r.length-d,south)))
}
function ramp(roads:Roads,r:Road,n:RoadNode,depth:number) {
  const base=roads.land.at(n.x,n.z)
  if(n.links.length!==2)return base
  const next=n.links.find(q=>q.road!==r)
  if(!next||next.road.tunnel)return base-depth
  if(next.elevated||next.road.width>r.width+1.4)return base
  const segs:Segment[]=[]
  let end=n,current:Segment|undefined=next,l=0
  while(current&&!current.elevated&&l<(r.idx>=10?99:75)){
    segs.push(current);l+=current.length
    end=current.a===end?current.b:current.a
    if(end.links.length!==2)break
    current=end.links.find(q=>q!==current&&q.road===next.road)
  }
  const drop=Math.min(depth,l*(r.idx>=10?.058:.085))
  let v=n,d=0
  const h=(n:RoadNode,d:number)=>roads.land.at(n.x,n.z)-drop*(1-d/l)
  for(const s of segs){
    const a=h(v,d)
    v=v===s.a?s.b:s.a;d+=s.length
    const b=h(v,d)
    s.elevated=true;cuts.add(s)
    s.ya=v===s.b?a:b;s.yb=v===s.b?b:a
  }
  return base-drop
}
function bore(roads:Roads,r:Road) {
  const ter=r.id===23672605
  const depth=ter?0:r.idx>=10?5.85:4.9
  const from=r.points[0],to=r.points.at(-1)!
  const lo=ter?roads.land.at(from.x,from.z):ramp(roads,r,from,depth)
  const hi=ter?roads.land.at(to.x,to.z):ramp(roads,r,to,depth)
  const n=r.length
  const ceiling=ter?7.25:r.idx>=10?6.45:5.35
  // A DEM contains rooftops. Interpolate between portals rather than following
  // an apartment block's ridge through the middle of a tunnel.
  profile(r,(d,p)=>{
    const u=d/n,linear=mix(lo,hi,u)
    if(ter)return linear-7.55*Math.sin(Math.PI*u)**1.6
    const land=roads.land.at(p.x,p.z)
    const start=roads.land.at(from.x,from.z)-lo,end=roads.land.at(to.x,to.z)-hi
    const cover=Math.min(ceiling,start+d*.098,end+(n-d)*.098)
    return Math.min(linear,land-cover)
  })
}
/** Grade corrections run once after all graph edges are linked. */
export function adjustProfiles(roads:Roads){
  extendDecks(roads)
  // The dry connection between the Pančevo trusses and the Krnjača ramps
  // provides the length for the southern descent. Keep it in the same spline.
  for(const [id,other] of [[23428571,919864848],[23428586,919864847]]){
    const deck=roads.byId.get(id),ramp=roads.byId.get(other)
    if(!deck||!ramp)continue
    const south=id===23428571
    const a=deck.points[south?0:deck.points.length-1],b=ramp.points[south?ramp.points.length-1:0]
    const ya=roads.land.at(a.x,a.z),yb=roads.land.at(b.x,b.z)
    const y=(d:number,p:RoadNode)=>90.6-(90.6-ya)*(1-grade(p.z-a.z,340))-(90.6-yb)*(1-grade(b.z-p.z,303))
    ramp.bridge=true
    profile(deck,y);profile(ramp,y)
  }
  river(roads,147150003,91.4,278,750)
  river(roads,311139077,91.4,750,278)
  river(roads,162252947,91.1,680,600)
  river(roads,705814578,91.1,600,680)
  river(roads,593948550,95.5,203,208)
  river(roads,593948551,95.5,208,165)
  prepareWest(roads)
  raiseAutokomanda(roads)
  joinAutokomanda(roads)
  // Preserve exact heights at forks on the approaches. An OSM way can be
  // split in the middle of a carrying span, e.g. on the east bank at Branko.
  for(const r of roads.roads){
    if(r.name==='Brankov most'&&r.bridge){
      profile(r,(_d,p)=>p.x< -960?westHeight(p.x):eastHeight(p.x))
    }
    if(overpass.has(r.id))profile(r,(_d,p)=>brankovaHeight(p.x))
    if(r.tunnel)bore(roads,r)
  }
}
export function isInTunnel(roads:Roads,p:XYZ) {
  for(const s of roads.grid.at(p.x,p.z)){
    if(!s.road.tunnel)continue
    const t=closestT(s,p.x,p.z)
    if(Math.abs(p.y-mix(s.ya,s.yb,t))<1.65&&d2Seg(s,p.x,p.z,t)<(s.road.width*.5+1)**2)return true
  }
  return false
}

// Brankov's slab extends past the outer lane edges. Blend the rain shadow
// at the fascia and ease high chase angles down before entering. The lower
// street stays wet, and cars crossing on top never trigger the mask.
export function brankoRoof(p:XYZ,lead=0) {
  if(p.x< -1356||p.x> -692||p.z< -590||p.z> -472)return 0
  const distance=Math.abs(p.z+513+(p.x+1346)*46/656)
  if(distance>13.65+lead)return 0
  const y=p.x< -960?westHeight(p.x):eastHeight(p.x)
  if(p.y>y-3.45)return 0
  return grade(13.65+lead-distance,2.45+lead*.5)
}
