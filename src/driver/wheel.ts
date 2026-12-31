import { clamp } from '../physics/powertrain'
import type { Action } from '../input'

export const axes = { steer: 'Steering', throttle: 'Throttle', brake: 'Brake', clutch: 'Clutch' }
export const buttons = {
  downshift: 'Shift down', upshift: 'Shift up', handbrake: 'Handbrake', horn: 'Horn',
  starter: 'Start engine', gearbox: 'Gearbox', camera: 'Camera', lookBack: 'Look back',
  accept: 'Take fare', skip: 'Skip fare', flash: 'Flash', lights: 'Lights', nitro: 'Nitro',
  turnLeft: 'Left signal', turnRight: 'Right signal', map: 'Map', pause: 'Pause',
}
type Axis = keyof typeof axes
type Button = keyof typeof buttons
export type Control = Axis | Button
export type Device = {
  id: string
  name: string
  axes: readonly number[]
  buttons: readonly {value: number}[]
}
type Binding = {
  id: string
  index: number
  kind: 'axis' | 'button'
  rest: number
  full: number
  left?: number
}
type Bindings = Partial<Record<Control, Binding>>
const actions = Object.keys(buttons) as Button[]
const controls = Object.keys({...axes, ...buttons}) as Control[]
const storageKey = 'bg45.wheel.v1'
const unit = (v: number) => Number.isFinite(v) && Math.abs(v) <= 1
function valid(key: Control, b: Binding) {
  if (!b || typeof b.id !== 'string' || !b.id || !Number.isInteger(b.index) || b.index < 0) return false
  if (b.kind === 'button') return key !== 'steer' && b.rest === 0 && b.full === 1
  if (b.kind !== 'axis' || !(key in axes) || !unit(b.rest) || !unit(b.full) || Math.abs(b.full-b.rest) < .2) return false
  return key !== 'steer' || (unit(b.left!) && (b.left!-b.rest)*Math.sign(b.full-b.rest) <= -.2)
}

export function travel(b: Binding, device: Device | undefined, dead: number) {
  if (!device) return 0
  const raw = b.kind === 'axis' ? device.axes[b.index] : device.buttons[b.index]?.value
  if (!unit(raw)) return 0
  const offset = raw - b.rest
  const right = offset / (b.full - b.rest)
  const left = b.left !== undefined && right < 0
  const amount = left ? offset / (b.left! - b.rest) : right
  return (left ? -1 : 1) * clamp((amount - dead) / (1 - dead))
}

/** Learn the orientation and travel from a complete stroke. Opposite halves
 * of a combined pedal can be assigned independently. */
export class Learn {
  private start: number[]
  private released: boolean[]
  private binding?: Binding
  hint: string
  constructor(readonly key: Control, readonly device: Device) {
    this.start = [...device.axes]
    this.released = device.buttons.map(b => b.value < .1)
    this.hint = key === 'steer' ? 'Turn fully right, then fully left and back to center.'
      : key in axes ? 'Press the pedal all the way down, then release it.' : 'Press a button or paddle.'
  }
  read(d: Device): Binding | undefined {
    const key = this.key
    if (!this.binding && key !== 'steer') {
      const index = d.buttons.findIndex((b,i) => {
        if (b.value < .1) this.released[i] = true
        return this.released[i] && b.value > .55
      })
      if (index >= 0) return {id:d.id,index,kind:'button',rest:0,full:1}
    }
    if (!(key in axes)) return
    if (!this.binding) {
      let movement = .2
      d.axes.forEach((v,index) => {
        const rest = this.start[index]
        if (unit(v) && Math.abs(v-rest) > movement) {
          movement = Math.abs(v-rest)
          this.binding = {id:d.id,index,kind:'axis',rest,full:v}
        }
      })
    }
    const b = this.binding
    if (!b) return
    const value = d.axes[b.index]
    if (!unit(value)) return
    const delta = value - b.rest
    const sign = Math.sign(b.full - b.rest)
    if (delta*sign > Math.abs(b.full-b.rest)) b.full = value
    if (key === 'steer') {
      if (-delta*sign > Math.max(.2,Math.abs((b.left ?? b.rest)-b.rest))) b.left = value
      this.hint = b.left === undefined ? 'Finish turning right, then turn fully left.' : 'Finish turning left, then return to center.'
      if (b.left === undefined) return
    }
    if (Math.abs(delta) < .06) return b
  }
}

