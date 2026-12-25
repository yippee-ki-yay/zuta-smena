import type {Roads,Segment} from '../geo'
import {overpass} from './brankova'

export type Span='ada'|'branko'|'gazela'|'pancevo'|'pupin'|'ostruz'|'local'
export function family(s:Segment):Span{
  switch(s.road.name){
    case 'Most na Adi':return 'ada'
    case 'Brankov most':return 'branko'
    case 'Most Gazela':return 'gazela'
    case 'Pančevački most':return 'pancevo'
    case 'Pupinov most':return 'pupin'
  }
  switch(s.road.id){
    case 973137675:case 973137676:case 705363889:return 'branko'
    case 919864847:case 919864848:return 'pancevo'
    case 162252947:case 705814578:return 'ostruz'
  }
  return 'local'
}
/** Width of the slab beside each edge of the carriageway: the walkway on the
 * right, and the reserve on the left of a one-way deck. */
export function extents(s:Segment){
  const kind=family(s)
  const right=kind==='branko'?3.35:kind==='ada'?3.03:kind==='pancevo'?1.89:kind==='pupin'?2.7:1.32
  // The two carriageways of Brankova lie .8 m apart, with a low kerb between.
  const inner=overpass.has(s.road.id)?.4:kind==='local'?1.17:kind==='branko'?.48:kind==='gazela'?1.8:kind==='pancevo'?1.32:1.65
  return {left:s.road.one?inner:right,right}
}
/** Paving that wheels still find beside the lanes of a bridge. */
export const VERGE=1.65
/** The river bridges carry a walkway wider than that verge behind the parapet.
 * A car that gets onto it must stand on it, not drop into the structure. */
export function walkways(roads:Roads){
  for(const r of roads.roads)if(!r.tunnel)for(const s of r.segments){
    if(!s.elevated)continue
    const {right}=extents(s)
    if(right>VERGE)s.walk=right
  }
}
/** Whether a point beyond the verge is still over the walkway on the right. */
export function onWalkway(s:Segment,x:number,z:number,d:number){
  if(!s.walk||d>s.walk)return false
  const u=x-s.a.x,v=z-s.a.z,along=u*s.dx+v*s.dz
  return v*s.dx-u*s.dz>0&&along>-.4&&along<s.length+.4
}
