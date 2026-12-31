import {clamp} from '../geo'
import type {VehicleState} from '../physics'
import script from './cast.json'

/** Words and sounds that belong to one of the riders below. Their recordings carry the same names. */
export type CastLine=keyof typeof script
export type CastId='gane'|'nigel'|'jovana'|'lana'|'marija'
export const inCast=(line:string):line is CastLine=>line in script
/** A sound that happens in the cab. It has no caption. */
export const isEffect=(line:string)=>line.startsWith('fx-')

export interface Role{
  name:string
  female:boolean
  /** What the phone says about them. */
  tag:string
  /** Their patience, against an ordinary rider's. */
  time:number
  /** Where they go. Anywhere, if left out. */
  drops?:readonly string[]
  /** They want the nearest of those places. */
  nearest?:boolean
}
export const roles:Readonly<Record<CastId,Role>>={
  gane:{name:'Gane',female:false,tag:'Drunk',time:3},
  nigel:{name:'Nigel',female:false,tag:'Tourist',time:1.9,
    drops:['republika','kalemegdan','saborna','konak','moskva','skadarlija','skupstina','zoo','tehnika','marko','muzej-yu','tesla','hram','savremena']},
  jovana:{name:'Jovana',female:true,tag:'Runaway bride',time:1.6,drops:['bas','prokop','marina','savski','pancevac','hipodrom','autokomanda','kej']},
  lana:{name:'Lana',female:true,tag:'Live stream',time:1.6,
    drops:['usce','galerija','kula','beton','zappa','cetinjska','dorcol-plac','kafa','west65','delta','diner','ada-mall','big','ada']},
  marija:{name:'Marija',female:true,tag:'In labour',time:1.5,drops:['majka','vmc','dz-karaburma'],nearest:true}
}
const order=Object.keys(roles) as CastId[]
/** Every third call, once the driver has done the first three rides. They take turns. */
export const castFor=(id:number,trip:number):CastId|undefined=>trip>3&&id%3===2?order[Math.floor(id/3+order.length-1)%order.length]:undefined

export interface Scene{
  /** Somebody is talking. */
  busy:boolean
  /** No stop coming up, and time in hand for a chat. */
  calm:boolean
  hit:boolean
  /** A wheel went into a pothole. */
  hole:boolean
  /** Got past another car cleanly. */
  passed:boolean
  wrongTurn:boolean
  horn:boolean
  radio:boolean
  /** Metres to the stop. */
  ahead:number
}
export type Says={lines:CastLine[];urgent:boolean}
type Talk=readonly CastLine[]
const round=(n:number)=>10*Math.round(n/10)
/** How hard the car is thrown about, in g. */
const shove=(s:VehicleState)=>Math.hypot(s.lateralG||0,s.longitudinalG||0)
const knock=(s:VehicleState)=>s.impacts.reduce((n,i)=>Math.max(n,i.energy),0)

/** One rider's whole ride: what they say, what they want from the driver, and what it pays. */
export abstract class Act{
  /** From 0 to 1, for the bar on the phone. */
  level=0
  /** The bar has reached the part that matters now. */
  alarm=false
  /** On top of the fare and the usual tip. */
  bonus=0
  /** It went wrong. There is no tip, and nothing on top. */
  spoiled=false
  protected clock=0
  private next?:Says&{left:number}
  private rests=new Map<string,number>()
  private quiet=9
  private told=0
  constructor(readonly who:CastId,protected chats:readonly Talk[]){}
  /** What to do. It stays still while the numbers in the detail change. */
  abstract get hint():string
  abstract get detail():string
  /** For the receipt. */
  abstract get result():string
  /** Added to the fare itself, or taken off it. */
  get extra(){return 0}
  get farewell():Talk{return [this.line(this.spoiled?'bye-bad':'bye')]}
  get after():Talk{return [('d-'+this.line(this.spoiled?'after-bad':'after')) as CastLine]}
  hello(again:boolean):Talk{
    const line=this.line(again?'again':'hello')
    return [line,'d-'+line as CastLine]
  }
  get tooLate():Talk{return [this.line('late')]}
  /** The driver has a move of his own to make. */
  get open(){return false}
  /** He makes it. True if this was the moment for it. */
  press(){return false}
  protected line(name:string){return this.who+'-'+name as CastLine}
  protected say(lines:Talk,urgent=false){
    if(urgent||!this.next?.urgent)this.next={lines:[...lines],urgent,left:5}
  }
  protected ready(what:string,seconds:number){
    if((this.rests.get(what)??-1)>this.clock)return false
    this.rests.set(what,this.clock+seconds)
    return true
  }
  protected abstract play(dt:number,s:VehicleState,d:Scene):void
  protected struck(){this.say([this.line('hit')],true)}
  protected jolted(){this.say([this.line('bump')])}
  update(dt:number,s:VehicleState,d:Scene):Says|undefined{
    this.clock+=dt
    if(d.hit&&this.ready('hit',14))this.struck()
    else if(d.hole&&this.ready('hole',26))this.jolted()
    this.play(dt,s,d)
    const {next}=this
    if(next){
      if(next.urgent||!d.busy){
        this.next=undefined
        this.quiet=Math.max(this.quiet,5)
        return {lines:next.lines,urgent:next.urgent}
      }
      // A remark that had to wait this long is about something long gone.
      if((next.left-=dt)<=0)this.next=undefined
      return
    }
    if(d.busy||!d.calm||this.told>=this.chats.length)return
    this.quiet-=dt
    if(this.quiet>0)return
    this.quiet=8
    return {lines:[...this.chats[this.told++]],urgent:false}
  }
}

