import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import type {Fleet} from '../src/fleet'
import {random} from '../src/geo'
import type {VehicleState} from '../src/physics'
import {type Agent,Course,Traffic} from '../src/traffic'
import {separation} from '../src/yielding'
import {roads} from './roads'

// Distances are measured along each smoothed route to the first vertex
// shared by Kolarčeva and the two lanes around Trg republike.
function driver(id:number,type:number,lane:number,toEntry:number,speed:number,
  direction:'enter'|'continue'|'exit'='enter'){
  const start=roads.byId.get(direction==='enter'?752824507:1463564507)!.segments[0]
  const route=new Course(roads,start,0,false,lane,random(direction==='continue'?15:1),type===4)
  const next=direction==='exit'?752824507:1463564506
  return approach(route,next,id,type,toEntry,speed)
}

function approach(route:Course,next:number,id:number,type:number,toEntry:number,speed:number){
  const entry=route.line.findIndex(p=>p.path.seg.road.id===next)-1
  assert.ok(entry>0)
  const marker=route.line[entry].d
  const car:Agent={id,type,route,pace:id===848?.89:.91,speed,
    x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,braking:false,color:'#fff',
    vx:0,vz:0,omega:0,stuck:0,crashed:false,target:0,parked:false}
  route.s=marker-toEntry
  route.place(car,0)
  return {car,remaining:()=>marker-route.s}
}

// Sample independent distances so the test also covers staggered arrivals.
function sweep(car:Agent){
  const route=car.route!
  return Array.from({length:89},()=>{
    route.place(car,0)
    route.s+=.25
    const {x,y,z,heading,type}=car
    return {x,y,z,heading,type}
  })
}

test('Kolarčeva bus tail and inner lane car have conflicting sweeps at the queue location',()=>{
  // The positions and headings at 510.65 s are reproducible from the
  // map. Neither driver can just advance through the other at this point.
  const bus=driver(821,4,0,3.89,0).car,estate=driver(848,5,1,14.75,0).car
  assert.ok(Math.hypot(bus.x-76.14,bus.z+649.19)<.02)
  assert.ok(Math.hypot(estate.x-69,estate.z+647.35)<.02)
  const gap=separation(bus,estate)
  assert.ok(gap>0&&gap<.03)
  assert.ok(separation(driver(821,4,0,3.64,0).car,estate)<0)
  assert.ok(separation(bus,driver(848,5,1,11.75,0).car)<0)
})

type Arrival=[metresToEntry:number,speed:number]
function drive(busStart:Arrival,carStart:Arrival,reversed:boolean,hz:number,taxiMetres=-.36){
  const bus=driver(821,4,0,...busStart),estate=driver(848,5,1,...carStart)
  const taxi=driver(953,3,0,taxiMetres,5,'continue')
  const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,{} as City)
  traffic.clock=510.65
  traffic.density=0 // Keep the three drivers and disable random refills.
  traffic.cars=[bus.car,estate.car,taxi.car]
  if(reversed)traffic.cars.reverse()
  const player={x:100,z:-620,y:roads.land.at(100,-620),speed:0,heading:0,vx:0,vz:0} as VehicleState
  let first=0
  for(let i=0;i<hz*22;i++){
    traffic.update(1/hz,player)
    assert.equal(traffic.cars.length,3)
    for(const [a,b] of [[bus,estate],[bus,taxi],[estate,taxi]]){
      assert.ok(separation(a.car,b.car)>.1,`conflict between ${a.car.id} and ${b.car.id}`)
    }
    if(!first&&Math.min(bus.remaining(),estate.remaining())<0){
      assert.ok(taxi.remaining()<0,'circulating taxi should pass the entrance first')
      first=bus.remaining()<0?821:848
    }
    if(Math.max(bus.remaining(),estate.remaining(),taxi.remaining())< -15)return first
  }
  assert.fail('vehicles did not clear the entry')
}

