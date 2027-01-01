import {secondPhase} from './signals'
import {asphaltAt} from './ground-grid'
import {lowGraphics} from './render/low'
import * as T from 'three'
import {lettered,slavijaPaint,transitLanes,transitLettering,yellow} from './markings'
import {level} from './spans/decks'
import {retaining} from './spans/autokomanda'
import {isStone} from './city-things/lists'
import {kerbPaint} from './city-things/paint'
import {drawPothole} from './potholes'
import {brankovaWall} from './spans/brankova-wall'
import {pierColliders} from './spans/model'
import {lining,lens} from './spans/skin'
import {Builder, type P, UP} from './mesh'
import {addBatch, type Palette} from './materials'
import type {Collider} from './physics'
import type {Lamp} from './lighting'
import {furnish} from './motorway/furniture'
import {railwayWest} from './rail'
import {glazing,stairwells} from './novi/stairwell-mesh'
import {overpasses} from './motorway/overpass'
import {airfieldPaint} from './airport/paint'
import {footbridges} from './motorway/footbridges'
import {signSteel} from './motorway/signs'
import {lanesOf,type Lanes} from './lanes'
import {crossingsOf,stopLine} from './crossings'
import {Roads, type Segment, type RoadNode, type XZ, onSeg, mix} from './geo'

