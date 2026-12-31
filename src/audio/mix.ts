import {cab} from '../cars/shape'
import {RushSound} from './rush'
import {PassengerVoices} from './voices'
import {Bystanders} from './bystanders'
import {TaxiSounds} from './taxi'
import {CabinSound} from './cabin'
import {TramSound,type AudibleTram} from '../trams/sound'
import type { Impact, VehicleState } from '../physics'
import { clip, filter, gain, loop, note, play, smooth } from './sources'
import { effectBuffers, type Samples } from './samples'
import { tyreSound } from './tyres'
import { brakeSound } from './brakes'
import { PassingRider } from './two-wheels'
import { BICYCLE, SCOOTER } from '../traffic/kinds'

export interface AudibleCar { x: number, z: number, speed: number, type?: number, id?: number, parked?: boolean }
type Layer = ReturnType<typeof loop>
type Note = ReturnType<typeof note>

// Two firing events per revolution. Use the exact number of cycles retained
// by prepare.py and the browser's decoded durations to prevent beating.
const CYCLES = [44, 56, 200, 236]
const MOTOR_FILES = ['idle.wav', 'low.wav', 'mid.wav', 'high.wav']

// The one-second mono clip includes a distinct chirp around 150 ms. It
// sounds like a repeating alarm during long slides. Crossfade quieter
// stretches once on decode, with the last joining the first at the seam.
function skidTexture(ctx: BaseAudioContext, sample: AudioBuffer) {
  const offsets = [0.21, 0.47, 0.32, 0.63, 0.39, 0.57, 0.24, 0.49, 0.68, 0.35, 0.52]
  const src = sample.getChannelData(0)
  const step = Math.floor(src.length * 0.2), fade = Math.floor(step * 0.55)
  const buffer = ctx.createBuffer(1, offsets.length * step, sample.sampleRate)
  const dst = buffer.getChannelData(0)
  for (let i = 0; i < offsets.length; i++) {
    const start = Math.floor(offsets[i] * src.length)
    const next = (i + 1) % offsets.length * step
    for (let j = 0; j < fade; j++) {
      const phase = j / fade * Math.PI * 0.5
      dst[i * step + j] += Math.sin(phase) * src[start + j]
      dst[next + j] += Math.cos(phase) * src[start + step + j]
    }
    dst.set(src.subarray(start + fade, start + step), i * step + fade)
  }
  return buffer
}

function skidLoop(to: AudioNode, buffer: AudioBuffer, offset: number) {
  // StereoPanner splits the mono sample across two channels at centre.
  const pan = to.context.createStereoPanner()
  pan.connect(to)
  const voice = loop(pan, buffer, to.context.currentTime, offset)
  return (t: number, level: number, rate: number, side: number) => {
    smooth(voice.level, level * Math.SQRT2, t, 0.043)
    smooth(voice.rate, rate, t, 0.052)
    smooth(pan.pan, side, t, 0.066)
  }
}

class PassingCar {
  private motor: Layer
  private tyres: Layer
  private pan: AudioParam
  private oldDistance = Infinity
  private oldX = Infinity
  private oldZ = Infinity
  private pitch: number

  constructor(to: AudioNode, engine: AudioBuffer, hiss: AudioBuffer, index: number) {
    const panner = to.context.createStereoPanner()
    panner.connect(to)
    this.pan = panner.pan
    this.pitch = 0.88 + index * 0.105
    this.motor = loop(filter(panner, 'lowpass', 1340), engine, to.context.currentTime, index * 0.37)
    this.tyres = loop(filter(panner, 'bandpass', 910, 0.52), hiss, to.context.currentTime, index * 0.49)
  }

