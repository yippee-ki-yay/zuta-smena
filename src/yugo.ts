import {lighten, whole} from './render/low'
import {clipRanges} from './render/mesh-bounds'
import * as THREE from 'three'
import {binaryAsset} from './transport'
import {Exhaust} from './driver/exhaust'
import {Windscreen} from './driver/windscreen'
import {cabinTrim,dressCabin,ConsoleLamp} from './driver/interior'
import {dressCoachwork,instrumentGlass} from './driver/coachwork'
import {fitDemister,printDemister} from './driver/demister'
import {loadVehicleSurfaces,vehicleRain} from './driver/surface'
import {loadHands,type DriverAssets} from './driver/anatomy'
import {PlateMask} from './yugo-mask'
import {signGlow} from './taxi/sign'
import {Switchgear} from './driver/switchgear'
import {Instruments} from './driver/instruments'
import {Driver} from './driver'
import {DriverWindow} from './driver/driver-window'
import {RainGlass} from './wipers'
import {Kit} from './garage/kit'
import {gearsOf} from './garage/catalogue'
import {ownLip} from './cars/lip'
import {shapeOf,yugo,type Shape} from './cars/shape'
import {Cluster,dialEnd,lookOf,Screens} from './cars/cluster'
import {lockFor} from './physics/steering'
import {gloves} from './driver/anatomy'
import {festoon} from './winter/taxi'
import { roadShadow } from './fleet-shadow'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export interface YugoState {
  /** Positive when travelling forward. Angles are in radians. */
  roll: number
  wheelRoll?: number[]
  grounded?: boolean
  steer: number
  /** Suspension offsets in metres, FL, FR, RL, RR. */
  travel: number[]
  braking: boolean
  reverse: boolean
  lights: boolean
  highBeam?: boolean
  flashDark?: boolean
  boost?: number
  speed: number
  rpm: number
  cockpit: boolean
  /** Nobody at the wheel, as in the shop: no body, arms or knees. */
  vacant?: boolean
  dt?: number
  rain?: number
  wet?: number
  night?: boolean
  damage?:number
  handbrake?:boolean
  horn?:boolean
  inspecting?:boolean
  driverBusy?:boolean
  aspect?:number
  period?:number
  gear?: number
  shifting?: boolean
  stalled?: boolean
  transmission?: 'manual'|'clutch'|'auto'
  clutch?: number
  /** The blue lamp on the roof is turning. */
  beacon?:boolean
}

type Part = THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>
type Snapshot = {
  part: Part
  positions: THREE.BufferAttribute
  normals: THREE.BufferAttribute
}
const clamp = THREE.MathUtils.clamp
const column = new THREE.Vector3(0, Math.sin(.488), Math.cos(.488))
// Display angle only. Retain small steering corrections near centre and
// compress parking lock into the range the animated hands can follow.
const cockpitWheel = (steer: number) => -4 * steer - 0.39 * Math.tanh(18 * steer)
const crumpleParts = ['Lacquer', 'Lens', 'Rubber', 'Cabin', 'Chrome', 'Glass', 'Mirrors', 'Headlamps', 'Stop', 'Reverse', 'SignalL', 'SignalR',
  'DoorLacquer','DoorCabin','DoorChrome','DoorRubber','DoorMirrors','DoorGlass',
  'LipLacquer','LipRubber','LipStop']

function snapshot(part: Part): Snapshot {
  return { part,
    positions: part.geometry.getAttribute('position').clone() as THREE.BufferAttribute,
    normals: part.geometry.getAttribute('normal').clone() as THREE.BufferAttribute }
}
function restore({ part, positions, normals }: Snapshot) {
  const geometry = part.geometry
  const pos = geometry.getAttribute('position')
  const norm = geometry.getAttribute('normal')
  pos.array.set(positions.array)
  norm.array.set(normals.array)
  pos.needsUpdate = norm.needsUpdate = true
  geometry.computeBoundingSphere()
}

