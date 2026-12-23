import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { City } from '../src/city'
import type { Fleet } from '../src/fleet'
import { random } from '../src/geo'
import type { VehicleState } from '../src/physics'
import { Course, Traffic, type Agent } from '../src/traffic'
import { separation } from '../src/yielding'
import { roads } from './roads'

// Distances from each vehicle centre to the common junction vertex.
function driver(id: number, type: number, direction: 'north'|'south'|'side', metres: number, speed: number) {
  const side = direction === 'side', rev = direction === 'south'
  const road = roads.byId.get(side ? 545260385 : 23115215)!
  const route = new Course(roads, road.segments[side ? 4 : rev ? 12 : 7], .5, rev, 0, random(2), false)
  const at = route.line.find(p => p.path.seg.i === (side ? 5 : rev ? 10 : 9))!.d
  const car: Agent = { id, type, speed, route, pace: side ? .7464 : rev ? .91 : .92,
    x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, spin: 0, vx: 0, vz: 0, omega: 0,
    color: '#fff', parked: false, braking: false, crashed: false, target: 0, stuck: 0 }
  route.s = at-metres
  route.place(car,0)
  return { car, remaining: () => at-route.s }
}

test('the recorded Gospodar Jovanova queue leaves no safe gap for either driver to advance', () => {
  const a = driver(840,5,'north',3.19,0), b = driver(916,3,'side',4.68,0)
  assert.ok(Math.hypot(a.car.x-227.82,a.car.z+1076.85) < .02)
  assert.ok(Math.hypot(b.car.x-232.60,b.car.z+1077.10) < .02)
  assert.ok(separation(a.car,b.car) > .19)
  assert.ok(separation(driver(840,5,'north',2.94,0).car,b.car) < 0)
  assert.ok(separation(a.car,driver(916,3,'side',2.68,0).car) < .05)
})

function drive(hz: number, reversed: boolean, committed: boolean) {
  const side = driver(reversed ? 840 : 916,3,'side',committed ? 6 : 17,committed ? 5.5 : 6)
  const north = driver(reversed ? 916 : 840,5,'north',committed ? 18 : 28,committed ? 6 : 7.6)
  const drivers = [north,side]
  if(!committed) drivers.push(driver(977,6,'south',12,5.4))
  const traffic = new Traffic(roads, { update() {} } as unknown as Fleet, {} as City)
  traffic.clock = 414
  traffic.density = 0
  traffic.cars = drivers.map(p => p.car)
  if(reversed) traffic.cars.reverse()
  const x = 245, z = -1110
  const player = { x, z, y: roads.land.at(x,z), vx: 0, vz: 0, speed: 0, heading: 0 } as VehicleState
  for(let tick = 0; tick < 14*hz; tick++) {
    traffic.update(1/hz,player)
    assert.equal(traffic.cars.length, drivers.length)
    for(const other of drivers) if(other !== side) assert.ok(separation(side.car,other.car) > .45)
    if(committed && side.remaining() > 0) assert.ok(north.remaining() > 0)
    if(!committed && north.remaining() > 0) assert.ok(side.remaining() > 0)
    if(drivers.every(d => d.remaining() < -13)) return
  }
  assert.fail('all through movements should clear the intersection')
}

test('the narrow side street yields across both Dobračina lanes except when already committed', () => {
  for(const hz of [20,30,60]) for(const reversed of [false,true]) {
    drive(hz,reversed,false)
    drive(hz,reversed,true)
  }
})