  update(t: number, dt: number, state: VehicleState, car?: AudibleCar) {
    if (!car) {
      smooth(this.motor.level, 0, t)
      smooth(this.tyres.level, 0, t)
      this.oldDistance = Infinity
      return
    }
    const dx = car.x - state.x, dz = car.z - state.z
    const distance = Math.hypot(dx, dz)
    const continuity = Math.hypot(car.x - this.oldX, car.z - this.oldZ) < Math.max(1.5, dt * 55)
    const closure = continuity ? clip((this.oldDistance - distance) / Math.max(0.005, dt), -58, 58) : 0
    const doppler = 343 / (343 - closure)
    const falloff = clip((42 - distance) / 16) / (1 + (distance * 0.19) ** 1.5)
    const side = (dx * Math.cos(state.heading) + dz * Math.sin(state.heading)) / Math.max(2, distance)
    const speed = Math.abs(car.speed)
    smooth(this.pan, 0.87 * side, t, 0.04)
    smooth(this.motor.rate, (0.47 + clip(speed / 22) * 0.79) * this.pitch * doppler, t, 0.09)
    smooth(this.motor.level, (0.087 + 0.105 * clip(speed / 9)) * falloff, t)
    smooth(this.tyres.rate, (0.6 + speed * 0.022) * doppler, t)
    smooth(this.tyres.level, clip((speed + 0.45 * Math.abs(closure)) / 18) * 0.5 * falloff, t, 0.038)
    this.oldX = car.x
    this.oldZ = car.z
    this.oldDistance = distance
  }
}

export class DriveMix {
  private readonly ctx: BaseAudioContext
  private readonly master: AudioParam
  private readonly mix: GainNode
  private readonly exterior: BiquadFilterNode
  private readonly exteriorLevel: AudioParam
  private readonly intake: BiquadFilterNode
  private readonly fallback: Note
  private readonly rush: RushSound
  private readonly horns: Note[]
  private readonly motor: Layer[] = []
  private readonly baseRPM: number[] = []
  private readonly traffic: PassingCar[] = []
  private readonly bicycle: PassingRider
  private readonly scooter: PassingRider
  private readonly road: Layer
  private readonly wind: Layer
  private readonly rattle: Layer
  private readonly scrub: Layer
  private readonly scrubHz: AudioParam
  private readonly pads: Layer
  private readonly padsHz: AudioParam
  private readonly shoes: Note[]
  private readonly hiss: AudioBuffer
  readonly cabin:CabinSound
  readonly taxi:TaxiSounds
  readonly voices:PassengerVoices
  readonly bystanders:Bystanders
  private readonly rails: TramSound
  private readonly knock: AudioBuffer
  private readonly metal: AudioBuffer
  private readonly travel = [0, 0, 0, 0]
  private glass?: AudioBuffer
  private debris?: AudioBufferSourceNode
  private city?: Layer
  private frontSkid?: ReturnType<typeof skidLoop>
  private rearSkid?: ReturnType<typeof skidLoop>
  private gear: number|undefined
  private bumped = -1
  private impact?: Impact
  private struck = -1
  private silent = true