// The roof lip came modelled into the body. It is sold separately now, so
// cut the pieces that make it up out of the panels they are part of.
const lipPiece: Record<string, (lo: THREE.Vector3, hi: THREE.Vector3) => boolean> = {
  Lacquer: (lo, hi) => lo.z > 1.1 && lo.y > 1.27 && hi.z < 1.41,
  // The seal around the tailgate lies among them and stays on the car.
  Rubber: (lo, hi) => lo.z > 1.12 && lo.y > 1.27 && !(lo.x < -.6 && hi.x > .6 && hi.z < 1.24 && hi.y < 1.37),
  Stop: lo => lo.y > 1.4
}
function cutLip(part: Part): Part {
  const geo = part.geometry, index = geo.index!, pos = geo.getAttribute('position')
  // Vertices split along hard edges still belong together: join by position.
  const root = Array.from({ length: pos.count }, (_, i) => i), at = new Map<string, number>()
  const find = (i: number) => {
    while (root[i] !== i) i = root[i] = root[root[i]]
    return i
  }
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => Math.round(v * 2e4)).join()
    const twin = at.get(key)
    if (twin === undefined) at.set(key, i)
    else root[find(i)] = find(twin)
  }
  for (let i = 0; i < index.count; i += 3)
    for (const k of [1, 2]) root[find(index.getX(i + k))] = find(index.getX(i))
  const boxes = new Map<number, THREE.Box3>(), p = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    const id = find(i)
    let box = boxes.get(id)
    if (!box) boxes.set(id, box = new THREE.Box3())
    box.expandByPoint(p.fromBufferAttribute(pos, i))
  }
  const body: number[] = [], lip: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const box = boxes.get(find(index.getX(i)))!
    const side = lipPiece[part.name](box.min, box.max) ? lip : body
    side.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
  }
  const used = [...new Set(lip)], place = new Map(used.map((v, i) => [v, i])), cut = new THREE.BufferGeometry()
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const size = attr.itemSize
    const copy = new THREE.BufferAttribute(new (attr.array.constructor as Float32ArrayConstructor)(used.length * size), size, attr.normalized)
    used.forEach((v, i) => { for (let k = 0; k < size; k++) copy.setComponent(i, k, attr.getComponent(v, k)) })
    cut.setAttribute(name, copy)
  }
  geo.setIndex(body)
  cut.setIndex(lip.map(v => place.get(v)!))
  cut.computeBoundingSphere()
  const mesh = new THREE.Mesh(cut, part.material)
  mesh.name = 'Lip' + part.name
  mesh.castShadow = mesh.receiveShadow = true
  mesh.visible = false
  return mesh
}

const doorParts = ['DoorLacquer','DoorCabin','DoorChrome','DoorRubber','DoorGlass','DoorMirrors']
/** What the mirrors show in Low graphics. */
const dull = new THREE.Scene()
const mirrorWidth = 512, mirrorHeight = 146
const unshaded = ['Seatcloth','Glass','Cabin','DoorGlass','DoorCabin','Steering','Speed','Tach','Dials','Mirrors','Lens','Ambient']

/** One car around the driver: its model, the shaders on it and the parts fitted to it. */
class Body {
  readonly parts = new Map<string, Part>()
  readonly wheels: Part[]
  readonly door: Part[]
  readonly lip: Part[]
  readonly sash = { value: 1 }
  readonly rain: RainGlass
  readonly driverWindow: DriverWindow
  readonly cracks: Windscreen
  readonly mask: PlateMask
  readonly switches: Switchgear
  readonly instruments: Instruments | Cluster
  readonly screens?: Screens
  readonly exhaust: Exhaust
  readonly contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  readonly mirrors: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>[]
  readonly lcd: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshPhysicalMaterial>
  readonly bolted = new Set<Part>()
  /** How far the passenger's window goes down. */
  readonly drop: number = .415
  surfaces?: Snapshot[]
  /** Hits the body still shows, for a part that is bolted on later. */
  hits: [number, number, number][] = []
  private readonly removeDemister: () => void

