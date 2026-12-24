// A driver's standing with the dispatcher. It is earned by good rides and
// kept from one shift to the next, wreck or no wreck. Cash buys fuel, nitro
// and repairs. It does not buy this.
export interface Tier{
  name:string
  /** Reputation at which the tier begins. */
  from:number
  /** What every fare pays, against a rookie's. */
  rate:number
  /** Fares across the river and to the far districts. */
  long:boolean
  /** Every how many fares a premium rider calls. Zero for never. */
  premium:number
  perk:string
}
export const tiers:readonly Tier[]=[
  {name:'Rookie',from:0,rate:1,long:false,premium:0,perk:'City fares'},
  // The first step comes within a first sitting of four or five good fares.
  // Each one after takes about three times as long as the one before.
  {name:'Regular',from:10,rate:1.1,long:true,premium:0,perk:'Long hauls, and fares pay 10% more'},
  {name:'Trusted',from:40,rate:1.2,long:true,premium:5,perk:'Premium riders, and fares pay 20% more'},
  {name:'Legend',from:120,rate:1.3,long:true,premium:3,perk:'More premium riders, and fares pay 30% more'}
]
/** A long haul pays a little over the meter, or its minutes would earn less than a short hop's. */
export const longRate=1.15
/** A premium rider pays half as much again. */
export const premiumRate=1.5
export const missPenalty=2
/** For a written-off car handed back to the company and not rebuilt. */
export const wreckPenalty=6

export function tierIndex(reputation:number){
  let i=0
  while(i+1<tiers.length&&reputation>=tiers[i+1].from)i++
  return i
}
export const tierOf=(reputation:number)=>tiers[tierIndex(reputation)]
/** Five stars earn three points, three stars one, one star costs a point. */
export const earned=(stars:number)=>Math.round(Math.min(5,Math.max(1,stars)))-2
/** A tier once reached is kept: a bad night costs progress towards the next. */
export function adjust(reputation:number,by:number){
  return Math.max(tierOf(reputation).from,reputation+by)
}
/** From 0 to 1 through the current tier, and what is still needed for the next. */
export function progress(reputation:number){
  const i=tierIndex(reputation),next=tiers[i+1]
  if(!next)return {part:1,left:0,next:undefined}
  return {part:(reputation-tiers[i].from)/(next.from-tiers[i].from),left:next.from-reputation,next}
}
/** Where the driver stands, in a few words. */
export function standingLine(reputation:number){
  const {left,next}=progress(reputation)
  return next?left+' to '+next.name:'Top of the rank'
}
/** Premium riders start after the opening fares, and never on a rush order's clock. */
export const premiumCall=(tier:Tier,trip:number,urgent:boolean)=>tier.premium>0&&trip>3&&!urgent&&trip%tier.premium===0
