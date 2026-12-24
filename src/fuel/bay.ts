import type {XZ} from '../geo'
import type {FuelSite} from './sites'
import type {Destination} from '../navigation'

// Pump bays in the lane's own frame: `along` runs with the traffic and
// `across` to the right of it. Shared by the models, the colliders and
// the rule that decides when the pump can be used.
export const bay={length:6.4,half:1.7}

export function local(site:FuelSite,p:XZ){
  const x=p.x-site.x,z=p.z-site.z,sin=Math.sin(site.heading),cos=Math.cos(site.heading)
  return {along:x*sin-z*cos,across:x*cos+z*sin}
}
export function world(site:FuelSite,along:number,across:number):XZ{
  const sin=Math.sin(site.heading),cos=Math.cos(site.heading)
  return {x:site.x+sin*along+cos*across,z:site.z-cos*along+sin*across}
}
/** The station whose bay the car stands in, facing either way. */
export function bayAt(sites:readonly FuelSite[],p:XZ){
  for(const site of sites){
    if(Math.abs(p.x-site.x)>8||Math.abs(p.z-site.z)>8)continue
    const q=local(site,p)
    if(Math.abs(q.along)<bay.length*.5&&Math.abs(q.across)<Math.max(bay.half,site.half-.15))return site
  }
}
export function nearestSite(sites:readonly FuelSite[],p:XZ){
  let best:FuelSite|undefined,d=Infinity
  for(const site of sites){
    const e=Math.hypot(site.x-p.x,site.z-p.z)
    if(e<d){d=e;best=site}
  }
  return best?{site:best,distance:d}:undefined
}

export interface Block {along:number;across:number;width:number;length:number;height:number;base:number;part:'island'|'pump'|'column'|'roof'|'fascia'|'totem'|'sign'|'lamp'}
// One island of two pumps beside the lane. Where the map already has the
// station's canopy the columns reach up to it. Elsewhere a roof is added:
// across the whole of a forecourt lane, and up to the kerb on a street.
export function layout(site:FuelSite):Block[]{
  if(!site.kit)return []
  const k=site.side,edge=site.half+.25,mid=k*(edge+.7)
  const inner=site.lane?-k*(site.half+.35):k*(edge-.15),outer=k*(edge+1.75)
  const centre=(inner+outer)*.5,span=Math.abs(outer-inner)
  const under=site.cover||4.42
  const out:Block[]=[
    {part:'island',along:0,across:mid,width:1.4,length:8.2,height:.17,base:0},
    {part:'totem',along:site.totem,across:mid,width:.34,length:.5,height:4.4,base:0},
    {part:'sign',along:site.totem,across:mid,width:1.9,length:.36,height:1.5,base:4.4},
  ]
  if(!site.cover)out.push(
    {part:'roof',along:0,across:centre,width:span,length:10.4,height:.22,base:4.62},
    {part:'fascia',along:0,across:centre,width:span+.16,length:10.56,height:.62,base:4.42})
  for(const a of [-1.45,1.45])out.push({part:'pump',along:a,across:mid,width:.62,length:1.02,height:1.72,base:.17})
  for(const a of [-3.55,3.55])out.push({part:'column',along:a,across:mid,width:.3,length:.3,height:under-.17,base:.17})
  for(const a of [-2.6,2.6])out.push({part:'lamp',along:a,across:centre,width:Math.min(2.4,span*.5),length:.9,height:.05,base:under-.05})
  return out
}
/** The parts a car can run into. */
export const solid=(b:Block)=>b.part==='pump'||b.part==='column'||b.part==='totem'

/** A pump bay as somewhere the navigator can route to. */
export const pumpStop=(site:FuelSite):Destination&{pump:true}=>({title:site.name,detail:'Gas station · fuel and repairs',x:site.x,z:site.z,heading:site.heading,pump:true})
// The navigator ends a trip on a proper street. A few forecourts open only
// onto a street it cannot finish on, so try the streets around them too.
export function pumpGoals(site:FuelSite){
  const goals:Destination[]=[pumpStop(site)]
  for(const r of [45,90,150])for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    goals.push({...pumpStop(site),x:site.x+Math.sin(a)*r,z:site.z-Math.cos(a)*r,heading:undefined})
  }
  return goals
}
