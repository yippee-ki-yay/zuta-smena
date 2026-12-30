import type {VehicleState} from '../physics'
import type {Line} from '../audio/voices'
import {clamp} from '../geo'

type Twist='hello'|'music'|'cake'|'snooze'|'deadline'|'wave'|'quiet'|'off'
export interface Signals {
  radio?:boolean; horn?:boolean; collecting?:boolean; stuck?:boolean; retort?:boolean; rain?:boolean; night?:boolean
}
/** Arriving early means with this share of the ride's time used, or less. */
export const early=.9
export const hasDetour=(trip:number)=>trip===2||trip>4&&(trip%4===1||trip%7===0)
// Count offers, not completions, so a missed rush doesn't force another one.
// Three of each per 30 calls, leaving every third call free for the story cast.
export const rushOrder=(id:number)=>[3,13,24].includes(id%30)
export const noHurry=(id:number)=>[6,16,27].includes(id%30)
const choose=(trip:number,radio:boolean):Twist=>{
  if(trip===1)return 'hello'
  if(trip===4)return 'cake'
  if(trip===5||trip===6)return radio?'quiet':'music'
  const twists:Twist[]=['cake','wave','snooze',radio?'quiet':'music','hello']
  return twists[(trip*7+Math.floor(trip/5))%twists.length]
}

// All requests react to player controls or physics. A missed favour costs
// the extra tip only, so first-time drivers can concentrate on the road.
export class PassengerStory{
  private kind:Twist='off'
  private seconds=0
  private priorHorn=false
  private taps=0
  private fast=0
  private grace=0
  private finished=false
  private limit=0
  private value=0
  private startAt=0
  private clock=0
  private delay=0
  private notify:(line:Line,time?:number)=>void=()=>{}
  bonus=0
  get active(){return this.kind!=='off'&&!this.finished&&this.seconds>0}
  get timeLeft(){return this.seconds}
  /** No favour is coming up or under way, apart from a ride against the clock. */
  get settled(){return this.kind==='off'||this.finished||this.kind==='deadline'&&this.startAt>0}
  get reward(){return this.value}
  get name(){return this.kind}
  get hint(){
    if(!this.active)return ''
    switch(this.kind){
      case 'music':return 'Radio on · K'
      case 'quiet':return 'Radio off · K'
      case 'hello':return 'Honk · H'
      case 'wave':return (this.taps?'One more honk':'Honk twice')+' · H'
      case 'cake':return 'Under 40 km/h'
      case 'snooze':return 'No bumps or honks'
      case 'deadline':return 'Arrive early'
      default:return ''
    }
  }
  get label(){return this.hint?this.hint+'  ·  '+Math.ceil(this.seconds)+' s  ·  +'+this.value+' RSD':''}
  start(trip:number,duration:number,radio:boolean,hasVia:boolean,notify:(msg:Line,time?:number)=>void,urgent=rushOrder(trip)){
    this.notify=notify
    this.kind=urgent?'deadline':hasVia&&trip===2?'off':choose(trip,radio)
    this.delay=hasVia?26:trip===1?7.2:6.2
    this.clock=this.startAt=this.bonus=this.seconds=this.fast=this.taps=0
    this.finished=this.priorHorn=false
    this.value=trip===1?60:trip>=6?150:100
    this.limit=this.kind==='deadline'?duration*early:0
  }
  /** A rider with a ride of their own asks for nothing else. */
  skip(){
    this.kind='off'
    this.bonus=this.seconds=this.value=0
    this.finished=false
  }
  /** A detour adds time to the ride. Arriving early means early for the longer trip. */
  extend(seconds:number){
    if(this.kind!=='deadline'||this.finished||!(seconds>0))return
    this.limit+=seconds*early
    if(this.startAt)this.seconds+=seconds*early
  }
  private finish(success:boolean,reply:Line){
    if(this.finished)return
    this.finished=true
    if(success)this.bonus=this.value
    this.notify(reply,4.25)
  }
  private ask(signals:Signals){
    if(this.kind==='music'||this.kind==='quiet')this.kind=signals.radio?'quiet':'music'
    if(this.kind==='off')return
    this.seconds=this.kind==='deadline'?this.limit-this.clock:this.kind==='cake'||this.kind==='snooze'?24:17
    this.startAt=this.clock
    this.grace=this.kind==='cake'?3.2:1.15
    this.priorHorn=!!signals.horn
    this.notify(this.kind,6.4)
  }
  arrive(){
    if(this.active&&['cake','snooze','deadline'].includes(this.kind))this.finish(true,'made')
  }
  update(dt:number,s:VehicleState,signals:Signals,speaking:boolean,progress:number){
    if(this.finished||this.kind==='off')return
    this.clock+=dt
    if(!this.startAt){
      if(!speaking&&this.clock>this.delay&&(progress>36||this.clock>14))this.ask(signals)
      return
    }
    const horn=!!signals.horn
    if(horn&&!this.priorHorn)this.taps++
    this.priorHorn=horn
    this.seconds=Math.max(0,this.seconds-dt)
    this.grace=Math.max(0,this.grace-dt)
    switch(this.kind){
      case 'hello':case 'wave':
        if(this.taps>=(this.kind==='hello'?1:2))this.finish(true,'smile')
        else if(!this.seconds)this.finish(false,'gone')
        break
      case 'quiet':case 'music':
        if(!!signals.radio===(this.kind==='music'))this.finish(true,signals.radio?'tune':'boss')
        else if(!this.seconds)this.finish(false,'later')
        break
      case 'cake':
        this.fast=clamp(this.fast+dt*(Math.abs(s.speed)>11.22?1:-1.35),0,1.3)
        if(!this.grace&&this.fast>.55||s.impacts.some(i=>i.energy>.067))this.finish(false,'frosting')
        else if(!this.seconds)this.finish(true,'tiers')
        break
      case 'snooze':
        if((horn||s.impacts.some(i=>i.energy>.048))&&!this.grace)this.finish(false,'awake')
        else if(!this.seconds)this.finish(true,'slept')
        break
      case 'deadline':if(!this.seconds)this.finish(false,'missed');break
    }
  }
}
