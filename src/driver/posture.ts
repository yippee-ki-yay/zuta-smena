import * as T from 'three'
import type { Smoking } from './smoking'

const { smoothstep: smooth } = T.MathUtils
const lips = new T.Vector3(-0.344, 1.048, 0.024)
const neck = new T.Vector3(-0.344, 0.964, 0.151)
const source = new T.Vector3(-0.347, 1.047, 0.021)

// Bake soft neck and chest weights on the exterior driver's existing mesh.
// The draw pivots around the lips. The driver's glance turns the head,
// toothpick and jaw together about the neck after releasing the filter.
export class DriverPosture {
  readonly mouth = source.clone()
  private readonly lookOffset = new T.Vector3()
  private readonly weights: number[]
  constructor(driver: T.Mesh) {
    const g = driver.geometry,
      position = g.getAttribute('position'),
      regions = g.getAttribute('uv'),
      normal = g.getAttribute('normal')
    const p = new T.Vector3(),
      n = new T.Vector3(),
      d = new T.Vector3()
    const rotations = [
      new T.Quaternion().setFromEuler(new T.Euler(0.041, 0, -0.009)),
      new T.Quaternion().setFromEuler(new T.Euler(-0.026, 0.042, 0.014)),
      new T.Quaternion().setFromEuler(new T.Euler(-0.053, 0.192, -0.011, 'YXZ')),
    ]
    this.lookOffset.subVectors(source, neck).applyQuaternion(rotations[2]).add(neck).sub(source)
    g.morphTargetsRelative = true
    const positions: T.BufferAttribute[] = [],
      normals: T.BufferAttribute[] = []
    rotations.forEach((rotation, id) => {
      const displacement = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
      const tilt = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
      const centre = id === 2 ? neck : lips
      for (let j = 0; j < position.count; j++) {
        p.fromBufferAttribute(position, j)
        n.fromBufferAttribute(normal, j)
        // The towel and chin overlap in height. The second UV component
        // keeps the chin rigid and lets only the upper neck follow the turn.
        const neckSkin = regions.getX(j) < .01
        const head = regions.getY(j) > .5 ? 1 : neckSkin ? smooth(p.y, .984, 1.035) : 0
        d.subVectors(p, centre).applyQuaternion(rotation).add(centre).sub(p).multiplyScalar(head)
        if (id === 0) {
          const chest = smooth(p.y, 0.635, 0.866) * (1 - head)
          d.y += 0.0045 * chest
          d.z -= 0.003 * chest
          const cheek = Math.exp(-(((p.y - 1.054) / 0.036) ** 2 + ((p.z - 0.077) / 0.046) ** 2))
          d.x -= (p.x - lips.x) * 0.029 * cheek
        } else if (id === 1) {
          const jaw = smooth(p.y, 0.986, 1.028) * (1 - smooth(p.y, 1.045, 1.051)) * (1 - smooth(p.z, 0.035, 0.122))
          d.y -= 0.0036 * jaw
        }
        displacement.setXYZ(j, d.x, d.y, d.z)
        d.copy(n).applyQuaternion(rotation).sub(n).multiplyScalar(head)
        tilt.setXYZ(j, d.x, d.y, d.z)
      }
      positions.push(displacement)
      normals.push(tilt)
    })
    g.morphAttributes.position = positions
    g.morphAttributes.normal = normals
    driver.updateMorphTargets()
    this.weights = driver.morphTargetInfluences!
  }
  update(s: Smoking, speed: number) {
    const look = s.glance * s.flick * (1 - smooth(Math.abs(speed), 0.18, 1.04))
    this.weights[0] = s.inhale
    this.weights[1] = s.breath
    this.weights[2] = look
    this.mouth.copy(source).addScaledVector(this.lookOffset, look)
    this.mouth.y -= 0.0016 * s.breath
  }
}
