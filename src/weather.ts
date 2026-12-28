// Forecast on the simulation clock. Time is relative to the next shower,
// so a pause, a loading screen or a hidden tab cannot skip over the rain.
function ease(x:number){
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}

export class Weather {
  rain=0
  wet=0
  clouds=0
  /** Snowfall. In winter it comes in place of the rain, and never stops for long. */
  snow=0
  winter=false
  private time:number
  private duration=0
  private peak=0
  private rise=0
  private tail=0
  private drying=0
  constructor(private random=Math.random){
    // Leave the pickup clear. The first shower usually catches the first fare.
    this.time=-(45+20*random())
    this.forecast()
  }
  private forecast(){
    this.duration=66+37*this.random()
    this.peak=.79+.21*this.random()
    this.rise=9+6*this.random()
    this.tail=13+8*this.random()
    this.drying=55+34*this.random()
  }
  get headlights(){return this.clouds>.66}
  advance(seconds:number){
    if(!(seconds>0&&Number.isFinite(seconds)))return
    this.time+=seconds
    while(this.time>=this.duration+this.drying){
      this.time-=this.duration+this.drying+70+112*this.random()
      this.forecast()
    }
    this.refresh()
  }
  /** The sky of this moment, also after `winter` was switched with the clock standing still. */
  refresh(){
    const t=this.time,remaining=this.duration-t
    // Clouds roll in before the first drops and break while the street
    // is still reflecting the sky. Two longer gusts vary rainfall within it.
    this.clouds=ease((t+17)/23)*ease((remaining+31)/36)
    const gusts=.87+.091*Math.sin(.275*t)+.039*Math.cos(.709*t)
    this.rain=this.peak*gusts*ease(t/this.rise)*ease(remaining/this.tail)
    // Puddles fill behind the rain front. Grip follows the water on the
    // asphalt, including the long dry-down after the wipers have parked.
    this.wet=(.5+.5*this.peak)*ease(t/(this.rise+11))*ease(1+remaining/this.drying)
    if(!this.winter){this.snow=0;return}
    // The showers of the forecast become flurries over a light, steady fall.
    this.snow=.5+.5*this.rain
    this.clouds=.5+.5*this.clouds
    this.rain=this.wet=0
  }
}
