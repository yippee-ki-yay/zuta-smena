import type { City } from './city'
import type { TramSection } from './trams'
import { fleetDimensions, type FleetCar } from './fleet'
import { Buckets, CURB, clamp, delta, heading, random, type XZ } from './geo'
import { lightPhase } from './pavement'
import type { Collider, Impact, VehicleState } from './physics'
import { Ensemble, look, type Figure } from './people/ensemble'
import { act, activity, type Situation } from './people/gestures'
import { ShoppingTrip, approach, marketPath } from './people/shopping'
import type { MarketDoors } from './market-doors'
import type { MovingShape } from './yielding'
import type { Fallen } from './audio/bystanders'
import { Riders, follow } from './people/rider'
import { Spill } from './people/takeaway'
import { fling, knock, softMass, sprawl } from './traffic/tumble'
import { dodgeReach, dodgeTime, stanceAt } from './people/dodge'
import { Routes, along, offset, onPath, type Path } from './people/routes'

interface Walker extends Figure {
  id:string
  /** Seconds left to act on the taxi's horn or lights. */
  warned:number
  /** Seconds before the taxi can startle them again. */
  nerve:number
  /** Making their own way back to the pavement after a fall. */
  astray:boolean
  shopping?:ShoppingTrip
  p:Path; dir:number; lane:number; cruise:number
  idle:number; turn:number; pause:number; scan:number
  run:number; escapeX:number; escapeZ:number; recover:number
  gaze:number; watch:number; hurry:number; entry:boolean; crossing:boolean; stop:boolean
  avoid:number; blocked:number; friend?:Walker
}
interface Car extends XZ {
  y:number; dx:number; dz:number; vx:number; vz:number
  width:number; length:number
  /** Nobody expects the taxi. They step aside when it honks or flashes. Without that, some leap clear at the last moment. */
  taxi:boolean
}
// Allow space for a short walk around a stopped car's bumper, while keeping
// the walker on the same crossing. The car's limits are half-dimensions.
const crossingLimit=2.55
const sq=(a:XZ,b:XZ)=>(a.x-b.x)**2+(a.z-b.z)**2
const driveVec=(p:Path,dir:number)=>p.heading+(dir<0?Math.PI:0)

function carAt(c:Car,x:number,z:number,pad:number){
  const dx=x-c.x,dz=z-c.z
  return Math.abs(dx*c.dz-dz*c.dx)<c.width+pad&&Math.abs(dx*c.dx+dz*c.dz)<c.length+pad
}
/** Sweep the relative motion through both axes of a car's footprint. */
function timeToCar(c:Car,a:Walker,vx:number,vz:number,margin:number){
  const ox=a.x-c.x,oz=a.z-c.z,rx=c.vx-vx,rz=c.vz-vz
  const side=ox*c.dz-oz*c.dx,front=ox*c.dx+oz*c.dz
  const sv=rx*c.dz-rz*c.dx,fv=rx*c.dx+rz*c.dz
  const w=c.width+margin,l=c.length+margin
  let start=0,end=20
  if(Math.abs(sv)<.001){
    if(Math.abs(side)>w)return Infinity
  }else{
    const a=(side-w)/sv,b=(side+w)/sv
    start=Math.max(0,Math.min(a,b));end=Math.min(end,Math.max(a,b))
  }
  if(Math.abs(fv)<.001){
    if(Math.abs(front)>l)return Infinity
  }else{
    const a=(front-l)/fv,b=(front+l)/fv
    start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b))
  }
  return start>end?Infinity:start
}

export class People {
  private ensemble=new Ensemble()
  // One record serves every person in turn, so a frame allocates nothing here.
  private situation:Situation={standing:false,waiting:false,friend:undefined}
  private riders=new Riders(look)
  private spill=new Spill()
  root=this.ensemble.root
  density=1
  /** Share of people who get themselves out of the taxi's way without a warning. */
  reflexes=.55
  private routes:Routes
  private walkers:Walker[]=[]
  private markets:MarketDoors[]=[]
  private nextVisit=new WeakMap<MarketDoors,number>()
  get crossingUsers(){return this.density>0?this.walkers:[]}
  private vehicles=new Buckets<Car>(21)
  private pool:Car[]=[]
  private neighbors=new Buckets<Walker>(4)
  private rng=random(1948)
  private refresh=0
  private scan=0
  private population=-1
  private serial=0
  /** People the taxi has knocked down since the last call to `impacts`. */
  struck=0
  /** They and the couriers, for the shouting. */
  readonly fallen:Fallen[]=[]
  private warm=true
  private pickup?:{x:number,z:number,heading:number}
  private reserved(x:number,z:number){
    const t=this.pickup
    if(!t)return false
    const dx=x-t.x,dz=z-t.z
    if(dx*dx+dz*dz>930)return false
    const c=Math.cos(t.heading),s=Math.sin(t.heading)
    const ahead=dx*s-dz*c,side=dx*c+dz*s
    return (ahead-1.3)**2+(side-2.4)**2<1.08**2||
      (ahead>-5&&ahead<2.6&&side>-.05&&side<2.44)||
      (ahead<=-5&&ahead>-29&&side>.25&&side<2.19)
  }

