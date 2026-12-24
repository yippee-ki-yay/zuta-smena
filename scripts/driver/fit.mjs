/** Driver geometry regression test. Run with Vite on port 5173:
 * node scripts/driver/fit.mjs [--hz=60] [--tag=live] [--aspect=1.6] [--shots]
 *
 * Samples the real Yugo controls, hand morphs, deforming arm buffers and
 * phone on every animation frame. No game state or save files are touched.
 * Signed gaps are in millimetres, negative values denote penetration.
 */
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const args = process.argv.slice(2)
const value = (key, fallback) => args.find(v => v.startsWith('--' + key + '='))?.split('=')[1] ?? fallback
const hz = Number(value('hz', 60)),
  tag = value('tag', 'live'),
  aspect = Number(value('aspect', 1.6)),
  shots = args.includes('--shots')
assert.ok([20, 24, 30, 40, 60, 120].includes(hz), 'Choose a sample rate dividing 120 Hz')
assert.ok(Number.isFinite(aspect) && aspect >= 1.29, 'Choose an aspect ratio that displays the dash mount')
assert.match(tag, /^[a-z0-9_-]+$/i)
const out = '.cache/wrist/fit/' + tag
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--ignore-gpu-blocklist', '--no-first-run'],
})
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: Math.round(800 * aspect), height: 800 } })
  page.on('pageerror', err => errors.push(err.stack))
  await page.routeWebSocket('ws://127.0.0.1:5173/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
  // Use Vite's actual modules and public assets without booting the city.
  await page.route('**/__fit', route => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  if (shots) {
    await page.addInitScript(() => {
      const raf = requestAnimationFrame.bind(window)
      window.requestAnimationFrame = f => (f.name === 'frame' && window.game ? 0 : raf(f))
    })
    await page.goto('http://127.0.0.1:5173/')
    await page.waitForFunction(() => !!window.game, null, { timeout: 45000 })
  } else await page.goto('http://127.0.0.1:5173/__fit')
  const { captures, ...data } = await page.evaluate(inspect, { hz, shots, aspect })
  for (const [key, url] of Object.entries(captures))
    fs.writeFileSync(out + '/' + key + '.jpg', Buffer.from(url.split(',')[1], 'base64'))
  fs.writeFileSync(
    out + '/frames.json',
    JSON.stringify(data, (_, n) => (typeof n === 'number' ? +n.toFixed(4) : n))
  )
  const summary = []
  for (const [gesture, frames] of Object.entries(data.scenes)) {
    const fields = new Set(frames.flatMap(f => Object.keys(f.metrics)))
    const worst = {}
    for (const field of fields) {
      const values = frames.filter(f => field in f.metrics)
      const sign = field.endsWith('Gap') ? 1 : -1
      const frame = values.reduce((best, n) => (sign * n.metrics[field] < sign * best.metrics[field] ? n : best))
      worst[field] = [+frame.metrics[field].toFixed(2), +frame.t.toFixed(3)]
    }
    summary.push({ gesture, samples: frames.length, worst })
  }
  fs.writeFileSync(out + '/summary.json', JSON.stringify(summary, null, 2) + '\n')
  console.log(
    'Samples',
    summary.reduce((n, row) => n + row.samples, 0),
    'at',
    hz,
    'Hz.',
    out
  )
  console.table(
    summary.map(({ gesture, worst: w }) => ({
      gesture,
      flips: w.wristFlips?.[0],
      joint: w.joint?.[0] ?? w.capExposure?.[0],
      bend: w.wristBend?.[0],
      band: w.bandError?.[0],
      rim: w.forearmRimGap?.[0],
      hand: w.palmRimGap?.[0],
      rod: w.shaftRimGap?.[0],
      smoke: w.paperGap?.[0],
      phone: w.phoneGap?.[0],
      knob: w.armKnobGap?.[0],
    }))
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(data.failures, [])
} finally {
  await browser.close()
}

async function inspect({ hz, shots, aspect }) {
  const [{ loadYugo }, { DashboardPhone, placeHandset }, { Steering, PARK_LOCK }, { carpus }, { upperArm, forearm }] =
    await Promise.all([
      import('/src/yugo.ts'),
      import('/src/taxi/phone.ts'),
      import('/src/physics/steering.ts'),
      import('/src/driver/wrist.ts'),
      import('/src/driver/arm-ik.ts'),
    ])
  const car = shots ? game.car : await loadYugo(),
    arms = car.arms,
    controls = car.switches
  const phone = shots
    ? game.phone
    : new DashboardPhone(document.body, car, { roads: [], green: [], water: [] }, { inCabin: true })
  const captures = {},
    photo = {
      idle: 0,
      shift: 0.41,
      power: 0.6,
      horn: 0.24,
      right: 0.16,
      accept: 0.38,
      lock: 0.31,
      camera: 0.49,
      parking: 0.29,
    }
  const watch = arms.watch.root,
    cig = car.root.getObjectByName('Cigarette')
  const wheel = car.root.getObjectByName('Steering'),
    mount = phone.kit.root
  const temp = car.root.position.clone(),
    vec = (...p) => temp.clone().set(...p)
  const steering = new Steering(),
    dt = 1 / hz,
    scenes = {},
    failures = []
  const check = (value, message) => {
    if (!value && !failures.includes(message)) failures.push(message)
  }
  const inverse = node => {
    node.updateMatrix()
    return node.matrix.clone().invert()
  }
  // The mount slides and swivels on narrower screens, changing the
  // finger target and clearance from the watch during a turn.
  placeHandset(mount, aspect)
  const inPhone = inverse(mount),
    phoneScale = mount.scale.x
  const point = vec(0, 0, 0),
    proj = point.clone(),
    axis = point.clone(),
    knob = point.clone()
  const cos = Math.cos(0.488),
    sin = Math.sin(0.488)
  const clamp = v => Math.min(1, Math.max(0, v))
  const { abs, sqrt, min, max, hypot } = Math
  const deg = 180 / Math.PI
  // scripts/yugo.py generates a 172 mm radius torus with 14.7 mm tubing.
  function rim(p) {
    const x = p.x - wheel.position.x,
      y = p.y - wheel.position.y,
      z = p.z - wheel.position.z
    const radial = sqrt(x * x + (cos * y - sin * z) ** 2) - 0.172
    return sqrt(radial * radial + (sin * y + cos * z) ** 2) - 0.0147
  }
  function box(x, y, z) {
    return min(0, max(x, y, z)) + sqrt(max(x, 0) ** 2 + max(y, 0) ** 2 + max(z, 0) ** 2)
  }
  function phoneGap(p) {
    proj.copy(p).applyMatrix4(inPhone)
    // Chassis and bezel have separate corner radii in taxi/phone.ts.
    // Excludes the flexible charging cable and the dashboard bracket.
    const x = abs(proj.x),
      y = abs(proj.y),
      z = proj.z
    return (
      min(
        box(x - 0.0485, y - 0.097, abs(z + 0.007) - 0.001) - 0.006,
        box(x - 0.051, y - 0.0995, abs(z + 0.002)) - 0.002
      ) * phoneScale
    )
  }
  // Conservative rigid volumes for the radio face, instrument cowl
  // and shifter. Detailed buttons and flexible leads are excluded.
  const dashGap = p =>
    min(
      box(abs(p.x) - 0.1025, abs(p.y - 0.451) - 0.0265, abs(p.z + 0.383) - 0.013),
      box(abs(p.x + 0.348) - 0.249, abs(p.y - 0.749) - 0.081, abs(p.z + 0.504) - 0.055)
    )
  const knobGap = p => p.distanceTo(knob) - 0.026
  // Approximate the taper of the trouser leg up to the top of the knee
  // from scripts/yugo.py. The radio hand passes between it and the stick.
  function kneeGap(p) {
    const x = p.x + 0.26,
      y = p.y - 0.469,
      z = p.z - 0.113
    const t = clamp((x * 0.031 + y * 0.062 - z * 0.356) / (0.031 ** 2 + 0.062 ** 2 + 0.356 ** 2))
    return sqrt((x - 0.031 * t) ** 2 + (y - 0.062 * t) ** 2 + (z + 0.356 * t) ** 2) - 0.093 + t * 0.01
  }
  function grid(limb) {
    const g = limb.arm.mesh.geometry,
      uv = g.attributes.uv
    let sides = 1
    while (sides < uv.count && uv.getX(sides) > uv.getX(sides - 1)) sides++
    if (sides < 4 || uv.count % sides !== 0) throw Error('Unknown arm UV ring layout')
    const points = Array.from({ length: uv.count }, () => point.clone())
    const rings = Array.from({ length: uv.count / sides }, (_, i) => ({
      row: points.slice(i * sides, (i + 1) * sides),
      at: point.clone(),
      i,
    }))
    const hand = limb.hand.geometry.attributes.position,
      edges = new Map()
    const faces = limb.hand.geometry.index.array
    for (let i = 0; i < faces.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = faces[i + j],
          b = faces[i + ((j + 1) % 3)]
        if (hand.getZ(a) < 0.068 || hand.getZ(b) < 0.068) continue
        const id = min(a, b) * hand.count + max(a, b)
        edges.set(id, (edges.get(id) || 0) + 1)
      }
    const open = new Set()
    for (const [id, count] of edges)
      if (count === 1) {
        open.add(Math.floor(id / hand.count))
        open.add(id % hand.count)
      }
    let end = -Infinity
    for (let i = 0; i < hand.count; i++) end = max(end, hand.getZ(i))
    const cap = []
    for (let i = 0; i < hand.count; i++) if (hand.getZ(i) > end - 0.002) cap.push(i)
    const cuff = [...open].map(i => ({ i, p: point.clone(), n: point.clone() }))
    return { g, sides, points, rings, cap, cuff }
  }
  const grids = [grid(arms.left), grid(arms.right)]
  check(!!cig, 'Cigarette missing from the Yugo')
  check(
    grids.every(g => g.cuff.length === g.sides - 1),
    'Missing or mismatched wrist boundary'
  )
  // The palm mould includes a temporary end cap. The loader removes
  // its triangles when stitching the wrist and keeps unused vertices.
  const visible = [...new Set(arms.left.hand.geometry.index.array)]
  // Estimate skin clearance at a point from the arm's actual transverse
  // rings. Interpolate the two adjacent sections along the centreline.
  const diff = point.clone(),
    normal = point.clone(),
    along = point.clone()
  function clearance(p, rings) {
    let distance = Infinity,
      index = 0,
      mix = 0
    for (let i = rings.length >> 1; i < rings.length - 1; i++) {
      const o = rings[i].at
      along.subVectors(rings[i + 1].at, o)
      const t = clamp(diff.subVectors(p, o).dot(along) / max(1e-12, along.lengthSq()))
      const gap = diff.addScaledVector(along, -t).lengthSq()
      if (gap < distance) {
        distance = gap
        index = i
        mix = t
        normal.copy(diff)
      }
    }
    normal.normalize()
    let radius = 0
    for (let i = index; i <= index + 1; i++) {
      const ring = rings[i]
      let support = 0
      for (const v of ring.row) support = max(support, diff.subVectors(v, ring.at).dot(normal))
      radius += support * (i === index ? 1 - mix : mix)
    }
    return sqrt(distance) - radius
  }
  function pointOnHand(hand, i) {
    return hand.getVertexPosition(i, point).applyMatrix4(hand.matrix)
  }
  // Project the centre of the middle knuckle and the two arm joints into
  // the same camera as the close-up phone-to-horn replay. A smooth seam
  // alone cannot catch a palm folded sideways at the watch.
  const eye = vec(-0.344, 1.13, 0.253)
  const front = vec(-0.51, 0.841, -0.186).sub(eye).normalize()
  const across = front.clone().cross(vec(0, 1, 0)).normalize()
  const up = across.clone().cross(front)
  const screenPoint = p => {
    const v = p.clone().sub(eye)
    return vec(v.dot(across), v.dot(up), 0).divideScalar(v.dot(front))
  }
  function projectedBend(limb) {
    const head = vec(0, 0, 0)
    for (let i = 663; i < 673; i++) head.add(pointOnHand(limb.hand, i))
    const joint = screenPoint(limb.wrist)
    const palm = screenPoint(head.multiplyScalar(0.1)).sub(joint)
    return palm.angleTo(joint.sub(screenPoint(limb.arm.elbow))) * deg
  }
  function measureLimb(limb, grid, m, side) {
    const { g, rings, sides, points, cap, cuff } = grid
    const { hand, wrist } = limb
    hand.updateMatrix()
    let seam = 0,
      f = 0,
      distal = 0,
      bend = 0,
      rimGap = 1,
      knobClear = 1,
      screen = 1,
      dash = 1,
      knee = 1
    for (const ring of rings) {
      const { row, at } = ring
      at.set(0, 0, 0)
      for (let i = 0; i < sides; i++) {
        const v = row[i].fromBufferAttribute(g.attributes.position, ring.i * sides + i)
        if (i < sides - 1) at.add(v)
        if (ring.i >= rings.length * 0.32) {
          rimGap = min(rimGap, rim(v))
          knobClear = min(knobClear, knobGap(v))
          screen = min(screen, phoneGap(v))
          dash = min(dash, dashGap(v))
          if (side === 'right') knee = min(knee, kneeGap(v))
        }
      }
      at.multiplyScalar(1 / (sides - 1))
      seam = max(seam, row[0].distanceTo(row[sides - 1]))
    }
    const indices = g.index.array
    for (let k = 0; k < indices.length; k += 3) {
      const index = indices[k],
        a = points[index],
        b = points[indices[k + 1]],
        c = points[indices[k + 2]]
      const centre = rings[Math.floor(index / sides)].at
      const area = normal.crossVectors(diff.subVectors(b, a), along.subVectors(c, a))
      if (area.dot(diff.subVectors(a, centre)) < -1e-10) {
        f++
        if (centre.distanceToSquared(wrist) < 0.085 ** 2) distal++
      }
    }
    for (let i = 1; i + 1 < rings.length; i++) {
      const p = rings[i].at
      if (p.distanceToSquared(wrist) < 0.085 ** 2)
        bend = max(bend, along.subVectors(p, rings[i - 1].at).angleTo(diff.subVectors(rings[i + 1].at, p)) * deg)
    }
    if (cuff.length) {
      const row = rings.at(-1).row
      const { attributes, morphAttributes } = hand.geometry
      const weights = hand.morphTargetInfluences
      for (const { p, i, n } of cuff) {
        p.copy(pointOnHand(hand, i))
        n.fromBufferAttribute(attributes.normal, i).multiplyScalar(1 - weights.reduce((a, b) => a + b, 0))
        weights.forEach((w, k) => {
          if (w) n.addScaledVector(diff.fromBufferAttribute(morphAttributes.normal[k], i), w)
        })
        n.multiply(hand.scale).applyQuaternion(hand.quaternion).normalize()
      }
      let gap = 0,
        edge = 0
      const matched = new Set()
      for (let i = 0; i < sides - 1; i++) {
        let best = Infinity,
          near
        for (const v of cuff) {
          const d = v.p.distanceToSquared(row[i])
          if (d < best) {
            best = d
            near = v
          }
        }
        matched.add(near)
        gap = max(gap, sqrt(best))
        normal.fromBufferAttribute(g.attributes.normal, points.length - sides + i)
        edge = max(edge, normal.angleTo(near.n) * deg)
      }
      m[side + 'Joint'] = gap * 1e3
      m[side + 'JointNormal'] = edge
      m[side + 'Unmatched'] = cuff.length - matched.size
    } else {
      let capMin = Infinity,
        capMax = -Infinity
      for (const i of cap) {
        const d = clearance(pointOnHand(hand, i), rings)
        capMin = min(capMin, d)
        capMax = max(capMax, d)
      }
      m[side + 'CapExposure'] = capMax * 1e3
      m[side + 'CapMin'] = capMin * 1e3
    }
    m[side + 'WristFlips'] = distal
    m[side + 'ArmFlips'] = f
    m[side + 'WristBend'] = bend
    m[side + 'Seam'] = seam * 1e3
    m[side + 'ForearmRimGap'] = rimGap * 1e3
    m[side + 'ArmKnobGap'] = knobClear * 1e3
    m[side + 'ArmPhoneGap'] = screen * 1e3
    m[side + 'ArmDashGap'] = dash * 1e3
    if (side === 'right') m.armKneeGap = knee * 1e3
    return rings
  }

  const rodStart = point.clone(),
    rodEnd = point.clone()
  const morphPoint = point.clone()
  function handMetrics(hand, m, side) {
    let grip = 1,
      paper = 1,
      rimMin = 1,
      palmMin = 1,
      screen = 1,
      dash = 1,
      shifter = 1,
      pinch = 1,
      dial = 1,
      knee = 1
    const contacts = { rim: 0, wheel: 0, phone: 0, knob: 0, dash: 0 }
    const knobX = arms.current?.action === 'tune' ? 0.079 : -0.079
    const count = visible.length
    const testRod = !!cig?.visible
    for (let i = 0; i < count; i++) {
      hand.getVertexPosition(visible[i], morphPoint)
      point.copy(morphPoint).applyMatrix4(hand.matrix)
      const r = rim(point)
      rimMin = min(rimMin, r)
      if (r < 0.001) contacts.wheel++
      if (r < -0.002) contacts.rim++
      if (morphPoint.z > 0.04) palmMin = min(palmMin, r)
      const sc = phoneGap(point),
        ds = dashGap(point),
        sh = knobGap(point)
      screen = min(screen, sc)
      dash = min(dash, ds)
      shifter = min(shifter, sh)
      if (sc < 0) contacts.phone++
      if (ds < 0) contacts.dash++
      if (sh < 0) contacts.knob++
      if (side === 'right') {
        dial = min(
          dial,
          box(sqrt((point.x - knobX) ** 2 + (point.y - 0.451) ** 2) - 0.016, abs(point.z + 0.367) - 0.011, -1)
        )
        knee = min(knee, kneeGap(point))
      }
      if (testRod) {
        diff.subVectors(point, rodStart)
        const t = diff.dot(axis)
        const r2 = max(0, diff.lengthSq() - t * t)
        grip = min(grip, r2 + max(-t, t - 0.024, 0) ** 2)
        paper = min(paper, r2 + max(0.024 - t, t - 0.077, 0) ** 2)
        pinch = min(pinch, r2 + (t - 0.0112) ** 2)
      }
    }
    m[side + 'HandRimGap'] = rimMin * 1e3
    m[side + 'PalmRimGap'] = palmMin * 1e3
    m[side + 'HandKnobGap'] = shifter * 1e3
    m[side + 'HandPhoneGap'] = screen * 1e3
    m[side + 'HandDashGap'] = dash * 1e3
    if (side === 'right') {
      m.dialGap = dial * 1e3
      m.handKneeGap = knee * 1e3
    }
    for (const [key, n] of Object.entries(contacts)) m[side + '_' + key + 'Pct'] = (n * 100) / count
    if (testRod) {
      m[side + 'GripGap'] = sqrt(grip) * 1e3 - 3.91
      m[side + 'PinchGap'] = sqrt(pinch) * 1e3 - 3.91
      m[side + 'PaperGap'] = sqrt(paper) * 1e3 - 3.91
    }
  }
  function watchMetrics(rings, m) {
    watch.updateMatrix()
    let tight = 1,
      loose = -1,
      bandError = 0,
      rimGap = 1,
      screen = 1
    const old = watch.children.length === 2
    for (let i = 0; i < 32; i++) {
      const theta = (i * Math.PI) / 16
      point.set(
        (old ? 0.0399 : 0.0362) * Math.cos(theta),
        (old ? 0.0399 : 0.033) * Math.sin(theta) - (old ? 0.0375 : 0.033),
        0
      )
      point.applyMatrix4(watch.matrix)
      const e = clearance(point, rings)
      tight = min(tight, e)
      loose = max(loose, e)
      bandError = max(bandError, abs(e))
    }
    for (const mesh of watch.children) {
      if (!mesh.geometry) continue
      mesh.updateMatrix()
      const attr = mesh.geometry.attributes.position
      for (let i = 0; i < attr.count; i += 9) {
        point.fromBufferAttribute(attr, i).applyMatrix4(mesh.matrix).applyMatrix4(watch.matrix)
        rimGap = min(rimGap, rim(point))
        screen = min(screen, phoneGap(point))
      }
    }
    m.bandError = bandError * 1e3
    m.bandTightGap = tight * 1e3
    m.bandLoose = loose * 1e3
    m.bandRimGap = rimGap * 1e3
    m.bandPhoneGap = screen * 1e3
  }
  function measure(gesture, t, prev, state) {
    const m = {}
    car.shiftKnob(knob)
    measureLimb(arms.left, grids[0], m, 'left')
    measureLimb(arms.right, grids[1], m, 'right')
    watchMetrics(grids[0].rings, m)
    if (cig?.visible) {
      cig.updateMatrix()
      rodStart.set(0, 0, 0).applyMatrix4(cig.matrix)
      rodEnd.set(0, 0.077, 0).applyMatrix4(cig.matrix)
      axis.subVectors(rodEnd, rodStart).normalize()
      let rimGap = 1,
        screen = 1,
        dash = 1
      for (let i = 0; i <= 40; i++) {
        point.lerpVectors(rodStart, rodEnd, i / 40)
        rimGap = min(rimGap, rim(point))
        screen = min(screen, phoneGap(point))
        dash = min(dash, dashGap(point))
      }
      m.shaftRimGap = rimGap * 1e3 - 3.91
      m.shaftPhoneGap = screen * 1e3 - 3.91
      m.shaftDashGap = dash * 1e3 - 3.91
      m.shaftLength = rodStart.distanceTo(rodEnd) * 1e3
    }
    handMetrics(arms.left.hand, m, 'left')
    handMetrics(arms.right.hand, m, 'right')
    for (const k of [
      'WristFlips',
      'CapExposure',
      'Joint',
      'JointNormal',
      'Unmatched',
      'WristBend',
      'ArmFlips',
      'Seam',
    ])
      if ('left' + k in m) m[k[0].toLowerCase() + k.slice(1)] = max(m['left' + k], m['right' + k])
    for (const k of ['ForearmRimGap', 'PalmRimGap', 'ArmKnobGap', 'HandPhoneGap', 'HandDashGap', 'PaperGap'])
      if ('left' + k in m) m[k[0].toLowerCase() + k.slice(1)] = min(m['left' + k], m['right' + k])
    m.phoneGap = min(m.handPhoneGap, m.leftArmPhoneGap, m.rightArmPhoneGap, m.bandPhoneGap)
    // Detect implausible motion even if every frame has a perfect seam.
    const transforms = { left: arms.left.hand, right: arms.right.hand, watch }
    for (const side of ['left', 'right']) {
      const { hand, arm, wrist } = arms[side]
      const { shoulder, elbow } = arm
      const q = hand.quaternion.clone()
      carpus(hand, point, q)
      const axis = vec(0, 0, -1).applyQuaternion(q)
      const thumb = vec(0, 1, 0).applyQuaternion(q)
      const shaft = point.subVectors(wrist, elbow).normalize()
      m[side + 'ForearmError'] = abs(elbow.distanceTo(wrist) - forearm) * 1000
      m[side + 'HumerusError'] = abs(shoulder.distanceTo(elbow) - upperArm) * 1000
      m[side + 'Flexion'] = shaft.angleTo(axis) * deg
      m[side + 'Deviation'] = Math.asin(clamp(abs(shaft.dot(thumb)))) * deg
      m[side + 'Hinge'] = shaft.angleTo(normal.subVectors(elbow, shoulder)) * deg
      transforms[side + 'Elbow'] = { position: elbow, quaternion: hand.quaternion }
      transforms[side + 'Wrist'] = { position: wrist, quaternion: q }
    }
    m.leftScreenAngle = projectedBend(arms.left)
    if (arms.hornTravel > 0.01) {
      check(m.leftFlexion < 15 && m.leftDeviation < 10, gesture + ': bent wrist during horn contact')
      check(m.leftScreenAngle < 12, gesture + ': visible sideways fold at the watch')
      check(arms.left.hand.morphTargetInfluences[6] > 0.99, gesture + ': horn fingers not extended')
    }
    if (arms.right.hand.morphTargetInfluences[4] >= 0.99) {
      check(projectedBend(arms.right) < 15 && m.rightFlexion < 18, gesture + ': awkward phone tap')
    }
    if (cig?.visible) transforms.cigarette = cig
    const pose = {}
    for (const [key, part] of Object.entries(transforms)) {
      pose[key] = [...part.position.toArray(), ...part.quaternion.toArray()]
      if (prev?.pose[key] && prev.cockpit === state.cockpit) {
        const arr = prev.pose[key]
        m[key + 'Speed'] = point.fromArray(arr).distanceTo(part.position) / dt
        if (!key.endsWith('Elbow'))
          m[key + 'Spin'] = (part.quaternion.clone().fromArray(arr, 3).angleTo(part.quaternion) * deg) / dt
      }
    }
    if (gesture === 'horn' && prev) {
      check(max(m.leftWristSpin, m.watchSpin) < 560 && m.leftElbowSpeed < 2.4, 'horn: abrupt lift off the rim')
      check(m.leftScreenAngle < 20, 'horn: visible kink during reach or release')
    }
    check(Object.values(m).every(Number.isFinite), gesture + ': non-finite geometry')
    for (const side of ['left', 'right']) {
      check(m[side + 'HumerusError'] < 0.01 && m[side + 'ForearmError'] < 0.01, gesture + ': bones change length')
      check(
        m[side + 'Hinge'] < 145 && m[side + 'Flexion'] < 40 && m[side + 'Deviation'] < 36,
        gesture + ': excessive joint angle'
      )
      if (prev && prev.cockpit === state.cockpit) {
        check(m[side + 'ElbowSpeed'] < 5.5 && m[side + 'WristSpeed'] < 4.8, gesture + ': disjointed reach')
        check(
          max(m[side + 'WristSpin'], m[side + 'Spin'], m.watchSpin) < 1190,
          gesture + ': sudden reversal of wrist rotation'
        )
      }
    }
    if (gesture === 'lock' || gesture === 'camera' || gesture.endsWith('-turn'))
      check(
        min(
          ...[arms.left, arms.right].map(limb =>
            limb.hand.morphTargetInfluences.reduce((total, w, i) => total + (i === 7 ? 0 : w), 0)
          )
        ) < 0.05,
        gesture + ': both hands let go of the rim'
      )
    check(m.seam < 0.1, gesture + ': split arm seam')
    if (m.joint != null) {
      check(m.joint < 0.125 && !m.unmatched, gesture + ': disconnected wrist')
      check(m.jointNormal < 1, gesture + ': visible normal break at wrist')
    } else check(max(m.leftCapMin, m.rightCapMin) < 0, gesture + ': disconnected wrist')
    check(!m.armFlips && !m.wristFlips, gesture + ': inward-facing arm triangles')
    check(m.wristBend < 22, gesture + ': sharp wrist fold')
    check(m.bandError < 0.5, gesture + ': loose or buried watch strap')
    check(min(m.bandRimGap, m.bandPhoneGap) > 0, gesture + ': watch clips wheel or phone')
    check(cig?.visible && abs(m.shaftLength - 77) < 0.05, gesture + ': hidden or distorted cigarette')
    check(abs(m.leftGripGap) < 1 && m.leftPinchGap < 2, gesture + ': filter misses the fingers')
    check(
      min(m.shaftPhoneGap, m.shaftRimGap, m.shaftDashGap, m.paperGap, m.rightGripGap) > 0,
      gesture + ': cigarette intersects the cabin or hand'
    )
    check(m.forearmRimGap > 0, gesture + ': forearm crosses the wheel')
    // The hand mould gives slightly under load, particularly the inner
    // thumb. Allow fingertip contact, never the base of the palm.
    check(
      m.palmRimGap > 0 && min(m.leftHandRimGap, m.rightHandRimGap) > -5,
      gesture + ': hand passes through the wheel'
    )
    check(m.handDashGap > -0.5, gesture + ': fingers pass through dashboard fascia')
    check(m.phoneGap > -3, gesture + ': hand or arm intersects handset')
    check(m.armKnobGap > 0, gesture + ': forearm passes through shifter')
    if (gesture.startsWith('power') || gesture.startsWith('volume') || gesture.startsWith('tune')) {
      check(m.rightHandKnobGap > 0, gesture + ': radio hand strikes shifter')
      check(min(m.armKneeGap, m.handKneeGap) > -2, gesture + ': radio hand passes through jeans')
    }
    return {
      t,
      steer: state.steer,
      angle: arms.columnAngle,
      cockpit: state.cockpit,
      pose,
      gesture: arms.current?.action || '',
      reach: controls.reach,
      brake: controls.brake,
      horn: arms.hornTravel,
      phone: arms.touchingPhone,
      left: Array.from(arms.left.hand.morphTargetInfluences),
      right: Array.from(arms.right.hand.morphTargetInfluences),
      regrip: [arms.left.regrip, arms.right.regrip],
      metrics: m,
    }
  }
  const tests = [
    ['idle', 0.1],
    ['shift', 1.14],
    ['reverse', 1.14],
    ['power', 1.63],
    ['tune', 1.63],
    ['volume', 1.63],
    ['horn', 0.9],
    ['left', 0.76],
    ['right', 0.76],
    ['lights', 0.91],
    ['hazard', 0.91],
    ['accept', 1.13],
    ['decline', 1.13],
    ['parking', 1.13],
    ['key', 1.1],
    ['inspect', 1.16],
    ['lock', 3.2],
    ['camera', 1.76],
    ['horn-turn', 1.8],
    ['horn-right-turn', 1.8],
    ['phone-right-turn', 1.8],
    ['phone-turn', 1.8],
    ['shift-turn', 1.8],
    ['radio-shift', 2.06],
    ['phone-horn', 1.18],
    ['power-second', 1.6],
    ['power-third', 1.6],
    ['volume-second', 1.6],
    ['tune-reverse', 1.6],
    ['stalk-horn', 1.62],
    ['lights-signal', 1.57],
    ['brake-shift', 1.94],
    ['brake-tune', 2.37],
    ['ignition-shift', 1.88],
    ['brake-turn', 1.89],
    ['phone-signal', 1.81],
    ['dial-brake', 2.45],
    ['tap-twice', 1.54],
  ]
  for (const [name, seconds] of tests) {
    const frames = (scenes[name] = [])
    if (shots) game.view.mode = 1
    const s = { dt, steer: 0, gear: 1, speed: 0, roll: 0, rpm: 880, travel: [0, 0, 0, 0], cockpit: true }
    if (name.endsWith('-second')) s.gear = 2
    if (name === 'power-third') s.gear = 3
    if (name === 'tune-reverse') s.gear = -1
    arms.reset(s.gear)
    steering.reset()
    // Allow natural grip recentering before an independent case.
    for (let i = 0; i < 24; i++) car.update({ ...s, dt: 1 / 30 })
    if (name.startsWith('shift')) s.gear = 2
    if (name === 'reverse') s.gear = -1
    if (name.startsWith('power') || name === 'radio-shift') arms.operate('power', 0.6)
    if (name.startsWith('volume')) arms.operate('volume', 0.39)
    if (name.startsWith('tune')) arms.operate('tune', 1)
    if (name === 'left' || name === 'right' || name === 'hazard')
      controls.select(name === 'left' ? -1 : name === 'right' ? 1 : 2)
    if (name === 'lights') controls.dipper(true)
    if (name === 'key') controls.ignition()
    if (name === 'accept' || name === 'decline' || name === 'phone-horn') phone.tap(name !== 'decline')
    if (name === 'stalk-horn') controls.select(1)
    if (name === 'lights-signal') controls.dipper(true)
    if (name === 'ignition-shift') controls.ignition()
    if (name === 'phone-signal' || name === 'tap-twice') phone.tap(true)
    if (name === 'dial-brake') arms.operate('power', 0.45)
    for (let frame = 0; frame < Math.ceil(seconds * hz); frame++) {
      const t = frame / hz
      if (name === 'lock' || name.endsWith('-turn') || name === 'camera') {
        const dir = name.includes('right-turn') ? 1 : -1
        const steer = name === 'lock' ? (t < 0.81 ? 1 : t < 1.94 ? -1 : 0) : t < 0.64 ? dir : 0
        for (let i = 0; i < 120 / hz; i++) steering.step({ steer, digitalSteer: true }, 0, 0, 0)
        s.steer = steering.angle
      }
      if (name === 'camera') s.cockpit = t < 0.29 || t > 0.89
      if (name === 'horn') s.horn = t < 0.31
      if (name === 'phone-horn' || name === 'horn-turn' || name === 'horn-right-turn') s.horn = t > 0.252 && t < 0.48
      if (name === 'parking') s.handbrake = t < 0.34
      if (name === 'inspect') s.inspecting = t < 0.55
      if ((name === 'phone-turn' || name === 'phone-right-turn') && frame === Math.round(0.29 * hz)) phone.tap(true)
      if (name === 'radio-shift' && t >= 0.49) s.gear = 2
      if (name === 'stalk-horn') s.horn = t >= 0.177 && t < 0.39
      if ((name === 'lights-signal' || name === 'phone-signal') && frame === Math.round(0.248 * hz))
        controls.select(-1)
      if (name === 'tap-twice' && frame === Math.round(0.226 * hz)) phone.tap(false)
      if (name.startsWith('brake-')) s.handbrake = t < 0.426
      if (name === 'dial-brake') s.handbrake = t >= 0.634 && t < 1.89
      if ((name === 'brake-shift' || name === 'ignition-shift') && t > 0.313) s.gear = 2
      if (name === 'brake-tune' && frame === Math.round(0.268 * hz)) arms.operate('tune', 1)
      car.update(s)
      frames.push(measure(name, t + dt, frames.at(-1), s))
      if (shots && t >= photo[name] && !captures[name]) {
        const { view, city, state } = game
        view.mode = s.cockpit ? 1 : 0
        view.reset()
        view.update(dt, state, car, city)
        view.draw()
        captures[name] = view.renderer.domElement.toDataURL('image/jpeg', 0.96)
      }
    }
  }
  const any = (name, test) => check(scenes[name].some(test), name + ': gesture never activated')
  any('lock', f => f.steer > PARK_LOCK - 0.003)
  for (const [i, f] of scenes.lock.entries()) {
    check(Math.abs(f.angle) <= 2.51, 'steering wheel spins past its animation range')
    const prev = scenes.lock[i - 1]
    if (prev) check(abs(f.angle - prev.angle) <= 10.45 * dt + 1e-6, 'steering wheel outruns either hand')
  }
  any('lock', f => f.steer < 0.003 - PARK_LOCK)
  for (const i of [0, 1]) any('lock', f => f.regrip[i] > 0.3)
  for (const p of ['accept', 'decline', 'phone-turn', 'phone-right-turn'])
    any(p, f => f.right[4] > 0.95 && f.metrics.rightHandPhoneGap < 1)
  for (const k of ['horn', 'stalk-horn', 'phone-horn', 'horn-turn', 'horn-right-turn']) any(k, f => f.horn > 0.95)
  any('parking', f => f.brake > 0.95)
  for (const k of ['brake-shift', 'ignition-shift']) any(k, f => f.right[1] > 0.95 && f.gesture === 'shift')
  any('brake-tune', f => f.right[2] > 0.95)
  any('dial-brake', f => f.brake > 0.95 && f.right[1] > 0.95)
  for (const k of ['phone-signal', 'lights-signal']) any(k, f => f.reach > 0.95 && f.t > 0.51)
  for (const p of ['left', 'right', 'lights', 'hazard']) any(p, f => f.reach > 0.95)
  any('camera', f => !f.cockpit)
  any('camera', f => f.t > 1 && f.cockpit)
  for (const p of ['shift', 'reverse', 'radio-shift'])
    any(p, f => f.right[1] > 0.95 && abs(f.metrics.rightHandKnobGap) < 2)
  for (const p of ['power', 'volume', 'tune', 'power-second', 'power-third', 'volume-second', 'tune-reverse'])
    any(p, f => f.right[2] > 0.95 && abs(f.metrics.dialGap) < 3)
  return { hz, aspect, scenes, failures, captures, cigarette: !!cig, cuff: grids[0].cuff.length, sides: grids[0].sides }
}
