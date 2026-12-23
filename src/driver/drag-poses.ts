import * as T from 'three'
import { carpus } from './wrist'

interface SmokingHand {
  hand: T.Mesh
  release(amount: number): number
  shape(loose: number, stick: number, dial: number, openPalm?: number): void
}

const { clamp, lerp, smoothstep } = T.MathUtils
const euler = new T.Euler(0, 0, 0, 'YXZ')
const rotation = new T.Quaternion()
const hinge = new T.Quaternion()
const target = new T.Vector3()
const centre = new T.Vector3()
const pivot = new T.Vector3()
const filter = new T.Vector3()
const shaft = new T.Vector3()

/** Slide the filter through to the paper seam while raising the hand.
 * This leaves enough cork between the fingers and the driver's cheek. */
export function filterSetback(draw: number) {
  return 0.0112 + 0.014 * smoothstep(draw, 0.18, 0.72)
}

/** Midpoints on the inner index and middle finger pads give the
 * cigarette's anchor and direction in the reflected hand's coordinates.
 * Sample the same morph mix for the reach and for the actual mesh. */
export function cigaretteGrip(hand: T.Mesh, anchor: T.Vector3, axis: T.Vector3, point: T.Vector3) {
  hand.getVertexPosition(677, anchor)
  anchor.lerp(hand.getVertexPosition(854, point), 0.5)
  hand.getVertexPosition(679, axis)
  axis.lerp(hand.getVertexPosition(862, point), 0.5).sub(anchor).normalize().negate()
  axis.x += 0.19
  axis.y += 0.152
  axis.z += 0.105
  axis.normalize().multiply(hand.scale)
  anchor.multiply(hand.scale)
}

const side = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2)
function drawTarget(lips: T.Vector3, pitch: number, yaw: number, roll: number) {
  const q = new T.Quaternion().setFromEuler(euler.set(pitch, yaw, roll)).multiply(side)
  return { q, lips }
}
const mouth = drawTarget(new T.Vector3(-0.344, 1.048, 0.024), -0.24, -0.06, 0.36)
// The cockpit camera sits behind the driver model. Keep the gesture
// low and left of the driver's line of sight there.
const close = drawTarget(new T.Vector3(-0.442, 0.929, -0.057), 0.19, 1.03, 0.82)
const inhale = drawTarget(new T.Vector3(-0.4, 0.938, 0.059), 0.64, 1.06, 1.32)
const atFace = new T.Quaternion()

// Short lead-in that dies away smoothly, peaking at one seventh of
// the stroke. Keeps the rest of the trajectory free to settle.
function arc(t: number) {
  return 18 * t * (1 - t) ** 6
}

/** The caller supplies eased weights. When they sum to one the hand
 * moves directly between the mouth and window, bypassing the wheel. */
export function poseSmoke(
  limb: SmokingHand,
  draw: number,
  flick: number,
  snap: number,
  cockpit: boolean,
  breath = 0
) {
  if (draw + flick <= 0) return
  const { hand } = limb
  const total = Math.min(1, draw + flick)
  const window = flick / (draw + flick)
  const release = limb.release(total)
  // Uncurl the fingers before moving over the rim.
  const reach = clamp((total - 0.13) / 0.87, 0, 1)
  const sweep = Math.sin(reach * Math.PI)
  const transfer = Math.sin(window * Math.PI)
  const pinch = reach * (1 - window * (0.17 + 0.1 * snap))
  // In the exterior model the thumb and little finger relax alongside
  // the cheek, then curl back into the palm as the wrist turns away.
  const relax = cockpit ? 0 : 0.79 * smoothstep(draw, 0.63, 0.99)
  limb.shape(release * (1 - pinch) + relax * 0.5, 0, 0, relax * 0.5)
  hand.morphTargetInfluences![5] = pinch - relax

  const lip = cockpit ? close : mouth
  // Once the hand is raised, the filter comes up to the bottom of
  // the driver's view for the draw. The exterior grip stays on the lips.
  const pull = cockpit ? breath : 0
  atFace.copy(lip.q).slerp(inhale.q, pull)
  rotation.setFromEuler(euler.set(1.09 - snap * 0.06, 0.39 + snap * 0.1, 0.23 + snap * 0.22))
  rotation.slerp(atFace, 1 - window)
  hand.quaternion.slerp(rotation, reach)
  cigaretteGrip(hand, filter, shaft, pivot)
  filter.addScaledVector(shaft, -filterSetback(draw)).applyQuaternion(atFace)
  target.lerpVectors(lip.lips, inhale.lips, pull).sub(filter)
  if (window > 0) {
    // Pivot the flick at the carpus. The fingertips and ember travel
    // farther than the watch, with only a little elbow follow-through.
    carpus(hand, pivot, hinge)
    pivot.sub(hand.position)
    centre.set(-0.654 - 0.007 * snap, 0.944 - 0.002 * snap, 0.018 - 0.002 * snap)
    target.lerp(centre.sub(pivot), window)
    // Pull the filter out first so the fingertips clear the cheek
    // before turning the hand toward the open window.
    target.z -= transfer * 0.008 + arc(window) * 0.024
  }
  hand.position.lerp(target, reach)
  // Carry the wrist inside the telephone before turning outwards.
  const over = arc(reach) * (1 - window)
  hand.position.x += sweep * lerp(0.012, 0.14 * sweep, window) - over * 0.008
  hand.position.y += over * 0.014 - sweep * lerp(0.016, 0.028, window)
  hand.position.z += over * 0.012 + sweep * lerp(-0.006, 0.06, window)
}
