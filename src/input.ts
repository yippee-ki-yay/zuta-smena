import { clamp } from './geo'
import type { DriveInput, Gear, VehicleState } from './physics'
import { Wheel } from './driver/wheel'
import { WheelUSB } from './driver/wheel-hid'
import { ControllerFeedback } from './driver/rumble'

export type Action='home'|'fix'|'refuel'|'repair'|'station'|'restartShift'|'center'|'accept'|'skip'|'turnLeft'|'turnRight'|'hazard'|'console'|'free'|'restartTap'|'gearbox'|'upshift'|'downshift'|'starter'|'radio'|'power'|'tuneNext'|'tunePrev'|'pause'|'map'|'sound'|'camera'|'portrait'|'time'|'lights'|'fullscreen'|'hud'|'photo'|'cancel'|'shop'|'rakija'|'coffee'|'treat'|'beacon'|'fee'|'newYear'|'bets'
const commands:Record<string,Action>={
 KeyZ:'center',Enter:'accept',NumpadEnter:'accept',Backspace:'skip',Comma:'turnLeft',Period:'turnRight',Slash:'hazard',KeyY:'console',KeyG:'gearbox',KeyE:'upshift',KeyQ:'downshift',KeyI:'starter',KeyV:'radio',KeyK:'power',BracketRight:'tuneNext',BracketLeft:'tunePrev',
 Escape:'cancel',KeyP:'pause',KeyM:'map',KeyO:'sound',KeyC:'camera',KeyT:'time',KeyL:'lights',
 KeyU:'hud',KeyX:'photo',KeyR:'repair',KeyJ:'shop',Digit5:'rakija',Digit6:'coffee',Digit7:'treat',Digit8:'beacon',Digit9:'fee',
}
const used=new Set(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyA','KeyS','KeyD','KeyB','KeyH','KeyN','KeyF','Space','ShiftLeft','ShiftRight'])
// X fills the tank at a pump, and repairs the car with the left bumper held.
const buttonMap=new Map<number,Action>([[1,'camera'],[2,'refuel'],[3,'lights'],[8,'map'],[9,'pause'],[12,'upshift'],[13,'downshift'],[14,'tunePrev'],[15,'tuneNext'],[11,'starter']])
const analogue=(n:number)=>Math.sign(n)*clamp((Math.abs(n)-.124)/.876)
// A press is a click until the pointer has left this many pixels behind.
// Only then does it turn into a look, so a click never nudges the view
// and a look never presses a cab control. A fingertip wanders further.
export const lookSlop=(pointer:string)=>pointer==='mouse'?5:9

// A cross-origin game frame may be able to read the keyboard while the
// host's permissions policy blocks the Gamepad API entirely.
function gamepads() {
  try { return navigator.getGamepads?.() ?? [] }
  catch { return [] }
}

export class Input {
  readonly wheel=new Wheel()
  readonly usb=new WheelUSB()
  private focused=true
  private controller(pads=gamepads()){
    if(this.wheel.editing)return
    return pads.find(p=>p?.mapping==='standard'&&!this.wheel.uses('pad:'+p.id))
  }
  private devices(pads:ReturnType<typeof gamepads>){
    const wheel=this.wheel
    wheel.devices.clear()
    if(!wheel.editing&&!wheel.enabled)return
    for(const p of pads){
      if(!p||p.connected===false)continue
      const id='pad:'+p.id
      if(!wheel.devices.has(id))wheel.devices.set(id,{id,name:p.id,axes:p.axes,buttons:p.buttons})
    }
    for(const [id,d] of this.usb.devices)wheel.devices.set(id,d)
  }
  keys=new Set<string>()
  private touch=new Map<number,string>()
  private fingers=new Set<string>()
  private grabbing?:number
  private dragging=false
  private slop=0
  private mouse=false
  private ended=-Infinity
  private gamepad:boolean[]=[]
  private padFlash=false
  private padBoost=false
  private digitalSteer=true
  private usingPad=false
  private padLast=false
  private motor?:GamepadHapticActuator
  private feedback=new ControllerFeedback()
  private reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)')
  private pending=new Set<string>()
  private tapHorn=false
  private lastX=0
  private lastY=0
  constructor(
    private canvas:HTMLCanvasElement,
    private active:()=>boolean,
    private command:(type:Action)=>void,
    private orbit:(x:number,y:number,mouse?:boolean)=>void,
    private hold:(on:boolean)=>void,
    private unlock:()=>void,
    private release:()=>void,
    private chooseGear:(gear:Gear)=>void,
    private automatic:()=>boolean,
    private wheelMenu:()=>boolean=()=>false,
  ){
    window.addEventListener('keydown',ev=>{
      if(ev.code==='F8'&&this.usb.feedback){ev.preventDefault();this.usb.off();return}
      if(ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&(ev.code==='Enter'||ev.code==='NumpadEnter')){
        ev.preventDefault()
        if(!ev.repeat)this.command('fullscreen')
        return
      }
      if(ev.ctrlKey||ev.metaKey||ev.altKey)return
      this.padLast=false
      if((ev.code==='Enter'||ev.code==='NumpadEnter'||ev.code==='Backspace')&&(!this.active()||ev.target instanceof HTMLButtonElement&&ev.target.matches(':focus-visible')))return
      if((ev.target instanceof HTMLInputElement||ev.target instanceof HTMLSelectElement)&&ev.code!=='Escape')return
      if(ev.code==='Space'&&document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible')&&!this.active())return
      if(/^(Digit[0-4]|Minus|Backquote)$/.test(ev.code)&&this.active()){
        ev.preventDefault()
        if(!ev.repeat)this.chooseGear((ev.code.startsWith('Digit')?+ev.code.slice(-1):-1) as Gear)
        return
      }
      const action=ev.shiftKey&&ev.code==='KeyC'?'portrait':ev.shiftKey&&ev.code==='KeyM'?'bets':commands[ev.code]
      if(!action&&!used.has(ev.code))return
      if(this.active()||action)ev.preventDefault()
      if(ev.repeat)return
      this.unlock()
      if(action)this.command(action)
      else if(this.active()){
        if(ev.code==='KeyH')this.tapHorn=true
        if(used.has(ev.code))this.pending.add(ev.code)
        this.keys.add(ev.code)
      }
    })
    window.addEventListener('keyup',ev=>this.keys.delete(ev.code))
    window.addEventListener('blur',()=>{this.focused=false;this.clear()})
    window.addEventListener('focus',()=>{this.focused=true})
    window.addEventListener('pagehide',()=>this.usb.off())
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.clear()})
    // A browser takes a finger as permission for sound when it lifts, and a mouse when it presses.
    for(const type of ['pointerdown','pointerup','touchend','click'])window.addEventListener(type,()=>this.unlock(),{passive:true,capture:true})
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    // Some systems open the menu on release, and a right-button look can
    // end over the phone or the meter instead of the canvas.
    window.addEventListener('contextmenu',e=>{if(this.grabbing!==undefined||e.timeStamp-this.ended<300)e.preventDefault()},true)
    // A middle press would otherwise start the browser's own scrolling.
    canvas.addEventListener('mousedown',e=>{if(e.button===1)e.preventDefault()})
    // The pointer is a free cursor: it only turns the view while a button
    // or finger is down and has travelled past the click slop.
    canvas.addEventListener('pointerdown',ev=>{
      if(!this.active())return
      // A press that comes again, or no longer holds the canvas, had a
      // release that went unreported. It must not lock out the next one.
      if(this.grabbing===ev.pointerId||this.grabbing!==undefined&&!canvas.hasPointerCapture(this.grabbing))this.letGo()
      if(this.grabbing!==undefined)return
      this.grabbing=ev.pointerId
      this.lastX=ev.clientX;this.lastY=ev.clientY
      this.slop=lookSlop(ev.pointerType)
      this.mouse=ev.pointerType==='mouse'
      canvas.setPointerCapture(ev.pointerId)
    })
    canvas.addEventListener('pointermove',ev=>{
      if(this.grabbing!==ev.pointerId)return
      // A release outside the window can go unreported.
      if(!this.active()||ev.pointerType==='mouse'&&ev.buttons===0){this.letGo();return}
      if(this.dragging)this.orbit(ev.clientX-this.lastX,ev.clientY-this.lastY,this.mouse)
      else {
        if(Math.hypot(ev.clientX-this.lastX,ev.clientY-this.lastY)<=this.slop)return
        // Start from here, or the view would jump by the slop.
        this.dragging=true
        canvas.classList.add('panning')
        this.hold(true)
      }
      this.lastX=ev.clientX;this.lastY=ev.clientY
    })
    // A second finger lifting must not end the first one's look.
    const end=(ev:PointerEvent)=>{if(this.grabbing===ev.pointerId)this.letGo()}
    canvas.addEventListener('pointerup',end)
    canvas.addEventListener('pointercancel',end)
    canvas.addEventListener('lostpointercapture',end)
    const update=(ev:PointerEvent,on:boolean)=>{
      if(!on)this.touch.delete(ev.pointerId)
      else {
        const code=(ev.currentTarget as HTMLElement).dataset.hold!
        this.touch.set(ev.pointerId,code)
        this.pending.add(code)
      }
      this.fingers=new Set(this.touch.values())
      for(const btn of document.querySelectorAll<HTMLElement>('[data-hold]'))btn.classList.toggle('held',this.fingers.has(btn.dataset.hold!))
    }
    for(const b of document.querySelectorAll<HTMLElement>('[data-hold]')){
      b.addEventListener('contextmenu',e=>e.preventDefault())
      b.addEventListener('pointerdown',ev=>{
        if(!this.active())return
        ev.preventDefault();b.setPointerCapture(ev.pointerId)
        if(b.dataset.hold==='KeyH')this.tapHorn=true
        update(ev,true)
      })
      b.addEventListener('lostpointercapture',ev=>update(ev,false))
    }
  }
  /** The controller was used more recently than the keyboard. */
  get onPad(){return this.padLast&&!!this.controller()}
  get clutch(){
    return Number(this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')||this.fingers.has('ShiftLeft'))||
      Math.max(this.wheel.clutch,this.controller()?.buttons[4]?.value??0)
  }
  private letGo(){
    const id=this.grabbing
    if(id===undefined)return
    this.grabbing=undefined
    this.ended=performance.now()
    if(this.canvas.hasPointerCapture(id))this.canvas.releasePointerCapture(id)
    if(!this.dragging)return
    this.dragging=false
    this.canvas.classList.remove('panning')
    this.hold(false)
  }
  clear(){
    this.letGo()
    this.tapHorn=false
    this.wheel.reset()
    this.usb.stop()
    this.feedback.reset()
    this.motor=undefined
    this.digitalSteer=true
    this.usingPad=false
    this.padFlash=this.padBoost=false
    this.pending.clear()
    this.keys.clear();this.touch.clear();this.fingers.clear()
    this.release()
    document.querySelectorAll('[data-hold].held').forEach(b=>b.classList.remove('held'))
  }
  roadFeel(dt:number,s:VehicleState,driving=true){
    const steering=this.wheel.bindings.steer
    const wheelActive=driving&&this.wheel.enabled&&this.focused&&!this.reduceMotion.matches&&this.active()
    this.usb.step(wheelActive?steering?.id:undefined,dt,s)
    this.feedback.step(dt,s,!this.reduceMotion.matches?this.motor:undefined)
  }
  poll(dt:number,consumeDrive=true):DriveInput&{horn:boolean;lookBack:boolean;flash:boolean;nitro:boolean}{
    // A short steering or pedal tap can fall entirely between two frames.
    const k=(...codes:string[])=>+codes.some(code=>this.keys.has(code)||this.fingers.has(code)||this.pending.has(code))
    const pads=gamepads()
    this.devices(pads)
    const focused=this.focused&&!document.hidden
    const wheel=this.wheel.poll(this.active()&&focused,a=>{
      this.unlock();this.padLast=false;this.command(a)
    },focused&&this.wheelMenu())
    const pad=this.controller(pads)
    const value=(n:number)=>pad?.buttons[n]?.value??0
    if(pad){
      for(const [i,action] of buttonMap){
        const pressed=value(i)>.55
        if(pressed&&!this.gamepad[i]){
          this.unlock()
          this.padLast=true
          if(i===3&&value(4)<=.55)this.padFlash=this.active()
          else if(i===11&&value(7)>.1&&value(4)<=.55)this.padBoost=this.active()
          else this.command(i===3?'accept':i===2&&value(4)>.55?'repair':i===8&&value(4)>.55?'bets':action)
        }
        if(!pressed&&i===3)this.padFlash=false
        if(!pressed&&i===11)this.padBoost=false
        this.gamepad[i]=pressed
      }
      if(this.active()&&pad.axes.length>=4){
        const x=analogue(pad.axes[2]),y=analogue(pad.axes[3])
        if(x||y)this.orbit(x*dt*400,y*dt*300)
      }
    }else if(this.gamepad.length){this.gamepad.length=0;this.padFlash=this.padBoost=false}
    const keys=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')
    const stick=analogue(pad?.axes[0]??0)
    const steer=keys||stick?keys+stick:wheel.steer
    if(keys||stick||wheel.steer)this.digitalSteer=!!keys
    // Even a tap entirely between two rendered frames must sound the horn.
    const horn=wheel.horn||this.tapHorn||!!k('KeyH')||value(10)>.5
    this.tapHorn=false
    const stop=!!k('ShiftLeft','ShiftRight')&&this.automatic()
    const gas=k('KeyW','ArrowUp'),brake=k('KeyS','ArrowDown'),lever=k('Space')
    const nitro=wheel.nitro||!!k('KeyN')||this.padBoost,flash=wheel.flash||!!k('KeyF')||this.padFlash
    const lookBack=wheel.lookBack||!!k('KeyB')||value(5)>.5
    // Above 120 Hz the visible frame may be between physics steps. Keep
    // brief key and touch presses until the running gear can consume them.
    if(consumeDrive)this.pending.clear()
    const usingWheel=!!(wheel.steer||wheel.throttle||wheel.brake||wheel.handbrake)
    if(usingWheel)this.padLast=false
    if(!pad||keys||gas||brake||stop||lever||usingWheel)this.usingPad=false
    else if(stick||value(7)>.05||value(6)>.05||value(0)>.5)this.usingPad=this.padLast=true
    const steering=this.wheel.bindings.steer
    const wheelPad=usingWheel&&steering?pads.find(p=>p&&'pad:'+p.id===steering.id):undefined
    this.motor=(this.usingPad?pad:wheelPad)?.vibrationActuator
    return {
      throttle:Math.max(gas,value(7),wheel.throttle),
      brake:Math.max(brake,value(6),+stop,wheel.brake),
      brakeOnly:stop,clutch:this.automatic()?0:this.clutch,
      directSteer:!keys&&!stick&&focused&&this.wheel.enabled&&this.wheel.direct&&!!steering&&this.wheel.devices.has(steering.id),
      digitalSteer:this.digitalSteer,
      digitalPedals:!!brake||stop||!!gas&&!value(6),
      steer:clamp(steer,-1,1),
      handbrake:wheel.handbrake||!!lever||value(0)>.5,drift:true,
      horn,lookBack,flash,nitro
    }
  }
}