  constructor(private city:City){
    this.routes=new Routes(city)
  }
  reset(s:VehicleState,cars:FleetCar[]=[]){
    this.rng=random(1948+Math.round(s.x)*4096+Math.round(s.z))
    this.riders.reset()
    this.spill.clear()
    for(const doors of this.markets)doors.reset()
    this.markets.length=0
    this.nextVisit=new WeakMap()
    this.walkers.length=0
    this.vehicles.cells.clear()
    this.neighbors.cells.clear()
    this.warm=true;this.refresh=0;this.scan=0
    this.routes.refresh(s,true)
    const deliveries=this.riders.update(cars,0,s,false)
    this.root.visible=this.density>0||!!deliveries.length
    this.draw(this.walkers,0,s,this.city.roads.wet,deliveries)
  }
  private drawn?:Parameters<Ensemble['draw']>
  private draw(...crowd:Parameters<Ensemble['draw']>){this.drawn=crowd;this.ensemble.draw(...crowd)}
  /** Change for the season, without moving anybody. */
  redress(){
    for(const a of this.walkers){
      a.appearance=look(a.appearance.seed)
      a.activity=activity(a.appearance.seed,a.appearance.habit)
    }
    if(this.drawn)this.ensemble.draw(...this.drawn)
  }
  dispose(){this.ensemble.dispose()}

  private indexCars(s:VehicleState,cars:FleetCar[]){
    this.vehicles.cells.clear()
    let n=0
    const add=(c:VehicleState|FleetCar|TramSection,width:number,length:number)=>{
      const o=this.pool[n]??={x:0,y:0,z:0,dx:0,dz:0,vx:0,vz:0,width:0,length:0,taxi:false}
      n++
      o.taxi=c===s;o.x=c.x;o.y=c.y;o.z=c.z;o.width=width*.5;o.length=length*.5
      o.dx=Math.sin(c.heading);o.dz=-Math.cos(c.heading)
      o.vx='vx' in c?c.vx:c.speed*o.dx
      o.vz='vz' in c?c.vz:c.speed*o.dz
      this.vehicles.insert(o,c.x,c.z,c.x+o.vx*2.7,c.z+o.vz*2.7,o.length+4.5)
    }
    add(s,1.62,3.56)
    for(const c of cars){
      if(sq(s,c)>260**2)continue
      const d=fleetDimensions[c.type]
      add(c,d.width,d.length)
    }
    for(const b of this.city.trams?.sections??[])if(sq(s,b)<260**2)add(b,b.width,b.length)
  }

  private spawn(p:Path,d:number,dir:number,lane:number,cruise:number,friend?:Walker){
    const pos=onPath(p,d,lane),{x,z}=pos
    if(this.reserved(x,z)||!this.routes.clear(x,z))return
    const y=this.city.roads.land.at(x,z)+CURB+.007
    for(const c of this.vehicles.at(x,z))if(Math.abs(y-c.y)<2.6&&carAt(c,x,z,.68))return
    for(const other of this.walkers){
      const near=friend===other?.66:p.kind==='zebra'?1:2.65
      if(sq(pos,other)<near*near)return
    }
    const rng=this.rng,appearance=look(Math.floor(rng()*1000000))
    const phone=appearance.phone||appearance.habit==='text'||appearance.habit==='photo'
    const idling=p.kind!=='zebra'&&rng()<(phone?.26:.116)
    const idle=friend?friend.idle:idling?3+rng()*19:0
    const a:Walker={
      id:'walker-'+this.serial++,warned:0,nerve:0,astray:false,
      x,y,z,p,dir,lane,cruise,idle,
      heading:driveVec(p,dir)+(idle?(rng()-.5)*1.6:0),
      phase:rng(),pace:idle||p.kind==='zebra'?0:cruise,appearance,lean:0,slope:0,
      activity:activity(appearance.seed,appearance.habit),
      headTurn:0,alarm:0,turn:0,pause:6+rng()*30,scan:rng()*.15,
      run:0,escapeX:0,escapeZ:0,recover:0,gaze:0,watch:0,hurry:0,stop:false,entry:false,crossing:false,avoid:0,blocked:0
    }
    if(friend){
      a.friend=friend;friend.friend=a
      if(idle){a.heading=heading(a,friend);friend.heading=heading(friend,a)}
    }
    this.walkers.push(a)
    return a
  }

