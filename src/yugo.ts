import * as THREE from 'three'
import {binaryAsset} from './transport'
import {Exhaust} from './driver/exhaust'
import {Windscreen} from './driver/windscreen'
import {dressCabin,ConsoleLamp} from './driver/interior'
import {dressCoachwork,instrumentGlass} from './driver/coachwork'
import {fitDemister} from './driver/demister'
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
import {gloves} from './driver/anatomy'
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
  /** Seen from inside with nobody at the wheel. From the driver's own eyes
   * there are only arms and knees, which look severed from anywhere else. */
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
const crumpleParts = ['Lacquer', 'Rubber', 'Cabin', 'Chrome', 'Glass', 'Mirrors', 'Headlamps', 'Stop', 'Reverse', 'SignalL', 'SignalR',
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

/** A single full-resolution player car with hinged wheels, working dials and lamps. */
export class Yugo {
  private exhaust: Exhaust
  readonly root: THREE.Group
  readonly cockpit = new THREE.Vector3(-.344, 1.105, .232)
  private readonly parts = new Map<string, Part>()
  private readonly wheels: Part[]
  private readonly steering: Part
  private readonly hornPad: Part
  private readonly passengerDoor:Part[]
  private readonly taxiLamp?:Part
  private readonly rain: RainGlass
  private readonly driverWindow:DriverWindow
  private readonly cracks:Windscreen
  private readonly removeDemister:()=>void
  private readonly lever: Part
  private readonly tuner: Part
  private readonly receiver: THREE.CanvasTexture
  readonly switches:Switchgear
  readonly arms:Driver
  private readonly mask:PlateMask
  private readonly instruments:Instruments
  private readonly speed: Part
  private readonly tach: Part
  private readonly driver: Part
  private readonly knees: Part
  private readonly stop: THREE.MeshStandardMaterial
  private readonly trim:THREE.Texture
  private readonly head: THREE.MeshStandardMaterial
  private readonly reverse: THREE.MeshStandardMaterial
  private readonly gauges: THREE.MeshStandardMaterial
  private surfaces?: Snapshot[]
  /** Hits the body still shows, for a part that is bolted on later. */
  private hits:[number,number,number][]=[]
  private readonly bolted=new Set<Part>()
  readonly kit:Kit
  /** Height of the body above stock, on other springs. */
  ride=0
  private readonly sash={value:1}
  windowFraction=0
  private readonly rearView: {
    target: THREE.WebGLRenderTarget
    camera: THREE.PerspectiveCamera
    panels: THREE.Mesh<THREE.ShapeGeometry, THREE.MeshBasicMaterial>[]
    updated: number
  }
  private readonly contact: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>

  constructor(model: THREE.Group,hands:DriverAssets) {
    this.root = model
    this.root.name = 'Yugo 45'
    this.root.userData.motionRoot=true
    model.traverse(node => {
      if (!(node instanceof THREE.Mesh)) return
      const part = node as Part
      this.parts.set(part.name, part)
      part.castShadow = !['Seatcloth','Glass','Cabin','DoorGlass','DoorCabin','Steering','Speed','Tach','Dials','Mirrors'].includes(part.name)
      part.receiveShadow = true
    })
    const lip = Object.keys(lipPiece).map(name => cutLip(this.part(name)))
    for (const piece of lip) {
      this.parts.set(piece.name, piece)
      model.add(piece)
    }
    const lamp=new ConsoleLamp()
    this.trim=dressCabin(model,lamp)
    const shadow = roadShadow()
    this.contact = new THREE.Mesh(shadow.geometry, shadow.material)
    this.contact.name = 'Underbody'
    this.contact.scale.set(2.4, 1, 4.3)
    model.add(this.contact)
    this.wheels = ['FL', 'FR', 'RL', 'RR'].map(corner => this.part('Wheel' + corner))
    this.steering = this.part('Steering')
    this.hornPad = this.part('HornPad')
    this.hornPad.castShadow = false
    this.passengerDoor = ['DoorLacquer','DoorCabin','DoorChrome','DoorRubber','DoorGlass','DoorMirrors'].map(k=>this.part(k))
    this.rearView=this.prepareMirror()
    this.taxiLamp=this.parts.get('TaxiLamp')
    if(this.taxiLamp)this.taxiLamp.material.emissive.setHex(0xffca76)
    this.door(0)
    this.forHire(true)
    this.driver = this.part('Driver')
    this.knees = this.part('Knees')
    this.removeDemister=fitDemister(this.part('Rubber'),this.part('Glass'))
    this.cracks=new Windscreen(model,this.part('Glass'))
    this.rain = new RainGlass(this.part('Glass'),this.part('DoorGlass'),[0,1,2].map(i=>this.part('Wiper'+i)),this.sash)
    this.lever = this.part('Gearstick')
    this.tuner = this.part('Tuning')
    this.mask=new PlateMask(this.root)
    this.switches=new Switchgear(this.root)
    this.arms=new Driver(this.root,hands,this.lever,this.tuner,this.part('Volume'),this.switches,lamp,this.driver)
    const face = document.createElement('canvas')
    face.width = 384
    face.height = 48
    this.receiver = new THREE.CanvasTexture(face)
    this.receiver.colorSpace = THREE.SRGBColorSpace
    this.receiver.anisotropy = 4
    const lcd = new THREE.Mesh(new THREE.PlaneGeometry(.097,.012),instrumentGlass(this.receiver))
    lcd.position.set(0,.462,-.3666)
    lcd.name = 'Radio dial'
    this.root.add(lcd)
    this.radio('',0)
    this.instruments=new Instruments(model)
    this.speed = this.part('Speed')
    this.tach = this.part('Tach')
    this.stop = this.part('Stop').material
    this.stop.emissive.setHex(0xff1004)
    this.head = this.part('Headlamps').material
    this.head.emissive.setHex(0xffe6b1)
    this.reverse = this.part('Reverse').material
    this.reverse.emissive.setHex(0xfff5e7)
    this.gauges = this.part('Dials').material
    this.gauges.emissive.setHex(0xffb66b)
    for (const needle of [this.speed, this.tach]) {
      needle.material.emissive.setHex(0xff3615)
      needle.material.emissiveIntensity = .31
    }
    const windows = this.part('Glass').material
    windows.transparent = true
    windows.depthWrite = false
    const doorGlass=this.part('DoorGlass').material
    doorGlass.copy(windows)
    // The glass follows a curved triangular aperture. Clip it along the
    // top of the moving pane without pushing it through the door trim.
    doorGlass.onBeforeCompile=program=>{
      program.uniforms.uTopOfPane=this.sash
      program.vertexShader='varying float vPaneH; varying float vPaneZ;\n'+program.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\nvPaneH=position.y; vPaneZ=position.z;')
      program.fragmentShader='uniform float uTopOfPane; varying float vPaneH; varying float vPaneZ;\n'+program.fragmentShader
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (vPaneZ>.303&&vPaneH>uTopOfPane) discard;')
        .replace('#include <opaque_fragment>',`float edge=step(.303,vPaneZ)*(1.0-smoothstep(.0002,.0032,uTopOfPane-vPaneH));
          outgoingLight+=vec3(.16,.22,.23)*edge;
          diffuseColor.a=mix(diffuseColor.a,.84,edge);
          #include <opaque_fragment>`)
    }
    dressCoachwork(this.parts.values())
    this.exhaust=new Exhaust(this.root)
    this.driverWindow=new DriverWindow(this.root)
    const car=this
    this.kit=new Kit({root:this.root,wheels:this.wheels,lever:this.lever,contact:this.contact,lip,
      bolt:(mesh,on)=>this.bolt(mesh,on),paint:colour=>this.paint(colour),gloves:on=>{gloves.value=on?1:0},smokes:on=>this.arms.smokes(on),
      get ride(){return car.ride},set ride(metres){car.ride=metres}})
    // The dial owns its own instrument finish. Track it for disposal only
    // after applying the shared finishes to the imported model.
    this.parts.set(lcd.name,lcd)
    this.update({ roll:0, steer:0, travel:[0,0,0,0], speed:0, rpm:880,
      braking:false, reverse:false, lights:false, cockpit:false })
  }

  private part(name: string): Part {
    const mesh = this.parts.get(name)
    if (!mesh) throw new Error('Yugo asset is missing ' + name)
    return mesh
  }

  get wiperPosition(){return this.rain.phase}
  shiftKnob(out:THREE.Vector3){
    return out.set(0,.13,.041).applyQuaternion(this.lever.quaternion).add(this.lever.position)
  }
  paint(hex: string): void {
    for(const name of ['Lacquer','DoorLacquer'])this.part(name).material.color.set(hex)
  }

  passengerWindow(target:number,dt:number){
    const delta=clamp(target,0,1)-this.windowFraction
    if(Math.abs(delta)<.00001)return
    this.windowFraction+=clamp(delta,-dt*1.59,dt*2.74)
    this.sash.value=.691-.415*this.windowFraction
  }
  door(fraction:number){
    const theta=1.04*clamp(fraction,0,1)
    for(const part of this.passengerDoor)part.rotation.y=theta
    const panel=this.rearView.panels[2]
    if(panel){
      panel.position.set(.865,.945,-.494)
      panel.rotation.set(0,-.28,0)
      panel.translateZ(.042)
      const hinge=this.passengerDoor[0]
      panel.position.sub(hinge.position).applyQuaternion(hinge.quaternion).add(hinge.position)
      panel.quaternion.premultiply(hinge.quaternion)
    }
  }
  /** The sign is lit while the taxi is free. */
  forHire(free:boolean,night=0){
    if(this.taxiLamp)this.taxiLamp.material.emissiveIntensity=signGlow(free,night)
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
  }

  update(s: YugoState): void {
    vehicleRain.value=s.wet??0
    this.cracks.update(s.damage??0,!!s.night)
    this.rain.update(s.dt||0,s.rain??0,!!s.night,Math.abs(s.speed),s.cockpit)
    this.arms.update(s, cockpitWheel(s.steer))
    this.driverWindow.update(this.arms.smoking.window)
    this.mask.update(s.dt||0,s.speed,s.steer,s.cockpit)
    const turn = Math.tan(s.steer)
    for (let i = 0; i < 4; i++) {
      const wheel = this.wheels[i]
      const left = !(i & 1)
      // Inner wheel traces the smaller radius. Rotate mirrored wheels oppositely.
      const angle = i < 2 ? Math.atan2(2.15 * turn, 2.15 - wheel.position.x * turn) : 0
      wheel.position.y = .275 + s.travel[i] - this.ride
      const spin = s.wheelRoll?.[i] ?? s.roll
      wheel.rotation.set(left ? spin : -spin, (left ? Math.PI : 0) - angle, 0, 'YXZ')
    }
    const [fl, fr, rl, rr] = s.travel
    // Follow the four tyre contact points through braking dive and body roll.
    this.contact.position.y = .026 + .25 * (fl+fr+rl+rr) - this.ride
    this.contact.rotation.set((fl+fr-rl-rr)/4.3, 0, (fr+rr-fl-rl)/2.64, 'YXZ')
    this.contact.visible = !s.cockpit && (s.grounded ?? Math.max(fl,fr,rl,rr) > -.097)
    this.exhaust.update(s,this.contact)
    this.kit.update(s)
    this.driver.visible = !s.cockpit
    this.arms.figure.visible = this.knees.visible = !(s.cockpit && s.vacant)
    for (const panel of this.rearView.panels) panel.visible = s.cockpit
    this.steering.quaternion.setFromAxisAngle(column, this.arms.columnAngle)
    this.hornPad.quaternion.copy(this.steering.quaternion)
    this.hornPad.position.copy(this.steering.position).addScaledVector(column,-.0056*this.arms.hornTravel)
    this.instruments.update(s)
    this.speed.rotation.z = 2.30 - 4.60 * clamp(Math.abs(s.speed) * 3.6 / 160, 0, 1)
    this.tach.rotation.z = 2.30 - 4.60 * clamp(s.rpm / 7000, 0, 1)
    this.stop.emissiveIntensity = s.braking ? 1.8 : s.lights ? .33 : .015
    this.reverse.emissiveIntensity = s.reverse ? 1.6 : 0
    this.head.emissiveIntensity = s.flashDark ? .02 : s.highBeam ? 11.7 : s.lights ? 4.05 : .02
    this.gauges.emissiveIntensity = s.lights ? .69 : .07
  }

  /**
   * Deform the nearest body panels around a contact in car-local metres.
   * Evaluate the same displacement field on every material so the seals, paint,
   * lenses and lettering move together. Successive contacts accumulate to a cap.
   */
  dent(x: number, z: number, energy: number): void {
    if (!(energy > .026) || !Number.isFinite(x + z)) return
    this.cracks.impact(x,clamp(energy, 0, 1))
    this.surfaces ??= [...crumpleParts.map(name => this.part(name)), ...this.bolted].map(snapshot)
    this.hits.push([x,z,energy])
    if (this.hits.length > 48) this.hits.shift()
    this.press(this.surfaces,x,z,energy)
  }

  private press(surfaces: Snapshot[], x: number, z: number, energy: number) {
    const force = clamp(energy, 0, 1)
    const f = clamp(.5 + 3.6 * (Math.abs(z) - Math.abs(x) - .938), 0, 1)
    const dx = Math.sign(x || 1) * Math.cos(f * Math.PI / 2)
    const dz = Math.sign(z || 1) * Math.sin(f * Math.PI / 2)
    x = clamp(x, -.758, .758)
    z = clamp(z, -1.745, 1.704)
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
          * clamp((Math.abs(worldX) - .26) * 6 + (1.55 - Math.abs(worldZ)) * 4, 0, 1)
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
        geo.computeVertexNormals()
        geo.computeBoundingSphere()
      }
    }
  }

  /** Fix a part from the shop to the panels, or take it off. It is bent as they are. */
  private bolt(part: Part, on: boolean) {
    if (on === this.bolted.has(part)) return
    if (on) {
      this.bolted.add(part)
      if (!this.surfaces) return
      const own = snapshot(part)
      this.surfaces.push(own)
      for (const [x,z,energy] of this.hits) this.press([own],x,z,energy)
    } else {
      this.bolted.delete(part)
      const i = this.surfaces?.findIndex(s => s.part === part) ?? -1
      if (i >= 0) restore(this.surfaces!.splice(i,1)[0])
    }
  }

  /** The last hit finishes the body on every side. A new shift repairs it. */
  writeOff(): void {
    for (const [x, z] of [[-.7, -1.7], [.7, -1.7], [0, -1.74], [-.75, -.2], [.75, .5], [.5, 1.7]]) this.dent(x, z, 1)
  }
  repair(): void {
    this.cracks.repair()
    if (!this.surfaces) return
    this.surfaces.forEach(restore)
    this.surfaces = undefined
    this.hits = []
  }

  /** Attach all three panels before the first world-surface preparation.
   * GPU storage for the render target remains lazy until the first capture. */
  private prepareMirror() {
    const target = new THREE.WebGLRenderTarget(512, 146,{
      type:THREE.HalfFloatType,
      generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,stencilBuffer:false
    })
    target.texture.name='Yugo • rear view'
    target.texture.repeat.x = -1
    target.texture.offset.x = 1
    const camera = new THREE.PerspectiveCamera(22, 3.52, .24, 1450)
    // A single rear-facing pass feeds the centre pane and both door mirrors.
    const panels = [0,-1,1].map(side => {
      const w = side ? .065 : .093, h = side ? .038 : .026, r = .006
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
      const panel = new THREE.Mesh(geo,
        new THREE.MeshBasicMaterial({ map:target.texture, color:0xe1ecf4, fog:false }))
      if(side){
        panel.rotation.y = -side*.28
        panel.position.set(side*.865,.945,-.494)
        panel.translateZ(.042)
      }else{
        panel.rotation.set(.105,-.214,0,'YXZ')
        panel.position.set(0,1.205,-.308)
        panel.translateZ(.017)
      }
      panel.name = 'RearView'+side
      this.root.add(panel)
      return panel
    })
    return { target, camera, panels, updated:-Infinity }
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
    if (now - this.rearView.updated < (occupied?108:1000/12)) return false
    const { camera, target } = this.rearView
    this.rearView.updated = now
    camera.position.set(0,1.12,1.55)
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
    for (const panel of this.rearView.panels) {
      panel.material.dispose()
      panel.geometry.dispose()
    }
    for (const mesh of this.parts.values()) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.kit.dispose()
    this.instruments.dispose()
    this.mask.dispose()
    this.arms.dispose()
    this.driverWindow.dispose()
    this.rain.dispose()
    this.cracks.dispose()
    this.removeDemister()
    this.receiver.dispose()
    this.trim.dispose()
    this.contact.geometry.dispose()
    this.contact.material.map?.dispose()
    this.contact.material.dispose()
    this.parts.clear()
  }
}

export async function loadYugo(): Promise<Yugo> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [{scene},hands]=await Promise.all([
    binaryAsset(import.meta.env.BASE_URL+'yugo/yugo45.glb').then(data=>loader.parseAsync(data,import.meta.env.BASE_URL+'yugo/')),loadHands(),
    loadVehicleSurfaces()
  ])
  return new Yugo(scene,hands)
}
