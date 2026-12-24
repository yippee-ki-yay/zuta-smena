import {clamp} from '../geo'
import type {VehicleState} from '../physics'

/** The Yugo 45 carries 32 litres. */
export const tankLitres=32
/** Game dinars, not the forecourt price: a full tank costs about one fare. */
export const litrePrice=15
/** The warning lamp comes on with an eighth of a tank left. */
export const reserveLitres=4
export const towPrice=300
/** What the attendant lends a driver who is dry and broke. */
export const slateLitres=6

type Engine=Pick<VehicleState,'rpm'|'engineLoad'|'stalled'|'boost'>
// Litres per second. Scaled so a tank lasts about an hour of city
// driving: the shift is short, and nobody wants to hunt for a pump
// between every other fare. Idling costs little, flooring it at high
// revs costs most, and the nitro shot drinks half as much again.
export function burnRate(s:Engine){
  if(s.stalled)return 0
  const revs=clamp(s.rpm/6000)
  return .0009+.0195*clamp(s.engineLoad)*revs*(1+.5*clamp(s.boost))
}
