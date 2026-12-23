import * as T from 'three'

// A short rising plume in car space. Each newly emitted cross-section
// leaves the moving hand and drifts in the air already inside the cabin.
// Cross-sections stretch apart and fade during quick gestures.
const count = 38,
  lifetime = 1.27,
  interval = lifetime / (count - 1)
const { clamp } = T.MathUtils
const samples = 9,
  corners = count * samples
export class Sidestream {
  readonly mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>
  private positions = new T.BufferAttribute(new Float32Array(corners * 3), 3)
  private colours = new T.BufferAttribute(new Float32Array(corners * 4), 4)
  private points = Array.from({ length: count }, () => new T.Vector3())
  private last = new T.Vector3()
  private delta = new T.Vector3()
  private across = new T.Vector3()
  private direction = new T.Vector3()
  private eye = new T.Vector3()
  private accumulator = 0
  private clock = 0
  private active = false
  private strength = 1
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  constructor() {
    const g = new T.BufferGeometry(),
      indices: number[] = []
    for (let i = 0; i < count - 1; i++)
      for (let c = 0; c < samples - 1; c++) {
        const k = i * samples + c
        indices.push(k, k + 1, k + samples, k + 1, k + samples + 1, k + samples)
      }
    g.setIndex(indices)
    g.setAttribute('position', this.positions.setUsage(T.DynamicDrawUsage))
    g.setAttribute('color', this.colours.setUsage(T.DynamicDrawUsage))
    const m = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
      fog: false,
    })
    m.forceSinglePass = true
    const mesh = (this.mesh = new T.Mesh(g, m))
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    mesh.name = 'Cigarette smoke'
    mesh.visible = false
  }
  update(tip: T.Vector3, dt: number, speed: number, cockpit: boolean, night: boolean) {
    if (!cockpit || this.reduced?.matches) {
      this.reset()
      return
    }
    const { points, across, direction, eye, last, positions, colours } = this
    if (!this.active || last.distanceToSquared(tip) > 0.017) {
      this.active = true
      this.accumulator = 0
      for (let i = 0; i < count; i++)
        points[i].copy(tip).addScaledVector(this.delta.set(-0.026, 0.129, -0.018), i * interval)
      last.copy(tip)
      this.strength = 0.01
    }
    this.mesh.visible = true
    this.clock += dt
    let t = dt
    // Advection continues independently of the renderer's sample rate.
    while (t > 1e-6) {
      const d = Math.min(interval - this.accumulator, t)
      t -= d
      this.accumulator += d
      for (let i = 1; i < count; i++) {
        const p = points[i],
          u = i / (count - 1)
        const wave = this.clock - 1.4 * u
        p.x +=
          d *
          (-0.027 + (0.014 + 0.057 * u) * Math.sin(wave * 4.1 + Math.sin(p.y * 81)) + 0.022 * Math.sin(wave * 8))
        p.y += d * (0.126 + 0.019 * Math.cos(wave * 3.2) + 0.023 * u)
        p.z += d * (-0.012 + 0.027 * Math.sin(wave * 3.51) + 0.0005 * speed)
      }
      if (this.accumulator >= interval - 1e-7) {
        for (let j = count - 1; j > 1; j--) points[j].copy(points[j - 1])
        points[1].lerpVectors(last, tip, 1 - t / Math.max(dt, 0.00001))
        this.accumulator -= interval
      }
    }
    const rate = dt > 0 ? last.distanceTo(tip) / dt : 0
    const target = 1 / (1 + rate * rate * 20)
    this.strength = T.MathUtils.damp(this.strength, target, target < this.strength ? 39 : 5, dt)
    points[0].copy(tip)
    last.copy(tip)
    for (let j = 0; j < count; j++) {
      const pt = points[j],
        u = j / (count - 1)
      direction.subVectors(points[Math.min(count - 1, j + 1)], points[Math.max(0, j - 1)])
      const span = direction.length()
      eye.set(-0.344, 1.105, 0.232).sub(pt)
      across.crossVectors(direction, eye).normalize()
      // Two strands separate as the column cools and curls. Change their
      // density within a single strip to avoid hard particle intersections.
      const a = (this.clock - 1.27 * u) * 8.51 + Math.sin(21.6 * u - this.clock) * 1.15
      const width = 0.0027 + 0.0046 * u + u * u * 0.0235
      const alpha =
        (night ? 0.116 : 0.145) *
        this.strength *
        (1 - u) ** 1.18 *
        (1 + 0.19 * Math.cos(a * 1.52)) *
        clamp((0.026 - span) * 76, 0, 1)
      const split = Math.min(1, u * 3.2)
      const x1 = split * 0.39 * Math.sin(a),
        x2 = split * 0.46 * Math.sin(a * 0.64 + 2.8)
      const shade = 1 - 0.45 * u
      for (let c = 0; c < samples; c++) {
        const k = samples * j + c,
          x = (c / (samples - 1)) * 2 - 1,
          w = x * width
        const s1 = (x - x1) * 2.9,
          s2 = (x - x2) * 4.7
        const density = (0.71 * Math.exp(-s1 * s1) + 0.53 * Math.exp(-s2 * s2)) * (1 - x * x)
        positions.setXYZ(k, pt.x + across.x * w, pt.y + across.y * w, pt.z + across.z * w)
        colours.setXYZW(k, 0.53 * shade, 0.61 * shade, 0.73 * shade, alpha * density)
      }
    }
    positions.needsUpdate = colours.needsUpdate = true
  }
  reset() {
    this.mesh.visible = false
    this.active = false
  }
  dispose() {
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}
