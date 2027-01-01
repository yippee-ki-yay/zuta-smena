import {fleetDimensions,type FleetCar} from '../fleet'
import {clamp,delta,type Roads} from '../geo'
import type {City} from '../city'
import type {VehicleState} from '../physics'
import type {Agent} from '../traffic'
import {obstacleGap,separation,type Pedestrian} from '../yielding'
import {BICYCLE,courier} from './kinds'
import {topple,tumble} from './tumble'

interface Balance {heading:number;look:number;held:number;brake:number}
const balancing=new WeakMap<FleetCar,Balance>()

/** Turn toward the side of the bump once the rider has a foot down. */
export function courierGlance(car:FleetCar){
  const b=balancing.get(car)
  return b?b.look*clamp(b.held/.24)*clamp((1.05-b.held)/.34):0
}

function steady(a:Agent,vx:number,vz:number,spin:number){
  const last=balancing.get(a)
  const kick=Math.hypot(vx-a.vx,vz-a.vz)
  // Resting contacts from the Yugo must not perpetually restart the timer.
  if(last&&kick<.24&&Math.abs(spin-a.omega)<.32)return
  const h=last?.heading??a.heading,s=Math.sin(h),c=Math.cos(h)
  // A rider can countersteer and plant a foot after a nudge. Limit the speed
  // the solver would give a free, very light rigid body.
  const limit=Math.min(a.type===BICYCLE?7.6:14,Math.max(a.speed,0)+1.25)
  const forward=clamp(vx*s-vz*c,-1.4,limit),side=clamp(vx*c+vz*s,-2.8,2.8)
  const brake=a.type===BICYCLE?4.4:5.8
  balancing.set(a,{heading:h,look:side<-.06?.9:-.9,held:0,brake})
  const route=a.route??a.resume?.route
  if(route)a.resume={route,wait:Math.max(a.resume?.wait??0,1.18)}
  a.route=null;a.crashed=true;a.braking=true;a.target=a.stuck=0
  a.vx=s*forward+c*side;a.vz=-c*forward+s*side;a.speed=Math.max(0,forward)
  a.omega=clamp(spin*.52,-1.42,1.42)
}

/** The Yugo's contact solver has already exchanged momentum. Keep the
 * resulting velocity and yaw, including the tangential part of a scrape. */
export function shove(a:Agent,vx:number,vz:number,spin:number,mild:boolean){
  if(a.fall)return
  if(courier(a.type)){
    if(mild)steady(a,vx,vz,spin)
    else{
      topple(a,vx,vz,spin)
      balancing.delete(a)
    }
    return
  }
  if(mild){
    if(a.route)a.resume={route:a.route,wait:.55}
  }else{
    // The street would stay shut behind a car that can still drive.
    const route=a.route??a.resume?.route
    a.resume=route?{route,wait:6,shaken:true}:undefined
  }
  a.crashed=true;a.route=null;a.braking=true
  a.vx=vx;a.vz=vz;a.omega=spin
}

type Nearby=Agent|NonNullable<City['trams']>['sections'][number]

function brake(v:number,rate:number,t:number){
  return Math.sign(v)*Math.max(0,Math.abs(v)-rate*t)
}

function countersteer(a:Agent,b:Balance,t:number){
  const s=Math.sin(b.heading),c=Math.cos(b.heading)
  const f=a.vx*s-a.vz*c,r=a.vx*c+a.vz*s
  const forward=brake(f,b.brake,t),right=brake(r,5.2,t)
  // Integrate only up to the stop, including inside the final substep.
  const along=(f+forward)*.5*Math.min(t,Math.abs(f)/b.brake)
  const across=(r+right)*.5*Math.min(t,Math.abs(r)/5.2)
  a.x+=s*along+c*across;a.z+=-c*along+s*across
  a.vx=s*forward+c*right;a.vz=-c*forward+s*right
  // Critically damp yaw back toward the pre-impact course.
  const k=5.2,turn=delta(b.heading,a.heading),v=a.omega+k*turn,decay=Math.exp(-k*t)
  a.heading=b.heading+(turn+v*t)*decay
  a.omega=(a.omega-k*v*t)*decay
}