export class Wheel {
  enabled = false
  dead = 2
  sensitivity = 100
  direct = false
  saved = true
  bindings: Bindings = {}
  devices = new Map<string, Device>()
  editing = false
  private previous = new Set<Button>()
  private ready = false
  private released = false
  clutch = 0

  constructor() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
      for (const k of controls) {
        const b = data.bindings?.[k]
        if (valid(k,b)) this.bindings[k] = b
      }
      this.enabled = data.enabled === true
      this.direct = data.direct === true
      if (Number.isInteger(data.dead)) this.dead = clamp(data.dead,0,20)
      if (Number.isInteger(data.sensitivity)) this.sensitivity = clamp(data.sensitivity,50,200)
    } catch { /* A private window may block storage. */ }
  }
  save() {
    const {enabled,bindings,dead,sensitivity,direct} = this
    this.reset()
    try {
      localStorage.setItem(storageKey,JSON.stringify({enabled,bindings,dead,sensitivity,direct}))
      this.saved = true
    } catch { this.saved = false }
  }
  assign(key: Control, b?: Binding) {
    if (!b) delete this.bindings[key]
    else {
      if (!valid(key,b)) return
      for (const k of controls) {
        const other = this.bindings[k]
        if (other?.id !== b.id || other.kind !== b.kind || other.index !== b.index) continue
        const shared = b.kind === 'axis' && k !== 'steer' && key !== 'steer'
          && (b.full-b.rest)*(other.full-other.rest) < 0 && Math.abs(b.rest-other.rest) < .12
        if (!shared) delete this.bindings[k]
      }
      this.bindings[key] = b
      this.enabled = true
    }
    this.save()
  }
  uses(id: string) {
    return this.enabled && Object.values(this.bindings).some(b => b.id === id)
  }
  value(key: Control) {
    const b = this.bindings[key]
    if (!b) return 0
    const v = travel(b,this.devices.get(b.id),key === 'steer' ? this.dead/100 : .025)
    return key === 'steer' ? Math.sign(v) * Math.pow(Math.abs(v),100/this.sensitivity) : v
  }
  reset() {
    this.ready = this.released = false
    this.clutch = 0
    this.previous.clear()
  }
  poll(active: boolean, command: (a: Action)=>void, menu=false) {
    const neutral = {steer:0, throttle:0, brake:0, horn:false, handbrake:false, flash:false, nitro:false, lookBack:false}
    if ((!active && !menu) || this.editing || !this.enabled) {
      if (this.ready) this.reset()
      return neutral
    }
    // On resume or hot-plug, wait for idle throttle. A missing wheel or
    // brake must never leave another USB device accelerating the car.
    const connected = (key: Axis) => {
      const b = this.bindings[key]
      if (!b) return true
      const d = this.devices.get(b.id)
      return !!d && unit(b.kind === 'axis' ? d.axes[b.index] : d.buttons[b.index]?.value)
    }
    const gas = this.value('throttle')
    if (!active || !connected('steer') || !connected('throttle') || !connected('brake')) this.released = false
    else if (!gas) this.released = true
    this.clutch = active ? this.value('clutch') : 0
    for (const key of actions) {
      if (!active && key!=='pause' && key!=='map') continue
      const pressed = this.value(key) > .5
      if (key === 'horn' || key === 'handbrake' || key === 'flash' || key === 'nitro' || key === 'lookBack') {
        neutral[key] = pressed
      } else if (pressed && this.ready && !this.previous.has(key)) {
        command(key)
        if (!this.ready) return neutral
      }
      if (pressed) this.previous.add(key)
      else this.previous.delete(key)
    }
    this.ready = true
    if (!active) return neutral
    return {...neutral,steer:this.value('steer'),throttle:this.released ? gas : 0,brake:this.value('brake')}
  }
}
