// Run after film.mjs. Preserve the game audio, with very short fades at cuts.
import { readFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import assert from 'node:assert/strict'
const dir = '.cache/dynamics/movie'
const fallback = '.cache/yugo-audio/runtime/imageio_ffmpeg/binaries'
const encoder =
  process.env.FFMPEG ||
  (existsSync(fallback) && fallback + '/' + readdirSync(fallback).find(f => f.startsWith('ffmpeg-'))) ||
  'ffmpeg'
const output = 'artifacts/Zuta-Smena-handling.mp4'
const read = id => JSON.parse(readFileSync(dir + '/' + id + '.json'))
const { width, height, hz, n, report, errors } = read('summary')
const [shift, lane, rain, steer, turn, impact] = report
assert.deepEqual(errors, [])
assert.equal(report.length, 6)
assert.equal(shift.shifts, 1)
assert.ok(Math.abs(lane.turn) < 1 && Math.abs(rain.kmh) < 0.1)
assert.ok(turn.maxSlip > 25 && Math.abs(turn.turn - 90) < 2 && turn.kmh > 30)
assert.ok(report.every(r => !r.off))
assert.ok(report.slice(0, -1).every(r => !r.events.length))
assert.equal(impact.events.length, 1)
assert.deepEqual(read(steer.id), read(turn.id).slice(0, steer.n))
const seconds = n / hz
assert.equal(
  n,
  report.reduce((s, r) => s + r.n, 0)
)
assert.equal(statSync(dir + '/drive.s16le').size, Math.round(seconds * 48000) * 4)
for (let i = 0; i < n; i++) assert.ok(statSync(dir + '/f' + String(i).padStart(5, '0') + '.jpg').size > 16000)
let after = 0
const cuts = report.slice(0, -1).map(s => {
  after += s.n / hz
  return 'min(1,abs(t-' + after.toFixed(5) + ')/.055)'
})
const chain = [
  '[0:v]scale=' +
    width +
    ':' +
    height +
    ':in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1,fade=t=in:d=0.15,fade=t=out:st=' +
    (seconds - 0.6) +
    ':d=0.57[v]',
  "[1:a]highpass=f=32,volume='1.52*" +
    cuts.join('*') +
    "':eval=frame,alimiter=limit=0.93:level=0:latency=1,afade=t=in:d=0.12,afade=t=out:st=" +
    (seconds - 0.77) +
    ':d=0.73[a]',
].join(';')
mkdirSync('artifacts', { recursive: true })
const run = spawnSync(
  encoder,
  [
    '-y',
    '-nostdin',
    '-v',
    'error',
    '-framerate',
    String(hz),
    '-i',
    dir + '/f%05d.jpg',
    '-f',
    's16le',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-i',
    dir + '/drive.s16le',
    '-filter_complex',
    chain,
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-t',
    String(seconds),
    '-c:v',
    'libx264',
    '-threads',
    '6',
    '-preset',
    'medium',
    '-crf',
    '17',
    '-color_primaries',
    'bt709',
    '-colorspace',
    'bt709',
    '-color_trc',
    'bt709',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    '-metadata',
    'title=Žuta Smena · Driving the Yugo 45',
    '-metadata',
    'comment=Six in-game tests, including one handbrake turn from two cameras. Map © OpenStreetMap contributors.',
    output,
  ],
  { stdio: 'inherit' }
)
if (run.error) throw run.error
assert.equal(run.status, 0)
console.log(
  output,
  n,
  'frames',
  seconds,
  'seconds',
  width + ' × ' + height,
  (statSync(output).size / 1048576).toFixed(1) + ' MiB'
)
