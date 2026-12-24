// Keyboard, WebGL and persistent economy smoke test. Run with local Vite.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
const dir = process.argv[2] || 'artifacts/road-test'
const base = process.env.GAME_URL || 'http://127.0.0.1:5173/'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})
const errors = []
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  p.on('pageerror', err => {
    errors.push(err.message)
    console.error(String(err.stack).slice(0, 650))
  })
  p.on('console', m => {
    if (m.type() === 'error' || /GL_INVALID|NaN|CONTEXT_LOST/.test(m.text())) {
      errors.push(m.text().slice(0, 510))
      console.error(errors.at(-1))
    }
  })
  await p.routeWebSocket('ws://127.0.0.1:*/**', s => s.send(JSON.stringify({ type: 'connected' })))
  await p.addInitScript(() => {
    localStorage.setItem('bg45.settings', JSON.stringify({ quality: 1, transmission: 'manual', gearbox: true }))
    const frame = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = cb => (window.game && cb.name === 'frame' ? 0 : frame(cb))
  })
  const step = async (frames = 1, slow = false) =>
    p.evaluate(
      async ([frames, slow]) => {
        const g = window.game
        for (let j = 0; j < frames; j++) {
          g.tick(1 / 60)
          if (slow && j % 4 === 3) await new Promise(requestAnimationFrame)
        }
        const {
          view: v,
          taxi: { book: b },
          state: s,
        } = g
        return {
          lit: v.lights,
          high: v.highBeam,
          dark: v.flashDark,
          intensity: v.headlights.map(l=>l.intensity),
          range: v.headlights[0].distance,
          nitro: b.nitro,
          price: b.refillPrice,
          cash: b.dinars,
          health: b.health,
          saved: JSON.parse(localStorage.getItem('zuta-smena.counter.v2') || '{}').nitro,
          speed: s.speed,
          boost: s.boost,
          jet: g.car.root.getObjectByName('Exhaust plume').visible,
          gl: v.renderer.getContext().getError(),
        }
      },
      [frames, slow]
    )
  const photo = async name => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
  const ready = async () => {
    await p.waitForFunction(() => !!window.game, null, { timeout: 55000 })
    await p.waitForTimeout(550)
    await step(15, true)
  }
  await p.goto(base)
  await ready()
  const before = await step()
  assert.equal(before.health, 4000)
  assert.equal(before.nitro, 6)
  assert.equal(before.gl, 0)
  assert.equal(before.high, false)
  assert.ok(before.lit)
  await photo('idle')
  await p.keyboard.press('KeyF')
  const high = await step(8)
  assert.equal(high.high, true)
  assert.ok(high.range > before.range)
  assert.equal(high.gl, 0)
  assert.equal(await p.evaluate(() => !!document.fullscreenElement), false)
  await photo('flash')
  for(const pulse of [false,true,false]){
    const phase=await step(12)
    assert.equal(phase.high,pulse)
    assert.equal(phase.dark,!pulse)
    assert.ok(phase.intensity.every(l=>pulse?l>before.intensity[0]:l===0))
    assert.ok(phase.lit)
    assert.equal(phase.gl,0)
  }
  const restored=await step(12)
  assert.deepEqual(restored.intensity,before.intensity)
  assert.ok(!restored.high&&!restored.dark)
  await p.keyboard.press('KeyL')
  await p.keyboard.down('KeyF')
  const manual = await step(30)
  assert.ok(!manual.lit && manual.high)
  const held=await step(26)
  assert.ok(!held.lit&&held.high)
  await p.keyboard.up('KeyF')
  const off = await step(45)
  assert.deepEqual(off.intensity,[0,0])
  assert.ok(!off.lit && !off.high)
  await p.keyboard.press('KeyL')
  await p.keyboard.press('KeyN')
  assert.equal((await step(5)).nitro, 6)
  assert.equal(await p.evaluate(() => game.prefs.muted), false)
  await p.keyboard.press('KeyC')
  await p.keyboard.down('KeyW')
  await step(16)
  await p.keyboard.down('KeyN')
  const firing = await step(39, true)
  console.log('Firing', JSON.stringify(firing))
  assert.ok(firing.nitro < 5.98 && firing.boost > 0.1 && firing.jet)
  assert.equal(firing.gl, 0)
  await photo('nitro')
  await p.keyboard.up('KeyN')
  await p.keyboard.up('KeyW')
  const release = await step(14)
  assert.equal(release.nitro, release.saved)
  assert.equal(release.nitro, firing.nitro)
  await p.keyboard.press('KeyM')
  assert.equal(await p.locator('#mapNitro').count(), 0)
  await p.keyboard.press('KeyM')
  const refill = p.locator('#shop .shop-buy')
  const browse = async () => {
    await p.keyboard.press('KeyJ')
    await p.locator('[data-tab=engine]').click()
    await p.locator('[data-id=nitro-fill]').click()
  }
  await browse()
  assert.ok(await refill.isVisible())
  assert.ok(await refill.isDisabled())
  await p.keyboard.press('KeyJ')
  await p.evaluate(() => game.taxi.book.credit(450, 5))
  await step(5)
  await browse()
  await p.waitForTimeout(500)
  assert.ok(await refill.isEnabled())
  await photo('refill')
  await refill.click()
  await p.keyboard.press('KeyJ')
  const full = await step(4)
  assert.equal(full.nitro, 6)
  assert.equal(full.saved, 6)
  assert.equal(full.cash, 450 - firing.price)
  await p.keyboard.down('KeyW')
  await p.keyboard.press('KeyN')
  await step(10)
  await p.keyboard.press('Escape')
  const paused = await step()
  assert.ok(paused.nitro < 6)
  assert.equal(paused.nitro, paused.saved)
  await p.keyboard.up('KeyW')
  await p.keyboard.press('Escape')
  assert.equal((await step(15)).nitro, paused.nitro)
  await p.reload()
  await ready()
  const persisted = await step()
  assert.equal(persisted.cash, full.cash)
  assert.equal(persisted.nitro, paused.nitro)
  await p.evaluate(() => {
    const b = game.taxi.book
    b.impact([{ energy: 0.8 }])
    b.spendNitro(6)
  })
  await step(3)
  for (const [width, height] of [
    [1280, 720],
    [1024, 700],
    [844, 390],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(170)
    await step(6, true)
    await photo('game-' + width)
    await p.keyboard.press('KeyM')
    await p.waitForTimeout(430)
    await photo('map-' + width)
    await p.keyboard.press('KeyM')
  }
  assert.deepEqual(errors, [])
  console.log('Passed flash, lights, full and partial bottles, lift, refill, pause and reload.')
} finally {
  await browser.close()
}
