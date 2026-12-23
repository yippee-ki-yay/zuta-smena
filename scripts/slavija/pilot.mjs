import {steeringLock} from '../../src/physics/steering.ts'
// Pure pursuit driver. The robot may use only pedals, steering, and gear changes.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const heading=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const memories=new WeakMap()
export function aim(path,origin,look){
  let last=origin
  for(const p of path){
    const d=distance(last,p)
    if(d>look)return {x:last.x+(p.x-last.x)*look/d,z:last.z+(p.z-last.z)*look/d}
    last=p;look-=d
  }
  return last
}
function forecast(s,run,locals,wish){
  // Use only visible colliders and the marked route. In a bend the bonnet
  // can swing into a vehicle beside us before it crosses our current axis.
  const previous=memories.get(run),cars=new Map(),elapsed=run.elapsed
  const dt=elapsed-(previous?.elapsed??elapsed)
  const path=run.path.slice(1),poses=[]
  for(let t=.2;t<3.2;t+=.2){
    const d=t*Math.max(.75,s.speed+clamp(wish-s.speed,-2*t,t)*.5)
    const a=aim(path,s,d),b=aim(path,s,d+1.25)
    const h=heading(a,b)
    poses.push({...a,d,t,h,c:Math.cos(h),u:Math.sin(h)})
  }
  let cap=wish
  for(const b of locals){
    const old=dt>0&&dt<.2?previous?.cars.get(b.id):null
    const change=b.heading-(old?.heading??b.heading)
    const rate=old?.rate||0
    const yaw=old?rate+clamp(dt*8)*(clamp(Math.atan2(Math.sin(change),Math.cos(change))/dt,-.7,.7)-rate):0
    cars.set(b.id,{heading:b.heading,rate:yaw})
    const lead=(b.x-s.x)*Math.sin(s.heading)-(b.z-s.z)*Math.cos(s.heading)
    if(lead<-b.length*.5||Math.abs(b.y-s.y)>3||lead>31)continue
    for(const p of poses){
      const turn=yaw*Math.min(p.t,1.7),a=Math.cos(turn*.5),k=Math.sin(turn*.5)
      const x=b.x+p.t*(a*b.vx-k*b.vz)-p.x,z=b.z+p.t*(a*b.vz+k*b.vx)-p.z
      const h=b.heading+turn,co=Math.abs(Math.cos(p.h-h)),si=Math.abs(Math.sin(p.h-h))
      const w=b.width*.5,l=b.length*.5,pad=.3+.08*p.t
      if(Math.abs(x*p.c+z*p.u)>.78+co*w+si*l+pad||Math.abs(x*p.u-z*p.c)>1.75+si*w+co*l+pad)continue
      if(Math.abs(x*Math.cos(h)+z*Math.sin(h))>w+co*.78+si*1.75+pad||
        Math.abs(x*Math.sin(h)-z*Math.cos(h))>l+si*.78+co*1.75+pad)continue
      cap=Math.min(cap,Math.sqrt(Math.max(0,p.d-2.75)*4.7))
      break
    }
  }
  memories.set(run,{elapsed,cars})
  return cap
}
export function pilot(s,run,locals=[],wish=8){
  const {speed:v,heading:theta}=s
  const origin={x:s.x-1.07*Math.sin(theta),z:s.z+1.07*Math.cos(theta)}
  const look=5.1+.55*Math.max(0,v)
  const focus=aim(run.path,origin,look)
  const delta=heading(origin,focus)-theta
  const lock=steeringLock(v)
  const steer=clamp(Math.atan(4.51*Math.sin(delta)/look)/lock,-1,1)
  let wanted=run.along<35?Math.max(wish,10):run.along>165&&run.along<205?wish*.79:wish
  wanted=forecast(s,run,locals,wanted)
  for(const b of locals){
    const lead=(b.x-s.x)*Math.sin(theta)-(b.z-s.z)*Math.cos(theta)
    const side=(b.x-s.x)*Math.cos(theta)+(b.z-s.z)*Math.sin(theta)
    if(lead<-.8||lead>25||Math.abs(side)>13)continue
    const half=b.length/2,wr=b.width/2
    const yaw=b.heading-theta,c=Math.cos(yaw),q=Math.sin(yaw)
    const dx=(b.vx||0)*Math.sin(theta)-(b.vz||0)*Math.cos(theta)
    const dz=(b.vx||0)*Math.cos(theta)+(b.vz||0)*Math.sin(theta)
    const room=lead-1.94-half*Math.abs(c)-wr*Math.abs(q)
    if(Math.abs(side)<.95+half*Math.abs(q)+wr*Math.abs(c)&&lead>0)wanted=Math.min(wanted,Math.max(0,dx+(room-2.2)*.55))
    // Anticipate traffic crossing the lane at an angle.
    if(Math.abs(dz)>1.6&&side*dz<0&&lead>1.6){
      const t=-side/dz,d=lead+dx*t
      if(t<2.3&&d>0&&Math.abs(d-v*t)<6+half)wanted=Math.min(wanted,Math.max(0,(d-6)*.45))
    }
  }
  const error=wanted-v
  return {steer,throttle:clamp(.107+error*.64),brake:wanted<.3?.87:clamp(-.217*error-.03),handbrake:false,brakeOnly:true}
}
