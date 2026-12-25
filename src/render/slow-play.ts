const warmup=30000,window=2000,patience=20000,calm=10000
const low=1000/15,fine=1000/22

/** Tells a game that cannot be played from one that is only a little slow. It takes 20 seconds
 * of driving in a row under 15 frames a second, with the resolution already as low as it goes.
 * It decides nothing itself: the driver is asked. */
export class SlowPlay{
  /** Whether to ask. It goes back down by itself if the game picks up before the driver answers. */
  offer=false
  private driven=0
  private slow=0
  private good=0
  private elapsed=0
  private frames:number[]=[]
  /** A menu, a map jump or a hidden tab. What came before it does not count towards the next stretch. */
  idle(){
    this.slow=this.good=this.elapsed=this.frames.length=0
  }
  /** One frame on the road, in milliseconds. `lowest` is true once the resolution has nothing left to give. */
  observe(ms:number,lowest:boolean){
    if(!(ms>0&&Number.isFinite(ms)))return
    // The first streets are still loading, and shaders are still being linked.
    if(this.driven<warmup){this.driven+=ms;return}
    this.elapsed+=ms
    this.frames.push(ms)
    if(this.elapsed<window||this.frames.length<8)return
    // The median, so a few long stalls among good frames do not add up to a slow game.
    const median=this.frames.sort((a,b)=>a-b)[this.frames.length>>1]
    this.slow=lowest&&median>low?this.slow+this.elapsed:0
    this.good=median<fine?this.good+this.elapsed:0
    this.elapsed=this.frames.length=0
    if(this.slow>=patience)this.offer=true
    else if(this.offer&&this.good>=calm)this.offer=false
  }
}
