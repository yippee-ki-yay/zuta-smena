import * as T from 'three'
import { coat } from './surface'
import { caseGeometry, faceGeometry, strapGeometry } from './watch-shell'
import { drawDial, side } from './watch-dial'

const clock = [14 * 3600 + 30 * 60, 18 * 3600 + 45 * 60, 22 * 3600]

/** The steel watch from the title illustration, on the game's clock. The
 * three rigid parts share the arm's existing transform. */
export class Wristwatch {
  root = new T.Group()
  private face = document.createElement('canvas').getContext('2d', { alpha: false })!
  private dial: T.MeshPhysicalMaterial
  private last = -1
  private elapsed = 0
  private period = -1
  private parts: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = []
  constructor() {
    const add = (name: string, g: T.BufferGeometry, m: T.MeshStandardMaterial) => {
      const mesh = new T.Mesh(g, m)
      mesh.name = name
      this.parts.push(mesh)
      this.root.add(mesh)
    }
    this.root.name = 'Wristwatch'
    add(
      'Steel case',
      caseGeometry(),
      coat(
        new T.MeshStandardMaterial({
          vertexColors: true,
          metalness: 0.88,
          roughness: 0.207,
        }),
        'chrome'
      )
    )
    add(
      'Steel bracelet',
      strapGeometry(),
      coat(
        new T.MeshStandardMaterial({
          vertexColors: true,
          metalness: 0.78,
          roughness: 0.315,
        }),
        'metal'
      )
    )
    this.face.canvas.width = this.face.canvas.height = side
    const map = new T.CanvasTexture(this.face.canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    this.dial = coat(
      new T.MeshPhysicalMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        roughness: 0.274,
        ior: 1.49,
        specularIntensity: 0.34,
        envMapIntensity: 0.35,
      }),
      'lens'
    )
    add('Dial', faceGeometry(), this.dial)
    this.update(0, 0)
  }
  // Use this same clock in the HUD. Stops when gameplay is paused.
  get minuteOfDay() {
    return Math.floor(((clock[this.period] ?? clock[0]) + this.last) / 60) % 1440
  }
  update(dt: number, period: number) {
    if (this.period !== period) {
      this.period = period
      this.elapsed = 0
      this.last = -1
      this.dial.emissiveIntensity = period === 2 ? 0.62 : 0.13
    } else this.elapsed += dt
    const tick = Math.floor(this.elapsed)
    if (tick === this.last) return
    this.last = tick
    drawDial(this.face, (clock[period] ?? clock[0]) + tick, period === 2)
    this.dial.map!.needsUpdate = true
  }
  dispose() {
    for (const item of this.parts) {
      item.geometry.dispose()
      item.material.map?.dispose()
      item.material.dispose()
    }
  }
}
