import {clip,filter,gain,smooth} from './sources'
import {characterOf} from '../taxi/banter'
import {inCast,isEffect,type CastLine} from '../taxi/cast'
import words from '../taxi/dialogue.json'
import driving from '../taxi/driving-lines.json'
import cast from '../taxi/cast.json'

export type Line=keyof typeof words|keyof typeof driving|CastLine
/** Every line as [caption, what is said, and what a man says if that differs]. */
export const script:Readonly<Record<Line,readonly string[]>>={...words,...driving,...cast}
/** How long a caption stays up when there is nothing to hear. */
export const reading=(line:Line)=>1.5+script[line][1].length/13
export type Clip=Line|`to-${string}`
export interface Rider {id:number;female:boolean}
export interface Voice {
  prepare(person:Rider,lines:Clip[]):void
  say(person:Rider,lines:Clip[],interrupt?:boolean,onStart?:(index:number,duration:number)=>void):void
  stop():void
  readonly mouth:number|undefined
  readonly talking:boolean|undefined
  /** Whether it is the passenger who is talking, not the driver. */
  readonly riderTalking?:boolean|undefined
}
type ClipData={buffer:AudioBuffer,level:Float32Array}
type Play={driver:boolean,effect:boolean,data:ClipData,rate:number,from:number,started:number,caption?:(duration:number)=>void,node?:AudioBufferSourceNode,send?:GainNode}
const fps=60
const ofDriver=(line:Clip)=>line.startsWith('d-')
const file=(person:Rider,line:Clip)=>ofDriver(line)||inCast(line)||line in driving?line:characterOf(person)+'-'+line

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
  private readonly live?:AudioContext
  private queue:{play?:Play}[]=[]
  private active?:Play
  private lastTime=-1
  private stalled=0
  private enabled=true
  private paused=false
  constructor(bus:AudioNode){
    this.ctx=bus.context
    // Offline captures deliberately suspend between frames and own their clock.
    if(!('startRendering' in this.ctx))this.live=this.ctx as AudioContext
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
    // Bound decoding too. Aborting a fetch alone cannot cancel decodeAudioData.
    const controller=new AbortController()
    let timer:ReturnType<typeof setTimeout>
    const timeout=new Promise<undefined>(resolve=>{
      timer=setTimeout(()=>{controller.abort();resolve(undefined)},3000)
    })
    const request=fetch('./audio/dialogue/'+key+'.mp3',{signal:controller.signal})
      .then(response=>{
        // The development server answers with the page itself instead of a 404.
        if(response.status===404||response.headers.get('content-type')?.startsWith('text/html'))this.unrecorded.add(key)
        if(!response.ok||this.unrecorded.has(key))throw Error('Missing line')
        return response.arrayBuffer()
      })
      .then(bytes=>this.ctx.decodeAudioData(bytes)).then(analyse)
      .catch(()=>undefined)
    const decoded:Promise<ClipData|undefined>=Promise.race([request,timeout]).then(data=>{
      clearTimeout(timer)
      if(!data&&this.clips.get(key)===decoded)this.clips.delete(key)
      return data
    })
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
  get talking(){
    return this.enabled?!!this.active||this.queue.length>0:undefined
  }
  get riderTalking(){
    if(!this.enabled||this.active&&!this.active.data.level.length)return
    return !!this.active&&!this.active.driver&&!this.active.effect
  }
  get mouth(){
    const a=this.active
    if(!this.enabled||a&&!a.data.level.length)return
    if(!a||a.driver||a.effect)return 0
    const f=Math.round((a.from+(this.ctx.currentTime-a.started)*a.rate+.027)*fps)
    const k=a.data.level
    return ((k[f-1]||0)+2*(k[f]||0)+(k[f+1]||0))*.25
  }
  say(person:Rider,lines:Clip[],interrupt=false,onStart?:(index:number,duration:number)=>void){
    if(!this.enabled||!lines.length)return
    if(interrupt)this.stop()
    const rate=[1.01,1,.98,1.025,.985,1.02,.98,1.01][person.id%8]
    // Reserve places synchronously. A slow reply must neither hold up the
    // question nor let a later conversation jump ahead of it.
    lines.forEach((line,i)=>{
      const slot:{play?:Play}={}
      this.queue.push(slot)
      void this.read(file(person,line)).then(data=>{
        const index=this.queue.indexOf(slot)
        if(index<0)return // interrupted, muted or a different fare
        const driver=ofDriver(line),effect=isEffect(line)
        const heard=data??(!effect&&line in script?this.silence(reading(line as Line)):undefined)
        if(heard)slot.play={driver,effect,data:heard,rate:driver||effect||inCast(line)?1:rate,
          from:0,started:0,caption:duration=>onStart?.(i,duration)}
        else this.queue.splice(index,1)
        if(!index)this.advance()
      })
    })
  }
  /** The audio clock also covers a missing or delayed source ended event. */
  update(dt:number){
    if(this.paused||!this.talking)return
    const ctx=this.live,t=this.ctx.currentTime
    if(ctx&&(ctx.state!=='running'||t===this.lastTime)){
      if(!this.stalled&&ctx.state!=='closed'&&ctx.state!=='running')void ctx.resume().catch(()=>{})
      this.stalled+=dt
      // Release the remaining captions to their reading timers if playback is blocked.
      if(this.stalled>=1.5)this.stop()
      return
    }
    this.lastTime=t
    this.stalled=0
    const a=this.active
    if(a&&t>a.started+(a.data.buffer.duration-a.from)/a.rate+.1){
      a.node?.disconnect()
      a.send?.disconnect()
      this.active=undefined
    }
    if(!this.active)this.advance()
  }
  private advance(){
    if(this.paused||this.active||this.live&&this.live.state!=='running')return
    const next=this.queue[0]?.play
    if(!next)return
    this.queue.shift()
    this.active=next
    const ctx=this.ctx
    next.started=ctx.currentTime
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
    next.caption?.(next.data.buffer.duration/next.rate)
    next.caption=undefined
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
      if(resume&&a.from<a.data.buffer.duration-.025)this.queue.unshift({play:a})
    }
  }
  pause(value:boolean){
    if(value===this.paused)return
    this.stalled=0
    this.paused=value
    if(value)this.halt(true)
    else this.advance()
  }
  stop(){
    this.queue=[]
    this.stalled=0
    this.halt(false)
  }
}