  private seed(s:VehicleState,target:number){
    const rng=this.rng
    const places:{p:Path;d:number;rank:number}[]=[]
    const fx=Math.sin(s.heading),fz=-Math.cos(s.heading)
    for(const p of this.routes.paths){
      const zebra=p.kind==='zebra'
      const count=zebra?2:Math.max(1,Math.ceil(p.length/9.4))
      for(let i=0;i<count;i++){
        const d=zebra?p.length*i:p.length*(i+.16+rng()*.68)/count
        const x=p.x+d*p.dx-s.x,z=p.z+d*p.dz-s.z
        const distance=Math.hypot(x,z)
        if(distance>167||distance<(this.warm?4.35:47))continue
        const front=Math.max(0,(x*fx+z*fz)/distance)
        const bias=(p.kind==='sidewalk'?.72:zebra?.68:1)*(1+.62*front)
        const rank=rng()*bias/(.36+(distance/96)**2)
        places.push({p,d,rank})
      }
    }
    places.sort((a,b)=>b.rank-a.rank)
    for(const {p,d} of places){
      if(this.walkers.length>=target)break
      const zebra=p.kind==='zebra',dir=zebra?(d===0?1:-1):rng()<.5?1:-1
      const paired=!zebra&&this.walkers.length+1<target&&rng()<(p.kind==='footway'?.24:.135)
      const lane=paired?-.43:(rng()-.5)*.86
      const cruise=(paired?1.03:1.15)+rng()*.46
      const a=this.spawn(p,d,dir,lane,cruise)
      if(paired&&a)this.spawn(p,clamp(d+(rng()-.5)*.6,0,p.length),dir,.43,cruise,a)
    }
  }

  private shopTraffic(s:VehicleState,clock:number,target:number){
    this.markets.length=0
    for(const block of this.city.tiles.values())for(const doors of block.markets??[]){
      const m=doors.market,d=sq(m,s)
      if(d>110**2){
        if(doors.root.visible)doors.reset()
        continue
      }
      doors.root.visible=true
      this.markets.push(doors)
      if(!target||d>67**2||clock<(this.nextVisit.get(doors)??0)||this.walkers.some(a=>a.shopping?.doors===doors))continue
      let shopper:Walker|undefined,best=81
      for(const a of this.walkers){
        const gap=sq(a,m)
        if(gap>=best||a.shopping||a.friend||a.p.kind==='zebra'||a.run>0||a.recover>0||Math.abs(a.y-m.y)>.9)continue
        if(!approach(doors,a,this.routes))continue
        shopper=a;best=gap
      }
      // Populate a real pedestrian path on arrival, before filling the
      // general crowd. Never create a shopper in front of a stationary cab.
      if(!shopper&&(this.warm||d>42**2)){
        const path=marketPath(doors,this.routes)
        if(path){
          // Give an incoming storefront a slot by retiring a distant
          // unpaired pedestrian outside the close crowd.
          if(this.walkers.length>=target){
            const index=this.walkers.findIndex(a=>!a.friend&&!a.crossing&&!a.shopping&&sq(a,s)>110**2)
            if(index>=0)this.walkers.splice(index,1)
          }
          if(this.walkers.length<target)shopper=this.spawn(path.p,path.d,this.rng()<.5?1:-1,0,1.23)
        }
      }
      if(!shopper)continue
      shopper.shopping=new ShoppingTrip(doors,shopper)
      shopper.idle=shopper.turn=shopper.pace=0
    }
  }

  private switchPath(a:Walker,forced=false){
    if(a.astray){
      // The way back is blocked. Any other pavement nearby will do.
      const near=this.routes.paths.filter(p=>p!==a.p&&p.kind!=='zebra'&&sq(a,onPath(p,clamp(along(p,a.x,a.z),0,p.length),0))<26**2)
      if(near.length)a.p=near[Math.floor(this.rng()*near.length)]
      a.entry=true;a.turn=.3;a.blocked=a.avoid=a.lane=0
      return
    }
    const match=forced?undefined:this.routes.next(a,a.p,a.heading,this.rng)
    if(match){
      a.p=match.p;a.dir=match.dir
      a.lane=(this.rng()-.5)*.65
      a.entry=true
    }else{
      a.dir=-a.dir
      a.idle=.62+this.rng()*2.65
      a.entry=false
    }
    if(a.friend){a.friend.friend=undefined;a.friend=undefined}
    a.crossing=false;a.hurry=0;a.turn=.38;a.blocked=0;a.avoid=0
  }

