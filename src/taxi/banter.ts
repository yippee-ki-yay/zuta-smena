import type {VehicleState} from '../physics'
import type {Line,Rider} from '../audio/voices'
import topics from './topics.json'

type Talk=readonly Line[]
/** Two women and two men take turns in the back. Each has a voice and subjects of their own. */
export type Character=keyof typeof topics
export const characterOf=(rider:Rider)=>(rider.female?'f':'m')+(Math.floor(rider.id/4)%2?'2':'') as Character

/** Small talk any passenger may start. The driver has an answer for most of it. */
export const chats:readonly Talk[]=[
  ['work','d-work'],['traffic','d-traffic'],['fastest','d-fastest'],['neighbour','d-mine'],
  ['prices','d-order'],['roadworks','d-francuska'],['kafana','d-order'],['youth','d-agree'],
  ['card','d-card'],['weather','d-climate']
]
export const own=topics as unknown as Readonly<Record<Character,readonly Talk[]>>
/** What the driver gets going on by himself, and what comes back from the rear seat. */
export const tales:readonly Talk[]=[
  ['d-money','aha'],['d-germany','true'],['d-francuska','true'],['d-yugo','laugh'],['d-doctor','laugh'],
  ['d-wedding','laugh'],['d-wisdom','true'],['d-son','aha'],['d-lottery','laugh'],['d-city','true'],
  ['d-gps','laugh'],['d-famous','aha'],['d-parking','true'],['d-diet','aha'],['d-bus','true'],
  ['d-goodday'],['d-tram','laugh'],['d-scooter','true'],['d-zika','laugh'],['d-singer','aha']
]
/** The ones that also make sense in an empty car. */
const alone:readonly Talk[]=[
  ['d-francuska'],['d-lottery'],['d-city'],['d-parking'],['d-bus'],['d-goodday'],['d-tram'],['d-scooter'],['d-wisdom'],['d-diet']
]
const rushed:readonly Talk[]=[['hurry','d-chopper'],['fastest','d-fastest'],['pension','d-relax']]
const said={
  hole:['bump','teeth','tank'],
  hit:['watch','careful','alive'],
  crash:['killus','living','alive'],
  jam:['pension','hurry','jam'],
  dHole:['d-hole','d-axle','d-garage','d-spoon','d-oldhole','d-germany'],
  dHit:['d-damn','d-buff','d-idiot','d-where','d-tough'],
  dCrash:['d-paint','d-bumper','d-damn','d-where','d-tough','d-buff'],
  dRetort:['d-horn','d-blow','d-licence','d-late','d-idiot','d-over'],
  dJam:['d-faster','d-parked','d-carpet'],
  dHonk:['d-faster','d-carpet','d-idiot','d-licence'],
  dHello:['d-buckle','d-notime']
} satisfies Record<string,Talk>

