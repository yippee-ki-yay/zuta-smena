import {heading,type XYZ} from '../geo'
import {fleetDimensions} from '../fleet'
import type {Agent,Course} from '../traffic'
import type {VehicleState} from '../physics'
import type {Tram,TramService} from '../trams/service'
import {separation,type MovingShape,type Pedestrian} from '../yielding'
import {courier} from './kinds'

// Seconds everyone in a standoff has been stopped before one of them moves,
// how far that can be, the gap left to the others, and the speed.
const patience=5,furthest=8,room=.3,pace=1.1
type Body=MovingShape&XYZ&{vx:number;vz:number}

/** The pose of a vehicle `d` metres further along its route, or behind it. */
export function poseAt(route:Course,type:number,d:number):MovingShape{
  const span=route.bus?3.7:courier(type)?.64:1.9
  const back=route.target(d-span),front=route.target(d+span),mid=route.target(d)
  return {type,x:mid.x*.52+(back.x+front.x)*.24,z:mid.z*.52+(back.z+front.z)*.24,y:mid.y,heading:heading(back,front)}
}
const near=(a:XYZ,b:XYZ,r:number)=>Math.abs(a.x-b.x)<r&&Math.abs(a.z-b.z)<r&&Math.abs(a.y-b.y)<2.5
const lengthOf=(b:MovingShape)=>b.type===undefined?b.length??3.7:fleetDimensions[b.type].length
const driver=(v:Agent|Tram):v is Agent=>'route' in v

interface Move {
  car:Agent
  /** Distance along the route to go to, in either direction. */
  to:number
  back:boolean
  /** Who it makes room for, and how far they go before normal driving resumes. */
  other:Agent|Tram
  from:number
  passed:number
  until:number
}

/** Vehicles that stand in a ring, each waiting for the next to move, stay
 * there for good. Someone who can creep out without getting closer to the
 * others does. Otherwise one backs up, lets the other through and carries on. */