function pedestrianAhead(a:Pick<Agent,'x'|'y'|'z'|'heading'|'type'>,people:readonly Pedestrian[],t=0){
  if(!people.length)return false
  const {width,length}=fleetDimensions[a.type],pad=t?.56:.32
  const s=Math.sin(a.heading),c=Math.cos(a.heading)
  for(const b of people){
    if(Math.abs(b.y-a.y)>2.45||Math.abs(b.x-a.x)>7||Math.abs(b.z-a.z)>7)continue
    const x=b.x+t*b.pace*Math.sin(b.heading)-a.x,z=b.z-t*b.pace*Math.cos(b.heading)-a.z
    if(Math.abs(x*c+z*s)<width*.5+pad&&Math.abs(x*s-z*c)<length*.5+pad)return true
  }
  return false
}

/** Check the first metre before handing control back to the route planner.
 * A contact behind the rider must still allow them to pull away. */
function clearToRide(a:Agent,roads:Roads,city:City,bodies:Nearby[],player:VehicleState|undefined,people:readonly Pedestrian[]){
  const s=Math.sin(a.heading),c=Math.cos(a.heading),walls=city.obstacles(a.x,a.z,3)
  const traffic=player?[...bodies,player]:bodies
  for(const t of [.2,.4,.6,.8,1]){
    const p={x:a.x+t*t*s,z:a.z-t*t*c,y:a.y,heading:a.heading,type:a.type}
    if(roads.ground(p.x,p.z,p.y).surface==='water'||pedestrianAhead(p,people,t))return false
    for(const w of walls){
      const next=obstacleGap(p,w)
      if(next<.1&&next<=obstacleGap(a,w))return false
    }
    for(const b of traffic){
      if(b===a||Math.abs(b.y-a.y)>2.45)continue
      const x=p.x-t*b.vx,z=p.z-t*b.vz
      if(Math.abs(x-b.x)>13||Math.abs(z-b.z)>13)continue
      const next=separation({...p,x,z},b)
      if(next<.18&&next<=separation(a,b))return false
    }
  }
  return true
}

// Secondary contact with a vehicle, wall or post during a slide. Use the
// outward normal of the separating axis, leaving tangent motion intact.
// Rail vehicles have no free lateral degree of freedom.
function rebound(a:Agent,gap:()=>number,b?:Nearby){
  const d=.004,x=a.x,z=a.z
  a.x=x+d;let nx=gap()
  a.x=x-d;nx-=gap()
  a.x=x;a.z=z+d;let nz=gap()
  a.z=z-d;nz-=gap();a.z=z
  const norm=Math.hypot(nx,nz)
  a.omega*=.24
  if(norm<1e-7){a.vx=a.vz=0;return}
  nx/=norm;nz/=norm
  const closing=(a.vx-(b?.vx||0))*nx+(a.vz-(b?.vz||0))*nz
  if(closing>=0)return
  const m=fleetDimensions[a.type].mass
  const other=b&&'type'in b?b:undefined
  const inv=other?1/fleetDimensions[other.type].mass:0
  const impulse=-1.10*closing/(1/m+inv)
  a.vx+=nx*impulse/m;a.vz+=nz*impulse/m
  if(impulse/m>2.6&&!a.resume?.shaken)a.resume=undefined
  if(other&&impulse>30){
    shove(other,other.vx-nx*impulse*inv,other.vz-nz*impulse*inv,other.omega,impulse*inv<2.6)
  }
}

