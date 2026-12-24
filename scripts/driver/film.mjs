// Development capture. Run with Vite on :5173, optional --proof for a contact sheet.
// All motion, lighting and audio come from the game. Lens moves are for this film only.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'

const proof = process.argv.includes('--proof'),
  gestures = process.argv.includes('--gestures'),
  fps = gestures ? 60 : 30
const width = proof ? 1120 : 1920,
  height = (width * 9) / 16
const root = '.cache/wrist/' + (gestures ? 'gestures-' : '') + (proof ? 'cuts' : 'take')
fs.mkdirSync(root, { recursive: true })
const file = gestures ? 'artifacts/Yugo-gestures.mp4' : 'artifacts/Yugo-driver.mp4'
// Shot lengths in 30 fps units. The gestures reel samples every 1/60 s.
const plan = gestures
  ? [
      ['cockpit', 180],
      ['window', 180],
      ['call', 52],
      ['horn', 54],
      ['start', 208],
      ['turn', 141],
    ].map(([name, n]) => [name, n * 2])
  : [
      ['wrist', 132],
      ['call', 65],
      ['horn', 53],
      ['tune', 67],
      ['start', 208],
      ['sun', 86],
      ['turn', 140],
    ]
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
    '--autoplay-policy=no-user-gesture-required',
  ],
})
const page = await browser.newPage({
  viewport: { width, height },
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
})
const errors = []
page.on('pageerror', e => errors.push(e.stack))
page.on('console', m => {
  if (m.type() === 'error' || /INVALID_|NaN|CONTEXT_LOST/.test(m.text())) errors.push(m.text().slice(0, 290))
})
await page.routeWebSocket('ws://127.0.0.1:*/**', ws => ws.send(JSON.stringify({ type: 'connected' })))
await page.addInitScript(() => {
  const frame = requestAnimationFrame.bind(window)
  window.requestAnimationFrame = f => (window.game && f.name === 'frame' ? 0 : frame(f))
  localStorage.setItem(
    'bg45.settings',
    JSON.stringify({ quality: 2, transmission: 'manual', gearbox: true })
  )
})
let index = 0
try {
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForFunction(() => window.game, undefined, { timeout: 60000 })
  await page.evaluate(() => {
    game.traffic.density = 0.66
    game.people.density = 0.8
  })
  await page.evaluate(
    async ({ proof, fps, width, height, gestures }) => {
      const g = window.game,
        { view: v, car, state: s, keys } = g,
        a = car.arms
      if (!proof) {
        const { soundtrack } = await import('/scripts/taxi/take.mjs')
        await soundtrack(g, fps)
      }
      await document.fonts.ready
      const source = v.renderer.domElement
      const c = document.createElement('canvas')
      c.width = width
      c.height = height
      const ctx = c.getContext('2d', { alpha: false })
      const draw = v.draw.bind(v),
        mirror = car.renderMirror.bind(car),
        cam = v.camera
      let seenDraw = false,
        seenBreath = false,
        seenFlick = 0,
        lowGlass = false
      let render = false,
        shot,
        n,
        local = 0,
        gearAt = -1,
        wasHorn = false,
        wasPhone = false,
        wasDial = false,
        noGrip = 0,
        impacts = 0,
        offRoad = 0
      const vec = (x, y, z) => cam.position.clone().set(x, y, z)
      const world = p => p.applyQuaternion(car.root.quaternion).add(car.root.position)
      const clamp = x => Math.min(Math.max(0, x), 1),
        ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
      const lens = (eye, aim, fov, weight = 1) => {
        const q = cam.quaternion.clone()
        cam.position.lerp(world(eye), weight)
        cam.lookAt(world(aim))
        cam.quaternion.slerp(q, 1 - weight)
        cam.fov += (fov - cam.fov) * weight
        cam.updateProjectionMatrix()
        cam.updateMatrixWorld()
      }
      function compose() {
        const u = clamp(local / (n - 1)),
          move = ease(u)
        const watch = a.watch.root.position.clone(),
          tip = a.cigarette.tip.clone()
        if (shot === 'window') {
          // Track along the open driver's window using the exterior
          // player model. These lens moves are confined to the film.
          lens(
            vec(-1.376 + 0.146 * move, 1.155 - 0.036 * move, -0.502 + 0.254 * move),
            vec(-0.476 - 0.062 * move, 1 + 0.021 * move, -0.014),
            35.8 - 1.8 * move
          )
        } else if (shot === 'wrist') {
          const pan = ease((u - 0.13) / 0.75)
          const focus = tip.lerp(watch, 0.215 + 0.64 * pan).add(vec(0.025, 0.01 - 0.012 * pan, 0.003))
          lens(vec(-0.426 - 0.056 * move, 1.103 + 0.033 * u, 0.157 - 0.067 * u), focus, 22.4 - 7.4 * pan)
        } else if (shot === 'horn') {
          lens(vec(-0.384 + 0.027 * move, 1.085, 0.19), vec(-0.399 + 0.015 * move, 0.739, -0.237), 36 - 3.2 * move)
        } else if (shot === 'tune') {
          const focus = ease(u / 0.51) * (1 - ease((u - 0.64) / 0.44))
          lens(
            vec(-0.272 + 0.068 * focus, 1.051, 0.2),
            vec(-0.192 + 0.114 * focus, 0.639 - 0.107 * focus, -0.227),
            56 - 14 * focus
          )
        } else if (shot === 'start' && gearAt >= 0) {
          const when = (local * 30) / fps
          const focus = ease((when - gearAt + 2) / 11) * (1 - ease((when - gearAt - 16) / 20))
          if (focus > 0) lens(vec(-0.223, 0.966, 0.246), vec(-0.112, 0.602, -0.104), 53, focus)
        } else if (shot === 'sun') {
          const b = ease((u - 0.04) / 0.34) * (1 - ease((u - 0.62) / 0.26))
          lens(
            vec(-0.448 + 0.109 * move, 1.126 - 0.038 * u, 0.164 + 0.051 * move),
            vec(-0.49 + 0.116 * b, 0.809 - 0.052 * b, -0.225),
            23 + 5 * move + 3 * b
          )
        } else if (shot === 'turn') {
          const r = ease((u - 0.06) / 0.46) * (1 - ease((u - 0.64) / 0.36))
          lens(vec(-0.341, 1.11, 0.224), vec(-0.344, 0.773, -0.222), 47, r * 0.79)
        }
      }
      v.draw = () => {
        if (render) {
          compose()
          draw()
        }
      }
      car.renderMirror = (...args) => (render ? mirror(...args) : false)
      window.scene = async ([id, total]) => {
        shot = id
        n = total
        impacts = offRoad = noGrip = 0
        wasPhone = wasHorn = wasDial = false
        keys.clear()
        seenDraw = seenBreath = lowGlass = false
        seenFlick = 0
        if (id === 'window' || (gestures && id === 'call')) g.command('camera')
        if (id === 'cockpit' || id === 'window') {
          if (id === 'window') g.command('time')
          if (v.inCabin !== (id === 'cockpit')) throw Error('Wrong camera')
          a.reset(s.gear)
          v.reset()
          // Run the real idle clock. Do not directly trigger a drag.
          render = false
          for (let k = 0; k < 5.85 * fps; k++) g.tick(1 / fps)
        }
        if (id === 'sun' || (id === 'turn' && gestures)) {
          if (!gestures) g.command('time')
          if (v.time !== 0) throw Error('Daylight missing')
          g.command('free')
          const h = Math.atan2(-26.8, -42.4)
          g.traffic.density = g.people.density = 0
          if (
            !(await g.go(
              -3588.6 - 36 * Math.sin(h) + 1.52 * Math.cos(h),
              -1039.6 + 36 * Math.cos(h) + 1.52 * Math.sin(h),
              h,
              false,
              undefined,
              true
            ))
          )
            throw Error('Bulevar umetnosti unavailable')
        }
        if (id === 'turn') {
          g.physics.reset(s.x, s.y, s.z, s.heading, 13.92)
          a.reset(s.gear)
        }
        local = -1
        if (id === 'wrist' || id === 'sun')
          for (let k = 0; k < 42; k++) {
            render = false
            g.tick(1 / fps)
          }
        v.pipeline.reset()
      }
      window.take = async ([i, show]) => {
        const lastFrame = i === n - 1
        if (gestures) i *= 0.5
        local = gestures ? 2 * i : i
        render = show
        keys.clear()
        if (shot === 'call' && i === 18) g.command('accept')
        if ((shot === 'horn' && i >= 13 && i < 26) || (shot === 'sun' && i >= 19 && i < 46)) keys.add('KeyH')
        if (shot === 'tune' && i === 9) g.command('power')
        if (shot === 'start') {
          if (s.speed > 7.97 && s.gear === 1 && !s.shifting) {
            gearAt = i
            g.command('upshift')
          }
          if (i < 128) keys.add('KeyW')
          if (i >= 138) keys.add('KeyS')
        }
        if (shot === 'turn') {
          const j = i - 29
          if ((j >= 0 && j < 28) || (j >= 54 && j < 81)) keys.add('KeyD')
          if (j >= 28 && j < 37) keys.add('KeyA')
          if (j >= 10 && j < 28) keys.add('Space')
          if (j >= 29) keys.add('KeyW')
        }
        v.previousFov = -1
        g.tick(1 / fps)
        if (show && i === 0) {
          for (let k = 0; k < (proof ? 2 : 5); k++) draw()
        }
        if (s.impacts.some(e => e.energy > 0.001)) impacts++
        if (s.surface !== 'road') offRoad++
        // Both the closed palm and the guiding grip (morph 7) hold the
        // rim. One hand must take the wheel before the other releases.
        if (
          shot === 'turn' &&
          [a.left, a.right].every(limb => limb.hand.morphTargetInfluences.reduce((sum, w, i) => sum + (i === 7 ? 0 : w), 0) > 0.05)
        )
          noGrip++
        seenDraw ||= a.smoking.inhale > 0.99
        seenBreath ||= a.smoking.breath > 0.99
        if (a.smoking.shed) seenFlick++
        lowGlass ||= a.smoking.window === 1
        wasHorn ||= a.honking
        wasPhone ||= a.touchingPhone
        wasDial ||= a.right.hand.morphTargetInfluences[2] > 0.92
        let jpg
        if (show) {
          ctx.drawImage(source, 0, 0, width, height)
          ctx.fillStyle = 'rgba(255,255,255,.72)'
          ctx.shadowBlur = 4
          ctx.shadowColor = '#000'
          ctx.font = '600 ' + width * 0.0079 + 'px "Manrope Variable",sans-serif'
          ctx.textAlign = 'right'
          ctx.fillText('© OpenStreetMap contributors', width * 0.986, height * 0.978)
          ctx.shadowBlur = 0
          jpg = c.toDataURL('image/jpeg', proof ? 0.91 : 0.974).split(',')[1]
        }
        if (!proof) await window.audioFrame()
        return {
          jpg,
          report: lastFrame
            ? {
                shot,
                gearAt,
                seenDraw,
                seenBreath,
                seenFlick,
                lowGlass,
                noGrip,
                wasHorn,
                wasPhone,
                wasDial,
                impacts,
                offRoad,
                distance: +g.taxi.nearDist.toFixed(1),
                speed: +s.speed.toFixed(3),
                stage: g.taxi.stage,
                radio: g.radio.powered,
                webgl: v.renderer.getContext().getError(),
              }
            : undefined,
        }
      }
    },
    { proof, fps, width, height, gestures }
  )
  const report = []
  for (const shot of plan) {
    const [name, n] = shot
    await page.evaluate(q => window.scene(q), shot)
    for (let i = 0; i < n; i++) {
      const show = !proof || i % Math.floor(n / 8) === 0 || i === n - 1
      const { jpg, report: data } = await page.evaluate(q => window.take(q), [i, show])
      if (jpg) fs.writeFileSync(root + '/f' + String(index).padStart(5, '0') + '.jpg', Buffer.from(jpg, 'base64'))
      if (data) {
        report.push(data)
        console.log(index, JSON.stringify(data))
      }
      index++
    }
    fs.writeFileSync(root + '/checks.json', JSON.stringify({ fps, width, height, report, errors }, null, 2))
  }
  if (!proof) {
    const bytes = await page.evaluate(() => window.finishAudio()),
      fd = fs.openSync(root + '/cabin.s16le', 'w')
    const size = 768 * 1024
    for (let offset = 0; offset < bytes; offset += size) {
      const audio = await page.evaluate(([i, s]) => window.pcm(i, s), [offset, size])
      fs.writeSync(fd, Buffer.from(audio, 'base64'))
    }
    fs.closeSync(fd)
    assert.equal(bytes, ((index * 48000) / fps) * 4)
  }
  assert.deepEqual(errors, [])
  assert.ok(report.every(r => !r.webgl && r.impacts === 0 && r.offRoad === 0))
  assert.equal(report.find(r => r.shot === 'turn').noGrip, 0, 'both hands let go during the handbrake turn')
  if (gestures) {
    assert.ok(report.slice(0, 2).every(r => r.seenDraw && r.seenBreath && r.lowGlass && r.seenFlick === 1))
    assert.ok(report[2].wasPhone && report[3].wasHorn && report[4].gearAt > 0)
  } else
    assert.ok(
      report[1].wasPhone &&
        report[2].wasHorn &&
        report[3].wasDial &&
        report[3].radio &&
        report[4].gearAt > 0 &&
        report[4].stage === 'boarding' &&
        report[5].wasHorn
    )
} finally {
  await browser.close()
}
if (!proof) {
  const length = index / fps
  const ff = spawnSync(
    process.env.FFMPEG || 'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-framerate',
      String(fps),
      '-i',
      root + '/f%05d.jpg',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      root + '/cabin.s16le',
      '-frames:v',
      String(index),
      '-t',
      String(length),
      '-vf',
      'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=' +
        (length - 0.4) +
        ':d=0.4',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-preset',
      'medium',
      '-colorspace',
      'bt709',
      '-color_trc',
      'bt709',
      '-color_primaries',
      'bt709',
      '-af',
      'afade=t=in:d=0.1,afade=t=out:st=' + (length - 0.66) + ':d=0.66',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      file,
    ],
    { stdio: 'inherit' }
  )
  assert.equal(ff.status, 0)
  console.log(file, length, 'seconds')
}