/** Been at a slava since yesterday. Hard bends, braking and bumps stir his stomach. */
export class Gane extends Act{
  private stomach=0
  private load=0
  private asked=false
  private stops=0
  private sang=false
  constructor(){super('gane',[['gane-slava','d-gane-slava'],['gane-wife','d-gane-wife'],['gane-pig','d-gane-pig'],['gane-dance','d-gane-dance'],['gane-love','d-gane-love']])}
  get hint(){return this.spoiled?'Too late':this.asked?'Stop for air!':'Drive gently'}
  get detail(){return this.spoiled?'The seat needs cleaning':'Stomach '+Math.round(this.stomach*100)+'%'+(this.sang?' · Singing helps':' · Brake and turn gently')}
  get result(){return this.spoiled?'Cleaning −300':'Clean seats +'+this.reward}
  private get reward(){return this.stops?250:350}
  get extra(){return this.spoiled?-300:0}
  protected play(dt:number,s:VehicleState,d:Scene){
    if(this.spoiled){this.level=1;return}
    // A tap on a digital pedal can briefly reach full braking force.
    // Count sustained load, leaving impacts to the separate knock below.
    const still=Math.abs(s.speed)<.6
    this.load=still?0:this.load+(Math.min(1,shove(s))-this.load)*(1-Math.exp(-dt/.35))
    this.stomach+=dt*Math.max(0,this.load-.4)*.2
    this.stomach+=Math.min(.16,knock(s)*1.1)
    // Air does him good, and so does a song.
    if(still)this.stomach-=dt*.13
    else if(this.load<.35)this.stomach-=dt*(d.radio?.026:.015)
    this.stomach=clamp(this.stomach)
    if(d.radio&&!this.sang&&this.clock>6){this.sang=true;this.say(['gane-sing'])}
    if(this.stomach>=1){
      this.spoiled=this.alarm=true;this.asked=false
      this.bonus=50
      this.say(['fx-gane-retch','gane-sick','d-gane-sick'],true)
    }else if(this.stomach>.78&&!this.asked){
      this.asked=true
      this.say(['fx-gane-hiccup','gane-stop','d-gane-stop'],true)
    }else if(this.asked&&this.stomach<.3){
      this.asked=false;this.stops++
      this.say(['gane-air'],true)
    }else if(this.stomach>.42&&!this.asked&&this.ready('queasy',17))this.say(['fx-gane-hiccup',this.ready('first',1e9)?'gane-queasy':'gane-queasy2'])
    if(!this.spoiled){this.bonus=this.reward;this.alarm=this.asked}
    this.level=this.stomach
  }
}

