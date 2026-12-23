import assert from 'node:assert/strict'
import { test, type TestContext } from 'node:test'
import { createPhysics, type Transmission, type DriveInput } from '../src/physics'

async function rig(t:TestContext, mode:Transmission='manual'){
  const car=await createPhysics(()=>({y:0,surface:'road'}),()=>[])
  t.after(()=>car.dispose())
  car.reset(0,0,0,0)
  car.setTransmission(mode)
  function drive(seconds:number,override:Partial<DriveInput>={}){
    const input={throttle:0,steer:0,brake:0,handbrake:false,...override}
    for(let i=0;i<Math.round(seconds*120);i++)car.step(1/120,input)
  }
  return {car,s:car.state,drive}
}

test('a four-speed Yugo stays in gear at the limiter and loses revs on each upshift',async t=>{
  const {s,car,drive}=await rig(t)
  drive(10,{throttle:1})
  assert.equal(s.gear,1)
  assert.ok(s.speed*3.6>46&&s.speed*3.6<50)
  for(const gear of [2,3,4] as const){
    const rpm=s.rpm
    assert.equal(car.shift(gear),'')
    assert.ok(s.shifting)
    assert.equal(s.clutch,1)
    drive(.6,{throttle:1})
    assert.equal(s.gear,gear)
    assert.equal(s.shifting,false)
    assert.ok(s.rpm<rpm-650)
    drive(8,{throttle:1})
  }
  assert.ok(s.speed*3.6>108)
  assert.match(car.shift(1),/fast/)
  assert.match(car.shift(-1),/Stop/)
  assert.equal(s.gear,4)
  drive(6,{brake:1})
  assert.ok(!s.stalled&&Math.abs(s.speed)<.01)
})

test('manual brake cannot engage reverse and neutral is disconnected',async t=>{
  const {car,s,drive}=await rig(t)
  drive(3,{brake:1})
  assert.equal(s.gear,1)
  assert.equal(car.shift(0),'')
  drive(3,{throttle:1})
  assert.ok(s.rpm>5400&&Math.abs(s.speed)<.01)
  assert.equal(s.gear,0)
  assert.equal(car.shift(-1),'')
  drive(2,{throttle:1})
  assert.ok(s.speed< -1)
  assert.match(car.shift(1),/Stop/)
  car.setTransmission('auto')
  assert.equal(s.gear,-1)
  drive(4,{throttle:1})
  assert.ok(s.speed>0)
})

test('unassisted clutch requires a pedal, stalls with excess load, and restarts in neutral',async t=>{
  const {car,s,drive}=await rig(t,'clutch')
  assert.equal(s.gear,0)
  assert.match(car.shift(1),/clutch/)
  assert.equal(car.shift(1,1),'')
  drive(.2,{clutch:1})
  drive(1)
  assert.ok(s.stalled&&s.rpm===0)
  assert.match(car.start(),/clutch/)
  car.shift(0,1)
  assert.equal(car.start(),'')
  drive(.4)
  assert.ok(!s.stalled&&s.rpm>750)
  car.shift(1,1)
  drive(.22,{clutch:1,throttle:.4})
  drive(3,{throttle:1})
  assert.ok(!s.stalled&&s.speed>4)
  drive(2,{clutch:1,brake:1})
  assert.ok(!s.stalled&&Math.abs(s.speed)<.05)
  drive(1,{brake:1})
  assert.ok(s.stalled)
  assert.equal(car.start(1),'')
  assert.equal(s.stalled,false)
  car.reset(0,0,0,0)
  assert.equal(s.transmission,'clutch')
  assert.equal(s.gear,0)
})
