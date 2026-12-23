import * as T from 'three'

const { sin, cos, exp } = Math
const { lerp, clamp, smoothstep } = T.MathUtils
const interval = 1 / 28,
  lifetime = 1.58
const count = Math.ceil(lifetime / interval),
  fragments = 11
const sides = 8,
  faceIndices = 3 * (sides - 2)

// A thin veil with folded, wispy edges. Bake the distortion once so that
// drawing a curl costs only a filtered texture lookup, even close to the eye.
function veil() {
  const n = 96,
    data = new Uint8Array(n * n * 4).fill(255)
  for (let i = 0; i < n * n; i++) {
    const x = (2 * (i % n) + 1) / n - 1,
      y = (2 * Math.floor(i / n) + 1) / n - 1
    const r = x * x + y * y
    const a = 2.2 * r + 0.32 * sin(5 * x - 4 * y)
    const u = x * cos(a) - y * sin(a),
      v = y * cos(a) + x * sin(a)
    const fold = u + 0.14 * sin(7 * v + sin(3 * u)) + 0.052 * sin(23 * v - 7 * u)
    const bands = 0.47 + 0.33 * sin(11 * fold) + 0.17 * cos(23 * fold + 3 * v) + 0.08 * sin(54 * fold)
    data[4 * i + 3] = Math.round(255 * clamp(bands, 0, 1) * Math.max(0, 1 - r) ** 2.2)
  }
  const map = new T.DataTexture(data, n, n)
  map.generateMipmaps = true
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}

function attribute(size: number, n: number) {
  return new T.BufferAttribute(new Float32Array(n * size), size).setUsage(T.DynamicDrawUsage)
}

// Transparent meshes participate in the colour pass only. Leave the depth,
// velocity and surface buffers of the wheel and glazing underneath intact.
function batch(root: T.Group, name: string, n: number, stride: number, triangles: number[]) {
  const geometry = new T.BufferGeometry()
  const position = attribute(3, n * stride),
    colour = attribute(4, n * stride)
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', colour)
  const index: number[] = []
  for (let i = 0; i < n; i++) for (const j of triangles) index.push(i * stride + j)
  geometry.setIndex(index)
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.name = name
  mesh.renderOrder = 5
  mesh.frustumCulled = mesh.visible = false
  root.add(mesh)
  return { mesh, geometry, material, position, colour }
}

// An irregular fold down the centre makes both faces catch the light
// at different times as the flake tumbles. Units are relative to radius.
const shard = [
  [-0.9, 0, 0.34],
  [0.14, 0.3, 0.67],
  [1, 0, -0.16],
  [0.52, -0.23, -0.67],
  [-0.48, 0.16, -0.42],
]

export class Exhale {
  private readonly smoke
  private readonly ash
  private readonly axes = attribute(2, count * sides)
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  private readonly curls = Array.from({ length: count }, () => ({
    origin: new T.Vector3(),
    born: -2,
    strength: 0,
    wind: 0,
    sequence: 0,
  }))
  private last = new T.Vector3()
  private source = new T.Vector3()
  private point = new T.Vector3()
  private rotation = new T.Quaternion()
  private euler = new T.Euler()
  private clock = 0
  private next = 0
  private cursor = 0
  private pressure = 0
  private snapped = -2
  private draft = 0

