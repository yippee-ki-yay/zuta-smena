import * as T from 'three'
import { fit } from '../device'
import { gunzipSync } from 'fflate'
import { smoothNormals } from '../render/normals'
import { coat } from './surface'
import { ArmJoint } from './arm-ik'
import type { ConsoleLamp } from './interior'
import {
  carpus,
  rimCount,
  palmIndex,
  palmRim,
  shapePalm,
  jointX,
  palmY,
  projectedRadius,
  halfDepth,
} from './wrist'

export interface DriverAssets {
  geometry: T.BufferGeometry
  forearms: T.Texture
  /** Painted skin of the seated body, for views from outside. */
  portrait: T.Texture
}
export async function loadHands(): Promise<DriverAssets> {
  const [res, forearms] = await Promise.all([
    fetch(import.meta.env.BASE_URL + 'yugo/hands.yg'),
    new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'yugo/forearms.webp'),
  ])
  fit(forearms, 1024)
  forearms.colorSpace = T.SRGBColorSpace
  forearms.anisotropy = 6
  // Nobody sees the face before the camera leaves the cabin. Do not wait for it.
  const portrait = new T.TextureLoader().load(import.meta.env.BASE_URL + 'yugo/driver.webp', map => fit(map, 1024))
  portrait.colorSpace = T.SRGBColorSpace
  portrait.flipY = false
  portrait.wrapS = T.RepeatWrapping
  portrait.anisotropy = 4
  portrait.channel = 1
  if (!res.ok) {
    forearms.dispose()
    portrait.dispose()
    throw new Error('Driver model missing')
  }
  return { geometry: decodeHandModel(new Uint8Array(await res.arrayBuffer())), forearms, portrait }
}

// Shared control topology, signed 10 µm coordinates for nine poses, then
// per-vertex albedo, back-of-hand mask and nail gloss. See driver/hands.mjs.
export function decodeHandModel(payload: Uint8Array) {
  const raw = gunzipSync(payload)
  const [count, faces, n] = new Uint32Array(raw.buffer, raw.byteOffset, 3)
  if (n !== 9 || faces % 3 || count >= 65536 || raw.length !== 12 + faces * 2 + count * (n * 6 + 5))
    throw new Error('Invalid driver hand data')
  let index = new T.BufferAttribute(new Uint16Array(raw.buffer, raw.byteOffset + 12, faces), 1)
  let offset = raw.byteOffset + 12 + faces * 2
  const geo = new T.BufferGeometry()
  const normals: T.BufferAttribute[] = [],
    poses: T.BufferAttribute[] = []
  for (let i = 0; i < n; i++) {
    const source = new Int16Array(raw.buffer, offset, count * 3)
    const attr = new T.BufferAttribute(
      Float32Array.from(source, v => v * 0.00001),
      3
    )
    if (!i) {
      index = palmIndex(index, attr)
      geo.userData.rim = palmRim(attr)
    }
    if (i === 4) {
      // Map the open hand in millimetres, before bending the wrist.
      // Every other grip shares the same material coordinates.
      const uv = new Float32Array(count * 2)
      for (let k = 0; k < count; k++) {
        uv[k * 2] = (5 * (100 - 1000 * attr.getZ(k))) / 2048
        uv[k * 2 + 1] = (512 - 3.36 * (90 - 1000 * attr.getY(k))) / 2048
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    shapePalm(attr, i)
    const model = new T.BufferGeometry()
    model.setIndex(index)
    model.setAttribute('position', attr)
    model.computeVertexNormals()
    poses.push(attr)
    normals.push(model.getAttribute('normal') as T.BufferAttribute)
    offset += count * 6
  }
  geo.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw.buffer, offset, count * 3), 3, true))
  geo.setAttribute(
    'handDetail',
    new T.BufferAttribute(new Uint8Array(raw.buffer, offset + count * 3, count * 2), 2, true)
  )
  geo.setIndex(index)
  geo.setAttribute('position', poses.shift()!)
  geo.setAttribute('normal', normals.shift()!)
  geo.morphAttributes.position = poses
  geo.morphAttributes.normal = normals
  geo.computeBoundingSphere()
  return geo
}

