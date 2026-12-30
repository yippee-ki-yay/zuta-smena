import {season} from '../winter/season'
import {clamp,dist,inside,type Roads,type XZ} from '../geo'
import {flatOut} from './shortcut'
import {Navigation,routeBetween,type Destination,type Route,type Position} from '../navigation'
import type {VehicleState} from '../physics'
import {reading,script,type Line,type Clip,type Voice} from '../audio/voices'
import {castFor,isEffect,perform,roles,type Act,type CastId} from './cast'
import {CleanPass} from './clean-pass'
import {CabTalk,characterOf,type Drive} from './banter'
import {ShiftBook} from './ledger'
import {PassengerStory,hasDetour,rushOrder,noHurry,type Signals} from './stories'
import {stops,type TaxiStop} from './stops'
import {tiers,longRate,premiumCall,premiumRate,type Tier} from './reputation'

export type Duty='offer'|'pickup'|'boarding'|'riding'|'leaving'|'receipt'|'missed'|'off'|'wrecked'
type Caption={text:string,time:number,driver:boolean}
type Quote={price:number; duration:number; distance:number}
export type KeyVisit={id:number;x:number;z:number;heading:number;elapsed:number}
type Fare=Quote&{
  id:number; name:string; female:boolean; pickup:TaxiStop; drop:TaxiStop
  intro:boolean; original?:Quote; detour?:Quote
  via?:TaxiStop; urgent:boolean; relaxed:boolean
  /** A rider the dispatcher only sends to drivers it trusts. Pays half as much again. */
  premium?:boolean
  /** One of the riders with a story of their own. */
  cast?:CastId
}
export type RideCue='request'|'accept'|'open'|'close'|'talk'|'success'|'late'|'fail'|'time'|'crash'|'bonus'
export interface PassengerCue{
  id:number;name:string;female:boolean;x:number;z:number;heading:number
  cast?:CastId
  stage:'offer'|'pickup'|'boarding'|'riding'|'leaving';talking:boolean;mouth?:number
}

export const shiftStart={x:792.042,z:204.236,h:-.8755057}
/** A big tip against the fare, and the least one a rider leaves. */
export const bakshishShare=.6
export const bakshishFloor=150
export const maxLateShare=.5
const at=(id:string)=>stops.find(p=>p.id===id)!
// Mila's trip is easier. Flat out it takes about two fifths of its time.
const first:Fare={id:1,name:'Mila',female:true,pickup:at('madera'),drop:at('skupstina'),intro:true,
  price:450,distance:432,duration:64,urgent:false,relaxed:false}
