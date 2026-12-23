import {clip,filter,loop,note,play,smooth} from '../audio/sources'
import type {Tram,Driver} from './service'

export type AudibleTram=Pick<Tram,'type'|'sections'|'speed'|'d'|'dwell'|'brake'|'doors'>
type History={dwell:number;d:number;lastRing:number;doors:number;distance:number}

// An original struck gong with inharmonic partials, sympathetic vibration
// and a second quieter tap, rendered once into the mix's own audio context.
function gong(ctx:BaseAudioContext){
  const rate=24000
  const buffer=ctx.createBuffer(1,Math.floor(rate*1.55),rate)
  const output=buffer.getChannelData(0)
  for(const [hz,volume,damping] of [[811,.33,3.6],[824,.19,4.4],[1256,.158,5.2],[2011,.092,7],[3323,.07,11],[4970,.029,24]]){
    for(let i=0;i<output.length;i++){
      const t=i/rate
      output[i]+=volume*Math.min(1,t*620)*Math.exp(-damping*t)*Math.sin(Math.PI*2*hz*t)
    }
  }
  return buffer
}

/** One continuous voice follows the closest passing body. Impulses from
 * individual vehicles keep their spatial position and physical event time. */
export class TramSound {
  private readonly history=new WeakMap<AudibleTram,History>()
  private readonly pan:AudioParam
  private readonly steel:ReturnType<typeof loop>
  private readonly traction:ReturnType<typeof note>
  private readonly flange:ReturnType<typeof note>
  private readonly bell:AudioBuffer
  private lastBell=-10
  constructor(private to:AudioNode,hiss:AudioBuffer,private knock:AudioBuffer){
    const out=to.context.createStereoPanner()
    out.connect(to)
    this.pan=out.pan
    this.steel=loop(filter(out,'bandpass',465,.74),hiss,to.context.currentTime,1.12)
    this.traction=note(out,97,[.59,.26,.051,.18,.086,.22,.045,.017,.042])
    this.flange=note(out,1317,[.54,.22,.07,.055])
    this.bell=gong(to.context)
  }
  update(s:Driver,fleet:readonly AudibleTram[]){
    const t=this.to.context.currentTime
    const c=Math.cos(s.heading),h=Math.sin(s.heading)
    let level=0,speed=0,doppler=1,sway=0,pan=0,modern=false
    for(const train of fleet){
      let distance=72,side=0,shift=1,bend=0
      for(const [i,b] of train.sections.entries()){
        if(i!==0) bend=Math.max(bend,Math.abs(Math.sin(b.heading-train.sections[i-1].heading)))
        const dx=b.x-s.x,dz=b.z-s.z
        if(dx*dx+dz*dz>72**2)continue
        const fx=Math.sin(b.heading),fz=-Math.cos(b.heading)
        const along=clip(fx*dx+fz*dz,-b.length*.5,b.length*.5)
        const x=dx-fx*along,z=dz-fz*along
        const d=Math.hypot(x,z,b.y-s.y)
        if(d>=distance)continue
        distance=d
        const radial=((s.vx-b.vx)*dx+(s.vz-b.vz)*dz)/Math.max(2,Math.hypot(dx,dz))
        shift=343/(343-clip(radial,-58,58))
        side=.84*(x*c+z*h)/Math.max(2,d)
      }
      if(distance>=71)continue
      const attack=clip((71-distance)/30)/(1+(distance*.119)**1.63)
      const old=this.history.get(train)
      const front=train.sections[0]
      const rx=s.x-front.x,rz=s.z-front.z,cs=Math.cos(front.heading),sn=Math.sin(front.heading)
      const ahead=rx*sn-rz*cs,across=rx*cs+rz*sn
      if(old&&Math.abs(old.d-train.d)<3){
        const leaving=old.dwell>.42&&train.dwell<=.42
        const caution=old.distance>24&&distance<=24&&ahead>4&&Math.abs(across)<3.52&&train.speed>3.6
        if((leaving||caution)&&t-old.lastRing>7&&t-this.lastBell>3.7){
          const q=clip((70-distance)/28)/(1+distance*.039)
          const rate=(train.type==='urbos'?1.13:1)*shift
          play(this.to,this.bell,.229*q,rate,side)
          play(this.to,this.bell,.16*q,rate*.986,side,.246)
          old.lastRing=this.lastBell=t
        }
        if(train.speed>2.7&&distance<31&&Math.floor(train.d/18.25)!==Math.floor(old.d/18.25)){
          const clack=(train.type==='tatra'?.066:.037)*attack*clip(train.speed/8)
          play(this.to,this.knock,clack,2.41*shift,side)
          play(this.to,this.knock,clack*.82,2.65*shift,side,1.84/train.speed)
        }
        if(old.doors>.04&&train.doors<=.04)play(this.to,this.knock,.072*attack,1.91,side)
      }
      this.history.set(train,{dwell:train.dwell,d:train.d,lastRing:old?.lastRing??-20,doors:train.doors,distance})
      const prominence=attack*clip(train.speed/2.4)
      if(prominence<=level)continue
      level=prominence; speed=train.speed;pan=side;doppler=shift;modern=train.type==='urbos'
      sway=clip((bend-.078)*2.68)+Number(train.brake)*.23*clip((5-speed)/4)
    }
    smooth(this.pan,pan,t,.065)
    smooth(this.traction.pitch,(65+speed*(modern?19.4:13.3))*doppler,t,.065)
    smooth(this.traction.level,level*(modern?.044:.057),t,.065)
    smooth(this.steel.rate,(.58+speed*.068)*doppler,t,.054)
    smooth(this.steel.level,level*(.16+.024*speed),t,.06)
    smooth(this.flange.pitch,(1210+51*Math.cos(t*19)+8.5*speed)*doppler,t,.04)
    smooth(this.flange.level,.016*level*sway*(.7+.3*Math.cos(t*11)),t,.08)
  }
}
