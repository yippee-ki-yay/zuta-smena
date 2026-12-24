import {coffeeSeconds,rakijaSeconds,treatChance,type Supply} from './catalogue'

/** What the driver and the rider have had lately, and whether the lamp on the roof is turning. None of it is saved. */
export class Refreshments{
  rakija=0
  coffee=0
  /** The rider aboard has been offered something. Lasts until they pay. */
  treat=false
  beacon=false
  /** Something that changes the driving started or ran out. */
  constructor(private changed:()=>void=()=>{}){}
  /** Whether it would do anything now. A second glass only tops the first one up. */
  active(kind:Supply){return kind==='treat'?this.treat:this[kind]>0}
  left(kind:Supply){return kind==='treat'?+this.treat:this[kind]/(kind==='rakija'?rakijaSeconds:coffeeSeconds)}
  take(kind:Supply){
    if(kind==='treat')this.treat=true
    else if(kind==='rakija')this.rakija=rakijaSeconds
    else this.coffee=coffeeSeconds
    this.changed()
  }
  update(dt:number){
    const before=+(this.rakija>0)+2*+(this.coffee>0)
    this.rakija=Math.max(0,this.rakija-dt)
    this.coffee=Math.max(0,this.coffee-dt)
    if(before!==+(this.rakija>0)+2*+(this.coffee>0)){this.changed();return true}
    return false
  }
  get chance(){return this.treat?treatChance:0}
  clear(){
    this.rakija=this.coffee=0
    this.treat=this.beacon=false
    this.changed()
  }
}
