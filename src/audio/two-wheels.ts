import type { VehicleState } from '../physics'
import type { AudibleCar } from './mix'
import { clip, filter, loop, play, smooth } from './sources'

const hz = 24000
const tau = 2 * Math.PI

// One cylinder, one firing every two revolutions. The buffer holds thirty
// non-identical exhaust pulses at 3600 rpm. A little broadband energy at
// each onset keeps the CVT's sustained note from sounding like a buzzer.
function scooterEngine(ctx: BaseAudioContext) {
  const sample = ctx.createBuffer(1, hz, hz)
  const pcm = sample.getChannelData(0)
  let seed = 581, aspiration = 0
  for (let j = 0; j < pcm.length; j++) {
    const cycle = j % 800 / 800
    const angle = tau * cycle
    const timing = tau * j / hz
    const burn = Math.exp(-5.7 * cycle) * Math.min(1, 66 * cycle)
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    aspiration += .29 * (seed / 2147483648 - aspiration)
    const pop = .65 * Math.sin(6 * angle) + .33 * Math.sin(9 * angle) +
      .19 * Math.sin(17 * angle) + aspiration * .72
    const crank = .07 * Math.sin(angle) + .144 * Math.sin(2 * angle) + .088 * Math.sin(3 * angle)
    pcm[j] = (crank + burn * pop) * (.83 + .041 * Math.sin(3 * timing) + .076 * Math.cos(7 * timing))
  }
  return sample
}

function freewheel(ctx: BaseAudioContext) {
  // A spring-loaded pawl hitting a lightly damped steel ratchet. Alter
  // successive clicks so the rolling sound does not settle into a tone.
  const sample = ctx.createBuffer(1, hz, hz)
  const pcm = sample.getChannelData(0)
  for (let tooth = 0; tooth < 42; tooth++) {
    const amplitude = .53 + .14 * Math.sin(tooth * 1.273) + .21 * Math.cos(tooth * .43)
    const first = Math.round(tooth * hz / 42 + 9 * Math.sin(tooth * 2.7))
    for (let j = 0; j < 255; j++) {
      const t = j / hz
      const tick = Math.sin(tau * 1825 * t) + .49 * Math.sin(tau * 3510 * t) + .12 * Math.sin(tau * 5872 * t)
      pcm[first + j] = amplitude * tick * Math.exp(-630 * t)
    }
  }
  return sample
}

function bicycleBell(ctx: BaseAudioContext) {
  // Two strikes on the same brass dome, beating slightly as they ring out.
  const sample = ctx.createBuffer(1, hz, hz)
  const pcm = sample.getChannelData(0)
  for (const first of [0, 2112]) {
    for (let i = first; i < pcm.length; i++) {
      const t = (i - first) / hz
      const tone = (.40 * Math.sin(tau * 1530 * t) + .23 * Math.sin(tau * 1541 * t)) * Math.exp(-5.5 * t)
      const strike = (.17 * Math.sin(tau * 3200 * t) + .12 * Math.sin(tau * 4790 * t)) * Math.exp(-19 * t)
      pcm[i] += (tone + strike) * Math.min(1, 860 * t) * (first ? .62 : 1)
    }
  }
  return sample
}

/** One independent exterior voice per class. A pedestrian-scale sound
 * source must never replace a passing car or use its four-cylinder loop. */
export class PassingRider {
  private readonly voice: ReturnType<typeof loop>
  private readonly pan: AudioParam
  private readonly bell?: AudioBuffer
  private hit?: AudioBufferSourceNode
  private nextRing = 0
  private distance = Infinity
  private speed = 0
  private source?: number | AudibleCar
  constructor(private readonly bus: AudioNode, bicycle: boolean) {
    const ctx = bus.context
    const pan = ctx.createStereoPanner()
    pan.connect(bus)
    this.pan = pan.pan
    if (bicycle) this.bell = bicycleBell(ctx)
    this.voice = loop(filter(pan, 'lowpass', bicycle ? 5100 : 2550),
      bicycle ? freewheel(ctx) : scooterEngine(ctx))
  }

  stop() {
    this.hit?.stop()
    this.hit = undefined
    this.source = undefined
    smooth(this.voice.level, 0, this.bus.context.currentTime, .022)
  }

  update(t: number, dt: number, s: VehicleState, rider?: AudibleCar) {
    if (!rider) {
      if (this.source !== undefined) smooth(this.voice.level, 0, t, .095)
      this.source = undefined
      return
    }
    const x = rider.x - s.x, z = rider.z - s.z
    const d = Math.hypot(x, z), speed = Math.abs(rider.speed)
    const id = rider.id ?? rider
    const elapsed = Math.max(.005, dt)
    const tracking = id === this.source && Math.abs(d - this.distance) < 1 + elapsed * 60
    const closing = tracking ? clip((this.distance - d) / elapsed, -54, 54) : 0
    const acceleration = tracking ? (speed - this.speed) / elapsed : 0
    const doppler = 343 / (343 - closing)
    const pan = .92 * (x * Math.cos(s.heading) + z * Math.sin(s.heading)) / Math.max(1.3, d)
    smooth(this.pan, pan, t, .034)
    if (this.bell) {
      const nearby = clip((11 - d) / 6) / (1 + (d / 3.5) ** 2)
      const coasting = clip((speed - .7) / 2.6) * (1 - .87 * clip(acceleration / .45))
      smooth(this.voice.level, nearby * coasting * .108, t, .046)
      smooth(this.voice.rate, clip(speed / 5, .46, 1.74) * doppler, t, .065)
      if (t >= this.nextRing && closing > 1.2 && speed > 1.6 && this.distance > 4.8 && d <= 4.8) {
        this.nextRing = t + 12
        this.hit = play(this.bus, this.bell, .106, doppler, pan, d / 343)
      }
    } else {
      const nearby = clip((29 - d) / 12) / (1 + (d / 5.2) ** 1.65)
      const load = clip(.35 + .24 * acceleration)
      const moving = clip(speed / 5)
      // A variator holds engine rpm near the torque peak while accelerating.
      const rpm = 1650 + 2150 * moving + 1540 * clip(speed / 17) + 1740 * moving * load
      smooth(this.voice.rate, rpm / 3600 * doppler, t, .117)
      smooth(this.voice.level, nearby * (.046 + moving * .071 + .027 * load), t, .051)
    }
    this.distance = d
    this.speed = speed
    this.source = id
  }
}
