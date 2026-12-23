import * as T from 'three'
import { coat } from './surface'
import { caseGeometry, faceGeometry, strapGeometry } from './watch-shell'
import { printDial, display } from './watch-dial'

const clock = [14 * 3600 + 30 * 60, 18 * 3600 + 45 * 60, 22 * 3600]
function artwork(ctx: CanvasRenderingContext2D) {
  const texture = new T.CanvasTexture(ctx.canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return coat(
    new T.MeshPhysicalMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: 0xffffff,
      emissiveIntensity: 0.13,
      roughness: 0.274,
      ior: 1.49,
      specularIntensity: 0.34,
      envMapIntensity: 0.35,
    }),
    'lens'
  )
}

/** Casio A168WA-1. The four rigid parts share the arm's existing transform.
 * Case dimensions and reference views https://www.casio.com/intl/watches/casio/product.A168WA-1/
 */
export class Wristwatch {
  root = new T.Group()
  private lcd = document.createElement('canvas').getContext('2d', { alpha: false })!
  private printed: T.MeshStandardMaterial
  private digits: T.MeshStandardMaterial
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
      'Chrome case',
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
      'Folded steel links',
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
    const glass = document.createElement('canvas').getContext('2d', { alpha: false })!
    printDial(glass)
    this.printed = artwork(glass)
    add('A168WA printed crystal', faceGeometry(), this.printed)
    this.lcd.canvas.width = 340
    this.lcd.canvas.height = 168
    this.digits = artwork(this.lcd)
    this.digits.roughness = 0.295
    add(
      'Digital time',
      new T.PlaneGeometry(0.01932, 0.00953)
        .rotateX(-Math.PI / 2)
        .rotateY(-Math.PI / 2)
        .translate(0, 0.00967, 0),
      this.digits
    )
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
      this.printed.emissiveIntensity = period === 2 ? 0.43 : 0.147
      this.digits.emissiveIntensity = period === 2 ? 0.71 : 0.123
    } else this.elapsed += dt
    const tick = Math.floor(this.elapsed)
    if (tick === this.last) return
    this.last = tick
    display(this.lcd, (clock[period] ?? clock[0]) + tick, period === 2)
    this.digits.map!.needsUpdate = true
  }
  dispose() {
    for (const item of this.parts) {
      item.geometry.dispose()
      item.material.map?.dispose()
      item.material.dispose()
    }
  }
}
