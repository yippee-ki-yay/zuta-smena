import type {RideCue} from './taxi/dispatch'
import type { Yugo } from './yugo'
import type { AudibleTram } from './trams/sound'
import type { VehicleState } from './physics'
import { DriveMix, type AudibleCar } from './audio/mix'
import type { HornKind } from './audio/rush'
import type { Fallen } from './audio/bystanders'

/** Unlock from a pointer or keyboard interaction. Mute and pause are independent. */
export class DriveAudio {
  private context?: AudioContext
  private mix?: DriveMix
  private controller?: AbortController
  private muted = false
  private paused = false
  private honking = false
  private dialogue = true
  get exterior(){return this.paused||this.muted?undefined:this.mix?.exterior}
  get voices(){return this.mix?.voices}
  setVoices(value:boolean){this.dialogue=value;this.voices?.setEnabled(value&&!this.muted);this.mix?.bystanders.setEnabled(value&&!this.muted)}

  async unlock(): Promise<void> {
    if (typeof AudioContext === 'undefined') return
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'interactive' })
      this.controller = new AbortController()
      this.mix = new DriveMix(this.context)
      this.setVoices(this.dialogue)
      this.voices?.pause(this.paused)
      this.mix.silence(this.muted || this.paused)
      this.mix.horn(this.honking)
      void this.mix.load(this.controller.signal)
    }
    if (this.context.state !== 'running') await this.context.resume()
  }

  setMuted(muted: boolean) {
    this.muted = muted
    this.setVoices(this.dialogue)
    if (muted) this.honking = false
    this.mix?.silence(muted || this.paused)
  }

  update(dt: number, state: VehicleState, throttle: number, cockpit: boolean, nearbyCars: AudibleCar[], trams: readonly AudibleTram[] = [], radioLevel=0) {
    this.mix?.update(dt, state, throttle, cockpit, nearbyCars, trams, radioLevel)
  }

  reply(car:{x:number;z:number;id:number},s:VehicleState,kind?:HornKind){
    if(!this.paused&&!this.muted)this.mix?.answer(car,s,kind)
  }
  /** People the taxi has just knocked down. */
  shouts(people:readonly Fallen[]){
    if(people.length&&!this.paused&&!this.muted)this.mix?.bystanders.hit(people)
  }
  cue(cue:RideCue){
    if(!this.paused&&!this.muted)this.mix?.taxi.cue(cue)
  }
  /** The shop's cash drawer, or a dull knock when nothing was sold. Heard while the street is paused. */
  till(sold:boolean){
    const ctx=this.context
    if(!ctx||this.muted)return
    for(const [hz,at,length,level] of sold?[[1870,0,.07,.05],[2793,.075,.5,.07],[4186,.075,.34,.035],[5588,.08,.2,.02]]:[[172,0,.11,.09]]){
      const tone=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+at
      tone.type=sold?'sine':'triangle';tone.frequency.value=hz
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(level,t+.004);gain.gain.exponentialRampToValueAtTime(.0001,t+length)
      tone.connect(gain).connect(ctx.destination)
      tone.start(t);tone.stop(t+length+.02)
    }
  }
  door(fraction:number,inside:boolean,window=0,driver=0){this.mix?.taxi.update(fraction,inside,window,driver)}
  instruments(car:Yugo,s:VehicleState,rain:number,inside:boolean){
    this.mix?.cabin.update(car,s.x,s.z,s.heading,s.speed,rain,inside)
  }
  horn(on: boolean) {
    const next = on && !this.muted && !this.paused
    if (next === this.honking) return
    this.honking = next
    this.mix?.horn(this.honking)
  }

  pause(paused: boolean) {
    this.paused = paused
    this.voices?.pause(paused)
    if (paused) this.honking = false
    this.mix?.silence(this.muted || paused)
  }

  dispose() {
    this.controller?.abort()
    if (this.context) void this.context.close()
    this.context = this.mix = this.controller = undefined
    this.honking = false
  }
}
