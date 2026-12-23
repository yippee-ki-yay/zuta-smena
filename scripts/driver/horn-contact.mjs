/** Horn contact regression, using Vite's actual rig and Yugo GLB.
 *
 * node scripts/driver/horn-contact.mjs [--hz=120] [--detail] [--sweep]
 * node scripts/driver/horn-contact.mjs --frames=.cache/wrist/fit/live/frames.json
 *
 * Signed gaps in mm along the spring axis. Negative means compression.
 * Replay uses the current mesh. The original morph order is retained when
 * new poses are appended, so those extra weights are zero for old takes.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2)
const option = (key) => args.find((arg) => arg.startsWith('--' + key + '='))?.slice(key.length + 3)
const file = option('frames')
const recording = file && JSON.parse(readFileSync(file, 'utf8'))
const hz = recording?.hz ?? Number(option('hz') || 120)
assert.ok([20, 24, 30, 40, 60, 120].includes(hz), 'Choose a sample rate dividing 120 Hz')
const samples =
  recording &&
  Object.fromEntries(
    Object.entries(recording.scenes)
      .filter(([key]) => key.includes('horn'))
      .map(([name, frames]) => [
        name,
        frames.map((f) => ({
          t: f.t,
          left: f.left,
          pose: f.pose.left,
          steer: f.steer,
          angle: f.angle,
          travel: f.horn,
        })),
      ])
  )

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--no-first-run'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  await page.routeWebSocket('ws://127.0.0.1:5173/**', (ws) => ws.send(JSON.stringify({ type: 'connected' })))
  await page.route('**/__horn', (route) => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await page.goto('http://127.0.0.1:5173/__horn')
  const data = await page.evaluate(inspect, { hz, samples, sweep: args.includes('--sweep') })
  assert.deepEqual(errors, [])
  const summary = [],
    failures = []
  const round = (n) => (Number.isFinite(n) ? +n.toFixed(3) : '—')
  const describe = (f) => (f ? round(f.gap) + ' ' + f.finger + ' @' + round(f.t) : '—')
  const worst = (rows, key, low = true) =>
    rows.reduce((best, f) => (!best || (low ? f[key] < best[key] : f[key] > best[key]) ? f : best), null)
  for (const scene of ['horn', 'phone-horn', 'horn-turn']) assert.ok(data[scene]?.length, scene + ' missing')
  for (const [name, frames] of Object.entries(data)) {
    const pressed = frames.filter((f) => f.travel > 0.01 || f.on)
    const full = frames.filter((f) => f.travel >= 0.95)
    const relief = frames.filter((f) => f.badge < -2)
    if (!full.length || (!samples && !frames.some((f) => f.on))) failures.push(name + ' never activated')
    const rubber = worst(frames, 'rubber'),
      badge = worst(frames, 'badge')
    const hovering = worst(pressed, 'gap', false)
    const turning = name.includes('turn')
    if (hovering?.gap > 0.5) failures.push(name + ' misses the pad by ' + describe(hovering))
    if (!turning && full.length) {
      for (const finger of ['index', 'middle']) {
        if (full.some((f) => Math.abs(f[finger]) > 0.65))
          failures.push(name + ': ' + finger + ' does not sit flush on the pad')
      }
    }
    if (rubber.rubber < -2)
      failures.push(name + ' penetrates rubber ' + round(rubber.rubber) + ' mm @' + round(rubber.t))
    // Keep the fingers off the raised emblem at rest. As it sweeps
    // underneath a loaded finger, allow the same give as the rubber.
    if (badge.badge < (turning ? -2 : 0))
      failures.push(name + ' penetrates badge ' + round(badge.badge) + ' mm @' + round(badge.t))
    summary.push({
      name,
      active: pressed.length,
      full: full.length,
      widest: describe(hovering),
      closest: describe(worst(full, 'gap')),
      index: round(worst(full, 'index')?.index),
      middle: round(worst(full, 'middle')?.middle),
      rubber: round(rubber.rubber),
      badge: round(badge.badge),
      'badge >2mm': relief.length,
    })
    if (args.includes('--detail')) {
      console.log(name)
      console.table(
        frames
          .filter((f) => f.travel || f.on || f.gap <= 1)
          .map((f) => ({
            t: round(f.t),
            travel: round(f.travel),
            on: f.on,
            finger: f.finger,
            id: f.id,
            x: round(f.x),
            y: round(f.y),
            gap: round(f.gap),
            index: round(f.index),
            middle: round(f.middle),
            rubber: round(f.rubber),
            badge: round(f.badge),
          }))
      )
    }
  }
  console.log(hz + ' Hz, mm along the pad axis, ' + (file || 'live including horn switch'))
  console.table(summary)
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}

