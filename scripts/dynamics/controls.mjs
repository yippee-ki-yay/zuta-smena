// Drop one key tap between two visual frames, then drive through the normal
// pointer and gamepad paths. The haptic device here records API calls only.
// With Vite running on 5173: node scripts/dynamics/controls.mjs
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist'] })
const messages = []
async function init(touch) {
  const page = await browser.newPage({
    hasTouch: touch,
    reducedMotion: 'no-preference',
    viewport: touch ? { width: 892, height: 412 } : { width: 1440, height: 900 },
  })
  page.on('pageerror', e => messages.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') messages.push(m.text().slice(0, 150))
  })
  await page.routeWebSocket('ws://127.0.0.1:5173/**', w => w.send(JSON.stringify({ type: 'connected' })))
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = fn => (fn.name === 'frame' && window.game ? 0 : raf(fn))
    window.pulses = []
    window.controller = 'denied'
    window.pad = {
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      vibrationActuator: {
        async playEffect(type, data) {
          pulses.push({ type, ...data })
          return 'complete'
        },
        async reset() {
          pulses.push({ type: 'reset' })
          return 'complete'
        },
      },
    }
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => {
        if (controller === 'denied') throw new DOMException('Disabled by the host', 'SecurityError')
        return controller === 'connected' ? [pad] : []
      },
    })
  })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await page.waitForFunction(() => !!window.game, null, { timeout: 60000 })
  await page.waitForTimeout(350)
  await page.evaluate(() => {
    const { state: s, view: v, physics: p, input, car } = game
    window.restart = (speed = 0) => {
      const { x, y, z, heading } = window.start
      p.reset(x, y, z, heading, speed)
      input.clear()
    }
    window.start = { x: s.x, y: s.y, z: s.z, heading: s.heading }
    // The real input and vehicle run at every frame, with GPU submissions
    // skipped for repeatable fast-forward between the checks.
    v.draw = () => {}
    car.renderMirror = () => false
    window.sample = (frames = 1, hz = 60) => {
      for (let i = 0; i < frames; i++) game.tick(1 / hz)
      const root = game.phone.wrapper,
        bounds = root.getBoundingClientRect()
      return {
        speed: s.speed,
        steer: s.steer,
        gear: s.gear,
        power: s.engineLoad,
        hand: s.wheelSpeeds[2],
        shift: s.shifting,
        road: s.surface,
        brake: s.braking,
        phone: [root.dataset.state, bounds.width, bounds.height],
        view: v.mode,
        honk: car.arms.honking,
        traces: pulses.length,
        render: car.root.position.toArray(),
      }
    }
    restart()
    sample(1, 120)
  })
  return page
}
try {
  const page = await init(false)
  const start = await page.evaluate(() => sample())
  assert.equal(start.phone[0], 'offer')
  assert.ok(start.phone[1] >= 125 && start.phone[2] >= 226)
  assert.equal(start.view, 1)
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(() => sample().view), 0)
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(() => sample().view), 1)
  await page.keyboard.press('d')
  await page.keyboard.press('w')
  await page.keyboard.press('h')
  // The horn sounds when the driver's hand reaches the centre pad.
  const keys = await page.evaluate(() => [sample(1, 240), sample(1, 240), sample(12), sample(20)])
  assert.equal(keys[0].steer, 0)
  assert.ok(keys[1].steer > 0 && keys[1].power > 0 && !keys[1].honk && keys[2].honk, JSON.stringify(keys))
  assert.ok(Math.abs(keys[3].steer) < 0.0001 && keys[3].traces === 0 && !keys[3].honk)
  console.log('Quick taps at 240 Hz, horn, camera cycle and gamepad permission fallback OK')
  const drive = await page.evaluate(() => {
    controller = 'connected'
    restart(9)
    pad.axes[0] = 0.125
    pad.buttons[7].value = 0.62
    const creep = sample(12)
    pad.axes[0] = -0.42
    const turn = sample(12)
    pad.axes[0] = 0
    pad.buttons[12].value = 1
    const shift = sample(1)
    pad.buttons[12].value = 0
    const next = sample(31)
    pad.buttons[7].value = 0
    pad.buttons[0].value = 1
    const skid = sample(17)
    pad.buttons[0].value = 0
    const recover = sample(12)
    return { creep, turn, shift, next, skid, recover, events: pulses.slice() }
  })
  const { creep, turn, shift, next, skid, recover, events } = drive
  assert.ok(Math.abs(creep.steer) < 0.001 && creep.power > 0.45 && creep.power < 0.63)
  assert.ok(turn.steer < -0.025 && turn.speed > 9)
  assert.ok(shift.shift && shift.gear === 2 && !next.shift && next.gear === 2)
  assert.ok(Math.abs(skid.hand) < 0.2 && skid.speed > 6 && recover.hand > 4)
  assert.ok(events.some(e => e.type === 'dual-rumble' && e.strongMagnitude > 0.125))
  console.log(
    'Analogue steering and throttle, shift, handbrake lock and release OK,',
    events.length,
    'motor commands'
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => matchMedia('(prefers-reduced-motion:reduce)').matches)
  const quiet = await page.evaluate(() => {
    restart(11)
    pulses.length = 0
    pad.buttons[0].value = 1
    const stop = sample(20)
    pad.buttons[0].value = 0
    controller = 'unplugged'
    return [stop, sample(30)]
  })
  assert.ok(quiet[0].brake && Math.abs(quiet[0].hand) < 0.1 && quiet[1].traces === 0 && !quiet[1].brake)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.keyboard.down('s')
  const keyBrake = await page.evaluate(() => sample(20))
  assert.ok(keyBrake.brake && keyBrake.traces === 0)
  await page.keyboard.up('s')
  await page.keyboard.press('Escape')
  const paused = await page.evaluate(() => sample(10))
  assert.equal(paused.speed, keyBrake.speed)
  console.log('Reduced motion, disconnect, keyboard fallback and pause OK')
  await page.close()
  const phone = await init(true)
  await phone.locator('[data-hold=KeyA]').tap()
  await phone.locator('[data-hold=KeyW]').tap()
  const touch = await phone.evaluate(() => [sample(1, 60), sample(50)])
  assert.ok(touch[0].steer < 0 && touch[0].power > 0, JSON.stringify(touch))
  assert.ok(Math.abs(touch[1].steer) < 1e-5 && touch[1].power === 0)
  assert.equal(await phone.locator('.touch-controls .held').count(), 0)
  console.log('Touch tap, release and steering recenter OK')
  assert.deepEqual(messages, [])
} finally {
  await browser.close()
}
