import {BusTrip,busNetwork,poleContacts} from './traffic/buses'
import {mustClear,reserveJunctions} from './traffic/junction-space'
import {flow,singleFile,exits,stopGap,type Flow} from './traffic/single-file'
import {insideJunction,signalAxis,vehicleControl} from './signals'
import {cab} from './cars/shape'
import {type XZ,type XYZ, type Travel, type Road, type Segment,type RoadNode,Roads, angle, outgoing, permitted, from, to, laneOffset, onSeg, d2Seg, random,clamp, dist, mix, delta} from './geo'
import {fleetDimensions,type FleetCar,type Fleet} from './fleet'
import {Junctions,closing,obstacleGap,type Pedestrian} from './yielding'
import {slavijaEastParking} from './landmarks/slavija-east.sites'
import {jgsParking} from './landmarks/jgs.sites'
import {jgwParking} from './landmarks/jgw.sites'
import {dorcolParking} from './landmarks/dorcol.sites'
import {widened} from './kerbs'
import {lanesOf} from './lanes'
import {BICYCLE,SCOOTER,courier} from './traffic/kinds'
import {shove,slide} from './traffic/impact'
import {TrafficDrivers,driverFor,type Driver,type TrafficSignals,type TrafficReply,type TrafficHonk} from './traffic/drivers'
import {transitLanes} from './markings'
import {lightPhase,stopLine} from './pavement'
import {taxiParkingReserved} from './taxi/stops'
import {hips,knock,softMass,type Thrown} from './traffic/tumble'
import {withParked} from './novi/props-lots'
import type {Collider,Impact,VehicleState} from './physics'
import type {City} from './city'
import {oldCity} from './city-things/lists'
import {lowGraphics} from './render/low'
import {Standoffs} from './traffic/standoff'
export type {TrafficSignals,TrafficReply,TrafficHonk} from './traffic/drivers'

const colors=['#d3d7d9','#343947','#dec2a0','#27272e','#b9bdc4','#f6f5ee','#3c4345','#121722','#153c64','#949ca4','#707978','#ebedeb','#9f2826','#e4ded0','#a0a89b','#8b1b28','#0a456f','#f6f4ed','#4a5868','#2c3443','#dfb959','#dbdeda','#647782','#f1f1f1']
const kind=[11,1,12,0,8,3,5,11,13,9,2,1,14,0,3,11,12,6,0,10,5,6,14,0,2,12,1,5,7,13,14,11,1,2]
const vintage=['#eee6cd','#bb382c','#325963','#afcabe','#bbd4e0','#e7b747','#702930','#eeeeec']
const bicycleFrames=['#1f2d35','#344756','#daa337','#944039','#819396']
const nivaPaint=['#e5dfc9','#63694f','#4a505a','#f6f4ef','#7d8861','#205157']
const randomCar=(r:()=>number)=>kind[Math.floor(r()*kind.length)]
const width=(id:number)=>fleetDimensions[id].width
const length=(id:number)=>fleetDimensions[id].length
const picks=[0,1,2,5,7,11,12,8,0,6,9,5,10,11,12,13,14,14]
// Belgrade parks on every kerb it can. Moving cars keep their own budget.
const mostCars=()=>lowGraphics.on?150:232
const bayCars=picks.filter(type=>length(type)<4.96)
const minParkingLength=17

// Stay on surface streets. No motorways, ramps, fast trunk roads or
// tunnels. The five-lane Slavija tram ring is unsuitable for pedals.
function courierStreet(seg:Segment,type:number){
  const road=seg.road
  return road.idx>=2&&road.idx<10&&!road.tunnel&&!seg.elevated&&road.limit<=(type===BICYCLE?55:70)&&
    !(type===BICYCLE&&road.bits&8&&road.lanes>=4)
}
// The left turn into Majora Ilića crosses both lanes of a queue without a
// signal. A driver nosing into it and the queue would each wait for the other
// for good, so simulated traffic goes straight on. The taxi may still turn.
const shunned=new Set([80581173])
type Oncoming=(road:Road,rev:boolean,waiter?:Course)=>boolean
function chooseNext(prev:Travel,rng:()=>number,bus:boolean,lane:number,vehicle:number,oncoming?:Oncoming,waiter?:Course){
  const n=to(prev),base=angle(prev),level=prev.seg.road.idx,opts=outgoing(n)
  // turn:lanes is listed from left to right. Our lane index starts
  // at the right kerb. Only apply the arrows on the final approach
  // segment so a long way with intermediate crossings stays drivable.
  const incoming=prev.seg.road
  const tags=!prev.rev&&incoming.turns&&prev.seg===incoming.segments.at(-1)
    ?incoming.turns.split('|'):[]
  const arrows=tags.length===incoming.forward?tags[Math.max(0,tags.length-1-lane)]:undefined
  let best:Travel|undefined,cost=Infinity,blocked:Flow|undefined
  for(const e of opts){
    const r=e.seg.road
    if(e.seg===prev.seg||!permitted(prev,e.seg)||r.idx===0||(bus&&r.idx<4)||shunned.has(r.id))continue
    if(courier(vehicle)&&!courierStreet(e.seg,vehicle))continue
    const change=delta(base,angle(e)),turn=Math.abs(change)
    if(turn>2.56)continue
    // Drivers already in a narrow passage must be able to finish it,
    // even if a queue has since formed at the opposite end.
    const entry=r!==incoming&&flow(r,e.rev)
    if(entry&&entry!==flow(incoming,prev.rev)&&oncoming?.(r,e.rev,waiter)){
      blocked??=entry
      continue
    }
    const straight=r.id===prev.seg.road.id
    const penalty=turn*.82+(straight?-.35:0)+Math.max(0,Math.min(level,6)-r.idx)*.21
    const fromRound=!!(prev.seg.road.bits&8)
    const exiting=fromRound&&!(r.bits&8)
    // Through traffic uses the inner lanes. An outside-lane car is more
    // likely to turn off, preventing cars from circling indefinitely.
    // At the Terazije island a through arrow exits the ring. The south
    // exit bends farther than the next arc, so angle alone sends every
    // driver back around the island and overfills the single-lane arc.
    const dir=fromRound&&incoming.turns==='left;through|through'?(exiting?'through':'left'):
      turn<.64?'through':change>0?'right':'left'
    // Use a finite penalty for missing exits and inconsistent source tags,
    // retaining a legal continuation when a crossing is only partly mapped.
    const lanes=prev.rev?incoming.lanes-incoming.forward:incoming.forward
    const wrongLane=!fromRound&&lanes>1&&turn>.97&&!(r.bits&8)&&
      (change>0?lane>0:lane<lanes-1)
    const contrary=arrows&&arrows!=='none'?!arrows.includes(dir):wrongLane
    const score=penalty+(contrary?12:0)+rng()*2.68-(exiting?(lane===0?1.3:lane===1?.83:.46):0)
    if(score<cost){cost=score;best=e}
  }
  return best??(blocked&&{wait:blocked})
}
// Some divided approaches are mapped down the centre of the combined
// carriageway until their splitter island. Carry the adjoining lane through
// the narrow throat so opposing flows never cross on the taper.
const handMade=new Set([23078542,1149953247,150899570,473409310,1268420080,1268420081,1290437974,834023363,1268420086,1268420083])
function taper(r:number,p:XZ,lane:number){
  switch(r){
    // Trg Nikole Pašića. At x=280.7 the one-way branches start at the
    // *centre* of a 3-lane two-way road. Keep the two eastbound lanes on
    // their side of the divide, and carry the single westbound lane's
    // 3.27 m offset through the transition to the splitter.
    case 23078542:
      // Continue on the eastbound half of the combined street at
      // Terazije instead of aiming at the oncoming lane's centre.
      return clamp(3.25*(p.x-99.3)/9.2,0,3.25)
    case 1149953247:
      return clamp(3.27-.296*(p.x-280.7),0,3.27)
    case 150899570:
      return clamp(1.64-.18*(p.x-280.7),0,1.64)
    case 473409310:
      // Beogradska's northbound left lane shares the outbound rail. At
      // the mouth its OSM centre is 0.8 m left of the outbound track and
      // only 2.15 m from the oncoming one. Follow the track toward the
      // signal, staying within the painted lane, then ease back to centre.
      return lane>0 ? .48*clamp(Math.min((778.3-p.z)/10,(p.z-728.6)/30)) : 0
    case 1268420080:case 1268420081:
      return lane>0?clamp(3.35-.183*(570-p.x),0,3.35):0
    case 1290437974:
      return clamp(4.81-.273*(897.1-p.z),0,4.81)
    case 834023363:
      return clamp(3.23-.116*(897.1-p.z),0,3.23)
    case 1268420086:case 1268420083:
      return clamp(3.23-.365*(p.z-763.4),0,3.23)
    default:return 0
  }
}
function trackLane(travel:Travel,lane:number,vehicle:number){
  const road=travel.seg.road
  // A shared street may still be tagged as two lanes. Traffic already
  // takes turns here, so leave the same kerb clearance as on a single lane.
  if(road.lanes===2&&singleFile(road))return Math.max(0,road.width*.5-1.24)
  // The outside lane of Slavija carries the tramway. Ordinary traffic
  // merges into one of the four lanes inside the rails.
  const shared=(road.bits&8)&&road.lanes===5&&Math.abs(travel.seg.a.x-499)<39&&Math.abs(travel.seg.a.z-836)<39
  const edge=lane===0&&!shared&&!(road.bits&8)&&road.width/road.lanes>=2.9
  const offset=edge?(vehicle===BICYCLE?.58:vehicle===SCOOTER?.25:0):0
  return laneOffset(road,travel.rev,shared?lane+1:lane)+offset
}

