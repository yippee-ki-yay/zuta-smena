import type { VehicleState } from '../physics'
import { clip } from './sources'

type Brakes = Pick<VehicleState, 'brake' | 'wheelSpeeds'>

function fade(x: number) {
  const u = clip(x)
  return u * u * (3 - 2 * u)
}

/** Pads and shoes of a worn Yugo. Only a turning wheel rubs: once a tyre
 * locks, its brake falls silent and the rubber takes over. The handbrake
 * cable clamps the drums without any pedal pressure, so it makes neither. */
export function brakeSound(state: Brakes) {
  const pedal = clip(state.brake)
  const discs = (Math.abs(state.wheelSpeeds[0]) + Math.abs(state.wheelSpeeds[1])) / 2
  const drums = (Math.abs(state.wheelSpeeds[2]) + Math.abs(state.wheelSpeeds[3])) / 2
  // The front discs do most of the stopping and make most of the rush.
  const turning = 0.74 * discs + 0.26 * drums
  // Glazed rear shoes stick and slip once the drums have slowed to a
  // walk, so they squeal over the last metres of a stop and no earlier.
  const creep = fade(drums / 0.45) * fade((5 - drums) / 2.5)
  return {
    rushLevel: 0.5 * pedal * Math.sqrt(pedal * clip(turning / 28)) * fade(turning / 1.2),
    rushHz: 430 + 17 * Math.min(turning, 36),
    squealLevel: 0.06 * creep * fade((pedal - 0.08) / 0.6),
    // The note sags a little as the drum comes to rest.
    squealHz: 1400 + 70 * Math.min(drums, 5),
  }
}
