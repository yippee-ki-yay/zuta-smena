import type {RawBuilding} from './geo'

// The service lane of Dvadeset sedmog marta runs one way under a flat concrete
// deck between the shops at numbers 36 and 38 (OSM way 839469590, seen open
// in street-level imagery from August 2026). The road import keeps no building
// passages and the outline arrives solid, so the two halves of the lane end
// at its walls. Two wings and the deck replace it. The lane keeps to the
// shop side and leaves the width of a parking row beside it. The wing with
// the shops keeps the id and the edge numbers of the outline.
export const span=2987053239
const solid=[618,4393,720,4329,941,4675,865,4723,737,4525,712,4540]
const parts:RawBuilding[]=[
  [839469592,2,79.6,3,2,[683.2,4495,785.5,4431.5,941,4675,865,4723,737,4525,712,4540],'',
    [[1,358,7,'Izlog','cafe'],[1,807,1,'Lilly','chemist'],[1,136,8,'Fly Fly Travel','travel_agency']]],
  [-839469592,2,84.4,3,2,[618,4393,720,4329,752.1,4379.2,649.9,4442.8],'',[]],
  [span,0,48,5,2,[649.9,4442.8,752.1,4379.2,785.5,4431.5,683.2,4495],'',[]]
]
export function passages(key:string,bodies:RawBuilding[]){
  if(key!=='2_-1')return bodies
  return bodies.flatMap(b=>b[0]===839469592&&solid.every((v,i)=>b[5][i]===v)?parts:[b])
}