const women=['Jelena','Milica','Vesna','Anja','Mina','Nataša','Zorica','Teodora','Ivana','Sonja','Nina','Nevena']
const men=['Milan','Dragan','Aleksa','Đorđe','Saša','Filip','Nemanja','Stefan','Vlada','Marko','Dušan','Luka']
export const clock=(seconds:number)=>{
  const n=Math.max(0,Math.ceil(seconds))
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
const goal=(p:TaxiStop,curb=true):Destination=>({...p,detail:p.street,curb})
const destinationLine=(stop:TaxiStop):Clip=>`to-${stop.id}`
const titleOf=(stop:TaxiStop)=>stop.title.split(' · ')[0]
// Women and men arrive two at a time, which also selects the voice. Count
// the riders of each group separately, so fares numbered in a row never
// share a name and all twelve come up before one returns. Fare two is
// still Dušan.
export function selectName(k:number){
  const female=k%4===1||k%4===0
  const table=female?women:men
  const turn=Math.floor(k/4)*2+k%2
  return {name:table[(turn*7+10)%table.length],female}
}
function position(roads:Roads,p:TaxiStop){
  return {...p,y:roads.land.at(p.x,p.z)}
}
export function approach(roads:Roads,s:Position,stop:TaxiStop){
  return routeBetween(roads,s,goal(stop))||routeBetween(roads,s,goal(stop,false))
}
const felt=(i:{speed:number,energy:number})=>i.speed>1.4&&i.energy>.002
/** Above this a knock is a proper crash, with a dent to swear about. */
const bent=.12
// An unhurried drive that stops at the lights. The wait at the pickup is based on it.
function timeFor(route:Route){
  let seconds=0,last=0
  for(const leg of route.legs){
    const h=leg.seg.angle+(leg.rev?Math.PI:0)
    if(leg.seg.a.signal&1||leg.seg.b.signal&1)seconds+=2.6
    if(seconds>0&&Math.cos(h-last)<.83)seconds+=1.75
    seconds+=leg.distance/clamp((leg.seg.road.limit||36)/4.3,5,14)
    last=h
  }
  return seconds
}

// Seconds a fast driver needs on an empty road without waiting at the lights.
// Fitted to 25 fares driven in the physics at up to 1.6 times the limit, and
// within about 15% of nearly all of them.
function briskTime(route:Route){
  let seconds=20,last:number|undefined
  for(const {seg,rev,distance} of route.legs){
    const h=seg.angle+(rev?Math.PI:0)
    if(seg.road.bits&8)seconds+=distance/2.7
    else{
      if(last!==undefined&&Math.cos(h-last)<.88)seconds+=4.5
      seconds+=distance/Math.min(20,(seg.road.limit||36)/2.4)
    }
    last=h
  }
  return seconds
}
/** The rider's patience: about four fifths of a fast drive that skips the lights. A ride
 * that even the stock Yugo could not make by breaking every rule gets what that takes,
 * and a little under half as much again for the traffic. */
function patience(roads:Roads,brisk:number,urgent:boolean,...stops:Position[]){
  let least=0
  for(let i=1;i<stops.length;i++)least+=flatOut(roads,stops[i-1],stops[i])??0
  return Math.round(Math.max(brisk*(urgent?.71:.79),least*(urgent?1.39:1.45))*(season.on?1.18:1)/5)*5
}

/** `standing` is the driver's tier. A rookie's fares are the ones the game has always had. */
export function makeFare(roads:Roads,s:Position,id:number,avoid?:TaxiStop,trip=id,standing:Tier=tiers[0]):Fare|undefined{
  const openingReturn=id===2&&trip===2&&avoid?.id==='skupstina'&&dist(s,avoid)<75
  const candidates=openingReturn?[at('dvor')]:stops.filter(p=>p.id!==avoid?.id)
  const toward=(a:TaxiStop)=>(a.x-s.x)*Math.sin(s.heading)-(a.z-s.z)*Math.cos(s.heading)
  const cost=(p:TaxiStop)=>dist(s,p)+Math.max(0,64-toward(p))*.63
  candidates.sort((a,b)=>cost(a)-cost(b))
  let pickup:TaxiStop|undefined,score=Infinity
  for(const q of candidates.slice(0,6)){
    const d=dist(q,s)
    if(d>score*1.35)break
    const path=approach(roads,s,q)
    if(!path)continue
    const key=path.distance+(d<13?0:Math.max(0,80-toward(q)))+d*.12
    if(key<score){score=key;pickup=q}
  }
  if(!pickup)return
  const cast=castFor(id,trip),role=cast&&roles[cast]
  const urgent=!role&&rushOrder(id),relaxed=!role&&noHurry(id)
  const from=position(roads,pickup),detour=!role&&hasDetour(trip)
  // Fare two uses a real shared approach through Terazije. The detour
  // branches at the square, leaving time to change lanes after the call.
  const scripted=id===2&&trip===2&&pickup.id==='dvor'
  // Drivers with a name get the long runs: two of every seven calls go far across town.
  const far=standing.long&&trip>3&&!role?[0,0,3400,0,0,4100,0][id%7]:0
  const target=trip===2?1050:trip===3?1420:far||[1650,2450,940,1350,2600,1300,1820][id%7]
  const premium=!role&&premiumCall(standing,trip,urgent)
  const pay=standing.rate*(premium?premiumRate:1)*(far?longRate:1)
  const fee=(metres:number,stop=false)=>10*Math.round((25+metres*.023+(urgent?13:0)+(stop?11:0))*pay)
  const fit=(p:TaxiStop)=>Math.abs(target*.76-dist(p,from))+.12*dist(p,from)
  let list=stops.filter(p=>p!==pickup&&p!==avoid&&dist(p,from)>360).sort((a,b)=>fit(a)-fit(b))
  if(role?.drops)list=list.filter(p=>role.drops!.includes(p.id))
  if(role?.nearest)list.sort((a,b)=>dist(a,from)-dist(b,from))
  // A rider with a story gets the time it needs.
  const who=role?{name:role.name,female:role.female,cast}:selectName(id)
  const wait=(brisk:number,...along:Position[])=>5*Math.round(patience(roads,brisk,urgent,...along)*(role?.time??1)/5)
  // A skipped offer always proposes a different job, including at the same rank.
  if(scripted)list.sort((a,b)=>Number(b.id==='republika')-Number(a.id==='republika'))
  const pivot=scripted||role?.nearest?0:(id*17)%Math.min(8,list.length)
  let fallback:Fare|undefined
  for(let j=0;j<Math.min(10,list.length);j++){
    const drop=list[(pivot+j)%list.length]
    const direct=approach(roads,from,drop)
    if(!direct||direct.distance<230)continue
    if(direct.distance>target*2.1){
      if(!fallback||direct.distance<fallback.distance){
        const price=fee(direct.distance)
        const duration=wait(briskTime(direct),from,position(roads,drop))
        fallback={id,...who,pickup,drop,intro:false,distance:direct.distance,price,urgent,relaxed,duration,premium}
      }
      continue
    }
    let via:TaxiStop|undefined,distance=direct.distance,travel=briskTime(direct)
    // Choose a physically reachable request with a meaningful detour.
    if(detour){
      const middle=direct.points[Math.max(0,Math.floor(direct.points.length*.56))]
      const options=stops.filter(p=>p!==pickup&&p!==drop&&dist(from,p)>173&&dist(drop,p)>184)
        .sort((a,b)=>dist(a,middle)-dist(b,middle))
      if(scripted)options.sort((a,b)=>Number(b.id==='skadarlija')-Number(a.id==='skadarlija'))
      for(const p of options.slice(0,7)){
        const one=approach(roads,from,p)
        if(!one||one.distance<210||one.distance>direct.distance*.94+280)continue
        // A change of plans should change the next turn without asking
        // a moving cab to reverse on a one-way road just passed.
        let overlap=0
        for(let k=0;k<one.legs.length&&k<direct.legs.length;k++){
          const l=one.legs[k],r=direct.legs[k]
          if(l.seg!==r.seg||l.rev!==r.rev)break
          overlap+=Math.min(l.distance,r.distance)
        }
        if(overlap<103)continue
        const two=approach(roads,position(roads,p),drop)
        if(!two)continue
        const total=one.distance+two.distance
        if(total<direct.distance+85||total>direct.distance*1.69+320)continue
        via=p;distance=total;travel=briskTime(one)+briskTime(two);break
      }
    }
    const price=fee(distance,!!via)
    const end=position(roads,drop)
    const duration=wait(travel,from,...(via?[position(roads,via)]:[]),end)
    const candidate:Fare={id,...who,pickup,drop,intro:false,via,distance,price,urgent,relaxed,duration,premium}
    if(via){
      const original={distance:direct.distance,price:fee(direct.distance),
        duration:patience(roads,briskTime(direct),urgent,from,end)}
      candidate.detour={distance,price,duration:Math.max(duration,original.duration+15)}
      candidate.original=original
      Object.assign(candidate,original)
    }
    if(!detour||via)return candidate
    if(!fallback||distance<fallback.distance)fallback=candidate
  }
  return fallback
}

export class TaxiShift{
  stage:Duty='off'
  fare:Fare=first
  readonly rides:Navigation
  book=new ShiftBook()
  readonly story=new PassengerStory()
  /** The ride of a rider with a story, up to the next fare. */
  act?:Act
  /** Those the driver has met since the game was opened. */
  private met=new Set<CastId>()
  private closing=false
  remaining=0
  budget=0
  elapsed=0
  message=''
  messageFor=0
  /** The current caption belongs to the driver. */
  driverSpeaking=false
  private captions:Caption[]=[]
  private readonly talk:CabTalk
  private detours=0
  private praised=0
  /** What the passenger says on getting in, chosen in time to load it. */
  private hello:Line='greeting'
  charge=0
  tip=0
  drivingTip=0
  private smoothness=1
  private jolt=0
  readonly passes=new CleanPass()
  /** Chance of a big tip, from the parts on the car and what the rider was offered. Asked once for each ride paid. */
  charm=()=>0
  /** The big tip in the last ride's pay, if the rider left one. */
  bakshish=0
  /** The rider saw the taxi hit someone, and leaves nothing on top of the fare. */
  tipless=false
  stars=5
  reason=''
  /** What the last ride did to the driver's standing, and the tier it reached, if any. */
  standing=0
  promoted=''
  /** On the old map, where nobody calls a taxi. */
  outside=false
  /** What the edge of the taxi zone took off the phone: an offer, or the search for one. */
  private paused?:'offer'|'search'
  private serial=1
  private viaDone=false
  private asked=false
  private clockWarn=false
  private stopFor=0
  private lastHit=0
  private nearDist=Infinity
  private viaAt=0
  private meter=0
  private handoff=-1
  /** Where a rider who has had enough gets out. */
  private exit?:KeyVisit
  /** The ride a wreck broke off, for a driver with a life to spend. */
  private cut?:{stage:'pickup'|'riding';elapsed:number;meter:number;clockWarn:boolean}
  private approachHint=''
  atCurb=false
  /** Time ran out with the rider aboard. They want to be let out here, and they are not paying. */
  walkout=false
  get resumeStop(){return stops.find(q=>q.id===this.book.lastStop)}
  /** Where the shift was saved. */
  get savedStop(){return stops.find(q=>q.id===this.book.checkpoint?.lastStop)}
  get collecting(){return this.stage==='riding'&&this.handoff>=0}
  get keys(){return !!this.via&&this.book.rides%2===1}
  get exchange():KeyVisit|undefined{
    const place=this.via
    if(this.keys&&place)return {id:this.fare.id,x:place.x,z:place.z,heading:place.heading,elapsed:this.handoff}
  }
  constructor(readonly roads:Roads,private sound:(cue:RideCue)=>void=()=>{},private voice:()=>Voice|undefined=()=>undefined,private random:()=>number=Math.random){
    this.talk=new CabTalk(random)
    this.rides=new Navigation(roads,()=>{})
  }
  get wrecked(){return this.stage==='wrecked'}
  get active(){return this.stage==='pickup'||this.stage==='boarding'||this.stage==='riding'||this.stage==='leaving'}
  get locked(){return this.stage==='boarding'||this.stage==='leaving'||this.collecting}
  get available(){return this.stage==='offer'||this.stage==='receipt'}
  /** No rider aboard or waiting, and the car still runs. The roof sign is lit. */
  get free(){return !this.active&&this.stage!=='wrecked'}
  get via(){return this.stage==='riding'&&!this.walkout&&this.asked&&!this.viaDone?this.fare.via:undefined}
  /** The rider of a missed ride has left, so there is nobody to try again with. */
  get deserted(){return this.stage==='missed'&&!this.fare.intro&&(this.reason==='Pickup timed out'||this.reason==='Time ran out')}
  get target(){
    if(this.walkout)return
    if(this.stage==='pickup'||this.stage==='boarding')return this.fare.pickup
    if(this.stage==='riding'||this.stage==='leaving')return this.via||this.fare.drop
  }
  get passenger():PassengerCue|undefined{
    const a=this.fare
    const stage=this.stage
    if(stage==='off'||stage==='receipt'||stage==='missed'||stage==='wrecked')return
    const p=stage==='leaving'?this.exit??a.drop:a.pickup
    const actor=this.voice()
    return {id:a.id,female:a.female,name:a.name,cast:a.cast,x:p.x,z:p.z,heading:p.heading,stage,
      talking:(actor&&'riderTalking' in actor?actor.riderTalking:actor?.talking)??(this.messageFor>0&&!this.driverSpeaking),mouth:actor?.mouth}
  }
  get distance(){return this.nearDist}
  // A passenger across the median can be a few metres away as the crow
  // flies with several turns still to make. Show the driving distance
  // until we are on the final approach or physically in the stop bay.
  get approachDistance(){
    const remaining=this.rides.step?.remaining??this.rides.route?.distance
    if(this.atCurb||this.locked||remaining===undefined)return this.nearDist
    return remaining>this.nearDist+Math.max(14,.28*this.nearDist)?remaining:this.nearDist
  }
  get pickup(){return this.stage==='pickup'}
  get line():XZ[]|undefined{
    const t=this.target
    if(!t)return
    if(this.approachDistance<40)return [t]
    return this.rides.line
  }
  get stopText(){
    if(this.walkout)return this.locked?'Getting out…':'Stop the car'
    if(this.collecting)return 'Collecting keys…'
    if(this.locked)return this.stage==='boarding'?'Boarding…':'Getting out…'
    if(this.via&&!this.keys)return 'Pass '+titleOf(this.via)
    if(this.approachHint)return this.approachHint
    if(this.keys)return 'Stop for keys'
    return this.pickup?'Pick up '+this.fare.name:'Drop off '+this.fare.name
  }
  get prompt(){
    if(this.outside&&this.free&&this.stage!=='offer')return 'No fares here'
    return this.stage==='offer'?'Accept':this.stage==='receipt'?'Next fare':this.stage==='missed'?this.deserted?'Next fare':'Try again':this.stage==='off'?'Find fare':'Map'
  }
  get currentDuration(){return this.fare.duration-this.remaining}
  /** Shared by the dashboard phone and the full map. Pickup has its own clock. */
  get timeLabel(){
    if(this.pickup)return clock(this.remaining)
    const {urgent,relaxed,duration}=this.fare
    if(relaxed)return 'No hurry'
    const seconds=this.stage==='offer'?duration:this.remaining
    if(urgent)return 'Rush '+clock(seconds)
    if(seconds<0)return this.lateFee?'Late −'+this.lateFee+' RSD':'Late'
    return 'Target '+clock(seconds)
  }
  /** The deduction grows linearly until the trip takes twice the target time. */
  get lateFee(){
    if(this.fare.urgent||this.fare.relaxed||this.remaining>=0||!this.budget)return 0
    return Math.round(this.fare.price*maxLateShare*Math.min(1,-this.remaining/this.budget))
  }
  /** The star rating sets the maximum. The passenger feels smaller jolts too. */
  get projectedDrivingTip(){
    if(this.stars<4||this.tipless||this.act?.spoiled||this.walkout)return 0
    const full=10*Math.round(this.fare.price*(this.stars===5?.18:.08)/10)
    return Math.round(full*this.smoothness)
  }
  // A single emergency stop can still be a five-star ride. Count each threshold once.
  private get motionPenalty(){
    // Ignore floating point drift when the same manoeuvre spans different frame counts.
    const loss=1-this.smoothness+1e-9
    return loss>=.85?3:loss>=.55?2:loss>=.25?1:0
  }
  private scoreMotion(dt:number,s:VehicleState):Drive['feedback']{
    // Ignore parking manoeuvres and the final settling of the suspension.
    if(Math.abs(s.speed)<2){this.jolt=0;return}
    const braking=Math.max(0,-Math.sign(s.speed)*(s.longitudinalG||0)-.4)
    const turning=Math.max(0,Math.abs(s.lateralG||0)-.4)
    // Each second at 0.9 g costs 20% of the bonus. Gentle driving preserves it.
    const previous=this.motionPenalty
    this.smoothness=Math.max(0,this.smoothness-dt*.4*(braking+turning))
    this.stars=Math.max(1,this.stars-(this.motionPenalty-previous))
    // A complaint needs a sustained jolt. Don't praise idling, speeding or a rough ride.
    this.jolt=Math.max(braking,turning)>.2?this.jolt+dt:0
    if(this.jolt>=.25)return braking>turning?'brake':'corner'
    if(this.meter>130&&this.elapsed>16&&s.speed>4&&s.speed<20&&!braking&&!turning&&
      this.stars===5&&this.smoothness>.94&&!this.tipless&&!s.impacts.length)return 'smooth'
  }
  private say(line:Line,time=5,place?:TaxiStop,urgent=['keys','change','now','pension'].includes(line)){
    const clips:Clip[]=[line]
    let text=script[line][0]
    if(place){
      clips.push(destinationLine(place))
      text+=titleOf(place)+(line==='keys'||line==='change'?'!':'.')
    }
    this.speak(clips,[{text,time,driver:false}],urgent)
    this.sound('talk')
  }
  private converse(lines:readonly Line[],urgent:boolean){
    this.speak([...lines],lines.map(line=>isEffect(line)?undefined:
      {text:script[line][0],time:reading(line),driver:line.startsWith('d-')}),urgent)
  }
  private speak(clips:Clip[],captions:(Caption|undefined)[],urgent:boolean){
    const actor=this.voice()
    if(urgent||!actor?.talking){
      this.captions=[]
      this.messageFor=0
      this.message=''
      this.driverSpeaking=false
    }
    for(const caption of captions)if(caption)this.captions.push(caption)
    actor?.say(this.fare,clips,urgent,(index,duration)=>{
      const caption=captions[index]
      if(caption&&this.captions[0]===caption)this.nextCaption(duration)
      // The destination completes the preceding sentence in the same box.
      else if(clips[index].startsWith('to-'))this.messageFor=Math.max(this.messageFor,duration)
    })
    if(!actor?.talking)this.nextCaption()
  }
  private nextCaption(duration=0){
    const next=this.captions.shift()
    if(!next)return
    this.message=next.text;this.messageFor=Math.max(next.time,duration);this.driverSpeaking=next.driver
  }
  private react(dt:number,s:VehicleState,signals:Signals,feedback:Drive['feedback']){
    const {stage}=this,riding=stage==='riding'&&!this.collecting
    const metal=s.impacts.filter(i=>!i.wheel&&felt(i)),passed=this.passes.tips>this.praised
    this.praised=this.passes.tips
    const wrongTurn=this.rides.detours!==this.detours
    this.detours=this.rides.detours
    this.talk.behind(this.book.car)
    const busy=this.messageFor>0||!!this.voice()?.talking||this.locked||this.collecting
    const act=riding&&!this.walkout?this.act:undefined,had=act?.bonus??0
    const own=act?.update(dt,s,{busy,passed,wrongTurn,hit:metal.length>0,hole:s.impacts.some(i=>i.wheel),
      horn:!!signals.horn,radio:!!signals.radio,ahead:this.approachDistance,calm:this.approachDistance>130&&this.remaining>12})
    if(act&&act.spoiled&&had>act.bonus)this.sound('fail')
    // The voices in a rider's story are their own. The driver still swears at the road.
    const said=this.talk.update(dt,s.speed,{
      riding:riding&&!this.act,wrongTurn,passed,urgent:this.fare.urgent,
      feedback,
      alone:(stage==='off'||stage==='offer'||stage==='pickup')&&Math.abs(s.speed)>3,
      hit:metal.length>0,crash:metal.some(i=>i.energy>bent),
      // A rider with a cake or a nap has something to say about bumps already.
      hole:s.impacts.some(i=>i.wheel)&&!(this.story.active&&(this.story.name==='cake'||this.story.name==='snooze')),
      rain:!!signals.rain,night:!!signals.night,
      busy,
      calm:this.story.settled&&!this.via&&!(this.fare.via&&!this.asked)&&this.approachDistance>130,
      retort:!!signals.retort,horn:!!signals.horn,stuck:!!signals.stuck,late:riding&&this.fare.urgent&&this.remaining<20
    })
    if(own)this.converse(own.lines,own.urgent)
    else if(said)this.converse(said.lines,said.urgent)
  }
  private enter(stage:Duty){
    // A rider with a story finishes the sentence on the pavement.
    if(stage!=='riding'&&!(stage==='receipt'&&this.act))this.voice()?.stop()
    this.stage=stage
    this.handoff=-1
    if(stage!=='leaving'){this.walkout=false;this.exit=undefined}
    this.atCurb=false
    this.approachHint=''
    this.elapsed=this.stopFor=this.messageFor=this.meter=0
    // Measured on the clock above. A bump on the way to the pickup must
    // not excuse the first crashes with the rider aboard.
    this.lastHit=-100
    this.message=''
    this.captions=[]
    this.driverSpeaking=false
    this.nearDist=Infinity
    this.clockWarn=false
  }
  /** Riders pay more for a better car. */
  private get standingTier(){
    const {tier,perks}=this.book
    return perks.fare?{...tier,rate:tier.rate*(1+perks.fare)}:tier
  }
  first(){
    this.rides.clear()
    this.cut=undefined
    this.fare=first
    this.enter(this.book.totaled?'wrecked':'offer')
    this.serial=Math.max(1,this.book.rides)
    if(!this.wrecked)this.sound('request')
  }
  resume(s:Position){
    const last=this.resumeStop
    this.rides.clear()
    this.cut=undefined
    // Carry on after the last rider dropped, whose number is ahead of the
    // ride count once an offer has been skipped.
    this.serial=Math.max(1,this.book.rides,this.book.lastFare)
    this.enter(this.book.totaled?'wrecked':'off')
    if(this.wrecked)return
    if(!inside(s.x,s.z)){this.outside=true;this.paused='search';return}
    const job=makeFare(this.roads,s,++this.serial,last,this.book.rides+1,this.standingTier)
    if(job){this.fare=job;this.enter('offer');this.sound('request')}
  }
  /** Start over, from the save if there is one. Call once the car is there. */
  restart(s:Position){
    this.book.restart()
    if(this.book.rides)this.resume(s)
    else this.first()
  }
  /** Pay for the written-off car and carry on with the same shift. Call once the car is back on a road. */
  rebuild(s:Position){
    if(!this.book.rebuild())return false
    this.resume(s)
    return true
  }
  /** Spend a life and carry on with the ride the wreck broke off. Call once the car is back on a road. */
  revive(s:Position){
    if(!this.book.revive())return false
    const {cut}=this
    if(!cut){this.resume(s);return true}
    this.cut=undefined
    this.enter(cut.stage)
    this.elapsed=cut.elapsed;this.meter=cut.meter;this.clockWarn=cut.clockWarn
    this.relocated(s)
    return true
  }
  /** The game put the taxi back on a road with the ride still running. */
  relocated(s:Position){
    this.passes.abort()
    if(!this.active||this.locked||!this.target)return
    this.guide(s,this.target)
    this.nearDist=dist(s,this.target)
    this.stopFor=0
  }
  off(){
    this.rides.clear()
    this.paused=undefined
    this.enter('off')
  }
  offer(s:Position){
    if(!inside(s.x,s.z)){this.off();this.outside=true;this.paused='search';return false}
    const last=this.stage==='off'?undefined:this.fare.drop
    const job=makeFare(this.roads,s,++this.serial,last,this.book.rides+1,this.standingTier)
    if(!job){this.off();return false}
    this.fare=job
    this.enter('offer')
    this.sound('request')
    return true
  }
  /** No calls beyond the taxi zone. What was on the phone comes back with the taxi. */
  private border(s:Position){
    this.outside=!inside(s.x,s.z)
    if(this.outside){
      const {stage}=this
      if(stage!=='offer'&&!(stage==='receipt'&&this.elapsed>=9))return
      this.off()
      this.paused=stage==='offer'?'offer':'search'
    }else if(this.paused&&this.stage==='off'){
      const {paused}=this
      this.paused=undefined
      if(paused==='search')this.offer(s)
      else{this.enter('offer');this.sound('request')}
    }
  }
  /** Whether a call will come in once the taxi is back in its zone. */
  get waiting(){return !!this.paused}
  private guide(s:Position,target:TaxiStop){
    const path=approach(this.roads,s,target)
    this.rides.clear()
    if(path)this.rides.use(path)
    return path
  }
  accept(s:Position){
    if(this.stage!=='offer')return false
    if(this.fare.original)Object.assign(this.fare,this.fare.original)
    this.enter('pickup')
    const dest=this.fare.pickup
    const path=this.guide(s,dest)
    this.budget=this.remaining=this.fare.intro&&dist(s,dest)<75?65:Math.ceil((path?timeFor(path):dist(s,dest)/6)*1.65+62)
    this.nearDist=dist(s,dest)
    this.act=undefined
    this.closing=false
    this.stars=5
    this.charge=this.tip=this.drivingTip=this.bakshish=0
    this.asked=this.viaDone=false
    const {intro,urgent,drop,cast}=this.fare
    if(cast){
      this.act=perform(cast)
      this.voice()?.prepare(this.fare,[...this.act.hello(this.met.has(cast))])
      this.sound('accept')
      return true
    }
    this.hello=intro?'intro':this.talk.line(urgent?'rush':'greeting')
    this.voice()?.prepare(this.fare,intro?['intro','hello','smile','thanks']:urgent?[this.hello,destinationLine(drop),'deadline']:[this.hello,destinationLine(drop)])
    this.sound('accept')
    return true
  }
  private fail(why:string){
    this.off()
    this.enter('missed')
    this.lose(why)
  }
  private lose(why:string){
    this.reason=why
    this.sound('fail')
    const before=this.book.reputation
    this.book.miss()
    this.standing=this.book.reputation-before
    this.promoted=''
  }
  /** The rider's time is up. They ask to be let out, and leave once the car has stopped. */
  private giveUp(){
    this.lose('Time ran out')
    this.remaining=0
    this.walkout=true
    this.elapsed=0
    this.atCurb=false
    this.approachHint=''
    this.nearDist=Infinity
    this.rides.clear()
    if(this.act)this.converse(this.act.tooLate,true)
    else this.say('pension',3.4)
  }
  private letOut(s:VehicleState){
    // Give them time to say it, even if the taxi was standing still.
    if(this.elapsed<2.6||Math.hypot(s.speed,s.sideSpeed||0)>.5)return
    this.enter('leaving')
    this.exit={id:this.fare.id,x:s.x,z:s.z,heading:s.heading,elapsed:0}
    this.sound('open')
  }
  /** The driver's own move with a rider who allows one: a fee for the foreigner. */
  press(){return this.stage==='riding'&&!this.locked&&!this.walkout&&!!this.act?.press()}
  cancel(){
    if(this.walkout)return
    if(this.active)this.fail('Ride cancelled')
    else this.off()
  }
  /** Hit a pedestrian with a rider aboard. True the first time it costs the tip. */
  dropTip(){
    if(this.stage!=='riding'||this.tipless)return false
    return this.tipless=true
  }
  private startRide(s:Position,radio:boolean){
    this.passes.reset()
    this.tipless=false
    this.smoothness=1
    this.jolt=0
    this.enter('riding')
    const {drop,via,intro,urgent,duration}=this.fare
    this.budget=this.remaining=duration
    this.sound('close')
    this.nearDist=dist(s,drop)
    this.guide(s,drop)
    if(this.act){
      this.talk.start()
      this.story.skip()
      this.converse(this.act.hello(this.met.has(this.act.who)),true)
      this.met.add(this.act.who)
      return
    }
    this.talk.start(characterOf(this.fare),!intro&&!urgent&&!via)
    this.story.start(this.book.rides+1,duration,radio,!!via,(line,time)=>this.say(line,time),urgent)
    this.say(this.hello,4.5,intro?undefined:drop)
    if(via)this.voice()?.prepare(this.fare,[this.book.rides%2?'keys':'change',destinationLine(via)])
    if(via)this.viaAt=Math.min(10,Math.max(4.7,dist(s,via)/33))
  }
  private pay(){
    this.stars=Math.round(clamp(this.stars,1,5))
    this.drivingTip=this.projectedDrivingTip
    this.tip=this.drivingTip
    this.charge=this.fare.price-this.lateFee
    // A nice cab gets a rider to round up, even after a ride that was only fair.
    const chance=this.charm()
    this.bakshish=this.stars>=3&&chance>0&&this.random()<chance?Math.max(bakshishFloor,10*Math.round(this.fare.price*bakshishShare/10)):0
    if(this.act){
      this.charge=Math.max(100,this.charge+this.act.extra)
      this.tip+=this.act.bonus
      this.closing=true
    }
    this.tip+=this.story.bonus+this.passes.tips+this.bakshish
    if(this.tipless)this.tip=this.bakshish=0
    const before=this.book.reputation,tier=this.book.tier
    this.book.credit(this.charge+this.tip,this.stars,this.fare.drop.id,this.fare.id)
    this.standing=this.book.reputation-before
    this.promoted=this.book.tier===tier?'':this.book.tier.name
    this.enter('receipt')
    this.sound(this.promoted?'bonus':'success')
  }
  private finishDetour(s:VehicleState){
    this.viaDone=true
    this.handoff=-1
    this.stopFor=0
    this.atCurb=false
    this.approachHint=''
    this.guide(s,this.fare.drop)
    this.say('now',4.3,this.fare.drop)
    this.nearDist=dist(s,this.fare.drop)
  }
  private checkStop(dt:number,s:VehicleState,t:TaxiStop){
    const dx=s.x-t.x,dz=s.z-t.z
    const side=Math.abs(dx*Math.cos(t.heading)+dz*Math.sin(t.heading))
    const forward=dz*Math.cos(s.heading)-dx*Math.sin(s.heading)
    const right=-(dx*Math.cos(s.heading)+dz*Math.sin(s.heading))
    const sameLevel=Math.abs(s.y-this.roads.land.at(t.x,t.z))<2.8
    this.atCurb=side<3.1&&this.nearDist<6.6&&sameLevel
    const speed=Math.abs(s.speed)
    if(this.atCurb&&speed<.42)this.stopFor+=dt
    else this.stopFor=0
    this.approachHint=''
    if(this.atCurb)this.approachHint=speed<.42?'Hold the brake':'Brake to a stop'
    else if(this.nearDist<19&&sameLevel){
      if(forward<-4.1)this.approachHint='Zone behind you'
      else if(Math.abs(right)>2.72)this.approachHint=right>0?'Pull right':'Pull left'
      else this.approachHint='Pull into the zone'
    }else if(forward>0&&this.nearDist<54&&speed*speed>4.75*this.nearDist)this.approachHint='Slow down'
    if(this.stopFor<.4)return
    if(this.keys){
      this.handoff=0
      this.rides.clear()
      this.sound('accept')
      return
    }
    this.rides.clear()
    if(this.pickup){
      this.enter('boarding')
      this.sound('open')
    }else{
      this.story.arrive()
      this.enter('leaving')
      this.sound('open')
      if(this.act)this.converse(this.act.farewell,true)
      else this.say(this.stars<4?this.talk.line('rough'):this.fare.intro?'thanks':this.talk.line('thanks'),2.75,undefined,true)
    }
  }
  private endShift(){
    this.rides.clear()
    // A rider on the way through the door does it again. One who had given
    // up on the driver does not come back.
    const {stage,elapsed,meter,clockWarn}=this
    const back=this.walkout||!this.active?undefined:stage==='pickup'||stage==='boarding'?'pickup':'riding'
    this.cut=back&&{stage:back,elapsed:stage===back?elapsed:0,meter,clockWarn}
    this.enter('wrecked')
    this.sound('crash')
  }
  /** The taxi went into the water. No condition survives that. */
  drown(){
    if(this.wrecked)return
    this.book.writeOff()
    this.endShift()
  }
  update(dt:number,s:VehicleState,approaching=false,signals:Signals={}){
    if(this.wrecked)return
    if(this.book.impact(s.impacts)&&this.book.totaled){this.endShift();return}
    if(approaching&&this.stage==='boarding')this.elapsed=0
    else this.elapsed+=dt
    this.messageFor=Math.max(0,this.messageFor-dt)
    this.border(s)
    // Muted or blocked playback still gets a finite reading time for each line.
    if(!this.messageFor&&this.captions.length&&!this.voice()?.talking)this.nextCaption()
    if(this.walkout&&this.stage==='riding'){this.letOut(s);return}
    const {stage,fare:a}=this
    const hit=s.impacts.some(felt)
    const feedback=stage==='riding'&&!this.collecting?this.scoreMotion(dt,s):undefined
    this.react(dt,s,signals,feedback)
    if(stage==='offer')return
    if(stage==='receipt'){
      // Alone again, the driver has the last word.
      if(this.closing&&this.elapsed>=2.6&&!this.voice()?.talking){
        this.closing=false
        this.converse(this.act!.after,false)
      }
      if(this.elapsed>=9)this.offer(s)
      return
    }
    if(!this.active)return
    if(this.collecting){
      this.handoff+=dt
      if(this.handoff>=11||this.handoff>=1.75&&!signals.collecting)this.finishDetour(s)
      return
    }
    if(this.locked){
      if(this.elapsed>=(stage==='boarding'?3.54:3.6)){
        if(stage==='boarding')this.startRide(s,!!signals.radio)
        else{
          this.sound('close')
          if(this.walkout){this.rides.clear();this.enter('missed')}
          else this.pay()
        }
      }
      return
    }
    this.remaining-=dt
    this.meter+=Math.abs(s.speed)*dt
    const hardLimit=this.pickup||a.urgent
    if(hardLimit&&this.remaining<=0){
      if(this.pickup)this.fail('Pickup timed out')
      else this.giveUp()
      return
    }
    if(hardLimit&&!this.clockWarn&&this.remaining<=15){this.clockWarn=true;this.sound('time')}
    if(hit&&this.elapsed-this.lastHit>1){
      this.lastHit=this.elapsed
      this.stars=Math.max(1,this.stars-1)
    }
    if(stage==='riding'){
      const value=this.story.bonus
      this.story.update(dt,s,signals,this.messageFor>0||!!this.voice()?.talking||!!this.via,this.meter)
      if(value<this.story.bonus)this.sound('bonus')
    }
    if(stage==='riding'&&a.via&&!this.asked&&(this.elapsed>=this.viaAt||this.meter>68||dist(s,a.drop)<40)){
      this.asked=true
      if(a.detour){
        this.remaining+=a.detour.duration-this.budget
        this.story.extend(a.detour.duration-this.budget)
        this.budget=a.detour.duration
        Object.assign(a,a.detour)
        this.sound('request')
      }
      this.guide(s,a.via)
      this.say(this.book.rides%2?'keys':'change',7.5,a.via)
    }
    const t=this.target!
    this.nearDist=dist(s,t)
    if(this.via&&!this.keys){
      if(this.nearDist<22&&Math.abs(s.y-this.roads.land.at(t.x,t.z))<3.5)this.finishDetour(s)
    }else this.checkStop(dt,s,t)
    if(this.locked)return
    if(this.nearDist>19&&!this.rides.route)this.guide(s,this.target!)
    this.rides.update(dt,s)
  }
}
