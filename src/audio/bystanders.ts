import type {XZ} from '../geo'
import type {VehicleState} from '../physics'
import words from '../people/shouts.json'
import {clip,filter,play,smooth} from './sources'

/** Someone the taxi has just knocked down. The position is live: they are still sliding. */
export interface Fallen{at:Readonly<XZ>;female:boolean;seed:number}
export type StreetVoice='f'|'f2'|'m'|'m2'
export const streetVoices:readonly StreetVoice[]=['f','f2','m','m2']
export const streetVoice=(p:{female:boolean;seed:number}):StreetVoice=>`${p.female?'f':'m'}${p.seed%2?'2':''}`
const cries=Object.keys(words.cries),remarks=Object.keys(words.remarks)
/** What each voice has recorded: see scripts/people/shouts.py. */
export const criesOf=(who:StreetVoice)=>cries.map(key=>who+'-'+key)
export const remarksOf=(who:StreetVoice)=>remarks.filter((_,i)=>i<4||(i%2===1)===who.endsWith('2')).map(key=>who+'-'+key)

/** Deals out what people shout, so that nothing comes round again until the rest has been heard. */
export class Shouting{
  private heard:string[]=[]
  constructor(private random:()=>number=Math.random){}
  private deal(from:string[],memory:number){
    const key=(clip:string)=>clip.slice(clip.indexOf('-')+1)
    const age=(clip:string)=>this.heard.lastIndexOf(key(clip))
    const fresh=from.filter(c=>age(c)<0)
    const next=fresh.length?fresh[Math.floor(this.random()*fresh.length)]:from.reduce((a,b)=>age(b)<age(a)?b:a)
    this.heard.push(key(next))
    if(this.heard.length>memory)this.heard.shift()
    return next
  }
  next(who:StreetVoice){return {cry:this.deal(criesOf(who),60),remark:this.deal(remarksOf(who),60)}}
}

type Line={clip:string;who:Fallen;wait:number;cry:boolean}
const reach=55
/** Cries and complaints of the people the taxi knocks down, heard from where they lie. */
export class Bystanders{
  private readonly out:BiquadFilterNode
  private readonly clips=new Map<string,Promise<AudioBuffer|undefined>>()
  private readonly ready=new Map<string,AudioBuffer>()
  private readonly shouting=new Shouting()
  private waiting:Line[]=[]
  private sounding=new Set<AudioBufferSourceNode>()
  /** Seconds until the last remark is over. */
  private busy=0
  private enabled=true
  constructor(private readonly bus:AudioNode){this.out=filter(bus,'lowpass',15800)}
  private read(name:string){
    let clip=this.clips.get(name)
    if(!clip){
      clip=fetch('./audio/street/'+name+'.mp3').then(r=>{if(!r.ok)throw Error('Missing shout');return r.arrayBuffer()})
        .then(bytes=>this.bus.context.decodeAudioData(bytes)).then(buffer=>{this.ready.set(name,buffer);return buffer})
        .catch(()=>{this.clips.delete(name);return undefined})
      this.clips.set(name,clip)
    }
    return clip
  }
  /** The cries have to be there at once. Remarks are fetched while their owner is still in the air. */
  load(){return Promise.all(streetVoices.flatMap(who=>criesOf(who).map(name=>this.read(name))))}
  setEnabled(on:boolean){
    this.enabled=on
    if(!on)this.stop()
  }
  hit(people:readonly Fallen[]){
    if(!this.enabled)return
    for(const who of people){
      const {cry,remark}=this.shouting.next(streetVoice(who))
      void this.read(cry);void this.read(remark)
      this.waiting.push({clip:cry,who,wait:0,cry:true},{clip:remark,who,wait:1.25,cry:false})
    }
  }
  update(dt:number,s:Pick<VehicleState,'x'|'z'|'heading'>,inside:boolean){
    const t=this.bus.context.currentTime
    // Louder than the street through closed windows: these are the jokes.
    smooth(this.out.frequency,inside?4200:15800,t,.085)
    this.busy=Math.max(0,this.busy-dt)
    if(!this.waiting.length)return
    this.waiting=this.waiting.filter(line=>{
      if((line.wait-=dt)>0)return true
      const x=line.who.at.x-s.x,z=line.who.at.z-s.z,d=Math.max(1,Math.hypot(x,z)),sound=this.ready.get(line.clip)
      // Too late for a cry, or for a remark about something the driver has left behind.
      if(line.wait<(line.cry?-.4:-5)||d>reach)return false
      if(!sound||!line.cry&&this.busy>0)return true
      const pan=clip((x*Math.cos(s.heading)+z*Math.sin(s.heading))*1.5/d,-.85,.85)
      const source=play(this.out,sound,1.25/(1+d/24),1,pan)
      this.sounding.add(source)
      source.onended=()=>this.sounding.delete(source)
      if(!line.cry)this.busy=sound.duration+.25
      return false
    })
  }
  stop(){
    this.waiting=[];this.busy=0
    for(const source of this.sounding)source.stop()
    this.sounding.clear()
  }
}