  constructor(readonly root: THREE.Group, readonly shape: Shape, lamp: ConsoleLamp, trim: THREE.Texture,
    receiver: THREE.Texture, mirror: THREE.Texture) {
    const stock = shape === yugo
    root.name = shape.id
    root.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return
      const part = node as Part
      this.parts.set(part.name, part)
      part.castShadow = !unshaded.includes(part.name)
      part.receiveShadow = true
    })
    this.lip = stock ? Object.keys(lipPiece).map(name => cutLip(this.part(name))) : ownLip(shape, this.part('Lacquer'), this.part('Stop'))
    for (const piece of this.lip) {
      this.parts.set(piece.name, piece)
      root.add(piece)
    }
    dressCabin(root, lamp, trim, shape)
    const shadow = roadShadow()
    this.contact = new THREE.Mesh(shadow.geometry, shadow.material)
    this.contact.name = 'Underbody'
    // The dark patches under the tyres are at .55 and .5 of the tile's half width and length.
    this.contact.scale.set(shape.track / .55, 1, shape.wheelbase * 2)
    this.contact.position.z = shape.shift
    root.add(this.contact)
    this.wheels = ['FL', 'FR', 'RL', 'RR'].map(corner => this.part('Wheel' + corner))
    this.part('HornPad').castShadow = false
    this.door = doorParts.map(k => this.part(k))
    this.mirrors = this.placeMirrors(mirror)
    this.parts.get('TaxiLamp')?.material.emissive.setHex(0xffca76)
    this.removeDemister = stock ? fitDemister(this.part('Rubber'), this.part('Glass')) : printDemister(this.part('Glass'))
    this.cracks = new Windscreen(root, this.part('Glass'), !stock)
    const arms = [0, 1, 2].flatMap(i => this.parts.get('Wiper' + i) ?? [])
    this.rain = new RainGlass(this.part('Glass'), this.part('DoorGlass'), arms, this.sash, shape)
    this.mask = new PlateMask(root, shape.mask)
    this.switches = new Switchgear(root)
    this.lcd = new THREE.Mesh(new THREE.PlaneGeometry(.097, .012), instrumentGlass(receiver))
    this.lcd.position.set(0, .462, -.3666)
    this.lcd.name = 'Radio dial'
    root.add(this.lcd)
    this.instruments = stock ? new Instruments(root) : new Cluster(root, shape)
    if (!stock) this.screens = new Screens(root, shape)
    this.part('Stop').material.emissive.setHex(0xff1004)
    this.part('Headlamps').material.emissive.setHex(stock ? 0xffe6b1 : 0xeef3ff)
    this.part('Reverse').material.emissive.setHex(0xfff5e7)
    this.part('Dials').material.emissive.setHex(stock ? 0xffb66b : lookOf(shape).keys)
    if (shape.ambient) this.parts.get('Ambient')?.material.emissive.set('#' + shape.ambient)
    for (const needle of [this.part('Speed'), this.part('Tach')]) {
      needle.material.emissive.set(stock ? 0xff3615 : '#' + shape.cluster!.needle)
      needle.material.emissiveIntensity = stock ? .31 : .8
    }
    const windows = this.part('Glass').material
    windows.transparent = true
    windows.depthWrite = false
    const door = this.part('DoorGlass')
    const doorGlass = door.material
    doorGlass.copy(windows)
    if (!stock) {
      // The other cars number their panes and measure them down from the top.
      const uv = door.geometry.attributes.uv
      let deep = 0
      for (let i = 0; i < uv.count; i++) if (Math.floor(uv.getX(i)) === 10) deep = Math.max(deep, uv.getY(i))
      this.drop = deep * .97
    }
    this.slide(0)
    // The glass follows a curved triangular aperture. Clip it along the
    // top of the moving pane without pushing it through the door trim.
    const moving = stock ? 'vPaneZ>.303' : 'vPaneZ>9.5&&vPaneZ<11.', below = stock ? 'uTopOfPane-vPaneH' : 'vPaneH-uTopOfPane'
    doorGlass.onBeforeCompile=program=>{
      program.uniforms.uTopOfPane=this.sash
      program.vertexShader='varying float vPaneH; varying float vPaneZ;\n'+program.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>\n${stock?'vPaneH=position.y; vPaneZ=position.z;':'vPaneH=uv.y; vPaneZ=uv.x;'}`)
      program.fragmentShader='uniform float uTopOfPane; varying float vPaneH; varying float vPaneZ;\n'+program.fragmentShader
        .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>\nbool sliding=${moving};\nif (sliding&&${below}<0.) discard;`)
        .replace('#include <opaque_fragment>',`float edge=float(sliding)*(1.0-smoothstep(.0002,.0032,${below}));
          outgoingLight+=vec3(.16,.22,.23)*edge;
          diffuseColor.a=mix(diffuseColor.a,.84,edge);
          #include <opaque_fragment>`)
    }
    dressCoachwork(this.parts.values(), shape)
    for (const part of this.parts.values()) if (!part.name.startsWith('Wheel')) clipRanges(part)
    this.exhaust = new Exhaust(root, shape.exhaust ?? [-.45, .17, shape.stern - .1])
    this.exhaust.middle = shape.shift
    this.driverWindow = new DriverWindow(root, shape)
    // The dial owns its own instrument finish. Track it for disposal only
    // after applying the shared finishes to the imported model.
    this.parts.set(this.lcd.name, this.lcd)
  }

  part(name: string): Part {
    const mesh = this.parts.get(name)
    if (!mesh) throw new Error(this.shape.id + ' is missing ' + name)
    return mesh
  }
  /** Lower the passenger's window by this fraction. */
  slide(open: number) {
    this.sash.value = this.shape === yugo ? .691 - this.drop * open : open > 0 ? this.drop * open : -.01
  }
  swing(fraction: number) {
    const theta = 1.04 * clamp(fraction, 0, 1)
    for (const part of this.door) part.rotation.y = theta
    const panel = this.mirrors[2], hinge = this.door[0]
    this.setMirror(panel, 1)
    panel.position.sub(hinge.position).applyQuaternion(hinge.quaternion).add(hinge.position)
    panel.quaternion.premultiply(hinge.quaternion)
  }
  private setMirror(panel: THREE.Object3D, side: number) {
    const m = this.shape.mirror
    panel.rotation.set(0, -side * m.yaw, 0)
    panel.position.set(side * m.x, m.y, m.z)
    panel.translateZ(m.out)
  }
  /** The centre pane and both door mirrors share one rear view. */
  private placeMirrors(map: THREE.Texture) {
    return [0, -1, 1].map(side => {
      const { mirror } = this.shape
      const w = side ? mirror.w : .093, h = side ? mirror.h : .026, r = .006
      const shape = new THREE.Shape()
      shape.moveTo(-w+r,-h)
      shape.lineTo(w-r,-h)
      shape.quadraticCurveTo(w,-h,w,-h+r)
      shape.lineTo(w,h-r)
      shape.quadraticCurveTo(w,h,w-r,h)
      shape.lineTo(-w+r,h)
      shape.quadraticCurveTo(-w,h,-w,h-r)
      shape.lineTo(-w,-h+r)
      shape.quadraticCurveTo(-w,-h,-w+r,-h)
      const geo = new THREE.ShapeGeometry(shape,3)
      const uv = geo.getAttribute('uv')
      for(let i=0;i<uv.count;i++){
        const x=uv.getX(i)/w, y=uv.getY(i)/h
        uv.setXY(i, .5 + side*.270 + x*(side?.228:.46), .5 + y*(side?.483:.46))
      }
      const panel = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, color:0xe1ecf4, fog:false }))
      if (side) this.setMirror(panel, side)
      else {
        panel.rotation.set(.105,-.214,0,'YXZ')
        panel.position.set(0,1.205,-.308)
        panel.translateZ(.017)
      }
      panel.name = 'RearView' + side
      this.root.add(panel)
      return panel
    })
  }
  dispose(): void {
    for (const mesh of [...this.parts.values(), ...this.mirrors]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.instruments.dispose()
    this.screens?.dispose()
    this.mask.dispose()
    this.exhaust.dispose()
    this.driverWindow.dispose()
    this.rain.dispose()
    this.cracks.dispose()
    this.removeDemister()
    this.contact.geometry.dispose()
    this.contact.material.map?.dispose()
    this.contact.material.dispose()
    this.parts.clear()
  }
}

