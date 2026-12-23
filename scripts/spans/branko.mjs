// node scripts/spans/branko.mjs
// Use the live browser vehicle and streamed scenery. Exclude random traffic.
// Measure overhead steelwork separately because it has no Rapier underside.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

async function probe() {
  const { city, roads, physics, traffic, go, props } = window.game
  const { Buckets, clamp, delta, onSeg, tileAt, random } = await import('/src/geo.ts')
  const { Course } = await import('/src/traffic.ts')
  const { obstacleGap } = await import('/src/yielding.ts')
  traffic.density = 0
  const x = -1061,
    z = -532
  if (!(await go(x, z, -0.14, false, roads.land.at(x, z), true))) throw Error('Failed to load the bridge')
  physics.setTransmission('auto')

  // Index the slab, haunched girders and fittings in world coordinates.
  const triangles = new Buckets(10)
  function indexMesh(mesh) {
    if (!mesh.isMesh) return
    const a = mesh.geometry.attributes.position.clone().applyMatrix4(mesh.matrixWorld).array
    const index = mesh.geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      const j = 3 * index[i],
        k = 3 * index[i + 1],
        l = 3 * index[i + 2]
      const x = a[j],
        y = a[j + 1],
        z = a[j + 2]
      const u = a[k] - x,
        v = a[k + 2] - z,
        p = a[l] - x,
        q = a[l + 2] - z,
        det = u * q - v * p
      if (Math.abs(det) < 1e-7) continue
      triangles.insert(
        { x, y, z, u, v, p, q, det, dy: a[k + 1] - y, dz: a[l + 1] - y },
        x + Math.min(0, u, p),
        z + Math.min(0, v, q),
        x + Math.max(0, u, p),
        z + Math.max(0, v, q)
      )
    }
  }
  for (const group of ['structure', 'fittings']) {
    const structure = city.scene.getObjectByName('Brankov most ' + group)
    structure.updateWorldMatrix(true, true)
    structure.traverse(indexMesh)
  }
  function headroom(x, y, z) {
    let min = Infinity
    for (const a of triangles.at(x, z)) {
      const u = ((x - a.x) * a.q - (z - a.z) * a.p) / a.det,
        v = ((z - a.z) * a.u - (x - a.x) * a.v) / a.det
      if (u >= 0 && v >= 0 && u + v <= 1) min = Math.min(min, a.y + a.dy * u + a.dz * v - y)
    }
    return min
  }

  // A three-lane ramp opens into four lanes on Pupina. Use the traffic
  // system's continuous path there, including the rear overhang of a bus.
  function trafficPath(id, lane, type, metres, target) {
    const q = roads.byId.get(id).segments[0]
    const route = new Course(roads, q, 0, false, lane, random(797), type === 4, type)
    const car = { type, speed: 12, heading: q.angle, spin: 0 }
    for (let i = 0; i < metres; i += 0.5) {
      if (route.remaining < 0.5) return 'traffic lane ended early'
      route.place(car, 0.5 / car.speed)
      const hit = city.obstacles(car.x, car.z, 6).find(c => obstacleGap(car, c) < 0)
      if (hit)
        return (
          (type === 4 ? 'bus' : 'sedan') +
          ' hit ' +
          hit.id +
          ' near ' +
          car.x.toFixed(1) +
          ', ' +
          car.z.toFixed(1)
        )
    }
    if (Math.hypot(target.x - car.x, target.z - car.z) > 4) return 'traffic missed the far ramp'
    return ''
  }
  const results = []
  function drive(name, ids, speed, lane = 0, start = 2, end = Infinity, above = false) {
    const parts = []
    let length = 0
    for (const id of ids) {
      const r = roads.byId.get(Math.abs(id)),
        rev = id < 0
      // Also test the exact centre of the two-lane Savamala branch.
      const off = lane === null ? 0 : (rev ? -1 : 1) * r.width * (0.5 - (lane + 0.5) / r.lanes)
      for (const s of rev ? [...r.segments].reverse() : r.segments) {
        parts.push({ s, rev, off, d: length })
        length += s.length
      }
    }
    end = Math.min(length - 2, end)
    const pose = (d, side = 0) => {
      const part = parts.find(p => p.d + p.s.length >= d) ?? parts.at(-1)
      const { s, rev, off } = part,
        t = clamp((d - part.d) / s.length),
        u = rev ? 1 - t : t
      const { x, z } = onSeg(s, u, off + side)
      const y = s.elevated ? roads.height(s, u) : roads.land.at(x, z)
      return { x, y, z, h: s.angle + (rev ? Math.PI : 0) }
    }
    let roof = Infinity,
      wrong = 0,
      deviation = 0,
      vertical = 0,
      d = start,
      failure = '',
      blocked
    for (let i = start; i <= end; i += 0.5)
      for (const side of [-0.68, 0, 0.68]) {
        const { x, y, z, h } = pose(i, side)
        if (!city.tiles.has(tileAt(x, z))) throw Error('Unloaded tile on ' + name)
        const ground = roads.ground(x, z, y)
        if (ground.surface !== 'road' || Math.abs(ground.y - y) > 0.16) wrong++
        if (!above) roof = Math.min(roof, headroom(x, y, z))
        if (!above && !side && !blocked) {
          // A normal civilian car uses the traffic system's own footprint.
          const sedan = { x, y: y + 0.025, z, heading: h, type: 0 }
          blocked = city.obstacles(x, z, 4).find(c => obstacleGap(sedan, c) < 0)
        }
      }
    const a = pose(start)
    physics.reset(a.x, a.y, a.z, a.h, speed)
    const car = physics.state
    let nextProps = start
    // Follow the lane with steering and pedal inputs only. Stop promptly on
    // any impact, loss of progress, slide off the road or jump between decks.
    for (let j = 0; d < end && j < Math.ceil((60 * (end - start)) / speed); j++) {
      if (d >= nextProps) {
        props.update(0, car)
        nextProps = d + 100
      }
      let best = Infinity
      for (let m = d - 0.35, limit = d + 1.3; m <= limit; m += 0.05) {
        const p = pose(m),
          error = Math.hypot(p.x - car.x, p.z - car.z)
        if (error < best) {
          d = m
          best = error
        }
      }
      deviation = Math.max(deviation, best)
      vertical = Math.max(vertical, Math.abs(car.y - pose(d).y))
      if (best > 1.65 || vertical > 0.45 || car.speed < speed * 0.45) {
        failure = 'off course'
        break
      }
      const aim = pose(d + clamp(car.speed * 0.53, 4, 9))
      const steer = clamp(delta(car.heading, Math.atan2(aim.x - car.x, car.z - aim.z)) * 1.55, -1, 1)
      physics.step(1 / 30, {
        throttle: clamp((speed - car.speed) * 0.47 + 0.15),
        brake: clamp((car.speed - speed - 1) * 0.3),
        steer,
        handbrake: false,
      })
      if (car.impacts.length) {
        failure = 'hit ' + car.impacts[0].id
        break
      }
    }
    if (!failure && d < end) failure = 'stuck'
    if (failure) failure += ' at ' + car.x.toFixed(1) + ', ' + car.z.toFixed(1)
    if (!above && (!Number.isFinite(roof) || roof < 3.3)) failure += ' bad overhead clearance'
    if (wrong) failure += ' wrong surface'
    if (blocked) failure += ' sedan blocked by ' + blocked.id
    if (above) {
      failure += trafficPath(ids[0], lane, 0, end, pose(end))
      if (!lane) failure += trafficPath(ids[0], lane, 4, end, pose(end))
    }
    results.push({
      name,
      lane: lane ?? 'centre',
      kmh: Math.round(speed * 3.6),
      metres: Math.round(d - start),
      roof: above ? '–' : roof.toFixed(2),
      wrong,
      deviation: deviation.toFixed(2),
      vertical: vertical.toFixed(2),
      failure,
    })
  }

  drive('Sajmište north', [26826001, 551970209], 13, 0, 12, 54)
  drive('Sajmište south', [824575279, 824575280], 13, 0, 6, 52)
  for (const k of [1, -1]) {
    drive('Ušće ' + (k > 0 ? 'south' : 'north'), [k * 551970213], 13)
    drive('Obala ' + (k > 0 ? 'north' : 'south'), [k * 1418767583], 11)
  }
  const crossing = [711298921, 1213274022]
  drive('Karađorđeva north', crossing, 9)
  for (const lane of [0, 1]) {
    drive('Karađorđeva south', [-1213274022, -711298921], 9, lane)
    drive('Taškentska', [610274229], 8, lane, 2, 42)
  }
  for (const lane of [0, null, 1]) drive('Karađorđeva 1343598466', [1343598465, 1343598466], 13, lane, 2, 68)
  drive('Crnogorska', [1304280316, 1343598466], 8, null, 2, 81)
  const east = [705363889, 973137675, 23650408, 1360181825, 1360181826, 705363890, 822320892]
  const west = [1184266804, 822320893, 676108741, 973137676, 1311536325]
  for (const lane of [0, 1, 2]) {
    drive('Pupina → Brankova', east, 17, lane, 2, Infinity, true)
    drive('Brankova → Pupina', west, 17, lane, 2, 845, true)
  }
  return results
}

const server = await createServer({
  server: { host: '127.0.0.1', port: 5989, hmr: false, watch: null },
  cacheDir: '.cache/spans/branko/vite',
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/', {
    waitUntil: 'domcontentloaded',
  })
  await page.waitForFunction(() => !!window.game, null, { timeout: 30000 })
  const runs = await page.evaluate(probe)
  console.table(runs)
  assert.deepEqual(errors, [])
  assert.deepEqual(
    runs.filter(r => r.failure),
    []
  )
} finally {
  await browser?.close()
  await server.close()
}
