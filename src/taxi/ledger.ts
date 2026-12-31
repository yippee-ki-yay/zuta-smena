import {history,savedGoals,type Achievement} from './achievements'
import {clamp} from '../geo'
import type {Impact} from '../physics'
import {tankLitres,litrePrice,reserveLitres,slateLitres,towPrice} from '../fuel/tank'
import {carOf,itemOf,perksOf,pocket,refit,tradeShare,type Perks} from '../garage/catalogue'
import type {CarId} from '../cars/shape'
import {PumpSale} from '../fuel/sale'
import {drawRound,newSeed} from '../betting/match'
import {finished,goalsBetween,matchSeconds,minuteOf,picked,readSlip,resultOf,stakes,totalOdds,type News,type Picks,type Result,type Slip} from '../betting/slip'
import {adjust,earned,missPenalty,tierOf,wreckPenalty} from './reputation'

// Twice the body the 2,000 point car had. A hit costs the same number of
// points as before, so it takes twice as much punishment to write it off.
export const durability = 4000
const scales=[1000,2000,durability]
export const nitroCapacity = 6
const refillRate = 40 // RSD per second
/** A written-off Yugo put back on the road: about three times the dearest repair made in time, or four good fares. */
export const rebuildPrice = 3000
/** The shift is saved each time this many more rides are done. */
export const savedRides = 3
const record='zuta-smena.counter.v2'
const positive=(n:unknown)=>Number.isSafeInteger(n)&&(n as number)>0?n as number:0
const fresh=()=>({rides:0,dinars:0,gross:0,stars:0,missed:0,damage:0,best:0,career:0})
/** What the driver had when the shift was saved. Starting over goes back to it. */
export type Checkpoint=Pick<ShiftBook,'rides'|'dinars'|'gross'|'stars'|'missed'|'sold'|'won'|'car'|'parts'|'fitted'|'pantry'|'lastStop'|'lastFare'>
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
  /** Parts bought from Žika, which of them are on the car, and what is in the glovebox, lives included. */
  parts:string[]=[]
  fitted:string[]=[]
  pantry:Record<string,number>={}
  car:CarId='yugo'
  checkpoint?:Checkpoint
  /** Cash Žika paid back on cars this shift, on top of what the riders paid. */
  sold=0
  /** Paid out by the bookmaker this shift. It is cash, but no fare, so no board counts it. */
  won=0
  /** The games on the coupon, as the number they are drawn from. */
  round=newSeed()
  /** The slip that is being played. */
  slip?:Slip
  #perks:Perks=perksOf([])
  /** When this was last written, in ms. Two copies of a save are told apart by it. */
  at=0
  /** Called after each write that is worth keeping somewhere else too. */
  onSave?:()=>void
  /** Called with the pay of each completed ride. */
  onEarn?:(amount:number)=>void
  awards:Achievement[]=[]
  onProgress?:()=>void
  readonly #kept:boolean
  /** A book that is not `kept` starts empty, and nothing in it is ever written down. */
  constructor(kept=true){
    this.#kept=kept
    if(!kept)return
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
    if(!p||!scales.includes(max)||!props.every(k=>Number.isSafeInteger(p[k])&&p[k]>=0)||p.damage>max||p.dinars>p.gross+positive(p.sold)+positive(p.won))return false
    for(const k of props)this[k]=p[k]
    this.sold=positive(p.sold);this.won=positive(p.won)
    this.round=positive(p.round)||newSeed()
    this.slip=readSlip(p.slip)
    this.car=typeof p.car==='string'&&carOf(p.car)?.car||'yugo'
    // The parts come first: they decide how much fuel and nitro fits.
    const known=(a:unknown)=>Array.isArray(a)?[...new Set(a)].filter((id):id is string=>typeof id==='string'&&!!itemOf(id)&&!itemOf(id)!.supply&&!itemOf(id)!.refill):[]
    this.parts=known(p.parts)
    this.wear(known(p.fitted).filter(id=>this.parts.includes(id)).concat(this.parts.filter(id=>itemOf(id)!.permanent)))
    this.pantry={}
    for(const [id,n] of Object.entries(p.pantry??{}))if(itemOf(id)?.supply&&Number.isSafeInteger(n)&&(n as number)>0)this.pantry[id]=Math.min(pocket,n as number)
    this.damage=Math.round(p.damage*durability/max)
    this.nitro=this.savedNitro=Number.isFinite(p.nitro)&&p.nitro>=0&&p.nitro<=this.nitroSize?p.nitro:this.nitroSize
    this.fuel=this.savedFuel=Number.isFinite(p.fuel)&&p.fuel>=0&&p.fuel<=this.tankSize?p.fuel:this.tankSize
    this.lastStop=typeof p.lastStop==='string'?p.lastStop:''
    this.lastFare=Number.isSafeInteger(p.lastFare)&&p.lastFare>=0?p.lastFare:0
    this.dents=p.damage&&Array.isArray(p.dents)?p.dents.filter((a:unknown)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&Math.abs(a[0])<4&&Math.abs(a[1])<5&&a[2]>.026&&a[2]<=1).slice(-24):[]
    // Saves from before the dispatcher kept score are credited with the
    // rides of the shift they hold, at the same rate as a ride earns now.
    this.reputation=Number.isSafeInteger(p.reputation)&&p.reputation>=0?p.reputation:Math.max(0,p.stars-2*p.rides)
    this.at=Number.isFinite(p.at)&&p.at>0?p.at:0
    this.awards=history(p.awards,savedGoals(this))
    const point=p.checkpoint
    this.checkpoint=point&&[point.rides,point.dinars,point.gross].every(n=>Number.isSafeInteger(n)&&n>=0)?point:undefined
    return true
  }
  /** Everything a save holds, as plain data. */
  snapshot(){
    const {savedNitro,savedFuel,onSave,onEarn,onProgress,...data}=this
    return JSON.parse(JSON.stringify(data)) as Record<string,unknown>&{career:number;best:number;reputation:number;at:number;rides:number}
  }
  /** Write the shift down. `keep` marks a moment worth a copy off this device. */
  private save(keep=false){
    this.savedNitro=this.nitro;this.savedFuel=this.fuel
    if(!this.#kept)return
    if(keep)this.awards=history(this.awards,savedGoals(this))
    this.at=Date.now()
    try{localStorage.setItem(record,JSON.stringify(this.snapshot()))}
    catch{/* Session only */}
    if(keep){this.onSave?.();this.onProgress?.()}
  }
  /** Take a copy kept elsewhere, and write it here. */
  adopt(p:unknown){
    if(!this.read(p))return false
    this.save()
    return true
  }
  /** A test drive's book, where everything is free. */
  get trial(){return false}
  /** What the driver is charged for something at this price. */
  protected charge(price:number){return price}
  /** Put exactly these parts on the car, one to a slot. */
  private wear(ids:readonly string[]){
    this.fitted=ids.reduce<string[]>((on,id)=>refit(on,id,true),[])
    this.#perks=perksOf(this.fitted,this.car)
  }
  /** What the parts on the car add up to. */
  get perks():Readonly<Perks>{return this.#perks}
  get tankSize(){return tankLitres+this.#perks.tank}
  /** RSD a litre, for petrol or for plin. */
  get litre(){return litrePrice-this.#perks.cheaper}
  get nitroSize(){return nitroCapacity+this.#perks.nitro}
  /** What Žika gives for the car as it stands. Dents and scratches come off the price, never more than half. */
  get tradeIn(){
    const worth=carOf(this.car)!.price*tradeShare
    return 10*Math.round(worth*(1-.5*this.damage/durability)/10)
  }
  /** The difference to pay for another car. Below zero when there is cash back. */
  swapPrice(id:string){return this.charge((carOf(id)?.price??0)-this.tradeIn)}
  canSwap(id:string){return !!carOf(id)&&id!==this.car&&!this.totaled&&this.dinars>=this.swapPrice(id)}
  /** Sell the car, pay the difference and drive away in the other one. The parts move over. */
  swap(id:string){
    if(!this.canSwap(id))return false
    const cost=this.swapPrice(id),full=this.fuel/this.tankSize
    this.dinars-=cost
    if(cost<0)this.sold-=cost
    this.car=carOf(id)!.car
    this.wear(this.fitted)
    // Žika fills it as full as the old one was, and hands it over without a scratch.
    this.fuel=Math.min(this.tankSize,full*this.tankSize)
    this.damage=0;this.dents=[]
    this.save(true)
    return true
  }
  owns(id:string){return this.parts.includes(id)}
  stock(id:string){return this.pantry[id]??0}
  /** What an item costs now. A refill is charged by what is missing from the bottle. */
  priceOf(id:string){
    const item=itemOf(id)
    return item?.refill?this.refillPrice:this.charge(item?.price??0)
  }
  canBuy(id:string){
    const item=itemOf(id)
    if(item?.refill)return this.canRefill
    return !!item&&!this.totaled&&this.dinars>=this.priceOf(id)&&(item.supply?this.stock(id)<pocket:!this.owns(id))
  }
  /** Pay for something and fit it, or put it in the glovebox. */
  buy(id:string){
    const item=itemOf(id)
    if(!item||!this.canBuy(id))return false
    if(item.refill)return this.refill()
    this.dinars-=this.priceOf(id)
    if(item.supply)this.pantry[id]=this.stock(id)+1
    else{
      const nitro=this.nitroSize
      this.parts.push(id)
      this.wear([...this.fitted,id])
      this.nitro+=this.nitroSize-nitro
    }
    this.save(true)
    return true
  }
  /** Whether a part stays on the car once it is fitted. */
  isFixed(id:string){return !!itemOf(id)?.permanent}
  /** Fit a part from the garage or take it off. */
  fit(id:string,on:boolean){
    if(!this.owns(id)||this.fitted.includes(id)===on||!on&&this.isFixed(id))return false
    this.wear(refit(this.fitted,id,on))
    this.nitro=Math.min(this.nitro,this.nitroSize);this.fuel=Math.min(this.fuel,this.tankSize)
    this.save(true)
    return true
  }
  /** Take one out of the glovebox. */
  use(id:string){
    if(!this.stock(id))return false
    if(!--this.pantry[id])delete this.pantry[id]
    this.save(true)
    return true
  }
  get tier(){return tierOf(this.reputation)}
  get health(){return durability-this.damage}
  get totaled(){return this.health<=0}
  get condition(){return Math.ceil(100*this.health/durability)}
  // The glass, engine smoke and repair shop use the old 0–1000 scale.
  get severity(){return 1000*this.damage/durability}
  get repairPrice(){return this.damage?this.charge(Math.ceil((95+this.severity*.98)/10)*10):0}
  get refillPrice(){return this.charge(Math.ceil((this.nitroSize-this.nitro)*refillRate-1e-7)||0)}
  get bottleFull(){return this.nitroSize-this.nitro<1e-7}
  get canRefill(){return !this.totaled&&!this.bottleFull&&this.dinars>=this.refillPrice}
  refill(){
    if(!this.canRefill)return false
    this.dinars-=this.refillPrice
    this.nitro=this.nitroSize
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
    const room=this.tankSize-this.fuel
    if(room<2)return 0
    return Math.min(room,this.dinars/this.litre)
  }
  get fuelPrice(){return Math.min(this.dinars,Math.ceil(this.fuelOffer*this.litre-1e-7))}
  // A driver with an empty pocket and an empty tank is lent a few litres
  // by the attendant, enough to reach the next fare.
  get fuelOnTheSlate(){return this.fuel<reserveLitres/2&&this.dinars<this.litre&&!this.totaled}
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
    const cost=Math.min(this.dinars,this.charge(towPrice))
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
  get lives(){return this.stock('life')}
  get canRevive(){return this.totaled&&this.lives>0}
  /** Spend a life on a written-off car. Nothing else changes. */
  revive(){
    if(!this.canRevive)return false
    this.damage=0;this.dents=[]
    this.fuel=Math.max(this.fuel,slateLitres)
    return this.use('life')
  }
  /** Start over in a sound car with a full tank: from the save if there is one, or else with the old Yugo and nothing bought. Standing stays, less a little for a car that was not rebuilt. */
  restart(){
    const {best,career,round,slip}=this
    const reputation=this.totaled?adjust(this.reputation,-wreckPenalty):this.reputation
    const from=(checkpoint?:Checkpoint)=>this.read({...fresh(),capacity:durability,...checkpoint,best,career,reputation,checkpoint,round,slip,awards:this.awards})
    if(!from(this.checkpoint))from()
    this.save(true)
  }
  canBet(picks:Picks,stake:number){
    return !this.slip&&!this.totaled&&picked(picks)>0&&stakes.includes(stake as typeof stakes[number])&&this.dinars>=this.charge(stake)
  }
  /** Pay for a slip. The games start at once, and there is no taking it back:
   * the stake leaves the saved shift too, or starting over would refund a bad bet. */
  bet(picks:Picks,stake:number){
    if(!this.canBet(picks,stake))return false
    const cost=this.charge(stake)
    this.dinars-=cost
    if(this.checkpoint)this.checkpoint.dinars=Math.max(0,this.checkpoint.dinars-cost)
    this.slip={round:this.round,luck:newSeed(),picks:[...picks],stake,odds:totalOdds(drawRound(this.round),picks),time:0}
    this.save(true)
    return true
  }
  /** Let the games run on. Answers the goals that fell, and the result at the final whistle. */
  follow(dt:number):{goals:News[];result?:Result}{
    const {slip}=this
    if(!slip||!(dt>0))return {goals:[]}
    const from=minuteOf(slip)
    slip.time=Math.min(matchSeconds,slip.time+dt)
    const goals=goalsBetween(slip,from,minuteOf(slip))
    if(!finished(slip))return {goals}
    const result=resultOf(slip)
    this.slip=undefined;this.round=newSeed()
    this.dinars+=result.pays;this.won+=result.pays
    if(this.checkpoint&&result.pays){
      this.checkpoint.dinars+=result.pays
      this.checkpoint.won=(this.checkpoint.won??0)+result.pays
    }
    this.save(true)
    return {goals,result}
  }
  credit(amount:number,stars:number,stop='',fare=0,goals:Achievement[]=[]){
    if(!this.trial)this.awards=history(this.awards,goals)
    this.lastStop=stop
    this.lastFare=Math.max(this.lastFare,fare)
    this.rides++;this.stars+=stars
    this.dinars+=amount;this.gross+=amount;this.career+=amount
    this.best=Math.max(this.best,this.gross)
    this.reputation=adjust(this.reputation,earned(stars))
    if(this.rides%savedRides===0)this.mark()
    this.save(true)
    this.onEarn?.(amount)
  }
  /** Whether the last ride was one that saved the shift. */
  get justSaved(){return !!this.checkpoint&&this.checkpoint.rides===this.rides}
  private mark(){
    const {rides,dinars,gross,stars,missed,sold,won,car,parts,fitted,pantry,lastStop,lastFare}=this
    this.checkpoint=structuredClone({rides,dinars,gross,stars,missed,sold,won,car,parts,fitted,pantry,lastStop,lastFare})
  }
  miss(){this.missed++;this.reputation=adjust(this.reputation,-missPenalty);this.save(true)}
  /** Lost outright, however good its condition was. */
  writeOff(){this.damage=durability;this.save(true)}
  impact(impacts:readonly (Pick<Impact,'energy'>&Partial<Pick<Impact,'localX'|'localZ'|'wheel'>>)[]){
    // One manifold may contain more than one contact on the same obstacle.
    // Use the largest normal impact with a small allowance for secondary hits.
    if(!impacts.length||this.totaled)return 0
    let peak=0,sum=0
    for(const {energy:e,localX:x,localZ:z,wheel} of impacts)if(e>.014&&Number.isFinite(e)){
      peak=Math.max(peak,e);sum+=e
      if(e>.026&&!wheel&&x!==undefined&&z!==undefined&&Number.isFinite(x+z)){
        if(this.dents.length===24)this.dents.shift()
        this.dents.push([x,z,e])
      }
    }
    const lost=Math.round((Math.max(0,peak-.014)+.14*(sum-peak))*1150/(1+this.#perks.armour))
    if(lost>0){
      this.damage=clamp(this.damage+lost,0,durability)
      this.save(this.totaled)
    }
    return lost
  }
}
