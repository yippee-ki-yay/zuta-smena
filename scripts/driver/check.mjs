/** Inspect the real driver's poses without depending on the headless
 *  renderer keeping up with a particular frame rate. */
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--no-first-run',
  ],
})
fs.mkdirSync('artifacts', { recursive: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.routeWebSocket('ws://127.0.0.1:5173/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
let errors = 0
page.on('pageerror', e => {
  errors++
  console.error(e.stack)
})
page.on('console', m => {
  if (m.type() === 'error') {
    errors++
    console.error(m.text().slice(0, 560))
  }
})
const check = async label => {
  await page.waitForTimeout(100)
  await page.screenshot({ path: 'artifacts/cab-' + label + '.jpg', quality: 96 })
  const data = await page.evaluate(() => {
    const { arms: a } = game.car
    const pose = a.right.hand
    return [
      a.current?.action || 'idle',
      a.elapsed.toFixed(3),
      pose.position.toArray().map(x => +x.toFixed(3)),
      pose.morphTargetInfluences.map(x => +x.toFixed(2)),
    ]
  })
  console.log(label, ...data)
}
const until = t =>
  page.evaluate(n => {
    window.advance = n
  }, t)
const pose = async (t, label) => {
  await until(t)
  await page.waitForFunction(() => advance < 0.001, null, { timeout: 4500 })
  if (label) await check(label)
}
const front = async () => {
  await page.evaluate(() => {
    const { car, view } = game
    const old = view.update.bind(view)
    view.mode = 0
    view.reset()
    view.update = (...args) => {
      old(...args)
      const { camera: c } = view
      const at = (x, y, z) =>
        car.root.position.clone().add(c.position.clone().set(x, y, z).applyQuaternion(car.root.quaternion))
      c.fov = 35
      c.position.copy(at(-0.58, 1.367, -2.14))
      c.lookAt(at(-0.142, 0.974, 0))
      c.updateProjectionMatrix()
    }
    document.getElementById('hud')?.style.setProperty('visibility', 'hidden')
  })
  await check('driver')
}
const rear = async () => {
  await page.evaluate(() => {
    const { car, view } = game
    const old = view.update.bind(view)
    view.mode = 0
    view.reset()
    view.update = (...args) => {
      old(...args)
      const { camera: c } = view
      c.fov = 37
      c.position
        .copy(car.root.position)
        .add(c.position.clone().set(0.47, 0.935, 2.76).applyQuaternion(car.root.quaternion))
      c.lookAt(
        car.root.position.clone().add(c.position.clone().set(0, 0.581, 1.657).applyQuaternion(car.root.quaternion))
      )
      c.updateProjectionMatrix()
    }
    document.getElementById('hud')?.style.setProperty('visibility', 'hidden')
  })
  await check('plate')
}
try {
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.game, null, { timeout: 30000 })
  await page.waitForTimeout(860)
  assert.equal(await page.evaluate(() => game.view.mode), 1)
  if (process.argv.includes('--rear')) await rear()
  else {
    assert.equal(await page.evaluate(() => game.view.time), 2)
    await check('idle')
    await page.keyboard.press('KeyT')
    await page.waitForTimeout(310)
    assert.equal(await page.evaluate(() => game.view.time), 0)
    await check('day')
    await page.evaluate(() => {
      game.view.reset()
      game.view.orbit = 1.313
      game.view.hold = 7
      game.view.tilt = 0.087
    })
    await page.waitForTimeout(200)
    await check('seat')
    await page.evaluate(() => game.view.reset())
    await page.waitForTimeout(225)
    await page.evaluate(() => {
      const { arms: a } = game.car
      window.advance = 0
      const update = a.update.bind(a)
      a.update = (s, angle) => {
        const dt = Math.min(1 / 30, window.advance)
        window.advance -= dt
        if (dt > 0) update({ ...s, dt }, angle)
      }
    })
    await page.keyboard.press('Enter')
    await pose(0.185, 'phone-reach')
    await pose(0.205, 'phone')
    assert.ok(await page.evaluate(() => game.car.arms.right.hand.morphTargetInfluences[4] > 0.98))
    await pose(0.206, 'phone-return')
    await pose(0.45)
    await page.keyboard.press('Backspace')
    await page.keyboard.press('KeyE')
    await pose(0.191, 'reach')
    await pose(0.144, 'shift')
    assert.equal(await page.evaluate(() => game.state.gear), 2)
    assert.ok(await page.evaluate(() => game.car.arms.right.hand.morphTargetInfluences[1] > 0.99))
    await pose(0.175, 'second')
    await pose(0.59)
    await page.keyboard.press('KeyK')
    await pose(0.437, 'power')
    assert.ok(await page.evaluate(() => game.car.arms.right.hand.morphTargetInfluences[2] > 0.99))
    await pose(0.329, 'twist')
    await pose(0.744)
    await page.keyboard.press('BracketRight')
    await pose(0.55, 'station')
    await pose(0.93)
    await page.keyboard.down('KeyH')
    await pose(0.09, 'horn-reach')
    await pose(0.15, 'horn')
    assert.ok(await page.evaluate(() => game.car.arms.honking && game.car.arms.hornTravel > 0.99))
    await page.keyboard.up('KeyH')
    await pose(0.82)
    assert.ok(await page.evaluate(() => !game.car.arms.honking && !game.car.arms.hornTravel))
    await page.keyboard.press('KeyL')
    await pose(0.293, 'lights')
    await pose(0.76)
    await page.keyboard.press('Slash')
    await pose(0.372, 'hazard')
    await pose(0.73)
    await page.keyboard.press('Period')
    await pose(0.19, 'turn-signal')
    await pose(0.66)
    await page.keyboard.down('Space')
    await pose(0.31, 'handbrake')
    await page.keyboard.up('Space')
    await pose(0.65)
    await page.keyboard.down('KeyA')
    await pose(0.75, 'turning')
    await page.keyboard.up('KeyA')
    await pose(0.96)
    await page.keyboard.press('KeyT')
    await page.keyboard.press('KeyT')
    await pose(0.65, 'night')
    assert.equal(await page.evaluate(() => game.view.time), 2)
    await page.keyboard.press('KeyK')
    await pose(0.52, 'night-dial')
    await pose(1)
    await page.keyboard.press('KeyT')
    await page.keyboard.press('KeyC')
    await pose(0.22, 'chase')
    await front()
    await rear()
  }
  assert.equal(errors, 0)
} finally {
  await browser.close()
}