  private consider(a:Walker,s:VehicleState,clock:number,horn:boolean){
    const p=a.p,walk=a.crossing&&a.hurry>0?2.62:a.cruise,dx=p.dx*a.dir,dz=p.dz*a.dir
    const atZebra=p.kind==='zebra'&&!a.entry&&!a.crossing
    let wait=atZebra&&a.hurry>0,avoid=0,detour=Infinity,nearest=Infinity
    const crossingSpeed=Math.max(1.46,walk)
    if(atZebra&&!wait&&p.signal!==undefined){
      wait=lightPhase(clock,p.signal)!=='red'||lightPhase(clock+p.length/crossingSpeed+.72,p.signal)!=='red'
    }
    if(horn&&sq(a,s)<22**2&&Math.abs(a.y-s.y)<3.5){
      a.gaze=heading(a,s);a.watch=1.45
      a.warned=2.4
      if(sq(a,s)<7**2)a.alarm=Math.max(a.alarm,.62)
    }
    for(const c of this.vehicles.at(a.x,a.z)){
      if(Math.abs(c.y-a.y)>3.2)continue
      const moving=c.vx*c.vx+c.vz*c.vz>.7
      if(atZebra){
        const hit=timeToCar(c,a,dx*crossingSpeed,dz*crossingSpeed,.71)
        if(hit<(moving?Math.min(3.15,p.length/crossingSpeed+.35):p.length/crossingSpeed+.35))wait=true
      }
      // They get out of the taxi's way once it asks, and not before.
      if(c.taxi&&a.warned>0&&a.run<=0){
        const x=a.x-c.x,z=a.z-c.z,ahead=x*c.dx+z*c.dz,side=z*c.dx-x*c.dz
        if(moving?timeToCar(c,a,0,0,.6)<2.6:ahead>0&&ahead<11&&Math.abs(side)<c.width+.6){
          // Whoever is crossing carries on to the far side.
          const across=dz*c.dx-dx*c.dz
          this.flee(a,c,a.crossing&&Math.abs(across)>.5?across:side)
          continue
        }
      }
      if(c.taxi&&moving&&a.run<=0&&a.nerve<=0&&Math.hypot(c.vx,c.vz)>3){
        // Some notice sooner than others, and some not at all.
        const limit=.72+.36*(a.appearance.seed*.618%1)
        if(timeToCar(c,a,a.pace*Math.sin(a.heading),-a.pace*Math.cos(a.heading),.42)<limit){
          a.nerve=3.5
          a.gaze=heading(a,c);a.watch=1.3;a.alarm=Math.max(a.alarm,.75)
          if(this.rng()<this.reflexes&&this.dodge(a,c))return
        }
      }
      if(!moving){
        if(a.crossing&&a.run<=0){
          // The driver might stop over the stripes after the crossing
          // starts. Project their box onto the crosswalk, then keep the
          // selected side until our shoulders are past the far corner.
          const cos=Math.abs(p.dx*c.dx+p.dz*c.dz),sin=Math.abs(p.dx*c.dz-p.dz*c.dx)
          const half=c.length*cos+c.width*sin
          const front=(c.x-a.x)*dx+(c.z-a.z)*dz
          if(front< -half-.46||front>half+2.85||front>nearest)continue
          const reach=c.length*sin+c.width*cos+.53
          const middle=offset(p,c.x,c.z)
          if(Math.abs(middle-a.lane)>reach)continue
          const current=offset(p,a.x,a.z)
          const side=middle<current?1:-1
          const close=middle+reach*side,far=middle-reach*side
          // If even the shorter way round would take us several metres
          // off the crossing (e.g. a bus), return to the starting curb.
          // Keep signalling a crossing pedestrian to traffic until clear.
          if(Math.abs(close)>crossingLimit&&Math.abs(far)>crossingLimit&&front>half+.12){
            a.dir=-a.dir;a.turn=.34;a.avoid=0;a.stop=false;a.scan=.12
            return
          }
          detour=Math.abs(close)<=crossingLimit?close:far
          nearest=front
        }else if(timeToCar(c,a,dx*walk,dz*walk,.45)<1.3&&a.run<=0){
          const side=(c.z-a.z)*dx-(c.x-a.x)*dz
          avoid=(side<0?1:-1)*a.dir*1.15
        }
        continue
      }
      if(!c.taxi&&timeToCar(c,a,0,0,.46)<1.5){
        this.flee(a,c,(a.z-c.z)*c.dx-(a.x-c.x)*c.dz)
      }else if(!atZebra&&timeToCar(c,a,dx*walk,dz*walk,.63)<.82){
        wait=true
      }
    }
    if(atZebra&&!wait&&a.run<=0)a.crossing=true
    for(const b of this.neighbors.at(a.x,a.z)){
      if(b===a||b===a.friend||Math.abs(b.y-a.y)>1.6)continue
      const x=b.x-a.x,z=b.z-a.z,front=x*dx+z*dz,side=z*dx-x*dz
      if(front<-.21||front>2.12||Math.abs(side)>.84)continue
      const pass=side>.12?-1:1
      const gap=pass*a.dir*clamp(1.28-Math.abs(side)*.75-front*.15,.46,1.2)
      if(Math.abs(gap)>Math.abs(avoid))avoid=gap
    }
    a.avoid=Number.isFinite(detour)?clamp(detour,-crossingLimit,crossingLimit)-a.lane:clamp(avoid,-.94-a.lane,.94-a.lane)
    a.stop=wait
    a.scan=.088+this.rng()*.066
  }
  private flee(a:Walker,c:Car,side:number){
    const s=side<0?-1:1
    a.run=.54;a.alarm=1;a.recover=3.4
    a.escapeX=-c.dz*s;a.escapeZ=c.dx*s
    a.watch=1.1;a.gaze=Math.atan2(c.x-a.x,a.z-c.z)
  }
  /** Leap or dive to the side of a car that is about to hit them. False if there is nowhere to go. */
  private dodge(a:Walker,c:Car){
    const side=(a.z-c.z)*c.dx-(a.x-c.x)*c.dz,near=side<0?-1:1,fast=Math.hypot(c.vx,c.vz)>7
    let roll=this.rng()<(fast?.6:.3)
    a.recover=3.4
    // Off the kerb will do as well, if that is where the space is.
    const strayed=a.astray
    a.astray=!a.crossing
    const open=(s:number,roll:boolean)=>{
      const reach=dodgeReach(roll)
      for(const k of [.5,1])if(!this.room(a,a.x-c.dz*s*reach*k,a.z+c.dx*s*reach*k,true))return false
      return true
    }
    // The nearer side of the car, unless they stand about in the middle of it.
    let s=near
    if(!open(s,roll)){
      if(open(s,false))roll=false
      else if(Math.abs(side)<.4&&open(-s,roll))s=-s
      else{a.astray=strayed;return false}
    }
    a.dodge={roll,age:0,dx:-c.dz*s,dz:c.dx*s,speed:0}
    a.alarm=1;a.shopLight=0
    if(a.friend){a.friend.friend=undefined;a.friend=undefined}
    a.stop=false
    a.run=a.lean=a.slope=a.hurry=a.warned=a.avoid=a.blocked=a.idle=0
    return true
  }
  /** What the taxi can hit. Someone already lying down is pushed aside instead. */
  colliders(x:number,z:number,r:number,out:Collider[]){
    if(this.density<=0)return
    for(const a of this.walkers){
      if(a.fall||Math.abs(a.x-x)>r+1||Math.abs(a.z-z)>r+1)continue
      const d=a.dodge
      out.push({kind:'pole',id:a.id,x:a.x,y:a.y,z:a.z,radius:.24,height:1.7*a.appearance.scale,mass:softMass,bounce:0,
        vx:d?d.speed*d.dx:a.pace*Math.sin(a.heading),vz:d?d.speed*d.dz:-a.pace*Math.cos(a.heading)})
    }
  }
  impacts(events:readonly Impact[]){
    this.struck=this.fallen.length=0
    for(const e of events){
      if(typeof e.id!=='string'||e.speed<knock)continue
      const a=this.walkers.find(a=>a.id===e.id)
      if(a&&!a.fall)this.fell(a,e.vx,e.vz,e.localX)
    }
  }
  /** Knock someone down, thrown clear to the side of the bumper they were hit by. */
  private fell(a:Walker,vx:number,vz:number,side:number){
    const speed=Math.hypot(vx,vz)||1,k=Math.min(1,17/speed),out=(.35+.1*Math.min(speed,17))*1.7*(side<0?-1:1)
    a.fall=fling(a.x,a.y,a.z,a.heading,vx*k-vz/speed*out,vz*k+vx/speed*out)
    this.struck++
    this.fallen.push({at:a,female:a.appearance.female,seed:a.appearance.seed})
    a.shopping=undefined;a.shopLight=0
    if(a.friend){a.friend.friend=undefined;a.friend=undefined}
    a.crossing=a.stop=false
    a.dodge=undefined
    a.run=a.pace=a.lean=a.slope=a.hurry=a.warned=a.avoid=a.blocked=0
    a.alarm=1;a.idle=1.3
    for(const b of this.walkers){
      if(b===a||b.fall||b.shopping||sq(a,b)>11**2)continue
      b.gaze=heading(b,a);b.watch=3;b.alarm=Math.max(b.alarm,.6)
    }
  }
  private room(a:Walker,x:number,z:number,alarm:boolean){
    const zebra=a.p.kind==='zebra'&&a.crossing,cross=a.astray||zebra
    // A crossing may lead over the lane that is kept clear for the taxi.
    // Whoever is on the stripes goes on, or they would hold up the street.
    if(!alarm&&!zebra&&this.reserved(x,z)&&!this.reserved(a.x,a.z))return false
    // Someone who came to rest against a bollard or a wall may step out of it.
    if(!this.routes.clear(x,z,cross,.26,a.recover>0)&&!(a.astray&&!this.routes.clear(a.x,a.z,cross,.26,true)))return false
    for(const c of this.vehicles.at(x,z)){
      if(Math.abs(c.y-a.y)<2.4&&carAt(c,x,z,.26)&&!(alarm&&carAt(c,a.x,a.z,.28)))return false
    }
    for(const b of this.neighbors.at(x,z)){
      if(b===a||Math.abs(b.y-a.y)>1.7)continue
      const d=(x-b.x)**2+(z-b.z)**2
      if(d<.51**2&&d<sq(a,b))return false
    }
    return true
  }
  /** Handle a vehicle suddenly changing direction or mounting the pavement.
   * Push clear along the shortest unobstructed axis, then let steering take over. */
  private separate(a:Walker,c:Car){
    const dx=a.x-c.x,dz=a.z-c.z
    const forward=dx*c.dx+dz*c.dz,side=dz*c.dx-dx*c.dz
    const u=c.length+.29,v=c.width+.29
    const tries=[
      {d:v-side,x:-c.dz,z:c.dx},{d:v+side,x:c.dz,z:-c.dx},
      {d:u-forward,x:c.dx,z:c.dz},{d:u+forward,x:-c.dx,z:-c.dz}
    ]
    tries.sort((a,b)=>a.d-b.d)
    a.recover=3.4
    for(const t of tries){
      const x=a.x+t.x*t.d,z=a.z+t.z*t.d
      if(!this.room(a,x,z,false))continue
      a.x=x;a.z=z;a.run=.39;a.alarm=1
      a.escapeX=t.x;a.escapeZ=t.z
      return
    }
  }

