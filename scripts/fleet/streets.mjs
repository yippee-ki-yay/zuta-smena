// In-engine functional test and short development reel. Normal game cameras
// drive the taxi. Tracking shots are confined to this recorder. The passing
// test stages a known lane gap and then leaves steering entirely to traffic.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { spawnSync } from 'node:child_process'
import { boulevard } from '../landmarks/boulevard.mjs'
import { forecast } from '../render/forecast.mjs'

const jurija = process.argv.includes('--gagarina')
const film = process.argv.includes('--film')
const out = process.env.OUT || (jurija ? '.cache/jg/' : '.cache/road/') + (film ? 'take' : 'proof')
const width = film ? 1920 : 1120,
  height = (width * 9) / 16,
  hz = 30
const plan = (
  jurija
    ? boulevard
    : [
        ['cab', 92, 2, false],
        ['glovo', 86, 1, false],
        ['wolt', 80, 1, false],
        ['bug', 62, 1, false],
        ['niva', 58, 0, false],
        ['q3', 54, 2, true],
        ['yaris', 54, 1, false],
        ['golf', 56, 1, false],
        ['g63', 53, 2, true],
        ['stojadin', 63, 1, false],
        ['pass', 238, 2, false],
        ['ring', 85, 2, true],
      ]
).filter(([id]) => !process.env.SHOTS || process.env.SHOTS.split(',').includes(id))
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: [
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--autoplay-policy=no-user-gesture-required',
    '--no-first-run',
  ],
})
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
const errors = [],
  stats = []