// Where the two one-way halves of a street run together, both are mapped to
// one point on the centre line. Follow the painted lanes, which keep to their
// own half, or cars from both sides meet nose to nose in the middle.
function aside(roads:Roads,{seg,rev}:Travel,lane:number,along:number){
  const r=seg.road
  if(rev||!r.one||r.bits&8||handMade.has(r.id))return 0
  return lanesOf(roads).aside(r,Math.max(0,r.lanes-1-lane),along)
}
function kneesOf(roads:Roads,it:Travel,lane:number,off:number){
  const {seg,rev}=it,r=seg.road
  if(rev||!r.one||r.bits&8||handMade.has(r.id))return
  const found=lanesOf(roads).bends(r,Math.max(0,r.lanes-1-lane)).map(d=>(d-seg.along)/seg.length).filter(u=>u>.04&&u<.96)
  // Stay in lane until the kerb widens. Interpolating to the wider
  // join over the entire block steers traffic into the parking strip.
  if(seg.length>=minParkingLength&&r.kerbs)for(const e of r.kerbs[1]){
    if(e.plain||e.by<=0)continue
    const d=(e.atStart?e.length:r.length-e.length)-seg.along
    if(d>1&&d<seg.length-1)found.push(d/seg.length)
  }
  if(!found.length)return
  return found.sort((a,b)=>a-b).map((u):[number,number,number]=>{
    const p=onSeg(seg,u,off+aside(roads,it,lane,seg.along+u*seg.length))
    return [u,p.x,p.z]
  })
}

/** A point between two waypoints, by way of the bends between them. */
function onPiece(a:Waypoint,b:Waypoint,f:number):XZ{
  let u=0,x=a.x,z=a.z
  for(const [v,kx,kz] of b.knees!){
    if(f<v)return {x:mix(x,kx,(f-u)/(v-u)),z:mix(z,kz,(f-u)/(v-u))}
    u=v;x=kx;z=kz
  }
  return {x:mix(x,b.x,(f-u)/(1-u)),z:mix(z,b.z,(f-u)/(1-u))}
}

// A painted stop bar is measured along the road centreline. At an
// oblique crossing one lane meets the cross street earlier. Project its
// lateral offset along the approach so even a stopped bus stays clear.
function laneStop(node:RoadNode,seg:Segment,offset:number){
  let limit=stopLine(node,seg)
  if(!offset||node.links.length<3)return limit
  for(const q of node.links){
    if(q===seg||q.road.idx<2||q.road.bridge!==seg.road.bridge)continue
    const cross=seg.dz*q.dx-seg.dx*q.dz
    if(Math.abs(cross)<.54)continue
    const shift=offset*(seg.dx*q.dx+seg.dz*q.dz)/cross
    const reach=q.road.width*.5/Math.max(.77,Math.abs(cross))+.16+shift
    limit=Math.max(limit,Math.min(9.5,reach))
  }
  return limit
}
interface Waypoint extends XZ { d:number; y:number; path:Travel; lane:number; stop:number; clearance:number; bearing:number; sharpness:number
  /** Room between a light and the crossing before it. */
  storage?:number
  /** Bends between the last point and this one, by how far along they are. */
  knees?:[u:number,x:number,z:number][] }