/** What the driver can think of to charge a foreigner for. */
export const fees:readonly {price:number;talk:Talk}[]=[
  {price:150,talk:['d-nigel-today','nigel-today']},
  {price:150,talk:['d-nigel-luggage','nigel-luggage']},
  {price:200,talk:['d-nigel-air','nigel-air']},
  {price:250,talk:['d-nigel-cobbles','nigel-cobbles']},
  {price:300,talk:['d-nigel-museum','nigel-museum']},
  {price:400,talk:['d-nigel-airport','nigel-airport','d-nigel-airport2']}
]
/** Believes everything he is told, up to a point. Each fee on the meter brings it nearer. */
export class Nigel extends Act{
  private doubt=0
  private added=0
  private wait=0
  private asking=false
  constructor(){super('nigel',[['nigel-guide','d-nigel-guide'],['nigel-rakija','d-nigel-rakija'],['nigel-honking','d-nigel-honking'],['nigel-lunch','d-nigel-lunch'],['nigel-retired','d-nigel-retired']])}
  get total(){return fees.slice(0,this.added).reduce((n,f)=>n+f.price,0)}
  /** The driver can put something on the meter. */
  get open(){return !this.spoiled&&this.added<fees.length}
  get hint(){return this.spoiled?'He knows the price':this.open?'Add a fee':'Nothing left to charge for'}
  get detail(){return this.spoiled?'Extras struck off':'Extras +'+this.total+' · Suspicion '+Math.round(this.doubt*100)+'%'}
  get result(){return this.spoiled?'Extras refused':this.added?'Extras +'+this.total:'Honest fare +'+this.bonus}
  get extra(){return this.spoiled?0:this.total}
  get farewell():Talk{return this.spoiled||this.added?super.farewell:['nigel-bye-honest']}
  get after():Talk{return this.spoiled||this.added?super.after:['d-nigel-after-honest']}
  press(){
    if(!this.open||this.wait>0||this.asking)return false
    this.asking=true
    return true
  }
  protected play(dt:number,s:VehicleState,d:Scene){
    this.wait=Math.max(0,this.wait-dt)
    if(this.spoiled){this.level=1;return}
    // Moving, he looks out of the window. Standing still, he looks at the meter.
    this.doubt+=dt*(Math.abs(s.speed)>5?-.017:this.added?.008:0)
    if(d.wrongTurn&&this.ready('turn',30)){this.doubt+=.12;this.say(['nigel-turn','d-nigel-turn'])}
    if(this.asking){
      this.asking=false;this.wait=6
      const fee=fees[this.added++]
      this.doubt=Math.max(0,this.doubt)+.27+.02*this.added
      if(this.doubt<1)this.say(['fx-nigel-meter',...fee.talk],true)
    }
    this.doubt=clamp(this.doubt)
    if(this.doubt>=1){
      this.spoiled=this.alarm=true
      this.bonus=0
      this.say(['fx-nigel-tap','nigel-caught','d-nigel-caught'],true)
    }else{
      if(this.doubt>.78&&this.ready('app',22))this.say(['nigel-app'])
      else if(this.doubt>.5&&this.ready('hmm',40))this.say(['nigel-hmm','d-nigel-hmm'])
      // An honest driver is such a surprise that it pays, too.
      this.bonus=this.added?0:200
      this.alarm=this.doubt>.6
    }
    this.level=this.doubt
  }
  protected jolted(){this.say(['nigel-bump','d-nigel-bump'])}
}

/** Left her own wedding by the window. The guests are in their cars and coming after her. */
export class Jovana extends Act{
  private lead=110
  private best=false
  private honked=false
  constructor(){super('jovana',[['jovana-window','d-jovana-window'],['jovana-guests','d-jovana-guests'],['jovana-mother','d-jovana-mother'],['jovana-score','d-jovana-score'],['jovana-trumpet','d-jovana-trumpet']])}
  get hint(){return this.spoiled?'The wedding caught up':this.alarm?'Lose the wedding!':'Keep moving'}
  get detail(){return this.spoiled?'They only want the dress':this.lead>=220?'No sign of the wedding':'The wedding is '+Math.round(this.lead)+' m behind'}
  get result(){return this.spoiled?'Dress returned':'Got away +'+this.bonus}
  protected play(dt:number,s:VehicleState,d:Scene){
    if(this.spoiled){this.level=1;return}
    // They know the city, but they stop to toast. Pulling in for the drop-off is safe.
    if(this.clock>7&&d.ahead>70)this.lead=clamp(this.lead+dt*clamp(Math.abs(s.speed)-9.5,-5.5,10),0,220)
    if(d.hit&&this.ready('slowed',2))this.lead-=18
    if(d.horn&&!this.honked){
      this.lead-=15
      if(this.ready('honk',30))this.say(['jovana-honk'])
    }
    this.honked=d.horn
    if(this.lead<=0){
      this.lead=0
      this.spoiled=this.alarm=true;this.bonus=0
      this.say(['fx-jovana-ring','jovana-caught','d-jovana-caught'],true)
    }else{
      this.alarm=this.lead<55
      if(this.alarm&&this.ready('near',22))this.say(this.ready('first',1e9)?['fx-jovana-convoy','jovana-near','d-jovana-near']:['fx-jovana-convoy','jovana-near2'],true)
      if(this.lead>=200&&!this.best){this.best=true;this.say(['jovana-lost','d-jovana-lost'])}
      this.bonus=this.lead>150?450:300
    }
    this.level=1-this.lead/220
  }
}

