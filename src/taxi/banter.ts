import type {VehicleState} from '../physics'
import type {Line} from '../audio/voices'

/** Small talk the passenger starts. The driver has an answer for most of it. */
export const chats:readonly Line[][]=[
  ['work','d-work'],['traffic','d-traffic'],['fastest','d-fastest'],['neighbour'],
  ['prices','d-order'],['roadworks','d-order'],['kafana','d-order'],['youth','d-order']
]
const rushed:readonly Line[][]=[['hurry'],['fastest','d-fastest'],['pension']]

export interface Drive{
  riding:boolean
  /** Nobody is talking, no favour is being asked and no stop is coming up. */
  calm:boolean
  /** Somebody is already talking. */
  busy:boolean
  urgent:boolean
  hit:boolean
  /** Another car honked back. */
  retort:boolean
  horn:boolean
  /** Held up behind slow traffic. */
  stuck:boolean
  wrongTurn:boolean
  late:boolean
}
type Road={x:number;y:number;z:number;heading:number;speed:number;parked:boolean;crashed:boolean}

export function heldUp(s:Pick<VehicleState,'x'|'y'|'z'|'heading'|'speed'>,cars:readonly Road[]){
  if(Math.abs(s.speed)>4)return false
  const sin=Math.sin(s.heading),cos=Math.cos(s.heading)
  return cars.some(a=>{
    if(a.parked||a.speed>4||Math.abs(a.y-s.y)>2)return false
    const x=a.x-s.x,z=a.z-s.z,ahead=x*sin-z*cos
    return ahead>2&&ahead<13&&Math.abs(x*cos+z*sin)<1.7&&Math.cos(a.heading-s.heading)>.7
  })
}

/** Decides who says what about the drive. Every kind of remark has its own rest, so
 * a bad stretch of road gets a reaction and not a monologue. */
export class CabTalk{
  private rest=new Map<string,number>()
  private quiet=0
  private chat=0
  private fast=0
  private slow=0
  private clock=0
  private horn=false
  private pack:Line[][]=[]
  constructor(private random:()=>number=Math.random){}
  /** A new passenger settles in before making conversation. */
  start(){
    this.chat=13+this.random()*9
    this.fast=this.slow=0
    this.rest.delete('late')
  }
  private pick<T>(list:readonly T[]){return list[Math.min(list.length-1,Math.floor(this.random()*list.length))]}
  private ready(kind:string,seconds:number){
    if((this.rest.get(kind)??-1)>this.clock)return false
    this.rest.set(kind,this.clock+seconds)
    return true
  }
  private topic(urgent:boolean){
    if(urgent)return this.pick(rushed)
    // Deal every subject once before any of them comes up again.
    if(!this.pack.length)this.pack=chats.slice()
    return this.pack.splice(Math.min(this.pack.length-1,Math.floor(this.random()*this.pack.length)),1)[0]
  }
  update(dt:number,speed:number,d:Drive):{lines:Line[],urgent:boolean}|undefined{
    this.clock+=dt
    this.quiet=Math.max(0,this.quiet-dt)
    const v=Math.abs(speed),honked=d.horn&&!this.horn
    this.horn=d.horn
    this.fast=v>22?this.fast+dt:0
    this.slow=d.stuck?this.slow+dt:0
    const speak=(lines:Line[],urgent=false)=>{
      this.quiet=7
      this.chat=Math.max(this.chat,16)
      return {lines,urgent}
    }
    if(d.hit&&this.ready('hit',5)){
      const curse:Line=this.random()<.7?'d-damn':'d-idiot'
      if(!d.riding)return speak([curse],true)
      const rider=this.pick<Line>(['watch','careful','alive'])
      return speak(this.random()<.6?[rider,curse]:[rider],true)
    }
    if(d.busy||this.quiet)return
    if(d.retort&&this.ready('retort',14))return speak([this.pick<Line>(['d-horn','d-licence','d-idiot'])])
    if(d.stuck&&honked&&this.ready('honk',11))return speak([this.pick<Line>(['d-faster','d-idiot','d-licence'])])
    if(d.riding){
      if(d.wrongTurn&&this.ready('turn',40))return speak(['turn'])
      if(v>31&&this.ready('mama',45))return speak(['mama'])
      if(this.fast>1.6&&!d.urgent&&this.ready('slower',55))return speak(['slower'])
      if(d.late&&this.ready('late',600))return speak(['hurry'])
    }
    if(this.slow>7&&this.ready('stuck',38)){
      this.slow=0
      return speak(d.riding&&this.random()<.45?[this.pick<Line>(['pension','hurry'])]:['d-faster'])
    }
    if(!d.riding||!d.calm)return
    this.chat-=dt
    if(this.chat>0)return
    this.chat=24+this.random()*18
    this.quiet=7
    return {lines:this.topic(d.urgent),urgent:false}
  }
}