export class Course {
  line:Waypoint[]=[]
  blocked?:Waypoint
  /** The light to wait at until there is room beyond the crossing. */
  held?:Waypoint
  /** Where the nose waits after passing a light too late to cross. */
  holdAt?:number
  /** When the nose crossed the stop line. Infinity outside a crossing. */
  entered=Infinity
  /** Since when cross traffic has kept this driver at a green light. */
  refused=Infinity
  /** Where the first lane of that crossing's cross traffic begins. */
  edge=Infinity
  early?:Waypoint
  // Both the visual pose and the collision forecasts sample the same
  // continuous curve between the old lane and the new route.
  merge?:{source:Course;origin:number;start:number;end:number;side:-1|1}
  private tuck?:{start:number;end:number;blend:number;offset:number;bearing:number}
  dead=false
  waiting?:Flow
  private waitGap=6
  waitTicks=0
  current=0
  s=0
  private correction?:{until:number;x:number;z:number;dx:number;dz:number;c:number;s:number}
  private get smoothingHalfSpan(){return this.bus?7.6:5.6}
  constructor(public roads:Roads,seg:Segment,t:number,rev:boolean,public lane:number,public rng:()=>number,public bus:boolean,private vehicle=0,private oncoming?:Oncoming,readonly trip?:BusTrip){
    const dir={seg,rev}
    const a=from(dir),off=(trackLane(dir,lane,vehicle)+taper(seg.road.id,a,lane)+aside(roads,dir,lane,seg.along))*(rev?-1:1)
    this.line.push({x:a.x-off*seg.dz,z:a.z+off*seg.dx,y:roads.height(seg,rev?1:0),d:0,path:dir,lane,stop:0,clearance:0,bearing:angle(dir),sharpness:0})
    this.add(dir,rev?1-t:t)
    this.s=seg.length*(rev?1-t:t)
    this.extend()
    this.s=this.line[1].d*(rev?1-t:t)
  }
  private add(it:Travel,startFraction=0){
    const old=this.line[this.line.length-1]
    const node=to(it),bearing=angle(it),road=it.seg.road
    const twinLeft=old.path.seg.road.id===676055081&&road.id===1157414120&&it.rev
    if(this.line.length>1){
      const prev=old.path.seg.road
      const turn=delta(old.bearing,bearing)
      // The two ends of the Terazije island widen from one lane into
      // two. A circulating bus keeps to the inside so its front and
      // trailing corners clear the outside queue in both directions.
      if((prev.id===23168082&&road.id===1426682763)||
         (prev.id===1426682762&&road.id===1426682765))this.lane=1
      if(!(prev.bits&8)&&!(road.bits&8)&&Math.abs(turn)>.84){
        // A single shared strip on a two-way street is traversable in
        // both directions, even though its only mapped lane is forward.
        const n=Math.max(1,it.rev?road.lanes-road.forward:road.forward)
        const arrows=!it.rev&&road.turns?road.turns.split('|').reverse():[]
        // Braće Jugovića has two left arrows. Lanes 1 and 2 join lanes
        // 0 and 1 of Francuska, with the right-only lane splitting away.
        // At Terazije the two left arrows are lanes 2 and 3. Continue
        // them into lanes 0 and 1 respectively. Putting both into lane 1
        // also routes outer-lane traffic into the U-turn pocket.
        const firstLeft=prev.id===1426682761&&road.id===23078542?2:twinLeft?1:0
        const lane=Math.max(0,this.lane-firstLeft)
        const exit=Math.min(lane,Math.max(0,n-1))
        // A left turn into a divided junction can land us in another
        // left-only pocket within one car length. Follow a through lane
        // to exit the box, instead of driving a loop inside it.
        if(arrows.length===n&&!arrows[exit].includes('through')&&it.seg.length<23){
          const through=arrows.map((q,i)=>q.includes('through')?i:-1)
            .filter(i=>i>=0).sort((a,b)=>Math.abs(a-exit)-Math.abs(b-exit))
          this.lane=through[0]??exit
        }else this.lane=exit
      }
    }
    if(this.trip&&!(road.bits&8)&&!(old.path.seg.road.bits&8))this.lane=0
    const offset=trackLane(it,this.lane,this.vehicle)
    const off=offset+taper(road.id,node,this.lane)+aside(this.roads,it,this.lane,it.seg.along+it.seg.length)
    let knees=kneesOf(this.roads,it,this.lane,offset)
    const x=node.x+off*Math.cos(bearing),z=node.z+off*Math.sin(bearing)
    if(this.line.length>1){
      const th=delta(old.bearing,bearing)
      const prev=old.path
      const nx=from(it)
      const prevOff=trackLane(prev,old.lane,this.vehicle)+taper(prev.seg.road.id,nx,old.lane)
      const held=aside(this.roads,prev,old.lane,prev.seg.along+prev.seg.length)
      const mid=bearing-th*.5
      // Stay in the inside lane until the Terazije north exit widens to
      // three lanes. Moving to the centre at the join sweeps the rear
      // corner of a bus across a car still in the adjacent queue.
      const stayInside=prev.seg.road.id===1426682763&&road.id===721794451&&old.lane===1
      const nextOff=stayInside?prevOff:offset+taper(road.id,nx,this.lane)
      const kept=aside(this.roads,it,this.lane,it.seg.along)
      // Keep the join inside a single-file street. The wider road has
      // room for the lateral shift, the shared lane does not.
      let halfway=(nextOff+prevOff)*.5
      // A one-way lane runs down the middle, and oncoming traffic starts
      // right where the street widens. Be on our own side by then.
      const single=prev.seg.road.one&&!road.one?prev.seg.road:road.one&&!prev.seg.road.one?road:undefined
      if(single?.lanes===1&&!((prev.seg.road.bits|road.bits)&8)&&(Math.abs(th)<.4||single===road&&Math.abs(th)<1.7))
        halfway=Math.max(halfway,Math.min(nextOff,prevOff)+Math.min(Math.abs(nextOff-prevOff),
          Math.max(0,single.width*.5-width(this.vehicle)*.5-.05)))
      if(singleFile(prev.seg.road))halfway=Math.min(halfway,prevOff)
      if(singleFile(road))halfway=Math.min(halfway,nextOff)
      const between=held&&kept?halfway+(held+kept)*.5:Math.max(halfway,held?prevOff+held:-Infinity,kept?nextOff+kept:-Infinity)
      const join=between/Math.max(.75,Math.cos(th*.5))
      old.x=nx.x+Math.cos(mid)*join
      old.z=nx.z+Math.sin(mid)*join
      // The path rounds off every bend. Finish moving over just before the join.
      if(single===prev.seg.road&&!old.knees&&prev.seg.length>15){
        const back=6,along=(prev.rev?-1:1)*back
        old.knees=[[1-back/prev.seg.length,old.x-prev.seg.dx*along,old.z-prev.seg.dz*along]]
      }
      // The slip lane enters the only southbound lane of Dečanska.
      // Averaging its zero offset with the kerb lane sends both front
      // corners into the opposite (third northbound) lane.
      if(prev.seg.road.id===98993994&&road.id===23098071){
        old.x=nx.x+Math.cos(bearing)*offset
        old.z=nx.z+Math.sin(bearing)*offset
      }
      // Be in lane soon after the turn. Drifting over along the whole block
      // would mean driving down the middle towards oncoming traffic.
      const settled=12
      if(!road.one&&!knees&&!(road.bits&8)&&Math.abs(th)>.38&&nextOff-halfway>.6&&it.seg.length>settled*2){
        const p=onSeg(it.seg,it.rev?1-settled/it.seg.length:settled/it.seg.length,nextOff*(it.rev?-1:1))
        knees=[[settled/it.seg.length,p.x,p.z]]
      }
      const twinRight=prev.seg.road.id===768501209&&road.id===676885138
      // The two left arrows on Baba-Višnjina feed one lane of Krunska.
      // Averaging the inner lane's negative offset with the exit offset
      // sends it along the centre line into the opposing red-light queue.
      const krunska=prev.seg.road.id===1105798504&&road.id===56693672
      if(twinLeft||twinRight||krunska||Math.abs(th)>.38&&Math.abs(th)<2.46&&prev.seg.road.width>road.width+2&&!(prev.seg.road.bits&8)&&road.idx<5){
        // Intersect the incoming lane with the narrow cross street.
        // Averaging their offsets made right turns veer into the next lane.
        // Leave room for the inside front corner on a swept left turn.
        // The smoothed path cuts past the opposing queue at its stop bar.
        // With the point itself moved, the path runs straight to and from it.
        knees=old.knees=undefined
        const enter=prevOff+(twinLeft?.8:0),leave=offset+(twinLeft?.5:0)
        const t=(Math.cos(th)*enter-leave)/Math.sin(th)
        const reach=clamp(t,-prev.seg.length*.67,Math.min(13,it.seg.length*.76))
        old.x=nx.x+Math.cos(old.bearing)*enter+Math.sin(old.bearing)*reach
        old.z=nx.z+Math.sin(old.bearing)*enter-Math.cos(old.bearing)*reach
        // The two right turns from the square share one physical stop
        // line. Moving the inside lane's vertex farther into the junction
        // must not also move its red-light queue over Terazije.
        if(twinRight&&old.stop)old.clearance+=Math.max(0,reach)
      }
      // The split on Krunska puts the through vertex four metres past
      // the intersection. Keep the queue at the physical stop bar.
      if(prev.seg.road.id===56693672&&road.id===391815713)
        old.clearance+=(old.x-nx.x)*Math.sin(old.bearing)-(old.z-nx.z)*Math.cos(old.bearing)
      const before=this.line[this.line.length-2]
      if((prev.seg.road.bits&8)&&prev.seg.road.lanes===2&&!(road.bits&8)&&
         it.rev&&(road.lanes===4&&road.forward===2||road.lanes===3&&road.forward===1)){
        // Both directions of a wide street meet the two-lane ring
        // at one node, as at both ends of the Trg republike roundabout.
        // Averaging the signed inner-lane offsets puts both cars on the
        // centre line. Start the exit one arc earlier and carry the lane
        // through the turn. Leave clearance for the opposing van's front
        // corner and keep a full bus width inside the outside kerb.
        const side=offset+(this.lane===0?.2:.8)
        knees=old.knees=before.knees=undefined
        const rx=Math.cos(bearing),rz=Math.sin(bearing)
        for(const p of [before,old]){
          const shift=side-(p.x-nx.x)*rx-(p.z-nx.z)*rz
          p.x+=shift*rx
          p.z+=shift*rz
        }
        if(this.line.length>2){
          const entry=this.line[this.line.length-3]
          before.d=entry.d+Math.max(.1,dist(entry,before))
          if(this.line.length>3){
            const lead=this.line[this.line.length-4]
            entry.sharpness=Math.abs(delta(Math.atan2(entry.x-lead.x,lead.z-entry.z),
              Math.atan2(before.x-entry.x,entry.z-before.z)))
          }
        }
      }
      old.d=before.d+Math.max(.1,dist(before,old))
      const h=Math.atan2(old.x-before.x,before.z-old.z)
      if(this.line.length>2){
        const entry=this.line[this.line.length-3]
        before.sharpness=Math.abs(delta(Math.atan2(before.x-entry.x,entry.z-before.z),h))
      }
      old.sharpness=Math.abs(delta(h,Math.atan2(x-old.x,old.z-z)))
    }
    const y=this.roads.height(it.seg,it.rev?0:1)
    const stop=vehicleControl(node,it.seg)
    let clearance=stop?laneStop(node,it.seg,off):0
    // The left turn from Terazije crosses the other carriageway on a
    // short link between two signals. While the second signal is red,
    // hold the nose before the rounded end of the link. The straight
    // stop-line projection alone leaves the van in the oncoming lane.
    if(old.path.seg.road.id===1426682761&&road.id===23078542)
      clearance=Math.max(clearance,this.smoothingHalfSpan)
    this.line.push({x,z,d:old.d+Math.max(.15,Math.hypot(old.x-x,old.z-z)),y,path:it,lane:this.lane,bearing,stop,clearance,sharpness:0,knees})
    this.trip?.register(old,this.line.at(-1)!,startFraction)
  }
  extend(){
    let n=0
    while(!this.waiting&&!this.dead&&this.line[this.line.length-1].d-this.s<118&&n++<100){
      const next=this.trip?this.trip.next():chooseNext(this.line[this.line.length-1].path,this.rng,this.bus,this.lane,this.vehicle,this.oncoming,this.waitTicks?this:undefined)
      if(next&&'wait' in next){
        this.waiting=next.wait
        this.waitGap=stopGap(this.line.at(-1)!.path)
      }else if(next){this.waitTicks=0;this.add(next)}
      else this.dead=true
    }
    if(this.current>24){this.line.splice(0,this.current-10);this.current=10}
  }
  // A courier or a driver without another legal lane can still make room
  // inside the outside lane. Bound the path by actual kerb clearance, end
  // it before a junction and leave space for mirrors and steering.
  keepRight(type:number,speed:number,clear:(p:XYZ,bearing:number,d:number)=>boolean){
    if(this.bus||this.merge||this.correction||this.tuck||speed<1.7)return false
    const first=this.line[this.current+1],blend=clamp(speed*.95,5.2,14)
    let length=Math.min(this.remaining-4,blend*2+Math.max(10,speed*2.5))
    let offset=courier(type)?.55:.71
    for(let i=this.current+1;i<this.line.length;i++){
      const p=this.line[i],r=p.path.seg.road
      if(p.lane!==0||r.bits&8||Math.abs(delta(first.bearing,p.bearing))>.1){
        length=Math.min(length,this.line[i-1].d-this.s-4)
        break
      }
      const outside=trackLane(p.path,0,this.vehicle)
      offset=Math.min(offset,r.width*.5-outside-width(type)*.5-(courier(type)?.26:.29))
      if(p.stop||p.sharpness>.12||to(p.path).links.length>2){
        length=Math.min(length,p.d-this.s-6-p.clearance)
        break
      }
      if(p.d-this.s>=length+4)break
    }
    if(offset<.17||length<2*blend+2)return false
    const start=this.s+1
    this.tuck={start,end:this.s+length,blend,offset,bearing:first.bearing}
    for(let d=1;d<length+1;d+=1.8){
      if(!clear(this.target(d),first.bearing,d)){
        this.tuck=undefined
        return false
      }
    }
    return true
  }
  changeLane(side:-1|1,speed:number,seed:number,fast:boolean){
    if(this.bus||courier(this.vehicle)||this.merge||this.correction)return
    const q=this.line[this.current+1],{seg,rev}=q.path,road=seg.road
    const count=rev?road.lanes-road.forward:road.forward
    if(count<2||road.bits&8||road.idx<4)return
    const lane=Math.min(q.lane,count-1)-side
    if(lane<0||lane>=count)return
    const lead=clamp(speed*(fast?.17:.27),2.3,5.4)
    const span=clamp((speed+1.9)*(fast?1.41:1.78),fast?14:16,53)
    const clear=lead+span+7
    if(this.remaining<clear)return
    for(let i=this.current+1;i<this.line.length;i++){
      const p=this.line[i],r=p.path.seg.road
      const n=p.path.rev?r.lanes-r.forward:r.forward
      const mask=transitLanes[r.id]??0
      const destination=p.path.rev?lane:r.lanes-1-lane
      if(r.bits&8||n<=lane||r.width/r.lanes<2.5||(mask&(1<<destination))||
        Math.abs(delta(q.bearing,p.bearing))>.16)return
      if(p.d-this.s>clear)break
      if(p.stop||p.sharpness>.13||to(p.path).links.some(l=>l.road.id!==r.id&&l.road.idx>=4))return
    }
    // Preserve the fraction along the current way. The new course can
    // follow its own lane arrows after the two approaches diverge.
    const prev=this.line[this.current],u=clamp((this.s-prev.d)/(q.d-prev.d))
    const next=new Course(this.roads,seg,rev?1-u:u,rev,lane,random(seed),false,this.vehicle,this.oncoming)
    if(next.remaining<clear)return
    const sin=Math.sin(q.bearing),cos=Math.cos(q.bearing)
    for(let i=0;i<=4;i++){
      const d=i*clear/4,old=this.target(d),p=next.target(d)
      const dx=p.x-old.x,dz=p.z-old.z
      const lateral=(dx*cos+dz*sin)*side
      if(lateral<2.42||lateral>(this.tuck?4.8:4.25)||Math.abs(dx*sin-dz*cos)>1.42||Math.abs(p.y-old.y)>.93)return
    }
    const start=next.s+lead
    next.merge={source:this,origin:next.s,start,end:start+span,side}
    return next
  }
  target(distAhead:number):{x:number;z:number;y:number;elevated:boolean}{
    const t=this.s+distAhead
    let i=this.current
    while(i>0&&this.line[i].d>t)i--
    while(i<this.line.length-2&&this.line[i+1].d<t)i++
    const a=this.line[i],b=this.line[i+1],u=clamp((t-a.d)/(b.d-a.d))
    const half=this.smoothingHalfSpan
    let x=mix(a.x,b.x,u),z=mix(a.z,b.z,u)
    let bent=false
    if(b.knees){
      ({x,z}=onPiece(a,b,u))
      const reach=half/(b.d-a.d)
      for(const k of b.knees)bent||=Math.abs(k[0]-u)<reach
    }
    // Integrate each linear piece over a window measured in metres. The
    // tangent then changes continuously even where a splitter or a turn
    // has several map vertices less than a car length apart.
    if(bent||t-half<a.d||t+half>b.d){
      let start=t-half
      while(i>0&&this.line[i].d>start)i--
      x=z=0
      while(start<t+half){
        const p=this.line[i],q=this.line[i+1],last=i===this.line.length-2
        let end=last?t+half:Math.min(q.d,t+half)
        if(q.knees)for(const [u] of q.knees){
          const d=p.d+u*(q.d-p.d)
          if(d>start+1e-6&&d<end)end=d
        }
        const f=((start+end)*.5-p.d)/(q.d-p.d),k=(end-start)/(2*half)
        if(q.knees){
          const c=onPiece(p,q,f)
          x+=c.x*k;z+=c.z*k
        }else{
          x+=mix(p.x,q.x,f)*k;z+=mix(p.z,q.z,f)*k
        }
        start=end
        if(!last&&end>=q.d)i++
      }
    }
    let y=mix(a.y,b.y,u)
    const tuck=this.tuck
    if(tuck&&t>tuck.start&&t<tuck.end){
      const f=clamp(Math.min(t-tuck.start,tuck.end-t)/tuck.blend)
      const by=tuck.offset*f*f*(3-2*f)
      x+=by*Math.cos(tuck.bearing);z+=by*Math.sin(tuck.bearing)
    }
    const lane=this.merge
    if(lane&&t<lane.end){
      const p=lane.source.target(t-lane.origin)
      const v=clamp((t-lane.start)/(lane.end-lane.start)),weight=v*v*(3-2*v)
      x=mix(p.x,x,weight);z=mix(p.z,z,weight);y=mix(p.y,y,weight)
    }
    const r=this.correction
    if(r&&t<r.until+8){
      const w=clamp((r.until+8-t)/8),k=w*w*(3-2*w)
      const dx=x-r.x,dz=z-r.z
      x+=k*(r.dx+dx*r.c-dz*r.s)
      z+=k*(r.dz+dz*r.c+dx*r.s)
    }
    return {x,z,y,elevated:b.path.seg.elevated}
  }
  rejoin(car:Agent,shaken=false){
    // Find the closest point after a bump. Preserve the exact displaced pose
    // and steer back over the next eight metres. A spun-out or badly displaced
    // car stays disabled. A driver who has had a moment to recover from a
    // harder knock manages a little more.
    this.correction=undefined
    const span=this.bus?3.7:courier(car.type)?.64:1.9
    for(let i=0;i<4;i++){
      const rear=this.target(-span),front=this.target(span),p=this.target(0)
      const h=Math.atan2(front.x-rear.x,rear.z-front.z)
      const x=p.x*.52+(rear.x+front.x)*.24,z=p.z*.52+(rear.z+front.z)*.24
      const dx=car.x-x,dz=car.z-z,turn=delta(h,car.heading)
      const along=dx*Math.sin(h)-dz*Math.cos(h)
      if(Math.abs(along)<.1){
        if(Math.hypot(dx,dz)>(shaken?2.6:1.32)||Math.abs(turn)>(shaken?.7:.31)||this.remaining<10)return false
        this.correction={x,z,dx,dz,c:Math.cos(turn)-1,s:Math.sin(turn),until:this.s+span}
        return true
      }
      this.s+=along
      while(this.current>0&&this.line[this.current].d>this.s)this.current--
    }
    return false
  }
  place(car:Agent,dt:number){
    this.s+=car.speed*dt
    if(this.merge&&this.s>this.merge.end+4)this.merge=undefined
    if(this.tuck&&this.s>this.tuck.end+4)this.tuck=undefined
    if(this.correction&&this.s>this.correction.until+12)this.correction=undefined
    this.extend()
    while(this.current<this.line.length-2&&this.line[this.current+1].d<this.s)this.current++
    while(this.current>0&&this.line[this.current].d>this.s)this.current--
    const riding=courier(car.type),lastHeading=car.heading
    const axle=this.bus?3.7:riding?.64:1.9
    const back=this.target(-axle),front=this.target(axle),mid=this.target(0)
    const x=mid.x*.52+(back.x+front.x)*.24,z=mid.z*.52+(back.z+front.z)*.24
    car.x=x;car.z=z
    car.heading=Math.atan2(front.x-back.x,back.z-front.z)
    car.y=mid.elevated?mid.y+.018:this.roads.land.at(x,z)+.025
    const wheelPitch=mid.elevated?Math.atan2(front.y-back.y,dist(back,front)):
      Math.atan2(this.roads.land.at(front.x,front.z)-this.roads.land.at(back.x,back.z),dist(back,front))
    car.pitch=clamp(wheelPitch,-.18,.18)
    if(this.trip?.trolley)car.contacts=poleContacts(this.roads,this.line,this.current,this.s)
    const rx=Math.cos(car.heading),rz=Math.sin(car.heading)
    const camber=mid.elevated?0:Math.atan2(this.roads.land.at(x+rx,z+rz)-this.roads.land.at(x-rx,z-rz),2)
    if(riding){
      // Bank into the turn, using actual heading rate. At a stop the
      // rider stands the machine up and takes the weight on the left.
      if(dt>0){
        const lateral=car.speed*delta(lastHeading,car.heading)/dt
        const tilt=clamp(-Math.atan(lateral/9.81),-.43,.43)+.042*clamp(1-car.speed)
        car.roll+=(tilt+camber*.18-car.roll)*(1-Math.exp(-dt*8))
      }
    }else car.roll=camber
    car.spin+=car.speed*dt/fleetDimensions[car.type].radius
    car.vx=car.speed*rz;car.vz=-car.speed*rx
  }
  get remaining(){return this.line[this.line.length-1].d-this.s}
  get turning(){
    const before=this.line[this.current],after=this.line[this.current+1]
    return before.sharpness>.16&&this.s-before.d<this.smoothingHalfSpan||
      after.sharpness>.16&&after.d-this.s<this.smoothingHalfSpan
  }
  // If there was no other legal turn, look again on the next planning
  // tick. Treat the approach as a stop until the street clears.
  retryTurn(){
    if(this.waiting){
      if(this.remaining<Math.max(24,this.waitGap+length(this.vehicle)))this.waitTicks++
      this.waiting=undefined
      this.extend()
    }
  }
  // A red just beyond an unsignalled crossing can leave the queue
  // across the through lanes (Nikolaja Kravcova). Hold on the near
  // side if the whole vehicle won't fit beyond the crossing.
  private queueGap(j:number,half:number,stopAt:number){
    let gap=stopAt-.55
    const q=this.line[j],entry=this.line[j-1]
    if(j<=this.current+1||entry.stop&1||q.path.seg.road.bits&8||
      q.d-entry.d>=q.clearance+2*half+10)return gap
    const node=to(entry.path)
    if(node.links.length<3)return gap
    for(let i=j-2;i>0&&entry.d-this.line[i].d<30;i--)if(this.line[i].stop&1)return gap
    const approach=entry.path.seg,d=entry.d-this.s
    for(const link of node.links){
      if(link.road.idx<4||link.road.bits&8||link===q.path.seg||link===approach||
        Math.abs(link.dx*approach.dz-link.dz*approach.dx)<.55)continue
      const edge=link.road.width*.5,before=d-half-edge-.7
      if(before> -1&&stopAt-half<d+edge+.6)gap=Math.min(gap,before)
    }
    return gap
  }
  speed(clock:number,car:Agent){
    const n=this.line[this.current+1],type=n.path.seg.road
    const hurry=(car.driver?.rushUntil??0)>clock
    const bold=car.driver?.bold&&type.idx>=4&&!(type.bits&8)
    // Three lanes or more tempt an impatient driver further past the
    // limit. On the fast roads a hurrying driver was already as quick as
    // a signal 55 m ahead allows, so only calm cruising gains there.
    const fast=type.idx>=10
    const boost=this.bus?0:(bold?(fast?.31:type.lanes>2?.4:.34):0)+(hurry?.29:0)
    const pace=Math.min(1.52,car.pace+boost)
    const top=this.bus?12.8:!fast?16.6*(1+boost*.72):boost?24*(1+boost*.72):26
    let wanted=Math.min(type.limit/3.6*pace,top)
    // The quickest drivers still circulate at the pace the give-way and
    // merge forecasts were measured for.
    const ring=9.55*Math.min(1,car.pace)
    if(type.bits&8)wanted=Math.min(wanted,ring)
    if(courier(car.type))wanted=Math.min(wanted,(car.type===BICYCLE?6.14:12.65)*car.pace)
    const half=length(car.type)*.5
    if(this.trip)wanted=Math.min(wanted,this.trip.limit(this.s))
    if(this.holdAt!==undefined)wanted=Math.min(wanted,Math.sqrt(6.8*Math.max(0,this.holdAt-this.s-half-.2)))
    if(this.waiting)wanted=Math.min(wanted,Math.sqrt(6.6*Math.max(0,this.remaining-half-this.waitGap)))
    for(let j=this.current;j<this.line.length;j++){
      const q=this.line[j],d=q.d-this.s
      if(d>55)break
      if(q.path.seg.road.bits&8)wanted=Math.min(wanted,Math.sqrt(ring*ring+5.45*Math.max(0,d-6)))
      if(q.sharpness>.16&&d> -4.5){
        // v² = a*r. The moving average softens a bend over roughly one
        // wheelbase on either side of its vertex.
        const target=clamp(12/Math.tan(q.sharpness*.5),9,144)
        wanted=Math.min(wanted,Math.sqrt(target+4.7*Math.max(0,d-5.6)))
      }
      if(q.stop&1){
        if(q!==this.blocked&&mustClear(this,j,length(car.type)))continue
        const axis=signalAxis(to(q.path),q.path.seg)
        const phase=lightPhase(clock,axis)
        const stopAt=d-half-q.clearance-.34
        // An impatient driver also runs a late amber, as long as it will
        // still be showing when the nose reaches the line.
        const late=phase==='amber'&&stopAt>car.speed*1.45&&!(car.driver?.bold&&car.speed>6&&
          stopAt<car.speed*2.05&&lightPhase(clock+stopAt/car.speed+.2,axis)==='amber')
        if((q===this.blocked||q===this.held||q!==this.early&&(phase==='red'||late))&&stopAt> -1.1){
          const gap=this.queueGap(j,half,stopAt)
          wanted=Math.min(wanted,Math.sqrt(6.8*Math.max(0,gap)))
        }
      }else if(q.stop&4)wanted=Math.min(wanted,Math.sqrt(Math.max(0,d-half-1.8)*6+1.15))
    }
    return wanted
  }
}
export interface Agent extends FleetCar {
  vx:number;vz:number;omega:number;stuck:number;route:Course|null;crashed:boolean;pace:number;target:number;parked:boolean
  /** `shaken` after a hard hit: the driver first needs to come to a stop. */
  resume?:{route:Course;wait:number;shaken?:boolean}
  urgentBrake?:boolean
  driver?:Driver
}
// At the eastern Terazije signal a late amber arrival can still be
// crossing when the short link turns green. Both turns into northbound
// Terazije also get green together. The right turn goes before a U-turn
// unless the latter is already inside the junction.
function clearTerazije(cars:Agent[]){
  let northbound=false,fromSquare=false,returning=false
  for(const car of cars){
    const r=car.route
    if(!r)continue
    r.blocked=undefined
    const next=r.line[r.current+1]
    const i=next.path.seg.road.id===676885138?r.current:r.current+1
    const bar=r.line[i]
    if(!bar.stop||r.line[i+1]?.path.seg.road.id!==676885138)continue
    const d=bar.d-r.s,limit=bar.clearance+length(car.type)*.5+.34
    const inside=Math.abs(d)<=limit-1.1
    switch(bar.path.seg.road.id){
      case 23786175: northbound||=inside;break
      case 23078542: returning||=inside;break
      case 768501209: fromSquare||=d> -limit&&d<limit+Math.max(4,car.speed*2.6);break
    }
  }
  if(!northbound&&!fromSquare&&!returning)return
  for(const car of cars){
    const r=car.route
    if(!r)continue
    const next=r.line[r.current+1]
    const i=next.path.seg.road.id===1426682761?r.current+2:r.current+1
    const bar=r.line[i]
    if(bar?.path.seg.road.id===23078542){
      if(northbound||fromSquare&&r.line[i+1]?.path.seg.road.id===676885138)r.blocked=bar
    }else if(bar?.path.seg.road.id===768501209&&bar.path.rev&&bar.path.seg.i===0&&
      (northbound||returning))r.blocked=bar
  }
}
function initialize(id:number,type:number,rng:()=>number):Agent{
  const finishes=type===BICYCLE?bicycleFrames:type===8?nivaPaint:type===9||type===13?vintage:colors
  const color=type===SCOOTER?'#00b4d8':type===4?(rng()<.62?'#b62225':'#206090'):type===6&&rng()<.8?'#efefed':finishes[Math.floor(rng()*finishes.length)]
  // Buses keep to a timetable and couriers to their legs. Everyone else
  // drives at or a little over the limit.
  const pace=type===4||courier(type)?.72+rng()*.28:.82+rng()*.3
  return {id,type,color,x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,speed:0,braking:false,vx:0,vz:0,omega:0,stuck:0,route:null,crashed:false,pace,target:0,parked:false}
}
// A refill beyond a stop bar has no opportunity to yield on red.
// Reject it if its initial velocity puts it in crossing traffic before
// it can brake. The normal occupancy checks only see the current pose.
function cutsAcross(a:Agent,b:Agent){
  if(!b.route||Math.abs(a.y-b.y)>2.4||Math.abs(Math.cos(a.heading-b.heading))>.8)return false
  const x=b.x-a.x,z=b.z-a.z,vx=a.vx-b.vx,vz=a.vz-b.vz
  const t=(x*vx+z*vz)/(vx*vx+vz*vz)
  if(!(t>0&&t<.14+a.speed/4.85))return false
  return Math.hypot(x-t*vx,z-t*vz)<(length(a.type)+length(b.type))*.5
}
export function refillConflict(a:Agent,cars:Agent[],clock:number){
  const route=a.route
  if(!route)return false
  const q=route.line[1]
  const inside=insideJunction(q.path.seg)
  if(!inside&&(!(q.stop&1)||q.d-route.s>=q.clearance+length(a.type)*.5+.34))return false
  return lightPhase(clock,signalAxis(to(q.path),q.path.seg))==='red'&&cars.some(b=>cutsAcross(a,b))
}
function overlaps(p:Agent,b:Agent|VehicleState,extra=0){
  if(Math.abs(p.y-b.y)>2.65)return false
  const dx=b.x-p.x,dz=b.z-p.z,c=Math.cos(p.heading),s=Math.sin(p.heading)
  const l='type'in b?length(b.type):3.5+cab.longer,w='type'in b?width(b.type):1.56+cab.wider
  const a=Math.abs(Math.cos(b.heading-p.heading)),q=Math.abs(Math.sin(b.heading-p.heading))
  return Math.abs(dx*c+dz*s)<(width(p.type)+a*w+q*l)*.5+.26&&Math.abs(dx*s-dz*c)<(length(p.type)+a*l+q*w)*.5+extra
}
/** Someone on the ground, as the drivers behind see them. */
function lying({x,y,z,vx,vz,heading,pitch}:Thrown){
  return {type:BICYCLE,id:-1,route:null,x,y:y-hips*Math.cos(pitch),z,vx,vz,heading,speed:0} as unknown as Agent
}
function following(a:Agent,b:Agent|VehicleState,speed:number){
  if(Math.abs(a.y-b.y)>2.3)return speed
  const dx=b.x-a.x,dz=b.z-a.z
  if(dx*dx+dz*dz>56**2)return speed
  const c=Math.cos(a.heading),s=Math.sin(a.heading)
  const along=s*dx-c*dz,lat=c*dx+s*dz
  if(along<.05)return speed
  const l=('type'in b?length(b.type):3.5+cab.longer)/2,w=('type'in b?width(b.type):1.56+cab.wider)/2
  const parallel=Math.cos(a.heading-b.heading),cross=Math.abs(Math.sin(a.heading-b.heading))
  if(parallel<-.7&&Math.abs(lat)>1.02)return speed
  const gap=along-l*Math.abs(parallel)-w*cross-length(a.type)*.5
  const limit=width(a.type)*.5+w*Math.abs(parallel)+l*cross+.27
  if(Math.abs(lat)>limit){
    if('id'in b && b.route&&Math.abs(parallel)<.75&&b.id<a.id&&Math.abs(lat)<12&&along<13&&b.speed>1){
      const arrival=along/Math.max(1,a.speed)
      if(Math.abs(lat+arrival*(c*b.vx+s*b.vz))<3) return Math.min(speed,Math.max(0,gap-2.7)*.7)
    }
    return speed
  }
  // Mid-turn, the tangent points into the parking row on the exit.
  // Let Junctions check the curved path against stationary parked cars.
  if('parked'in b&&b.parked&&!b.crashed&&a.route?.turning)return speed
  const theirSpeed=Math.max(0,s*b.vx-c*b.vz)
  // Buses, bicycles and scooters have no Driver and keep their old gap.
  const safe=1.25+Math.max(0,a.speed*(a.driver?(a.driver.bold?.4:.61):.69))
  if(gap<=.9)return 0
  if(gap<safe)return Math.max(0,Math.min(speed,theirSpeed+1.45*(gap-safe)))
  return Math.min(speed,Math.sqrt(theirSpeed*theirSpeed+Math.max(0,gap-safe)*6.8))
}
/** How far from a node the middle of a car at the kerb has to be. */
const corner=(n:RoadNode,s:Segment)=>
  n.links.some(l=>l!==s&&l.road.idx>=2&&Math.abs(Math.sin(l.angle-s.angle))>.5)?10:6