  constructor(root: T.Group) {
    // Cut off the transparent corners, which would otherwise waste about
    // a third of the fill rate this close to the camera.
    const triangles: number[] = []
    for (let i = 2; i < sides; i++) triangles.push(0, i - 1, i)
    this.smoke = batch(root, 'Exhaled smoke', count, sides, triangles)
    this.ash = batch(root, 'Flicked ash', fragments, 5, [0, 1, 4, 1, 3, 4, 1, 2, 3])
    const { geometry, material } = this.smoke
    const uv = new T.BufferAttribute(new Float32Array(count * sides * 2), 2)
    for (let i = 0; i < count * sides; i++) {
      const a = (i * 2 * Math.PI) / sides
      uv.setXY(i, 0.5 + cos(a) * 0.5, 0.5 + sin(a) * 0.5)
    }
    geometry.setAttribute('uv', uv)
    geometry.setAttribute('axes', this.axes)
    material.map = veil()
    // Build in view space to keep the soft cross-section through the side
    // window and during free look. Depth testing still uses the puff centre.
    material.onBeforeCompile = shader => {
      shader.vertexShader =
        'attribute vec2 axes;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
        mvPosition.xy += mat2(axes.x, axes.y, -axes.y, axes.x) * (2. * uv - 1.);
        gl_Position = projectionMatrix * mvPosition;`
        )
    }
  }

  update(
    dt: number,
    speed: number,
    cockpit: boolean,
    night: boolean,
    breath: number,
    mouth: T.Vector3,
    tip: T.Vector3,
    flick: boolean
  ) {
    if (this.reduced?.matches) {
      if (this.clock || this.ash.mesh.visible) this.reset()
      return
    }
    const before = this.clock
    this.clock += Math.max(0, dt)
    if (flick) {
      this.source.copy(tip)
      this.snapped = this.clock
      this.draft = clamp(speed, -8, 34)
    }
    if (this.clock - this.snapped < 0.88) this.scatter(this.clock - this.snapped, cockpit, night)
    else this.ash.mesh.visible = false

    // Emit at fixed intervals and interpolate the breathing envelope. Each
    // parcel detaches from the mouth and carries its own launch conditions.
    if (breath > 0 || this.pressure > 0) {
      if (!this.pressure) this.last.copy(mouth)
      this.next = Math.max(this.next, before, this.clock - lifetime)
      while (this.next < this.clock) {
        const u = (this.next - before) / dt
        const p = this.curls[this.cursor % count]
        p.sequence = this.cursor++
        p.origin.lerpVectors(this.last, mouth, u)
        p.born = this.next
        p.strength = lerp(this.pressure, breath, u)
        p.wind = Math.min(1, Math.abs(speed) / 23)
        this.next += interval
      }
      this.last.copy(mouth)
      this.pressure = breath
    } else if (!this.smoke.mesh.visible) return
    this.disperse(cockpit, night)
  }

  private disperse(cockpit: boolean, night: boolean) {
    const { position, colour, geometry, mesh } = this.smoke
    let visible = 0
    for (const p of this.curls) {
      const age = this.clock - p.born
      if (age >= lifetime || p.strength <= 0) continue
      // Fast, narrow initial jet. As it entrains air the forward momentum
      // decays, the warm smoke rises, and the window draft draws it aft.
      const u = age / lifetime,
        drag = 1 - exp(-3.83 * age)
      // As the jet slows and the curls overlap, redistribute density to
      // alternate samples. Fade the redundant layers out before culling.
      const merge = smoothstep(age, 0.162, 0.5)
      let weight = p.sequence % 2 ? 1 - merge : 1 + merge
      weight *= 1 + (p.sequence % 4 ? -1 : 1) * smoothstep(age, 0.51, 0.97)
      const fade = smoothstep(age, cockpit ? 0.014 : 0, cockpit ? 0.083 : 0.03) * (1 - u) ** 1.47
      const alpha = ((cockpit ? 0.28 : 0.58) * weight * p.strength * fade) / (1 + 1.38 * drag + p.wind * u)
      if (alpha < 0.0018) continue
      const flow = drag * (0.79 + p.strength * 0.21)
      const phase = 6.41 * p.born + 0.57 * sin(12 * p.born)
      const eddy = phase + age * 3.72 + 0.51 * sin(phase * 1.63)
      const spread = (0.014 * drag + 0.105 * u) * (1 + 0.25 * p.wind)
      const x =
        p.origin.x -
        0.171 * (1 - exp(-2.08 * age)) -
        0.066 * age +
        spread * (0.61 * cos(eddy) + 0.35 * sin(3 * phase))
      const y = p.origin.y - 0.182 * flow + 0.142 * age + spread * (0.54 * sin(eddy) - 0.31 * cos(phase * 2.7))
      const z = p.origin.z - 0.297 * flow + 0.075 * age * p.wind + spread * sin(phase * 1.31)
      const radius = 0.023 + (0.045 * drag + 0.075 * u) * (0.9 + 0.18 * sin(phase * 1.31))
      const angle = 1.54 * sin(phase * 0.67) + 1.91 * age * cos(phase * 0.78)
      const a = radius * cos(angle),
        b = radius * sin(angle)
      const k = visible++ * sides
      const shade = (night ? 0.4 : 1) * (1 - u * 0.36)
      for (let j = k; j < k + sides; j++) {
        this.axes.setXY(j, a, b)
        position.setXYZ(j, x, y, z)
        colour.setXYZW(j, 0.53 * shade, 0.61 * shade, 0.73 * shade, alpha)
      }
    }
    mesh.visible = visible > 0
    if (!visible) return
    geometry.setDrawRange(0, visible * faceIndices)
    position.needsUpdate = colour.needsUpdate = this.axes.needsUpdate = true
  }

  private scatter(t: number, cockpit: boolean, night: boolean) {
    const { mesh, position, colour } = this.ash
    const { source, draft, rotation, euler, point } = this
    mesh.visible = true
    for (let i = 0; i < fragments; i++) {
      const spark = i < 2
      const phase = i * 2.4 + this.snapped * 3.18
      const size = spark ? 0.00228 : 0.0038 - (i - 2) * 0.000295
      // Integrated drag under gravity. Larger fragments retain more of the
      // initial flick; small flakes quickly blow back in the slipstream.
      const tau = 0.047 + size * 27
      const impulse = tau * (1 - exp(-t / tau)),
        air = t - impulse
      const flutter = 0.024 * sin(phase * 3.72 + t * 23) * (1 - exp(-t * 8))
      const x = source.x - (1.7 + 0.46 * cos(phase)) * impulse - (0.12 + 0.021 * Math.abs(draft)) * air
      const y = source.y + (0.46 * sin(phase) - 0.39) * impulse - 9.81 * tau * air + flutter
      const z = source.z - (0.02 + 0.45 * cos(phase * 1.45)) * impulse + (0.32 + draft * 0.62) * air + flutter
      rotation.setFromEuler(euler.set(phase + 21 * t, 2.7 * phase - t * 14, 0.9 * phase + 36 * t))
      const heat = spark ? 4.6 * (1 - smoothstep(t, 0.04, 0.38 + 0.11 * i)) : 0
      const grey = (night ? 0.185 : 0.58) * (0.64 + 0.3 * cos(phase + t * 26))
      const opacity = (1 - smoothstep(t, 0.34, 0.88)) * (1 - smoothstep(Math.abs(z), 1.2, 2.55))
      for (let j = 0; j < shard.length; j++) {
        const k = i * 5 + j,
          v = shard[j]
        point
          .set(v[0], v[1], v[2])
          .applyQuaternion(rotation)
          .multiplyScalar(size * (cockpit ? 1 : 1.18))
        position.setXYZ(k, x + point.x, y + point.y, z + point.z)
        const ash = grey * (j === 1 ? 1.4 : 0.81)
        colour.setXYZW(k, ash + heat, ash * 0.93 + 0.117 * heat, ash * 0.86 + 0.003 * heat, opacity)
      }
    }
    position.needsUpdate = colour.needsUpdate = true
  }

  reset() {
    this.clock = this.next = this.cursor = this.pressure = 0
    this.snapped = -2
    for (const p of this.curls) p.born = -2
    this.smoke.mesh.visible = this.ash.mesh.visible = false
  }

  dispose() {
    this.smoke.material.map?.dispose()
    for (const { mesh, geometry, material } of [this.smoke, this.ash]) {
      mesh.removeFromParent()
      geometry.dispose()
      material.dispose()
    }
  }
}
