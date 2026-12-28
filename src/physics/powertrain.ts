import type { Tyre } from './tyre'
import { stock, type DriveInput, type Gear, type Setup, type Transmission } from './types'

export const DT = 1 / 120
export const MASS = 775 // 700 kg car plus 75 kg driver
export const RADIUS = 0.275
export const HALF_BASE = 1.075
export const HALF_TRACK = 0.66
export const GRAVITY = 9.81
export const FRONT_WEIGHT = 0.6

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

// Zastava Yugo 45, FIA form A-5244 §§603, 605. The zeroth ratio is reverse.
// https://historicdb.fia.com/car/zastava-yugo-45
const FINAL = 64 / 17
const FOUR = [52 / 14, 43 / 12, 38 / 17, 57 / 39, 61 / 59].map(g => g * FINAL)
// Gearboxes of the cars from Žika's yard, by the number of gears. A shorter
// first and taller last gears, with smaller steps between them.
const BOXES: Record<number, readonly number[]> = {
  4: FOUR,
  5: [3.7, 3.6, 2.12, 1.46, 1.1, 0.87].map(g => g * FINAL),
  6: [3.7, 3.75, 2.3, 1.6, 1.21, 0.97, 0.79].map(g => g * FINAL),
  7: [3.7, 3.9, 2.55, 1.82, 1.38, 1.09, 0.88, 0.72].map(g => g * FINAL),
  8: [3.8, 4.2, 2.8, 2.02, 1.54, 1.23, 1, 0.82, 0.67].map(g => g * FINAL),
  9: [3.9, 4.6, 3.1, 2.26, 1.73, 1.38, 1.13, 0.93, 0.77, 0.64].map(g => g * FINAL),
}
// Aggregate drivetrain losses tuned against the stock car's acceleration.
const EFFICIENCY = [0.83, 0.855, 0.857, 0.866, 0.87]
const efficiency = (gear: number) => EFFICIENCY[Math.min(gear, 4)]
const RPM_FACTOR = 30 / (Math.PI * RADIUS)
const IDLE = 880
const SHIFT_DURATION = 0.39
// Seconds a brake held to a stop keeps the car there before it selects reverse.
const REVERSE_PAUSE = 1
// Extra crank torque by gear. Keep the short first gear near the grip
// limit and save the full shot for an overtake in the taller ratios.
// Each stage is 30% above the first kit this taxi carried.
const shotNm = (ratio: number) => (ratio > 3 * FINAL ? 49.4 : ratio > 1.95 * FINAL ? 88.4 : 104)
const VALVE_RESPONSE = 1 - Math.exp(-DT / 0.08)
const SLIP_RESPONSE = 1 - Math.exp(-DT / 0.04)

// Approximation to a healthy 903 cc engine. Peak 62 Nm at 3000 rpm, 33 kW at 5600.
// The taxi's own engine is breathed on: a fifth more torque right across
// the curve brings 100 km/h up in about 17.5 s and adds 13 km/h on top.
const TUNE = 1.2
const TORQUE = [
  [0, 0],
  [900, 39],
  [1700, 54],
  [2400, 59.2],
  [3000, 62],
  [4200, 60.3],
  [5000, 57.8],
  [5600, 56.3],
  [5800, 53.9],
  [6100, 49],
  [6300, 0],
]

function engineTorque(rpm: number) {
  for (let i = 1; i < TORQUE.length; i++) {
    const [hi, b] = TORQUE[i]
    if (hi >= rpm) {
      const [lo, a] = TORQUE[i - 1]
      return TUNE * (a + ((b - a) * (rpm - lo)) / (hi - lo))
    }
  }
  return 0
}

