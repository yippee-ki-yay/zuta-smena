import type { VehicleState } from '../physics'
import { clip, filter, loop, play, smooth } from './sources'

export type HornKind = 'tap' | 'double' | 'long'

// Detuned diaphragm horns and a short air purge. Bake them once on audio
// unlock so NPCs can honk back without a permanent oscillator per driver.
function createHits(ctx: BaseAudioContext, noise: AudioBuffer) {
  const release = ctx.createBuffer(1, 8900, 24000)
  const fuzz = noise.getChannelData(1)
  const burst = release.getChannelData(0)
  // The same horn pressed for longer. Each shot ends 0.18 s after the
  // driver lets go, by which time the diaphragms have rung out.
  const press = (held: number) => {
    const horn = ctx.createBuffer(1, Math.round((held + .18) * 24000), 24000)
    const voice = horn.getChannelData(0)
    let tone = 0
    for (let i = 0; i < voice.length; i++) {
      const t = i / 24000
      const envelope = (1 - Math.exp(-t * 175)) * Math.exp(-Math.max(0, t - held) * 28)
      tone += Math.PI * 2 * (351 - 12 * Math.exp(-t * 80) - 6 * (1 - envelope)) / 24000
      const high = tone * 1.228
      voice[i] = envelope * (.28 * Math.sin(tone) + .21 * Math.sin(tone * 2) +
        .09 * Math.sin(tone * 3) + .15 * Math.sin(tone * 4) + .16 * Math.sin(high) +
        .115 * Math.sin(high * 3) + .05 * Math.sin(high * 5) + .06 * fuzz[i])
    }
    return horn
  }
  for (let i = 0; i < burst.length; i++) {
    const t = i / 24000
    const whoosh = (fuzz[i] - .8 * fuzz[Math.max(0, i - 3)]) * 1.4
    burst[i] = Math.min(1, t * 75) * (whoosh * Math.exp(-t * 11) +
      .26 * Math.sin(578 * t + 3 * (1 - Math.exp(-98 * t))) * Math.exp(-t * 22))
  }
  return { horn: press(.24), blip: press(.075), blare: press(1.02), release }
}

export class RushSound {
  private shots: ReturnType<typeof createHits>
  private hiss: ReturnType<typeof loop>
  private body: ReturnType<typeof loop>
  private nozzle: BiquadFilterNode
  private pressure = 0
  private primed = false
  private echoes: AudioBufferSourceNode[] = []
  constructor(private exterior: AudioNode, private mix: AudioNode, noise: AudioBuffer) {
    this.shots = createHits(mix.context, noise)
    this.nozzle = filter(mix, 'bandpass', 1820, 1.44)
    this.hiss = loop(this.nozzle, noise, mix.context.currentTime, 1.7)
    this.body = loop(filter(exterior, 'lowpass', 235), noise, mix.context.currentTime, .49)
  }
  answer(car: { x: number; z: number; id: number }, s: VehicleState, kind: HornKind = 'tap') {
    const x = car.x - s.x, z = car.z - s.z
    const d = Math.max(1, Math.hypot(x, z))
    const pan = clip((x * Math.cos(s.heading) + z * Math.sin(s.heading)) * 1.8 / d, -.93, .93)
    const rate = .94 + .028 * (Math.abs(car.id) % 8)
    const level = .54 / (1 + d / 31)
    if (kind === 'long') this.sound(this.shots.blare, level * .93, rate, pan, d / 343)
    else if (kind === 'double') {
      // Two quick jabs. No two drivers have quite the same wrist.
      this.sound(this.shots.blip, level, rate, pan, d / 343)
      this.sound(this.shots.blip, level * .95, rate * 1.004, pan, .19 + .012 * (Math.abs(car.id) % 5) + d / 343)
    } else {
      this.sound(this.shots.horn, level, rate, pan, d / 343)
      if (car.id % 3 === 0) this.sound(this.shots.horn, level * .86, rate * 1.011, pan, .36 + d / 343)
    }
  }
  // Remember every horn until it has rung out, so going silent can cut
  // them all, including a long one that started before the latest tap.
  private sound(shot: AudioBuffer, level: number, rate: number, pan: number, delay: number) {
    const horn = play(this.exterior, shot, level, rate, pan, delay)
    this.echoes.push(horn)
    horn.onended = () => {
      const i = this.echoes.indexOf(horn)
      if (i >= 0) this.echoes.splice(i, 1)
    }
  }
  stop() {
    this.primed = false
    for (const sound of this.echoes) sound.stop()
    this.echoes.length = 0
    this.update(0, 0, false)
  }
  update(pressure: number, rpm: number, inside: boolean) {
    if (pressure === 0 && this.pressure === 0) return
    const t = this.mix.context.currentTime
    smooth(this.nozzle.frequency, 1040 + .14 * rpm + pressure * 590, t, .067)
    smooth(this.hiss.level, pressure * (inside ? .65 : .82), t, .027)
    smooth(this.body.level, pressure * 1.12, t, .04)
    if (pressure > .54) this.primed = true
    if (this.primed && pressure < .19) {
      this.primed = false
      play(this.mix, this.shots.release, inside ? .24 : .36, 1 + .000021 * rpm, -.12)
    }
    this.pressure = pressure
  }
}
