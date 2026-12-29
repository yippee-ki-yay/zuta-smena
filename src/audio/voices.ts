import {clip,filter,gain,smooth} from './sources'
import {characterOf} from '../taxi/banter'
import {inCast,isEffect,type CastLine} from '../taxi/cast'
import words from '../taxi/dialogue.json'
import cast from '../taxi/cast.json'

export type Line=keyof typeof words|CastLine
/** Every line as [caption, what is said, and what a man says if that differs]. */
export const script:Readonly<Record<Line,readonly string[]>>={...words,...cast}
/** How long a caption stays up when there is nothing to hear. */
export const reading=(line:Line)=>1.5+script[line][1].length/13
export type Clip=Line|`to-${string}`
export interface Rider {id:number;female:boolean}
export interface Voice {
  prepare(person:Rider,lines:Clip[]):void
  say(person:Rider,lines:Clip[],interrupt?:boolean):void
  stop():void
  readonly mouth:number|undefined
  readonly talking:boolean|undefined
  /** Whether it is the passenger who is talking, not the driver. */
  readonly riderTalking?:boolean|undefined
  /** Whose recording is playing right now. */
  readonly speaker?:'driver'|'rider'|undefined
}
type ClipData={buffer:AudioBuffer,level:Float32Array}
type Play={key?:string,driver:boolean,effect:boolean,data:ClipData,rate:number,from:number,started:number,node?:AudioBufferSourceNode,send?:GainNode}
const fps=60
const ofDriver=(line:Clip)=>line.startsWith('d-')
const file=(person:Rider,line:Clip)=>ofDriver(line)||inCast(line)?line:characterOf(person)+'-'+line

// Keep a short loudness contour from the decoded sound, so jaw motion
// follows syllables and pauses even at unusually high or low frame rates.
function analyse(buffer:AudioBuffer):ClipData{
  const samples=buffer.getChannelData(0),chunk=buffer.sampleRate/fps
  const level=new Float32Array(Math.ceil(buffer.duration*fps))
  for(let i=0;i<level.length;i++){
    let energy=0
    const start=Math.floor(i*chunk),end=Math.min(samples.length,Math.floor((i+1)*chunk))
    for(let j=start;j<end;j++)energy+=samples[j]*samples[j]
    level[i]=clip(Math.sqrt(energy/chunk)*4.55-.055)
  }
  return {buffer,level}
}

