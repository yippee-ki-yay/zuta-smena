import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {fleetDimensions,type Fleet} from '../src/fleet'
import {random} from '../src/geo'
import {lightPhase} from '../src/pavement'
import type {VehicleState} from '../src/physics'
import {Course,Traffic,type Agent,type TrafficReply,type TrafficSignals} from '../src/traffic'
import {driverFor} from '../src/traffic/drivers'
import {separation,type Pedestrian} from '../src/yielding'
import {roads} from './roads'

const tesle=roads.byId.get(478280102)!.segments[1]
const nemanjina=roads.byId.get(355758665)!.segments[3]
const horn={horn:true,flash:false}
const flash={horn:false,flash:true}
const dt=1/30

function car(id:number,lane=1,speed=8,segment=tesle,offset=0){
  const route=new Course(roads,segment,.35,false,lane,random(id),false)
  const a:Agent={id,route,driver:driverFor(id,0),type:0,pace:.93,speed,target:speed,parked:false,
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
  const quiet=car(11)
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

test('a minority speed and take a passing gap without being prompted',()=>{
  const n=Array.from({length:200},(_,i)=>driverFor(i+1,0)).filter(d=>d.bold).length
  assert.ok(n>25&&n<60)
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

