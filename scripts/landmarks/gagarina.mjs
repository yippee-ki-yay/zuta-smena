// Matched chase-camera positions, recorded in a normal development build.
// Run with a Vite URL, output name and optional regular expression of views.
// Set BASELINE_ROOT to compare with a second checkout on its own Vite port.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { resolve } from 'node:path'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { forecast } from '../render/forecast.mjs'

const [base = 'http://127.0.0.1:5173/', name = 'gagarina', selection = '.'] = process.argv.slice(2)
assert.match(name, /^[\w-]+$/)
const pattern = new RegExp(selection),
  dir = 'artifacts/render/gallery/' + name
const width = Number(process.env.WIDTH || 1920)
const bridge = process.argv.includes('--branko')
const underpass = [
  // slug, position, heading in radians, view direction, pitch, time, wet, interior
  ['cross', -725, -555, -0.414, -0.414, 0, 0],
  ['near', -715.1, -534.9, -0.421, -0.421, -0.065, 0],
  ['cabin', -718, -541, -0.423, -0.423, -0.14, 2, false, true],
  ['stone', -707, -527, -0.57, -1.048, -0.087, 0],
  ['brankova', -677, -564, -1.5, -1.5, 0, 0],
  ['west', -1335.84, -505.1, -0.06, -0.06, 0, 2],
  ['turn', -725, -555, -0.421, -1.57, -0.101, 0],
  ['rear', -735, -578, 2.717, 2.717, -0.101, 0],
  ['cabday', -719, -542, -0.421, -0.421, -0.112, 0, false, true],
  ['approach', -731, -524, -1.304, -2.063, -0.13, 2],
]
const shots = (
  bridge
    ? underpass
    : [
        // slug, x, z, direction of travel, view heading, elevation, time, rain
        ['station', -3228, 687, -1, -0.773, -0.147, 0],
        ['bas', -3383, 664, -1, -0.737, -0.16, 2],
        ['wash', -3617, 690, 1, 2.222, -0.086, 0],
        ['bbc', -3676, 650, -1, -0.866, -0.19, 1],
        ['belvil', -3919, 637, -1, -0.639, -0.131, 2],
        ['tram', -3945, 667, 1, 0.428, -0.14, 0],
        ['jedro', -4063, 629, -1, -0.496, -0.054, 0],
        ['delta', -4243, 615, -1, -1.012, -0.113, 0],
        ['mall', -4385, 634, 1, 0.303, -0.149, 0],
        ['enter', -4417, 605, -1, 0.777, -0.157, 2],
        ['rails', -4526, 600, -1, 2.01, -0.109, 2, true],
        ['ablok', -4578, 592, -1, -0.798, -0.15, 0],
        ['shops', -4680, 594, -1, -0.999, -0.112, 1],
        ['brigada', -4800, 621, 1, -0.615, -0.102, 2],
        ['blocks', -5046, 650, 1, 2.25, -0.118, 0],
        ['market', -5255, 669, 1, -2.712, -0.097, 0],
        ['omv', -5521, 715, 1, 2.102, -0.087, 2],
        ['gate', -5710, 750, 1, 0.763, -0.109, 0],
        ['pijaca', -6130, 870, 1, 2.162, -0.109, 1],
        ['petica', -6276, 916, 1, 0.728, -0.15, 0],
        ['bloks', -6527, 1041, -1, -1.071, -0.109, 2],
        ['end', -6843, 1207, -1, -1.454, -0.115, 0],
      ]
).filter(([slug]) => pattern.test(slug))
mkdirSync(dir, { recursive: true })
let server
if (process.env.BASELINE_ROOT) {
  const root = resolve(process.env.BASELINE_ROOT)
  server = await createServer({
    root,
    configFile: root + '/vite.config.ts',
    cacheDir: root + '/.vite-check',
    logLevel: 'error',
    server: { fs: { allow: [root, resolve('node_modules')] }, host: '127.0.0.1', port: 5196, strictPort: true },
  })
  await server.listen()
}
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
  ],
})
try {
  const page = await browser.newPage({
    viewport: { width, height: Math.round((width * 9) / 16) },
    deviceScaleFactor: 1,
  })
  const errors = [],
    frames = {}
  page.on('pageerror', e => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', m => {
    if (m.type() === 'error' || /GL_INVALID|CONTEXT_LOST|NaN/.test(m.text()))
      errors.push(m.text().slice(0, 320))
  })
  await page.routeWebSocket('ws://127.0.0.1:*/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = fn => (fn.name === 'frame' && window.game ? 0 : raf(fn))
    localStorage.setItem(
      'bg45.settings',
      JSON.stringify({ quality: 2, muted: true, traffic: 1, pedestrians: 1 })
    )
  })
  await page.goto(server ? 'http://127.0.0.1:5196/' : base, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !!window.game?.view.skies[1], null, { timeout: 70000 })
  await page.evaluate(() => game.command('hud'))
  for (const [id, x, z, dirSign, yaw, tilt, period, wet = false, cabin = false] of shots) {
    const ok = await page.evaluate(
      ([x, z, direction, bridge]) =>
        bridge
          ? game.go(x, z, direction, false, game.roads.land.at(x, z), true)
          : game.go(x, z, (direction * Math.PI) / 2),
      [x, z, dirSign, bridge]
    )
    assert.ok(ok, 'Failed to load ' + id)
    await page.evaluate(forecast, wet)
    await page.waitForTimeout(415)
    const { image, ...frame } = await page.evaluate(
      async ({ period, yaw, tilt, cabin }) => {
        const { view: v, state: s, tick, roads, city, traffic } = game
        v.mode = cabin ? 1 : 0
        v.setTime(period)
        v.reset()
        v.orbit = yaw - s.heading
        v.tilt = tilt
        v.hold = 50
        for (let i = 0; i < 18; i++) {
          tick(1 / 60)
          if (i % 4 === 3) await new Promise(requestAnimationFrame)
        }
        const r = v.renderer
        return {
          image: r.domElement.toDataURL('image/png').split(',')[1],
          period,
          cabin,
          yaw,
          tilt,
          view: [...v.camera.position.toArray(), ...v.camera.quaternion.toArray(), v.camera.fov],
          street: roads.snap(s.x, s.z, 12)?.seg.road.name,
          cars: traffic.cars.length,
          xyz: [s.x, s.y, s.z],
          speed: s.speed,
          tiles: city.tiles.size,
          faces: r.info.render.triangles,
          error: r.getContext().getError(),
        }
      },
      { period, yaw, tilt, cabin }
    )
    assert.equal(frame.error, 0)
    assert.ok(frame.view.every(Number.isFinite))
    console.log(id, frame.street, Math.round(frame.faces / 1000) + 'k', frame.cars, frame.xyz.map(Math.round))
    frames[id] = frame
    writeFileSync(dir + '/' + id + '.png', Buffer.from(image, 'base64'))
    writeFileSync(dir + '/frames.json', JSON.stringify(frames, null, 2) + '\n')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server?.close()
}