export interface Drive{
  riding:boolean
  /** On the road with nobody in the back. */
  alone:boolean
  /** Nobody is talking, no favour is being asked and no stop is coming up. */
  calm:boolean
  /** Somebody is already talking. */
  busy:boolean
  urgent:boolean
  hit:boolean
  /** A hit that bends metal. */
  crash:boolean
  /** A wheel went into a pothole. */
  hole:boolean
  /** Got past another car cleanly, for a tip. */
  passed:boolean
  /** Another car honked back. */
  retort:boolean
  horn:boolean
  /** Held up behind slow traffic. */
  stuck:boolean
  wrongTurn:boolean
  late:boolean
  rain:boolean
  night:boolean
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
  private packs=new Map<string,readonly (Line|Talk)[]>()
  /** The last things said, so that no line turns up twice in a few minutes by another route. */
  private recent:Line[]=[]
  private who?:Character
  private hello=false
  private quiet=0
  private chat=0
  private solo:number
  private fast=0
  private slow=0
  private clock=0
  private horn=false
  constructor(private random:()=>number=Math.random){this.solo=34+random()*22}
  /** A new passenger settles in before making conversation. The driver may welcome them first. */
  start(who?:Character,hello=false){
    this.who=who
    this.hello=hello&&this.random()<.7
    this.chat=12+this.random()*7
    this.fast=this.slow=0
    this.rest.delete('late')
  }
  private ready(kind:string,seconds:number){
    if((this.rest.get(kind)??-1)>this.clock)return false
    this.rest.set(kind,this.clock+seconds)
    return true
  }
  private pack<T extends Line|Talk>(name:string,list:readonly T[]):{all:T[],fresh:T[]}{
    let all=this.packs.get(name) as T[]|undefined
    if(!all?.length)this.packs.set(name,all=list.slice())
    return {all,fresh:all.filter(item=>!(typeof item==='string'?[item]:item as Talk).some(line=>this.recent.includes(line as Line)))}
  }
  /** Everything in a list comes up once before any of it comes up again. */
  private deal<T extends Line|Talk>(name:string,list:readonly T[]):T{
    const {all,fresh}=this.pack(name,list),from=fresh.length?fresh:all
    const item=from[Math.min(from.length-1,Math.floor(this.random()*from.length))]
    all.splice(all.indexOf(item),1)
    return item
  }
  private line(kind:keyof typeof said):Line{return this.deal(kind,said[kind] as readonly Line[])}
  private topic(d:Drive):Talk{
    if(d.urgent)return this.deal('rushed',rushed)
    if(d.rain&&this.ready('rain',260))return ['rain','d-rain']
    if(d.night&&this.ready('night',420))return ['longshift','d-night']
    if(!this.who)return this.deal('chats',chats)
    const decks:[string,readonly Talk[]][]=[[this.who,own[this.who]],['tales',tales],['chats',chats]]
    const r=this.random(),first=r<.5?0:r<.75?1:2
    // Down to one subject whose answer was just given? Talk about something else first.
    const [name,list]=[decks[first],...decks].find(([name,list])=>this.pack(name,list).fresh.length)??decks[first]
    return this.deal(name,list)
  }
  private thought(d:Drive):Talk{
    if(d.rain&&this.ready('rain',260))return ['d-rain']
    if(d.night&&this.ready('night',420))return ['d-night']
    return this.deal('alone',alone)
  }
  update(dt:number,speed:number,d:Drive):{lines:Line[],urgent:boolean}|undefined{
    this.clock+=dt
    this.quiet=Math.max(0,this.quiet-dt)
    const v=Math.abs(speed),honked=d.horn&&!this.horn
    this.horn=d.horn
    this.fast=v>22?this.fast+dt:0
    this.slow=d.stuck?this.slow+dt:0
    const speak=(lines:Talk,urgent=false)=>{
      this.quiet=7
      this.chat=Math.max(this.chat,13)
      this.solo=Math.max(this.solo,20)
      this.recent=[...this.recent,...lines].slice(-12)
      return {lines:[...lines],urgent}
    }
    // The passenger objects, the driver curses or plays it down, or both.
    const both=(rider:keyof typeof said,driver:keyof typeof said,urgent=false)=>{
      if(!d.riding)return speak([this.line(driver)],urgent)
      const r=this.random()
      return speak(r<.6?[this.line(rider),this.line(driver)]:r<.8?[this.line(rider)]:[this.line(driver)],urgent)
    }
    if((d.hit||d.crash)&&this.ready('hit',5))return d.crash?both('crash','dCrash',true):both('hit','dHit',true)
    if(d.busy)return
    // A pothole is over in a moment, so the remark cannot wait for a pause.
    if(d.hole&&this.ready('hole',15))return both('hole','dHole')
    if(this.quiet)return
    if(d.retort&&this.ready('retort',14))return speak([this.line('dRetort')])
    if(d.stuck&&honked&&this.ready('honk',11))return speak([this.line('dHonk')])
    if(d.riding){
      if(this.hello){
        this.hello=false
        return speak([this.line('dHello')])
      }
      if(d.wrongTurn&&this.ready('turn',40))return speak(['turn','d-shortcut'])
      if(d.passed&&this.ready('passed',50))return speak(this.random()<.6?['wow','d-proud']:['d-proud'])
      if(v>31&&this.ready('mama',45))return speak(['mama','d-relax'])
      if(this.fast>1.6&&!d.urgent&&this.ready('slower',55))return speak(['slower','d-who'])
      if(d.late&&this.ready('late',600))return speak(['hurry','d-chopper'])
    }
    if(this.slow>7&&this.ready('stuck',38)){
      this.slow=0
      return speak([this.line(d.riding&&this.random()<.45?'jam':'dJam')])
    }
    if(d.alone){
      this.solo-=dt
      if(this.solo>0)return
      this.solo=52+this.random()*40
      return speak(this.thought(d))
    }
    if(!d.riding||!d.calm)return
    this.chat-=dt
    if(this.chat>0)return
    this.chat=17+this.random()*13
    return speak(this.topic(d))
  }
}
