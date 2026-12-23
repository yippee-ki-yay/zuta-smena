// Produce the overhead thumbnails for the offline playback from the
// actual cab mesh, in a disposable browser page. No changes to saved paint.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dest = 'artifacts/dynamics/replay'
mkdirSync(dest, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--no-first-run'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  await page.addInitScript(() => {
    const raf = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => (window.game && f.name === 'frame' ? 0 : raf(f))
  })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await page.waitForFunction(() => !!window.game, undefined, { timeout: 60000 })
  const photos = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { car, command, view, tick } = game
    command('free')
    if (view.inCabin) command('camera')
    tick(1 / 30)
    const scene = new T.Scene()
    const rr = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
    rr.setSize(384, 208)
    rr.setClearColor(0x000000, 0)
    const camera = new T.OrthographicCamera(-1.92, 1.92, 1.04, -1.04, 0.1, 10)
    camera.position.set(0, 5, 0)
    camera.up.set(-1, 0, 0)
    camera.lookAt(0, 0, 0)
    const key = new T.DirectionalLight(0xfff2e2, 3.35)
    key.position.set(-4, 6, -2)
    const rim = new T.DirectionalLight(0xa6c2ff, 1.12)
    rim.position.set(3, 1.2, 1)
    scene.add(new T.HemisphereLight(0xe3f1ff, 0xa0aedf, 1.42), key, rim)
    const cab = car.root
    cab.removeFromParent()
    cab.position.set(0, 0, 0)
    cab.quaternion.identity()
    car.contact.visible = false
    scene.add(cab)
    const out = {}
    for (const [id, colour] of [
      ['taxi', '#ffbc10'],
      ['ghost', '#8dcfff'],
    ]) {
      car.paint(colour)
      rr.render(scene, camera)
      out[id] = rr.domElement.toDataURL('image/png').split(',')[1]
    }
    rr.dispose()
    return out
  })
  assert.deepEqual(errors, [])
  for (const [id, data] of Object.entries(photos)) {
    const bytes = Buffer.from(data, 'base64')
    assert.ok(bytes.length > 5000)
    writeFileSync(dest + '/' + id + '.png', bytes)
    console.log(id, bytes.length)
  }
} finally {
  await browser.close()
}