/** The driver shifts the gearbox, the Yugo's period four-speed or a newer one, and slips the clutch at launch. */
export class Powertrain {
  gear: Gear = 1
  transmission: Transmission = 'auto'
  clutch = 0
  stalled = false
  private stalledFor = 0
  private setup: Readonly<Setup> = stock
  private box: readonly number[] = FOUR
  /** Acceleration, smoothed over the last quarter of a second, in m/s². */
  private gain = 0
  private lastSpeed = 0
  /** How hard the driver has been pressing on of late, 0 to 1. It rises
   * faster than it falls, so taps on a key do not send a modern box up and
   * down between two gears. */
  private demand = 0
  tune(setup: Readonly<Setup>) {
    this.setup = setup
    this.box = BOXES[setup.gears] ?? FOUR
    if (this.gear > this.top) this.gear = this.top
  }
  private get top() {
    return (this.box.length - 1) as Gear
  }
  /** The gear to be in at this speed. */
  private speedGear(speed: number): Gear {
    if (speed < -0.1) return -1
    if (this.box === FOUR) return speed < 10 ? 1 : speed < 16 ? 2 : speed < 25 ? 3 : 4
    let gear = 1
    while (gear < this.top && speed * this.revs(gear as Gear) > 4300) gear++
    return gear as Gear
  }
  /** Newtons at the wheels that full throttle gives in a gear. */
  private force(gear: Gear, speed: number) {
    const rpm = Math.max(1200, speed * this.revs(gear))
    return (engineTorque(rpm) * this.setup.torque * this.box[gear] * this.setup.gearing * efficiency(gear)) / RADIUS
  }
  /** Whether the next gear still pulls the car along. Without this a close
   * gearbox would hunt between two gears near its top speed. */
  private pulls(speed: number, gas: number) {
    if (this.box === FOUR || gas < 0.6) return true
    const lost = this.force(this.gear, speed) - this.force((this.gear + 1) as Gear, speed)
    return lost * gas < this.gain * MASS
  }
  /** Revs for each metre a second in this gear. */
  private revs(gear: Gear) {
    return RPM_FACTOR * this.box[Math.max(0, gear)] * this.setup.gearing
  }
  /** Seconds the driver needs for a gear change. */
  private get shiftTime() {
    return SHIFT_DURATION * this.setup.shift
  }
  get shifting() {
    return this.shiftLeft > 0
  }
  rpm = IDLE
  boost = 0
  private metering = 1
  private easing = 1
  brake = 0
  digitalBrake = false
  holding = true
  private matching = 0
  private shiftLeft = 0
  /** Seconds left before a held brake selects reverse. Letting the pedal go
   * clears it, so a fresh press at a standstill reverses at once. */
  private reverseWait = 0
  private accelerator = 0

  private cutNitro() {
    this.boost = 0
    this.metering = 1
  }

  reset(speed: number) {
    this.cutNitro()
    this.digitalBrake = false
    this.gear = this.transmission === 'clutch' && Math.abs(speed) < 0.1 ? 0 : this.speedGear(speed)
    this.clutch = 0
    this.stalled = false
    this.stalledFor = 0
    this.rpm = clamp(Math.abs(speed) * this.revs(this.gear), IDLE, 6300)
    this.pedal =
      this.throttleTarget =
      this.brake =
      this.matching =
      this.shiftLeft =
      this.accelerator =
        0
    this.reverseWait = REVERSE_PAUSE
    this.demand = this.gain = 0
    this.lastSpeed = Math.abs(speed)
    this.holding = Math.abs(speed) < 0.1
  }

  mode(next: Transmission, speed: number) {
    this.cutNitro()
    this.transmission = next
    this.gear = next === 'clutch' && Math.abs(speed) < 1.2 ? 0 : this.speedGear(speed)
    this.stalled = false
    this.stalledFor = 0
    this.rpm = Math.max(this.rpm, IDLE)
    this.clutch = 0
    this.matching = this.shiftLeft = this.accelerator = this.pedal = this.throttleTarget = 0
  }

