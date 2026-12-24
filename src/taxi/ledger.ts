import {clamp} from '../geo'
import type {Impact} from '../physics'
import {tankLitres,litrePrice,reserveLitres,slateLitres,towPrice} from '../fuel/tank'
import {PumpSale} from '../fuel/sale'
import {adjust,earned,missPenalty,tierOf,wreckPenalty} from './reputation'

// Twice the body the 2,000 point car had. A hit costs the same number of
// points as before, so it takes twice as much punishment to write it off.
export const durability = 4000
const scales=[1000,2000,durability]
export const nitroCapacity = 6
const refillRate = 40 // RSD per second
/** A written-off Yugo put back on the road: about three times the dearest repair made in time, or four good fares. */
export const rebuildPrice = 3000
const record='zuta-smena.counter.v2'
const fresh=()=>({rides:0,dinars:0,gross:0,stars:0,missed:0,damage:0,best:0,career:0})
export class ShiftBook{
  rides=0
  dinars=0
  gross=0
  stars=0
  missed=0
  damage=0
  best=0
  career=0
  readonly capacity=durability
  nitro=nitroCapacity
  private savedNitro=nitroCapacity
  /** Litres in the tank. Saves from before the pumps opened start full. */
  fuel=tankLitres
  private savedFuel=tankLitres
  lastStop=''
  /** Number of the last rider dropped. Skipped offers use up numbers, so it can run ahead of the ride count. */
  lastFare=0
  dents:[number,number,number][]=[]
  /** Standing with the dispatcher. Kept from shift to shift. */
  reputation=0
  /** When this was last written, in ms. Two copies of a save are told apart by it. */
  at=0
  /** Called after each write that is worth keeping somewhere else too. */
  onSave?:()=>void
  constructor(){
    try{this.read(JSON.parse(localStorage.getItem(record)||'null'))}
    catch{/* The shift works in private browsing too. */}
  }
  /** Take over a saved shift. Anything malformed leaves this one as it is. */
  read(p:any){
    const props=Object.keys(fresh()) as (keyof ReturnType<typeof fresh>)[]
    // The first saves recorded damage on a 1,000 point scale without
    // naming it, later ones on 2,000. Preserve the condition, including
    // a totaled car, when the capacity changes.
    const max=p?.capacity??1000
    if(!p||!scales.includes(max)||!props.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||p.damage>max||p.dinars>p.gross)return false
    for(const k of props)this[k]=p[k]
    this.damage=Math.round(p.damage*durability/max)
    this.nitro=this.savedNitro=Number.isFinite(p.nitro)&&p.nitro>=0&&p.nitro<=nitroCapacity?p.nitro:nitroCapacity
    this.fuel=this.savedFuel=Number.isFinite(p.fuel)&&p.fuel>=0&&p.fuel<=tankLitres?p.fuel:tankLitres
    this.lastStop=typeof p.lastStop==='string'?p.lastStop:''
    this.lastFare=Number.isSafeInteger(p.lastFare)&&p.lastFare>=0?p.lastFare:0
    this.dents=p.damage&&Array.isArray(p.dents)?p.dents.filter((a:unknown)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.abs(a[0])<4&&Math.abs(a[1])<5&&a[2]>.026&&a[2]<=1).slice(-24):[]
    // Saves from before the dispatcher kept score are credited with the
    // rides of the shift they hold, at the same rate as a ride earns now.
    this.reputation=Number.isSafeInteger(p.reputation)&&p.reputation>=0?p.reputation:Math.max(0,p.stars-2*p.rides)
    this.at=Number.isFinite(p.at)&&p.at>0?p.at:0
    return true
  }
  /** Everything a save holds, as plain data. */
  snapshot(){
    const {savedNitro,savedFuel,onSave,...data}=this
    return JSON.parse(JSON.stringify(data)) as Record<string,unknown>&{career:number;best:number;reputation:number;at:number;rides:number}
  }
  /** Write the shift down. `keep` marks a moment worth a copy off this device. */
  private save(keep=false){
    this.savedNitro=this.nitro;this.savedFuel=this.fuel
    this.at=Date.now()
    try{localStorage.setItem(record,JSON.stringify(this.snapshot()))}
    catch{/* Session only */}
    if(keep)this.onSave?.()
  }
  /** Take a copy kept elsewhere, and write it here. */
  adopt(p:unknown){
    if(!this.read(p))return false
    this.save()
    return true
  }
  get tier(){return tierOf(this.reputation)}
  get health(){return durability-this.damage}
  get totaled(){return this.health<=0}
  get condition(){return Math.ceil(100*this.health/durability)}
  // The glass, engine smoke and repair shop use the old 0–1000 scale.
  get severity(){return 1000*this.damage/durability}
  get repairPrice(){return this.damage?Math.ceil((95+this.severity*.98)/10)*10:0}
  get refillPrice(){return Math.ceil((nitroCapacity-this.nitro)*refillRate-1e-7)||0}
  get canRefill(){return !this.totaled&&this.refillPrice>0&&this.dinars>=this.refillPrice}
  refill(){
    if(!this.canRefill)return false
    this.dinars-=this.refillPrice
    this.nitro=nitroCapacity
    this.save(true)
    return true
  }
  spendNitro(seconds:number){
    if(!Number.isFinite(seconds)||seconds<=0||this.totaled||this.nitro<=0)return
    this.nitro=Math.max(0,this.nitro-seconds)
    if(this.nitro<1e-7)this.nitro=0
    // Coalesce storage writes during a burst. Flush the last fraction
    // on release, pause and page exit as well.
    if(!this.nitro||this.savedNitro-this.nitro>=.25)this.save()
  }
  // Fuel trickles away every frame. Write it when a quarter litre has
  // gone, and whatever is left when the page closes or the game pauses.
  flush(all=false){if(this.savedNitro!==this.nitro||this.savedFuel-this.fuel>=(all?1e-6:.25))this.save()}
  burn(litres:number){
    if(!(litres>0)||!this.fuel)return
    this.fuel=Math.max(0,this.fuel-litres)
    if(this.fuel<1e-6){this.fuel=0;this.save()}
  }
  get dry(){return this.fuel<=0}
  get lowFuel(){return this.fuel<=reserveLitres}
  /** Litres the pump can sell now: what fits, or what the cash covers. */
  get fuelOffer(){
    const room=tankLitres-this.fuel
    if(room<2)return 0
    return Math.min(room,this.dinars/litrePrice)
  }
  get fuelPrice(){return Math.min(this.dinars,Math.ceil(this.fuelOffer*litrePrice-1e-7))}
  // A driver with an empty pocket and an empty tank is lent a few litres
  // by the attendant, enough to reach the next fare.
  get fuelOnTheSlate(){return this.fuel<reserveLitres/2&&this.dinars<litrePrice&&!this.totaled}
  get canRefuel(){return !this.totaled&&(this.fuelOffer>=1||this.fuelOnTheSlate)}
  /** Litres the attendant lends when the pocket is empty too. */
  get slate(){return slateLitres-this.fuel}
  /** Fill up in one go, as far as the cash goes. */
  refuel(){
    const sale=PumpSale.start(this,false)
    if(!sale)return undefined
    sale.run(Infinity);sale.close()
    return {litres:sale.amount,cost:sale.paid}
  }
  /** Write down a job at the pump. */
  settle(){this.save(true)}
  /** A tow to the nearest pump takes what the driver has, up to the fee. */
  tow(){
    const cost=Math.min(this.dinars,towPrice)
    this.dinars-=cost
    this.save(true)
    return cost
  }
  /** Points of damage the pump can mend now: all of it, or what the cash covers. */
  get repairOffer(){return this.dinars>=this.repairPrice?this.damage:Math.floor(this.damage*this.dinars/this.repairPrice)}
  get repairOfferPrice(){return this.damage?Math.min(this.dinars,Math.ceil(this.repairPrice*this.repairOffer/this.damage-1e-7)):0}
  // Less than one percent is not worth lifting the bonnet for.
  get canRepair(){return !this.totaled&&this.damage>0&&(this.repairOffer===this.damage||this.repairOffer>=durability/100)}
  /** Repair in one go, as far as the cash goes. */
  repair(){
    const sale=PumpSale.start(this,true)
    if(!sale)return false
    sale.run(Infinity);sale.close()
    return true
  }
  get canRebuild(){return this.totaled&&this.dinars>=rebuildPrice}
  /** Pay to put a written-off car back on the road. The shift and its cash carry on. */
  rebuild(){
    if(!this.canRebuild)return false
    this.dinars-=rebuildPrice;this.damage=0;this.dents=[]
    // The workshop hands it back with enough in the tank to reach a pump.
    this.fuel=Math.max(this.fuel,slateLitres)
    this.save(true)
    return true
  }
  /** A new shift in a fresh car. Cash goes, standing stays, less a little for a car that was not rebuilt. */
  restart(){
    const {best,career}=this
    const reputation=this.totaled?adjust(this.reputation,-wreckPenalty):this.reputation
    Object.assign(this,fresh(),{best,career,reputation,nitro:nitroCapacity,fuel:tankLitres,lastStop:'',lastFare:0,dents:[]})
    this.save(true)
  }
  credit(amount:number,stars:number,stop='',fare=0){
    this.lastStop=stop
    this.lastFare=Math.max(this.lastFare,fare)
    this.rides++;this.stars+=stars
    this.dinars+=amount;this.gross+=amount;this.career+=amount
    this.best=Math.max(this.best,this.gross)
    this.reputation=adjust(this.reputation,earned(stars))
    this.save(true)
  }
  miss(){this.missed++;this.reputation=adjust(this.reputation,-missPenalty);this.save(true)}
  /** Lost outright, however good its condition was. */
  writeOff(){this.damage=durability;this.save(true)}
  impact(impacts:readonly (Pick<Impact,'energy'>&Partial<Pick<Impact,'localX'|'localZ'>>)[]){
    // One manifold may contain more than one contact on the same obstacle.
    // Use the largest normal impact with a small allowance for secondary hits.
    if(!impacts.length||this.totaled)return 0
    let peak=0,sum=0
    for(const {energy:e,localX:x,localZ:z} of impacts)if(e>.014&&Number.isFinite(e)){
      peak=Math.max(peak,e);sum+=e
      if(e>.026&&x!==undefined&&z!==undefined&&Number.isFinite(x+z)){
        if(this.dents.length===24)this.dents.shift()
        this.dents.push([x,z,e])
      }
    }
    const lost=Math.round((Math.max(0,peak-.014)+.14*(sum-peak))*1150)
    if(lost>0){
      this.damage=clamp(this.damage+lost,0,durability)
      this.save(this.totaled)
    }
    return lost
  }
}