page.on('pageerror', e => {
  console.error(e.stack)
  errors.push(e.message)
})
page.on('console', m => {
  if (m.type() === 'error' || /GL_INVALID|NaN|CONTEXT_LOST/.test(m.text())) {
    errors.push(m.text().slice(0, 450))
    console.error(errors.at(-1))
  }
})
await page.routeWebSocket('ws://127.0.0.1:*/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = f => (window.game && f.name === 'frame' ? 0 : raf(f))
  localStorage.setItem(
    'bg45.settings',
    JSON.stringify({ quality: 2, traffic: 1, pedestrians: 1, transmission: 'auto' })
  )
})
let counter = 0
try {
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.game?.view.skies[1], null, { timeout: 65000 })
  await page.evaluate(
    async ({ film, width, height, hz, jurija }) => {
      const g = game,
        { view: v, state: s, car, traffic, people, keys, roads, physics } = g
      const preview = jurija ? await import('/scripts/landmarks/boulevard.mjs') : null
      const { Course } = await import('/src/traffic.ts')
      const { driverFor } = await import('/src/traffic/drivers.ts')
      const { random } = await import('/src/geo.ts')
      const { fleetDimensions } = await import('/src/fleet.ts')
      if (film) {
        const { soundtrack } = await import('/scripts/taxi/take.mjs')
        await soundtrack(g, hz)
      }
      await document.fonts.ready
      const img = document.createElement('canvas')
      img.width = width
      img.height = height
      const ctx = img.getContext('2d', { alpha: false })
      const draw = v.draw.bind(v),
        mirror = car.renderMirror.bind(car),
        cam = v.camera
      const update = traffic.update.bind(traffic)
      let shot, n, i, focus, show, report
      const ease = u => u * u * (3 - 2 * u)
      const lerp = (a, b, u) => a + (b - a) * u
      const point = (a, x, y, z) => {
        const p = cam.position.clone()
        return p.set(
          a.x + x * Math.cos(a.heading) - z * Math.sin(a.heading),
          a.y + y,
          a.z + x * Math.sin(a.heading) + z * Math.cos(a.heading)
        )
      }
      const track = (a, x, y, z, h, fov, lead = 0) => {
        cam.position.copy(point(a, x, y, z))
        cam.lookAt(point(a, 0, h, -lead))
        cam.fov = fov
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
      traffic.update = (...args) => {
        const r = update(...args)
        if (r) report.replies.push([i, r.kind, r.id])
        return r
      }
      car.renderMirror = (...args) => (show ? mirror(...args) : false)
      v.draw = () => {
        if (!show) return
        const u = Math.max(0, i) / (n - 1),
          t = ease(u)
        if (shot === 'glovo')
          track(focus, 2.55 + 0.81 * t, 1.09 + 0.32 * t, 3.02 - 3.62 * t, 0.947, 35 + 7.4 * t, 0.065)
        if (shot === 'wolt')
          track(focus, -3.26, 1.33 - 0.32 * t, 2.24 - 4.53 * u, 0.918, 35 + 3.7 * Math.sin(u * 3.14), 0.08)
        if (shot === 'bug') track(focus, -2.4 - 1.18 * t, 0.99 + 0.38 * t, -5.3 + 2.33 * t, 0.76, 29 + 4 * t)
        if (shot === 'golf') track(focus, -2.09 - t, 0.97, -5.88 + 0.85 * t, 0.67, 28.5)
        if (shot === 'niva') track(focus, -3.31 + 0.86 * t, 1.04 + 0.32 * t, -3.5 - 2.3 * t, 0.88, 34 - 6 * t)
        if (shot === 'g63') track(focus, 1.9 + 1.39 * t, 0.82 + 0.43 * t, -6.51 + 1.15 * t, 1.01, 36)
        if (shot === 'q3' || shot === 'yaris')
          track(
            focus,
            shot === 'q3' ? -3.08 : 2.34,
            1.12 + 0.29 * t,
            shot === 'q3' ? 5.13 + 0.5 * t : -5.39 + 0.37 * t,
            0.88,
            31
          )
        if (shot === 'stojadin') track(focus, 2.43 - 0.76 * t, 1.15 - 0.31 * t, -5.16 - 1.3 * t, 0.71, 29)
        if (shot === 'ring') {
          const a = { x: 498.74, y: roads.land.at(498.74, 835.63), z: 835.63, heading: 0 }
          track(a, -23 + 20 * u, 6.7 + 6.5 * t, 42 + 4 * u, 2.6, 46)
        }
        draw()
      }
      function leadVehicle(segment, lane, t, type, id, speed, color) {
        const route = new Course(roads, segment, t, false, lane, random(id), false, type)
        const a = {
          type,
          id,
          route,
          driver: driverFor(id, 0),
          x: 0,
          y: 0,
          z: 0,
          heading: 0,
          pitch: 0,
          roll: 0,
          spin: 0,
          vx: 0,
          vz: 0,
          omega: 0,
          target: speed,
          speed,
          pace: 0.78,
          crashed: false,
          parked: false,
          braking: false,
          stuck: 0,
          color,
        }
        route.place(a, 0)
        return a
      }
      window.scene = async ([key, count, time]) => {
        shot = key
        n = count
        i = 0
        show = false
        keys.clear()
        report = {
          shot,
          impacts: 0,
          replies: [],
          pedal: 0,
          lean: 0,
          turn: false,
          beam: false,
          dark: false,
          pulses: 0,
          boost: false,
          net: 0,
          blinker: false,
          gl: 0,
          maxKph: 0,
        }
        v.mode = shot === 'cab' || shot === 'pass' ? 1 : 0
        v.setTime(time)
        if (preview) {
          focus = await preview.boulevardShot(g, shot, leadVehicle)
        } else if (['pass', 'stojadin'].includes(shot)) {
          const seg = roads.byId.get(478280102).segments[1]
          const lane = 1,
            start = 0.205
          focus = leadVehicle(
            seg,
            lane,
            start,
            shot === 'pass' ? 12 : 13,
            1,
            9.3,
            shot === 'pass' ? '#8c9498' : '#c04d21'
          )
          const pos = focus.route.target(-18)
          if (!(await g.go(pos.x, pos.z, seg.angle, false, undefined, true)))
            throw Error('Test street unavailable')
          const others = traffic.cars.filter(a => a.id !== 1 && Math.abs(a.x - s.x) > 200)
          traffic.cars = [focus, ...others]
          traffic.density = 0
          if (shot === 'pass') {
            physics.setTransmission('auto')
            physics.reset(s.x, s.y, s.z, s.heading, 12.02)
          }
        } else if (shot === 'ring') {
          traffic.density = 1
          if (!(await g.go(496.4, 903, 0.1))) throw Error('Slavija unavailable')
          focus = null
        } else {
          traffic.density = 1
          if (shot !== 'cab' && !(await g.go(792.042, 204.236, -0.8755057, false, undefined, true)))
            throw Error('Bulevar unavailable')
          const type = { glovo: 15, wolt: 16, bug: 9, niva: 8, yaris: 11, g63: 10, q3: 12, golf: 14 }[shot]
          focus = traffic.cars.find(a => a.type === type)
          if (shot !== 'cab' && !focus) throw Error('Missing type ' + type)
        }
        v.reset()
        v.pipeline.reset(true)
        await new Promise(resolve => setTimeout(resolve, 290))
        show = true
        for (let b = 0; b < 10; b++) g.tick(0.0001)
        const target = focus && fleetDimensions[focus.type]
        report.model = focus?.type
        report.length = target?.length
      }
      window.take = async ([frame, render]) => {
        i = frame
        show = render
        if (preview) preview.drive(g, shot, i, n)
        if (shot === 'cab') {
          if (i === 10) g.command('accept')
          if (i === 57) keys.add('KeyF')
          if (i === 62) keys.delete('KeyF')
          if (i === 70) keys.add('KeyW')
        }
        if (shot === 'pass') {
          if (i === 11) keys.add('KeyH')
          if (i === 21) keys.delete('KeyH')
          if (i === 32) keys.add('KeyF')
          if (i === 40) keys.delete('KeyF')
          if (i === 41) keys.add('KeyW')
          if (i === 48) g.command('camera')
          if (i === 60) keys.add('KeyN')
          if (i === 191) keys.delete('KeyN')
          if (i === 220) keys.delete('KeyW')
        }
        const wasHigh = v.highBeam
        g.tick(1 / hz)
        if (v.highBeam && !wasHigh) report.pulses++
        report.dark ||= !!v.flashDark
        report.impacts += s.impacts.length
        report.turn ||= !!focus?.route?.merge
        report.blinker ||= !!focus?.blinking
        report.beam ||= !!v.highBeam
        report.boost ||= s.boost > 0.6
        report.maxKph = Math.max(report.maxKph, Math.round(Math.abs(s.speed) * 3.6))
        if (focus) {
          const dx = s.x - focus.x,
            dz = s.z - focus.z
          report.lean = Math.max(report.lean, Math.abs(focus.roll))
          report.net = Math.round(dx * Math.sin(focus.heading) - dz * Math.cos(focus.heading))
          if (shot === 'glovo')
            report.pedal = Math.max(
              report.pedal,
              ...people.riders.visible.filter(r => !r.delivery.motor).map(r => r.delivery.cadence)
            )
        }
        let jpg
        if (render) {
          const source = v.renderer.domElement
          ctx.drawImage(source, 0, 0, width, height)
          if (preview) preview.caption(g, ctx, shot, width, height)
          ctx.fillStyle = 'rgba(255,255,255,.76)'
          ctx.shadowBlur = 5
          ctx.shadowColor = '#000'
          ctx.font = '600 ' + width * 0.0079 + 'px "Manrope Variable",sans-serif'
          ctx.textAlign = 'right'
          ctx.fillText('© OpenStreetMap contributors', width * 0.985, height * 0.978)
          ctx.shadowBlur = 0
          jpg = img.toDataURL('image/jpeg', film ? 0.976 : 0.924).split(',')[1]
          report.gl ||= v.renderer.getContext().getError()
        }
        if (film) await window.audioFrame()
        return { jpg, report: i === n - 1 ? report : null }
      }
    },
    { film, width, height, hz, jurija }
  )
  for (const [id, count, time, rain] of plan) {
    await page.evaluate(forecast, rain)
    await page.evaluate(args => window.scene(args), [id, count, time])
    const cuts =
      id === 'double'
        ? [0, 14, 22, 27, 34, 47, 61, 80, 103, 126, 154, 187, 216]
        : id === 'pass'
          ? [0, 18, 40, 60, 73, 103, 122, 147, 172, 204, 237]
          : [0, Math.floor(count * 0.5), count - 1]
    for (let k = 0; k < count; k++) {
      const show = film || cuts.includes(k)
      const { jpg, report } = await page.evaluate(args => window.take(args), [k, show])
      if (jpg) {
        const name = film ? 'f' + String(counter++).padStart(5, '0') : id + '-' + cuts.indexOf(k)
        fs.writeFileSync(out + '/' + name + '.jpg', Buffer.from(jpg, 'base64'))
      }
      if (report) {
        if (film) Object.assign(report, { frame: counter - count, frames: count })
        stats.push(report)
        fs.writeFileSync(out + '/report.json', JSON.stringify({ errors, stats }, null, 2))
        console.log(id, JSON.stringify(report))
      }
    }
  }
  if (film) {
    const len = await page.evaluate(() => window.finishAudio())
    const fd = fs.openSync(out + '/mix.pcm', 'w')
    for (let i = 0; i < len; i += 524288) {
      const chunk = await page.evaluate(i => window.pcm(i, 524288), i)
      fs.writeSync(fd, Buffer.from(chunk, 'base64'))
    }
    fs.closeSync(fd)
    assert.equal(len, ((counter * 48000) / hz) * 4)
  }
  assert.deepEqual(errors, [])
  for (const result of stats) {
    assert.equal(result.gl, 0)
    assert.equal(result.impacts, 0)
    if (result.shot === 'double') {
      assert.equal(result.pulses, 2)
      assert.ok(result.dark)
      assert.equal(result.replies.length, 1)
    }
    if (result.shot === 'pass' || result.shot === 'double') {
      assert.ok(result.turn && result.blinker && result.boost && result.beam && result.net > 8)
      assert.equal(result.replies[0][1], 'right')
    }
    if (result.shot === 'glovo') assert.ok(result.pedal > 0.9)
  }
} finally {
  await browser.close()
}
if (film) {
  if (plan.length !== (jurija ? boulevard.length : 12))
    throw Error('For excerpts use proof mode. The demo reel needs the full shot list.')
  fs.mkdirSync('artifacts', { recursive: true })
  const duration = counter / hz
  const ffmpeg = process.env.FFMPEG || 'ffmpeg'
  const r = spawnSync(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-framerate',
      String(hz),
      '-i',
      out + '/f%05d.jpg',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      out + '/mix.pcm',
      '-frames:v',
      String(counter),
      '-t',
      String(duration),
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=' +
        (duration - 0.48) +
        ':d=0.48',
      '-c:v',
      'libx264',
      '-crf',
      jurija?'19':'16',
      '-preset',
      'medium',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-colorspace',
      'bt709',
      '-af',
      'volume=3dB,alimiter=limit=0.94:level=0:latency=1,afade=t=in:d=0.1,afade=t=out:st=' +
        (duration - 0.66) +
        ':d=0.66',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-metadata',
      jurija ? 'title=Žuta Smena · Narodna, Jurija Gagarina' : 'title=Žuta Smena · Traffic',
      jurija ? 'artifacts/Zuta-Smena-Narodna.mp4' : 'artifacts/Zuta-Smena-Traffic.mp4',
    ],
    { stdio: 'inherit' }
  )
  assert.equal(r.status, 0)
}
