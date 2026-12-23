import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ControllerFeedback } from '../src/driver/rumble'
import type { VehicleState } from '../src/physics'

type Motor = Pick<GamepadHapticActuator, 'playEffect' | 'reset'>
const sample = () => ({
  wheelLoad: [2280, 2280, 1520, 1520],
  wheelSurfaces: ['road', 'road', 'road', 'road'] as VehicleState['wheelSurfaces'],
  skids: [0, 0, 0, 0], speed: 15, sideSpeed: 0, gear: 2 as const,
  impacts: [] as VehicleState['impacts'], shifting: false,
})
function controller() {
  const pulses: GamepadEffectParameters[] = []
  let resets = 0
  const motor: Motor = {
    async playEffect(type, params) {
      assert.equal(type, 'dual-rumble')
      pulses.push(params!)
      return 'complete'
    },
    async reset() { resets++; return 'complete' },
  }
  return { pulses, motor, resets: () => resets }
}

test('smooth tarmac stays quiet, front and rear loss of grip feel different and lifting a tyre ends the cue', () => {
  const feedback = new ControllerFeedback()
  const { pulses, motor } = controller()
  const s = sample()
  for (let i = 0; i < 240; i++) feedback.step(1 / 120, s, motor)
  assert.equal(pulses.length, 0)
  s.skids[0] = 1
  feedback.step(.1, s, motor)
  assert.ok(pulses[0].weakMagnitude! > .15 && !pulses[0].strongMagnitude)
  s.wheelLoad[0] = 0
  feedback.step(.1, s, motor)
  assert.equal(pulses.length, 1)
  s.skids[2] = 1
  feedback.step(.1, s, motor)
  assert.ok(pulses[1].strongMagnitude! > .1 && !pulses[1].weakMagnitude)
})

test('kerbs, shifting and a strong collision are distinct, pulses are bounded and pausing stops a motor', () => {
  const feedback = new ControllerFeedback()
  const { pulses, motor, resets } = controller()
  const s = sample()
  feedback.step(.02, s, motor)
  s.wheelLoad[2] *= 2.2
  feedback.step(.02, s, motor)
  s.shifting = true
  feedback.step(.1, s, motor)
  s.shifting = false
  feedback.step(.1, s, motor)
  s.impacts.push({ energy: .86 } as VehicleState['impacts'][number])
  feedback.step(.01, s, motor)
  assert.equal(pulses.length, 3)
  assert.ok(pulses[1].strongMagnitude! < pulses[0].strongMagnitude!)
  assert.ok(pulses[2].strongMagnitude! > pulses[0].strongMagnitude!)
  assert.ok(pulses.every(p => p.duration! <= 120 && p.strongMagnitude! <= .8 && p.weakMagnitude! <= .5))
  feedback.reset()
  feedback.step(.04, s)
  assert.equal(resets(), 1)
  assert.equal(pulses.length, 3)
})

test('rumble stays rate limited, tolerates missing support and recovers when a new controller is used', async () => {
  const feedback = new ControllerFeedback()
  const s = { ...sample(), skids: [1, 1, 0, 0] }
  const { pulses, motor } = controller()
  let attempts = 0
  const unsupported: Motor = {
    ...motor,
    async playEffect() { attempts++; throw new Error('Controller has no motor') },
  }
  feedback.step(.1, s)
  feedback.step(.1, s, unsupported)
  await Promise.resolve()
  feedback.step(.1, s, unsupported)
  assert.equal(attempts, 1)
  for (let i = 0; i < 144; i++) feedback.step(1 / 144, s, motor)
  assert.ok(pulses.length >= 12 && pulses.length <= 17)
})

