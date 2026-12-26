import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {Traffic} from '../src/traffic'
import type {Fleet} from '../src/fleet'
import type {City} from '../src/city'
import type {VehicleState} from '../src/physics'

// Two one-way halves of a street share a point on the map where they join.
// Drivers from both sides used to drift onto it and stop nose to nose for good.
const places:[string,number,number][]=[
  ['Terazije',150,-150],
  ['Kneza Miloša',-539,1131],
  ['Dimitrija Tucovića',1806,310],
  ['27. marta',1080,-170],
  ['Cvijićeva',1687,116]
]
for(const [name,x,z] of places)test(`traffic from both sides gets past on ${name}`,()=>{
  const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,{cover:()=>undefined} as unknown as City)
  traffic.density=1
  // Watch from above, so the taxi itself holds nobody up.
  const taxi={x,z,y:roads.land.at(x,z)+40,vx:0,vz:0,speed:0,heading:0} as unknown as VehicleState
  let moved=0
  for(let i=0;i<240*20;i++){
    traffic.update(.05,taxi)
    if(i%20)continue
    for(const a of traffic.cars){
      if(a.parked)continue
      moved=Math.max(moved,a.speed)
      assert.ok(a.stuck<60,`#${a.id} has waited a minute at ${a.x.toFixed()},${a.z.toFixed()}`)
    }
  }
  assert.ok(moved>5)
})