  private step(a:Walker,dt:number,s:VehicleState,clock:number,horn:boolean,flash:boolean,cars:readonly MovingShape[]){
    if(a.fall){
      sprawl(a.fall,dt,this.city.roads,this.city,cars,s)
      follow(a,a.fall,dt,s)
      // Up again, they stare at the driver for a moment and walk off.
      if(a.fall.up===1&&(a.idle-=dt)<=0){
        a.fall=undefined
        a.entry=a.astray=true
        a.alarm=a.turn=a.scan=a.idle=0
      }
      const now=this.situation;now.standing=true;now.waiting=false;now.friend=undefined
      act(a,dt,clock,now)
      return
    }
    if(a.shopping){
      const trip=a.shopping
      if(!trip.step(a,dt,clock,(x,z)=>this.room(a,x,z,false),(x,z)=>this.city.roads.land.at(x,z)+CURB+.007)){
        this.nextVisit.set(trip.doors,clock+3+this.rng()*6)
        a.shopping=undefined;a.shopLight=0
        a.entry=true;a.scan=0;a.turn=.18;a.pause=15
      }
      const now=this.situation;now.standing=a.pace<.1;now.waiting=false;now.friend=undefined
      act(a,dt,clock,now)
      return
    }
    const p=a.p,zebra=p.kind==='zebra'
    for(const c of this.vehicles.at(a.x,a.z)){
      if(Math.abs(c.y-a.y)>=2.4||!carAt(c,a.x,a.z,.16))continue
      if(!c.taxi||Math.hypot(c.vx,c.vz)<knock){if(!a.dodge)this.separate(a,c)}
      else if(carAt(c,a.x,a.z,-.06)){
        // A wing or a tail swept over them without a proper blow.
        this.fell(a,c.vx,c.vz,(a.z-c.z)*c.dx-(a.x-c.x)*c.dz)
        return
      }
    }
    a.nerve-=dt
    if(a.dodge){
      const d=a.dodge,from=stanceAt(d.roll,d.age).reach
      d.age+=dt
      const step=stanceAt(d.roll,d.age).reach-from,x=a.x+d.dx*step,z=a.z+d.dz*step
      const free=this.room(a,x,z,true)
      if(free){a.x=x;a.z=z}
      d.speed=free&&dt>0?step/dt:0
      a.pace=Math.max(0,a.pace-dt*8)
      a.heading+=clamp(delta(a.heading,Math.atan2(d.dx,-d.dz)),-dt*16,dt*16)
      const y=this.city.roads.ground(a.x,a.z,a.y).y+.007
      a.y+=clamp(y-a.y,-dt*1.6,dt*1.6)
      a.headTurn*=Math.exp(-dt*9)
      if(d.age>=dodgeTime(d.roll)){
        a.dodge=undefined
        a.watch=1.8;a.gaze=heading(a,s);a.alarm=.6;a.scan=a.turn=0
        // Whoever was on a crossing hurries over it. Anyone else gets their breath back and returns to the pavement.
        if(!a.crossing){a.entry=a.astray=true;a.idle=.5+this.rng()}
      }
      const now=this.situation;now.standing=true;now.waiting=false;now.friend=undefined
      act(a,dt,clock,now)
      return
    }
    const t=along(p,a.x,a.z),lat=offset(p,a.x,a.z)
    const remaining=a.dir>0?p.length-t:t
    const start=a.dir>0?0:p.length
    a.run-=dt;a.turn-=dt;a.scan-=dt;a.idle-=dt;a.watch-=dt;a.pause-=dt;a.recover-=dt;a.warned-=dt
    if(a.astray){a.recover=1;if(!a.entry&&this.routes.clear(a.x,a.z,false,.26))a.astray=false}
    a.alarm=Math.max(0,a.alarm-dt*.81)
    a.hurry=Math.max(0,a.hurry-dt)
    // Walkers already on the stripes hurry to the far kerb. Those at the
    // edge wait a moment before stepping out, even with a green signal.
    if(flash&&Math.abs(a.y-s.y)<2.6){
      const x=a.x-s.x,z=a.z-s.z,c=Math.cos(s.heading),f=Math.sin(s.heading)
      const ahead=x*f-z*c
      if(ahead>1&&ahead<34&&Math.abs(x*c+z*f)<2.4+.215*ahead){
        a.gaze=heading(a,s);a.watch=1.32;a.warned=2.4
        if(zebra){
          a.hurry=a.crossing?2.65:1.28
          if(a.crossing){a.idle=0;a.alarm=Math.max(a.alarm,.58)}
        }
      }
    }
    if(a.scan<=0||horn||flash)this.consider(a,s,clock,horn)
    if(a.dodge)return
    if(a.pause<=0&&!zebra&&!a.friend){
      a.idle=.7+this.rng()*4;a.pause=22+this.rng()*43
    }
    // A couple walking together sometimes stops to finish the story.
    const friend=a.friend
    if(friend&&a.pause<=0&&!zebra&&!a.entry&&a.run<=0){
      if(friend.p===p&&!friend.entry&&friend.run<=0&&sq(a,friend)<1.7**2)a.idle=friend.idle=6+this.rng()*13
      a.pause=friend.pause=26+this.rng()*40
    }
    const alarm=a.run>0
    const lane=a.lane+a.avoid
    let target=driveVec(p,a.dir)
    if(alarm){
      target=Math.atan2(a.escapeX,-a.escapeZ)
    }else if(a.entry){
      const point=onPath(p,zebra?start:clamp(t,0,p.length),lane)
      if(sq(point,a)<.31**2)a.entry=false
      else target=heading(a,point)
    }else{
      target+=a.dir*clamp((lane-lat)*.74,-.91,.91)
    }
    if(a.idle>0&&a.friend&&!alarm)target=heading(a,a.friend)
    const turning=delta(a.heading,target)
    a.heading+=clamp(turning,-dt*(alarm?10:4.85),dt*(alarm?10:4.85))
    const waiting=a.stop||a.idle>0||a.turn>0||Math.abs(turning)>1.12||(zebra&&!a.entry&&!a.crossing)
    let speed=alarm?3.36:waiting?0:zebra?Math.max(a.cruise,a.crossing&&a.hurry>0?2.62:1.46):a.cruise
    if(a.friend&&speed>0&&!alarm){
      const gap=(a.friend.x-a.x)*p.dx*a.dir+(a.friend.z-a.z)*p.dz*a.dir
      speed*=clamp(1+.42*gap,.4,1.16)
    }
    let pace=a.pace+clamp(speed-a.pace,-dt*6,dt*(alarm?14:3.1))
    if(!alarm&&(a.stop||zebra&&!a.entry&&!a.crossing))pace=0
    if(!a.entry&&remaining<.29&&!alarm&&!a.crossing&&zebra)pace=0
    const facingX=alarm?a.escapeX:Math.sin(a.heading),facingZ=alarm?a.escapeZ:-Math.cos(a.heading)
    let advance=pace*dt
    let x=a.x+advance*facingX,z=a.z+advance*facingZ
    let clear=true
    if(advance>.0001){
      clear=this.room(a,x,z,alarm)
      if(!clear){
        // At a pinch point take a short side step. Stay inside the usable strip.
        const side=(a.avoid||-lat)*a.dir<0?-1:1
        for(const angle of [.98,-.98,1.56,-1.56]){
          const next=a.heading+angle*side
          const nx=a.x+Math.sin(next)*advance,nz=a.z-Math.cos(next)*advance
          if(!alarm&&Math.abs(offset(p,nx,nz))>Math.max(a.crossing?crossingLimit:1.38,Math.abs(lat)))continue
          if(!this.room(a,nx,nz,alarm))continue
          x=nx;z=nz;clear=true;break
        }
      }
    }
    if(!clear){
      advance=pace=0
      a.blocked+=dt
      if(a.blocked>.57&&!a.crossing&&!alarm){this.switchPath(a,true);return}
    }else if(advance>0){
      const progress=((x-a.x)*p.dx+(z-a.z)*p.dz)*a.dir
      a.x=x;a.z=z
      if(progress<.08*advance&&!a.entry&&!alarm)a.blocked+=dt
      else a.blocked=0
      a.phase=(a.phase+advance/a.appearance.stride)%1
      if(a.blocked>1.12&&!a.crossing){this.switchPath(a,true);return}
    }
    if(a.crossing&&a.blocked>2.6&&!alarm){
      // Other people or fixed street furniture can close both gaps.
      a.dir=-a.dir;a.turn=.34;a.avoid=0;a.blocked=0;a.scan=0
    }
    a.pace=pace
    if(!a.entry&&remaining<.26&&!alarm&&(!zebra||a.crossing)){
      this.switchPath(a)
    }
    const h=this.city.roads.land
    const y=h.at(a.x,a.z)
    a.y=(zebra||a.astray?this.city.roads.ground(a.x,a.z,y).y:y+CURB)+.007
    a.slope=clamp(h.at(a.x+facingX*.5,a.z+facingZ*.5)-h.at(a.x-facingX*.5,a.z-facingZ*.5),-.16,.16)
    a.lean+=dt*5.5*(clamp(-turning*.12,-.105,.105)-a.lean)
    const seed=a.appearance.seed
    const attention=a.watch>0?delta(a.heading,a.gaze):
      zebra&&waiting?.9*Math.sin(clock*2.46+seed):
      a.friend&&Math.sin(.9*clock+seed)>.27?delta(a.heading,heading(a,a.friend)):
      .16*Math.sin(clock*1.67+seed)+.44*Math.max(0,Math.sin(clock*.61+seed))**6
    a.headTurn+=clamp(clamp(attention,-1.16,1.16)-a.headTurn,-dt*2.65,dt*2.65)
    const now=this.situation;now.standing=pace<.1;now.waiting=waiting&&!a.crossing;now.friend=a.friend
    act(a,dt,clock,now)
  }

