import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { City } from '../src/city'
import type { Fleet } from '../src/fleet'
import { angle, random } from '../src/geo'
import { routeBetween } from '../src/navigation'
import { stops } from '../src/taxi/stops'
import type { VehicleState } from '../src/physics'
import { Course, Traffic, type Agent } from '../src/traffic'
import { separation } from '../src/yielding'
import { roads } from './roads'

function route(road: number, lane: number, seed: number, bus = false) {
  return new Course(roads, roads.byId.get(road)!.segments.at(-1)!, .5, false, lane, random(seed), bus)
}

function approach(r: Course, exit: number, id: number, type: number, pace: number) {
  const index = r.line.findIndex(q => q.path.seg.road.id === exit) - 1
  assert.ok(index > 0)
  const at = r.line[index].d
  const car: Agent = { id, type, pace, route: r, color: '#fff', speed: 0, target: 0, stuck: 0,
    x: 0, y: 0, z: 0, vx: 0, vz: 0, omega: 0, spin: 0, pitch: 0, roll: 0, heading: 0,
    parked: false, braking: false, crashed: false }
  return { car, distance: () => at-r.s, place(metresBefore: number) {
    r.s = at-metresBefore
    r.current = 0
    r.place(car, 0)
    return car
  } }
}

function crossing() {
  return {
    van: approach(route(1426682761, 3, 2), 23078542, 165, 6, .9405),
    taxi: approach(route(23786175, 1, 1), 676885138, 173, 3, .7317),
  }
}

function junction(clock: number, cars: Agent[], x = 123, z = -313) {
  const traffic = new Traffic(roads, { update() {} } as unknown as Fleet, {} as City)
  traffic.density = 0 // Only the participants, no random refills.
  traffic.clock = clock
  traffic.cars = cars
  const player = { x, z, y: roads.land.at(x, z), vx: 0, vz: 0, speed: 0, heading: 0 } as VehicleState
  return (hz: number) => {
    traffic.update(1/hz, player)
    assert.equal(traffic.cars.length, cars.length)
  }
}

test('the captured Terazije queue cannot be unlocked by edging either car forward', () => {
  const { van, taxi } = crossing()
  const a = van.place(-1.1), b = taxi.place(1.94)
  assert.ok(Math.hypot(a.x-102.90, a.z+282.37) < .02)
  assert.ok(Math.hypot(b.x-107.51, b.z+278.10) < .02)
  assert.ok(separation(a, b) > 1.2)
  assert.ok(separation(van.place(-2.35), b) < .15)
  assert.ok(separation(van.place(-1.1), taxi.place(.69)) < .15)
})

function drive(hz: number, reversed: boolean, amber: boolean) {
  const { van, taxi } = crossing()
  // Distances to each carriageway's signal at 95.6 s in the resumed
  // journey. Also test two moving cars arriving just before amber.
  const a = van.place(amber ? 28 : 6.9177)
  const b = taxi.place(amber ? 32 : 9.6853)
  if (amber) a.speed = b.speed = 10
  else a.stuck = b.stuck = 14.2
  const step = junction(amber ? 108 : 95.6, reversed ? [b, a] : [a, b])
  for (let frame = 0; frame < hz*24; frame++) {
    step(hz)
    assert.ok(separation(a,b) > .45)
    if (taxi.distance() > -7) assert.ok(van.distance() > 0, 'leave the opposing lane open')
    if (Math.max(van.distance(), taxi.distance()) < -15) return
  }
  assert.fail('both vehicles should clear the junction on the first available phases')
}

test('the van waits clear of the opposing lane at the second red on Trg Nikole Pašića', () => {
  for (const hz of [20,30,60]) for (const reversed of [false,true]) drive(hz, reversed, false)
})

test('a car still crossing at the phase change clears before a waiting left turn launches', () => {
  for (const hz of [20,30,60]) for (const reversed of [false,true]) drive(hz, reversed, true)
})

test('the paired Terazije left arrows stay in separate lanes and only the inner one makes a U-turn', () => {
  const exits = new Set<number>()
  for (let seed = 1; seed <= 64; seed++) {
    const outer = route(1426682761, 2, seed), inner = route(1426682761, 3, seed)
    assert.equal(outer.line[2].lane, 0)
    assert.equal(inner.line[2].lane, 1)
    assert.equal(outer.line[3].path.seg.road.id, 768501209)
    exits.add(inner.line[3].path.seg.road.id)
  }
  assert.deepEqual(exits, new Set([768501209,676885138]))
})

