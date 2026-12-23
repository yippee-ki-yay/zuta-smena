// Standalone comparison of two captures from handling.mjs. The playback
// never estimates performance from the path or runs a second physics model.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const base = 'artifacts/dynamics/'
const read = path => readFileSync(path, 'utf8')
const before = JSON.parse(read(process.argv[2] || base + 'before/handling.json'))
const current = JSON.parse(read(process.argv[3] || base + 'current/handling.json'))
assert.deepEqual(before.columns, current.columns)
const hz = 30
const source = (log, name) => log.scenarios.find(row => row.name === name)
const scenarios = [
  [
    'trail-brake',
    'Corner entry',
    'Brake through a bend',
    'Dry asphalt',
    'Peak sideslip',
    'sideslip',
    '°',
    4.8,
    'Hold the stick 55% right and squeeze the brake halfway. Notice how far the nose turns away from the direction of travel.',
  ],
  [
    'handbrake',
    'Handbrake',
    'Catch a slide',
    'Dry asphalt',
    'Exit speed',
    'groundKmh',
    'km/h',
    4,
    'Pull the handbrake for half a second, then countersteer and feed in power. Watch which taxi drives out of the turn.',
  ],
  [
    'swerve-90',
    'Lane change',
    'Change lanes at speed',
    'Dry asphalt',
    'Lateral distance',
    'x',
    'm',
    3.5,
    'Press right for 0.44 seconds, then left for 0.49 seconds. Watch how quickly each taxi settles once the keys are released.',
  ],
  [
    'split-brake',
    'Grass verge',
    'Brake on two surfaces',
    'Grass and asphalt',
    'Rotation at rest',
    'heading',
    '°',
    3.4,
    'Brake hard with the left tyres on grass. The unequal grip pulls both cars toward the asphalt. Follow each car’s heading as it slows.',
  ],
  [
    'tap-50',
    'Steering tap',
    'Make a small correction',
    'Dry asphalt',
    'Lateral distance',
    'x',
    'm',
    1.5,
    'Tap the right key for 0.15 seconds. Each run has its own starting line so you can see the small sideways movement.',
  ],
  [
    'rain',
    'Wet road',
    'Stop in the rain',
    'Dry and wet asphalt',
    'Stopping distance',
    '-z',
    'm',
    4.5,
    'Use the updated taxi for both stops. Keep the brake key down on dry asphalt, then repeat on the same surface in rain.',
  ],
  [
    'fare',
    'Passenger',
    'Pull away with a fare',
    'Dry asphalt',
    'Speed after 4 seconds',
    'groundKmh',
    'km/h',
    4,
    'Start in first gear and hold the accelerator. The blue taxi carries just the driver. The yellow one has a 70 kg passenger on board.',
  ],
]
const data = scenarios.map(([id, label, title, road, metric, field, unit, seconds, body]) => {
  const rain = id === 'rain'
  const runs = rain
    ? [source(current, 'stop-80-dry'), source(current, 'stop-80-wet')]
    : id === 'fare'
      ? [source(current, 'driver'), source(current, 'passenger')]
      : [source(before, id), source(current, id)]
  const speed = runs[0].speed
  assert.equal(runs[0].speed, runs[1].speed)
  const steps = Math.round(seconds * hz)
  const { columns } = before
  const at = name => columns.indexOf(name)
  const column = at(field === '-z' ? 'z' : field)
  const specs = [
    'z',
    'x',
    'heading',
    'steer',
    'groundKmh',
    'skid',
    'steerInput',
    'throttle',
    'brake',
    'handbrake',
  ].map(at)
  assert.ok([column, ...specs].every(k => k >= 0))
  const result = runs.map(r => {
    assert.ok(r.traces.length >= steps)
    const frames = r.traces.slice(0, steps).map((v, i) => {
      assert.equal(v.length, columns.length)
      assert.ok(Math.abs(v[0] - (i + 1) / hz) < 0.0001)
      const row = [...specs.map(index => v[index]), Math.abs(v[column])]
      row[0] *= -1
      assert.ok(row.every(Number.isFinite))
      return row.map(n => Math.round(n * 1000) / 1000)
    })
    frames.unshift([0, 0, 0, 0, speed, 0, ...frames[0].slice(6, 10), field === 'groundKmh' ? speed : 0])
    const m = r.metrics
    const value = field === 'sideslip' ? m.maxBodyAngle : rain ? m.stopDistance : frames.at(-1)[10]
    return { value, frames }
  })
  for (let i = 0; i <= steps; i++)
    assert.deepEqual(result[0].frames[i].slice(6, 10), result[1].frames[i].slice(6, 10))
  return { id, title, label, road, speed, body, metric, unit, seconds, result }
})
const embed = path => readFileSync(path).toString('base64')
let fonts = '',
  licenses = ''
for (const [path, font, file, style, weight] of [
  ['@fontsource/barlow-condensed', 'Barlow', 'barlow-condensed-latin-800-italic', 'italic', '800'],
  ['@fontsource-variable/manrope', 'Manrope', 'manrope-latin-wght-normal', 'normal', '400 800'],
]) {
  const root = 'node_modules/' + path + '/'
  for (const ext of [false, true]) {
    const name = ext ? file.replace('-latin-', '-latin-ext-') : file
    const range = ext ? 'unicode-range:U+0100-024F,U+1E00-1EFF;' : ''
    fonts +=
      '@font-face{font-family:' +
      font +
      ';font-style:' +
      style +
      ';font-weight:' +
      weight +
      ';' +
      range +
      'font-display:swap;src:url(data:font/woff2;base64,' +
      embed(root + 'files/' + name + '.woff2') +
      ') format("woff2")}\n'
  }
  licenses += font + '\n' + read(root + 'LICENSE') + '\n'
}
const html = read('scripts/dynamics/replay.html')
  .replace('/*__FONTS__*/', () => fonts)
  .replace('/*__DATA__*/', () => JSON.stringify(data))
  .replace('/*__LICENCES__*/', () => JSON.stringify(licenses))
  .replace('__GHOST__', () => embed(base + 'replay/ghost.png'))
  .replace('__TAXI__', () => embed(base + 'replay/taxi.png'))
assert.ok(!html.includes('/*__'))
writeFileSync('artifacts/Yugo-handling.html', html)
console.log(data.length, 'comparisons,', Buffer.byteLength(html), 'bytes')