export function slide(a:Agent,dt:number,roads:Roads,city:City,bodies:Nearby[],player?:VehicleState,people:readonly Pedestrian[]=[]){
  if(a.fall){tumble(a,dt,roads,city,bodies,player);return}
  const balance=balancing.get(a)
  // At the peak of the wobble the yaw rate can be zero for one frame.
  const correcting=balance&&balance.held<.8?Math.abs(delta(balance.heading,a.heading))*5.2:0
  const travel=dt*(Math.hypot(a.vx,a.vz)+(Math.abs(a.omega)+correcting)*fleetDimensions[a.type].length*.5)
  if(travel>.0001){
    const walls=city.obstacles(a.x,a.z,travel+fleetDimensions[a.type].length*.5+1)
    const steps=Math.max(1,Math.ceil(travel/.16)),h=dt/steps
    for(let i=0;i<steps;i++){
      const before={x:a.x,y:a.y,z:a.z,heading:a.heading,type:a.type}
      if(balance)countersteer(a,balance,h)
      else{a.x+=h*a.vx;a.z+=h*a.vz;a.heading+=h*a.omega}
      const g=roads.ground(a.x,a.z,a.y)
      let blocked=g.surface==='water'||!!balance&&pedestrianAhead(a,people)
      if(balance&&player&&Math.abs(a.y-player.y)<2.45){
        const next=separation(a,player)
        if(next<.015&&next<separation(before,player)-1e-6)blocked=true
      }
      for(const b of bodies){
        if(b===a||Math.abs(a.x-b.x)>13||Math.abs(a.z-b.z)>13||Math.abs(a.y-b.y)>2.45)continue
        const next=separation(a,b)
        if(next>=.015||next>=separation(before,b)-1e-6)continue
        if(!balance)rebound(a,()=>separation(a,b),b)
        blocked=true
        break
      }
      if(!blocked)for(const w of walls){
        const next=obstacleGap(a,w)
        if(next>=.015||next>=obstacleGap(before,w)-1e-6)continue
        if(!balance)rebound(a,()=>obstacleGap(a,w))
        blocked=true
        break
      }
      if(blocked){
        a.x=before.x;a.z=before.z;a.heading=before.heading
        if(balance||g.surface==='water')a.vx=a.vz=a.omega=0
        break
      }
      a.y=g.y+.03
      if(balance)a.spin+=((a.x-before.x)*Math.sin(a.heading)-(a.z-before.z)*Math.cos(a.heading))/fleetDimensions[a.type].radius
      else a.spin+=h*(a.vx*Math.sin(a.heading)-a.vz*Math.cos(a.heading))/fleetDimensions[a.type].radius
    }
    if(!balance){
      const damp=Math.exp(-dt*(a.resume&&!a.resume.shaken?.83:1.63))
      a.vx*=damp;a.vz*=damp;a.omega*=Math.exp(-dt*2.25)
    }
    a.speed=a.vx*Math.sin(a.heading)-a.vz*Math.cos(a.heading)
  }else if(dt>0)a.speed=a.vx=a.vz=a.omega=0
  if(balance){
    const side=a.vx*Math.cos(balance.heading)+a.vz*Math.sin(balance.heading)
    const lean=clamp(side*.083-.045*a.omega,-.19,.19)+.042*clamp(1-Math.abs(a.speed))
    a.roll+=(lean-a.roll)*(1-Math.exp(-dt*9))
    a.speed=Math.max(0,a.speed)
    if(Math.hypot(a.vx,a.vz)>.03)return
    balance.held+=dt;a.stuck+=dt
  }
  const shaken=!!a.resume?.shaken
  if(shaken&&travel>.0001)return
  if(a.resume&&(a.resume.wait-=dt)<=0){
    if((balance||shaken)&&!clearToRide(a,roads,city,bodies,player,people)){
      a.resume.wait=.35
      return
    }
    const route=a.resume.route
    a.resume=undefined
    if(route.rejoin(a,shaken)){
      if(balance)balancing.delete(a)
      a.route=route;a.crashed=false;a.stuck=0;a.omega=0
      a.target=a.speed=Math.max(0,a.speed)
      route.place(a,0)
    }
  }
}