  update(dt:number,s:VehicleState,cars:FleetCar[],clock:number,horn:boolean,pickup?:{x:number,z:number,heading:number},flash=false){
    this.pickup=pickup
    dt=clamp(dt,0,.095)
    const deliveries=this.riders.update(cars,dt,s,horn,flash,this.fallen)
    const food=this.spill.update(dt,s,cars,this.city.roads)
    if(this.density<=0){
      this.refresh-=dt
      if(this.refresh<=0){this.shopTraffic(s,clock,0);this.refresh=.84}
      for(const doors of this.markets)doors.update(dt,[])
      this.root.visible=!!(deliveries.length||food.length)
      if(this.root.visible)this.draw([],clock,s,this.city.roads.wet,deliveries,food)
      this.warm=true
      return
    }
    this.root.visible=true
    this.refresh-=dt;this.scan-=dt
    const target=Math.round(clamp(this.density*88,0,152))
    const refill=this.warm||this.refresh<=0||target!==this.population
    this.indexCars(s,cars)
    if(refill||this.scan<=0||horn||flash){
      this.neighbors.cells.clear()
      for(const a of this.walkers)this.neighbors.insert(a,a.x,a.z,a.x,a.z,2.4)
      this.scan=.07
    }
    if(refill){
      this.routes.refresh(s)
      for(let i=this.walkers.length-1;i>=0;i--){
        const a=this.walkers[i]
        if(sq(a,s)<191**2&&i<target)continue
        if(a.friend)a.friend.friend=undefined
        this.walkers.splice(i,1)
      }
      this.shopTraffic(s,clock,target)
      this.seed(s,target)
      this.population=target;this.warm=false;this.refresh=.84
    }
    for(const doors of this.markets)doors.update(dt,this.walkers)
    const bodies=[...cars,...this.city.trams?.sections??[]]
    for(const a of this.walkers)this.step(a,dt,s,clock,horn,flash,bodies)
    this.draw(this.walkers,clock,s,this.city.roads.wet,deliveries,food)
  }
}
export async function loadPeople(city:City){
  return new People(city)
}