type Trick='speed'|'pass'|'horn'|'slide'|'nitro'|'hit'
const worth:Readonly<Record<Trick,number>>={speed:160,pass:260,horn:70,slide:200,nitro:240,hit:180}
/** Live on the phone, and the viewers want a show. Doing the same thing twice bores them. */
export class Lana extends Act{
  private viewers=80
  private times:Partial<Record<Trick,number>>={}
  private idle=0
  private fast=0
  private top=false
  get reachedThousand(){return this.top}
  private honked=false
  constructor(){super('lana',[['lana-chat','d-lana-chat'],['lana-gummies','d-lana-gummies'],['lana-mum','d-lana-mum'],['lana-filter','d-lana-filter']])}
  get hint(){return this.alarm?'They are leaving!':'Put on a show'}
  get detail(){return Math.round(this.viewers)+' viewers · Speed, slides, passes, nitro, horn'}
  get result(){return Math.round(this.viewers)+' viewers'+(this.bonus?' +'+this.bonus:'')}
  private trick(kind:Trick,lines:Talk,rest=6){
    if(!this.ready(kind,rest))return
    const n=this.times[kind]??0
    this.times[kind]=n+1
    this.viewers+=worth[kind]*.62**n
    this.idle=0
    if(n<2)this.say(n?lines:['fx-lana-hearts',...lines],kind==='hit')
  }
  protected struck(){this.trick('hit',['lana-hit','d-lana-hit'],0)}
  protected play(dt:number,s:VehicleState,d:Scene){
    const v=Math.abs(s.speed)
    this.fast=v>22?this.fast+dt:0
    if(this.fast>1.4)this.trick('speed',['lana-speed'],12)
    if(d.passed)this.trick('pass',['lana-pass'],1)
    if(d.horn&&!this.honked)this.trick('horn',['lana-horn'],4)
    this.honked=d.horn
    if(v>8&&Math.abs(s.sideSpeed||0)>2.4)this.trick('slide',['lana-slide'])
    if((s.boost||0)>.6)this.trick('nitro',['lana-nitro'],9)
    this.idle+=dt
    if(this.idle>9)this.viewers=Math.max(3,this.viewers*Math.exp(-dt*.05))
    this.alarm=this.idle>9
    if(this.alarm&&this.ready('bored',24))this.say(['fx-lana-leaving','lana-bored','d-lana-bored'])
    if(this.viewers>=1000&&!this.top){this.top=true;this.say(['fx-lana-hearts','lana-thousand','d-lana-thousand'],true)}
    this.bonus=this.viewers<150?0:Math.min(600,round(this.viewers*.4))
    this.spoiled=this.viewers<150
    this.level=clamp(this.viewers/1000)
  }
}

/** Two rides in one: as fast as it goes, and then, for a few seconds at a time, as gentle as it goes. */
export class Marija extends Act{
  private until=13
  private pain=0
  private strain=0
  private count=0
  private smooth=0
  get smoothCount(){return this.smooth}
  constructor(){super('marija',[['marija-husband','d-marija-husband'],['marija-name','d-marija-name'],['marija-doctor','d-marija-doctor'],['marija-burek','d-marija-burek']])}
  get hint(){return this.alarm?'Gently now!':'Go, go, go!'}
  get detail(){return this.alarm?'Contraction · '+Math.ceil(this.pain)+' s':'Next contraction in '+Math.ceil(this.until)+' s'}
  get result(){return this.smooth+' of '+this.count+' contractions +'+this.bonus}
  protected play(dt:number,s:VehicleState){
    if(this.pain>0){
      this.pain=Math.max(0,this.pain-dt)
      // The first moments are for getting off the gas.
      if(this.pain<5.5){
        this.strain+=dt*Math.max(0,shove(s)-.3)*2.4+(Math.abs(s.speed)>17?dt*.5:0)
        if(knock(s)>.03)this.strain=1
      }
      if(this.strain>=1){this.over(false);return}
      if(!this.pain){this.over(true);return}
      this.level=this.pain/7.5
      return
    }
    this.until-=dt
    this.level=clamp(1-this.until/this.gap)
    if(this.until>0)return
    this.pain=7.5;this.strain=0;this.alarm=true
    this.say(this.count%2?['marija-coming2','fx-marija-breathing']:['marija-coming','fx-marija-breathing','d-marija-coming'],true)
  }
  /** They come closer together. */
  private get gap(){return Math.max(10,20-2.5*this.count)}
  private over(calm:boolean){
    this.count++
    this.pain=0;this.alarm=false
    if(calm)this.smooth++
    this.say([calm?this.smooth%2?'marija-eased':'marija-eased2':(this.count-this.smooth)%2?'marija-ouch':'marija-ouch2'],true)
    this.until=this.gap
    this.bonus=Math.min(500,this.smooth*100)
    // More rough ones than smooth ones, and the child gets a different name.
    this.spoiled=this.smooth*2<this.count
  }
}

const parts:Readonly<Record<CastId,new()=>Act>>={gane:Gane,nigel:Nigel,jovana:Jovana,lana:Lana,marija:Marija}
export const perform=(who:CastId)=>new parts[who]()
