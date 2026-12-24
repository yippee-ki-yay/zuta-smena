import type {ShiftBook} from '../taxi/ledger'

/** How fast the pump and the mechanic work. Slow enough to stop where you want. */
export const litresPerSecond=6.5
export const repairPerSecond=.2

// A job at the pump, paid for as it goes. It can be stopped at any point,
// and the driver has then paid for what was done and nothing more.
export class PumpSale{
  /** Dinars taken so far. */
  paid=0
  /** Litres pumped, or points of damage mended. */
  amount=0
  private worked=0
  private readonly damage:number
  private readonly brim:number
  private constructor(private readonly book:ShiftBook,readonly repair:boolean,
    /** The most this job can come to: all that is needed, or all the cash covers. */
    readonly limit:number,private readonly price:number,private readonly rate:number){
    this.damage=book.damage
    this.brim=book.fuel+(repair?0:limit)
  }
  static start(book:ShiftBook,repair:boolean){
    if(repair)return book.canRepair?new PumpSale(book,true,book.repairOffer,book.repairOfferPrice,book.capacity*repairPerSecond):undefined
    if(!book.canRefuel)return
    const sold=book.fuelOffer>=1
    return new PumpSale(book,false,sold?book.fuelOffer:book.slate,sold?book.fuelPrice:0,litresPerSecond)
  }
  get done(){return this.amount/this.limit}
  /** Work for a while. True once there is no more to do. */
  run(seconds:number){
    const b=this.book
    if(b.totaled)return true
    this.worked+=this.rate*seconds
    // Damage is mended in whole points, as it is counted.
    const now=Math.min(this.limit,this.repair?Math.floor(this.worked):this.worked),step=now-this.amount
    if(this.repair)b.damage=Math.max(0,b.damage-step)
    else b.fuel=Math.min(this.brim,b.fuel+step)
    this.amount=now
    const due=Math.min(this.price,Math.ceil(this.price*this.done-1e-7)||0)
    b.dinars-=due-this.paid
    this.paid=due
    return now>=this.limit
  }
  /** Finish here, early or not, and write it down. */
  close(){
    const b=this.book
    // A part repair takes out the oldest dents and leaves the rest.
    if(this.repair&&!b.totaled)b.dents=b.damage?b.dents.slice(b.dents.length-Math.round(b.dents.length*Math.min(1,b.damage/this.damage))):[]
    b.settle()
  }
}
