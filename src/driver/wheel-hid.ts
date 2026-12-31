import { clamp } from '../physics/powertrain'
import type { VehicleState } from '../physics'
import type { Device } from './wheel'

// Only the WebHID fields used by this adapter. Browser support is optional.
type Item = {
  reportSize: number; reportCount: number; logicalMinimum: number; logicalMaximum: number
  isConstant?: boolean; isArray?: boolean; isRelative?: boolean
  usages?: number[]; usageMinimum?: number
}
type Report = {reportId: number; items: Item[]}
type Collection = {usagePage:number; usage:number; inputReports:Report[]; outputReports:Report[]}
export interface Hardware extends EventTarget {
  vendorId:number; productId:number; productName:string; opened:boolean; collections:Collection[]
  open():Promise<void>
  close():Promise<void>
  sendReport(id:number, data:Uint8Array):Promise<void>
}
const filters = [{usagePage:1,usage:4},{usagePage:1,usage:5},{usagePage:1,usage:8},{usagePage:2,usage:2}]
interface HID extends EventTarget {
  requestDevice(options:{filters:typeof filters}):Promise<Hardware[]>
}
function browserHID() {
  try {
    // Reading navigator.hid itself reports a violation in restricted frames.
    if (typeof document === 'undefined' || !('hid' in navigator)) return
    const {featurePolicy} = document as Document & {featurePolicy?:{allowsFeature(name:string):boolean}}
    if (featurePolicy && !featurePolicy.allowsFeature('hid')) return
    return (navigator as Navigator & {hid?:HID}).hid
  }
  catch { return undefined }
}
const size = (r:Report) => r.items.reduce((n,i)=>n+i.reportCount*i.reportSize,0)

function bits(data:DataView, offset:number, count:number, signed:boolean) {
  let value = 0
  for(let j=0;j<count;j++) {
    const bit = offset+j
    value += ((data.getUint8(bit>>3) >> (bit&7)) & 1) * 2**j
  }
  return signed && value >= 2**(count-1) ? value - 2**count : value
}

/** Standard absolute axes in HID desktop/simulation collections. Ignore
 * vendor data and hat switches, preserving padding and bit offsets. */
export class USBWheel implements Device {
  id:string
  name:string
  axes:number[] = []
  buttons:{value:number}[] = []
  private reportBytes = 0
  get spring(){return !!this.reportBytes}
  private readers = new Map<number,(data:DataView)=>void>()
  constructor(readonly hardware:Hardware) {
    this.id = 'usb:'+hardware.vendorId+':'+hardware.productId
    this.name = 'USB · '+hardware.productName
    for (const c of hardware.collections) {
      if (!filters.some(f=>f.usagePage===c.usagePage && f.usage===c.usage)) continue
      for (const report of c.inputReports) {
        const fields:((data:DataView)=>void)[] = []
        let offset = 0
        for (const item of report.items) {
          const {reportSize:width,reportCount,logicalMinimum:min,logicalMaximum:max} = item
          const start = offset
          offset += width*reportCount
          if (item.isConstant || item.isArray || item.isRelative || width<1 || width>32 || max<=min || reportCount>256) continue
          for (let i=0;i<reportCount;i++) {
            const usage = item.usages?.[i] ?? item.usageMinimum ?? 0
            const page = usage>>>16, code = usage & 65535
            const at = start+i*width
            if (page===9) {
              const button = {value:0}
              this.buttons.push(button)
              fields.push(d=>{button.value = +!!bits(d,at,width,false)})
            } else if ((page===1 && code>=0x30 && code<=0x38) || (page===2 && code>=0xb0 && code<=0xc8)) {
              const index = this.axes.push(NaN)-1
              fields.push(d=>{
                const n = bits(d,at,width,min<0)
                this.axes[index] = n>=min && n<=max ? 2*(n-min)/(max-min)-1 : NaN
              })
            }
          }
        }
        if (fields.length) this.readers.set(report.reportId,d=>{
          if (d.byteLength*8>=offset) for (const read of fields) read(d)
        })
      }
      // The classic command occupies seven bytes. Some native wheels
      // (including the G29) advertise a padded 16-byte output report.
      if (hardware.vendorId===0x046d && [0xc24f,0xc29b].includes(hardware.productId)) {
        const report = c.outputReports.find(r=>r.reportId===0)
        if (report && [56,128].includes(size(report))) this.reportBytes = size(report)/8
      }
    }
  }
  async center(clip:number) {
    if (!this.spring || !this.hardware.opened) return
    const report = new Uint8Array(this.reportBytes)
    if (clip>0) report.set([0x11,1,127,128,0,0,clamp(clip,0,30)])
    else report[0] = 0x13
    await this.hardware.sendReport(0,report)
  }
  input = (event:Event) => {
    const e = event as Event & {reportId:number; data:DataView}
    this.readers.get(e.reportId)?.(e.data)
  }
}

export class WheelUSB {
  devices = new Map<string, USBWheel>()
  error = ''
  feedback = false
  private motor?: USBWheel
  private strength = 0
  private cooling = 0
  private writing = false
  private hid = browserHID()
  get available(){return !!this.hid}
  constructor() {
    this.hid?.addEventListener('disconnect',event=>{
      const hw = (event as Event & {device:Hardware}).device
      for (const d of this.devices.values()) if (d.hardware===hw) this.remove(d)
    })
  }
  async connect() {
    this.error = ''
    try {
      const [hw] = await this.hid!.requestDevice({filters})
      if (!hw) return
      const d = new USBWheel(hw)
      if (!d.axes.length && !d.buttons.length) {
        this.error = 'No readable controls. Try the regular device list.'
        return
      }
      if (!this.devices.has(d.id)) {
        await hw.open()
        hw.addEventListener('inputreport',d.input)
        this.devices.set(d.id,d)
      }
      return d.id
    } catch {
      this.error = 'USB unavailable. Check browser permissions or use the regular device list.'
    }
  }
  remove(d:USBWheel) {
    if (this.motor===d || d.spring) this.off()
    this.devices.delete(d.id)
    d.hardware.removeEventListener('inputreport',d.input)
    void d.hardware.close().catch(()=>{})
  }
  off() {
    this.feedback = false
    this.stop()
  }
  stop() {
    const wheel = this.motor
    this.motor = undefined
    this.strength = this.cooling = 0
    if (wheel) void wheel.center(0).catch(()=>{
      this.feedback = false
      this.error = 'Could not stop feedback. Disconnect the wheel.'
    })
  }
  // Logitech Force Feedback Protocol v1.6, tables 25–27. A symmetric
  // spring in slot 1, never constant torque. Clip at 12% even at full lock.
  step(id:string|undefined,dt:number,s:Pick<VehicleState,'speed'|'skids'>) {
    const d = id && this.devices.get(id)
    if (!this.feedback || !d || !d.spring || !d.hardware.opened || !Number.isFinite(d.axes[0])) {
      this.stop()
      return
    }
    if (this.motor && this.motor!==d) this.stop()
    this.cooling -= dt
    if (this.cooling>0 || this.writing) return
    const grip = 1-.75*clamp(Math.max(s.skids[0],s.skids[1]))
    const clip = Math.round((6+24*clamp(Math.abs(s.speed)/17))*grip)
    if (!Number.isFinite(clip) || this.strength===clip) return
    this.motor = d
    this.strength = clip
    this.cooling = .08
    this.writing = true
    void d.center(clip)
      .catch(()=>{
        this.error = 'Force feedback unavailable. Driving controls still work.'
        this.off()
      }).finally(()=>{this.writing=false})
  }
}