export {stopLine}
export function lightPhase(t:number,axis:number) {
  const a=secondPhase(axis)
  const seconds=(t+(a?16:0))%32
  return seconds<12.8?'green':seconds<15?'amber':'red'
}
const paint=0xfff9e8
const line=(s:Segment,roads:Roads,d:number,r:number,dy=0):P=>{
  const t=d/s.length,p=onSeg(s,t,r)
  return [p.x,(s.elevated?mix(s.ya,s.yb,t):asphaltAt(roads.land,p.x,p.z))+dy,p.z]
}
// Long lines and wide stop bars can bridge a hollow or disappear into a
// crest even with their ends on the asphalt. Split only where the surface
// departs from the paint. Decks and tunnels have their own linear profiles.
function stripe(m:Builder,roads:Roads,a:P,b:P,c:P,d:P,col:number,k:number,w:number,l:number,h:number,depth=0){
  if(k===5&&depth<6&&Math.max(w,l)>.16){
    const across=w>l,p=across?d:b,q=across?b:d
    const sample=(u:P,v:P,t:number)=>asphaltAt(roads.land,mix(u[0],v[0],t),mix(u[2],v[2],t))+h
    const y=sample(a,p,.5),t=sample(q,c,.5)
    const bends=(u:P,v:P)=>Math.abs(sample(u,v,.25)-mix(u[1],v[1],.25))>.014||
      Math.abs(sample(u,v,.75)-mix(u[1],v[1],.75))>.014
    if(Math.max(w,l)>3.6||Math.abs(y-(a[1]+p[1])*.5)>.014||Math.abs(t-(q[1]+c[1])*.5)>.014||
      Math.abs(sample(a,c,.5)-(a[1]+c[1])*.5)>.014||bends(a,p)||bends(q,c)){
      const u:P=[(a[0]+p[0])*.5,y,(a[2]+p[2])*.5],v:P=[(q[0]+c[0])*.5,t,(q[2]+c[2])*.5]
      if(across){
        stripe(m,roads,a,b,v,u,col,k,w/2,l,h,depth+1)
        stripe(m,roads,u,v,c,d,col,k,w/2,l,h,depth+1)
      }else{
        stripe(m,roads,a,u,v,d,col,k,w,l/2,h,depth+1)
        stripe(m,roads,u,b,c,v,col,k,w,l/2,h,depth+1)
      }
      return
    }
  }
  m.quad(a,b,c,d,col,k,[0,0,w,l],1,UP)
}
function strip(b:Builder,s:Segment,roads:Roads,d0:number,d1:number,r:number,w:number,col=paint,h=.032,k=5){
  const n=Math.ceil((d1-d0)/3.6)
  if(s.elevated)k=s.road.tunnel?18:17
  for(let j=0;j<n;j++){
    const a=mix(d0,d1,j/n),c=mix(d0,d1,(j+1)/n)
    stripe(b,roads,line(s,roads,a,r-w*.5,h),line(s,roads,c,r-w*.5,h),line(s,roads,c,r+w*.5,h),line(s,roads,a,r+w*.5,h),col,k,w,c-a,h)
  }
}
function arrow(b:Builder,s:Segment,roads:Roads,d:number,r:number,turn:string){
  const p=(f:number,x:number)=>line(s,roads,d+f,r+x,.034)
  strip(b,s,roads,d-2.2,d+.16,r,.17)
  if(turn.includes('through')||turn==='none'||!turn){
    strip(b,s,roads,d+.12,d+1.1,r,.17)
    b.tri(p(1.94,0),p(.66,-.43),p(.66,.43),paint,5,UP)
  }
  for(const a of [-1,1]){
    if(!turn.includes(a===1?'right':'left'))continue
    b.quad(p(-.26,0),p(.05,0),p(.75,a*.72),p(.49,a*.72),paint,5)
    b.tri(p(.33,a*.43),p(.93,a*.39),p(1.12,a*1.03),paint,5,UP)
  }
}
/** One line along a segment, from d0 to d1, a little to the side of lane line k. */
function rule(b:Builder,s:Segment,roads:Roads,lanes:Lanes,k:number,d0:number,d1:number,w:number,col=paint,side=0,edge?:1|-1){
  const r=s.road,kind=r.tunnel?18:s.elevated?17:5
  const n=Math.max(1,Math.ceil((d1-d0)/1.8)),spots=Array.from({length:n+1},(_,i)=>{
    const d=mix(d0,d1,i/n),e=edge&&lanes.edge(s,edge,d),off=e?e.off:lanes.offset(r,k,s.along+d)+side
    return {d,off,p:lanes.on(s,d,off),between:!!e&&e.apart<Infinity}
  })
  const at=(i:number,q:number):P=>{
    const {d,off}=spots[i],p=lanes.on(s,d,off+q)
    return [p.x,(s.elevated?mix(s.ya,s.yb,d/s.length):asphaltAt(roads.land,p.x,p.z))+.032,p.z]
  }
  for(let i=0;i<n;){
    if(!lanes.clear(s,onSpot(spots[i].p,spots[i+1].p),spots[i].between,!!edge)){i++;continue}
    let j=i+1
    // Two steps to a piece on a plain stretch, as long as the paint goes on.
    if(j<n&&lanes.clear(s,onSpot(spots[j].p,spots[j+1].p),spots[j].between,!!edge))j++
    stripe(b,roads,at(i,-w*.5),at(j,-w*.5),at(j,w*.5),at(i,w*.5),col,kind,w,spots[j].d-spots[i].d,.032)
    i=j
  }
}
const onSpot=(a:XZ,b:XZ):XZ=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2})
/** The parts of a segment outside, or inside, a list of stretches of its way. */
function stretches(s:Segment,spans:readonly [number,number][],within=false){
  const out:[number,number][]=[]
  let d=0
  for(const [a,b] of spans){
    const lo=Math.max(0,a-s.along),hi=Math.min(s.length,b-s.along)
    if(hi<=lo)continue
    if(within)out.push([lo,hi])
    else if(lo>d)out.push([d,lo])
    d=Math.max(d,hi)
  }
  if(!within&&d<s.length)out.push([d,s.length])
  return out
}
/** A stretch cut where something about it changes, to the nearest two metres. */
function steps<T>(a:number,v:number,of:(d:number)=>T){
  const n=Math.max(1,Math.ceil((v-a)/2)),out:[number,number,T][]=[]
  for(let i=0;i<n;i++){
    const kind=of(mix(a,v,(i+.5)/n)),last=out[out.length-1]
    if(last&&last[2]===kind)last[1]=mix(a,v,(i+1)/n)
    else out.push([mix(a,v,i/n),mix(a,v,(i+1)/n),kind])
  }
  return out
}
function marks(s:Segment,roads:Roads,b:Builder){
  const r=s.road
  if(r.name==='Trg Slavija'&&r.lanes===5||isStone(r.id))return
  const mask=transitLanes[r.id]||0
  const primary=r.idx>=6
  if(r.idx<2||r.lanes<2&&!primary)return
  const lanes=lanesOf(roads),course=lanes.of(r),crossings=crossingsOf(roads),breaks=crossings.breaks(r)
  if(mask)transitLettering(b,s,roads,(i,d)=>lanes.lane(r,i,d),(k,d)=>lanes.offset(r,k,d))
  const firm=(k:number)=>k<r.lanes&&(!r.one&&r.lanes-r.forward===k||!!(((mask>>k)^(mask>>(k-1)))&1))
  const solid=(a:number,v:number,k:number,w:number,col=paint,edge?:1|-1)=>rule(b,s,roads,lanes,k,a,v,w,col,0,edge)
  const pair=(a:number,v:number,k:number,side:number)=>rule(b,s,roads,lanes,k,a,v,.13,paint,side)
  // Dashes are counted along the whole street, not from the start of each way.
  const dashed=(a:number,v:number,k:number,period:number,dash:number,w:number,col=paint,edge?:1|-1)=>{
    const u=(d:number)=>course.phase+course.dir*(s.along+d),lo=Math.min(u(a),u(v)),hi=Math.max(u(a),u(v))
    for(let i=Math.floor(lo/period);i*period<hi;i++){
      const from=Math.max(lo,i*period),to=Math.min(hi,i*period+dash)
      if(to-from<.05)continue
      const d=(q:number)=>(q-course.phase)*course.dir-s.along
      // A junction leaves half a dash or more, or none of it.
      let p=Math.min(d(i*period),d(i*period+dash))+s.along,q=p+dash
      const mid=(d(from)+d(to))/2+s.along
      for(const [g,h] of breaks){if(h<=mid)p=Math.max(p,h);if(g>=mid)q=Math.min(q,g)}
      if(q-p<dash*.5||!edge&&lanes.closed(r,k,mid,firm(k+1)))continue
      // The edge of a street may run over the crossing at the mouth of another.
      if(edge&&crossings.striped(s,lanes.on(s,mid-s.along,lanes.offset(r,edge>0?r.lanes:0,mid))))continue
      solid(Math.min(d(from),d(to)),Math.max(d(from),d(to)),k,w,col,edge)
    }
  }
  const runs=stretches(s,breaks)
  for(const [a,v] of runs){
    // Solid lines give way to short dashes where a side street joins.
    const part={...s,along:s.along+a,length:v-a}
    const closed=stretches(part,course.open).map(([p,q]):[number,number]=>[a+p,a+q])
    const open=stretches(part,course.open,true).map(([p,q]):[number,number]=>[a+p,a+q])
    const line=(k:number,w:number,col=paint)=>{for(const [p,q] of closed)solid(p,q,k,w,col)}
    // The line of a bus lane ends where the lane has narrowed to nothing, or
    // where it reaches the middle of the street.
    const near=(k:number,q:number,d:number)=>Math.abs(lanes.offset(r,q,s.along+d)-lanes.offset(r,k,s.along+d))
    const thin=(k:number,d:number)=>k===1&&near(k,0,d)<1.2||k===r.lanes-1&&near(k,r.lanes,d)<1.2||!r.one&&near(k,r.lanes-r.forward,d)<.7
    const bus=(p:number,q:number,k:number)=>{
      if(!course.shifts.length)return solid(p,q,k,.167,yellow)
      for(const [u,v,on] of steps(p,q,d=>!thin(k,d)))if(on&&(v-u>5||v-u>q-p-.1))solid(u,v,k,.167,yellow)
    }
    for(let c=1;c<r.lanes;c++){
      const middle=!r.one&&r.lanes-r.forward===c
      if(!middle&&((mask>>c)^(mask>>(c-1)))&1){
        if(r.turns&&r.length-s.along<28)dashed(a,v,c,3.5,1.79,.155,yellow)
        else{for(const [p,q] of closed)bus(p,q,c);for(const [p,q] of open)if(!course.shifts.length||!thin(c,(p+q)/2))dashed(p,q,c,2,1,.167,yellow)}
      }else if(middle&&(r.idx>3||s.elevated||r.lanes>=3)){
        if(r.lanes>=4)for(const [p,q] of closed){pair(p,q,c,.14);pair(p,q,c,-.14)}
        else line(c,.136)
        for(const [p,q] of open)dashed(p,q,c,2,1,.136)
      }else if(r.idx>=3||r.lanes>2){
        // Broad short dashes set off the lane for joining and leaving.
        const joining=r.idx===10&&r.one&&c===r.lanes-1&&/Čarnojevića|Zagreb/.test(r.name)
        dashed(a,v,c,joining?4.5:r.idx>=10?12:6,joining?2.5:r.idx>=10?4:2.8,joining?.3:.13)
      }
    }
    if(r.idx>=3&&!(r.bits&8)){
      for(const side of [-1,1] as const){
        const outer=lanes.busAt(r,side)&&primary&&r.idx<10,color=outer?0xf6c54c:0xece9df
        if(!primary&&!lanes.shared(r,side).length)continue
        const next=side>0?r.lanes-1:1
        for(const [p,q,kind] of steps(a,v,d=>!lanes.edged(s,side,d)||outer&&course.shifts.length&&near(next,side>0?r.lanes:0,d)<1.2?'none':lanes.border(s,side,d))){
          if(kind==='whole'&&(!outer||q-p>5||v-a<5))solid(p,q,0,.122,color,side)
          else if(kind==='broken')dashed(p,q,0,2,1,.122,color,side)
        }
      }
    }
  }
  if(primary&&runs.length&&s.length>17&&r.turns&&!s.elevated&&r.length-s.along-s.length<23){
    const turns=r.turns.split('|'),d=runs[runs.length-1][1]-7
    if(turns.length!==r.lanes)return
    // A lane needs its width for an arrow, and the kerb or another street may
    // cut into it. Move back to where all of them fit, or as many as do.
    const wide=(i:number,d:number)=>lanes.offset(r,i+1,s.along+d)-lanes.offset(r,i,s.along+d)
    const words=mask?lettered(r,(k,d)=>lanes.offset(r,k,d)):[]
    const fits=(d:number)=>turns.map((_,i)=>{
      if(mask&(1<<i)&&words.some(w=>Math.abs(w-s.along-d)<6))return false
      if(Math.min(wide(i,d-2.2),wide(i,d+1.9))<2.4)return false
      const o=lanes.lane(r,i,s.along+d)
      return [-2.2,1.9].every(t=>[-.8,.8].every(x=>lanes.clear(s,onSeg(s,(d+t)/s.length,o+x))))
    })
    let best:boolean[]=[],at=d
    for(let p=d;p>Math.max(2.3,d-12);p-=3){
      const f=fits(p)
      if(f.filter(Boolean).length>best.filter(Boolean).length){best=f;at=p}
      if(best.every(Boolean)&&best.length)break
    }
    turns.forEach((q,i)=>{if(best[i])arrow(b,s,roads,at,lanes.lane(r,i,s.along+at),q)})
  }
}
/** The paint of the lanes in a square of the map. */
export function paintLanes(b:Builder,roads:Roads,x:number,z:number,radius:number){
  for(const s of roads.grid.within(x,z,radius)){
    if(s.a.signal&&s.a.links[0]===s)crosswalk(s.a,s,roads,b)
    if(s.b.signal&&s.b.links[0]===s)crosswalk(s.b,s,roads,b)
    marks(s,roads,b)
  }
}
function crosswalk(n:RoadNode,s:Segment,roads:Roads,b:Builder){
  const u=n===s.a?0:s.length,crossings=crossingsOf(roads),zebra=crossings.zebra(n)
  if(zebra)for(const o of zebra.at)strip(b,s,roads,u-zebra.depth,u+zebra.depth,o,zebra.wide,paint,.041)
  if(n.signal&5)for(const approach of n.links){
    if(!crossings.stop(n,approach))continue
    const {d,off,half}=crossings.bar(n,approach)
    strip(b,approach,roads,d-.19,d+.19,off,half*2,paint,.04)
  }
}
export class Pavement{
  fine=new T.Group()
  /** Handrails and guardrails, which show against the sky from far off. */
  rails=new T.Group()
  constructor(parent:T.Object3D,ox:number,oz:number,roads:Roads,mat:Palette,collide:(w:Collider)=>void,lamps:Lamp[]=[],stops:readonly {kind:number;x:number;z:number}[]=[]){
    const marksMesh=new Builder(),bridge=new Builder(),rail=new Builder(),pickets=new Builder(),skin=new Builder(),light=new Builder(),fast=new Builder()
    const inside=(a:XZ)=>a.x>=ox&&a.z>=oz&&a.x<ox+512&&a.z<oz+512
    for(const s of roads.grid.within(ox+256,oz+256,278)){
      if(inside(s.a)&&s.a.signal&&s.a.links[0]===s)crosswalk(s.a,s,roads,marksMesh)
      if(inside(s.b)&&s.b.signal&&s.b.links[0]===s)crosswalk(s.b,s,roads,marksMesh)
      if(!inside(onSeg(s,.5)))continue
      if(s.elevated)level(s,roads,bridge,rail,skin,light,collide,pickets)
      marks(s,roads,marksMesh)
      furnish(s,roads,fast,lamps,collide)
    }
    overpasses(ox,oz,roads,fast,rail,lamps,collide)
    railwayWest(ox,oz,roads.land,fast,rail,lamps,collide)
    footbridges(ox,oz,roads,fast,rail,collide)
    signSteel(roads,ox,oz,fast,collide)
    for(const hole of roads.potholes?.within(ox+256,oz+256,257)??[])if(inside(hole))drawPothole(marksMesh,hole,roads)
    kerbPaint(marksMesh,roads,stops,ox,oz)
    const runway=new Builder()
    airfieldPaint(ox,oz,roads.land,runway,light)
    if(runway.size)addBatch(this.rails,runway.finish(),mat.markings)
    if(ox===0&&oz===512)slavijaPaint(marksMesh,roads)
    if(ox===512&&(oz===1536||oz===2048))retaining(roads,ox,oz,bridge,rail,collide)
    if((ox===-1024||ox===-512)&&oz===-1024)brankovaWall(roads,ox,oz,bridge,rail,collide)
    const glass=stairwells(roads,ox,oz,bridge,rail,lamps,collide)
    pierColliders(roads,ox,oz,collide)
    addBatch(this.fine,marksMesh.finish(),mat.markings)
    addBatch(parent,fast.finish(),mat.streets,true)
    addBatch(parent,bridge.finish(),mat.streets,true)
    if(glass.size)addBatch(parent,glass.finish(),glazing(),false,false)
    if(skin.size)addBatch(parent,skin.finish(),lining(mat),true)
    if(light.size)addBatch(parent,light.finish(),lens(mat),false,false)
    addBatch(this.fine,pickets.finish(),mat.streets,true)
    addBatch(this.rails,rail.finish(),mat.streets,true)
    parent.add(this.fine,this.rails)
  }
  update(d:number){
    this.fine.visible=d<(lowGraphics.on?120:360)
    this.rails.visible=d<(lowGraphics.on?300:560)
  }
}
