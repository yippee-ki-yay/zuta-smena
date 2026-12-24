import {clamp} from '../geo'
import type {Impact} from '../physics'
import {tankLitres,litrePrice,reserveLitres,slateLitres,towPrice} from '../fuel/tank'

// Twice the body the 2,000 point car had. A hit costs the same number of
// points as before, so it takes twice as much punishment to write it off.
export const durability = 4000
const scales=[1000,2000,durability]
export const nitroCapacity = 6
const refillRate = 40 // RSD per second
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
  constructor(){
    try{
      const p=JSON.parse(localStorage.getItem(record)||'null')
      const props=Object.keys(fresh()) as (keyof ReturnType<typeof fresh>)[]
      // The first saves recorded damage on a 1,000 point scale without
      // naming it, later ones on 2,000. Preserve the condition, including
      // a totaled car, when the capacity changes.
      const max=p?.capacity??1000
      if(!p||!scales.includes(max)||!props.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||p.damage>max||p.dinars>p.gross)return
      for(const k of props)this[k]=p[k]
      this.damage=Math.round(p.damage*durability/max)
      if(Number.isFinite(p.nitro)&&p.nitro>=0&&p.nitro<=nitroCapacity)this.nitro=this.savedNitro=p.nitro
      if(Number.isFinite(p.fuel)&&p.fuel>=0&&p.fuel<=tankLitres)this.fuel=this.savedFuel=p.fuel
      if(typeof p.lastStop==='string')this.lastStop=p.lastStop
      if(Number.isSafeInteger(p.lastFare)&&p.lastFare>=0)this.lastFare=p.lastFare
      if(p.damage&&Array.isArray(p.dents))this.dents=p.dents.filter((a:unknown)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.abs(a[0])<4&&Math.abs(a[1])<5&&a[2]>.026&&a[2]<=1).slice(-24)
    }catch{/* The shift works in private browsing too. */}
  }
  private save(){
    this.savedNitro=this.nitro;this.savedFuel=this.fuel
    try{
      const {savedNitro,savedFuel,...data}=this
      localStorage.setItem(record,JSON.stringify(data))
    }catch{/* Session only */}
  }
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
    this.save()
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
  refuel(){
    if(!this.canRefuel)return undefined
    const litres=this.fuelOffer>=1?this.fuelOffer:slateLitres-this.fuel,cost=this.fuelOffer>=1?this.fuelPrice:0
    this.dinars-=cost
    this.fuel=Math.min(tankLitres,this.fuel+litres)
    this.save()
    return {litres,cost}
  }
  /** A tow to the nearest pump takes what the driver has, up to the fee. */
  tow(){
    const cost=Math.min(this.dinars,towPrice)
    this.dinars-=cost
    this.save()
    return cost
  }
  get canRepair(){return !this.totaled&&this.damage>0&&this.dinars>=this.repairPrice}
  repair(){
    if(!this.canRepair)return false
    this.dinars-=this.repairPrice;this.damage=0;this.dents=[];this.save()
    return true
  }
  restart(){
    const {best,career}=this
    Object.assign(this,fresh(),{best,career,nitro:nitroCapacity,fuel:tankLitres,lastStop:'',lastFare:0,dents:[]})
    this.save()
  }
  credit(amount:number,stars:number,stop='',fare=0){
    this.lastStop=stop
    this.lastFare=Math.max(this.lastFare,fare)
    this.rides++;this.stars+=stars
    this.dinars+=amount;this.gross+=amount;this.career+=amount
    this.best=Math.max(this.best,this.gross)
    this.save()
  }
  miss(){this.missed++;this.save()}
  /** Lost outright, however good its condition was. */
  writeOff(){this.damage=durability;this.save()}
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
      this.save()
    }
    return lost
  }
}
