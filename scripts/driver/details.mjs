// Check the wrist and cigarette on the production player rig. Advance time
// deterministically on Vite's dev build without publishing any test hooks.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' || /INVALID_|NaN|CONTEXT_LOST/.test(m.text())) errors.push(m.text().slice(0, 230))
  })
  await page.routeWebSocket('ws://127.0.0.1:*/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
  await page.addInitScript(() => {
    const frame = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => (window.game && f.name === 'frame' ? 0 : frame(f))
    localStorage.setItem('bg45.settings', JSON.stringify({ quality: 1, muted: true, transmission: 'manual', gearbox: true }))
  })
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.game, undefined, { timeout: 45000 })
  await page.evaluate(() => {
    const g = game,
      a = g.car.arms,
      w = a.watch,
      c = a.cigarette
    const draw = g.view.draw.bind(g.view),
      mirror = g.car.renderMirror.bind(g.car)
    let render = true
    g.view.draw = (...args) => {
      if (render) draw(...args)
    }
    g.car.renderMirror = (...args) => render && mirror(...args)
    window.sample = (steps, action) => {
      if (action) g.command(action)
      for (let i = 0; i < steps; i++) {
        render = i >= steps - 3
        g.tick(1 / 30)
      }
      const canvas = w.digits.map.image
      const buffer = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let hash = 0
      for (const v of buffer) hash = Math.imul(hash ^ v, 16777619)
      const map = a.left.arm.mesh.material.map
      return {
        hud: document.querySelector('#time span').textContent,
        minute: a.minuteOfDay,
        hash,
        seconds: w.last,
        uploads: w.digits.map.version,
        crystal: w.printed.map.version,
        emission: w.digits.emissiveIntensity,
        atlas: [map.image.width, map.image.height],
        visible: c.mesh.visible,
        smoke: c.plume.mesh.visible,
        heat: c.intensity,
        draws: g.view.pipeline.stats.calls,
        gl: g.view.renderer.getContext().getError(),
      }
    }
  })
  const take = async (n, action) => {
    const data = await page.evaluate(([n, action]) => window.sample(n, action), [n, action])
    assert.equal(data.gl, 0)
    assert.ok(data.draws > 0 && data.visible)
    assert.deepEqual(data.atlas, [2048, 2048])
    const [h, m] = data.hud.split(':').map(Number)
    assert.equal(data.minute, h * 60 + m)
    return data
  }
  const initial = await take(8),
    still = await take(10),
    tick = await take(18)
  assert.ok(initial.smoke)
  assert.equal(initial.hud, '22:00')
  assert.equal(initial.hash, still.hash)
  assert.notEqual(tick.hash, still.hash)
  assert.notEqual(initial.heat, still.heat)
  assert.equal(tick.uploads, initial.uploads + 1)
  assert.equal(tick.crystal, initial.crystal)
  const minute = await take(1770)
  assert.equal(minute.hud, '22:01')
  assert.equal(minute.uploads, initial.uploads + 60)
  assert.equal((await take(45, 'pause')).hash, minute.hash)
  assert.notEqual((await take(45, 'pause')).hash, minute.hash)
  assert.equal((await take(12, 'camera')).smoke, false)
  assert.equal((await take(12, 'camera')).smoke, true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal((await take(15)).smoke, false)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const day = await take(18, 'time')
  assert.equal(day.hud, '14:30')
  assert.ok(day.smoke && day.emission < initial.emission)
  assert.equal((await take(18, 'time')).hud, '18:45')
  assert.equal((await take(18, 'time')).hud, '22:00')
  assert.deepEqual(errors, [])
  console.log(
    'Passed clock, one LCD upload per second, pause, two cameras, reduced motion, all three lighting presets.'
  )
} finally {
  await browser.close()
}