// Local bounce for the driver, without adding moving point lights
// to the city shader. Positions follow the body of the car in world space.
export class DriverLight {
  constructor(readonly consoleLamp: ConsoleLamp) {}
  dial = { value: new T.Vector3() }
  ember = { value: new T.Vector3() }
  level = { value: new T.Vector2() }
  // The arms and seated body are separate meshes in vehicle coordinates.
  // Share the window light and dashboard bounce across the shoulder joint.
  illuminate(shader: Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0]) {
    shader.uniforms.uCabLight = this.level
    const tag = 'varying vec3 vCabBounce;\n'
    shader.vertexShader = tag + 'uniform vec2 uCabLight;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float sideLight=smoothstep(-.32,1.,dot(normal,vec3(-.806,.29,-.516)));
      float dialLight=smoothstep(-.21,1.,dot(normal,vec3(.58,-.23,-.781)));
      float spill=uCabLight.x*smoothstep(.71,1.05,position.y);
      vCabBounce=spill*(vec3(.245,.147,.083)*sideLight+vec3(.047,.082,.135)*dialLight);
    `)
    shader.fragmentShader = tag + shader.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight+=vCabBounce*diffuseColor.rgb;
      #include <opaque_fragment>
    `)
  }
  update(root: T.Group, tip: T.Vector3, heat: number, period: number) {
    this.consoleLamp.update(root, period)
    this.dial.value.set(-0.344, 0.815, -0.365).applyQuaternion(root.quaternion).add(root.position)
    this.ember.value.copy(tip).applyQuaternion(root.quaternion).add(root.position)
    this.level.value.set(period === 2 ? 1 : period === 1 ? 0.31 : 0.06, heat)
  }
}
/** 1 while the driver wears the racing gloves. */
export const gloves = { value: 0 }
export function skin(light: DriverLight, arm = false) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.612, metalness: 0, side: T.DoubleSide })
  // Approximate warm scattering at fingertips using available diffuse
  // radiance. It fades naturally in tunnels and on unlit roads.
  m.onBeforeCompile = shader => {
    if (arm) light.illuminate(shader)
    light.consoleLamp.illuminate(shader, true)
    if (!arm) {
      shader.uniforms.uGloves = gloves
      shader.vertexShader = 'attribute vec2 handDetail; varying vec2 skinMask;\n' + shader.vertexShader
      shader.fragmentShader =
        'varying vec2 skinMask;\nuniform float uGloves;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        // Red leather with a black palm and pale stitching across the back.
        float seam=(1.-smoothstep(.0006,.0014,abs(abs(vAutoP.x)-.021)))*step(.35,fract(vAutoP.z*210.));
        vec3 leather=mix(vec3(.022,.021,.022),vec3(.42,.021,.018),smoothstep(.3,.6,skinMask.x));
        leather=mix(leather,vec3(.62,.58,.47),seam*skinMask.x);
        diffuseColor.rgb=mix(diffuseColor.rgb,leather,uGloves);
      `
        ).replace(
          '#include <map_fragment>',
          `
        vec3 unpainted=diffuseColor.rgb;
        #include <map_fragment>
        diffuseColor.rgb=mix(unpainted,diffuseColor.rgb,skinMask.x*(1.-.86*skinMask.y));
      `
        )
    }
    shader.uniforms.uSpeedometer = light.dial
    shader.uniforms.uEmber = light.ember
    shader.uniforms.uLight = light.level
    shader.fragmentShader =
      `
      uniform vec3 uSpeedometer,uEmber;
      uniform vec2 uLight;
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float rim=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.);
      outgoingLight+=totalDiffuse*(vec3(.061,.025,.014)+rim*vec3(.205,.072,.038));
      vec3 dial=(viewMatrix*vec4(uSpeedometer,1.)).xyz+vViewPosition;
      vec3 coal=(viewMatrix*vec4(uEmber,1.)).xyz+vViewPosition;
      float scatter=.17+.83*smoothstep(-.65,1.,dot(normal,normalize(dial)));
      float warmth=uLight.x*scatter/(1.+11.*dot(dial,dial));
      float glow=.26+.74*smoothstep(-.84,.89,dot(normal,normalize(coal)));
      float flicker=uLight.y*glow/(1.+1260.*dot(coal,coal));
      outgoingLight+=diffuseColor.rgb*(vec3(.118,.068,.038)*warmth+vec3(.167,.029,.007)*flicker);
      #include <opaque_fragment>
    `
      )
  }
  // UVs on the forearm follow the elbow and wrist as the mesh deforms.
  return coat(m, 'skin', {
    coord: arm
      ? 'vAutoP=vec3(uv*vec2(.576,.627),0.);vAutoN=vec3(0.,0.,1.);'
      : 'skinMask=handDetail; vMapUv.x+=determinant(mat3(modelMatrix))>0.?.5:0.;',
    finish: arm ? '' : 'roughnessFactor=mix(roughnessFactor,.319,skinMask.y);',
  })
}
const vector = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const { smoothstep, clamp } = T.MathUtils
// Longitudinal stations, with the elbow at 1 and the carpus at 2.
// Transverse and dorsopalmar radii in millimetres. The radius stays
// palpable at the thumb edge of the wrist past the extensor muscle bellies.
const profile = [
  [-0.09, 24, 21, 0.62],
  [0, 62, 59, 0.95],
  [0.1, 76, 73, 0.99],
  [0.23, 78, 72, 1],
  [0.36, 76, 70, 1],
  [0.49, 73, 68, 0.99],
  [0.6, 70, 65, 0.98],
  [0.71, 64, 61, 0.97],
  [0.8, 57, 55, 0.95],
  [0.87, 54, 50, 0.94],
  [0.93, 52, 48, 0.93],
  [0.97, 52, 47, 0.92],
  [1, 52, 47, 0.94],
  [1.035, 52.5, 47.8, 0.97],
  [1.08, 54, 49, 0.985],
  [1.135, 56, 50, 1],
  [1.19, 56, 50.5, 1],
  [1.25, 55.8, 50, 1],
  [1.31, 54.5, 49.6, 1],
  [1.37, 53, 48, 1],
  [1.43, 51, 46, 1],
  [1.49, 48.6, 44, 1],
  [1.55, 46, 42, 1],
  [1.61, 43, 39.5, 1],
  [1.67, 40.6, 37, 1],
  [1.72, 38.8, 35.6, 1],
  [1.75, 37.9, 34.5, 1],
  [1.765, 37.2, 33.8, 1],
  [1.78, 36.75, 33.55, 1],
  [1.8, 36.2, 33, 1],
  [1.82, 35.8, 32.7, 1],
  [1.837, 35.4, 32.3, 1],
  [1.858, 34.4, 31.8, 1],
  [1.89, 32.2, 31.3, 1],
  [1.92, 29.5, 30.7, 1],
  [1.944, 27.3, 30.5, 0.99],
  [1.962, 25.4, 30.5, 0.965],
  [1.978, 24.3, 30.4, 0.96],
  [1.991, 23.9, 30.4, 0.97],
  [2, 23.7, 30.5, 0.97],
]
const sides = rimCount + 1,
  n = profile.length,
  band = 29
const last = (n - 1) * sides
const bell = (x: number, r: number) => Math.exp((-x * x) / (r * r))
const curve = (a: number, m: number, w: number) => Math.exp(((Math.cos(a - m) - 1) * 2) / (w * w))
const rings = () => Array.from({ length: n }, () => vector())

// Muscle relief is measured in the rotating frame of the forearm.
// The thumb and little-finger sides have different contours. This puts a
// ridge over the ulna and a fuller flexor mass on the inside of the elbow.
function relief(t: number, angle: number) {
  const a = angle
  const brachio = bell(t - 1.31, 0.34) * curve(a, 1.16 - 0.87 * (t - 1.27), 0.55)
  const extensor = bell(t - 1.31, 0.37) * curve(a, 0.02 - 0.48 * (t - 1.2), 0.63)
  const flexor = bell(t - 1.28, 0.28) * curve(a, -2.42 + 0.39 * (t - 1), 0.84)
  const ulnar = bell(t - 1.61, 0.49) * curve(a, -1.05 + 0.18 * (t - 1), 0.27)
  const elbow = bell(t - 0.974, 0.083)
  const styloid = bell(t - 1.904, 0.037) * curve(a, -1.1, 0.37) + bell(t - 1.93, 0.034) * curve(a, 1.33, 0.45)
  const tendons =
    bell(t - 1.83, 0.177) *
    (curve(a, 0.61 + 0.91 * (t - 1.9), 0.142) +
      0.82 * curve(a, -0.076, 0.156) +
      0.78 * curve(a, 2.57 - 0.62 * (t - 1.9), 0.142) +
      0.43 * curve(a, -2.98, 0.139))
  const upper = bell(t - 0.46, 0.27) * (6 * curve(a, 1.97, 0.81) + 4 * curve(a, -1, 0.69))
  return (
    (upper +
      6.3 * brachio +
      4.5 * extensor +
      5.3 * flexor +
      2.25 * ulnar +
      3.5 * styloid +
      1.48 * tendons +
      elbow * (7.6 * curve(a, -1.3, 0.52) - 4.9 * curve(a, 1.68, 0.68))) *
    (1 - smoothstep(t, 1.945, 1.999))
  )
}

export class Arm {
  mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  private p = new T.BufferAttribute(new Float32Array(n * sides * 3), 3)
  private delta = vector()
  private fold = vector()
  private up = vector()
  private side = vector()
  private elbow = vector()
  private shoulder = vector()
  private basis = new T.Matrix4()
  private handAxis = vector()
  private bend = vector()
  private palm = vector()
  private transverse = vector()
  private carried = new T.Quaternion()
  private frame = new T.Quaternion()
  private bones = new ArmJoint()
  reset() {
    this.previousView = undefined
    this.bones.reset()
  }
  private guideChanged = false
  gesture(draw: number, flick: number) {
    if (this.bones.draw !== draw || this.bones.flick !== flick) this.guideChanged = true
    this.bones.draw = draw
    this.bones.flick = flick
  }
  private centres = rings()
  private axes = rings()
  private section = new Float32Array(n * sides * 2)
  private sin = new Float32Array(sides)
  private cos = new Float32Array(sides)
  private watchX = vector()
  private watchY = vector()
  private before = vector()
  private after = vector()
  private viewOrigin = vector()
  private hinge = vector()
  private normal = vector()
  private merged = vector()
  private previousPalm = vector()
  private previousAngle = new T.Quaternion()
  private previousView?: boolean
  private previousMix: number[] = []
  private rim: number[]
  constructor(
    readonly sign: number,
    private hand: T.Mesh,
    forearms: T.Texture,
    light: DriverLight
  ) {
    const geo = new T.BufferGeometry()
    const color: number[] = [],
      index: number[] = [],
      uv: number[] = []
    const loop = hand.geometry.userData.rim as number[]
    this.rim = Array.from({ length: sides }, (_, i) => loop[sign < 0 ? i % rimCount : (rimCount - i) % rimCount])
    const v = hand.geometry.getAttribute('position')
    const c = hand.geometry.getAttribute('color')
    for (let i = 0; i < sides; i++) {
      const id = this.rim[i]
      // The seam is nonuniform because the palm control cage has extra
      // loops around the thumb. Redistribute the samples up the forearm.
      this.sin[i] = (v.getY(id) - palmY) / projectedRadius
      this.cos[i] = (-sign * (v.getX(id) - jointX)) / halfDepth
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < sides; i++) {
        const k = j * sides + i,
          q = k + 1
        if (j > 0 && i + 1 < sides) index.push(k - sides, q - sides, k, k, q - sides, q)
        const [t, r1, r2, f] = profile[j],
          a = i / rimCount,
          u = a * Math.PI * 2 - Math.PI / 2
        const ease = smoothstep(t, 1.886, 2)
        const si = T.MathUtils.lerp(Math.sin(u), this.sin[i], ease)
        const co = T.MathUtils.lerp(Math.cos(u), this.cos[i], ease)
        const angle = Math.atan2(si, -sign * co)
        const outer = -sign * co,
          shade = new T.Color(0xca8764).lerp(new T.Color(0xe9b089), 0.088 - 0.086 * outer)
        const crease = bell(t - 0.987, 0.06) * curve(angle, 1.65, 0.78) * 0.19
        const buckle = sign < 0 ? bell(t - 1.8, 0.044) : 0
        const shadeRing = 1 - 0.32 * buckle
        const detail = relief(t, angle) * (1 - 0.96 * buckle)
        const lateral = co * (r1 + detail),
          vertical = si * (r2 + detail)
        this.section[2 * k] = lateral * 0.001
        this.section[2 * k + 1] = vertical * 0.001
        const root = 0.73 + 0.27 * smoothstep(t, 0.03, 0.62)
        shade.multiplyScalar(root * shadeRing * (1 - crease) * (0.994 + 0.034 * si + 0.006 * detail) * f)
        const id = this.rim[i]
        shade.lerp(new T.Color(c.getX(id), c.getY(id), c.getZ(id)), smoothstep(t, 1.934, 2))
        color.push(shade.r, shade.g, shade.b)
        // The right tile starts at the atlas midpoint. Reserve most
        // of the pixels for the area between the elbow and fingertips.
        uv.push(
          (a + (sign > 0 ? 1 : 0)) * 0.5,
          0.25 + 0.75 * (t <= 1 ? (0.315 * (t + 0.09)) / 1.09 : 0.315 + 0.685 * (t - 1))
        )
      }
    geo.setIndex(index)
    geo.setAttribute('position', this.p.setUsage(T.DynamicDrawUsage))
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    const m = skin(light, true)
    m.map = forearms
    this.mesh = new T.Mesh(geo, m)
    this.mesh.userData.motionVertices = true
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.name = sign > 0 ? 'Right forearm' : 'Left forearm'
  }
  update(wrist: T.Vector3, firstPerson: boolean, rotation: T.Quaternion, watch?: T.Group, dt = 0) {
    const { sign, shoulder, elbow, fold, delta, p, side, up, hand, axes, centres } = this
    // The rig moves in car space. When the wheel and fingers are held
    // steady, only the rigid car transform, watch display and smoke move.
    const weights = hand.morphTargetInfluences!
    let same =
      !this.guideChanged &&
      firstPerson === this.previousView &&
      this.previousPalm.equals(hand.position) &&
      this.previousAngle.equals(rotation)
    for (let i = 0; same && i < weights.length; i++) same = this.previousMix[i] === weights[i]
    if (same && (this.bones.settled || dt === 0)) return
    this.guideChanged = false
    this.previousPalm.copy(hand.position)
    this.previousAngle.copy(rotation)
    for (let i = 0; i < weights.length; i++) this.previousMix[i] = weights[i]
    carpus(hand, wrist, this.frame)
    this.bones.solve(sign, wrist, this.frame, shoulder, elbow, firstPerson === this.previousView ? dt : 0)
    this.previousView = firstPerson
    const end = this.handAxis.set(0, 0, -1).applyQuaternion(this.frame)
    // The cockpit camera sits aft of the external driver's eyes. In
    // that view only, continue the proximal skin toward the hidden torso
    // behind the near plane. Keep the two-bone solve in car coordinates.
    const root = firstPerson
      ? this.viewOrigin.set(-0.344 + sign * 0.14, 0.851, Math.max(0.45, elbow.z + 0.14))
      : shoulder
    const a = delta.subVectors(elbow, root)
    const upperLength = a.length()
    a.normalize()
    const b = fold.subVectors(wrist, elbow)
    const length = b.length()
    b.normalize()
    const bend = this.bend.subVectors(end, b)
    // A fillet extends farther up the arm when the elbow bends sharply.
    // Its radius has to clear the soft tissue on the inside of the elbow.
    const cosine = clamp(a.dot(b), -0.99999, 0.99999)
    const sweep = Math.acos(cosine),
      tangent = Math.tan(sweep * 0.5)
    const cut = clamp(0.073 * tangent, 0.052, Math.min(0.654 * upperLength, 0.62 * length))
    const radius = cut / tangent
    const before = this.before.copy(elbow).addScaledVector(a, -cut)
    const after = this.after.copy(elbow).addScaledVector(b, cut)
    const hinge = this.hinge.copy(b).addScaledVector(a, -cosine).normalize()
    const span = length - cut
    const a0 = 1 - cut / upperLength,
      a1 = 1 + cut / length
    for (let j = 0; j < n; j++) {
      const t = profile[j][0],
        centre = centres[j],
        forward = axes[j]
      if (t < a0) {
        centre.lerpVectors(root, elbow, t)
        forward.copy(a)
      } else if (t < a1) {
        const phi = (sweep * (t - a0)) / (a1 - a0),
          sn = Math.sin(phi),
          cs = Math.cos(phi)
        centre
          .copy(before)
          .addScaledVector(a, radius * sn)
          .addScaledVector(hinge, radius * (1 - cs))
        forward.copy(a).multiplyScalar(cs).addScaledVector(hinge, sn).normalize()
      } else {
        const v = (t - a1) / (2 - a1)
        centre.lerpVectors(after, wrist, v).addScaledVector(bend, span * v * v * (v - 1))
        forward
          .copy(b)
          .addScaledVector(bend, v * (3 * v - 2))
          .normalize()
      }
    }
    // Parallel transport back from the palm. No pole flips as the hand
    // rolls over the radio knobs or changes sides on the wheel.
    up.set(0, 1, 0).applyQuaternion(this.frame)
    // Fix the elbow crease to the hinge of the humerus and ulna. The
    // radius turns around the ulna, carrying the bracelet with the skin.
    const thumb = this.normal.copy(up).applyQuaternion(this.carried.setFromUnitVectors(end, b))
    const crease = this.transverse.subVectors(shoulder, elbow).projectOnPlane(b).normalize()
    const roll = Math.atan2(b.dot(this.merged.crossVectors(thumb, crease)), thumb.dot(crease))
    let weight = 0
    const twist = -sign * 0.728
    const co = Math.cos(twist),
      si = Math.sin(twist)
    for (let j = n - 1; j >= 0; j--) {
      const centre = centres[j],
        v = axes[j]
      if (j < n - 1) up.applyQuaternion(this.carried.setFromUnitVectors(axes[j + 1], v))
      const t = profile[j][0]
      const factor = 1 - smoothstep(t, 1.03, 1.728)
      if (factor !== weight) up.applyQuaternion(this.carried.setFromAxisAngle(v, roll * (factor - weight)))
      weight = factor
      side.crossVectors(up, v).normalize()
      // At a tightly bent elbow soft tissue on the inside compresses.
      // Limit its depth to the inside of the arc to prevent folds.
      const tight = t >= a0 && t <= a1 && radius < 0.081
      const inside = this.normal
      if (tight) inside.copy(before).addScaledVector(hinge, radius).sub(centre).normalize()
      const hx = tight ? side.dot(inside) : 0,
        hy = tight ? up.dot(inside) : 0
      const knee = 0.69 * radius
      // The bracelet is a rigid ellipse around a slightly compressed band of
      // soft tissue. Its outside faces toward the thumb edge of the radius.
      const under = watch ? 1 - smoothstep(Math.abs(t - 1.8), 0.038, 0.084) : 0
      for (let i = 0; i < sides; i++) {
        const k = j * sides + i
        let x = this.section[2 * k],
          y = this.section[2 * k + 1]
        if (tight) {
          const d = hx * x + hy * y
          if (d > knee) {
            const k = 0.185 * radius
            const offset = knee + k * Math.tanh((d - knee) / k) - d
            x += hx * offset
            y += hy * offset
          }
        }
        if (under) {
          const wx = (x * co - y * si) / 0.0362,
            wy = (x * si + y * co) / 0.033
          const scale = 1 + under * (1 / Math.sqrt(wx * wx + wy * wy) - 1)
          x *= scale
          y *= scale
        }
        p.setXYZ(
          k,
          centre.x + x * side.x + y * up.x,
          centre.y + x * side.y + y * up.y,
          centre.z + x * side.z + y * up.z
        )
      }
      if (j === band && watch) {
        this.watchY.copy(up).multiplyScalar(co).addScaledVector(side, si)
        this.watchX.crossVectors(this.watchY, v).normalize()
        watch.position.copy(centre).addScaledVector(this.watchY, 0.033)
        watch.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.watchX, this.watchY, v))
      }
    }
    if (watch) this.seatBand()
    // Join matching border vertices in car coordinates. Mirrored hand
    // scale is part of this transform. No gap can open between poses.
    const vertex = this.palm
    for (let i = 0; i < sides; i++) {
      hand.getVertexPosition(this.rim[i], vertex)
      vertex.multiply(hand.scale).applyQuaternion(rotation).add(hand.position)
      p.setXYZ(last + i, vertex.x, vertex.y, vertex.z)
    }
    p.needsUpdate = true
    smoothNormals(this.mesh.geometry)
    const norm = this.mesh.geometry.attributes.normal as T.BufferAttribute
    for (let j = 0; j < n; j++) {
      const l = j * sides,
        r = l + rimCount
      const p = this.normal.fromBufferAttribute(norm, l).add(this.merged.fromBufferAttribute(norm, r)).normalize()
      norm.setXYZ(l, p.x, p.y, p.z)
      norm.setXYZ(r, p.x, p.y, p.z)
    }
    const base = hand.geometry.attributes.normal
    for (let i = 0; i < sides; i++) {
      const id = this.rim[i],
        nm = this.normal.fromBufferAttribute(base, id)
      for (let n = 0; n < weights.length; n++)
        if (weights[n]) {
          const b = this.merged.fromBufferAttribute(hand.geometry.morphAttributes.normal![n], id)
          nm.addScaledVector(b.sub(this.transverse.fromBufferAttribute(base, id)), weights[n])
        }
      nm.multiply(hand.scale).applyQuaternion(rotation).normalize()
      norm.setXYZ(last + i, nm.x, nm.y, nm.z)
    }
    norm.needsUpdate = true
  }
  private seatBand() {
    const centre = this.centres[band],
      axis = this.axes[band],
      pos = this.p
    for (let j = 22 * sides; j < last; j++) {
      const p = this.merged.fromBufferAttribute(pos, j).sub(centre)
      const z = p.dot(axis)
      if (Math.abs(z) > 0.039) continue
      const x = p.dot(this.watchX),
        y = p.dot(this.watchY)
      const dial = smoothstep(y, 0.017, 0.024) * (1 - smoothstep(Math.abs(x), 0.019, 0.025))
      const width = 0.011 + 0.01 * dial
      const pressure = 1 - smoothstep(Math.abs(z), width, width + 0.018)
      if (pressure === 0) continue
      const r2 = (x / 0.0362) ** 2 + (y / 0.033) ** 2
      if (r2 <= 0.994) continue
      const k = (0.997 / Math.sqrt(r2) - 1) * pressure
      p.addScaledVector(this.watchX, x * k)
        .addScaledVector(this.watchY, y * k)
        .add(centre)
      pos.setXYZ(j, p.x, p.y, p.z)
    }
  }
}
