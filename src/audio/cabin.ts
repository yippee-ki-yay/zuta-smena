import type {Yugo} from '../yugo'
import {clip,filter,loop,play,smooth} from './sources'

/** Short percussive sounds from an old mechanical flasher relay, ratchet
 * and switches. Damped reed modes with shaped, deterministic contact noise. */
function tick(ctx:BaseAudioContext){
  const clip=ctx.createBuffer(1,2220,24000)
  const a=clip.getChannelData(0)
  let noise=7871
  for(let i=0;i<a.length;i++){
    const t=i/24000
    noise=Math.imul(noise,1664525)+1013904223|0
    const thock=Math.sin(2*Math.PI*379*t)*.47+Math.sin(2*Math.PI*711*t)*.19
    const snap=Math.sin(t*11526.)*.47+noise/2147483648*.57
    a[i]=Math.min(i/6,1)*(thock*Math.exp(-t*116)+snap*Math.exp(-t*381))
  }
  return clip
}

// Stochastic drops against glass and thin sheet metal, kept separate
// from the continuous runoff and road spray.
function shower(ctx:BaseAudioContext){
  const a=ctx.createBuffer(2,98304,24000)
  let seed=124167
  const pick=()=>((seed=Math.imul(1103515245,seed)+12345|0)>>>0)/4294967296
  for(let j=0;j<2;j++){
    const samples=a.getChannelData(j)
    for(let k=0;k<1126;k++){
      const delay=Math.floor((samples.length-768)*pick()),amp=.19*pick()**4+.032
      const freq=(380+pick()**1.6*5600)*2*Math.PI
      for(let i=0;i<638;i++){
        const t=i/24000
        samples[delay+i]+=Math.exp(-t*263)*amp*(Math.sin(freq*t)+pick()-.5)
      }
    }
  }
  return a
}
export class CabinSound {
  private click:AudioBuffer
  private fountain:ReturnType<typeof loop>
  private wash:ReturnType<typeof loop>
  private drops:ReturnType<typeof loop>
  private windshield:ReturnType<typeof loop>
  private breath:ReturnType<typeof loop>
  private airTone:AudioParam
  private fader:AudioParam
  private direction:AudioParam
  private last=false
  private highBeam=false
  private toggle=0
  private dial=false
  private pressed=false
  private brake=false
  private engine=false
  private sweep=0
  private quiet=false
  constructor(private mix:AudioNode,air:AudioNode,hiss:AudioBuffer){
    const ctx=mix.context
    this.click=tick(ctx)
    const spot=ctx.createStereoPanner()
    spot.connect(air)
    this.direction=spot.pan
    this.fountain=loop(filter(spot,'bandpass',1710,.59),hiss,ctx.currentTime,.91,1.41)
    this.wash=loop(filter(air,'highpass',1730),hiss,ctx.currentTime,1.79,1.17)
    this.drops=loop(filter(mix,'lowpass',3480),shower(ctx))
    const swish=filter(mix,'bandpass',620,1.26)
    const lips=ctx.createStereoPanner()
    lips.pan.value=-.17
    lips.connect(mix)
    const throat=filter(lips,'bandpass',970,.84)
    this.airTone=throat.frequency
    this.breath=loop(throat,hiss,ctx.currentTime,1.61,.86)
    this.fader=swish.frequency
    this.windshield=loop(swish,hiss,ctx.currentTime,.42,.32)
  }
  set(enabled:boolean){
    this.quiet=!enabled
    if(!enabled)for(const l of [this.fountain,this.drops,this.wash,this.windshield,this.breath])smooth(l.level,0,this.mix.context.currentTime,.025)
  }
  update(car:Yugo,x:number,z:number,heading:number,speed:number,rain:number,inside:boolean){
    if(this.quiet)return
    const ctx=this.mix.context,t=ctx.currentTime
    const s=car.switches
    const relay=s.lit
    const phase=car.wiperPosition
    const touching=car.arms.tuningKnob
    const hit=(level:number,rate:number,pan:number,dt=0)=>
      play(this.mix,this.click,level*(inside?1:.23),rate,pan,dt)
    // The draw has a narrow hiss. The exhale is lower, wider and softer
    // at the tail. Both stop with the same envelope as the animation.
    const {inhale,breath,shed}=car.arms.smoking
    smooth(this.breath.level,(inside?1:.105)*(.103*inhale+.169*breath),t,.049)
    smooth(this.airTone,795+907*inhale+316*breath,t,.088)
    if(shed)hit(.036,2.16,-.65)
    if(this.highBeam!==s.highBeam){
      this.highBeam=s.highBeam
      hit(s.highBeam?.116:.082,s.highBeam?1.71:1.35,-.24)
    }
    if(this.last!==relay){
      hit(relay?.24:.174,relay?1.39:1.12,-.187)
      hit(.077,relay?1.77:1.37,-.153,.012)
    }
    if(car.arms.honking!==this.pressed){
      this.pressed=car.arms.honking
      hit(this.pressed?.24:.134,this.pressed?.86:1.22,-.059)
    }
    if(s.reach>.89&&this.toggle<=.89)hit(.25,1.82,-.48)
    if(touching&&!this.dial)hit(.192,1.44,.475)
    if(this.brake!==(s.brake>.74)){
      if(!this.brake)for(let j=0;j<5;j++)hit(.176-j*.023,1.85-.07*j,.42,j*.025)
      else hit(.26,.86,.44)
    }
    if(s.start>.88&&!this.engine){
      hit(.28,1.26,.185);hit(.19,1.86,.185,.141)
    }
    this.last=relay;this.toggle=s.reach;this.brake=s.brake>.74
    this.dial=touching;this.engine=s.start>.88
    if(phase>=.77&&this.sweep<.77||phase>=1.54&&this.sweep<1.54)hit(.114,.44,-.037)
    this.sweep=phase
    const sweep=Math.abs(Math.sin(Math.PI*2*Math.min(phase/1.54,1)))
    smooth(this.fader,376+422*sweep,t,.073)
    smooth(this.windshield.level,(inside?.205:.122)*sweep,t,.058)
    smooth(this.windshield.rate,.243+.332*sweep,t,.089)
    const moving=clip(Math.abs(speed)/20)
    smooth(this.wash.level,rain*(.144+moving*.093),t,.355)
    smooth(this.drops.level,rain*((inside?.257:.153)+moving*.12),t,.377)
    // Fountain rush comes through the glass from the centre of Slavija.
    const dx=498.74-x,dz=835.63-z
    const d=Math.hypot(dx,dz)
    const flow=clip((76-d)/43)/(1+.052*Math.max(0,d-18))
    smooth(this.direction,.78*(dx*Math.cos(heading)+dz*Math.sin(heading))/Math.max(1,d),t,.12)
    smooth(this.fountain.level,flow*(.385+.037*Math.cos(t*1.43)+.023*Math.sin(t*3.78)),t,.158)
  }
}
