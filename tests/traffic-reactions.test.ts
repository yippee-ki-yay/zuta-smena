import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {fleetDimensions,type Fleet} from '../src/fleet'
import {random} from '../src/geo'
import {lightPhase} from '../src/pavement'
import type {VehicleState} from '../src/physics'
import {Course,Traffic,type Agent,type TrafficReply,type TrafficSignals} from '../src/traffic'
import {BICYCLE,SCOOTER} from '../src/traffic/kinds'
import {driverFor} from '../src/traffic/drivers'
import {separation,type Pedestrian} from '../src/yielding'
import {roads} from './roads'

const tesle=roads.byId.get(478280102)!.segments[1]
const nemanjina=roads.byId.get(355758665)!.segments[3]
const horn={horn:true,flash:false}
const flash={horn:false,flash:true}
const dt=1/30

function car(id:number,lane=1,speed=8,segment=tesle,offset=0,type=0){
  const route=new Course(roads,segment,.35,false,lane,random(id),false,type)
  const a:Agent={id,route,driver:type?undefined:driverFor(id,0),type,pace:.93,speed,target:speed,parked:false,
    x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,braking:false,color:'#bbc',
    vx:0,vz:0,omega:0,stuck:0,crashed:false}
  route.s+=offset
  route.place(a,0)
  return a
}
function behind(a:Agent,d=16){
  const {x,y,z}=a.route!.target(-d)
  return {x,y,z,speed:0,vx:0,vz:0,heading:a.heading} as VehicleState
}
function scene(...cars:Agent[]){
  const t=new Traffic(roads,{update(){}} as unknown as Fleet,{} as City)
  t.density=0
  t.cars=cars
  return t
}
function tap(t:Traffic,s:VehicleState,command:TrafficSignals,people:Pedestrian[]=[]){
  let reply:TrafficReply|undefined
  for(let i=0;i<16;i++){
    const event=t.update(dt,s,true,people,i===0?command:undefined)
    if(event){
      assert.ok(!reply&&i>=4)
      reply=event
    }
  }
  return reply
}

test('a horn or flash signals the correct side, then moves continuously into the open lane on Bulevar Nikole Tesle',()=>{
  for(const lane of [1,0]){
    const a=car(1,lane),t=scene(a),s=behind(a,lane?16:42)
    const dir=lane?1:-1,events:TrafficReply[]=[]
    const x=a.x,z=a.z,h=a.heading
    let lateral=0,pulses=0,lit=false
    for(let frame=0;frame<144;frame++){
      const event=t.update(dt,s,true,[],lane?horn:flash)
      if(event){
        assert.equal(event.id,a.id)
        assert.equal(event.kind,lane?'right':'left')
        assert.equal(a.indicator,dir)
        assert.ok(a.blinking)
        events.push(event)
      }
      if(a.blinking&&!lit)pulses++
      lit=!!a.blinking
      const offset=((a.x-x)*Math.cos(h)+(a.z-z)*Math.sin(h))*dir
      assert.ok(offset>=lateral-.002&&offset<lateral+.16,'jump in lane trajectory')
      lateral=offset
    }
    assert.equal(events.length,1)
    assert.ok(pulses>=2&&a.indicator===0)
    assert.ok(Math.abs(lateral-tesle.road.width/2)<.03)
    assert.equal(a.route!.line[a.route!.current+1].lane,1-lane)
  }
})

test('the nearest car can ignore a horn or honk back, and a held horn never spams responses',()=>{
  const far=car(1,1,8,tesle,25),near=car(3),s=behind(near),t=scene(far,near)
  const reply=tap(t,s,horn)
  assert.equal(reply?.kind,'retort')
  assert.equal(reply?.id,near.id)
  assert.ok(!far.route!.merge)
  for(let i=0;i<180;i++){
    Object.assign(s,behind(near))
    assert.equal(t.update(dt,s,false,[],horn),undefined)
  }
  const quiet=car(15)
  assert.equal(tap(scene(quiet),behind(quiet),horn),undefined)
})

test('signals cannot reach cars beside, behind, on another deck, or beyond range',()=>{
  for(const mode of ['beside','behind','above','facing','far','departed']){
    const a=car(1),t=scene(a),s=behind(a,mode==='far'?43:mode==='behind'?-15:14)
    if(mode==='beside')Object.assign(s,behind(car(2,0)))
    if(mode==='above')s.y+=4
    if(mode==='facing')s.heading+=Math.PI
    if(mode==='departed'){
      assert.equal(t.update(dt,s,true,[],horn),undefined)
      s.heading+=Math.PI/2
    }
    assert.equal(tap(t,s,horn),undefined,mode)
    assert.ok(!a.indicator&&a.driver!.rushUntil===0)
  }
})

