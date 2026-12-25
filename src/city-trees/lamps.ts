import type {Segment} from '../geo'

/** Where the street lamps of a segment stand: metres along it, and on which side. */
export function lampPlaces(s:Segment){
  const r=s.road,out:[number,number][]=[]
  if(s.elevated||r.idx<2||r.idx===10||s.length<7)return out
  const spacing=r.idx>=4?31:39
  for(let d=((r.id%spacing)-s.along%spacing+spacing)%spacing;d<s.length;d+=spacing)
    out.push([d,r.one?1:Math.floor((s.along+d)/spacing)%2?1:-1])
  return out
}