export class Standoffs {
  private moves=new Map<Agent,Move>()
  /** Who made room in vain, and when to let them try again. */
  private tried=new Map<Agent,number>()
  private due=0
  private bodies:Body[]=[]
  private people:readonly Pedestrian[]=[]
  private blocker(a:Agent,cars:Agent[],trams:Tram[]):Agent|Tram|undefined{
    const reach=lengthOf(a)*.5+5
    const close=cars.filter(b=>b!==a&&b.route&&near(a,b,reach+lengthOf(b)*.5))
    const rails=trams.filter(t=>t.sections.some(b=>near(a,b,reach+5)))
    for(let d=.5;d<=5;d+=.5){
      const p=poseAt(a.route!,a.type,d)
      for(const b of close)if(separation(p,b)<.2)return b
      for(const t of rails)if(t.sections.some(b=>near(a,b,reach+5)&&separation(p,b)<.23))return t
    }
    // Or someone waits for a tram to come round without being in its way yet.
    return rails.find(t=>t.heldBy===a||t.crossing(a,5)<.25)
  }
  private onFoot(a:Agent,sign:number){
    const s=Math.sin(a.heading),c=Math.cos(a.heading),reach=lengthOf(a)*.5
    return this.people.some(p=>{
      const along=((p.x-a.x)*s-(p.z-a.z)*c)*sign
      return near(a,p,reach+furthest)&&along>0&&along<reach+furthest*.6&&Math.abs((p.x-a.x)*c+(p.z-a.z)*s)<2
    })
  }
  private around(a:Agent){
    const reach=lengthOf(a)*.5+furthest+1
    return this.bodies.filter(b=>b!==a as unknown&&near(a,b,reach+lengthOf(b)*.5)).map(body=>({body,now:separation(a,body)}))
  }
  // Nobody is squeezed: whoever is already close may stay so, no closer.
  private tight(p:MovingShape,{body,now}:{body:Body;now:number}){
    const gap=separation(p,body)
    return gap<(body.type===undefined&&!body.width?room:.05)&&(gap<now-.0015||gap<.0165)
  }
  private ahead(a:Agent,other:Agent|Tram):Move|undefined{
    const around=this.around(a),parts=driver(other)?[other]:other.sections
    if(this.onFoot(a,1)||around.some(({body})=>Math.hypot(body.vx,body.vz)>.6))return
    for(let d=.25;d<=furthest;d+=.25){
      const p={...poseAt(a.route!,a.type,d),y:a.y}
      if(around.some(b=>this.tight(p,b)))return
      if(d>=1&&parts.every(b=>separation(p,b)>room+.1))
        return {car:a,to:a.route!.s+d,back:false,other,from:driver(other)?other.route!.s:other.d,passed:0,until:0}
    }
  }
  /** Back up far enough for `fits`. Anyone queued right behind does the same. */
  private behind(a:Agent,fits:(p:MovingShape&XYZ,d:number)=>boolean,other:Agent|Tram,passed:number,chain:Agent[]):Move[]|undefined{
    const route=a.route!,around=this.around(a).filter(b=>!chain.includes(b.body as unknown as Agent))
    if(route.trip?.stopping||this.onFoot(a,-1))return
    const end=Math.min(furthest,route.s-route.line[0].d-5)
    let to=0
    for(let d=.25;d<=end&&!to;d+=.25)if(fits({...poseAt(route,a.type,-d),y:a.y},d))to=d
    if(!to)return
    const moves:Move[]=[{car:a,to:route.s-to,back:true,other,from:driver(other)?other.route!.s:other.d,passed,until:0}]
    const queued=new Set<Body>()
    for(let d=.25;d<=to;d+=.25){
      const p={...poseAt(route,a.type,-d),y:a.y}
      for(const b of around)if(!queued.has(b.body)&&this.tight(p,b)){
        const next=b.body as unknown as Agent
        if(chain.length>5||!next.route||next.stuck<patience||this.moves.has(next)||Math.cos(next.heading-a.heading)<.7)return
        const need=to-d+.8,more=this.behind(next,(_,e)=>e>=need,a,0,[...chain,a])
        if(!more)return
        queued.add(b.body)
        moves.push(...more)
      }
    }
    return moves
  }
  private letPast(a:Agent,other:Agent|Tram){
    if(this.tried.has(a))return
    if(!driver(other)){
      // Trams keep more distance to whoever stands in front of them.
      const [b]=other.sections,lead=(a.x-b.x)*Math.sin(b.heading)-(a.z-b.z)*Math.cos(b.heading)
      const gap=lead>b.length*.5?.5:.06
      return this.behind(a,p=>!other.sweeps(p,gap)&&!other.waitsFor(p),other,4,[])??this.behind(a,p=>!other.sweeps(p,gap),other,4,[])
    }
    const path=Array.from({length:25},(_,i)=>poseAt(other.route!,other.type,i*.5))
    // Follow once the other one's tail is past where we stand now.
    let passed=0
    path.forEach((q,i)=>{if(separation(a,q)<room)passed=i*.5+1})
    return this.behind(a,p=>path.every(q=>separation(p,q)>=room),other,passed,[])
  }
  private settle(cars:Agent[],clock:number,trams:Tram[]){
    const go=(a:Agent)=>a.route!.speed(clock,a)>1
    // A driver at a red light can still be what stops a tram.
    const waiting=(a:Agent)=>a.stuck>patience&&!!a.route&&!this.moves.has(a)&&
      !a.route.trip?.stopping&&(go(a)||trams.some(t=>t.heldBy===a))
    const next=new Map<Agent|Tram,Agent|Tram|undefined>()
    const after=(v:Agent|Tram)=>{
      if(next.has(v))return next.get(v)
      const b=driver(v)?waiting(v)?this.blocker(v,cars,trams):undefined:v.stalledTime>patience*.5?cars.find(c=>c===v.heldBy):undefined
      next.set(v,b)
      return b
    }
    for(const car of cars){
      if(!car.route||car.stuck<=patience)continue
      const ring:(Agent|Tram)[]=[]
      let v:Agent|Tram|undefined=car
      while(v&&ring.length<8&&!ring.includes(v)){ring.push(v);v=after(v)}
      // Each ring is looked at once, by the lowest number in it.
      if(v!==car||ring.some(b=>driver(b)&&b.id<car.id))continue
      let best:Move[]|undefined,least=Infinity
      for(let i=0;i<ring.length;i++){
        const a=ring[i]
        if(!driver(a))continue
        const on=go(a)?this.ahead(a,ring[(i+1)%ring.length]):undefined
        for(const moves of [on&&[on],this.letPast(a,ring[(i+ring.length-1)%ring.length])]){
          if(!moves)continue
          // A bus only backs up if nobody else can move.
          const cost=moves.reduce((n,m)=>n+(m.back?1+Math.abs(m.to-m.car.route!.s)+(m.car.route!.bus?40:0):0),0)
          // At multi-way crossings, give priority to the longest blocked
          // driver so successive shorter manoeuvres cannot starve one arm.
          const beneficiary=moves[0].back?moves[0].other:a
          const wait=driver(beneficiary)?beneficiary.stuck:beneficiary.stalledTime
          const priority=cost-Math.min(30,Math.max(0,wait-15)*.5)
          if(priority<least){least=priority;best=moves}
        }
      }
      for(const m of best??[])this.moves.set(m.car,{...m,until:clock+18})
      // Wedged in on all sides: the tram eases back to give them room.
      if(!best)for(const t of ring)if(!driver(t)&&t.easeBack(this.bodies,this.bodies[0],this.people,trams))break
    }
  }
  /** Whether this driver is on the way out of a standoff, past vehicles that stand close by. */
  creeping(a:Agent){return this.moves.has(a)}
  update(cars:Agent[],player:VehicleState,people:readonly Pedestrian[],clock:number,service?:TramService){
    const trams=service?.vehicles??[]
    if(clock>=this.due||clock<this.due-2){
      this.due=clock+.9
      for(const [a,until] of this.tried)if(clock>until)this.tried.delete(a)
      const pinned=Math.abs(player.speed)<.5?trams.filter(t=>t.heldBy===player&&t.stalledTime>patience):[]
      if(pinned.length||cars.some(a=>a.route&&a.stuck>patience)){
        this.bodies=[player as unknown as Body,...cars,...service?.sections??[]]
        this.people=people
        for(const t of pinned)t.makeWay(this.bodies,this.bodies[0],people,trams)
        this.settle(cars,clock,trams)
        this.bodies=[]
      }
    }
    for(const t of trams)t.watchBehind(player as unknown as Body,people,cars)
    for(const [a,m] of this.moves){
      const at=driver(m.other)?m.other.route?.s:m.other.d,left=a.route?Math.abs(a.route.s-m.to):0
      const there=a.route?m.back?a.route.s<=m.to+.05:a.route.s>=m.to-.05:true
      if(!a.route||at===undefined||clock>m.until||!cars.includes(a)||driver(m.other)&&!cars.includes(m.other)||
        there&&(!m.back||at>=m.from+m.passed&&!this.moves.has(m.other as Agent))){
        this.moves.delete(a)
        if(m.back&&clock>m.until&&at!==undefined&&at<m.from+Math.min(1,m.passed))this.tried.set(a,clock+60)
        continue
      }
      const speed=there?0:Math.min(pace,Math.max(.25,Math.sqrt(1.5*left)))
      if(m.back)a.target=-speed
      // Someone may have set off since. Ordinary priorities apply then.
      else if(a.target<speed&&!people.some(p=>p.crossing&&near(a,p,lengthOf(a)*.5+5))&&
        !cars.some(b=>b!==a&&Math.abs(b.speed)>1.5&&near(a,b,lengthOf(a)*.5+9)))a.target=speed
    }
  }
}
