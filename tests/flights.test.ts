import test from 'node:test'
import assert from 'node:assert/strict'
import {airfieldEdge} from '../src/airport/field'
import {count,cycle,flight,flightTime,interval,liftTime,lineUpTime} from '../src/airport/flights'

test('jets flare on arrival, lower the nose, rotate and retract the wheels after liftoff',()=>{
  assert.ok(flight(-12).height>30)
  assert.ok(flight(-1).height>0&&flight(-1).height<1)
  assert.ok(flight(0).pitch>flight(-4).pitch)
  assert.equal(flight(4).pitch,0)
  assert.equal(flight(lineUpTime).pitch,0)
  assert.ok(flight(liftTime).pitch>.08)
  assert.equal(flight(liftTime+1).gear,1)
  assert.ok(flight(liftTime+8).height>60)
  assert.equal(flight(liftTime+8).gear,0)
})

test('all three sets of wheels follow the paving from 12R via D6, A and B to 12L',()=>{
  for(let k=0;k<=liftTime*10;k++){
    const t=k/10,{x,z,yaw,height,gear}=flight(t),dx=Math.cos(yaw),dz=-Math.sin(yaw)
    assert.equal(height,0)
    assert.equal(gear,1)
    for(const [along,right] of [[0,3.65],[0,-3.65],[13,0]]){
      assert.ok(airfieldEdge(x+along*dx-right*dz,z+along*dz+right*dx)<=0,`off pavement at ${t}s`)
    }
    const next=flight(t+.1),v=10*Math.hypot(next.x-x,next.z-z)
    assert.ok(v<77&&v>9.8,`jump or stop at ${t}s`)
    if(t>=50&&t<lineUpTime-.1)assert.ok(v<10.2)
  }
})

test('jets clear the runway crossing before the next arrival',()=>{
  // The formation repeats at each headway, with different liveries.
  for(let t=0;t<interval;t+=.25){
    const jets=Array.from({length:count},(_,i)=>flight(flightTime(t,i)))
    for(const [i,a] of jets.entries())for(const b of jets.slice(i+1)){
      assert.ok(Math.hypot(a.x-b.x,a.z-b.z,a.height-b.height)>90,`conflict at ${t}s`)
    }
  }
  assert.equal(flightTime(cycle,0),flightTime(0,0))
})