/**
 * The player's taxi. The driver, his seat and everything he holds stay where
 * they are. The car around him can be traded for another one.
 */
export class Yugo {
  readonly root = new THREE.Group()
  readonly cockpit = new THREE.Vector3(-.344, 1.105, .232)
  readonly arms: Driver
  /** Height of the body above stock, on other springs. */
  ride = 0
  windowFraction = 0
  private body: Body
  kit: Kit
  private readonly lamp = new ConsoleLamp()
  private readonly trim = cabinTrim()
  private readonly receiver: THREE.CanvasTexture
  /** Station and place on the scale. */
  private heard:[string,number] = ['',0]
  private readonly driver: Part
  private readonly knees: Part
  private readonly rearView: {
    target: THREE.WebGLRenderTarget
    camera: THREE.PerspectiveCamera
    updated: number
  }
  /** How much more the front wheels turn than the Yugo's. */
  private rack = 1
  private free = 1

  constructor(model: THREE.Group, hands: DriverAssets) {
    this.root.name = 'Taxi'
    this.root.userData.motionRoot = true
    const face = document.createElement('canvas')
    face.width = 384
    face.height = 48
    this.receiver = new THREE.CanvasTexture(face)
    this.receiver.colorSpace = THREE.SRGBColorSpace
    this.receiver.anisotropy = 4
    this.rearView = this.prepareMirror()
    this.body = new Body(model, yugo, this.lamp, this.trim, this.receiver, this.rearView.target.texture)
    this.root.add(model)
    // They were modelled with the Yugo, and get into every other car.
    this.driver = this.part('Driver')
    this.knees = this.part('Knees')
    for (const part of [this.driver, this.knees]) {
      this.body.parts.delete(part.name)
      this.root.add(part)
    }
    this.arms = new Driver(this.root, hands, this.part('Gearstick'), this.part('Tuning'), this.part('Volume'), this.switches, this.lamp, this.driver)
    this.kit = this.outfit()
    this.door(0)
    this.radio('', 0)
    this.settle()
  }