  select(target: Gear, speed: number, pedal: number): string {
    if (this.transmission === 'auto') return 'Switch to manual with G'
    if (target === this.gear) return ''
    if (target > this.top) return `This gearbox has ${this.top} gears`
    if (this.transmission === 'clutch' && pedal < 0.65 && this.clutch < 0.65) return 'Hold Shift to use the clutch'
    if ((target < 0 && speed > 0.85) || (target > 0 && speed < -0.85)) return 'Stop before reversing direction'
    if (target !== 0 && Math.abs(speed) * this.revs(target) > 6500)
      return 'Too fast for that gear'
    this.gear = target
    this.cutNitro()
    this.clutch = 1
    this.shiftLeft = this.transmission === 'manual' ? this.shiftTime : 0.119 * this.setup.shift
    this.matching = this.transmission === 'manual' && target !== 0 ? this.shiftTime + 0.32 : 0
    this.accelerator = 0
    return ''
  }
  /** The engine dies for good. Only a reset or a restart brings it back. */
  kill() {
    this.cutNitro()
    this.stalled = true
  }
  /** The tank ran dry, or the ignition was cut. The engine stops where it is. */
  cut() {
    if (this.stalled) return
    this.stalled = true
    this.stalledFor = 0
    this.cutNitro()
    this.rpm = this.accelerator = 0
  }
  restart(pedal: number) {
    if (!this.stalled) return ''
    if (this.gear !== 0 && pedal < 0.65 && this.clutch < 0.65) return 'Depress clutch or select neutral'
    this.stalled = false
    this.stalledFor = 0
    this.rpm = 1040
    this.shiftLeft = 0.19
    return ''
  }

  get engineLoad() {
    return this.accelerator
  }
  private throttleTarget = 0
  private pedal = 0

  /** Select a ratio before applying pedal pressure. Auto uses the same
   * clutch, engine, brakes and open differential as the manual modes. */
  step(input: DriveInput, speed: number, lateralSpeed: number) {
    const v = Math.abs(speed)
    const auto = this.transmission === 'auto'
    const assist = this.transmission !== 'clutch'
    let gas = clamp(input.throttle)
    let brake = clamp(input.brake)
    this.shiftLeft = Math.max(0, this.shiftLeft - DT)
    if (!this.shifting && this.matching <= 0) this.gain += ((v - this.lastSpeed) / DT - this.gain) * 0.033
    this.lastSpeed = v
    // A trigger may rest slightly off zero.
    if (brake < 0.05) this.reverseWait = 0
    else if (!auto || input.brakeOnly || (speed > 0.35 && this.gear > 0)) this.reverseWait = REVERSE_PAUSE
    else if (!input.handbrake) this.reverseWait = Math.max(0, this.reverseWait - DT)
    if (auto) {
      if (brake > 0) gas = 0
      const reverse = brake >= 0.05 && this.reverseWait <= 0 && !input.brakeOnly && !input.handbrake
      if (reverse && speed < 0.35) {
        if (this.gear > 0) this.changeDirection(-1)
        gas = brake
        brake = 0
      } else if (gas > 0 && speed < -0.35) {
        brake = gas
        gas = 0
      } else if (gas > 0 && this.gear < 0) this.changeDirection(1)
      if (!this.shifting && this.gear > 0) {
        const geared = v * this.revs(this.gear)
        const modern = this.box !== FOUR
        this.demand += ((gas - this.demand) * DT) / (gas > this.demand ? 0.4 : 1.6)
        const ask = modern ? this.demand : gas
        // With gears to spare, the revs stay low until the driver asks for
        // more, and lifting off changes up. The smaller steps leave room to
        // drop a gear sooner.
        const up = modern ? 2300 + 3480 * ask : 3400 + 2380 * ask
        const kick = modern && this.gear > 1 && v * this.revs((this.gear - 1) as Gear) < 1850 + 2900 * ask
        if (this.gear < this.top && geared > up && (modern ? !brake : gas > 0.1) && (geared > 6050 || this.pulls(v, gas))) {
          this.gear = (this.gear + 1) as Gear
          this.clutch = 1
          this.shiftLeft = this.shiftTime
          this.matching = this.shiftLeft + 0.32
        } else if (this.gear > 1 && (geared < 1350 + 1300 * ask || kick)) {
          this.gear = (this.gear - 1) as Gear
          this.clutch = 1
          this.shiftLeft = this.shiftTime * 0.75
          this.matching = this.shiftLeft + 0.32
        }
      }
    }
    // Take up master-cylinder slack before full brake pressure. A quick
    // key tap now lets the driver trim speed without instantly locking up.
    this.pedal +=
      (brake - this.pedal) *
      (1 - Math.exp(-DT / (brake > this.pedal ? (input.digitalPedals ? 0.066 : 0.033) : 0.026)))
    if (!brake && this.pedal < 0.001) this.pedal = 0
    if (brake > 0) this.digitalBrake = Boolean(input.digitalPedals)
    this.brake = this.pedal
    this.holding =
      ((!gas && (brake > 0 || input.handbrake || assist)) || this.stalled) &&
      v < (this.holding ? 0.32 : 0.095) &&
      Math.abs(lateralSpeed) < 0.33
    // The assisted driver lifts on the way up and blips on the way
    // down. A clutch-mode driver chooses the revs with the accelerator.
    this.matching = Math.max(0, this.matching - DT)
    this.throttleTarget = this.stalled ? 0 : gas
    if (this.matching > 0) {
      const rpm = v * this.revs(this.gear)
      const error = rpm - this.rpm
      const blip = clamp((error - 80) / 950) * 0.94
      if (this.shiftLeft > 0.09) this.throttleTarget = blip
      else if (rpm > IDLE && error < -180) this.throttleTarget = gas * clamp((error + 640) / 460)
      else if (!this.shifting) this.matching = 0
    }
    const response = this.throttleTarget > this.accelerator ? (input.digitalPedals ? 10 : 14) : 26
    this.accelerator += (this.throttleTarget - this.accelerator) * (1 - Math.exp(-DT * response))
    if (this.stalled || this.accelerator < 0.0001) this.accelerator = 0
    const gate = assist ? clamp(this.shiftLeft / (this.shiftTime * 0.55)) : this.shifting ? 1 : 0
    const pedal = Math.max(auto ? 0 : clamp(input.clutch ?? 0), gate)
    this.clutch += clamp(pedal - this.clutch, -DT * (assist ? 6 : 2.25), DT * 17)
  }

