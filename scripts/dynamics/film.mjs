// Independent test drives in the game. Start speed and road are chosen
// before each take. From the first frame onwards only normal key inputs,
// camera and transmission commands are used. Run with Vite listening.
// node --import tsx scripts/dynamics/film.mjs [--proof]
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { forecast } from '../render/forecast.mjs'

const proof = process.argv.includes('--proof'),
  hz = 30
const width = proof ? 1280 : 1600,
  height = Math.round((width * 9) / 16)
const folder = '.cache/dynamics/' + (proof ? 'proof' : 'movie')
fs.mkdirSync(folder, { recursive: true })
const filter = new RegExp(process.env.ONLY || '.')
const h = Math.atan2(-26.8, -42.4),
  x = -3588.6,
  z = -1039.6
const corner = [x - 36 * Math.sin(h) + 1.52 * Math.cos(h), z + 36 * Math.cos(h) + 1.52 * Math.sin(h), h]
const shots = [
  {
    id: 'shift',
    where: 'Bulevar kralja Aleksandra',
    title: 'First to second',
    mode: 1,
    point: [791.87, 204.44, -0.88],
    n: 189,
  },
  {
    id: 'lane',
    where: 'Brankov most',
    title: 'Lane change',
    mode: 0,
    point: [-1238, -516, 1.495],
    speed: 18.5,
    n: 136,
  },
  {
    id: 'rain',
    where: 'Vasina',
    title: 'Wet braking',
    mode: 1,
    point: [2.87, -771.58, -0.73],
    speed: 13.89,
    wet: true,
    n: 124,
  },
  {
    id: 'steer',
    where: 'Bulevar umetnosti',
    title: 'Opposite lock',
    mode: 1,
    point: corner,
    exact: true,
    speed: 13.92,
    n: 133,
  },
  {
    id: 'catch',
    where: 'Novi Beograd',
    title: 'Handbrake turn',
    mode: 0,
    point: corner,
    exact: true,
    speed: 13.92,
    n: 171,
  },
  { id: 'bump', where: 'Tašmajdan', title: 'Impact', mode: 0, point: [791.87, 204.44, -0.88], n: 198 },
].filter(k => filter.test(k.id))
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: [
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-first-run',
  ],
})
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
})
const errors = []
page.on('pageerror', e => errors.push(String(e.message)))
page.on('console', m => {
  if (m.type() === 'error' || /INVALID_|NaN/.test(m.text())) errors.push(m.text().slice(0, 210))
})
await page.routeWebSocket('ws://127.0.0.1:*/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
await page.addInitScript(
  ({ proof }) => {
    const frame = requestAnimationFrame.bind(window)
    window.requestAnimationFrame = f => (window.game && f.name === 'frame' ? 0 : frame(f))
    localStorage.setItem(
      'bg45.settings',
      JSON.stringify({ quality: proof ? 1 : 2, transmission: 'manual', gearbox: true })
    )
  },
  { proof }
)
let n = 0
const report = []
try {
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await page.waitForFunction(() => !!window.game, undefined, { timeout: 60000 })
  await page.evaluate(() => {
    game.traffic.density = 0.45
    game.people.density = 0.72
  })
  await page.evaluate(
    async ({ hz, proof }) => {
      const g = window.game
      if (!proof) {
        const { soundtrack } = await import('/scripts/taxi/take.mjs')
        await soundtrack(g, hz)
      }
      g.command('free')
      g.command('hud')
      const title = document.createElement('header')
      title.id = 'take'
      title.innerHTML = '<p><i></i><span></span></p><strong></strong>'
      const credit = document.createElement('aside')
      credit.id = 'attribution'
      credit.textContent = '© OpenStreetMap contributors'
      const style = document.createElement('style')
      style.textContent =
        '#notices{display:none!important}' +
        '#take,#attribution{pointer-events:none;position:fixed;color:#fff;z-index:99999}' +
        '#take{left:0;top:0;width:48vw;height:22vh;padding:2.5vw 0 0 3.1vw;text-shadow:0 1px 7px #060811ad;background:radial-gradient(ellipse at left top,#080b14d9,transparent 73%)}' +
        '#take p{margin:0;display:flex;align-items:center;gap:.65vw;color:#ffd25d;font:800 .89vw/1.1 "Manrope Variable",sans-serif;letter-spacing:.16em;text-transform:uppercase}' +
        '#take i{width:1.9vw;height:.97vw;transform:skew(-17deg);margin-left:.18vw;background:conic-gradient(#ffca46 25%,transparent 0 50%,#ffca46 0 75%,transparent 0) 0 0/.66vw .66vw}' +
        '#take strong{display:block;font:italic 800 3vw/1 "Barlow Condensed",sans-serif;letter-spacing:-.015em;text-transform:uppercase;margin-top:.42vw}' +
        '#attribution{bottom:.59vw;right:1.1vw;font:600 .66vw/1.2 "Manrope Variable",sans-serif;opacity:.7;text-shadow:0 1px 3px #111}'
      document.head.append(style)
      document.body.append(title, credit)
      const draw = g.view.draw.bind(g.view),
        mirror = g.car.renderMirror.bind(g.car)
      let render = false
      g.view.draw = () => {
        if (render) draw()
      }
      g.car.renderMirror = (r, scene) => {
        if (render) {
          if (g.car.rearView) g.car.rearView.updated = -Infinity
          mirror(r, scene)
        }
      }
      window.startTake = async shot => {
        const { id, mode, point, exact = false, speed = 0, wet = false, n } = shot
        const corner = id === 'steer' || id === 'catch'
        // Empty intersection for two views of exactly the same manoeuvre.
        g.traffic.density = corner ? 0 : 0.45
        g.people.density = corner ? 0 : 0.72
        if (!(await g.go(...point, false, undefined, exact))) throw Error('start ' + id)
        g.view.mode = mode
        g.view.reset()
        g.trams.prime(g.state, true)
        title.querySelector('span').textContent = shot.where
        title.querySelector('strong').textContent = shot.title
        title.style.opacity = '1'
        await document.fonts.ready
        const s = g.state,
          start = [s.x, s.y, s.z, s.heading],
          events = [],
          frames = []
        const switches = (...down) => {
          for (const key of ['KeyW', 'KeyD', 'KeyA', 'KeyS', 'Space']) {
            if (down.includes(key)) g.keys.add(key)
            else g.keys.delete(key)
          }
        }
        let shifts = 0,
          off = 0,
          distance = 0,
          maxSlip = 0,
          maxTurn = 0,
          turn = 0
        window.frameTake = async (i, paint) => {
          const t = i / hz,
            u = i / n
          render = paint
          if (i === 0) {
            if (speed) g.physics.reset(...start, speed)
            g.view.reset()
            g.car.arms.reset(s.gear)
          }
          if (i < 0) switches()
          else if (id === 'shift') {
            switches('KeyW')
            const glance = Math.sin(Math.PI * Math.max(0, Math.min(1, (i - 87) / 68))) ** 2
            if (i >= 87 && i <= 155) g.view.look(0.5 + 0.208 * glance, 0.5 + 0.35 * glance)
            if (s.speed > 8.45 && s.gear === 1 && !s.shifting) {
              g.command('upshift')
              shifts++
            }
          } else if (id === 'lane') {
            switches(i < 21 ? '' : i < 40 ? 'KeyA' : i < 44 ? '' : i < 63 ? 'KeyD' : '', i >= 63 ? 'KeyW' : '')
            g.view.look(0.424 + 0.065 * Math.sin(2 * u), 0.54)
          } else if (id === 'rain') {
            switches(i >= 37 ? 'KeyS' : '')
          } else if (corner) {
            const j = i - 29
            switches(
              j < 0 ? '' : j < 28 ? 'KeyD' : j < 37 ? 'KeyA' : j >= 54 && j < 81 ? 'KeyD' : '',
              j >= 10 && j < 28 ? 'Space' : '',
              j >= 29 ? 'KeyW' : ''
            )
            if (!mode) g.view.look(0.475 - 0.117 * Math.sin(u * Math.PI), 0.58 + 0.092 * Math.sin(u * Math.PI))
          } else if (id === 'bump') {
            switches(i < 127 ? 'KeyW' : '', i > 105 && i < 129 ? 'KeyD' : '', i >= 129 ? 'KeyS' : '')
            if (s.gear === 1 && s.speed > 7 && !s.shifting) {
              g.command('upshift')
              shifts++
            }
            const drag = Math.max(0, Math.min(1, (i - 100) / 92))
            g.view.look(0.46 - 0.302 * drag * drag * (3 - 2 * drag), 0.584 + 0.06 * drag)
          }
          const x = s.x,
            z = s.z,
            h = s.heading
          title.style.opacity = String(Math.min(1, Math.max(0, (2.88 - t) / 0.66)))
          g.tick(1 / hz)
          if (i < 0) return
          distance += Math.hypot(s.x - x, s.z - z)
          turn += (Math.atan2(Math.sin(s.heading - h), Math.cos(s.heading - h)) * 180) / Math.PI
          const beta = (Math.atan2(s.sideSpeed, Math.max(0.8, Math.abs(s.speed))) * 180) / Math.PI
          maxTurn = Math.max(Math.abs(turn), maxTurn)
          maxSlip = Math.max(maxSlip, Math.abs(beta))
          if (s.surface !== 'road') off++
          for (const e of s.impacts) if (e.energy > 0.001) events.push([i, e.id, +e.energy.toFixed(3)])
          frames.push(
            [
              s.x,
              s.y,
              s.z,
              s.heading,
              s.speed,
              s.rpm,
              s.gear,
              s.steer,
              beta,
              s.slip,
              s.longitudinalG,
              s.lateralG,
            ].map(v => +v.toFixed(4))
          )
          if (!proof) await window.audioFrame()
          if (i === n - 1)
            return {
              id,
              n,
              shifts,
              off,
              distance,
              maxTurn,
              maxSlip,
              turn,
              events,
              kmh: s.speed * 3.6,
              start,
              frames,
            }
        }
      }
    },
    { hz, proof }
  )
  for (const shot of shots) {
    const { id, n: count } = shot
    await page.evaluate(shot => window.startTake(shot), shot)
    await page.evaluate(forecast, !!shot.wet)
    await page.evaluate(async () => {
      for (let i = -22; i < 0; i++) await window.frameTake(i, i >= -12)
    })
    let data,
      still = 0
    for (let i = 0; i < count; i++) {
      const render = !proof || i % Math.floor(count / 10) === 0 || i === count - 1
      data = await page.evaluate(([i, render]) => window.frameTake(i, render), [i, render])
      if (render)
        await page.screenshot({
          path: folder + '/' + (proof ? id + '-' + still++ : 'f' + String(n).padStart(5, '0')) + '.jpg',
          quality: proof ? 90 : 96,
        })
      n++
    }
    const { frames, ...meta } = data
    console.log(JSON.stringify(meta))
    report.push(meta)
    fs.writeFileSync(folder + '/' + id + '.json', JSON.stringify(frames))
    fs.writeFileSync(folder + '/summary.json', JSON.stringify({ n, width, height, hz, report, errors }, null, 2))
  }
  if (!proof) {
    const bytes = await page.evaluate(() => window.finishAudio())
    const fd = fs.openSync(folder + '/drive.s16le', 'w'),
      size = 1024 * 768
    for (let offset = 0; offset < bytes; offset += size) {
      const raw = await page.evaluate(([a, b]) => window.pcm(a, b), [offset, size])
      fs.writeSync(fd, Buffer.from(raw, 'base64'))
    }
    fs.closeSync(fd)
    assert.equal(bytes, Math.round((n * 48000) / hz) * 4)
  }
  assert.deepEqual(errors, [])
  if (!proof) {
    assert.ok(report.every(r => (r.id === 'bump' ? r.events.length : r.events.length === 0)))
    assert.equal(
      n,
      shots.reduce((s, shot) => s + shot.n, 0)
    )
  }
} finally {
  await browser.close()
}
