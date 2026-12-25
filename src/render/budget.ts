import {handheld} from '../device'

// Sample actual animation-frame intervals, never simulation steps. Hysteresis
// avoids reallocating buffers on one-off asset loads or short camera cuts.
// The canvas, UI, controls and physics timestep stay at their native sizes.
export class ResolutionBudget{
  private intervals=0
  private elapsed=0
  private fastTime=0
  private pressured=0
  private level=0
  private quality=1
  private cooldown=0
  get scale(){return [1,.88,.76,.66][this.level]}
  /** The resolution is as low as it goes. */
  get lowest(){return this.level===this.floor}
  private get floor(){return this.quality===1||handheld?3:2}
  reset(quality=this.quality){
    this.quality=quality
    this.cooldown=1300
    this.level=0
    this.idle()
  }
  idle(){
    this.intervals=this.elapsed=this.pressured=this.fastTime=0
  }
  observe(ms:number){
    if(!(ms>0&&Number.isFinite(ms)))return
    // A single compiler or loader stall should count at most as one slow
    // frame, while sustained overload still needs to relieve GPU pressure.
    ms=Math.min(ms,92)
    if(this.cooldown>0){this.cooldown-=ms;return}
    this.elapsed+=ms
    if(++this.intervals<24||this.elapsed<900)return
    const mean=this.elapsed/this.intervals
    this.fastTime=mean<18.4?this.fastTime+this.elapsed:0
    const limit=this.quality===2?(this.level?29.4:23.8):23.8
    this.pressured=mean>limit?this.pressured+this.elapsed:0
    this.elapsed=this.intervals=0
    if(this.pressured>1690&&this.level<this.floor){
      this.level++
      this.cooldown=1600
      this.idle()
    }else if(this.fastTime>9600&&this.level){
      this.level--
      this.cooldown=2400
      this.idle()
    }
  }
}
