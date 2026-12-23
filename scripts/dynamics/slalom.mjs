// Repeated steering reversals on a flat closed course. Speeds are entry
// speeds in km/h. The throttle controller follows the same target in each
// pair of mirrored runs, without changing the car's applied velocity.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createPhysics } from '../../src/physics.ts'
let grip = 1
const p = await createPhysics(
  () => ({ y: 0, surface: 'road', grip }),
  () => []
)
const s = p.state
p.setTransmission('manual')
const deg = 180 / Math.PI,
  sim = []
try {
  const controls = { steer: 0, brake: 0, throttle: 0, handbrake: false }
  // Four cycles at two stick amplitudes, with the rack released for the
  // last 1.7 s. Residual yaw is the maximum rate over the last 0.5 s.
  for (const load of [0, 1])
    for (grip of [1, 0.72])
      for (const kmh of [25, 50, 70, 90, 110, 130])
        for (const freq of [0.35, 0.52, 0.68])
          for (const amplitude of [0.66, 1])
            for (const sign of [-1, 1]) {
              const speed = kmh / 3.6
              p.setPassenger(load)
              p.reset(0, 0, 0, 0, speed)
              let slip = 0,
                yaw = 0,
                lateral = 0,
                speedmin = speed,
                residual = 0,
                saturation = 0,
                roll = 0,
                lifted = 0,
                excursion = 0
              const start = 0.35,
                end = 4 / freq + start
              for (let i = 0; i < (end + 1.7) * 120; i++) {
                const t = i / 120
                controls.steer =
                  t >= start && t < end ? Math.sin(2 * Math.PI * freq * (t - start)) * amplitude * sign : 0
                controls.throttle = Math.max(0, Math.min(1, 0.25 + (speed - s.speed) * 0.8))
                p.step(1 / 120, controls)
                if (!Number.isFinite(s.x + s.z + s.speed + s.steer + s.roll + s.heading)) throw Error('NaN')
                slip = Math.max(slip, Math.abs(Math.atan2(s.sideSpeed, s.speed)) * deg)
                yaw = Math.max(yaw, Math.abs(s.yawRate) * deg)
                lateral = Math.max(lateral, Math.abs(s.lateralG))
                speedmin = Math.min(speedmin, s.speed)
                if (t > end + 1.2) residual = Math.max(residual, Math.abs(s.yawRate) * deg)
                saturation = Math.max(saturation, s.slip)
                if (Math.min(...s.wheelLoad) <= 0) lifted++
                roll = Math.max(roll, Math.abs(Math.atan2(s.travel[1] - s.travel[0], 1.32)) * deg)
                excursion = Math.max(excursion, Math.abs(s.heading) * deg)
              }
              sim.push({
                kmh,
                grip,
                load,
                freq,
                amplitude,
                sign,
                slip,
                yaw,
                lateral,
                speedmin,
                residual,
                saturation,
                roll,
                lifted,
                excursion,
                x: s.x,
                z: s.z,
                heading: s.heading,
              })
            }
} finally {
  p.dispose()
}
const folder = 'artifacts/dynamics/current'
mkdirSync(folder, { recursive: true })
const units = {
  slip: 'deg',
  yaw: 'deg/s',
  lateral: 'g',
  roll: 'deg',
  lifted: 'steps',
  excursion: 'deg',
  speedmin: 'm/s',
  residual: 'deg/s',
  x: 'm',
  z: 'm',
  heading: 'rad',
  freq: 'Hz',
  kmh: 'km/h',
}
writeFileSync(folder + '/slalom.json', JSON.stringify({ units, sim }, null, 2) + '\n')
for (let i = 0; i < sim.length; i += 2) {
  const a = sim[i],
    b = sim[i + 1]
  for (const key of ['x', 'z', 'heading', 'slip', 'yaw', 'residual', 'roll', 'lateral']) {
    const sign = key === 'x' || key === 'heading' ? -1 : 1
    assert.ok(Math.abs(a[key] - sign * b[key]) < 0.003, 'Asymmetric response in pair ' + i / 2 + ' for ' + key)
  }
  for (const run of [a, b]) {
    assert.ok(run.speedmin > 0 && run.slip < 24 && run.excursion < 90, 'Uncommanded spin on run ' + i)
    assert.ok(run.residual < 6, 'Yaw did not settle on run ' + i)
    assert.equal(run.lifted, 0)
    assert.ok(run.lateral > 0.15 && run.lateral < 1.2, 'Unexpected cornering force on run ' + i)
  }
}
for (const id of ['slip', 'yaw', 'residual', 'lateral', 'lifted', 'roll', 'excursion']) {
  let point = sim.reduce((a, b) => (a[id] >= b[id] ? a : b))
  console.log(id, Math.round(point[id] * 1e4) / 1e4, units[id], {
    kmh: point.kmh,
    grip: point.grip,
    freq: point.freq,
    amplitude: point.amplitude,
    passenger: !!point.load,
  })
}
console.log(sim.length, 'runs')