test('a right turn from Trg Nikole Pašića goes first unless the U-turn is already committed', () => {
  for (const committed of [false,true]) for (const hz of [30,60]) {
    const u = approach(route(1426682761, 3, 1), 676885138, 312, 3, .86)
    const street = roads.byId.get(768501209)!.segments[2]
    const right = approach(new Course(roads, street, .5, true, 1, random(1), false), 676885138, 590, 7, .86)
    const a = u.place(committed ? 6.8 : 8.705), b = right.place(committed ? 18 : 7.03)
    if (committed) { a.speed = 2.3; b.speed = 7 }
    const step = junction(committed ? 115 : 109, [a,b])
    let first = 0
    for (let i = 0; i < 18*hz; i++) {
      step(hz)
      assert.ok(separation(a,b) > .5)
      if (!first && Math.min(u.distance(),right.distance()) < 0) first = u.distance() < 0 ? a.id : b.id
      if (Math.max(u.distance(),right.distance()) < -14) break
    }
    assert.equal(first, committed ? a.id : b.id)
    assert.ok(Math.max(u.distance(),right.distance()) < -14)
  }
})

test('the inside Trg Nikole Pašića stop bar leaves the outside northbound lane clear', () => {
  const square = roads.byId.get(768501209)!.segments[2]
  const right = approach(new Course(roads, square, .5, true, 1, random(1), false), 676885138, 17, 1, .85)
  const north = approach(route(23786175, 0, 1), 676885138, 94, 2, .8)
  const a = right.place(17), b = north.place(11.1)
  const step = junction(94, [a,b])
  for (let i = 0; i < 14*30; i++) {
    step(30)
    assert.ok(separation(a,b) > .55)
    if (north.distance() < -15) break
  }
  assert.ok(right.distance() > 9, 'the right-turn queue must stay behind the stop line')
  assert.ok(north.distance() < -15)
})

test('the Terazije island through arrows lead off the ring even where the exit bends more than the arc', () => {
  for (const [approach, arc, exit] of [[1426682760,1426682763,721794451], [1493473449,1426682764,453603986]]) {
    const inner = new Set<number>()
    for (let seed = 1; seed <= 64; seed++) {
      const choice = (lane: number) => {
        const r = route(approach, lane, seed)
        const i = r.line.findIndex(q => q.path.seg.road.id === arc && q.path.seg === q.path.seg.road.segments.at(-1))
        assert.ok(i > 0)
        return r.line[i+1].path.seg.road.id
      }
      assert.equal(choice(0), exit)
      inner.add(choice(1))
    }
    assert.deepEqual(inner, new Set([exit, arc === 1426682763 ? 1426682762 : 23168082]))
  }
})

test('a 12 m city bus can finish the north exit beside the stationary taxi', () => {
  const bus = approach(route(1429470716, 1, 2, true), 721794451, 596, 4, .92)
  const x = 69.543, z = -391.947
  const player = { x, z, y: roads.land.at(x,z), heading: -.383 }
  for (let d = 1.07; d < 14; d += .1) {
    assert.ok(separation(bus.place(-d), player) > .4, 'leave space for the trailing corner')
  }
})

test('a bus at the oblique northbound red leaves room for the outer left turn across Terazije', () => {
  for (const hz of [20,30,60]) {
    const bus = approach(route(23786175, 0, 1, true), 676885138, 529, 4, .86)
    const van = approach(route(1426682761, 2, 1), 23078542, 165, 6, .94)
    const stopped = bus.place(26)
    stopped.speed = 8
    const step = junction(112, [stopped])
    for (let i = 0; i < 5*hz; i++) step(hz)
    assert.equal(stopped.speed, 0)
    for (let d = 0; d < 25; d += .125) assert.ok(separation(van.place(-d),stopped) > .45)
  }
})

test('the northern Trg republike exit separates two opposing inner lanes at their shared node', () => {
  const depart = new Course(roads, roads.byId.get(1422573868)!.segments[0], .5, false, 1, random(1), false)
  const arrive = new Course(roads, roads.byId.get(619005682)!.segments[0], .5, false, 1, random(1), false)
  const leaving = approach(depart, 619005682, 763, 6, .86)
  const entering = approach(arrive, 1463564507, 878, 6, .86)
  const line = Array.from({length: 105}, (_,i) => ({ ...leaving.place(12-i*.25) }))
  for (let d = 12; d > -14; d -= .25) {
    const other = entering.place(d)
    for (const sample of line) assert.ok(separation(sample,other) > .28)
  }
})

