// Check mapped courier coverage independently of the hand-placed opening.
// A parked Yugo is the observer at each real pickup. The traffic planner
// and tram network advance normally. This does not load graphics or shops.
import { loadRoads } from '../roads.mjs'
import { stops } from '../../src/taxi/stops.ts'
import { BICYCLE, SCOOTER, courier } from '../../src/traffic/kinds.ts'
import { Traffic } from '../../src/traffic.ts'
import { TramNetwork } from '../../src/trams/network.ts'
import { TramService } from '../../src/trams/service.ts'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const roads = loadRoads()
const rail = new TramNetwork(roads, JSON.parse(gunzipSync(readFileSync('public/trams/network.bg'))))
const trams = new TramService(rail)
roads.railAt = trams.containsRail = (...args) => rail.near(...args)
const traffic = new Traffic(roads, { update() {} }, { trams, cover: () => undefined, obstacles: () => [] })
const seconds = Number(process.argv[2] ?? 12),
  frequency = 20
assert.ok(seconds > 0 && Number.isFinite(seconds))
const log = []
for (const { id, x, z, heading, district } of stops) {
  const taxi = { x, z, heading, y: roads.land.at(x, z), speed: 0, vx: 0, vz: 0, width: 1.56, length: 3.49 }
  traffic.reset(taxi)
  trams.reset(taxi, traffic.cars, 1)
  const types = [BICYCLE, SCOOTER]
  const seen = [new Set(), new Set()],
    travelled = [0, 0],
    nearest = [Infinity, Infinity]
  const checked = [new WeakSet(), new WeakSet()]
  for (let i = 0; i < seconds * frequency; i++) {
    traffic.update(1 / frequency, taxi, true)
    trams.update(1 / frequency, taxi, traffic.cars, traffic.clock)
    for (const a of traffic.cars) {
      if (!courier(a.type) || a.parked) continue
      const slot = types.indexOf(a.type)
      const d = Math.hypot(a.x - x, a.z - z)
      assert.ok(Number.isFinite(d + a.y + a.roll + a.heading + a.pitch + a.spin))
      assert.ok(a.speed <= (slot ? 12.65 : 6.14) + 1e-5 && a.speed >= 0)
      assert.ok(!a.driver && a.route)
      for (const {
        path: { seg },
      } of a.route.line) {
        if (checked[slot].has(seg)) continue
        checked[slot].add(seg)
        const road = seg.road
        assert.ok(!seg.elevated && !road.tunnel && road.idx < 10 && road.limit <= (slot ? 70 : 55))
        if (slot === 0) assert.ok(!(road.bits & 8) || road.lanes < 4)
      }
      nearest[slot] = Math.min(d, nearest[slot])
      seen[slot].add(a.id)
      travelled[slot] += a.speed / frequency
    }
  }
  log.push({
    id,
    district,
    seen: seen.map(m => m.size),
    metres: travelled.map(Math.round),
    near: nearest.map(Math.round),
  })
}
for (const district of new Set(log.map(a => a.district))) {
  const sample = log.filter(a => a.district === district)
  const coverage = sample.filter(a => a.seen.every(Boolean)).length
  const moved = sample.filter(a => a.metres.every(v => v > 1)).length
  console.log(district, sample.length, 'stops, both services present at', coverage, 'and moving at', moved)
}
const missing = log.filter(a => !a.seen.every(Boolean))
const idle = log.filter(a => !a.metres.every(v => v > 1))
console.log({
  stops: log.length,
  seconds,
  absent: missing.map(a => a.id),
  idle: idle.map(a => a.id),
  paths: log.reduce((s, a) => s + a.seen[0] + a.seen[1], 0),
})
assert.deepEqual(missing, [], 'Check route availability near pickup points')
if (seconds >= 20) assert.deepEqual(idle, [], 'One delivery service never moved near a pickup point')