export class Traffic {
  cars:Agent[]=[]
  /** Horns sounded during the last update. They ask nothing of the taxi. */
  honks:TrafficHonk[]=[]
  clock=0
  density=1
  private spawnTime=-1
  private controlTime=-1
  private reserved=false
  private uid=0
  private rng=random(978746)
  private slots=new Set<number>()
  private junctions=new Junctions()
  private drivers=new TrafficDrivers()
  private standoffs=new Standoffs()
  constructor(public roads:Roads,public fleet:Fleet,public city:City){}
  reset(s:VehicleState){
    // The next tram service is seeded against these new cars. Clear
    // occupied track left by the previous trip before choosing lanes.
    this.city.trams?.clear()
    this.cars.length=0;this.slots.clear()
    this.clock=0;this.uid=0;this.spawnTime=0;this.controlTime=-1;this.reserved=false
    this.drivers=new TrafficDrivers()
    this.standoffs=new Standoffs()
    this.rng=random(417769)
    this.spawn(s,true)
    this.compute(s)
    for(const a of this.cars)if(a.route)a.speed=Math.min(a.target,a.speed)
    this.update(0,s)
  }
  // Consult live routes, including the approach to a narrow street and
  // the rear of a vehicle just leaving it. No locks to leak across a
  // restart, lane change or despawn.
  private oncoming:Oncoming=(road,rev,waiter)=>{
    const direction=flow(road,rev)
    if(!direction)return false
    return this.occupied(direction,waiter)||this.noExit(direction)
  }
  private noExit(direction:Flow):boolean{
    const options=exits(direction)
    // Only committed routes can close an exit. Ignore requests here so
    // that a driver waiting outside the T can't block its last way out.
    return options.length>0&&options.every(e=>this.occupied(e,null))
  }
  private occupied(direction:Flow,waiter?:Course|null):boolean{
    let yieldTurn=false,behind=false
    for(const car of this.cars){
      const r=car.route??car.resume?.route
      if(!r)continue
      // Once a driver reaches the approach, stop extending the opposite
      // convoy. Older requests go first when both ends are waiting.
      if(waiter!==null&&r.waiting===direction.opposite&&r.waitTicks>(waiter?.waitTicks??0)){
        yieldTurn=true
      }
      const rear=r.s-length(car.type)*.5
      for(let i=r.line.length-1;i>0&&r.line[i].d>=rear;i--){
        const p=r.line[i].path
        const dir=flow(p.seg.road,p.rev)
        if(dir===direction.opposite)return true
        // A route planned from further back may already include this
        // passage. The cars in front must drain with that convoy.
        if(waiter&&dir===direction&&i>r.current&&r.line[i-1].d-r.s>waiter.remaining){
          const prev=r.line[i-1].path
          if(flow(prev.seg.road,prev.rev)!==dir)behind=true
        }
      }
    }
    return yieldTurn&&!behind&&!this.noExit(direction.opposite)
  }
  private spawn(s:VehicleState,first=false){
    const rng=this.rng
    const segments=[...this.roads.grid.within(s.x,s.z,290)].filter(p=>p.road.idx>=2&&p.length>4&&d2Seg(p,s.x,s.z)<295**2)
    segments.sort((a,b)=>d2Seg(a,s.x,s.z)-d2Seg(b,s.x,s.z))
    const slavija=Math.hypot(s.x-498.74,s.z-835.63)<192
    const opening=first&&Math.hypot(s.x-792.042,s.z-204.236)<9
    const busyCentre=s.x>-2050&&s.x<1870&&s.z>-2070&&s.z<1550
    const targets=Math.min(108,Math.round((slavija?72:busyCentre?64:51)*this.density))
    let count=this.cars.reduce((n,v)=>n+Number(!v.parked),0)
    const tryCar=(seg:Segment,t:number,rev:boolean,type:number,lane:number,nearby=false,paint?:string,trip?:BusTrip)=>{
      // Reject nearby refills before allocating and routing a vehicle.
      if(!first&&d2Seg(seg,s.x,s.z,t)<116**2)return
      if(opening&&lane===0&&seg.road.id===676603330)return
      if(courier(type)&&!courierStreet(seg,type)||shunned.has(seg.road.id))return
      if(singleFile(seg.road)&&this.oncoming(seg.road,rev))return
      const route=new Course(this.roads,seg,t,rev,lane,rng,type===4,type,this.oncoming,trip)
      if(route.remaining<24||trip&&(route.remaining<115||trip.gap(route.s)<18))return
      const a=initialize(++this.uid,type,rng)
      a.route=route
      if(trip)a.busBoard=trip.board
      a.speed=type===BICYCLE?3.6+rng()*1.3:(5+rng()*4.5)*(seg.road.idx>=10?1.6:1)
      route.place(a,0)
      const d=dist(a,s)
      if(d<(nearby?3.6:first?11:132)||d>315||Math.abs(a.pitch)>.17||overlaps(a,s,8))return
      if(paint)a.color=paint
      if(this.cars.some(v=>overlaps(a,v,5)||dist(a,v)<3.3))return
      if(!first&&refillConflict(a,this.cars,this.clock))return
      if(this.city.trams?.occupied(a,2))return
      if(type!==4&&!courier(type))a.driver=driverFor(a.id,this.clock)
      this.cars.push(a);count++
    }
    if(first&&this.density>0){
      // Keep the kerb lane clear for Mila. A small queue in the two
      // adjacent lanes and passing traffic on the opposite carriageway
      // make the first set of lights part of the city from the outset.
      if(opening){
        const approach=this.roads.byId.get(676603330)?.segments[0]
        const opposite=this.roads.byId.get(195576443)?.segments[0]
        const quota=Math.min(8,Math.ceil(this.density*8))
        if(approach&&opposite){
          const spots:[Segment,number,number,number,string][]=[
            [approach,.675,1,10,'#363f47'],
            [approach,.359,1,BICYCLE,'#344556'],
            [opposite,.176,2,SCOOTER,'#00b4d8'],
            [approach,.28,2,9,'#92c6c1'],
            [opposite,.242,1,12,'#d4d7da'],
            [opposite,.09,0,11,'#af2527'],
            [opposite,.367,2,8,'#acb291'],
            [approach,.584,2,14,'#596477']
          ]
          for(const [seg,t,lane,type,tint] of spots.slice(0,quota)){
            tryCar(seg,t,false,type,lane,true,tint)
          }
        }
      }
      // Seed the short roundabout arcs explicitly. They otherwise fail the
      // minimum straight segment length used on the surrounding streets.
      if(slavija){
        const circle=[...this.roads.grid.within(499,836,40)].filter(seg=>(seg.road.bits&8)&&Math.hypot(seg.a.x-499,seg.a.z-836)<39)
        circle.sort((a,b)=>Math.atan2(a.a.z-836,a.a.x-499)-Math.atan2(b.a.z-836,b.a.x-499))
        const quota=Math.min(24,Math.round(14*this.density))
        const lanes=[1,0,2,0,1,2,0,3,1,2,0,1,2,3,0,3,0,1,2,0,3,1,0,2]
        for(let i=0;i<quota&&circle.length;i++){
          const seg=circle[Math.floor(((i+.17)*circle.length/quota))%circle.length]
          tryCar(seg,.5,false,randomCar(rng),lanes[i])
        }
      }
      // Start a few vehicles on the visible approaches; the same lane planner drives all traffic.
      for(const [id,f,t,l] of [[676671123,.51,1,1],[472134926,.66,0,1],[676671123,.89,2,3]]){
        const r=this.roads.byId.get(id)
        if(!r||dist(s,r.points[0])>110)continue
        const seg=r.segments.reduce((a,b)=>a.length>b.length?a:b)
        tryCar(seg,f,false,t,l)
      }
    }
    // Reserve part of the local vehicle budget for delivery traffic.
    // Alternate services instead of letting random refills pick only one.
    if(count<targets){
      let bikes=0,mopeds=0
      for(const car of this.cars){
        if(car.type===BICYCLE)bikes++
        if(car.type===SCOOTER)mopeds++
      }
      const quota=Math.min(11,Math.round(targets*(busyCentre?.105:.079)))
      if(bikes+mopeds<quota){
        const start=first?0:Math.floor(rng()*segments.length)
        const limit=Math.min(segments.length,first?165:68)
        for(let i=0;i<limit&&count<targets&&bikes+mopeds<quota;i++){
          const seg=segments[(start+i)%segments.length],type=bikes<mopeds?BICYCLE:SCOOTER
          if(seg.length<13||seg.road.bits&8||!courierStreet(seg,type))continue
          const t=.24+rng()*.52,point=onSeg(seg,t)
          if(dist(point,s)<(first?30+(bikes+mopeds)*13:132))continue
          const previous=count
          const rev=!seg.road.one&&(s.x-point.x)*seg.dx+(s.z-point.z)*seg.dz<0
          tryCar(seg,t,rev,type,0)
          if(count!==previous){
            if(type===BICYCLE)bikes++
            else mopeds++
          }
        }
      }
    }
    // Nearest-first spawning alone drains the roundabout after the
    // opening wave. Keep a share of the same traffic budget headed toward
    // it on real approach roads. All refills start out of the near field.
    if(slavija&&!first&&count<targets){
      let bound=0
      for(const a of this.cars){
        const c=a.route
        if(c&&c.line.some((q,i)=>i>c.current&&(q.path.seg.road.bits&8)))bound++
      }
      const end=Math.min(targets,count+clamp(Math.round(this.density*12)-bound,0,2))
      const offset=Math.floor(rng()*segments.length)
      for(let i=0;i<segments.length&&count<end;i++){
        const seg=segments[(offset+i)%segments.length],r=seg.road
        if(r.idx<5||seg.length<8||r.bits&8)continue
        const t=.24+.52*rng(),p=onSeg(seg,t)
        const dx=498.74-p.x,dz=835.63-p.z,d=dx*dx+dz*dz
        const lead=dx*seg.dx+dz*seg.dz
        if(d<56**2||d>172**2||lead*lead<d*.55||lead<0&&r.one||dist(s,p)<130)continue
        const lanes=lead<0?r.lanes-r.forward:r.forward
        tryCar(seg,t,lead<0,randomCar(rng),Math.floor(rng()*lanes))
      }
    }
    // Keep a few arrivals on long main streets. Sampling a single
    // fractional position per way used to leave whole boulevards empty.
    // All later arrivals start beyond the near-traffic exclusion zone.
    if(!slavija&&this.density>.35&&count<targets){
      const incoming=segments.filter(seg=>{
        if(seg.road.idx<5||seg.road.bits&14||seg.length<30)return false
        const x=s.x-seg.a.x,z=s.z-seg.a.z
        return Math.abs(x*seg.dz-z*seg.dx)<18 && Math.abs(seg.dx*Math.sin(s.heading)-seg.dz*Math.cos(s.heading))>.76
      })
      const goal=Math.min(targets,count+Math.ceil((first?7:2)*this.density))
      for(const seg of incoming){
        if(count>=goal)break
        const width=seg.road.width/seg.road.lanes
        if(width<2.55)continue
        const towards=(s.x-seg.a.x)*seg.dx+(s.z-seg.a.z)*seg.dz
        const rev=!seg.road.one && towards<seg.length*.5
        const lanes=rev?seg.road.lanes-seg.road.forward:seg.road.forward
        if(!lanes)continue
        const start=Math.min(1,lanes-1)
        for(let p=11+10*rng();p<seg.length-6&&count<goal;p+=22+19*rng()){
          const forward=rev?seg.length-p:p
          const distance=rev?forward-towards:towards-forward
          if((!first&&distance<130)||(first&&Math.abs(distance)<17))continue
          const lane=start+Math.floor((lanes-start)*rng())
          tryCar(seg,forward/seg.length,rev,randomCar(rng),lane)
        }
      }
    }
    // Reserve a few slots for distinct scheduled services, only on streets
    // they serve. Both the traffic budget and the normal spawn checks apply.
    const quota=Math.ceil(this.density*2.4)
    const active=new Set(this.cars.flatMap(a=>a.busBoard===undefined?[]:[a.busBoard]))
    if(count<targets&&active.size<quota){
      const network=busNetwork(this.roads)
      const start=first?0:this.uid%Math.max(1,segments.length)
      for(let i=0;i<segments.length&&count<targets&&active.size<quota;i++){
        const seg=segments[(start+i)%segments.length],options=network.get(seg)
        if(!options||d2Seg(seg,s.x,s.z)<(first?34:115)**2)continue
        const pick=options[(this.uid+i)%options.length]
        if(active.has(pick.board))continue
        const previous=count
        tryCar(seg,.5,pick.steps[pick.index].rev,4,0,false,undefined,new BusTrip(pick))
        if(count>previous)active.add(pick.board)
      }
    }
    for(let pass=0;pass<3&&count<targets;pass++){
      for(const seg of segments){
        const r=seg.road
        if(count>=targets)break
        if(r.idx<4&&rng()<.47)continue
        if(r.bits&8||rng()>clamp(seg.length/38,.11,.96))continue
        const rev=!r.one&&rng()<.5
        const n=rev?r.lanes-r.forward:r.forward
        const type=randomCar(rng)
        if(seg.length<length(type)*1.12)continue
        tryCar(seg,.16+.68*rng(),rev,type,Math.floor(rng()*n))
      }
    }
    if(!this.density)return
    const dorcol=Math.abs(s.x+450)<360&&Math.abs(s.z+2160)<270
    const market=Math.abs(s.x+5325)<365&&Math.abs(s.z-730)<235
    const station=Math.abs(s.x+3293)<435&&Math.abs(s.z-741)<216
    if(slavija||dorcol||market||station){
      // Hand-placed parking bays get stable IDs outside the range derived
      // from street segment IDs, so a car survives nearby tile changes.
      const district=station?14:market?13:dorcol?12:11
      const start=-district*1_000_000_000_000
      const bays=station?jgsParking:market?jgwParking:dorcol?dorcolParking:slavijaEastParking
      for(const [i,[x,z,heading]] of bays.entries()){
        const slot=start-i
        if(this.cars.length>=mostCars())break
        if(this.slots.has(slot)||Math.hypot(x-s.x,z-s.z)>185)continue
        const rand=random(42891+7919*i)
        if(rand()>Math.min(.91,.77*this.density))continue
        this.park(slot,{x,z},heading,rand,s)
      }
    }
    for(const seg of segments){
      const r=seg.road
      if(this.cars.length>=mostCars()||d2Seg(seg,s.x,s.z)>185**2)break
      if(seg.length<minParkingLength||r.idx>6||r.bits&14||r.width>10.7)continue
      const east=oldCity(seg.a.x)
      if(r.idx>(east?4:3)&&!(r.bits&96))continue
      // A car parked right on a corner shuts the turn for the longer ones.
      const start=corner(seg.a,seg),end=seg.length-corner(seg.b,seg)
      const rand=random(r.id+seg.i*509),empty=r.idx>3?.55:east?.2:.5
      for(const side of [-1,1]){
        if(!(r.bits&(side===1?32:64))&&((r.bits&128)||rand()<empty))continue
        for(let d=6;d<seg.length-6;d+=5.8){
          const slot=-((r.id%1000000000)*10000+seg.i*200+Math.floor(d)+70*(side+1))
          if(rand()<.13||this.slots.has(slot)||d<start||d>end)continue
          const pos=onSeg(seg,d/seg.length,side*(r.width/2+1.22))
          // Leave the widening clear for the front and rear overhang of a bus.
          if(widened(seg,pos.x,pos.z)>0)continue
          const aHeading=seg.angle+(side<0&&!r.one?Math.PI:0)
          this.park(slot,pos,aHeading,rand,s,seg)
        }
      }
    }
  }
  private park(slot:number,pos:XZ,heading:number,rand:()=>number,s:VehicleState,kerb?:Segment){
    if(this.cars.length>=mostCars()||dist(pos,s)<8||taxiParkingReserved(pos.x,pos.z))return
    const {x,z}=pos,land=this.roads.land,block=this.city.cover(x,z)
    if(!block||block==='water'||this.city.trams?.containsRail(x,z,2.84,land.at(x,z)))return
    const near=this.roads.snap(x,z,3.99)
    if(near&&near.seg!==kerb&&near.distance<near.seg.road.width*.5+1.17)return
    const models=kerb?picks:bayCars
    const a=initialize(slot,models[Math.floor(rand()*models.length)],rand)
    a.x=x;a.z=z;a.heading=heading;a.parked=true;a.y=land.at(x,z)+(kerb?.15:.18)
    const ax=Math.sin(heading),az=-Math.cos(heading)
    a.pitch=Math.atan2(land.at(x+ax,z+az)-land.at(x-ax,z-az),2)
    a.roll=Math.atan2(land.at(x-az,z+ax)-land.at(x+az,z-ax),2)
    // Nobody parks on the bank beside an underpass.
    if(Math.max(Math.abs(a.pitch),Math.abs(a.roll))>.2)return
    if(this.cars.some(v=>overlaps(a,v,.7)))return
    if(this.city.obstacles(x,z,3.5).some(w=>obstacleGap(a,w)<.17))return
    this.cars.push(a);this.slots.add(slot)
  }
  private reserve(){
    reserveJunctions(this.cars,this.clock,this.city.trams?.paths?.())
    this.reserved=true
  }
  private compute(s:VehicleState,people:readonly Pedestrian[]=[]){
    // Forecasting and queue restarts must agree on which signal is blocked.
    clearTerazije(this.cars)
    if(!this.reserved)this.reserve()
    this.reserved=false
    for(const a of this.cars){
      if(!a.route)continue
      a.route.retryTurn()
      a.route.trip?.update(this.clock,a.route.s,a.speed)
      if(a.driver?.bold)this.drivers.impatient(a,s,this.cars,this.city,people,this.clock)
      let v=following(a,s,a.route.speed(this.clock,a))
      for(const b of this.cars)if(a!==b&&v>0){
        // Most are streets away. Anyone beyond 56 m makes no difference.
        const dx=b.x-a.x,dz=b.z-a.z
        if(dx*dx+dz*dz>3136&&!b.fall)continue
        v=following(a,b,v)
        // Whoever came off is as much in the way as the bike.
        if(b.fall)v=following(a,lying(b.fall.rider),v)
      }
      for(const b of people)if(b.fall&&v>0)v=following(a,lying(b.fall),v)
      a.target=this.city.trams?.safeSpeed(a,v)??v
    }
    this.junctions.scan(this.cars,s,people,this.clock,this.city.trams)
    this.standoffs.update(this.cars,s,people,this.clock,this.city.trams)
  }
  impacts(events:Impact[]){
    for(const e of events){
      if(typeof e.id!=='number')continue
      const car=this.cars.find(a=>a.id===e.id)
      if(!car||(!car.crashed&&e.impulse<28&&e.speed<.3))continue
      if(e.energy>.012)this.drivers.struck(car,this.clock)
      if(car.fall)continue
      // A tap leaves a courier wobbling. Anything harder, or being pushed
      // along faster than they can balance, puts them on the ground.
      const mild=courier(car.type)?e.speed<knock&&!(car.crashed&&Math.hypot(e.vx,e.vz)>4.5):e.speed<3.6&&e.energy<.1&&Math.abs(e.spin)<.64&&Math.hypot(e.vx-car.vx,e.vz-car.vz)<2.6
      shove(car,e.vx,e.vz,e.spin,mild)
    }
  }
  colliders(x:number,z:number,r:number,out:Collider[]) {
    for(const a of this.cars){
      if(Math.abs(a.x-x)>r+7||Math.abs(a.z-z)>r+7)continue
      // The car runs through whatever is lying down and shoves it aside.
      if(a.fall)continue
      const d=fleetDimensions[a.type],light=courier(a.type)
      out.push({kind:'box',id:a.id,x:a.x,y:a.y+.11,z:a.z,heading:a.heading,
        width:d.width*.985,height:d.height-.17,length:d.length*.99,mass:light?softMass:d.mass,bounce:light?0:undefined,vx:a.vx,vz:a.vz,spin:a.omega})
    }
  }
  update(dt:number,s:VehicleState,night=false,people:readonly Pedestrian[]=[],signals?:TrafficSignals):TrafficReply|undefined{
    this.clock+=dt
    this.honks.length=0
    const reply=this.drivers.respond(s,this.cars,this.city,people,this.clock,signals)
    if(reply)this.controlTime=0
    this.controlTime-=dt;this.spawnTime-=dt
    const think=this.controlTime<=0
    if(think){this.compute(s,people);this.controlTime=.09}
    // Work out who may enter a crossing in between, so no one frame does it all.
    else if(!this.reserved&&this.controlTime<=.05)this.reserve()
    // Nobody leans on the horn at a blue light.
    if(!signals?.beacon)this.drivers.vent(s,this.cars,this.city,people,this.clock,think,this.honks,signals?.waiting)
    const bodies=[s,...this.cars,...this.city.trams?.sections??[]]
    let others:Parameters<typeof slide>[4]|undefined
    const old={x:0,y:0,z:0,heading:0,type:0}
    for(const a of this.cars){
      if(a.route){
        const diff=a.target-a.speed
        a.braking=diff<-.8||a.target<.3
        const accel=a.type===BICYCLE?1.18:a.type===SCOOTER?2.68:a.type===4?1.33:(a.driver?.rushUntil??0)>this.clock?4.8:a.driver?.bold?3.9:2.45
        a.speed+=clamp(diff,-dt*(a.urgentBrake?10:diff< -5?7.75:4.85),dt*accel)
        old.x=a.x;old.y=a.y;old.z=a.z;old.heading=a.heading;old.type=a.type
        const d=a.route.s,spin=a.spin
        a.route.place(a,dt)
        if(dt>0&&Math.abs(a.speed)>.001&&closing(a,old,bodies,this.standoffs.creeping(a))){
          a.route.s=d
          if(a.route.current>0&&a.route.line[a.route.current].d>d)a.route.current--
          a.spin=spin;a.speed=a.target=0;a.braking=true
          a.route.place(a,0)
        }
        a.stuck=Math.abs(a.speed)<.5&&!a.route.trip?.stopping?a.stuck+dt:0
      }else if(a.crashed){
        others??=[...this.cars,...this.city.trams?.sections??[]]
        slide(a,dt,this.roads,this.city,others,s,people)
      }
      if(a.driver){
        const elapsed=this.clock-a.driver.blinkAt
        a.indicator=a.route?.merge&&elapsed<4?a.route.merge.side:0
        a.blinking=!!a.indicator&&elapsed%.69<.35
        const warning=this.clock-a.driver.warnAt
        a.warning=warning<.18||warning>.32&&warning<.54
      }
    }
    if(this.spawnTime<=0){
      this.spawnTime=.88
      this.cars=this.cars.filter(a=>{
        const d=dist(a,s)
        const gone=d>(a.parked?239:340)||a.stuck>27&&d>53||a.route&&a.route.remaining<1
        if(gone)this.slots.delete(a.id)
        return !gone
      })
      if(this.density>0)this.spawn(s)
    }
    this.fleet.update(withParked(this.cars,this.city,s.x,s.z),night,s)
    return reply
  }
}
