import {closestT,inside,type Road,type RoadNode,type Roads,type Segment} from './geo'
import {lanesOf} from './lanes'

// Where a street gains a lane, the wide piece used to begin with a step in
// both kerbs. The kerbs now ease from one width to the other: half of the step
// is given to the narrow piece and half taken from the wide one. The map tiles
// are cut to this shape by scripts/kerbs.mjs, and the wheels feel the same one.

/** One kerb moved out (or in) by `by` at an end of a way, easing away over `length`. */
export interface Ease {atStart:boolean;by:number;length:number;/** Straight, not curved. */plain:boolean}
/** Sites a taper would spoil: Slavija has mouths of its own. */
const own=(n:RoadNode)=>Math.hypot(n.x-499,n.z-836)<80
/** Streets with a house or a planted divider where the kerb would have to go,
 * and the walled lanes where Brankova passes over the Zeleni venac slip road. */
const tight=new Set([508955384,974002349,392188660,521052116,839469607,36930474,
  1557327133,23789236,41235879,23649742,41235875,41235877,354342560])
const flat=(r:Road,atStart:boolean)=>{
  const s=r.segments[atStart?0:r.segments.length-1]
  return !!s&&!s.elevated&&!r.tunnel&&!r.bridge
}
const STEP=.15,SPREAD=5.5
export function tapers(roads:Roads){
  const lanes=lanesOf(roads)
  const put=(r:Road,side:0|1,e:Ease)=>{(r.kerbs??=[[],[]])[side].push(e)}
  for(const r of roads.roads){
    if(r.idx<2||r.idx>=10||!r.segments.length||tight.has(r.id))continue
    for(const atStart of [true,false]){
      const n=atStart?r.segments[0].a:r.segments[r.segments.length-1].b
      if(!inside(n.x,n.z)||own(n)||!flat(r,atStart))continue
      const parted=lanes.part(r,atStart)
      if(parted){
        const by=parted.half-r.width/2
        // The outer kerb runs straight on from the street that parts.
        if(by>STEP)put(r,parted.right?1:0,{atStart,by,length:Math.min(parted.length,r.length),plain:true})
        continue
      }
      const j=lanes.join(r,atStart)
      if(!j||j.road===r||tight.has(j.road.id)||j.road.idx>=10||!flat(j.road,j.flip===atStart)||lanes.part(j.road,j.flip===atStart))continue
      const step=(j.road.width-r.width)/2
      if(Math.abs(step)<STEP)continue
      // A short piece that changes width at both ends shares its length.
      const far=lanes.join(r,!atStart),both=!!far&&Math.abs(far.road.width-r.width)>STEP*2
      const length=Math.min(Math.abs(step)*SPREAD,r.length*(both?.5:1))
      for(const side of [0,1] as const)put(r,side,{atStart,by:step/2,length,plain:false})
    }
  }
}
/** How far a kerb stands outside (or inside) the plain width of its way. */
export function kerbAt(r:Road,side:0|1,d:number){
  let o=0
  for(const e of r.kerbs?.[side]??[]){
    const t=1-(e.atStart?d:r.length-d)/e.length
    if(t>0)o+=e.by*Math.min(1,e.plain?t:t*t)
  }
  return o
}
/** The same for a point beside a segment. */
export function widened(s:Segment,x:number,z:number){
  return s.road.kerbs?kerbAt(s.road,(z-s.a.z)*s.dx-(x-s.a.x)*s.dz>0?1:0,s.along+closestT(s,x,z)*s.length):0
}
