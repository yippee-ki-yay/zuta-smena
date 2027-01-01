import * as T from 'three'
import { coat } from './surface'
import { cigaretteGrip, filterSetback } from './drag-poses'
import { Sidestream } from './smoke'

const sections = 36
const pole = new T.Vector3(0, 1, 0)
function paper() {
  const sheet = document.createElement('canvas')
  sheet.width = 256
  sheet.height = 768
  const ink = sheet.getContext('2d')!
  const data = ink.createImageData(sheet.width, sheet.height)
  let seed = 7993
  const rand = () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
  for (let y = 0; y < 768; y++)
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4
      const k = 244 - 16 * rand() ** 4 - 6 * Math.sin(0.141 * y) ** 18 - (x < 4 ? 19 : 0)
      data.data[i] = k
      data.data[i + 1] = k
      data.data[i + 2] = k - 1
      data.data[i + 3] = 255
    }
  ink.putImageData(data, 0, 0)
  // Mottled cork, a fine gold foil joint, the paper overlap and two
  // staggered perforation lines. The texture stays fixed on the cylinder.
  ink.fillStyle = '#cc8847'
  ink.fillRect(0, 527, 256, 241)
  for (let i = 0; i < 3900; i++) {
    ink.fillStyle = rand() < 0.36 ? 'rgba(100,48,18,.33)' : 'rgba(255,237,184,.68)'
    ink.beginPath()
    ink.ellipse(
      rand() * 256,
      526 + 244 * rand(),
      0.45 + rand() ** 2 * 1.56,
      0.7 + 1.9 * rand(),
      rand() * 3.14,
      0,
      Math.PI * 2
    )
    ink.fill()
  }
  ink.fillStyle = '#714524'
  ink.fillRect(0, 526, 256, 2)
  ink.fillStyle = '#fee2a2'
  ink.fillRect(0, 535, 256, 6)
  ink.fillStyle = '#b27e36'
  ink.fillRect(0, 538, 256, 3)
  for (let i = 0; i < 32; i++) {
    ink.fillStyle = '#754725'
    ink.fillRect(i * 8, 602, 1.45, 1.25)
    ink.fillRect(i * 8 + 4, 608, 1.45, 1.25)
  }
  const t = new T.CanvasTexture(sheet)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function cigaretteBody() {
  const pos: number[] = [],
    uv: number[] = [],
    hot: number[] = [],
    col: number[] = [],
    ind: number[] = []
  const colour = new T.Color()
  // Build the coal with a jagged char line, pockets of glowing tobacco
  // and an uneven, cooler ash cap. Radii and heights here are millimetres.
  const rings = [
    [0, 0, 0xf5d8a2, 0],
    [0, 3.68, 0xb8894f, 0],
    [0.28, 3.91, 0xe0bb8d, 0],
    [2, 3.91, 0xffffff, 0],
    [9, 3.91, 0xcaa27e, 0],
    [14, 3.91, 0xe1b289, 0],
    [20, 3.91, 0xffffff, 0],
    [23.95, 3.91, 0xffffff, 0],
    [24.1, 3.85, 0xffffff, 0],
    [26, 3.86, 0xfffdf5, 0],
    [64, 3.86, 0xfffcf1, 0],
    [68.9, 3.85, 0xfbf1de, 0],
    [69.8, 3.83, 0xb69269, 0],
    [70.2, 3.8, 0x543321, 0.032],
    [70.6, 3.78, 0x180e0b, 0.28],
    [71.42, 3.65, 0x482013, 1.24],
    [72.08, 3.76, 0x351813, 0.9],
    [72.76, 3.85, 0x403630, 0.21],
    [73.2, 3.73, 0xb0a294, 0.085],
    [74.1, 3.78, 0x776964, 0.04],
    [74.7, 3.77, 0xaca196, 0.018],
    [75.3, 3.69, 0x83746a, 0.03],
    [75.9, 3.56, 0xaea49b, 0.01],
    [76.55, 3.32, 0x676057, 0.022],
    [76.76, 2.58, 0x898178, 0.04],
    [76.85, 1.51, 0x4d433d, 0.078],
    [76.98, 0, 0x6a6356, 0.037],
  ]
  const noise = (i: number, j: number) => {
    const x = Math.sin(i * 317.83 + j * 831.257) * 72567.031
    return x - Math.floor(x)
  }
  for (let j = 0; j < rings.length; j++) {
    const [h, r, tint, energy] = rings[j]
    for (let i = 0; i <= sections; i++) {
      const k = i % sections,
        a = (k * 2 * Math.PI) / sections
      const grain = noise(k, j)
      const char = h >= 68,
        ash = h > 72.24
      const wave = 0.44 * Math.sin(3 * a + 0.4) + 0.23 * Math.sin(8 * a) + 0.4 * (noise(k, 4) - 0.5)
      const rise = char && r > 0 ? wave * (h > 76 ? 0.54 : 1) + (grain - 0.5) * 0.31 : 0
      const variation = char ? (grain - 0.5) * (ash ? 0.496 : 0.226) : 0
      const rr = r > 0 ? (r + variation) * 0.001 : 0
      pos.push(rr * Math.cos(a), (h + rise) * 0.001, rr * Math.sin(a))
      colour.setHex(tint).multiplyScalar(char ? 0.38 + grain : 1)
      col.push(colour.r, colour.g, colour.b)
      uv.push(i / sections, h / 77)
      hot.push(energy * (0.36 + 1.15 * noise(k + 3, j)) + (ash && grain < 0.105 ? 0.49 : 0))
      if (j > 0 && i < sections) {
        const b = j * (sections + 1) + i,
          a = b - sections - 1
        ind.push(a, b, b + 1, a, b + 1, a + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(ind)
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setAttribute('coal', new T.Float32BufferAttribute(hot, 1))
  geo.computeVertexNormals()
  return geo
}

export class Cigarette {
  readonly mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  readonly plume = new Sidestream()
  private brokenAsh = { value: 0 }
  private heat = { value: 1 }
  private t = 0
  private anchor = new T.Vector3()
  private point = new T.Vector3()
  private axis = new T.Vector3()
  readonly tip = new T.Vector3()
  get intensity() {
    return this.heat.value
  }
  constructor(parent: T.Group) {
    const m = new T.MeshStandardMaterial({ map: paper(), vertexColors: true, roughness: 0.84 })
    m.onBeforeCompile = shader => {
      shader.uniforms.coalHeat = this.heat
      shader.uniforms.brokenAsh = this.brokenAsh
      shader.vertexShader =
        'attribute float coal; uniform float brokenAsh; varying float burn;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n burn=coal; transformed.y-=max(0.,position.y-.07285)*brokenAsh*.92;'
        )
      shader.fragmentShader =
        'varying float burn; uniform float coalHeat;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vec3(1.63,.161,.009)*coalHeat*burn*burn;`
        )
    }
    this.mesh = new T.Mesh(cigaretteBody(), coat(m, 'vinyl'))
    this.mesh.name = 'Cigarette'
    this.mesh.receiveShadow = true
    parent.add(this.mesh, this.plume.mesh)
  }
  update(
    hand: T.Mesh,
    dt: number,
    speed: number,
    cockpit: boolean,
    night: boolean,
    draw = 0,
    inhale = 0,
    shed = false
  ) {
    const { anchor: a, point: p, axis: v, tip } = this
    cigaretteGrip(hand, a, v, p)
    v.applyQuaternion(hand.quaternion)
    a.applyQuaternion(hand.quaternion).add(hand.position)
    const setback = filterSetback(draw)
    this.mesh.position.copy(a).addScaledVector(v, -setback)
    this.mesh.quaternion.setFromUnitVectors(pole, v)
    tip.copy(a).addScaledVector(v, 0.0725 - setback)
    this.brokenAsh.value = shed ? 1 : Math.max(0, this.brokenAsh.value - dt * 0.054)
    this.t += dt
    this.heat.value =
      0.915 +
      0.18 * Math.sin(3.19 * this.t) +
      0.093 * Math.sin(13.25 * this.t) +
      0.084 * Math.sin(5.12 * this.t + 2)
    this.heat.value += inhale * (2.22 + 0.21 * Math.cos(this.t * 9.2))
    this.plume.update(tip, dt, speed, cockpit, night)
    this.plume.mesh.material.opacity = 1 - 0.78 * inhale
  }
  /** The better brand comes in brown paper. */
  paper(fine: boolean) {
    this.mesh.material.color.setHex(fine ? 0x8a5a38 : 0xffffff)
  }
  reset() {
    this.plume.reset()
    this.brokenAsh.value = 0
  }
  dispose() {
    this.plume.dispose()
    this.mesh.material.map?.dispose()
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
  }
}