// Two Kolarčeva lanes and a circulating vehicle can form a three-way
// blockage even if every pair would negotiate the merge on their own.
function merge(hz: number, reversed: boolean, ringType: number, committed: boolean) {
  const driver = (id: number, type: number, lane: number, metres: number, speed: number, ring=false) => {
    const start = roads.byId.get(ring ? 1463564507 : 752824507)!.segments[0]
    const path = new Course(roads, start, 0, false, lane, random(ring ? 15 : 1), type === 4)
    const a = approach(path, 1463564506, id, type, .91)
    a.car.speed = speed
    a.place(metres)
    return a
  }
  const bus = driver(553,4,0,committed ? 11 : 20,committed ? 4.5 : 8)
  const inside = driver(598,0,1,committed ? 9 : 20,committed ? 5 : 8)
  const ring = driver(491,ringType,0,committed ? 14 : 20,1.5,true)
  const arrivals = [bus,inside,ring]
  const cars = arrivals.map(d => d.car)
  const step = junction(510.65, reversed ? cars.reverse() : cars, 100, -620)
  let first
  for(let i = 0; i < hz*22; i++) {
    step(hz)
    first ??= arrivals.find(d => d.distance() < 0)
    for(const [a,b] of [[bus,inside],[inside,ring],[ring,bus]]) assert.ok(separation(a.car,b.car) > .3)
    if(arrivals.every(d => d.distance() < -13)) {
      assert.equal(first?.car.id, committed ? inside.car.id : ring.car.id)
      return
    }
  }
  assert.fail('all three vehicles should finish the turn')
}

test('a slow car, van or bus accelerating on Trg republike gets priority over both approaching lanes', () => {
  for (const hz of [20,30,60]) for (const reversed of [false,true]) {
    for (const type of [2,6,4]) merge(hz,reversed,type,false)
  }
})

test('if an inner-lane car can no longer stop, it clears the crossing before either bus turns', () => {
  for (const hz of [20,30,60]) for (const reversed of [false,true]) merge(hz,reversed,4,true)
})

test('the pilot takes the signed U-turn lane and would still yield if caught outside it', async () => {
  const { Chauffeur } = await import(new URL('../scripts/taxi/pilot.mjs', import.meta.url).href)
  const start = stops.find(p => p.id === 'skupstina')!
  const target = { ...stops.find(p => p.id === 'dvor')!, curb: true, detail: '' }
  const plan = routeBetween(roads, { ...start, y: roads.land.at(start.x,start.z) }, target)!
  const entry = plan.legs.findIndex(l => l.seg.road.id === 1426682760)
  assert.ok(entry > 0)

  // Actual stopped positions from the ride to Stari dvor. Moving forward
  // from the outside lane here would cut across the other driver's bonnet.
  const y = roads.land.at(68.789,-392.743)
  const state = { x: 68.789, z: -392.743, heading: -.594, speed: 0, steer: -.234, y }
  const other = { x: 65.43, z: -395.45, heading: -.31, vx: 0, vz: 0, width: 1.81, length: 4.66, y }
  const traffic = { clock: 237.28, colliders(_x:number, _z:number, _r:number, out:unknown[]) { out.push(other) } }
  const taxi = { active: true, target, rides: { route: plan } }
  const pilot = new Chauffeur({ state, taxi, traffic, trams: { colliders() {} }, people: { crossingUsers: [] } }, { speed: 10 })
  pilot.pedals(1/30)
  for (const i of [entry,entry+1]) {
    const l = plan.legs[i], p = pilot.track.points[i+1]
    const offset = (p.x-l.end.x)*Math.cos(angle(l))+(p.z-l.end.z)*Math.sin(angle(l))
    assert.ok(offset < -1, 'be in the inner lane before reaching the circle and stay there')
  }
  pilot.track.current = entry+1
  const input = pilot.pedals(1/30)
  assert.equal(pilot.report, 'yield')
  assert.ok(input.brake > .5 && input.throttle === 0)
})