test('an estate car already committed to the inner lane can clear the bus',()=>{
  for(const reversed of [false,true]){
    assert.equal(drive([14,4.5],[24,7],reversed,30),848)
    assert.equal(drive([12,4.5],[22,7],reversed,60),848)
  }
})

test('an approaching car that has room to stop leaves space for the bus tail',()=>{
  for(const reversed of [false,true])assert.equal(drive([12,4.5],[21,0],reversed,30),821)
})

test('a taxi approaching from Trg republike clears the merge before the bus enters',()=>{
  for(const reversed of [false,true])assert.equal(drive([15,5],[22,0],reversed,30,12),821)
})

test('opposing inner lanes clear the Kolarčeva queue without nudging or removing a car',()=>{
  // The night drive stopped at 2,063 m with this pair facing each other.
  // Distances are from the driver's route to the common junction vertex.
  for(const hz of [30,60])for(const reversed of [false,true]){
    const entering=driver(789,2,1,6.07,0)
    const leaving=driver(764,1,1,-.17,0,'exit')
    const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,{} as City)
    traffic.clock=472.98
    traffic.density=0
    traffic.cars=[entering.car,leaving.car]
    if(reversed)traffic.cars.reverse()
    const x=53.35,z=-621.53
    const player={x,z,y:roads.land.at(x,z),speed:0,heading:.36,vx:0,vz:0} as VehicleState
    for(let i=0;i<8*hz;i++){
      traffic.update(1/hz,player)
      assert.equal(traffic.cars.length,2)
      assert.ok(separation(entering.car,leaving.car)>.3)
      if(Math.max(entering.remaining(),leaving.remaining())< -12)break
    }
    assert.ok(Math.max(entering.remaining(),leaving.remaining())< -12)
  }
})

test('Kolarčeva exits leave clearance for opposing vans and an adjacent bus',()=>{
  const leaving=sweep(driver(1,6,1,10,0,'exit').car)
  const entering=sweep(driver(2,6,1,10,0).car)
  const bus=sweep(driver(3,4,0,10,0,'exit').car)
  for(const other of [entering,bus])for(const a of leaving)
    for(const b of other)assert.ok(separation(a,b)>.28)
})

test('both Braće Jugovića left turns clear the taxi waiting at the Francuska signal',()=>{
  const start=roads.byId.get(676055081)!.segments[0]
  const turn=(lane:number,seed:number)=>{
    const route=new Course(roads,start,0,false,lane,random(seed),false)
    const {car}=approach(route,1157414120,lane,6,10,0)
    assert.equal(route.line[3].lane,lane-1)
    return sweep(car)
  }
  const inner=turn(2,1),outer=turn(1,13)
  // The automated driver stopped at this position with the light red.
  const x=146.364,z=-798.239,taxi={x,z,y:roads.land.at(x,z),heading:.846}
  for(const a of inner){
    assert.ok(separation(a,taxi)>.5)
    for(const b of outer)assert.ok(separation(a,b)>.5)
  }
})

test('a 12 m bus stays inside the queue at the Terazije island',()=>{
  const stop={x:71.557,z:-385.278,heading:-.322,y:roads.land.at(71.557,-385.278)}
  for(const seed of [1,2]){
    const route=new Course(roads,roads.byId.get(23168082)!.segments[0],.5,false,0,random(seed),true)
    const {car}=approach(route,1426682763,838,4,7,0)
    const gaps=sweep(car).map(point=>separation(point,stop))
    assert.ok(Math.min(...gaps)>.18,'swept clearance to the stopped Yugo')
    assert.equal(route.line.find(q=>q.path.seg.road.id===1426682763)!.lane,1)
  }
  const south=new Course(roads,roads.byId.get(1426682762)!.segments[0],.5,false,0,random(53),true)
  assert.equal(south.line.find(q=>q.path.seg.road.id===1426682765)!.lane,1)
})