  get shape() { return this.body.shape }
  private decorations?: ReturnType<typeof festoon>
  private jolly = false
  /** Christmas lights, antlers and the rest, on whichever car this is. */
  festive(on: boolean) {
    this.jolly = on
    this.decorations?.dispose()
    this.decorations = undefined
    if (!on) return
    this.decorations = festoon(this.shape)
    this.body.root.add(this.decorations.root)
  }
  twinkle(dt: number, night: number) { this.decorations?.update(dt, night) }
  private light = false
  /** Low graphics: fewer triangles in the cabin and the driver, and nothing in the mirrors but the sky. */
  lighten(on: boolean) {
    this.light = on
    this.rearView.updated = -Infinity
    // Low clears an empty scene to a single sky colour. Every texel and
    // every mip level of that rear view would contain the same value.
    this.rearView.target.setSize(on ? 1 : mirrorWidth, on ? 1 : mirrorHeight)
    lighten(this.root, on)
  }
  get switches() { return this.body.switches }
  private outfit() {
    const car = this, { body } = this
    return new Kit({
      root: body.root, wheels: body.wheels, lever: this.part('Gearstick'), contact: body.contact, lip: body.lip, shape: body.shape,
      bolt: (mesh, on) => this.bolt(mesh, on), paint: colour => this.paint(colour),
      gloves: on => { gloves.value = on ? 1 : 0 }, smokes: on => this.arms.smokes(on),
      get ride() { return car.ride }, set ride(metres) { car.ride = metres }
    })
  }
  private settle() {
    this.forHire(!!this.free)
    this.update({ roll:0, steer:0, travel:[0,0,0,0], speed:0, rpm:880,
      braking:false, reverse:false, lights:false, cockpit:false })
  }
  /** Get into another car. Parts and dents are put on by the caller. */
  mount(model: THREE.Group, shape: Shape) {
    const old = this.body, kit = this.kit
    // The Yugo's own copy of the driver is already sitting here.
    for (const name of ['Driver', 'Knees']) {
      const twin = model.getObjectByName(name) as Part | undefined
      twin?.removeFromParent()
      twin?.geometry.dispose()
    }
    this.body = new Body(model, shape, this.lamp, this.trim, this.receiver, this.rearView.target.texture)
    this.body.screens?.radio(...this.heard)
    this.rack = lockFor(shape.wheelbase)
    this.arms.refit(this.part('Gearstick'), this.part('Tuning'), this.part('Volume'), this.switches, gearsOf(shape.id))
    this.kit = this.outfit()
    this.root.add(model)
    this.festive(this.jolly)
    if (this.light) lighten(model, true)
    old.root.removeFromParent()
    // Keep the old shaders until the new body has been drawn with them.
    setTimeout(() => { kit.dispose(); old.dispose() }, 1200)
    this.door(0)
    this.body.slide(this.windowFraction)
    this.settle()
  }
  /** Middle of the axles at road level, for a model whose origin is the cabin's. */
  place(at: { x: number; y: number; z: number }, q: THREE.Quaternion, sunk = 0) {
    const { lift, shift } = this.shape
    this.root.quaternion.copy(q)
    this.root.position.set(0, this.ride + lift, -shift).applyQuaternion(q)
    this.root.position.x += at.x
    this.root.position.y += at.y - sunk
    this.root.position.z += at.z
  }

  private part(name: string) { return this.body.part(name) }

  get wiperPosition(){return this.body.rain.phase}
  shiftKnob(out:THREE.Vector3){
    const lever=this.part('Gearstick')
    return out.set(0,.13,.041).applyQuaternion(lever.quaternion).add(lever.position)
  }
  paint(hex: string): void {
    for(const name of ['Lacquer','DoorLacquer'])this.part(name).material.color.set(hex)
  }