async function inspect({ hz, samples, sweep }) {
  const [{ loadYugo }, { DashboardPhone }, { Steering }] = await Promise.all([
    import('/src/yugo.ts'),
    import('/src/taxi/phone.ts'),
    import('/src/physics/steering.ts'),
  ])
  const car = await loadYugo(),
    arms = car.arms,
    hand = arms.left.hand
  const pad = car.root.getObjectByName('HornPad'),
    wheel = car.root.getObjectByName('Steering')
  const point = hand.position.clone(),
    relative = hand.matrix.clone()
  const sin = Math.sin(0.488),
    cos = Math.cos(0.488)
  const axis = point.clone().set(0, sin, cos)
  function project(p) {
    return p.set(1000 * p.x, 1000 * (cos * p.y - sin * p.z), 1000 * (sin * p.y + cos * p.z))
  }

  // Put the actual spring pad, chamfers, pictogram and emblem into bins.
  // Bins only accelerate the lookup. Interpolate the source triangles
  // exactly at each skin vertex, including as the wheel rotates.
  const cell = (v) => Math.floor(v / 5)
  const key = (u, v) => u + 64 * v
  const grid = new Map()
  const { index, attributes } = pad.geometry
  const pts = Array.from({ length: attributes.position.count }, (_, i) =>
    project(point.clone().fromBufferAttribute(attributes.position, i))
  )
  for (let i = 0; i < index.count; i += 3) {
    const a = pts[index.getX(i)],
      b = pts[index.getX(i + 1)],
      c = pts[index.getX(i + 2)]
    const u = b.clone().sub(a),
      v = c.clone().sub(a)
    const det = u.x * v.y - u.y * v.x
    if (Math.abs(det) < 1e-8) continue
    // The raised fork is confined to the central 50 mm. The small horn
    // pictogram above it is part of the rubber, not the badge allowance.
    const badge = Math.max(a.z, b.z, c.z) > 37.1 && Math.max(a.y, b.y, c.y) < 26
    const tri = { a, u, v, inv: 1 / det, badge }
    for (let x = cell(Math.min(a.x, b.x, c.x)); x <= cell(Math.max(a.x, b.x, c.x)); x++)
      for (let y = cell(Math.min(a.y, b.y, c.y)); y <= cell(Math.max(a.y, b.y, c.y)); y++) {
        const k = key(x, y)
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(tri)
      }
  }

  // Subdivision keeps the original cage vertices first. Propagate labels
  // along the surface, so two overlapping fingers never exchange labels.
  const ids = hand.geometry.index.array
  const visible = [...new Set(ids)]
  const adjacent = Array.from({ length: hand.geometry.attributes.position.count }, () => [])
  for (let i = 0; i < ids.length; i += 3)
    for (let j = 0; j < 3; j++) adjacent[ids[i + j]].push(ids[i + ((j + 1) % 3)], ids[i + ((j + 2) % 3)])
  const labels = ['palm', 'little', 'ring', 'middle', 'index', 'thumb']
  const queue = [],
    digit = new Int8Array(adjacent.length).fill(-1)
  // scripts/driver/hands.mjs has 303 palm controls, 18 ten-point rings
  // per finger and eleven sixteen-point thumb rings.
  for (let i = 0; i < 1199; i++) {
    digit[i] = i < 303 ? 0 : 1 + Math.floor((i - 303) / 180)
    queue.push(i)
  }
  for (let i = 0; i < queue.length; i++)
    for (const j of adjacent[queue[i]]) {
      if (digit[j] >= 0) continue
      digit[j] = digit[queue[i]]
      queue.push(j)
    }
  if (digit[677] !== 3 || digit[854] !== 4 || visible.some((i) => digit[i] < 0))
    throw Error('Hand topology changed. Check digit labels.')

  function measure(t, travel, on) {
    if (!Number.isFinite(travel) || travel < 0 || travel > 1) throw Error('Invalid horn travel at ' + t)
    hand.updateMatrix()
    pad.updateMatrix()
    relative.copy(pad.matrix).invert().multiply(hand.matrix)
    let rubber = Infinity,
      badge = Infinity,
      id = -1,
      x,
      y
    const gaps = Array(6).fill(Infinity)
    for (const i of visible) {
      hand.getVertexPosition(i, point)
      const p = project(point.applyMatrix4(relative))
      const bin = grid.get(key(cell(p.x), cell(p.y)))
      if (!bin) continue
      for (const { a, u, v, inv, badge: emblem } of bin) {
        const dx = p.x - a.x,
          dy = p.y - a.y
        const j = (dx * v.y - dy * v.x) * inv
        if (j < -1e-7 || j > 1.0000001) continue
        const k = (dy * u.x - dx * u.y) * inv
        if (k < -1e-7 || j + k > 1.0000001) continue
        const d = p.z - a.z - j * u.z - k * v.z
        if (d < Math.min(rubber, badge)) {
          id = i
          x = p.x
          y = p.y
        }
        if (emblem) badge = Math.min(badge, d)
        else rubber = Math.min(rubber, d)
        gaps[digit[i]] = Math.min(gaps[digit[i]], d)
      }
    }
    return {
      t,
      travel,
      on,
      id,
      x,
      y,
      finger: id < 0 ? 'outside' : labels[digit[id]],
      rubber,
      badge,
      gap: Math.min(rubber, badge),
      index: gaps[4],
      middle: gaps[3],
    }
  }

  const result = {}
  if (samples) {
    for (const [name, frames] of Object.entries(samples))
      result[name] = frames.map((f) => {
        const weights = hand.morphTargetInfluences
        if (f.left.length > weights.length) throw Error('Recorded pose unavailable in this hand model')
        hand.position.fromArray(f.pose)
        hand.quaternion.fromArray(f.pose, 3).normalize()
        for (let i = 0; i < weights.length; i++) weights[i] = f.left[i] ?? 0
        pad.quaternion.setFromAxisAngle(axis, f.angle ?? -18.3 * f.steer)
        pad.position.copy(wheel.position).addScaledVector(axis, -0.0056 * f.travel)
        return measure(f.t, f.travel, null)
      })
    return result
  }

  const phone = new DashboardPhone(document.body, car, { roads: [], green: [], water: [] }, { inCabin: true })
  const steer = new Steering()
  for (const name of ['horn', 'phone-horn', 'horn-turn', 'horn-right-turn', 'stalk-horn']) {
    const rows = (result[name] = [])
    arms.reset(1)
    steer.reset()
    const state = {
      dt: 1 / hz,
      steer: 0,
      gear: 1,
      speed: 0,
      roll: 0,
      rpm: 880,
      travel: [0, 0, 0, 0],
      cockpit: true,
    }
    for (let i = 0; i < 24; i++) car.update({ ...state, dt: 1 / 30 })
    if (name === 'phone-horn') phone.tap(true)
    if (name === 'stalk-horn') car.switches.select(1)
    for (let i = 0; i < 1.6 * hz; i++) {
      const t = i / hz
      if (name.endsWith('turn')) {
        const direction = name === 'horn-turn' ? -1 : 1
        for (let n = 0; n < 120 / hz; n++)
          steer.step({ steer: t < 0.64 ? direction : 0, digitalSteer: true }, 0, 0, 0)
        state.steer = steer.angle
      }
      state.horn =
        name === 'horn' ? t < 0.31 : name === 'stalk-horn' ? t >= 0.177 && t < 0.39 : t > 0.252 && t < 0.48
      car.update(state)
      rows.push(measure(t + state.dt, arms.hornTravel, arms.honking))
      if (sweep && name === 'horn' && arms.hornTravel === 1 && !result['horn-turn-sweep']) {
        // Hold the animated fingers still. Sample every half degree so that
        // a narrow corner of the rotating, raised emblem cannot go untested.
        const prev = pad.quaternion.clone()
        result['horn-turn-sweep'] = Array.from({ length: 720 }, (_, i) => {
          pad.quaternion.setFromAxisAngle(axis, (Math.PI * i) / 360)
          return measure(i / 2, 1, true)
        })
        pad.quaternion.copy(prev)
      }
    }
  }
  if (sweep && !result['horn-turn-sweep']) throw new Error('Horn did not reach full travel')
  return result
}
