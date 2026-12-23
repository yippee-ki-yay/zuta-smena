// Reproducible handling runs on a flat test surface. No browser clock,
// traffic, navigation, collision geometry or camera smoothing in these data.
// node --import tsx scripts/dynamics/handling.mjs [output] [physics module]
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const output = process.argv[2] || 'artifacts/dynamics/current'
const { createPhysics } = await import(pathToFileURL(resolve(process.argv[3] || 'src/physics.ts')).href)
const hz = 120,
  dt = 1 / hz,
  deg = 180 / Math.PI
const no = { steer: 0, throttle: 0, brake: 0, handbrake: false, brakeOnly: true }
const flat = { surface: 'road', grip: 1, y: 0 }
const wet = { ...flat, grip: 0.72 },
  grass = { ...flat, surface: 'grass' },
  verge = { ...grass, grip: 0.78 }
const pad = [0, 0, 0, 0]
let floor = () => flat
const p = await createPhysics(
  (x, z) => floor(x, z),
  () => []
)
const round = x => (typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x)
const scenarios = []
function run(name, speed, duration, control, options = {}) {
  floor = options.surface || (() => flat)
  p.setTransmission(options.mode || 'manual')
  p.reset(0, 0, 0, 0, speed / 3.6)
  if (options.load !== undefined) {
    // Let the four springs settle before releasing the brakes.
    p.setPassenger(options.load)
    for (let i = 0; i < hz * 2; i++) p.step(dt, { ...no, brake: 1 })
  }
  const s = p.state
  let distance = 0,
    peakG = 0,
    peakSlip = 0,
    maxBodyAngle = 0,
    peakRoll = 0,
    peakPitch = 0,
    peakYaw = 0,
    stopTime = 0,
    stopDistance = 0,
    limit = 0
  let lastH = s.heading,
    turn = 0,
    maxTurn = 0,
    maxWheelspin = 0,
    maxRack = 0
  const traces = [],
    times = {},
    changes = []
  for (let i = 0; i < Math.round(duration * hz); i++) {
    const t = i / hz,
      x = s.x,
      z = s.z,
      h = s.heading,
      vx = s.vx,
      vz = s.vz,
      v = s.speed,
      g = s.gear
    const input = { ...no, ...control(t, s) }
    p.step(dt, input)
    distance += Math.hypot(s.x - x, s.z - z)
    if (s.gear !== g) changes.push([round(t), s.gear, round(v * 3.6)])
    const yaw = Math.atan2(Math.sin(s.heading - lastH), Math.cos(s.heading - lastH)) / dt
    turn += yaw * dt
    lastH = s.heading
    const side = s.vx * Math.cos(s.heading) + s.vz * Math.sin(s.heading)
    const slip = Math.atan2(side, Math.max(Math.abs(s.speed), 0.8))
    const ax = (((s.vx - vx) * Math.sin(h) - (s.vz - vz) * Math.cos(h)) * hz) / 9.81
    const ay = (((s.vx - vx) * Math.cos(h) + (s.vz - vz) * Math.sin(h)) * hz) / 9.81
    const roll = ((s.travel[0] + s.travel[2] - s.travel[1] - s.travel[3]) / (2 * 1.32)) * deg
    const pitch = ((s.travel[0] + s.travel[1] - s.travel[2] - s.travel[3]) / 4.3) * deg
    maxBodyAngle = Math.max(maxBodyAngle, Math.abs(slip) * deg)
    maxTurn = Math.max(maxTurn, Math.abs(turn * deg))
    peakYaw = Math.max(peakYaw, Math.abs(yaw) * deg)
    peakRoll = Math.max(peakRoll, Math.abs(roll))
    peakPitch = Math.max(peakPitch, Math.abs(pitch))
    peakSlip = Math.max(peakSlip, s.slip)
    peakG = Math.max(peakG, Math.abs(ay))
    maxRack = Math.max(maxRack, Math.abs(s.steer) * deg)
    maxWheelspin = Math.max(maxWheelspin, ...(s.wheelSpeeds ?? [s.speed]).map(w => Math.abs(w - s.speed)))
    if (!stopTime && speed > 5 && Math.hypot(s.vx, s.vz) < 0.1) {
      stopTime = t + dt
      stopDistance = distance
    }
    for (const k of [30, 50, 80, 100, 120, 130]) if (s.speed * 3.6 >= k && !times[k]) times[k] = round(t + dt)
    const wheels = s.wheelSpeeds ?? [s.speed, s.speed, s.speed, s.speed]
    if (i % 4 === 3)
      traces.push(
        [
          t + dt,
          s.x,
          s.z,
          s.speed * 3.6,
          side,
          turn * deg,
          yaw * deg,
          slip * deg,
          ax,
          ay,
          s.steer * deg,
          roll,
          pitch,
          s.slip,
          s.rpm,
          s.gear,
          ...wheels,
          ...(s.slipRatios ?? pad),
          ...(s.slipAngles ?? pad),
          ...(s.wheelLoad ?? pad),
          input.steer,
          input.throttle,
          input.brake,
          Number(input.handbrake),
          Math.hypot(s.vx, s.vz) * 3.6,
        ].map(round)
      )
    limit = Math.max(limit, s.speed * 3.6)
    assert.ok(Number.isFinite(s.speed + s.rpm + ax + ay + turn + s.slip))
  }
  const metrics = {
    x: s.x,
    z: s.z,
    kmh: s.speed * 3.6,
    top: limit,
    distance,
    stopTime,
    stopDistance,
    turn: turn * deg,
    maxTurn,
    peakG,
    peakSlip,
    peakYaw,
    maxBodyAngle,
    maxRack,
    peakRoll,
    peakPitch,
    maxWheelspin,
  }
  const row = {
    name,
    speed,
    duration,
    metrics: Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, round(v)])),
    times,
    changes,
    traces,
  }
  scenarios.push(row)
  const f = v => v.toFixed(2)
  console.log(
    name.padEnd(19),
    'km/h',
    f(metrics.kmh),
    '0–100',
    times[100] ?? '-',
    'stop',
    f(stopDistance),
    'x',
    f(s.x),
    'yaw°',
    f(metrics.turn),
    'sideslip°',
    f(maxBodyAngle),
    'g',
    f(peakG),
    'spin',
    f(maxWheelspin)
  )
}
const grid = () => ({ throttle: 1 })
function shift(t, s) {
  if (s.rpm >= 5780 && !s.shifting && s.gear > 0 && s.gear < 4) p.shift(s.gear + 1)
  return grid()
}
const pedal =
  (d = 1) =>
  () => ({ brake: d })
