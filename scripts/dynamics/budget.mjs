// Fixed-work CPU timing for the vehicle alone. Excludes streamed map and
// graphics work. Run the browser benchmark for end-to-end frame timing.
// node --import tsx scripts/dynamics/budget.mjs [another/src/physics.ts]
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const frames = 120,
  repeats = 50,
  rounds = 7
const road = { surface: 'road', y: 0 },
  wet = { ...road, grip: 0.72 },
  grass = { ...wet, surface: 'grass' }
const empty = []
const runs = Array.from({ length: 5 }, (_, j) =>
  Array.from({ length: frames }, (_, i) => ({
    throttle: j === 0 ? 1 : j === 2 || j === 3 ? 0 : 0.4,
    brake: j === 2 ? 0.67 : j === 3 && i > 24 ? 1 : 0,
    steer: j === 4 ? (i < 61 ? 0.82 : -0.55) : j === 3 ? 0 : 0.32 * Math.sin(i * 0.048),
    handbrake: j === 4 && i > 28 && i < 55,
    digitalPedals: j === 3,
    brakeOnly: true,
  }))
)
const start = [0, 24, 19, 17, 14]
const variants = [...process.argv.slice(2), 'src/physics.ts']
async function task(path) {
  const { createPhysics } = await import(pathToFileURL(resolve(path)))
  let scene = 0
  const p = await createPhysics(
    x => (scene === 3 && x < 0 ? grass : scene === 2 ? wet : road),
    () => empty
  )
  p.setTransmission('manual')
  let checksum
  const result = []
  function batch(count) {
    const at = performance.now()
    let sum = 0
    for (let i = 0; i < count; i++) {
      scene = i % runs.length
      p.reset(0, 0, 0, 0, start[scene])
      for (const input of runs[scene]) {
        const s = p.step(1 / 60, input)
        sum += (p.renderState || s).z
      }
    }
    const ms = (performance.now() - at) / (frames * count)
    if (count === repeats) {
      if (checksum !== undefined) assert.equal(checksum, sum)
      checksum = sum
      result.push(ms)
    }
    assert.ok(Number.isFinite(sum))
  }
  batch(15)
  return {
    batch,
    done() {
      p.dispose()
      result.sort((a, b) => a - b)
      const ms = result[rounds >> 1]
      console.log(
        path,
        (repeats * frames * rounds * 2).toLocaleString('en-US'),
        'fixed steps',
        ms.toFixed(4),
        'ms per pair of steps and display sample,',
        (ms * 6).toFixed(2) + '% of 60 Hz frame'
      )
    },
  }
}
const tasks = []
for (const path of variants) tasks.push(await task(path))
for (let n = 0; n < rounds; n++) {
  for (const worker of tasks) worker.batch(repeats)
  tasks.reverse()
}
for (const worker of tasks) worker.done()
