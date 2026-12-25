import {fleetDimensions} from '../fleet'
import {cab} from '../cars/shape'
import {clamp,delta,heading,mix,type Roads} from '../geo'
import type {City} from '../city'
import type {VehicleState} from '../physics'
import type {Agent} from '../traffic'
import {obstacleGap,separation,type MovingShape} from '../yielding'
import {BICYCLE} from './kinds'

/** A courier thrown off the bike. The position is that of the hips. */
export interface Thrown{
  x:number;y:number;z:number;vx:number;vy:number;vz:number
  heading:number;pitch:number
  /** The way they land: +1 on the back, −1 on the face, with the body turned to `course`. */
  flat:1|-1;course:number
  /** Seconds since they were last hit, and how far they are back on their feet, 0 to 1. */
  age:number;up:number
}
/** A bicycle or scooter that has been knocked over, and its rider. */
export interface Fall{
  side:1|-1
  rate:number
  hop:number;height:number
  wheel:number
  rider:Thrown
}
/** Closing speed in m/s that takes someone off their feet or their bike. */
export const knock=1.6
/** Kilograms the taxi feels of whoever it hits. They fly off, so it is far less than they weigh. */
export const softMass=42
type Car=Pick<VehicleState,'x'|'y'|'z'|'heading'|'vx'|'vz'>
interface Loose{x:number;y:number;z:number;vx:number;vz:number}

/** Hips above the soles, and above the road when lying down. */
export const hips=.94
const thickness=.15
/** How far over a machine lies, resting on its pedal or footboard and the end of its handlebar. */
const lying=1.38
const rest=(type:number)=>type===BICYCLE?.12:.15
/** Longest anyone stays down, and the time it takes to get up. */
const dazed=2.7,rising=1.5

function launch(r:Thrown,vx:number,vz:number){
  const speed=Math.hypot(vx,vz),way=speed>.2?Math.atan2(vx,-vz):r.heading
  r.vx=vx;r.vz=vz;r.vy=clamp(1.3+.17*speed,1.6,4)
  r.flat=Math.cos(delta(r.heading,way))<0?1:-1
  // Whichever way they face, the head leads.
  r.course=r.flat>0?way+Math.PI:way
  r.age=r.up=0
}

/** Someone knocked off their feet, or off the saddle, and thrown clear of the car to one side. */
export function fling(x:number,y:number,z:number,heading:number,vx:number,vz:number):Thrown{
  const r:Thrown={x,y:y+hips,z,vx:0,vy:0,vz:0,heading,pitch:0,flat:1,course:0,age:0,up:0}
  launch(r,vx,vz)
  return r
}
/** Knock a courier over. The machine and the rider each keep going with
 * the speed the bumper gave them, and part to the same side of the car. */
export function topple(a:Agent,vx:number,vz:number,spin:number){
  if(a.fall)return
  const c=Math.cos(a.heading),s=Math.sin(a.heading)
  const across=(vx-a.vx)*c+(vz-a.vz)*s,speed=Math.min(17,Math.hypot(vx,vz)),k=speed/(Math.hypot(vx,vz)||1)
  const side=Math.abs(across)>.25?across>0?1:-1:a.id%2?1:-1
  vx*=k;vz*=k
  // Sideways out of the path of the car, the rider further than the machine.
  const out=.35+.1*speed
  const rider=fling(a.x,a.y,a.z,a.heading,vx*1.04+c*side*out*1.7,vz*1.04+s*side*out*1.7)
  a.fall={side,rate:1.5+.16*speed,hop:.5+.07*speed,height:0,wheel:Math.max(a.speed,speed*.6)/fleetDimensions[a.type].radius,rider}
  a.route=null;a.resume=undefined;a.crashed=true;a.braking=false
  a.speed=a.target=a.stuck=0
  a.vx=vx*.94+c*side*out;a.vz=vz*.94+s*side*out
  a.omega=clamp(spin+side*(.8+.13*speed),-4.5,4.5)
}

/** Keep something light out of the car. The bumper carries it along and sheds it to one side. */
function pushed(p:Loose,car:Car,margin:number){
  if(Math.abs(p.y-car.y)>1.7)return false
  const s=Math.sin(car.heading),c=Math.cos(car.heading),dx=p.x-car.x,dz=p.z-car.z
  const across=dx*c+dz*s,along=dx*s-dz*c
  const nose=1.8+cab.ahead+margin,tail=1.75+cab.behind+margin,flank=.8+cab.wider/2+margin
  if(along>nose||along<-tail||Math.abs(across)>flank)return false
  const side=across<0?-1:1,front=nose-along,back=along+tail,edge=flank-Math.abs(across)
  const lateral=p.vx*c+p.vz*s,ahead=p.vx*s-p.vz*c,forward=car.vx*s-car.vz*c
  let sideways=side*Math.max(side*lateral,1.2+.13*Math.abs(forward)),onward=ahead
  if(edge<=Math.min(front,back)){p.x+=side*edge*c;p.z+=side*edge*s}
  else if(front<=back){p.x+=front*s;p.z-=front*c;onward=Math.max(ahead,forward)}
  else{p.x-=back*s;p.z+=back*c;onward=Math.min(ahead,forward);sideways=lateral}
  p.vx=onward*s+sideways*c;p.vz=-onward*c+sideways*s
  return true
}