  passengerWindow(target:number,dt:number){
    const delta=clamp(target,0,1)-this.windowFraction
    if(Math.abs(delta)<.00001)return
    this.windowFraction+=clamp(delta,-dt*1.59,dt*2.74)
    this.body.slide(this.windowFraction)
  }
  door(fraction:number){this.body.swing(fraction)}
  /** The sign is lit while the taxi is free. */
  forHire(free:boolean,night=0){
    this.free=+free
    const sign=this.body.parts.get('TaxiLamp')
    if(sign)sign.material.emissiveIntensity=signGlow(free,night)
  }

  radio(label:string, tuning:number) {
    const ctx = (this.receiver.image as HTMLCanvasElement).getContext('2d')!
    ctx.fillStyle=label?'#341807':'#30302c'
    ctx.fillRect(0,0,384,48)
    ctx.fillStyle=label?'#ffac47':'#606057'
    ctx.font='bold 32px monospace'
    ctx.fillText(label.toUpperCase(),7,32,370)
    for(let i=0;i<48;i++)ctx.fillRect(i*8,47,3,i%8?-3:-8)
    if(label){
      ctx.fillStyle='#ffe18e'
      ctx.fillRect(3+Math.round(tuning*367),34,5,14)
    }
    this.receiver.needsUpdate=true
    this.heard=[label,tuning]
    this.body.screens?.radio(label,tuning)
  }

  update(s: YugoState): void {
    const { body } = this, { shape, contact } = body
    vehicleRain.value=s.wet??0
    body.cracks.update(s.damage??0,!!s.night)
    body.rain.update(s.dt||0,s.rain??0,!!s.night,Math.abs(s.speed),s.cockpit)
    this.arms.update(s, cockpitWheel(s.steer/this.rack))
    body.driverWindow.update(this.arms.smoking.window)
    body.mask.update(s.dt||0,s.speed,s.steer,s.cockpit)
    const turn = Math.tan(s.steer), base = shape.wheelbase, drop = this.ride + shape.lift
    for (let i = 0; i < 4; i++) {
      const wheel = body.wheels[i]
      const left = !(i & 1)
      // Inner wheel traces the smaller radius. Rotate mirrored wheels oppositely.
      const angle = i < 2 ? Math.atan2(base * turn, base - wheel.position.x * turn) : 0
      wheel.position.y = shape.radius + s.travel[i] - drop
      // The drivetrain is modelled on the Yugo's small wheels.
      const spin = (s.wheelRoll?.[i] ?? s.roll) * yugo.radius / shape.radius
      wheel.rotation.set(left ? spin : -spin, (left ? Math.PI : 0) - angle, 0, 'YXZ')
    }
    const [fl, fr, rl, rr] = s.travel
    // Follow the four tyre contact points through braking dive and body roll.
    contact.position.y = .026 + .25 * (fl+fr+rl+rr) - drop
    contact.rotation.set((fl+fr-rl-rr)/(2*base), 0, (fr+rr-fl-rl)/(2*shape.track), 'YXZ')
    contact.visible = !s.cockpit && (s.grounded ?? Math.max(fl,fr,rl,rr) > -.097)
    body.exhaust.update(s,contact)
    this.kit.update(s)
    this.driver.visible = !s.cockpit && !s.vacant
    this.arms.figure.visible = this.knees.visible = !s.vacant
    for (const panel of body.mirrors) panel.visible = s.cockpit
    const wheel = this.part('Steering'), horn = this.part('HornPad')
    wheel.quaternion.setFromAxisAngle(column, this.arms.columnAngle)
    horn.quaternion.copy(wheel.quaternion)
    horn.position.copy(wheel.position).addScaledVector(column,-.0056*this.arms.hornTravel)
    body.instruments.update(s)
    this.part('Speed').rotation.z = 2.30 - 4.60 * clamp(Math.abs(s.speed) * 3.6 / dialEnd(shape.id), 0, 1)
    this.part('Tach').rotation.z = 2.30 - 4.60 * clamp(s.rpm / 7000, 0, 1)
    this.part('Stop').material.emissiveIntensity = s.braking ? 1.8 : s.lights ? .33 : .015
    this.part('Reverse').material.emissiveIntensity = s.reverse ? 1.6 : 0
    // The newer cars keep their running lights on through the day.
    const idle = shape === yugo || shape.id === 'octavia' ? .02 : .85
    this.part('Headlamps').material.emissiveIntensity = s.flashDark ? .02 : s.highBeam ? 11.7 : s.lights ? 4.05 : idle
    this.part('Dials').material.emissiveIntensity = s.lights ? .69 : shape === yugo ? .07 : .22
    const glow = body.parts.get('Ambient')
    if (glow) glow.material.emissiveIntensity = s.lights ? 1.5 : .28
  }

