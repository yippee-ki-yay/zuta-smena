import {filter,gain,play} from './sources'
import type {RideCue} from '../taxi/dispatch'

// The speaker sits to the left of the wheel. The door and latch are on
// the other side of the cabin. The level falls off in the chase camera.
export class TaxiSounds{
  door=0
  glass=0
  private crank=-1
  private driverGlass=0
  private driverCrank=-1
  get opening(){return Math.max(this.door,this.glass*.68,this.driverGlass*.68)}
  private latch:AudioBuffer
  private hinge:AudioBuffer
  private inside=true
  private shut=true
  private catch:GainNode
  private near:AudioParam
  private speaker:StereoPannerNode
  constructor(private bus:AudioNode,private body:AudioBuffer){
    const ctx=bus.context
    this.catch=gain(bus,1)
    const p=ctx.createStereoPanner()
    p.connect(this.catch)
    this.speaker=p
    this.near=p.pan
    this.near.value=-.26
    const mp=ctx.createBuffer(1,4180,24000)
    const out=mp.getChannelData(0)
    let u=87464
    for(let i=0;i<out.length;i++){
      const v=(u=Math.imul(u,1664525)+1013904223|0)/2147483648
      const t=i/24000
      const snap=.51*Math.sin(2*Math.PI*t*1591)+v*.36+.32*Math.cos(2*Math.PI*t*2713)
      const rattle=.19*Math.sin(2*Math.PI*t*694)+.29*Math.sin(2*Math.PI*t*318)
      out[i]=Math.min(1,i/8)*(snap*Math.exp(-t*213)+rattle*Math.exp(-t*52))
    }
    this.latch=mp
    const rubber=ctx.createBuffer(1,7860,24000),flex=rubber.getChannelData(0)
    let phi=0,noise=0
    for(let i=0;i<flex.length;i++){
      const v=(u=Math.imul(u,1664525)+1013904223|0)/2147483648
      noise=.93*noise+.07*v
      const t=i/flex.length
      phi+=2*Math.PI/24000*(381+49*t+11*Math.sin(t*11)+15*noise)
      flex[i]=Math.sin(Math.PI*t)**1.8*(.076*Math.sin(phi)+.029*Math.sin(2.01*phi)+.71*noise)
    }
    this.hinge=rubber
  }
  update(fraction:number,inside:boolean,glass=0,driver=0){
    const ctx=this.bus.context,t=ctx.currentTime
    if(inside!==this.inside){
      this.inside=inside
      this.near.setTargetAtTime(inside?-.26:0,t,.06)
      this.catch.gain.setTargetAtTime(inside?1:.65,t,.075)
    }
    const side=inside?.64:.18
    if(Math.abs(this.glass-glass)>.003&&t>this.crank){
      play(this.bus,this.hinge,.17,glass>this.glass?1.24:1.12,side)
      play(this.bus,this.latch,.032,.56,side,.086)
      this.crank=t+.23
    }
    this.glass=glass
    // The driver cranks the left pane. Keep this separate from the
    // passenger window so its sound and the exterior mix follow the glass.
    if(Math.abs(driver-this.driverGlass)>.002 && t>this.driverCrank){
      play(this.bus,this.hinge,.124,driver>this.driverGlass?1.28:1.09,-side)
      play(this.bus,this.latch,.022,.53,-side,.081)
      this.driverCrank=t+.227
    }
    this.driverGlass=driver
    if(this.shut&&fraction>.022){
      this.shut=false
      play(this.bus,this.latch,.36,.98,side)
      play(this.bus,this.latch,.57,.77,side,.057)
      play(this.bus,this.body,.19,1.56,side,.063)
      play(this.bus,this.hinge,.21,.85,side,.143)
    }
    if(!this.shut&&fraction<.042&&fraction<=this.door){
      this.shut=true
      play(this.bus,this.body,.61,1.16,side)
      play(this.bus,this.latch,.38,.74,side,.009)
      play(this.bus,this.body,.13,1.71,side,.065)
      play(this.bus,this.latch,.12,.86,side,.074)
    }
    this.door=fraction
  }
  private tone(hz:number,dt:number,length:number,v:number,ratio=1){
    const ctx=this.bus.context,t=ctx.currentTime+dt
    const o=ctx.createOscillator()
    o.type='sine'
    const g=gain(this.speaker)
    o.connect(g)
    o.frequency.setValueAtTime(hz,t)
    o.frequency.exponentialRampToValueAtTime(hz*ratio,t+length*.65)
    g.gain.setValueAtTime(.0001,t)
    g.gain.linearRampToValueAtTime(v,t+.006)
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    o.start(t);o.stop(t+length+.015)
  }
  cue(kind:RideCue){
    const ping=(f:number,t=0,l=.29,a=.095)=>{
      this.tone(f,t,l,a)
      this.tone(f*2.008,t,l*.47,a*.17)
    }
    switch(kind){
      case 'request':
        ping(783.99);ping(1046.5,.126);ping(1318.51,.256,.46);break
      case 'accept':
        this.tone(403,0,.154,.093,1.53);ping(988,.079,.32,.073);break
      case 'bonus':ping(1046.5,0,.27,.075);ping(1567.98,.086,.395,.076);break
      case 'success':
        for(const [i,n] of [659.25,783.99,987.77,1318.51].entries())ping(n,.09*i,i===3?.62:.38)
        break
      case 'late':case 'time':
        for(const t of [0,.171,.342])this.tone(975,t,.14,.085,.94)
        break
      case 'fail':ping(466);ping(369.99,.12);ping(277.18,.27,.6);break
      case 'crash':this.tone(208,.23,.66,.1,.43);this.tone(251,.23,.73,.058,.43);break
      case 'close':
        play(filter(this.bus,'highpass',480),this.latch,.18,1.35,.43,.124)
        break
    }
  }
}
