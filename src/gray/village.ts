import {inside} from '../area'
import type {Segment} from '../geo'
import {blokAt} from '../novi/bloks'
import {surveyed} from '../quarters/rings'

// Outside the taxi zone lie villages and suburbs of family houses. They get
// front gardens, fences, driveways and grass where the city has paving.
// Neighbourhoods which were surveyed past the line keep the rules of the city.
export const village=(x:number,z:number)=>!inside(x,z)&&!surveyed(x,z)&&!blokAt(x,z)
/** Wide halls and yards of firms stay paved all round. */
export const works=(style:number)=>style===12||style===8
const outside=new WeakMap<Segment,boolean>()
/** A street outside the zone, where nobody has looked at the trees and lamps. */
export function rural(s:Segment){
  let v=outside.get(s)
  if(v===undefined)outside.set(s,v=village((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2))
  return v
}
