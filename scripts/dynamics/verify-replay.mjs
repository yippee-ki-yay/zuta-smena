import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const folder = '.cache/dynamics/screens'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ reducedMotion: 'reduce', offline: true })
const messages = []
page.on('pageerror', err => messages.push(err.message))
page.on('console', m => {
  if (m.type() === 'error') messages.push(m.text().slice(0, 200))
})
try {
  await page.goto(pathToFileURL(resolve('artifacts/Yugo-handling.html')).href)
  await page.evaluate(() => document.fonts.ready)
  const btn = page.locator('nav button')
  const count = await btn.count()
  assert.equal(count, 7)
  for (const [w, h] of [
    [1366, 850],
    [1024, 700],
    [790, 700],
    [768, 1024],
    [393, 852],
    [320, 640],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (let i = 0; i < count; i++) {
      await btn.nth(i).click()
      await page.evaluate(() => new Promise(requestAnimationFrame))
      const state = await page.evaluate(() => {
        const q = s => document.querySelector(s)
        const boxes = ['.left', 'aside', '.readout', 'header', '.timeline', 'h1'].filter(
          s => q(s).scrollWidth - q(s).offsetWidth > 2
        )
        return {
          overflow: document.body.scrollWidth - innerWidth,
          boxes,
          mask: q('canvas').width,
          finished: q('#time').value,
        }
      })
      if (w === 1366 || w === 393 || !i)
        await page.screenshot({ path: folder + '/' + w + '-' + i + '.png', fullPage: true })
      assert.equal(state.finished, '1')
      assert.ok(state.overflow <= 1 && state.mask > 180 && !state.boxes.length, JSON.stringify({ w, h, i, state }))
    }
    console.log(w, '×', h, count, 'scenarios fit')
  }
  await page.setViewportSize({ width: 1344, height: 800 })
  await btn.nth(1).click()
  const play = page.locator('#play')
  await play.click()
  await page.waitForFunction(() => parseFloat(document.getElementById('clock').textContent) > 0.18)
  await play.click()
  const elapsed = +(await page.locator('#clock').innerText())
  assert.ok(elapsed > 0.16 && elapsed < 1)
  await page.locator('#rate').click()
  assert.equal(await page.locator('#rate').innerText(), '1×')
  await page.locator('#time').focus()
  await page.keyboard.press('ArrowRight')
  await page.locator('#time').fill('0.158')
  assert.equal(await page.locator('#hand b').innerText(), 'Applied')
  await page.screenshot({ path: folder + '/running.png' })
  await page.locator('#method').click()
  assert.ok(await page.locator('dialog').isVisible())
  await page.keyboard.press('Escape')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await btn.nth(5).click()
  await page.waitForFunction(() => document.getElementById('play').title === 'Pause')
  await page.locator('#time').fill('0.999')
  await play.click()
  await page.waitForFunction(() => document.getElementById('play').title === 'Replay')
  assert.deepEqual(messages, [])
  console.log('Play, pause, rate, scrub, handbrake state, dialog and automatic playback OK')
} finally {
  await browser.close()
}