export class PassengerVoices implements Voice{
  private readonly clips=new Map<string,Promise<ClipData|undefined>>()
  /** Lines nobody has recorded yet. Asked for once. */
  private readonly unrecorded=new Set<string>()
  private readonly out:GainNode
  private readonly pan:StereoPannerNode
  private readonly seat:GainNode
  private readonly ctx:BaseAudioContext
  private queue:Play[]=[]
  private active?:Play
  private generation=0
  private pending=0
  private enabled=true
  private paused=false
  private available=false
  constructor(bus:AudioNode){
    this.ctx=bus.context
    const pan=this.pan=this.ctx.createStereoPanner()
    pan.connect(filter(bus,'highpass',85))
    pan.pan.value=.37
    this.out=gain(pan,.98)
    // The driver is on the left, close to the listener in the cabin view.
    const left=this.ctx.createStereoPanner()
    left.connect(filter(bus,'highpass',85))
    left.pan.value=-.16
    this.seat=gain(left,.98)
  }
  private read(key:string){
    if(this.unrecorded.has(key))return Promise.resolve(undefined)
    const old=this.clips.get(key)
    if(old){this.clips.delete(key);this.clips.set(key,old);return old}
    const decoded=fetch('./audio/dialogue/'+key+'.mp3')
      .then(response=>{
        // The development server answers with the page itself instead of a 404.
        if(response.status===404||response.headers.get('content-type')?.startsWith('text/html'))this.unrecorded.add(key)
        if(!response.ok||this.unrecorded.has(key))throw Error('Missing line')
        return response.arrayBuffer()
      })
      .then(bytes=>this.ctx.decodeAudioData(bytes)).then(analyse)
      .catch(()=>{this.clips.delete(key);return undefined})
    this.clips.set(key,decoded)
    if(this.clips.size>24)this.clips.delete(this.clips.keys().next().value!)
    return decoded
  }
  private silence(seconds:number):ClipData{
    return {buffer:this.ctx.createBuffer(1,Math.ceil(seconds*this.ctx.sampleRate),this.ctx.sampleRate),level:new Float32Array()}
  }
  prepare(who:Rider,lines:Clip[]){
    if(this.enabled)for(const line of lines)void this.read(file(who,line))
  }
  setEnabled(on:boolean){
    if(!on)this.stop()
    this.enabled=on
  }
  position(inside:boolean,yaw:number){
    const t=this.ctx.currentTime
    smooth(this.out.gain,inside?.98:.56,t,.11)
    smooth(this.seat.gain,inside?.98:.56,t,.11)
    smooth(this.pan.pan,inside?.48*Math.sin(1.25-yaw):.11,t,.06)
  }
  get audible(){return this.enabled&&!this.paused}
  get recording(){
    const a=this.active
    return a?.key&&!a.effect?a:undefined
  }
  get playhead(){
    const a=this.active
    return a?Math.max(0,a.from+(this.ctx.currentTime-a.started)*a.rate):0
  }
  get talking(){
    return this.enabled&&this.available?!!this.active||this.pending>0:undefined
  }
  get riderTalking(){
    return this.talking&&!(this.active??this.queue[0])?.driver
  }
  get speaker(){
    if(this.active&&!this.active.effect)return this.active.driver?'driver':'rider'
  }
  get mouth(){
    if(!this.enabled||!this.available)return
    const a=this.active
    if(!a||a.driver||a.effect)return 0
    const f=Math.round((a.from+(this.ctx.currentTime-a.started)*a.rate+.027)*fps)
    const k=a.data.level
    return ((k[f-1]||0)+2*(k[f]||0)+(k[f+1]||0))*.25
  }
  say(person:Rider,lines:Clip[],interrupt=false){
    if(!this.enabled||!lines.length)return
    // Give the rider time to finish a question before a fast player's
    // response. Immediate safety and route changes supersede any chatter.
    if(interrupt)this.stop()
    const ticket=this.generation
    const rate=[1.01,1,.98,1.025,.985,1.02,.98,1.01][person.id%8]
    this.pending++
    void Promise.all(lines.map(key=>this.read(file(person,key)))).then(buffers=>{
      if(this.generation!==ticket)return
      this.pending--
      this.available=buffers.some(Boolean)
      buffers.forEach((data,i)=>{
        const line=lines[i],driver=ofDriver(line),effect=isEffect(line)
        // Where only some of a conversation is recorded, leave time to read the rest.
        const heard=data??(this.available&&!effect&&line in script?this.silence(reading(line as Line)):undefined)
        if(heard)this.queue.push({key:data?file(person,line):undefined,driver,effect,data:heard,rate:driver||effect||inCast(line)?1:rate,from:0,started:0})
      })
      this.advance()
    })
  }
  private advance(){
    if(this.paused||this.active)return
    const next=this.queue.shift()
    if(!next)return
    this.active=next
    const ctx=this.ctx
    next.started=ctx.currentTime+.028
    const src=next.node=ctx.createBufferSource()
    const send=next.send=gain(next.driver?this.seat:this.out)
    send.gain.linearRampToValueAtTime(1,next.started+.015)
    src.buffer=next.data.buffer
    src.playbackRate.value=next.rate
    src.connect(send)
    src.onended=()=>{
      src.disconnect()
      send.disconnect()
      if(this.active===next&&src===next.node){
        this.active=undefined
        this.advance()
      }
    }
    src.start(next.started,next.from)
  }
  private halt(resume:boolean){
    const a=this.active
    this.active=undefined
    if(a){
      const t=this.ctx.currentTime
      a.send?.gain.cancelScheduledValues(t)
      a.send?.gain.setTargetAtTime(0,t,.011)
      a.node?.stop(t+.05)
      a.from+=Math.max(0,t-a.started)*a.rate
      if(resume&&a.from<a.data.buffer.duration-.025)this.queue.unshift(a)
    }
  }
  pause(value:boolean){
    if(value===this.paused)return
    this.paused=value
    if(value)this.halt(true)
    else this.advance()
  }
  stop(){
    this.generation++
    this.queue=[]
    this.pending=0
    this.available=false
    this.halt(false)
  }
}
