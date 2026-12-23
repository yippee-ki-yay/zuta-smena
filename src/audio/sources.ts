/** Small Web Audio primitives. Sustained loops are built once on user input. */
export const clip = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const TAU = Math.PI * 2

export function gain(to: AudioNode, level = 0) {
  const g = to.context.createGain()
  g.gain.value = level
  g.connect(to)
  return g
}

export function filter(to: AudioNode, type: BiquadFilterType, hz: number, q = 0.65) {
  const f = to.context.createBiquadFilter()
  f.type = type
  f.frequency.value = hz
  f.Q.value = q
  f.connect(to)
  return f
}

const targets = new WeakMap<AudioParam, number>()
export function smooth(param: AudioParam, value: number, t: number, lag = 0.055) {
  const before = targets.get(param)
  if (before !== undefined && Math.abs(before - value) < 0.00005 && Math.sign(before) === Math.sign(value)) return
  targets.set(param, value)
  param.setTargetAtTime(value, t, lag)
}

export function loop(to: AudioNode, audio: AudioBuffer, start = to.context.currentTime, offset = 0, rate = 1) {
  const source = to.context.createBufferSource()
  const volume = gain(to)
  source.buffer = audio
  source.loop = true
  source.playbackRate.value = rate
  source.connect(volume)
  source.start(start, offset)
  return { level: volume.gain, rate: source.playbackRate }
}

export function note(to: AudioNode, frequency: number, overtones: number[]) {
  const osc = to.context.createOscillator()
  const level = gain(to)
  const sine = Float32Array.from([0, ...overtones])
  osc.setPeriodicWave(to.context.createPeriodicWave(new Float32Array(sine.length), sine))
  osc.frequency.value = frequency
  osc.connect(level)
  osc.start()
  return { level: level.gain, pitch: osc.frequency }
}

// Deterministic texture with no calls to the simulation's random generator.
function random(seed: number) {
  return () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 2147483648 - 1
  }
}

export function noise(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(2, 75432, 24000)
  const rand = random(1985)
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let low = 0, mid = 0, high = 0
    for (let i = 0; i < data.length; i++) {
      const white = rand()
      low = 0.994 * low + 0.055 * white
      mid = 0.966 * mid + 0.13 * white
      high = 0.78 * high + 0.33 * white
      // A quiet overlap at the seam prevents a click in the rolling bed.
      const edge = Math.min(1, i / 125, (data.length - i - 1) / 125)
      data[i] = edge * (low + mid + high + white * 0.31) * 0.17
    }
  }
  return buffer
}

/** Short, differently damped body modes and irregular bursts of loose metal. */
export function resonance(ctx: BaseAudioContext, metal: boolean) {
  const buffer = ctx.createBuffer(1, 15840, 24000)
  const data = buffer.getChannelData(0)
  const rand = random(metal ? 281 : 335)
  if (!metal) {
    let dull = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / 24000
      dull += (rand() - dull) * 0.18
      const boom = Math.sin(TAU * (51 * t - 0.66 * Math.exp(-t * 77))) * 0.49 * Math.exp(-t * 15)
      const knock = Math.sin(TAU * 116 * t) * 0.23 * Math.exp(-t * 25)
      data[i] = Math.min(1, i / 18) * (boom + knock + 0.75 * dull * Math.exp(-t * 21))
    }
  } else {
    for (let n = 0; n < 27; n++) {
      const delay = n === 0 ? 0 : Math.floor((1 + rand()) ** 2 * 1720)
      const amplitude = (0.15 + 0.048 * rand()) * Math.exp(-delay / 2000)
      const pitch = TAU * (240 + (rand() + 1) ** 2 * 731)
      const decay = 31 + 24 * rand()
      for (let i = delay; i < data.length; i++) {
        const t = (i - delay) / 24000
        data[i] += amplitude * (Math.sin(t * pitch) + 0.55 * rand() * Math.exp(-t * 105)) * Math.exp(-t * decay)
      }
    }
  }
  return buffer
}

export function play(to: AudioNode, clip: AudioBuffer, level: number, rate: number, pan: number, delay = 0) {
  const source = to.context.createBufferSource()
  const panner = to.context.createStereoPanner()
  panner.pan.value = pan
  source.buffer = clip
  source.playbackRate.value = rate
  source.connect(gain(panner, level))
  panner.connect(to)
  source.start(to.context.currentTime + delay)
  return source
}
