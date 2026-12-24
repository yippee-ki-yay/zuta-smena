import type { VehicleState } from './physics'
import { FRONT_WEIGHT, GRAVITY, MASS } from './physics/powertrain'

type Wheels = Pick<VehicleState, 'vx' | 'vz' | 'brake' | 'grounded' | 'wheelSpeeds' | 'wheelLoad'
  | 'wheelSurfaces' | 'wheelGrip' | 'slipAngles' | 'slipRatios' | 'skids'>

const WEIGHT = MASS * GRAVITY
const clip = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

function fade(x: number) {
  const u = clip(x)
  return u * u * (3 - 2 * u)
}

/** Rubber one tyre is laying down, from 0 for a clean road to 1 for a
 * locked or spinning wheel at speed. Pass the wetness under the tyre if
 * it is known, as some dry streets are simply slippery. */
export function tyreMark(s: Wheels, wheel: number, water = clip((1 - s.wheelGrip[wheel]) / 0.28)) {
  const load = s.wheelLoad[wheel], surface = s.wheelSurfaces[wheel]
  if (!s.grounded || load <= 0 || surface === 'water') return 0
  const speed = Math.hypot(s.vx, s.vz)
  const motion = Math.max(speed, Math.abs(s.wheelSpeeds[wheel]))
  const moving = clip((motion - 1.3) / 3.8)
  if (!moving) return 0
  // The light inside wheel slips the most and leaves the least.
  const rest = WEIGHT * (wheel < 2 ? FRONT_WEIGHT : 1 - FRONT_WEIGHT) / 2
  const pressure = clip(load / rest, 0, 1.25)

  // A tyre starts to print the road well before it lets go. A keyboard
  // driver is held at that threshold and never reaches the solver's skid.
  // The slip it is held at also falls in the low gears, where the engine
  // carries the wheels round against the brakes. So a pedal stamped to
  // the floor prints from the first of the slip, under the tyres that
  // take the weight.
  const give = 1 - 0.2 * water
  const along = Math.abs(s.slipRatios[wheel]) / (0.13 * give)
  const stamped = fade((s.brake - 0.62) / 0.3) * clip((pressure - 0.7) / 0.3)
  const dragged = fade((along - 0.5) / 0.3 + stamped)
  // Cornering rolls the tread across the stripe and leaves a lighter
  // scuff, and only close to the limit, which the stiffer rear tyres
  // reach at a smaller angle. A junction taken at town speed has the
  // slip without the pace to wipe any rubber off.
  const across = s.slipAngles[wheel] / ((wheel < 2 ? 0.14 : 0.105) * give)
  const scuffed = fade((Math.hypot(along, across) - 0.68) / 0.3) * fade((speed - 9.5) / 6)
  const print = Math.max(0.4 * dragged, 0.27 * scuffed)
  // Water carries the rubber away, and turf tears instead of taking it.
  const taken = (0.2 + 0.8 * (1 - water) ** 2) * (surface === 'grass' ? 0.44 : 1)
  // The solver starts counting a skid on the way up to peak grip. Only
  // what lies past the peak is rubber sliding over the road, and it has
  // to slide at some pace, with some weight on it, to come off. A light
  // inside tyre that twitches as the wheel goes over at a junction, or
  // chirps on a gear change, is no wheel locked at speed.
  const rub = motion * Math.hypot(s.slipRatios[wheel], s.slipAngles[wheel])
  const slid = clip((s.skids[wheel] - 0.25) / 0.75) * fade(rub / 4) * clip(pressure / 0.8)
  return clip(moving * pressure * taken * Math.max(slid, pressure * print))
}