try {
  run('auto', 0, 144, grid, { mode: 'auto' })
  run('manual', 0, 55, shift)
  run('wet-start', 0, 5, grid, { surface: () => wet })
  run('split-start', 0, 4, grid, { surface: x => (x < 0 ? grass : flat) })
  run('wet-verge', 0, 4, grid, { surface: x => (x < 0 ? verge : wet) })
  for (const speed of [50, 80, 100])
    for (const surface of [flat, wet]) {
      run(
        'stop-' + speed + '-' + (surface === flat ? 'dry' : 'wet'),
        speed,
        7,
        () => ({ brake: 1, digitalPedals: true }),
        { surface: () => surface }
      )
    }
  run('lock', 80, 6, pedal())
  run('split-brake', 60, 6, () => ({ brake: 1, digitalPedals: true }), { surface: x => (x < 0 ? grass : flat) })
  for (const v of [30, 50, 90])
    run('tap-' + v, v, 1.5, t => ({ throttle: 0.32, steer: t < 0.15 ? 1 : 0, digitalSteer: true }))
  for (const v of [50, 90])
    run('swerve-' + v, v, 3.5, t => ({
      throttle: 0.23,
      steer: t < 0.44 ? 1 : t < 0.93 ? -1 : 0,
      digitalSteer: true,
    }))
  run('constant-arc', 55, 4, () => ({ steer: 0.47, throttle: 0.45 }))
  run('wet-arc', 55, 4, () => ({ steer: 0.47, throttle: 0.45 }), { surface: () => wet })
  run('trail-brake', 70, 4.8, t => ({ steer: t > 1.75 ? 0 : 0.55, brake: t < 0.3 ? 0 : 0.51 }))
  run('handbrake', 50, 4, t => ({
    steer: t < 0.85 ? 1 : t < 1.25 ? -0.6 : 0,
    handbrake: t >= 0.35 && t < 0.85,
    throttle: t > 0.89 ? 0.58 : 0,
  }))
  run('lift', 65, 4, t => ({ steer: t < 2.15 ? 0.68 : 0, throttle: t < 1.28 ? 0.8 : 0 }))
  run('crawl', 10, 4, () => ({ steer: 1, throttle: 0.109 }))
  if (p.setPassenger) {
    const launch = () => ({ throttle: 1, digitalPedals: true })
    run('driver', 0, 4, launch, { load: 0 })
    run('passenger', 0, 4, launch, { load: 1 })
  }
} finally {
  p.dispose()
}
const columns =
  'time x z kmh lateralSpeed heading yawRate sideslip longG latG steer roll pitch skid rpm gear wheelFL wheelFR wheelRL wheelRR ratioFL ratioFR ratioRL ratioRR angleFL angleFR angleRL angleRR loadFL loadFR loadRL loadRR steerInput throttle brake handbrake groundKmh'.split(
    ' '
  )
mkdirSync(output, { recursive: true })
writeFileSync(output + '/handling.json', JSON.stringify({ columns, scenarios }))
writeFileSync(
  output + '/metrics.json',
  JSON.stringify(
    scenarios.map(({ traces, ...r }) => r),
    null,
    2
  )
)
