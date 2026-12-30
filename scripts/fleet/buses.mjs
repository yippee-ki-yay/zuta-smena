// Run every direction from its first road to the end at 20 Hz on the
// shipped traffic graph, with real signals and an observer above the bus.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadRoads} from '../roads.mjs'
import {Course,Traffic} from '../../src/traffic.ts'
import {busNetwork,BusTrip} from '../../src/traffic/buses.ts'

const routes=JSON.parse(readFileSync('src/traffic/bus-routes.json'))
const roads=loadRoads(),network=busNetwork(roads)
const services=new Map()
for(const starts of network.values())for(const {board,steps} of starts)services.set(board,steps)
assert.equal(services.size,routes.length)
let calls=0,metres=0
for(const [board,{ref,to,stops}] of routes.entries()){
  const steps=services.get(board),{seg,rev}=steps[0]
  const trip=new BusTrip({board,steps,index:0})
  const traffic=new Traffic(roads,{update(){}},{cover:()=>undefined})
  const route=new Course(roads,seg,rev?1:0,rev,0,()=>{throw Error('unscheduled turn')},true,4,undefined,trip)
  const bus={route,id:1,type:4,pace:1,speed:0,spin:0,stuck:0,heading:0}
  traffic.density=0
  traffic.cars=[bus]
  route.place(bus,0)
  let dwell=0,count=0
  while(traffic.cars.length){
    const player={x:bus.x,y:bus.y+40,z:bus.z,speed:0,vx:0,vz:0,heading:0}
    traffic.update(.05,player)
    assert.ok(Number.isFinite(bus.x+bus.z+bus.y+bus.speed+bus.heading))
    assert.ok(traffic.clock<7200&&bus.stuck<60,ref+' '+to+' stalled on '+route.line[route.current+1].path.seg.road.id)
    if(trip.stopping){
      if(!dwell)dwell=traffic.clock
      assert.ok(bus.speed<.1&&Math.abs(trip.gap(route.s))<.5&&bus.stuck===0)
    }else if(dwell){
      assert.ok(Math.abs(traffic.clock-dwell-7)<.11)
      count++
      dwell=0
    }
  }
  assert.ok(route.dead&&route.remaining<1)
  assert.equal(count,stops.length,ref+' '+to)
  calls+=count
  metres+=route.s
  console.log(ref,to,count,'stops',Math.round(route.s),'m')
}
console.log(services.size,'directions',calls,'stops',Math.round(metres/100)/10,'km')
