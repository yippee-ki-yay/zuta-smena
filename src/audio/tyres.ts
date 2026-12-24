import type { VehicleState } from '../physics'
import { FRONT_WEIGHT, GRAVITY, MASS } from '../physics/powertrain'
import { clip } from './sources'

type Tyres = Pick<VehicleState, 'speed' | 'brake' | 'grounded' | 'wheelSpeeds' | 'wheelLoad'
  | 'wheelSurfaces' | 'wheelGrip' | 'slipAngles' | 'slipRatios' | 'skids'>

const WEIGHT = MASS * GRAVITY
const ROUGHNESS = { road: 0.12, paving: 0.46, grass: 0.89, water: 1 }

function fade(x: number) {
  const u = clip(x)
  return u * u * (3 - 2 * u)
}

/** Instantaneous contact sound. All attack and release times live on the
 * audio clock, so replay speed and the render frame rate don't tune the car. */
export function tyreSound(state: Tyres, speed: number) {
  let load = 0, roughness = 0, rotation = 0
  let front = 0, rear = 0, frontSide = 0, rearSide = 0, total = 0
  let frontPitch = 0, rearPitch = 0, scrub = 0, colour = 0
  for (let i = 0; i < 4 && state.grounded; i++) {
    const normal = state.wheelLoad[i]
    if (normal <= 0) continue
    const surface = state.wheelSurfaces[i]
    const tread = Math.abs(state.wheelSpeeds[i])
    load += normal
    roughness += normal * ROUGHNESS[surface]
    rotation += normal * Math.min(speed + 4, tread)
    if (surface !== 'road' && surface !== 'paving') continue

    // Steering at walking pace is quiet. A spinning driven wheel can
    // still make noise before the car itself has started to move.
    const moving = fade((Math.max(speed, tread) - 1.3) / 4.8)
    if (!moving) continue
    const wet = clip((1 - state.wheelGrip[i]) / 0.28)
    // A little rollback on a hill doesn't change the sound of a launch.
    const direction = Math.abs(state.speed) < 0.6 ? state.wheelSpeeds[i] : state.speed
    const ratio = state.slipRatios[i] * Math.sign(direction)
    const demand = Math.hypot(state.slipAngles[i] / 0.14, ratio / 0.13) / (1 - 0.2 * wet)
    const rub = fade((demand - 0.36) / 0.7)
    const isFront = i < 2
    const pressure = normal / (WEIGHT * (isFront ? FRONT_WEIGHT : 1 - FRONT_WEIGHT))
    // Rubber sings at the limit before it lets go: the braked tyres in a
    // threshold stop, which is as far as a keyboard driver's wheels get,
    // and the loaded outside tyre in a bend. Rain hushes both to a hiss.
    // In the low gears the engine carries the wheels round against the
    // brakes and that threshold comes at less slip, so a pedal stamped to
    // the floor is heard from the first of it under the weighted tyres.
    const stamped = fade((state.brake - 0.62) / 0.3) * clip((2 * pressure - 0.7) / 0.3)
    const haul = fade((-ratio - 0.062 + 0.045 * stamped) / 0.05)
    const lean = clip(2 * pressure - 1) * fade((demand - 0.6) / 0.5)
    const howl = 0.5 * Math.max(haul, lean) * (1 - 0.6 * wet)
    const slide = Math.max(state.skids[i], fade((demand - 1) / 1.45), howl)
    // Ignore the inaudible tail of the solver's skid decay.
    if (rub + slide < 0.001) continue

    // Speed and slip have to agree. A slow inside tyre in a tight bend
    // isn't a locked wheel. Sign the ratio along the direction of travel
    // to get the same behaviour in reverse.
    const lock = fade((-ratio - 0.18) / 0.7) * fade((0.85 - tread / Math.max(1, speed)) / 0.7)
    const spin = fade((ratio - 0.1) / 0.35) * fade((tread - Math.abs(state.speed)) / 5)
    const intensity = moving * (rub * 0.115 + slide * 0.885)
    // Share the dry level first, so locking all four wheels or crossing
    // onto a wet street still softens the recording in a four-wheel skid.
    total += pressure * intensity * intensity
    const squeal = intensity * (1 - wet * (0.31 - 0.08 * spin) - 0.21 * lock)
    const energy = pressure * squeal * squeal
    const side = i % 2 ? energy : -energy
    const pitch = (isFront ? 0.71 : 0.6) + slide * 0.19 + 0.13 * clip(speed / 37)
      + spin * (0.1 + 0.21 * clip(tread / 25)) - lock * 0.135
    if (isFront) {
      front += energy
      frontSide += side
      frontPitch += energy * pitch
    } else {
      rear += energy
      rearSide += side
      rearPitch += energy * pitch
    }

    // Tyre blocks scrub audibly before the pitched recording takes over.
    // Lock-up brings the lower, coarser sliding sound back to the fore.
    const friction = pressure * (moving * rub * (1 - 0.38 * slide + 0.72 * lock)) ** 2
    scrub += friction
    colour += friction * ((isFront ? 1020 : 750) + 360 * spin - 245 * lock + 180 * wet)
  }
  const rolling = load ? rotation / load : 0
  const power = Math.max(1, total)
  return {
    roughness: load ? roughness / load : 0,
    rolling: Math.sqrt(clip((0.28 * speed + 0.72 * rolling) / 37) * clip(load / WEIGHT)),
    tread: clip(rolling / 37),
    scrubLevel: 0.22 * Math.sqrt(clip(scrub)),
    scrubHz: scrub ? colour / scrub : 900,
    // Equal-power sharing leaves room for both axles sliding at once.
    frontLevel: 0.252 * Math.sqrt(front / power),
    rearLevel: 0.252 * Math.sqrt(rear / power),
    frontPan: front ? 0.43 * frontSide / front : 0,
    rearPan: rear ? 0.36 * rearSide / rear : 0,
    frontRate: front ? frontPitch / front : 0.71,
    rearRate: rear ? rearPitch / rear : 0.6,
  }
}