  /**
   * Deform the nearest body panels around a contact in car-local metres.
   * Evaluate the same displacement field on every material so the seals, paint,
   * lenses and lettering move together. Successive contacts accumulate to a cap.
   */
  dent(x: number, z: number, energy: number): void {
    if (!(energy > .026) || !Number.isFinite(x + z)) return
    const { body } = this
    body.cracks.impact(x,clamp(energy, 0, 1))
    body.surfaces ??= [...crumpleParts.flatMap(name => body.parts.get(name) ?? []), ...body.bolted].map(snapshot)
    body.hits.push([x,z,energy])
    if (body.hits.length > 48) body.hits.shift()
    this.press(body.surfaces,x,z,energy)
  }

  private press(surfaces: Snapshot[], x: number, z: number, energy: number) {
    const force = clamp(energy, 0, 1)
    // Contacts are measured from the middle of the axles, the panels from the seat.
    const { shape } = this, stock = shape === yugo
    const side = stock ? .758 : shape.half - .02
    const front = stock ? -1.745 : shape.nose + .05, back = stock ? 1.704 : shape.stern - .04
    const middle = stock ? 0 : (front + back) / 2, long = stock ? 1.7 : (back - front) / 2
    z += shape.shift - middle
    const f = clamp(.5 + 3.6 * (Math.abs(z) - Math.abs(x) - (long - .762)), 0, 1)
    const dx = Math.sign(x || 1) * Math.cos(f * Math.PI / 2)
    const dz = Math.sign(z || 1) * Math.sin(f * Math.PI / 2)
    x = clamp(x, -side, side)
    z = clamp(z + middle, front, back)
    const radius = .24 + .57 * force
    const depth = force * (.128 + .079 * f)
    for (const { part, positions } of surfaces) {
      const geo = part.geometry
      const out = geo.getAttribute('position')
      let dirty = false
      for (let i = 0; i < out.count; ++i) {
        const px = positions.getX(i), py = positions.getY(i), pz = positions.getZ(i)
        const a = px + part.position.x - x, b = pz + part.position.z - z
        const d2 = (a*a + b*b + .67 * (py+part.position.y-.545)**2) / (radius * radius)
        if (d2 >= 1) continue
        const worldY=py+part.position.y,worldX=px+part.position.x,worldZ=pz+part.position.z
        const fold = Math.sin(21 * worldY + 7 * worldZ + 4 * worldX) * Math.sin(11 * worldZ + 8 * worldX - 6 * worldY)
          * clamp((Math.abs(worldX) - .26) * 6 + (long - .15 - Math.abs(worldZ - middle)) * 4, 0, 1)
        const push = depth * (1-d2)**2
        const crumple = push * (1 + fold * .135)
        const lift = push * (fold * .13 + .20 * Math.tanh(7 * (worldY - .49)))
        out.setXYZ(i,
          px + clamp(out.getX(i) - px - dx * crumple, -.205, .205),
          py + clamp(out.getY(i) - py + lift, -.085, .099),
          pz + clamp(out.getZ(i) - pz - dz * crumple, -.312, .312))
        dirty = true
      }
      if (dirty) {
        out.needsUpdate = true
        whole(geo,()=>geo.computeVertexNormals())
        geo.computeBoundingSphere()
      }
    }
  }

  /** Fix a part from the shop to the panels, or take it off. It is bent as they are. */
  private bolt(part: Part, on: boolean) {
    const { body } = this
    if (on === body.bolted.has(part)) return
    if (on) {
      body.bolted.add(part)
      if (!body.surfaces) return
      const own = snapshot(part)
      body.surfaces.push(own)
      for (const [x,z,energy] of body.hits) this.press([own],x,z,energy)
    } else {
      body.bolted.delete(part)
      const i = body.surfaces?.findIndex(s => s.part === part) ?? -1
      if (i >= 0) restore(body.surfaces!.splice(i,1)[0])
    }
  }