/** Slide over the ground until something solid is in the way. */
function skid(p:Loose&{heading:number},dt:number,type:number,roads:Roads,walls:ReturnType<City['obstacles']>,bodies:readonly MovingShape[],self?:MovingShape){
  const from={x:p.x,y:p.y,z:p.z,heading:p.heading,type}
  const to={...from,x:p.x+p.vx*dt,z:p.z+p.vz*dt}
  const blocked=roads.ground(to.x,to.z,p.y).surface==='water'||
    walls.some(w=>{const gap=obstacleGap(to,w);return gap<.02&&gap<obstacleGap(from,w)-1e-6})||
    bodies.some(b=>{
      if(b===self||Math.abs(b.x-p.x)>13||Math.abs(b.z-p.z)>13||Math.abs(b.y-p.y)>2)return false
      const gap=separation(to,b)
      return gap<.02&&gap<separation(from,b)-1e-6
    })
  if(blocked){p.vx*=-.18;p.vz*=-.18;return}
  p.x=to.x;p.z=to.z
}
function drag(p:Loose,rate:number,dt:number){
  const v=Math.hypot(p.vx,p.vz),k=v>rate*dt?1-rate*dt/v:0
  p.vx*=k;p.vz*=k
}

function machine(a:Agent,f:Fall,dt:number,roads:Roads){
  // Tip over, bounce once on the handlebar and come to rest.
  f.rate+=(5+9*Math.abs(Math.sin(a.roll)))*dt
  a.roll-=f.side*f.rate*dt
  if(-a.roll*f.side>lying){a.roll=-f.side*lying;f.rate=f.rate>2.4?-.24*f.rate:0}
  f.hop-=9.81*dt;f.height+=f.hop*dt
  if(f.height<0){f.height=0;f.hop=f.hop<-1.4?-.22*f.hop:0}
  a.heading+=a.omega*dt
  if(!f.height){drag(a,6.2,dt);a.omega*=Math.exp(-dt*2.6)}
  // A wheel in the air keeps turning for a while.
  a.spin+=f.wheel*dt;f.wheel*=Math.exp(-dt*.6)
  a.y=roads.ground(a.x,a.z,a.y).y+.03+f.height+rest(a.type)*Math.abs(Math.sin(a.roll))
}

function body(r:Thrown,dt:number,roads:Roads,car?:Car){
  r.age+=dt
  if(r.up>0||r.age>dazed&&Math.hypot(r.vx,r.vz)<.05){
    // The feet stay where they are and the hips come up over them.
    const reach=(p:number)=>-Math.sin(p)*hips
    const before=reach(r.pitch)
    r.up=Math.min(1,r.up+dt/rising)
    r.pitch=r.flat*Math.PI/2*(1-r.up*r.up*(3-2*r.up))
    const moved=reach(r.pitch)-before
    r.x+=moved*Math.sin(r.heading);r.z-=moved*Math.cos(r.heading)
    if(r.up===1&&car)r.heading+=clamp(delta(r.heading,heading(r,car)),-dt*3,dt*3)
  }else{
    const ease=1-Math.exp(-dt*7)
    r.pitch+=(r.flat*Math.PI/2-r.pitch)*ease
    r.heading+=delta(r.heading,r.course)*ease
  }
  const g=roads.ground(r.x,r.z,r.y-.5).y+.03
  const floor=g+hips*Math.cos(r.pitch)+thickness*Math.abs(Math.sin(r.pitch))
  r.vy-=9.81*dt;r.y+=r.vy*dt
  if(r.y<=floor){
    r.y=floor
    r.vy=r.vy<-2.2?-.25*r.vy:0
    drag(r,r.up>0?9:7.4,dt)
  }
}

/** Move someone who has been knocked down, until they are back on their feet. */
export function sprawl(r:Thrown,dt:number,roads:Roads,city:City,bodies:readonly MovingShape[],car?:Car,self?:MovingShape){
  if(!(dt>0))return
  const speed=Math.hypot(r.vx,r.vz),flying=speed>.01,walls=flying?city.obstacles(r.x,r.z,3+dt*speed):[]
  const steps=Math.ceil(dt*60),h=dt/steps
  for(let i=0;i<steps;i++){
    if(flying)skid(r,h,BICYCLE,roads,walls,bodies,self)
    body(r,h,roads,car)
  }
  // Whoever is hit again goes down again.
  if(car&&pushed(r,car,mix(.32+.38*clamp(r.age/.4),.3,r.up))&&r.up>0&&Math.hypot(car.vx,car.vz)>2.5)launch(r,r.vx,r.vz)
}

/** Move a knocked-over machine and its rider, and keep both out of the taxi. */
export function tumble(a:Agent,dt:number,roads:Roads,city:City,bodies:readonly MovingShape[],car?:Car){
  const f=a.fall
  if(!f||!(dt>0))return
  const speed=Math.hypot(a.vx,a.vz),moving=speed>.01,near=moving?city.obstacles(a.x,a.z,3+dt*speed):[]
  const steps=Math.ceil(dt*60),h=dt/steps
  for(let i=0;i<steps;i++){
    if(moving)skid(a,h,a.type,roads,near,bodies,a)
    machine(a,f,h,roads)
  }
  if(car)pushed(a,car,.42)
  sprawl(f.rider,dt,roads,city,bodies,car,a)
  a.speed=0;a.stuck+=dt
}