  /** Meter the bottle in fixed ticks. Shifting, braking and coasting
   * close the valve immediately. The same response on opening and closing
   * keeps repeated short taps from delivering more than the metered dose. */
  inject(input: DriveInput, speed: number, seconds: number) {
    if (!this.boost && seconds <= 0) return 0
    if (
      this.stalled || this.rpm < 550 || this.shifting || this.matching > 0 || this.gear <= 0 || this.holding ||
      this.clutch > 0.1 || (input.clutch ?? 0) > 0.1 || input.handbrake || input.brake > 0 ||
      this.brake > 0.05 || input.throttle < 0.1 || speed < -0.03
    ) {
      this.cutNitro()
      return 0
    }
    const used = this.rpm < 6700 ? clamp(seconds, 0, DT) : 0
    this.boost += (used / DT - this.boost) * VALVE_RESPONSE
    if (this.boost < 0.0001) this.cutNitro()
    return used
  }

  /**
   * Both outputs of an open differential see the same torque. Their mean
   * speed turns the input shaft. Solve for a clutch torque which matches
   * crank and shaft at the end of this time step, within the torque the
   * pressure plate can actually transmit. A spinning wheel can therefore
   * flare the engine, and a locked one can stall it.
   */
  drive(left: Tyre, right: Tyre) {
    const index = Math.max(0, this.gear)
    const lever = Math.sign(this.gear) * this.box[index] * this.setup.gearing
    const ratio = lever * RPM_FACTOR * 0.5
    // Gearbox losses oppose the flow of power in either direction.
    const output = lever / (2 * RADIUS)
    const drive = output * efficiency(index),
      coast = output / efficiency(index)
    const assist = this.transmission !== 'clutch'
    const contact = this.gear === 0 ? 0 : 1 - this.clutch
    const shaft = (left.tread + right.tread) * ratio
    const gas = this.accelerator
    const governor = clamp((IDLE + 67 - this.rpm) * 0.13, 0, 26)
    const pumping = (6.9 + 0.00148 * this.rpm) * (1 - gas)
    // While slipping away from rest, take up the slack with the idle
    // circuit. Low trigger pressure should be enough to creep into a bay.
    const launch = IDLE + gas * 1370
    const starting = assist && shaft < launch && this.gear !== 0 && gas > 0.001 && !this.holding
    const reserve = starting ? clamp((1800 - this.rpm) / 580) * clamp(gas * 5) : 0
    // The shot goes through the same clutch, differential and tyres as
    // combustion torque. Ease it off if a front tyre spins or the engine
    // approaches its temporary rev ceiling.
    let shot = 0
    if (this.boost) {
      const allowance = clamp((0.17 - Math.max(left.slipRatio, right.slipRatio)) / 0.08)
      this.metering += (allowance - this.metering) * SLIP_RESPONSE
      shot = this.boost * shotNm(this.box[index]) * gas * clamp((6750 - this.rpm) / 600) * this.metering
    }
    // Modern electronics trim the engine rather than let a front tyre spin.
    if (this.setup.traction) {
      const allowance = clamp((0.15 - Math.max(left.slipRatio, right.slipRatio)) / 0.09, 0.3)
      this.easing += (allowance - this.easing) * SLIP_RESPONSE
    } else this.easing = 1
    const engine = engineTorque(this.rpm) * this.setup.torque * this.easing * gas + shot + governor - pumping * (1 - reserve)
    const rpmPerNm = (DT * 30) / (Math.PI * 0.125)
    const free = this.stalled ? 0 : this.rpm + engine * rpmPerNm
    // The kit adds clamp load in proportion to the extra torque. The
    // clutch pedal and shift cut still disconnect the wheels completely.
    let capacity = (this.stalled ? 15 : 103 * Math.max(1, this.setup.torque) + shot) * contact * contact
    if (this.matching > 0) capacity = Math.min(capacity, 66)
    if (assist && shaft < launch) {
      const bite = this.throttleTarget ? 1 : clamp(gas * 1.6)
      capacity = starting ? Math.min(capacity, bite * Math.max(0, engine + (this.rpm - launch) * 0.018)) : 0
    }
    let torque = 0
    if (capacity > 0) {
      const residual = (t: number) => {
        const f = t * (t >= 0 ? drive : coast)
        return free - (this.stalled ? 0 : t * rpmPerNm) - (left.predict(f) + right.predict(f)) * ratio
      }
      let a = -capacity,
        b = capacity
      let ra = residual(a)
      if (ra <= 0) torque = a
      else {
        let rb = residual(b)
        if (rb >= 0) torque = b
        else {
          // Bracket the monotone root, including the change in slope at
          // brake lock and at tyre saturation. Halve a stale endpoint's
          // weight to avoid sticking to the steep side of the curve.
          let last = 0
          for (let i = 0; i < 12; i++) {
            torque = a + (b - a) * (ra / (ra - rb))
            const r = residual(torque)
            if (Math.abs(r) < 0.025 || b - a < 0.0005) break
            if (r > 0) {
              a = torque
              ra = r
              if (last > 0) rb *= 0.5
              last = 1
            } else {
              b = torque
              rb = r
              if (last < 0) ra *= 0.5
              last = -1
            }
          }
        }
      }
    }
    if (!this.stalled) {
      this.rpm = clamp(free - torque * rpmPerNm, assist ? IDLE : 0, 6800)
      this.stalledFor = !assist && this.rpm < 425 ? this.stalledFor + DT : 0
      if (this.stalledFor > 0.057) {
        this.stalled = true
        this.cutNitro()
        this.rpm = this.accelerator = 0
      }
    }
    return torque * (torque >= 0 ? drive : coast)
  }

  private changeDirection(gear: Gear) {
    this.gear = gear
    this.matching = this.shiftLeft = this.accelerator = this.pedal = 0
  }
}
