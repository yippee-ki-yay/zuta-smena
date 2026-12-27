import {cars,itemOf,type Item} from '../garage/catalogue'
import {ShiftBook} from './ledger'

/** Seconds of driving in a test drive. The shop, the map and Settings stop the clock. */
export const testSeconds=600

/** The books of a test drive: a plain Yugo, a shop where all is free, and
 * fares that count for nothing. It neither reads the driver's save nor writes one. */
export class TestBook extends ShiftBook{
  constructor(){super(false)}
  get trial(){return true}
  protected charge(){return 0}
  isFixed(){return false}
  get fuelOffer(){
    const room=this.tankSize-this.fuel
    return room<2?0:room
  }
  get fuelPrice(){return 0}
  /** Žika has another car waiting after every wreck. */
  get canRevive(){return this.totaled}
  revive(){
    if(!this.totaled)return false
    this.damage=0;this.dents=[]
    this.fuel=this.tankSize;this.nitro=this.nitroSize
    return true
  }
}

export class TestDrive{
  readonly book=new TestBook()
  left=testSeconds
  private driven=new Set<string>()
  get over(){return this.left<=0}
  /** Count the time down. Answers the seconds left when they are worth a warning. */
  run(dt:number,speed:number){
    const before=this.left
    this.left=Math.max(0,before-dt)
    if(Math.abs(speed)>2)this.driven.add(this.book.car)
    return [60,10].find(n=>before>n&&this.left<=n)
  }
  /** What the driver tried, at the prices of a real shift. */
  get report(){
    const {book}=this,tried=this.driven.size?this.driven:new Set<string>([book.car])
    const parts=book.fitted.map(id=>itemOf(id)).filter((i):i is Item=>!!i&&!i.subject)
    return {
      cars:cars.filter(c=>tried.has(c.car)),
      parts,worth:parts.reduce((sum,i)=>sum+i.price,0),
      rides:book.rides,earned:book.gross
    }
  }
}
