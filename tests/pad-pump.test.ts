import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Input,type Action} from '../src/input'

// A standard controller with just the buttons under test.
function rig(){
  const win=Object.assign(new EventTarget(),{matchMedia:()=>({matches:false}),setTimeout:()=>0})
  const doc=Object.assign(new EventTarget(),{hidden:false,activeElement:null,querySelectorAll:()=>[],createElement:()=>({style:{}}),getElementById:()=>({append(){}})})
  const canvas=Object.assign(new EventTarget(),{classList:{add(){},remove(){},contains:()=>false},hasPointerCapture:()=>false,releasePointerCapture(){},setPointerCapture(){},clientWidth:1440,clientHeight:900})
  const buttons=Array.from({length:17},()=>({value:0}))
  const pad={mapping:'standard',buttons,axes:[0,0,0,0]}
  let plugged=true
  const old=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  // The key handler asks what kind of element has the focus.
  class Element {}
  Object.assign(globalThis,{window:win,document:doc,innerWidth:1440,HTMLInputElement:Element,HTMLSelectElement:Element,HTMLButtonElement:Element})
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>plugged?[pad]:[]}})
  const commands:Action[]=[]
  const input=new Input(canvas as unknown as HTMLCanvasElement,()=>true,a=>commands.push(a),()=>{},()=>{},()=>{},()=>{},()=>{},()=>true)
  return {
    input,commands,win,
    press(...held:number[]){
      for(const [i,b] of buttons.entries())b.value=+held.includes(i)
      return input.poll(1/60)
    },
    unplug(){plugged=false},
    restore(){
      if(old)Object.defineProperty(globalThis,'navigator',old)
      else Reflect.deleteProperty(globalThis,'navigator')
    },
  }
}
test('X fills the tank, the left bumper with X repairs, and Y still flashes',()=>{
  const r=rig()
  try{
    assert.equal(r.input.onPad,false)
    r.press(2)
    assert.deepEqual(r.commands,['refuel'])
    assert.equal(r.input.onPad,true)
    // Holding the button does not repeat the purchase.
    r.press(2);r.press(2)
    assert.deepEqual(r.commands,['refuel'])
    r.press();r.press(4);r.press(4,2)
    assert.deepEqual(r.commands,['refuel','repair'])
    r.press();r.press(2)
    assert.deepEqual(r.commands,['refuel','repair','refuel'])
    // Y alone is the headlight flasher and with the bumper it takes the fare.
    r.press()
    assert.equal(r.press(3).flash,true)
    r.press();r.press(4,3)
    assert.deepEqual(r.commands.slice(3),['accept'])
    // The panel goes back to key names once the keyboard is used, or the pad is gone.
    r.win.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW',preventDefault(){}}))
    assert.equal(r.input.onPad,false)
    r.press();r.press(2)
    assert.equal(r.input.onPad,true)
    r.unplug()
    assert.equal(r.input.onPad,false)
  }finally{r.restore()}
})
