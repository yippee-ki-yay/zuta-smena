/** Exercise the loaded driver in the actual idle timeline. Requires Vite on 5173.
 * node scripts/driver/drag-fit.mjs [--hz=60] [--tag=live] [--shots]
 * Signed gaps are in millimetres, angles in degrees, speeds in m/s.
 * The optional screen measurements use pixels in the 1440 x 810 view.
 * --shots also captures the cockpit and a close-up through the driver's window.
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const arg = (k, d) => process.argv.find(s => s.startsWith('--' + k + '='))?.split('=')[1] ?? d
const tag = arg('tag', 'live')
const hz = Number(arg('hz', 60))
const shots = process.argv.includes('--shots')
assert.match(tag, /^[a-z0-9_-]+$/i)
assert([20, 24, 30, 40, 60, 120].includes(hz))
const out = '.cache/wrist/drag-pose/' + tag
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', err => errors.push(err.stack))
  await page.routeWebSocket('ws://127.0.0.1:5173/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
  if (shots) {
    await page.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = f => (f.name === 'frame' && window.game ? 0 : raf(f))
    })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForFunction(() => !!window.game, null, { timeout: 45000 })
  } else {
    await page.route('**/__drag', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' }))
    await page.goto('http://127.0.0.1:5173/__drag')
  }
  const { captures, scenes, failures } = await page.evaluate(sample, { hz, shots })
  for (const [k, data] of Object.entries(captures))
    fs.writeFileSync(out + '/' + k + '.jpg', Buffer.from(data.split(',')[1], 'base64'))
  const summary = {}
  for (const [name, frames] of Object.entries(scenes)) {
    const stats = { samples: frames.length }
    for (const key of Object.keys(frames[0].metrics)) {
      const dir = key.endsWith('Gap') || key === 'elbow' ? 1 : -1
      const frame = frames.reduce((a, b) => (a.metrics[key] * dir < b.metrics[key] * dir ? a : b))
      stats[key] = [+frame.metrics[key].toFixed(2), +frame.t.toFixed(3)]
    }
    summary[name] = stats
  }
  fs.writeFileSync(
    out + '/frames.json',
    JSON.stringify(scenes, (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v))
  )
  fs.writeFileSync(out + '/summary.json', JSON.stringify(summary, null, 2))
  console.table(
    Object.entries(summary).map(([name, s]) => ({
      name,
      n: s.samples,
      flips: s.flips[0],
      elbow: s.elbow[0],
      wrist: s.wrist[0],
      wheel: s.handRimGap[0],
      phone: s.phoneGap[0],
      window: s.windowGap[0],
      cigarette: s.rodGap[0],
      camera: s.eyeGap[0],
    }))
  )
  console.log('Results in ' + out)
  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}