test('a closing car in the passing lane blocks a merge, so the driver speeds up briefly',()=>{
  const a=car(1,1,12.9),closing=car(2,0,20,tesle,-15)
  const t=scene(a,closing),s=behind(a)
  const normal=a.route!.speed(0,a)
  assert.equal(tap(t,s,flash)?.kind,'go')
  assert.ok(!a.route!.merge&&a.speed>normal+.5)
  for(let i=0;i<195;i++){
    t.update(dt,s)
    assert.ok(separation(a,closing)>0)
  }
  assert.ok(Math.abs(a.speed-normal)<.01)
})

test('a middle-lane driver waits for a fast taxi and never brakes for it from ahead',()=>{
  const segment=roads.byId.get(23712306)!.segments[2]
  for(const closing of [true,false]){
    const a=car(6,1,10,segment),left=car(2,2,10,segment)
    a.driver!.tryAt=0
    const right=car(3,0,10,segment,-21),t=scene(a,left)
    const s=behind(right,0)
    // In the second case the taxi speeds up after the driver commits.
    for(let i=0;i<90;i++){
      s.speed=closing?16:i>=6?18:10
      s.vx=s.speed*Math.sin(s.heading)
      s.vz=-s.speed*Math.cos(s.heading)
      t.update(dt,s)
      if(i===0)assert.equal(a.route!.merge?.side,closing?undefined:1)
      assert.ok(!a.braking&&a.speed>=10,'the taxi behind cannot slow the leader')
      assert.ok(separation(a,s)>1)
      s.x+=s.vx*dt;s.z+=s.vz*dt
    }
    if(!closing)assert.equal(a.route!.line[a.route!.current+1].lane,0)
  }
})

test('a minority speed and take a passing gap without being prompted',()=>{
  const n=Array.from({length:200},(_,i)=>driverFor(i+1,0)).filter(d=>d.bold).length
  assert.ok(n>65&&n<100)
  const a=car(6,0,11),slow=car(2,0,7,tesle,23)
  slow.pace=.53
  const t=scene(a,slow),s=behind(a)
  let passing=false
  for(let i=0;i<195;i++){
    t.update(dt,s)
    if(a.indicator===-1)passing=true
    assert.ok(separation(a,slow)>0)
  }
  assert.ok(passing)
  assert.ok(a.speed>tesle.road.limit/3.6)
  assert.ok((a.x-slow.x)*Math.sin(a.heading)-(a.z-slow.z)*Math.cos(a.heading)>5)
})

test('only an impatient driver jumps the Nemanjina red light, and only with a clear junction',()=>{
  for(const mode of ['clear','ordinary','pedestrian','cross traffic','early red']){
    const a=car(mode==='ordinary'?1:6,1,0,nemanjina),r=a.route!,q=r.line[1]
    const start=q.d-q.clearance-fleetDimensions[a.type].length*.5-.34-.4
    r.s=start
    r.place(a,0)
    const s=behind(a,9),t=scene(a)
    t.clock=mode==='early red'?9:14.69
    const people:Pedestrian[]=mode==='pedestrian'?[{x:q.x,y:q.y,z:q.z,crossing:true,pace:1.3,heading:q.bearing+Math.PI/2}]:[]
    if(mode==='cross traffic')Object.assign(s,{x:q.x+7,z:q.z+1,y:q.y,heading:q.bearing+Math.PI/2})
    for(let i=0;i<36;i++)t.update(dt,s,true,people,i===0?horn:undefined)
    assert.equal(lightPhase(t.clock,q.bearing),'red')
    assert.ok(mode==='clear'?r.s>start+1.8:r.s===start,mode)
  }
})

test('an impatient driver protests a close cut-in with one horn and a double flash',()=>{
  for(const lane of [0,1]){
    const a=car(6,1,13)
    a.driver!.bold=true
    const q=car(2,lane,5,tesle,9.4)
    const s={x:q.x,y:q.y,z:q.z,speed:5,heading:q.heading,vx:q.vx,vz:q.vz} as VehicleState
    const t=scene(a)
    let pulses=0,horns=0,lit=false
    for(let i=0;i<68;i++){
      const reply=t.update(dt,s,true)
      if(reply?.kind==='retort'){horns++;assert.equal(reply.id,a.id)}
      if(a.warning&&!lit)pulses++
      lit=!!a.warning
      s.x+=s.vx*dt;s.z+=s.vz*dt
    }
    assert.equal(horns,lane===1?1:0)
    assert.equal(pulses,lane===1?2:0)
    assert.ok(!lit)
  }
})

