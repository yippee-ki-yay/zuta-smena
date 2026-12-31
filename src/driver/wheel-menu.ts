import type { Input } from '../input'
import { axes, buttons, Learn, type Control } from './wheel'
import './wheel.css'

const names = {...axes,...buttons}
const row = (key:string) => {
  const title = names[key as Control]
  return `<div class="wheel-row" data-control="${key}">
    <span>${title}</span>
    ${key in axes ? '<div class="wheel-track"><i></i></div><output>0%</output>' : ''}
    <button type="button" class="bind" aria-label="Bind ${title}">Bind</button>
    <button type="button" class="unbind" aria-label="Clear ${title}" title="Clear binding">×</button>
  </div>`
}

export class WheelMenu {
  private frame = 0
  private learn?: Learn
  private update:()=>void
  constructor(root:HTMLElement, private input:Input) {
    const {wheel,usb} = input
    root.innerHTML = `
      <div class="wheel-top"><label><input type="checkbox" id="wheel-on"> Racing wheel</label>
        <button class="subtle" id="wheel-usb">Connect USB</button></div>
      <div class="wheel-source"><select id="wheel-device" aria-label="Device to bind"></select>
        <button class="subtle" id="wheel-disconnect" hidden>Disconnect</button></div>
      <p role="status" id="wheel-status"></p>
      <div class="wheel-axes">${Object.keys(axes).map(row).join('')}</div>
      <details><summary>Buttons &amp; paddles</summary>
        <div class="wheel-buttons">${Object.keys(buttons).map(row).join('')}</div>
      </details>
      <details><summary>Steering &amp; feedback</summary>
        <label class="wheel-slider">Dead zone<input type="range" min="0" max="20" id="wheel-dead"><output></output></label>
        <label class="wheel-slider">Sensitivity<input type="range" min="50" max="200" step="5" id="wheel-sensitivity"><output></output></label>
        <label><input type="checkbox" id="wheel-direct"> Direct steering</label>
        <p>Use full steering lock at any speed. Turns are sharper and you control the countersteer.</p>
        <label><input type="checkbox" id="wheel-feedback"> Centering force</label>
        <p id="wheel-force-note"></p>
      </details>
      <details><summary>Connection help</summary>
        <p>Plug in the wheel, press a button and choose the device above. Bind one control at a time. For separate USB pedals, select their device before binding them. Check the bars before resuming. Release the throttle once to start driving.</p>
        <p>Choose Manual + clutch in Settings to use all three pedals. In Automatic, hold the brake after stopping to reverse.</p>
        <p>For direct USB access, use a desktop browser with WebHID on a secure page. Reconnect USB devices after reloading. Saved bindings stay in this browser.</p>
      </details>`
    const el = <T extends HTMLElement>(id:string)=>root.querySelector<T>('#wheel-'+id)!
    const check = (key:string)=>el<HTMLInputElement>(key)
    const select = el<HTMLSelectElement>('device')
    const connect = el<HTMLButtonElement>('usb')
    const status = el('status')
    const enabled = check('on'), feedback = check('feedback'), direct = check('direct')
    let preferred = wheel.bindings.steer?.id
    let signature = ''
    connect.hidden = !usb.available
    const disconnect = el<HTMLButtonElement>('disconnect')
    disconnect.onclick = ()=>{
      this.learn = undefined
      const d = usb.devices.get(select.value)
      if (d) usb.remove(d)
    }
    connect.onclick = async()=>{
      this.learn = undefined
      connect.disabled = true
      preferred = await usb.connect()
      signature = ''
      connect.disabled = false
    }
    select.onchange = ()=>{
      this.learn = undefined
      preferred = select.value
      usb.error = ''
    }
    enabled.onchange = ()=>{
      this.learn = undefined
      wheel.enabled = enabled.checked
      if (!wheel.enabled) usb.off()
      wheel.save()
    }
    direct.onchange = ()=>{wheel.direct=direct.checked;wheel.save()}
    feedback.onchange = ()=>{
      if (feedback.checked) usb.feedback = true
      else usb.off()
    }
    for (const key of ['dead','sensitivity'] as const) {
      const range = check(key)
      range.value = String(wheel[key])
      const sync = ()=>{
        wheel[key] = range.valueAsNumber
        range.nextElementSibling!.textContent = range.value+'%'
      }
      sync()
      range.oninput = sync
      range.onchange = ()=>wheel.save()
    }
    const rows = Array.from(root.querySelectorAll<HTMLElement>('.wheel-row'),r=>{
      const key = r.dataset.control as Control
      const bind = r.querySelector<HTMLButtonElement>('.bind')!
      const clear = r.querySelector<HTMLButtonElement>('.unbind')!
      const bar = r.querySelector('i'), output = r.querySelector('output')
      bind.onclick = ()=>{
        usb.error = ''
        const d = wheel.devices.get(select.value)
        this.learn = !d || (d.axes.length>0 && !d.axes.some(Number.isFinite)) || this.learn?.key===key ? undefined : new Learn(key,d)
      }
      clear.onclick = ()=>{
        this.learn = undefined
        if (key==='steer') usb.off()
        wheel.assign(key)
      }
      return ()=>{
        const b = wheel.bindings[key]
        const learning = this.learn?.key===key
        const d = b && wheel.devices.get(b.id)
        const label = learning ? 'Cancel' : !b ? 'Bind' : !d ? 'Offline' :
          (b.kind==='button'?'Btn ':'Axis ')+(b.index+1)
        if (bind.textContent!==label) bind.textContent = label
        const title = d?.name ?? b?.id ?? ''
        if (bind.title!==title) bind.title = title
        bind.disabled = !select.value
        clear.disabled = !b
        const value = wheel.value(key)
        r.classList.toggle('learning',learning)
        r.classList.toggle('pressed',!bar && value>.5)
        if (bar && output) {
          const percent = Math.round(value*100)
          const center = key==='steer'
          bar.style.width = Math.abs(percent)/(center?2:1)+'%'
          bar.style.left = (center ? 50+Math.min(percent,0)/2 : 0)+'%'
          if (output.textContent!==percent+'%') output.textContent = percent+'%'
        }
      }
    })
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const note = el('force-note')
    this.update = ()=>{
      const idList = JSON.stringify([...wheel.devices.keys()])
      if (signature!==idList) {
        signature = idList
        select.replaceChildren(...Array.from(wheel.devices,d=>new Option(d[1].name,d[0])))
        if (!select.length) select.add(new Option('No device detected',''))
        if (preferred && wheel.devices.has(preferred)) select.value = preferred
        select.disabled = !select.value
        if (this.learn?.device.id!==select.value) this.learn = undefined
      }
      const device = wheel.devices.get(select.value)
      const waiting = device && device.axes.length>0 && !device.axes.some(Number.isFinite)
      if (device && this.learn) {
        const b = this.learn.read(device)
        if (b) {
          if (this.learn.key==='steer') usb.off()
          wheel.assign(this.learn.key,b)
          this.learn = undefined
        }
      }
      disconnect.hidden = !usb.devices.has(select.value)
      enabled.checked = wheel.enabled
      direct.checked = wheel.direct
      const reduced = motion.matches
      const spring = usb.devices.get(wheel.bindings.steer?.id??'')?.spring
      feedback.disabled = !spring || !wheel.enabled || reduced
      feedback.checked = usb.feedback && !feedback.disabled
      const forceNote = reduced ? 'Off while reduced motion is enabled.' :
        spring ? 'Light spring force varies with speed and grip. F8 turns it off. Enable each session.' :
        'For compatible Logitech G27 or G29 wheels, connect USB and bind steering on the USB device.'
      if (note.textContent!==forceNote) note.textContent = forceNote
      const missing = Object.values(wheel.bindings).some(b=>!wheel.devices.has(b.id))
      const hint = usb.error || (this.learn ? names[this.learn.key]+' · '+this.learn.hint :
        !device ? 'Plug in a wheel and press a button to make it visible.' :
        waiting ? 'Move the wheel or a pedal, then return to center before binding.' :
        missing ? 'A saved device is offline. Reconnect it or rebind its controls.' :
        !wheel.saved ? 'Storage unavailable. Bindings will last for this session.' :
        'Center the wheel and release all pedals before binding. Changes save automatically.')
      if (status.textContent!==hint) status.textContent = hint
      for (const refresh of rows) refresh()
      this.frame = requestAnimationFrame(this.update)
    }
  }
  visible(on:boolean) {
    this.input.wheel.editing = on
    cancelAnimationFrame(this.frame)
    if (on) this.update()
    else this.learn = undefined
  }
}