  /** The last hit finishes the body on every side. Any way on from there repairs it. */
  writeOff(): void {
    const { shape } = this, wide = shape.half / yugo.half, long = (shape.stern - shape.nose) / 3.515
    for (const [x, z] of [[-.7, -1.7], [.7, -1.7], [0, -1.74], [-.75, -.2], [.75, .5], [.5, 1.7]]) this.dent(x * wide, z * long, 1)
  }
  repair(): void {
    const { body } = this
    body.cracks.repair()
    if (!body.surfaces) return
    body.surfaces.forEach(restore)
    body.surfaces = undefined
    body.hits = []
  }

  /** GPU storage for the render target remains lazy until the first capture. */
  private prepareMirror() {
    const target = new THREE.WebGLRenderTarget(mirrorWidth, mirrorHeight,{
      type:THREE.HalfFloatType,
      generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,stencilBuffer:false
    })
    target.texture.name='Yugo • rear view'
    target.texture.repeat.x = -1
    target.texture.offset.x = 1
    return { target, camera:new THREE.PerspectiveCamera(22, 3.52, .24, 1450), updated:-Infinity }
  }

  /** Keep all three mirrors in step. Let a wet-street pass go first when
   * the previous rear view is less than two extra frames old. */
  renderMirror(renderer: THREE.WebGLRenderer, scene: THREE.Scene, occupied=false): boolean {
    if (this.driver.visible || !this.root.visible) return false
    if (this.rearView.updated===-Infinity&&!renderer.extensions.has('EXT_color_buffer_float')
      &&!renderer.extensions.has('EXT_color_buffer_half_float')){
      this.rearView.target.texture.type=THREE.UnsignedByteType
    }
    const now = performance.now()
    if (now - this.rearView.updated < (this.light?1000:occupied?108:1000/12)) return false
    const { camera, target } = this.rearView
    this.rearView.updated = now
    if (this.light) {
      const before = renderer.getRenderTarget()
      dull.background = (scene.fog as THREE.FogExp2).color
      renderer.setRenderTarget(target)
      renderer.render(dull, camera)
      renderer.setRenderTarget(before)
      return false
    }
    camera.position.set(0,1.12,this.shape.stern-.18)
    this.root.localToWorld(camera.position)
    this.root.getWorldQuaternion(camera.quaternion)
    camera.rotateY(Math.PI)
    camera.rotateX(-.056)
    const previous = renderer.getRenderTarget()
    const automatic = renderer.shadowMap.autoUpdate
    const dirty = renderer.shadowMap.needsUpdate
    try {
      this.root.visible = false
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = false
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
    } finally {
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate = automatic
      renderer.shadowMap.needsUpdate = dirty
      this.root.visible = true
    }
    return true
  }

  dispose(): void {
    this.rearView.target.dispose()
    this.kit.dispose()
    this.body.dispose()
    for (const part of [this.driver, this.knees]) {
      part.geometry.dispose()
      part.material.dispose()
    }
    this.arms.dispose()
    this.receiver.dispose()
    this.trim.dispose()
  }
}

const loader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const garage = new Map<string, ReturnType<typeof binaryAsset>>()
/** The file of a car, fetched once. Every fitting changes its geometry, so each gets a fresh copy. */
function model(id: string) {
  let file = garage.get(id)
  if (!file) {
    file = binaryAsset(import.meta.env.BASE_URL + (id === 'yugo' ? 'yugo/yugo45.glb' : 'cars/' + id + '.glb'))
    garage.set(id, file)
    file.catch(() => garage.delete(id))
  }
  return file.then(data => loader().parseAsync(data, '')).then(gltf => gltf.scene)
}
/** Trades the car around the driver, one at a time. */
export class Garage {
  private turn = 0
  constructor(private car: Yugo) {}
  /** Forget any car that is still on its way. */
  stay(){this.turn++}
  /** True once this car is there. False if another was asked for meanwhile. */
  async bring(id: string) {
    const mine = ++this.turn, shape = shapeOf(id)
    if (this.car.shape === shape) return true
    const body = await model(shape.id)
    if (mine !== this.turn) return false
    this.car.mount(body, shape)
    return true
  }
}

export async function loadYugo(): Promise<Yugo> {
  const [scene,hands]=await Promise.all([model('yugo'),loadHands(),loadVehicleSurfaces()])
  return new Yugo(scene,hands)
}
