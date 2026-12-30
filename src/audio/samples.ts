import { shower, tick } from './cabin'
import { createHits } from './rush'
import { noise, resonance } from './sources'
import { doorSounds } from './taxi'
import { bicycleBell, freewheel, scooterEngine } from './two-wheels'
import { gong } from '../trams/sound'

// These deterministic effects use 24 kHz regardless of the output device
// or the eventual audio context. Recorded clips are decoded separately.
export function renderSamples() {
  const hiss = noise()
  return {
    hiss, drops: shower(), chain: freewheel(), bell: bicycleBell(), motor: scooterEngine(),
    gong: gong(), knock: resonance(false), metal: resonance(true), click: tick(),
    ...doorSounds(), ...createHits(hiss[1]),
  }
}

export type Samples = ReturnType<typeof renderSamples>

// Offline renders, early input and browsers without workers use the same
// generators synchronously. Never wait on a worker during a user gesture.
export function effectBuffers(ctx: BaseAudioContext, samples = renderSamples()) {
  const effects = {} as Record<keyof Samples, AudioBuffer>
  for (const key of Object.keys(samples) as (keyof Samples)[]) {
    const pcm = samples[key]
    const channels = Array.isArray(pcm) ? pcm : [pcm]
    const buffer = ctx.createBuffer(channels.length, channels[0].length, 24000)
    channels.forEach((data, i) => buffer.getChannelData(i).set(data))
    effects[key] = buffer
  }
  return effects
}