async function sample({ hz, shots }) {
  const [{ loadYugo }, { DashboardPhone, placeHandset }, { carpus }] = await Promise.all([
    import('/src/yugo.ts'),
    import('/src/taxi/phone.ts'),
    import('/src/driver/wrist.ts'),
  ])
  const car = shots ? game.car : await loadYugo()
  const mount = (
    shots
      ? game.phone
      : new DashboardPhone(document.body, car, { roads: [], green: [], water: [] }, { inCabin: true })
  ).kit.root
  mount.updateMatrix()
  const inverse = mount.matrix.clone().invert()
  const { min, max, sqrt, cos, sin, abs } = Math
  const { left, smoking, watch } = car.arms
  const { hand, arm } = left
  const indices = [...new Set(hand.geometry.index.array)]
  const cig = car.root.getObjectByName('Cigarette')
  const plume = car.root.getObjectByName('Cigarette smoke')
  const armPos = arm.mesh.geometry.attributes.position
  const faces = arm.mesh.geometry.index.array
  const vec = (x = 0, y = 0, z = 0) => car.root.position.clone().set(x, y, z)
  // Use the mount's actual curve. An elbow can cross the lower corner
  // at an intermediate setting even if both extremes clear it.
  const rail = Array.from({ length: 12 }, (_, i) => {
    const test = mount.clone(false)
    placeHandset(test, 1.29 + i * 0.019)
    test.updateMatrix()
    // The entire case is inside a .11 m radius of the pivot.
    const reach = test.position.distanceTo(mount.position) + 0.11 * test.quaternion.angleTo(mount.quaternion)
    return { inverse: test.matrix.clone().invert(), reach }
  }).sort((a, b) => b.reach - a.reach)
  const a = vec(),
    b = vec(),
    c = vec(),
    p = vec(),
    u = vec()
  const base = vec(),
    axis = vec(),
    ember = vec(),
    wrist = vec(),
    finger = vec()
  const q = hand.quaternion.clone()
  const lips = vec(-0.344, 1.048, 0.024)
  const eye = car.cockpit
  // The normal 16:9 driver view at rest, including the automatic glance
  // toward the side window. This also runs without a renderer in CI.
  const focal = 405 / Math.tan((65 * Math.PI) / 360)
  function project(v) {
    const { yaw, pitch } = car.arms.glance
    const x = v.x - eye.x,
      y = v.y - eye.y,
      z = v.z - eye.z
    const sx = x * cos(yaw) + z * sin(yaw),
      sz = z * cos(yaw) - x * sin(yaw)
    const down = 0.209 + pitch
    const depth = -y * sin(down) - sz * cos(down)
    return {
      x: 720 + (focal * sx) / depth,
      y: 405 - (focal * (y * cos(down) - sz * sin(down))) / depth,
      depth: 1000 * depth,
    }
  }
  const captures = {},
    scenes = {},
    failures = []
  const dt = 1 / hz,
    deg = 180 / Math.PI
  const check = (ok, message) => {
    if (!ok && !failures.includes(message)) failures.push(message)
  }
  const co = cos(0.488),
    si = sin(0.488)
  function rim(v) {
    const x = v.x + 0.344,
      y = v.y - 0.735,
      z = v.z + 0.299
    return sqrt((sqrt(x * x + (co * y - si * z) ** 2) - 0.172) ** 2 + (si * y + co * z) ** 2) - 0.0147
  }
  function box(x, y, z) {
    return min(0, max(x, y, z)) + sqrt(max(x, 0) ** 2 + max(y, 0) ** 2 + max(z, 0) ** 2)
  }
  function phone(v, transform = inverse) {
    u.copy(v).applyMatrix4(transform)
    const x = abs(u.x),
      y = abs(u.y),
      z = u.z
    return (
      min(
        box(x - 0.0485, y - 0.097, abs(z + 0.007) - 0.001) - 0.006,
        box(x - 0.051, y - 0.0995, abs(z + 0.002)) - 0.002
      ) * mount.scale.x
    )
  }
  function aperture(v) {
    // Side glass plane, sill, rear pillar and roof at the sliding pane.
    const plane = v.x + 0.712 - 0.248 * (v.y - 0.88) + 0.0054 * (v.z + 0.4)
    const sill = 0.894 + 0.012 * v.z
    const clear = min(v.y - max(sill, 1.296 - 0.415 * smoking.window), 1.27 - v.y, v.z + 0.321, 0.376 - v.z)
    return max(abs(plane) - 0.011, clear)
  }
  // Horizontal head sections from the Yugo generator. Check the thumb
  // and curled fingers too, as the filter alone can touch the lips while
  // the palm passes into the lower face.
  const face = [
    [0.971, 0.057, 0.079, 0.149],
    [1.008, 0.083, 0.098, 0.145],
    [1.041, 0.091, 0.11, 0.139],
    [1.082, 0.095, 0.106, 0.143],
    [1.125, 0.086, 0.101, 0.145],
  ]
  function cheek(v) {
    if (v.y < face[0][0] || v.y > face.at(-1)[0]) return 1
    for (let k = 1; k < face.length; k++) {
      const a = face[k - 1],
        b = face[k]
      if (v.y > b[0]) continue
      const t = (v.y - a[0]) / (b[0] - a[0])
      const rx = a[1] + t * (b[1] - a[1]),
        rz = a[2] + t * (b[2] - a[2]),
        z = a[3] + t * (b[3] - a[3])
      return (sqrt(((v.x + 0.344) / rx) ** 2 + ((v.z - z) / rz) ** 2) - 1) * min(rx, rz)
    }
  }
  const ringStride = hand.geometry.userData.rim.length + 1
  const points = Array.from({ length: armPos.count }, () => vec())
  function measure(t, cockpit, previous) {
    hand.updateMatrix()
    watch.root.updateMatrix()
    cig.updateMatrix()
    base.copy(cig.position)
    axis.set(0, 1, 0).applyQuaternion(cig.quaternion)
    ember.copy(base).addScaledVector(axis, 0.0725)
    const view =
      cockpit && (smoking.draw === 1 || smoking.shed)
        ? { base: project(base), ember: project(ember), handTop: 810 }
        : undefined
    carpus(hand, wrist, q)
    const forearm = a.subVectors(wrist, arm.elbow)
    const wristAngle = forearm.angleTo(b.set(0, 0, -1).applyQuaternion(q)) * deg
    const elbow = forearm.angleTo(b.subVectors(arm.shoulder, arm.elbow)) * deg
    const metrics = {
      wrist: wristAngle,
      elbow,
      flips: 0,
      rodGap: 1,
      handRimGap: 1,
      armRimGap: 1,
      windowGap: 1,
      phoneGap: 1,
      narrowGap: 1,
      eyeGap: 1,
      filterGap: 1,
      coalGap: 1,
      cheekGap: 1,
    }
    function clearance(v, radius = 0) {
      const gap = phone(v) - radius
      metrics.phoneGap = min(metrics.phoneGap, gap)
      for (const stop of rail) {
        if (gap - stop.reach >= metrics.narrowGap) break
        metrics.narrowGap = min(metrics.narrowGap, phone(v, stop.inverse) - radius)
      }
      metrics.windowGap = min(metrics.windowGap, aperture(v) - radius)
      metrics.eyeGap = min(metrics.eyeGap, v.distanceTo(eye) - radius)
    }
    for (let i = 0; i <= 32; i++) {
      p.copy(base).addScaledVector(axis, (0.077 * i) / 32)
      clearance(p, 0.00391)
      metrics.rodGap = min(metrics.rodGap, rim(p) - 0.00391)
    }
    for (const id of indices) {
      hand.getVertexPosition(id, finger).applyMatrix4(hand.matrix)
      clearance(finger)
      if (view) view.handTop = min(view.handTop, project(finger).y)
      if (!cockpit) metrics.cheekGap = min(metrics.cheekGap, cheek(finger))
      metrics.handRimGap = min(metrics.handRimGap, rim(finger))
      const z = a.subVectors(finger, base).dot(axis),
        r2 = max(0, a.lengthSq() - z * z)
      metrics.filterGap = min(metrics.filterGap, sqrt(r2 + max(0, -z, z - 0.031) ** 2) - 0.00391)
      metrics.coalGap = min(metrics.coalGap, sqrt(r2 + max(0, 0.069 - z, z - 0.077) ** 2) - 0.00391)
    }
    for (let i = 0; i < points.length; i++) {
      const pt = points[i].fromBufferAttribute(armPos, i)
      clearance(pt)
      metrics.armRimGap = min(metrics.armRimGap, rim(pt))
    }
    for (let i = 0; i < faces.length; i += 3) {
      const id = faces[i],
        pt = points[id]
      const centre = arm.centres[Math.floor(id / ringStride)]
      const n = a.subVectors(points[faces[i + 1]], pt).cross(b.subVectors(points[faces[i + 2]], pt))
      if (n.dot(c.subVectors(pt, centre)) < -1e-10) metrics.flips++
    }
    for (const part of watch.root.children)
      if (part.geometry) {
        part.updateMatrix()
        const position = part.geometry.attributes.position
        for (let i = 0; i < position.count; i += 4)
          clearance(p.fromBufferAttribute(position, i).applyMatrix4(part.matrix).applyMatrix4(watch.root.matrix))
      }
    for (const k of Object.keys(metrics)) if (k.endsWith('Gap')) metrics[k] *= 1000
    // The exterior model has a face. A cut to/from the driver's eye
    // re-projects the filter on the same frame. Report that distance
    // separately from velocity within a single camera.
    const cut = previous && previous.cockpit !== cockpit
    const movement = previous ? a.fromArray(previous.hand).distanceTo(hand.position) : 0
    const elbowStep = previous ? b.fromArray(previous.elbow).distanceTo(arm.elbow) : 0
    metrics.handSpeed = cut ? 0 : movement / dt
    metrics.elbowSpeed = cut ? 0 : elbowStep / dt
    metrics.viewOffset = cut ? movement * 1000 : 0
    metrics.spin = previous && !cut ? (q.fromArray(previous.q).angleTo(hand.quaternion) * deg) / dt : 0
    return {
      t,
      cockpit,
      metrics,
      view,
      base: base.toArray(),
      ember: ember.toArray(),
      lips: base.distanceTo(lips) * 1000,
      wrist: wrist.toArray(),
      elbow: arm.elbow.toArray(),
      hand: hand.position.toArray(),
      q: hand.quaternion.toArray(),
      draw: smoking.draw,
      flick: smoking.flick,
      snap: smoking.snap,
      inhale: smoking.inhale,
      shed: smoking.shed,
      window: smoking.window,
      returning: smoking.returning,
    }
  }

  const views = {
    raise: 0.54,
    ready: 0.86,
    lips: 1.3,
    withdraw: 2.32,
    carry: 2.57,
    windup: 3.2,
    ash: 3.32,
    follow: 3.48,
    return: 4.04,
  }
  function capture(name, cockpit) {
    const { view, state, city } = game
    view.mode = cockpit ? 1 : 0
    view.reset()
    view.update(dt, state, car, city)
    mount.visible = cockpit
    // Inspect the chase model through the open window, without altering
    // the game's two player cameras or its control state.
    if (!cockpit) {
      const cam = view.camera
      cam.position.copy(car.root.localToWorld(vec(-1.258, 1.141, -0.389)))
      cam.lookAt(car.root.localToWorld(vec(-0.47, 1.013, -0.014)))
      cam.updateMatrixWorld()
    }
    view.draw()
    captures[name] = view.renderer.domElement.toDataURL('image/jpeg', 0.96)
  }
  for (const [name, cockpit, abort, cuts = []] of [
    ['cabin', true],
    ['outside', false],
    ['horn-draw', true, 0.68],
    ['horn-transfer', true, 2.49],
    ['horn-window', false, 3.19],
    ['camera', true, 0, [0.38, 0.71, 1.05, 1.55, 2.24, 2.51, 2.84, 3.32, 4.02, 4.27]],
    ['horn-inhale', true, 1.28],
    ['interrupt-camera', false, 2.49, [2.39, 2.54, 2.63, 2.71]],
    ['interrupt-glass', true, 2.74, [2.69, 2.77, 2.91, 3.04]],
    ['rolling', true],
    ['steer', true, 3.18],
    ['offset', true],
  ]) {
    const frames = (scenes[name] = [])
    const rolling = name === 'rolling',
      steer = name === 'steer'
    const state = {
      dt,
      cockpit,
      steer: 0,
      gear: 1,
      speed: rolling ? 8.3 : 0,
      roll: 0,
      rpm: 880,
      travel: [0, 0, 0, 0],
      period: 2,
      night: true,
    }
    car.arms.reset(1)
    // A small turn can leave the left wrist directly under the lower
    // corner of the mounted phone when the idle action starts.
    if (name === 'offset')
      for (let n = 1; n <= hz; n++) {
        state.steer = (0.0165 * n) / hz
        car.update(state)
      }
    // Only skip the random delay. Keep the driver's stillness gate,
    // action timing, window travel and withdrawal logic intact.
    smoking.delay = 0
    for (let n = 0; n < hz * 3 && !smoking.active; n++) car.update(state)
    check(smoking.active, name + ': idle gesture not triggered')
    let shed = 0,
      touched = false,
      retreat = false,
      horn = false,
      swaps = 0,
      ready = 0,
      approach = 0
    for (let i = 0; i < (abort ? abort + 1.2 : 5.4) * hz; i++) {
      const t = (i + 1) * dt
      const frame = measure(t, state.cockpit, frames.at(-1)),
        m = frame.metrics
      frames.push(frame)
      check(Object.values(m).every(Number.isFinite), name + ': invalid geometry')
      check(!m.flips, name + ': inward arm faces')
      check(!smoking.away || (m.wrist < 48 && m.elbow > 36), name + ': excessive joint bend')
      check(m.cheekGap > -0.5, name + ': fingers pass through face')
      check(m.handRimGap > -5 && m.armRimGap > 0 && m.rodGap > 0, name + ': wheel intrusion')
      check(m.phoneGap > 0, name + ': phone intrusion')
      check(m.narrowGap > 0, name + ': phone intrusion at narrow aspect')
      check(m.windowGap > 0, name + ': window or door intrusion')
      check(m.eyeGap > 70, name + ': camera intersection')
      check(m.handSpeed < 5 && m.spin < 2600, name + ': abrupt hand jump')
      check(state.cockpit || !plume.visible, name + ': retained cockpit smoke across camera cut')
      check(abs(m.filterGap) < 1 && m.coalGap > 0, name + ': lost cigarette contact')
      if (rolling) check(!car.arms.glance.yaw && !car.arms.glance.pitch, name + ': looked sideways in traffic')
      if (frame.draw === 1) {
        touched = true
        if (!state.cockpit) check(frame.lips < 0.5, name + ': filter misses lips')
        else {
          const { base, ember, handTop } = frame.view
          check(base.x < 720 && handTop > 430, name + ': hand obscures centre of view')
          if (frame.inhale < 0.15) ready = max(ready, base.depth)
          if (frame.inhale > 0.99) {
            approach = max(approach, ready - base.depth)
            check(base.y > 765 && base.y < 865 && handTop > 580, name + ': draw misses lower edge')
            check(ember.y < 730 && ember.x > 350 && ember.x < 670, name + ': ember obscured during draw')
          }
        }
      }
      if (frame.shed) {
        shed++
        check(
          ember.x < -0.74 && ember.y > 0.92 && ember.y < 1.23 && ember.z > -0.19 && ember.z < 0.314,
          name + ': ash misses open window'
        )
        if (name === 'cabin') {
          const { base, ember } = frame.view
          check(base.x - ember.x > 65 && ember.x > 0 && ember.y > 0, name + ': ash flick hidden end-on')
        }
      }
      retreat ||= smoking.returning
      horn ||= car.arms.honking
      if (shots && (name === 'cabin' || name === 'outside'))
        for (const [key, when] of Object.entries(views)) {
          const filename = name + '-' + key
          if (t >= when && !captures[filename]) capture(filename, cockpit)
        }
      if (shots && cuts.length && m.viewOffset > 0 && [3, 4, 6].includes(swaps))
        capture(name + '-' + swaps, state.cockpit)
      if (t >= cuts[swaps]) {
        state.cockpit = !state.cockpit
        swaps++
      }
      state.horn = !steer && !!abort && t >= abort && t < abort + 0.06
      if (steer) state.steer = max(0, min(0.38, (t - abort) * 0.5))
      car.update(state)
    }
    if (!abort) check(touched && shed === 1 && smoking.window < 0.02, name + ': incomplete gesture')
    else check(retreat && (steer || horn) && !shed, name + ': interrupted gesture did not yield')
    if (name === 'cabin' || rolling) check(approach > 80, name + ': no distinct approach after raising the hand')
    check(swaps === cuts.length, name + ': not all camera cuts exercised')
    check(!smoking.active && !smoking.away, name + ': hand not returned')
  }
  return { scenes, failures, captures }
}
