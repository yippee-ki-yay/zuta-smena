import type {VehicleState} from '../physics'
import type {Line,Rider} from '../audio/voices'
import topics from './topics.json'
import knowhow from './knowhow.json'
import {subjects,type Subject} from './knowhow'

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
/** What this passenger asks about each subject and what a driver who has read up on it answers, then his own stories. */
export const lore=knowhow as unknown as Readonly<Record<Subject,Readonly<Record<Character,Talk>&{tales:Talk}>>>
/** Which subject a line belongs to. */
const subjectOf=new Map<Line,Subject>(subjects.flatMap(s=>Object.values(lore[s]).flat().map(line=>[line,s] as const)))
/** The ones that also make sense in an empty car. */
const alone:readonly Talk[]=[
  ['d-francuska'],['d-lottery'],['d-city'],['d-parking'],['d-bus'],['d-goodday'],['d-tram'],['d-scooter'],['d-wisdom'],['d-diet']
]
/** Remarks on the drive. Driving fast or into things comes round again and again, so
 * these need the most variety. */
const said={
  greeting:['greeting','greeting2','greeting3','greeting4'],
  rush:['late','late2','late3'],
  thanks:['thanks','thanks2','thanks3','thanks4','thanks5'],
  rough:['rough','rough2','rough3','rough4'],
  fast:['slower','slower2','slower3','slower4','slower5','slower6','slower7','slower8','slower9'],
  flying:['mama','mama2','mama3','mama4','mama5','mama6'],
  turn:['turn','turn2','turn3','turn4','turn5'],
  hurry:['hurry','hurry2','hurry3','hurry4','hurry5','hurry6'],
  hole:['bump','teeth','tank','bump2','bump3','bump4','bump5'],
  hit:['watch','careful','alive','watch2','watch3','watch4','watch5','watch6'],
  crash:['killus','living','killus2','killus3','killus4'],
  jam:['pension','jam','jam2','jam3','jam4'],
  dFast:['d-who','d-relax','d-stroll','d-tyres','d-eyes','d-slowing','d-fallapart'],
  dTurn:['d-shortcut','d-scenic','d-awake'],
  dHurry:['d-chopper','d-piston','d-earlier','d-notrain'],
  dHole:['d-hole','d-axle','d-garage','d-spoon','d-oldhole','d-germany'],
  dHit:['d-damn','d-buff','d-idiot','d-where','d-tough'],
  dCrash:['d-paint','d-bumper','d-damn','d-where','d-tough','d-buff'],
  dRetort:['d-horn','d-blow','d-licence','d-late','d-idiot','d-over'],
  dJam:['d-faster','d-parked','d-carpet'],
  dHonk:['d-faster','d-carpet','d-idiot','d-licence'],
  dHello:['d-buckle','d-notime'],
  dDunno:['d-dunno','d-dunno2','d-dunno3','d-dunno4'],
  impressed:['impressed','impressed2','impressed3','laugh','true']
} satisfies Record<string,Talk>
/** Only true from the seat of a Yugo. */
const zastava=new Set<string>(['d-tough','d-yugo','d-goodday','d-zika','d-fallapart'])
export const remarks:Readonly<Record<keyof typeof said,Talk>>=said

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
/** What is said, and the subject it turns on if that is one the driver can learn. */
export interface Said{lines:Line[];urgent:boolean;subject?:Subject;known?:boolean}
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
  private stock=true
  private known:readonly Subject[]=[]
  constructor(private random:()=>number=Math.random){this.solo=34+random()*22}
  /** A new passenger settles in before making conversation. The driver may welcome them first. */
  start(who?:Character,hello=false){
    this.who=who
    this.hello=hello&&this.random()<.7
    this.chat=12+this.random()*7
    this.fast=this.slow=0
    this.rest.delete('late')
  }
  /** The driver only brags about the Yugo while he has one. */
  behind(car:string){
    if(this.stock===(car==='yugo'))return
    this.stock=!this.stock
    this.packs.clear()
  }
  /** What the driver can hold forth on from now on. */
  knows(known:readonly Subject[]){
    if(known.join()===this.known.join())return
    this.known=[...known]
    for(const name of this.packs.keys())if(name.startsWith('lore'))this.packs.delete(name)
  }
  /** A subject from Žika's shelf: something the driver can answer, or something he cannot. */
  private learned(who:Character):Talk|undefined{
    const known=this.known,missing=subjects.filter(s=>!known.includes(s))
    // Each subject learned comes up three times as often as one that is not.
    const share=3*known.length/(3*known.length+missing.length)
    if(this.random()<share){
      const name='lore-'+who,list=known.flatMap(s=>[lore[s][who],...lore[s].tales.map(line=>[line])])
      if(this.pack(name,list).fresh.length)return [...this.deal(name,list),this.line('impressed')]
    }else if(this.ready('dunno',150)){
      return [this.deal('lore?'+who,missing.map(s=>lore[s][who]))[0],this.line('dDunno')]
    }
  }
  private ready(kind:string,seconds:number){
    if((this.rest.get(kind)??-1)>this.clock)return false
    this.rest.set(kind,this.clock+seconds)
    return true
  }
  private pack<T extends Line|Talk>(name:string,list:readonly T[]):{all:T[],fresh:T[]}{
    let all=this.packs.get(name) as T[]|undefined
    if(!all?.length)this.packs.set(name,all=list.filter(item=>this.stock||!(typeof item==='string'?[item]:item as Talk).some(line=>zastava.has(line))))
    return {all,fresh:all.filter(item=>!(typeof item==='string'?[item]:item as Talk).some(line=>this.recent.includes(line as Line)))}
  }
  /** Everything in a list comes up once before any of it comes up again. */
  private deal<T extends Line|Talk>(name:string,list:readonly T[]):T{
    const {all,fresh}=this.pack(name,list),from=fresh.length?fresh:all
    const item=from[Math.min(from.length-1,Math.floor(this.random()*from.length))]
    all.splice(all.indexOf(item),1)
    return item
  }
  /** One way of putting it, not used again until all the others have been. */
  line(kind:keyof typeof said):Line{return this.deal(kind,said[kind] as readonly Line[])}
  private topic(d:Drive):Talk{
    if(d.urgent)return this.random()<.25?['fastest','d-fastest']:[this.line('hurry'),this.line('dHurry')]
    if(d.rain&&this.ready('rain',260))return ['rain','d-rain']
    if(d.night&&this.ready('night',420))return ['longshift','d-night']
    if(!this.who)return this.deal('chats',chats)
    if(this.random()>(this.known.length?.6:.85)){
      const talk=this.learned(this.who)
      if(talk)return talk
    }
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
  update(dt:number,speed:number,d:Drive):Said|undefined{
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
      const subject=lines.map(line=>subjectOf.get(line)).find(Boolean)
      return {lines:[...lines],urgent,...subject&&{subject,known:this.known.includes(subject)}}
    }
    // The passenger objects, the driver curses or plays it down, or both.
    const both=(rider:keyof typeof said,driver:keyof typeof said,urgent=false)=>{
      if(!d.riding)return speak([this.line(driver)],urgent)
      // A passenger who has just complained leaves the next few knocks to the driver.
      if(!this.ready('grumble',24))return speak([this.line(driver)],urgent)
      const r=this.random()
      return speak(r<.6?[this.line(rider),this.line(driver)]:r<.8?[this.line(rider)]:[this.line(driver)],urgent)
    }
    if((d.hit||d.crash)&&this.ready('hit',7))return d.crash?both('crash','dCrash',true):both('hit','dHit',true)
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
      if(d.wrongTurn&&this.ready('turn',100))return speak([this.line('turn'),this.line('dTurn')])
      if(d.passed&&this.ready('passed',50))return speak(this.random()<.6?['wow','d-proud']:['d-proud'])
      // One remark about the speed covers a good while, however fast it gets.
      const flying=v>31
      if((flying||this.fast>1.6&&!d.urgent)&&this.ready('pace',110+this.random()*70)){
        const remark=this.line(flying?'flying':'fast')
        return speak(this.random()<.7?[remark,this.line('dFast')]:[remark])
      }
      if(d.late&&this.ready('late',600)&&this.random()<.6)return speak([this.line('hurry'),this.line('dHurry')])
    }
    if(this.slow>7&&this.ready('stuck',55)){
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