test('a double flash moves even the drivers who refuse the horn on Jurija Gagarina',()=>{
  const segment=roads.byId.get(188128385)!.segments[1]
  for(let id=1;id<=48;id++){
    const a=car(id,2,10,segment),t=scene(a),s=behind(a,49)
    const {x,z,heading}=a
    const reply=tap(t,s,flash)
    assert.equal(reply?.kind,'right','driver '+id)
    assert.equal(a.indicator,1)
    for(let i=0;i<86;i++){
      Object.assign(s,behind(a,16))
      t.update(dt,s,true,[],i===15?flash:undefined)
    }
    const lateral=(a.x-x)*Math.cos(heading)+(a.z-z)*Math.sin(heading)
    assert.ok(lateral>2.9&&lateral<3.5,'id '+id+' lateral '+lateral+' lane '+a.route!.lane)
  }
  const a=car(3),t=scene(a),s=behind(a)
  assert.equal(tap(t,s,horn)?.kind,'retort')
  assert.equal(tap(t,s,flash)?.kind,'right')
})

test('a driver waits for a blocked lane to open after a single double flash',()=>{
  const a=car(3),other=car(5,0),t=scene(a,other),s=behind(a)
  assert.equal(tap(t,s,flash)?.kind,'go')
  assert.equal(!!a.route!.merge,false)
  t.cars=[a]
  for(let j=0;j<15;j++)t.update(dt,s)
  assert.equal(a.route!.merge?.side,1)
})

test('on a two-way street drivers and couriers ease toward the kerb, then straighten',()=>{
  const segment=roads.byId.get(111656899)!.segments[18]
  for(const type of [0,BICYCLE,SCOOTER]){
    const a=car(9,0,5,segment,0,type),t=scene(a),s=behind(a)
    const {x,z,heading}=a
    const offset=()=>(a.x-x)*Math.cos(heading)+(a.z-z)*Math.sin(heading)
    assert.equal(tap(t,s,flash)?.kind,'go')
    let max=0
    const finish=a.route!.s+27
    for(let j=0;j<230&&a.route!.s<finish;j++){
      t.update(dt,s)
      max=Math.max(offset(),max)
      assert.ok(offset()>-.05&&offset()<.75,`${type} t=${j} offset=${offset()} d=${a.route!.s}`)
    }
    assert.ok(max>.16&&Math.abs(offset())<.05,'type '+type+' moved '+max+' final '+offset())
  }
})

test('the kerb manoeuvre keeps clear of a parked vehicle even when its engine is off',()=>{
  const segment=roads.byId.get(111656899)!.segments[18]
  const a=car(23,0,5,segment),parked=car(21,0,0,segment,10)
  parked.parked=true
  parked.route=null
  parked.x+=Math.cos(a.heading)*2.06
  parked.z+=Math.sin(a.heading)*2.06
  const t=scene(a,parked)
  tap(t,behind(a),flash)
  assert.equal(a.route!['tuck'],undefined)
  for(let j=0;j<28;j++){
    t.update(dt,behind(a))
    assert.ok(separation(a,parked)>.12)
  }
})

test('a driver pulls up after a hard knock, then drives on, while a car spun across the street stays',()=>{
  const hit=(spin:number)=>{
    const a=car(41,1,8),t=scene(a)
    t.city={obstacles:()=>[],cover:()=>undefined} as unknown as City
    const taxi={...behind(a,60),y:a.y+40} as VehicleState
    const ahead=[Math.sin(a.heading),-Math.cos(a.heading)]
    t.impacts([{id:a.id,impulse:4000,energy:.6,speed:5,vx:13*ahead[0]+.4,vz:13*ahead[1],spin} as never])
    assert.ok(a.crashed&&!a.route)
    let stopped=-1,off=-1
    for(let i=0;i<30*40;i++){
      const before={...a}
      t.update(dt,taxi)
      if(stopped<0&&a.crashed&&Math.hypot(a.vx,a.vz)<.01)stopped=i
      if(off<0&&!a.crashed)off=i
      // Steering back never makes the car jump.
      const moved=Math.hypot(a.x-before.x,a.z-before.z)
      assert.ok(moved<dt*Math.max(13.5,Math.abs(a.speed))+.25,`jumped ${moved.toFixed(2)} m on tick ${i}, crashed ${before.crashed} to ${a.crashed}`)
    }
    return {a,stopped,off}
  }
  const calm=hit(0)
  assert.ok(calm.stopped>0&&calm.off-calm.stopped>=150,'the driver takes a moment first')
  assert.ok(calm.a.route&&calm.a.speed>3)
  const wreck=hit(4.5)
  assert.ok(wreck.a.crashed&&wreck.off<0&&wreck.a.speed===0)
})