  constructor(ctx: BaseAudioContext, samples?: Samples) {
    this.ctx = ctx
    const effects = effectBuffers(ctx, samples)
    const level = gain(ctx.destination)
    this.master = level.gain
    // Leave headroom for a horn and a collision on the same frame.
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 2) * 0.94)
    limiter.connect(level)
    this.mix = gain(filter(limiter, 'highpass', 36), 0.5)
    const windows = gain(this.mix, 1)
    this.exteriorLevel = windows.gain
    this.exterior = filter(windows, 'lowpass', 15800)
    this.bicycle = new PassingRider(this.exterior, effects.chain, effects.bell)
    this.scooter = new PassingRider(this.exterior, effects.motor)
    this.intake = filter(this.mix, 'lowpass', 1560)
    // A small synthesized four-cylinder runs immediately, while the recorded
    // loops stream in. Playback remains possible if audio files are missing.
    this.fallback = note(this.intake, 880 / 120,
      [0.04, 0.14, 0.11, 1, 0.07, 0.22, 0.04, 0.54, 0.11, 0.04, 0.06, 0.28, 0, 0.08, 0.02, 0.11])
    const hornBus = gain(this.exterior, 1)
    const echo = ctx.createDelay(0.2)
    echo.delayTime.value = 0.082
    hornBus.connect(echo)
    echo.connect(gain(this.exterior, 0.13))
    this.horns = [
      note(hornBus, 411, [0.92, 0.71, 0.5, 0.18, 0.27, 0.12, 0.17, 0.07, 0.08]),
      note(hornBus, 493, [1, 0.38, 0.29, 0.3, 0.16, 0.11, 0.08]),
    ]
    this.hiss = effects.hiss
    this.rush = new RushSound(this.exterior, this.mix, this.hiss, effects)
    this.cabin=new CabinSound(this.mix,this.exterior,this.hiss,effects.drops,effects.click)
    this.road = loop(filter(this.mix, 'bandpass', 290, 0.45), this.hiss)
    const rubber = filter(this.mix, 'bandpass', 900, 1.12)
    this.scrubHz = rubber.frequency
    this.scrub = loop(rubber, this.hiss, ctx.currentTime, 2.16)
    // Pads and shoes rub out at the wheels, so the cabin muffles them
    // along with the tyres. Two shoes a few hertz apart beat like a squeak.
    const discs = filter(this.exterior, 'bandpass', 520, 0.8)
    this.padsHz = discs.frequency
    this.pads = loop(discs, this.hiss, ctx.currentTime, 1.13)
    this.shoes = [
      note(this.exterior, 1400, [1, 0.42, 0.2, 0.08]),
      note(this.exterior, 1413, [1, 0.3, 0.26]),
    ]
    this.wind = loop(filter(this.exterior, 'bandpass', 1250, 0.68), this.hiss, ctx.currentTime, 0.72)
    this.rattle = loop(filter(this.mix, 'bandpass', 88, 0.83), this.hiss, ctx.currentTime, 1.51)
    this.knock = effects.knock
    this.taxi = new TaxiSounds(this.mix,this.knock,effects.latch,effects.hinge)
    this.voices=new PassengerVoices(this.mix)
    this.bystanders=new Bystanders(this.mix)
    this.rails = new TramSound(this.exterior, this.hiss, this.knock, effects.gong)
    this.metal = effects.metal
  }

  async load(signal: AbortSignal) {
    const decode = async (name: string) => {
      const r = await fetch('./audio/' + name, { signal })
      if (!r.ok) throw new Error('Missing audio clip ' + name)
      const result = await this.ctx.decodeAudioData(await r.arrayBuffer())
      signal.throwIfAborted()
      return result
    }
    const files = await Promise.allSettled([
      Promise.all(MOTOR_FILES.map(decode)).then(buffers => {
        const t = this.ctx.currentTime + 0.03
        buffers.forEach((buffer, i) => {
          const base = 30 * CYCLES[i] / buffer.duration
          this.baseRPM.push(base)
          this.motor.push(loop(this.intake, buffer, t, 0, 880 / base))
        })
        for (let i = 0; i < 3; i++) this.traffic.push(new PassingCar(this.exterior, buffers[2], this.hiss, i))
      }),
      decode('tyre.wav').then(sample => {
        const buffer = skidTexture(this.ctx, sample)
        this.frontSkid = skidLoop(this.exterior, buffer, 0)
        this.rearSkid = skidLoop(this.exterior, buffer, buffer.duration * 0.427)
      }),
      decode('crash.mp3').then(buffer => { this.glass = buffer }),
      decode('borca.mp3').then(buffer => { this.city = loop(this.exterior, buffer) }),
      this.bystanders.load(),
    ])
    if (!signal.aborted) {
      for (const item of files) if (item.status === 'rejected') console.warn('Audio layer skipped', item.reason)
    }
  }

  silence(quiet: boolean) {
    this.silent = quiet
    this.cabin.set(!quiet)
    smooth(this.master, quiet ? 0 : 0.89, this.ctx.currentTime, quiet ? 0.012 : 0.055)
    if (quiet) {
      this.horn(false)
      this.rush.stop()
      this.bicycle.stop()
      this.scooter.stop()
      this.bystanders.stop()
      const t = this.ctx.currentTime
      this.frontSkid?.(t, 0, 0.71, 0)
      this.rearSkid?.(t, 0, 0.6, 0)
      smooth(this.scrub.level, 0, t, 0.022)
      smooth(this.pads.level, 0, t, 0.022)
      for (const shoe of this.shoes) smooth(shoe.level, 0, t, 0.022)
      this.debris?.stop(this.ctx.currentTime + 0.07)
      this.debris = undefined
      this.gear = undefined
    }
  }

  answer(car: {x: number; z: number; id: number}, state: VehicleState, kind?: Parameters<RushSound['answer']>[2]) {
    if (!this.silent) this.rush.answer(car, state, kind)
  }

  horn(on: boolean) {
    const t = this.ctx.currentTime
    for (let i = 0; i < this.horns.length; i++) {
      const voice = this.horns[i]
      smooth(voice.level, on && !this.silent ? (i ? 0.13 : 0.225) : 0, t, on ? 0.008 : 0.023)
      smooth(voice.pitch, (i ? 493 : 411) * (on ? 1 : 0.97), t, 0.017)
    }
  }

  private engine(t: number, state: VehicleState, throttle: number, cockpit: boolean, radioLevel: number) {
    if (this.gear !== undefined && this.gear !== state.gear && (Math.abs(state.speed) > 1 || state.transmission!=='auto')) {
      play(this.mix, this.metal, cockpit ? 0.14 : 0.065, 1.35, 0.15, .234)
      play(this.mix, this.knock, cockpit ? 0.16 : 0.10, 1.8, 0.1, 0.41)
    }
    this.gear = state.gear
    const idleHunt = 9 * Math.sin(5.44 * t) + 7 * Math.sin(9.33 * t)
    // Let a clutch stall audibly pull the idle down to the stall threshold.
    const rpm = clip(state.rpm + idleHunt, 425, 6800)
    const rev = clip((rpm - 880) / 5100)
    // The drivetrain already filters the pedal and opens the clutch on
    // assisted shifts. Follow its actual torque cut and the driver's blips.
    const load = clip(state.engineLoad ?? throttle)
    // Leave a little room for the receiver under acceleration. The motor
    // ramps below smooth the change. Tyre and warning cues are independent.
    const volume = 0.56 * (1 - .39 * clip(radioLevel*2))
    const level = state.stalled?0:(0.18 + 0.147 * Math.sqrt(rev) + 0.20 * load) * (cockpit ? 0.81 : 1) * volume * cab.loud
    smooth(this.intake.frequency, (1450 + 2200 * rev + 1400 * load) * (cockpit ? 0.57 : 1), t)
    smooth(this.fallback.pitch, rpm * cab.pitch / 120, t, 0.031)
    smooth(this.fallback.level, this.motor.length ? 0 : level * 0.34, t, 0.08)
    // Varispeed keeps the firing order continuous. Overlap only the two
    // adjacent recordings, with logarithmic spacing across engine speed.
    for (let i = 0; i < this.motor.length; i++) {
      const base = this.baseRPM[i]
      const adjacent = this.baseRPM[i + (rpm < base ? -1 : 1)]
      const distance = adjacent ? clip(Math.log(rpm / base) / Math.log(adjacent / base)) : 0
      const weight = Math.cos(distance * Math.PI / 2)
      smooth(this.motor[i].rate, rpm / base * cab.pitch, t, 0.031)
      smooth(this.motor[i].level, weight * level, t, 0.051)
    }
  }

  private surfaces(t: number, state: VehicleState) {
    const speed = Math.hypot(state.vx, state.vz)
    const v = clip(speed / 37)
    const tyres = tyreSound(state, speed)
    const { rolling, roughness, tread } = tyres
    smooth(this.road.level, (0.41 + roughness * 0.26) * rolling, t)
    smooth(this.road.rate, 0.57 + tread * 0.92, t)
    smooth(this.rattle.level, roughness * rolling * 0.75, t)
    smooth(this.rattle.rate, 0.38 + tread * 1.37, t)
    smooth(this.wind.level, Math.pow(v, 1.67) * 0.51, t, 0.16)
    smooth(this.wind.rate, 0.73 + 0.41 * v, t)
    if (this.city) smooth(this.city.level, 0.118 - rolling * 0.058, t, 0.22)
    smooth(this.scrub.level, tyres.scrubLevel, t, 0.035)
    smooth(this.scrubHz, tyres.scrubHz, t, 0.062)
    smooth(this.scrub.rate, 0.65 + 0.81 * v, t)
    this.frontSkid?.(t, tyres.frontLevel, tyres.frontRate, tyres.frontPan)
    this.rearSkid?.(t, tyres.rearLevel, tyres.rearRate, tyres.rearPan)
    const brakes = brakeSound(state)
    smooth(this.pads.level, brakes.rushLevel, t, 0.04)
    smooth(this.padsHz, brakes.rushHz, t, 0.07)
    for (let i = 0; i < 2; i++) {
      smooth(this.shoes[i].level, brakes.squealLevel * (i ? 0.44 : 0.56), t, 0.03)
      smooth(this.shoes[i].pitch, brakes.squealHz * (i ? 1.009 : 1), t, 0.05)
    }
    const hole = state.pothole
    if (hole && t - this.bumped > 0.14) {
      this.bumped = t
      play(this.mix, this.knock, 0.07 + 0.15 * hole.size, 1.5 - 0.3 * hole.size, hole.side * 0.36)
    }
    let jolt = 0, side = 0
    for (let i = 0; i < 4; i++) {
      const compression = state.travel[i] - this.travel[i]
      if (compression > jolt) {
        jolt = compression
        side = i % 2 ? 1 : -1
      }
      this.travel[i] = state.travel[i]
    }
    if (jolt > 0.046 && t - this.bumped > 0.14 && speed > 1 && state.grounded) {
      this.bumped = t
      play(this.mix, this.knock, clip(jolt * 2.2, 0.06, 0.25), 1.39, side * 0.36)
    }
  }

  private collision(t: number, hit: Impact) {
    if (hit === this.impact || t - this.struck < 0.082) return
    this.struck = t
    this.impact = hit
    const pan = clip(hit.localX * 0.64, -0.65, 0.65)
    const e = clip(hit.energy)
    const rate = 0.92 + 0.14 * Math.abs(Math.cos(t * 33.8))
    play(this.mix, this.knock, 0.13 + 0.93 * Math.sqrt(e), rate * (1.31 - 0.49 * e), pan)
    play(this.mix, this.metal, 0.09 + 0.71 * Math.sqrt(e), rate * (1.34 - 0.47 * e), pan, 0.011)
    if (this.glass && e > 0.24) {
      this.debris = play(this.exterior, this.glass, clip((e - 0.24) * 1.42), rate * 0.95, pan, 0.006)
    }
  }

  update(dt: number, state: VehicleState, throttle: number, cockpit: boolean, nearby: AudibleCar[], trams: readonly AudibleTram[] = [], radioLevel=0) {
    if (this.silent) return
    const t = this.ctx.currentTime
    // After a recovery or pause the last suspension sample is stale.
    if (this.gear === undefined) for (let i = 0; i < 4; i++) this.travel[i] = state.travel[i]
    smooth(this.exteriorLevel, cockpit ? 0.66+.28*this.taxi.opening : 1, t, 0.11)
    smooth(this.exterior.frequency, cockpit ? 2130+7380*this.taxi.opening : 15800, t, 0.085)
    this.engine(t, state, throttle, cockpit, radioLevel)
    this.rush.update(state.boost || 0, state.rpm, cockpit)
    this.surfaces(t, state)
    this.rails.update(state, trams)
    this.bystanders.update(dt, state, cockpit)
    let strongest: Impact | undefined
    for (const hit of state.impacts) if (hit.energy > (strongest?.energy ?? 0)) strongest = hit
    if (strongest) this.collision(t, strongest)
    const closest: AudibleCar[] = []
    let bike: AudibleCar | undefined, scooter: AudibleCar | undefined
    const d2 = (a: AudibleCar) => (a.x - state.x) ** 2 + (a.z - state.z) ** 2
    for (const car of nearby) {
      if (car.parked) continue
      const distance = d2(car)
      if (distance > 42 ** 2) continue
      if (car.type === BICYCLE) {
        if (distance < 11 ** 2 && (!bike || distance < d2(bike))) bike = car
        continue
      }
      if (car.type === SCOOTER) {
        if (distance < 29 ** 2 && (!scooter || distance < d2(scooter))) scooter = car
        continue
      }
      let i = 0
      while (i < closest.length && d2(closest[i]) < distance) i++
      if (i >= this.traffic.length) continue
      closest.splice(i, 0, car)
      if (closest.length > this.traffic.length) closest.pop()
    }
    this.traffic.forEach((voice, i) => voice.update(t, dt, state, closest[i]))
    this.bicycle.update(t, dt, state, bike)
    this.scooter.update(t, dt, state, scooter)
  }
}
