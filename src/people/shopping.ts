import {clamp,delta,dist,heading,mix,type XZ} from '../geo'
import {localDepth,localPoint,type MarketDoors} from '../market-doors'
import type {Figure} from './ensemble'
import {along,onPath,type Routes} from './routes'

// Only the final half metre through the shop cutout bypasses the wall
// collider. All connections from the footway must stay on clear pavement.
export function approach(doors:MarketDoors,from:XZ,routes:Routes){
  const m=doors.market,z=localDepth(m,from)
  if(z>-.89||z< -8.5||dist(m,from)>9)return false
  const to=localPoint(m,0,-.96)
  const steps=Math.ceil(dist(from,to)/.27)
  for(let i=1;i<steps;i++){
    if(!routes.clear(mix(from.x,to.x,i/steps),mix(from.z,to.z,i/steps)))return false
  }
  for(const d of [-.96,-.72,-.48]){
    const p=localPoint(m,0,d)
    if(!routes.clear(p.x,p.z,false,.23))return false
  }
  return true
}

export function marketPath(doors:MarketDoors,routes:Routes){
  const m=doors.market,point=localPoint(m,0,-2.85)
  let best,score=9
  for(const p of routes.paths){
    if(p.kind==='zebra')continue
    const d=clamp(along(p,point.x,point.z),.5,p.length-.5)
    const start=onPath(p,d,0),gap=dist(start,point)
    if(gap<score&&approach(doors,start,routes)){
      score=gap
      best={p,d}
    }
  }
  return best
}

export class ShoppingTrip{
  private targets:XZ[]
  private next=0
  private wait=0
  private blocked=0
  constructor(readonly doors:MarketDoors,a:Figure){
    const m=doors.market,side=a.appearance.seed%2?1:-1
    const aisle=Math.min(m.depth-.82,2.58)
    this.targets=[
      localPoint(m,0,-.96),localPoint(m,0,aisle),localPoint(m,side*1.43,aisle),
      localPoint(m,0,aisle),localPoint(m,0,-.96),{x:a.x,z:a.z}
    ]
  }
  step(a:Figure,dt:number,clock:number,room:(x:number,z:number)=>boolean,ground:(x:number,z:number)=>number){
    const m=this.doors.market,target=this.targets[this.next]
    const z=localDepth(m,a)
    a.shopLight=clamp((z+1.42)/1.88)
    const bearing=this.wait>0?Math.atan2(-m.v,-m.u)+.32*Math.sin(clock):heading(a,target)
    const turn=delta(a.heading,bearing)
    a.heading+=clamp(turn,-dt*4.3,dt*4.3)
    a.headTurn=clamp(turn*.42,-.7,.7)+.12*Math.sin(clock*2)
    a.lean=clamp(-turn*.09,-.075,.075)
    const distance=dist(a,target)
    const crossing=this.next===1||this.next===4
    const inFront=this.next===1?z<0:z>0
    const closed=crossing&&inFront&&Math.abs(z)<.56&&this.doors.clearance*m.half<.43
    const stop=this.wait>0||closed||Math.abs(turn)>1.05
    const speed=stop?0:Math.min(1.29,Math.sqrt(distance*4.5))
    a.pace+=clamp(speed-a.pace,-dt*5,dt*3.5)
    this.wait=Math.max(0,this.wait-dt)
    const step=stop?0:Math.min(distance,dt*a.pace)
    if(step>0){
      const x=a.x+(target.x-a.x)*step/distance,z1=a.z+(target.z-a.z)*step/distance
      const depth=localDepth(m,{x,z:z1})
      if(depth<-.46&&!room(x,z1)){
        a.pace=0
        this.blocked+=dt
        // Rejoin the street network if the approach or return path is blocked.
        return this.blocked<2.3||z>-.47
      }
      this.blocked=0
      a.x=x;a.z=z1
      a.y=mix(ground(x,z1),m.y+.029,clamp((depth+.75)/.68))
      a.phase=(a.phase+step/a.appearance.stride)%1
      a.slope=0
    }
    if(!stop&&distance-step<.045){
      this.next++
      if(this.next===3)this.wait=3.2+(a.appearance.seed%39)*.1
    }
    return this.next<this.targets.length
  }
}
