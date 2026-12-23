// Replay fast, overlapping inputs on both arms. Unlike fit.mjs this samples
// the bone and watch transforms only, so a long run stays inexpensive.
// Use --variable to include dropped frames and changes in refresh rate.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const variable = process.argv.includes('--variable')
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.stack))
  await page.routeWebSocket('ws://127.0.0.1:5173/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
  await page.route('**/__kinema', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await page.goto('http://127.0.0.1:5173/__kinema')
  const report = await page.evaluate(replay, { hz: 120, seconds: 201, variable })
  mkdirSync('.cache/wrist', { recursive: true })
  const file = variable ? 'dynamics-variable.json' : 'dynamics.json'
  writeFileSync('.cache/wrist/' + file, JSON.stringify(report, null, 2))
  console.log(report.inputs, 'cabin inputs over', report.frames, 'frames')
  console.table(report.peaks)
  assert.deepEqual(errors, [])
  assert.deepEqual(report.failures, [])
} finally {
  await browser.close()
}

async function replay({ hz, seconds, variable }) {
  const [{ loadYugo }, { DashboardPhone }, { Steering }, { carpus }, { forearm, upperArm }] = await Promise.all([
    import('/src/yugo.ts'),
    import('/src/taxi/phone.ts'),
    import('/src/physics/steering.ts'),
    import('/src/driver/wrist.ts'),
    import('/src/driver/arm-ik.ts'),
  ])
  let seed = 6354041
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const car = await loadYugo(),
    driver = car.arms,
    switches = car.switches,
    steering = new Steering()
  const phone = new DashboardPhone(document.body, car, { roads: [], green: [], water: [] }, { inCabin: true })
  const dt = 1 / hz,
    state = { dt, steer: 0, gear: 1, speed: 0, roll: 0, rpm: 880, travel: [0, 0, 0, 0], cockpit: true }
  const v = car.root.position.clone(),
    q = car.root.quaternion.clone(),
    u = v.clone(),
    w = v.clone(),
    deg = 180 / Math.PI
  const choices = 'hhhhssggcccllpptiibbvvdd'
  const commands = {
    h: () => (state.horn = true),
    b: () => (state.handbrake = !state.handbrake),
    s: () => (state.gear = ((state.gear + 3) % 6) - 1),
    g: () => (state.gear = 1),
    p: () => phone.tap(true),
    c: () => switches.select(-1),
    i: () => switches.ignition(),
    l: () => switches.dipper(true),
    t: () => driver.operate('tune', 1),
    v: () => driver.operate('volume', 0.85),
    d: () => (state.inspecting = !state.inspecting),
  }
  const peaks = {},
    failures = [],
    recent = []
  const prev = Array.from({ length: 2 }, () => ({
    elbow: v.clone(),
    wrist: v.clone(),
    basis: q.clone(),
    hand: q.clone(),
  }))
  const watch = q.clone()
  let inputs = 0,
    next = 0,
    until = 2,
    dir = 0
  // Physics advances in 1/120 s steps. The arms update once per visible
  // frame. One missed frame can be followed by a very short one, so
  // measure the actual elapsed time for each pose, including the last.
  const cadence = variable
    ? [2, 2, 2, 4, 2, 2, 1, 1, 1, 1, 1, 3, 2, 2, 1, 7, 2, 1, 6, 2, 2, 2, 2, 3, 4, 2, 1, 2, 1, 3, 5, 1, 3, 2]
    : [1]
  let frames = 0
  for (let i = 0; i < hz * seconds; ) {
    const steps = Math.min(cadence[frames % cadence.length], hz * seconds - i)
    state.dt = dt * steps
    const t = i * dt
    if (t > until) {
      dir = rand() < 0.28 ? 0 : rand() < 0.5 ? -1 : 1
      until = t + 0.187 + rand() * 1.82
    }
    if (t > next) {
      next = t + 0.086 + rand() * 0.37
      const key = choices[Math.floor(rand() * choices.length)]
      commands[key]()
      recent.push([+t.toFixed(4), key])
      if (recent.length > 5) recent.shift()
      inputs++
    }
    for (let j = 0; j < steps; j++) steering.step({ steer: dir, digitalSteer: true }, 0, 0, 0)
    state.steer = steering.angle
    car.update(state)
    state.horn = false
    for (const [j, limb] of [driver.left, driver.right].entries()) {
      const { elbow, shoulder } = limb.arm
      const hand = limb.hand,
        last = prev[j]
      const record = (name, value, limit) => {
        if (!Number.isFinite(value) || value >= limit) {
          if (failures.length < 12) failures.push({ name, value, t, arm: j, recent: recent.slice() })
        }
        if (!peaks[name] || value > peaks[name].value) peaks[name] = { value, time: t, arm: j ? 'right' : 'left' }
      }
      carpus(hand, v, q)
      const axis = u.subVectors(v, elbow).normalize()
      record(
        'bone error (mm)',
        Math.max(Math.abs(elbow.distanceTo(v) - forearm), Math.abs(elbow.distanceTo(shoulder) - upperArm)) * 1000,
        0.01
      )
      record('wrist bend (deg)', axis.angleTo(w.set(0, 0, -1).applyQuaternion(q)) * deg, 52)
      record(
        'deviation (deg)',
        Math.asin(Math.min(1, Math.abs(axis.dot(w.set(0, 1, 0).applyQuaternion(q))))) * deg,
        35
      )
      if (i) {
        record('elbow (m/s)', elbow.distanceTo(last.elbow) / state.dt, 5)
        record('wrist (m/s)', v.distanceTo(last.wrist) / state.dt, 4.5)
        record('wrist (deg/s)', (last.basis.angleTo(q) / state.dt) * deg, 1100)
        record('hand (deg/s)', (last.hand.angleTo(hand.quaternion) / state.dt) * deg, 1100)
        if (!j) record('watch (deg/s)', (watch.angleTo(driver.watch.root.quaternion) / state.dt) * deg, 1080)
      }
      last.elbow.copy(elbow)
      last.wrist.copy(v)
      last.basis.copy(q)
      last.hand.copy(hand.quaternion)
      if (!j) watch.copy(driver.watch.root.quaternion)
    }
    i += steps
    frames++
  }
  return { inputs, frames, peaks, failures }
}
