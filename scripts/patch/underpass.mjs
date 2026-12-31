// Verify both player cameras under Brankov most. The game has no start on a
// chosen street, so the development build places the taxi on Karađorđeva and
// this check needs a local Vite server. Leave EXPECT_RELEASE unset there.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import {beginShift} from '../start.mjs'
const base = new URL(process.argv[2] || 'http://127.0.0.1:5173/'),
  expected = process.env.EXPECT_RELEASE
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--ignore-gpu-blocklist',
    '--enable-webgl',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ],
})
const dir = 'artifacts/patch/underpass'
mkdirSync(dir, { recursive: true })
try {
  for (const mode of ['cockpit', 'chase']) {
    const tab = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    let errs = [],
      found = false,
      heard = false
    tab.on('pageerror', e => errs.push(e.message))
    tab.on('response', r => {
      if (r.status() >= 400) errs.push(r.status() + ' ' + r.url().slice(-76))
      const path = new URL(r.url()).pathname
      if ((!expected || path.startsWith('/_patch/r/' + expected + '/')) && path.endsWith('terrain.bin'))
        found = true
      if (path.endsWith('turbo/prati.mp3')) heard = true
    })
    const shot = name => tab.screenshot({ path: dir + '/' + mode + '-' + name + '.jpg', quality: 94 })
    await tab.goto(base.href, { waitUntil: 'domcontentloaded' })
    await tab.locator('#splash').waitFor({ state: 'hidden', timeout: 55000 })
    await beginShift(tab)
    await tab.locator('.vozi-phone[data-state="offer"]').waitFor({ state: 'attached' })
    const placed = await tab.evaluate(async () => {
      const g = window.game
      if (!g) return false
      const { streetStarts } = await import('/src/places.ts')
      const p = streetStarts.get('savamala')
      if (!(await g.go(p.x, p.z, p.heading))) return false
      g.taxi.resume(g.state)
      return true
    })
    assert.ok(placed, 'only a development build can place the taxi on Karađorđeva')
    await tab.locator('#splash').waitFor({ state: 'hidden', timeout: 55000 })
    await beginShift(tab)
    await tab.locator('.vozi-phone[data-state="offer"]').waitFor({ state: 'attached' })
    await tab.keyboard.press('Enter')
    await tab.locator('.vozi-phone[data-state="pickup"]').waitFor({ state: 'attached' })
    if (mode === 'chase') await tab.keyboard.press('c')
    // The radio is on already unless the browser refused to start it.
    if ((await tab.locator('#rx-power').getAttribute('aria-pressed')) !== 'true') await tab.keyboard.press('k')
    await tab.waitForFunction(() => document.querySelector('#rx-stream').currentTime > 0.25, null, {
      timeout: 12500,
    })
    await tab.mouse.move(720, 450)
    await tab.waitForTimeout(675)
    await shot('start')
    // Integrate the displayed speed to time the controls. The on-screen
    // speed is rounded and serves only as a distance estimate.
    const measure = await tab.evaluateHandle(() => {
      const values = { d: 0, high: 0 }
      const speed = document.querySelector('#speed')
      let last = performance.now()
      const step = t => {
        const kph = Number(speed.textContent)
        values.high = Math.max(values.high, kph)
        values.d += ((kph / 3.6) * Math.max(0, Math.min(t - last, 55))) / 1000
        last = t
        if (values.d < 68) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
      return values
    })
    await tab.keyboard.down('w')
    await tab.waitForFunction(m => m.d >= 3, measure, { timeout: 12000 })
    await tab.keyboard.press('f')
    await tab.waitForFunction(m => m.d >= 11, measure)
    await shot('half')
    await tab.waitForFunction(m => m.d >= 31, measure, { timeout: 13000 })
    await tab.keyboard.up('w')
    await tab.keyboard.down('s')
    await tab.waitForFunction(() => +document.querySelector('#speed').textContent <= 3)
    await tab.keyboard.up('s')
    await tab.waitForTimeout(380)
    await shot('clear')
    const obs = await tab.evaluate(
      m => ({
        distance: m.d,
        high: m.high,
        condition: document.querySelector('#health b').textContent,
        road: document.querySelector('.drive-minimap-street').textContent,
        radio: document.querySelector('#rx-title').textContent,
      }),
      measure
    )
    console.log(mode, JSON.stringify({ obs, found, heard, errs }))
    assert.ok(found && heard && obs.distance >= 31 && obs.high > 20)
    assert.equal(obs.condition, '100%')
    assert.equal(obs.road, 'Karađorđeva')
    assert.deepEqual(errs, [])
    await tab.close()
  }
} finally {
  await browser.close()
}
