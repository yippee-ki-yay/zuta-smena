import * as T from 'three'

// The first runs of the control cage are shared by every gesture. The last
// 93.65 mm cross section of the palm becomes an open loop, sewn to the
// animated forearm. Keep vertex IDs stable for accessories and animation.
export const rimCount = 112
export const jointZ = 0.09365
export const jointY = -0.0187
export const jointX = 0.0168
// Half-widths at the articular surface. A relaxed wrist stays broader
// between the two styloids than it is thick front to back.
export const halfDepth = 0.0237
const halfWidth = 0.0305
const flexStart = 0.03
const bends = [0.566, 0.29, 0.1, 0.1, 0.01, 0.075, 0.15, 0.158, 0.566]
export const wristBend = (pose: number) => bends[pose] ?? 0

export function palmIndex(index: T.BufferAttribute, p: T.BufferAttribute) {
  const retained: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2)
    if (Math.max(p.getZ(a), p.getZ(b), p.getZ(c)) < 0.095) retained.push(a, b, c)
  }
  return new T.Uint16BufferAttribute(retained, 1)
}

export function palmRim(p: T.BufferAttribute) {
  const rim: number[] = []
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) - jointZ) < 0.0005) rim.push(i)
  if (rim.length !== rimCount) throw Error('Invalid driver wrist loop')
  // Seam at the ulnar edge. The reflected hand traverses this in reverse.
  const angle = (id: number) => Math.atan2(p.getX(id) - jointX, (jointY - p.getY(id)) * 0.78)
  rim.sort((a, b) => angle(a) - angle(b))
  const first = rim.findIndex(i => angle(i) >= 0)
  return rim.slice(first).concat(rim.slice(0, first))
}

// Curve the palm towards the forearm behind the metacarpal heads. The
// fingers and all the points that meet the wheel, buttons and lever stay put.
export function shapePalm(p: T.BufferAttribute, pose: number) {
  const bend = wristBend(pose),
    radius = (jointZ - flexStart) / bend
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (z <= flexStart) continue
    const t = T.MathUtils.smoothstep(z, 0.071, jointZ)
    const a = Math.atan2((y - jointY) / halfWidth, (x - jointX) / halfDepth)
    x += (jointX + Math.cos(a) * halfDepth - x) * t
    y += (jointY + Math.sin(a) * halfWidth - y) * t
    if (z >= 0.0931) z = jointZ
    const theta = (z - flexStart) / radius
    const w = radius + y - jointY
    p.setXYZ(i, x, jointY + Math.cos(theta) * w - radius, flexStart + Math.sin(theta) * w)
  }
}

const joint = bends.map(bend => {
  const r = (jointZ - flexStart) / bend
  return {
    y: jointY + (Math.cos(bend) - 1) * r,
    z: flexStart + Math.sin(bend) * r,
    s: Math.sin(bend),
    c: Math.cos(bend),
  }
})
export const palmY = joint[0].y
export const projectedRadius = halfWidth * joint[0].c
const tilt = new T.Quaternion()
const lateral = new T.Vector3(1, 0, 0)

/** The joint basis follows the same pose mix as Three's hand shader. */
export function carpus(hand: T.Mesh, point: T.Vector3, basis: T.Quaternion) {
  const mix = hand.morphTargetInfluences!
  let { y, z, s, c } = joint[0]
  for (let i = 0; i < mix.length; i++)
    if (mix[i]) {
      const a = mix[i],
        q = joint[i + 1]
      y += (q.y - joint[0].y) * a
      z += (q.z - joint[0].z) * a
      s += (q.s - joint[0].s) * a
      c += (q.c - joint[0].c) * a
    }
  point
    .set(jointX * hand.scale.x, y, z)
    .applyQuaternion(hand.quaternion)
    .add(hand.position)
  basis.copy(hand.quaternion).multiply(tilt.setFromAxisAngle(lateral, Math.atan2(s, c)))
}
