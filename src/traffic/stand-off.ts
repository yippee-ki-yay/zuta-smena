import {cab} from '../cars/shape'
import {fleetDimensions} from '../fleet'
import {type MovingShape,separation} from '../yielding'
import type {Agent} from '../traffic'
import type {VehicleState} from '../physics'

// On a narrow street the taxi can come out of a turn nose to nose with an
// oncoming car, or across the path of one that is turning, with others closing
// up behind both. Drivers only go forward and wait for the taxi to make room,
// which it cannot do. The one facing it therefore backs up a few metres, those
// behind them too, and lets it by. If the taxi stays put they try it twice.
// The same goes for a tram that came to a stand against a car where the track
// runs across the lane at a narrow angle. A tram has no way around at all.
const room=5,patience=5,pace=1.3
export type Obstacle=MovingShape&{speed:number}
type Move={left:number;until:number;hold:number;again:number;tries:number;x:number;z:number;tram?:Obstacle}
export class StandOff{
  private moves=new WeakMap<Agent,Move>()
  /** Metres per second backwards, or 0 for a car that stays as it is. */
  reversing(a:Agent,clock:number){
    const m=this.moves.get(a)
    return m&&m.left>0&&clock<m.until?pace:0
  }
  moved(a:Agent,distance:number){
    const m=this.moves.get(a)
    if(m)m.left-=distance
  }
  /** Having made room, they let the taxi or the tram go first. */
  waits(a:Agent,taxi:VehicleState,clock:number){
    const m=this.moves.get(a)
    if(!m||clock>m.hold)return false
    const b=m.tram??taxi
    const along=(b.x-a.x)*Math.sin(a.heading)-(b.z-a.z)*Math.cos(a.heading)
    return along>-1&&along<18
  }
  /** `trams` holds the leading section of every tram that is held up. */
  consider(cars:readonly Agent[],taxi:VehicleState,clock:number,trams:readonly Obstacle[]=[]){
    if(Math.abs(taxi.speed)<=.8)this.face(taxi,cars,clock)
    for(const tram of trams)this.face(tram,cars,clock,tram)
  }
  private face(b:Obstacle,cars:readonly Agent[],clock:number,tram?:Obstacle){
    for(const a of cars){
      const last=this.moves.get(a)
      if(!a.route||a.stuck<patience||clock<(last?.again??0))continue
      const p=place(a,b)
      // Trams keep more distance, and only those coming towards a car are stuck.
      if(!p||p.parallel>(tram?-.3:.5)||!inTheWay(a,b,tram?5:3.2))continue
      const same=last&&Math.hypot(b.x-last.x,b.z-last.z)<4
      if(same&&last.tries>1)continue
      this.back(a,cars,room,clock,0,tram)
      Object.assign(this.moves.get(a)!,{tries:same?last.tries+1:1,x:b.x,z:b.z})
    }
  }
  private back(a:Agent,cars:readonly Agent[],distance:number,clock:number,depth:number,tram?:Obstacle){
    this.moves.set(a,{left:distance,until:clock+9,hold:clock+24,again:clock+40,tries:0,x:0,z:0,tram})
    if(depth>6)return
    for(const b of cars){
      if(b===a||!b.route||b.speed>1||Math.cos(b.heading-a.heading)<.5||this.moves.get(b)?.until===clock+9)continue
      const free=behind(a,b,distance+.4)
      if(free!==undefined)this.back(b,cars,Math.min(room,distance+.4-free),clock,depth+1,tram)
    }
  }
}
/** How far this car can back up before it meets the other, if that is less
 * than `distance`. In a bend or a merge the next in line stands askew. */
function behind(a:Agent,b:Agent,distance:number){
  const p=place(a,b)
  if(!p||p.along>0)return
  const x=Math.sin(a.heading),z=-Math.cos(a.heading)
  for(let d=0;d<=distance;d+=.4)
    if(separation({...a,x:a.x-x*d,z:a.z-z*d},b)<.25)return d
}
/** It stands on the next metres of this driver's line, which may bend, or
 * right against the flank with the nose already past it. */
function inTheWay(a:Agent,b:Obstacle,reach:number){
  const gap=separation(a,b)
  if(gap>reach-.4)return false
  if(gap<.5&&(place(a,b)?.along??-9)>-1.5)return true
  const d=fleetDimensions[a.type],c=Math.cos(b.heading),s=Math.sin(b.heading)
  const width=(b.width??1.56+cab.wider)+d.width,length=(b.length??3.5+cab.longer)+d.width
  for(let ahead=d.length*.5;ahead<d.length*.5+reach;ahead+=.4){
    const q=a.route!.target(ahead),x=q.x-b.x,z=q.z-b.z
    if(Math.abs(c*x+s*z)<width*.5+.2&&Math.abs(s*x-c*z)<length*.5)return true
  }
  return false
}
function place(a:Agent,b:{x:number;y:number;z:number;heading:number}){
  const x=b.x-a.x,z=b.z-a.z
  if(x*x+z*z>20**2||Math.abs(b.y-a.y)>2.3)return
  const c=Math.cos(a.heading),s=Math.sin(a.heading)
  return {along:s*x-c*z,side:c*x+s*z,parallel:Math.cos(a.heading-b.heading)}
}
