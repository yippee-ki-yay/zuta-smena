import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {Input,lookSlop,type Action} from '../src/input'
import {CabinInput} from '../src/driver/interact'
import {View} from '../src/view'

// The real classes run against just enough of a page to deliver pointer events.
class Classes {
  private names=new Set<string>()
  add(n:string){this.names.add(n)}
  remove(n:string){this.names.delete(n)}
  contains(n:string){return this.names.has(n)}
}
class Canvas extends EventTarget {
  classList=new Classes()
  captured=new Set<number>()
  clientWidth=1440
  clientHeight=900
  private lost:number[]=[]
  setPointerCapture(id:number){this.captured.add(id)}
  hasPointerCapture(id:number){return this.captured.has(id)}
  releasePointerCapture(id:number){if(this.captured.delete(id))this.lost.push(id)}
  // A browser reports a released capture with the pointer's next event, not at once.
  settle(){for(const id of this.lost.splice(0))this.dispatchEvent(Object.assign(new Event('lostpointercapture'),{pointerId:id}))}
  getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}}
}
function page(){
  const hint={id:'',hidden:false,textContent:'',offsetWidth:120,style:{left:'',top:''}}
  const win=Object.assign(new EventTarget(),{matchMedia:()=>({matches:false}),setTimeout:()=>0})
  const doc=Object.assign(new EventTarget(),{
    hidden:false,activeElement:null,
    querySelectorAll:()=>[],createElement:()=>hint,getElementById:()=>({append(){}}),
  })
  Object.assign(globalThis,{window:win,document:doc,innerWidth:1440})
  return {win,doc,hint}
}

type Pointer={id?:number,type?:string,button?:number,buttons?:number}
type Wiring={turn?:(x:number,y:number,mouse?:boolean)=>void,hold?:(on:boolean)=>void,release?:()=>void}
function rig(wiring:Wiring={}){
  const {win,doc,hint}=page()
  const canvas=new Canvas()
  const turns:number[][]=[],kinds:(boolean|undefined)[]=[],holds:boolean[]=[],commands:Action[]=[]
  let live=true
  const input=new Input(canvas as unknown as HTMLCanvasElement,()=>live,a=>commands.push(a),
    (x,y,mouse)=>{turns.push([x,y]);kinds.push(mouse);wiring.turn?.(x,y,mouse)},
    on=>{holds.push(on);wiring.hold?.(on)},()=>{},()=>wiring.release?.(),()=>{},()=>true)
  const send=(name:string,x:number,y:number,{id=1,type='mouse',button=0,buttons=1}:Pointer={})=>{
    canvas.settle()
    canvas.dispatchEvent(Object.assign(new Event(name,{cancelable:true}),{pointerId:id,pointerType:type,clientX:x,clientY:y,button,buttons}))
    // The press no longer holds the canvas once it is over.
    if(name==='pointerup'||name==='pointercancel'){canvas.releasePointerCapture(id);canvas.settle()}
  }
  const turned=()=>turns.reduce((sum,[x,y])=>[sum[0]+x,sum[1]+y],[0,0])
  return {
    win,doc,hint,canvas,input,turns,kinds,holds,commands,send,turned,wiring,
    activate(on:boolean){live=on},
    panning:()=>canvas.classList.contains('panning'),
  }
}

test('moving the pointer with no button down never turns the view',()=>{
  const {send,turns,holds,panning,canvas,win}=rig()
  for(let x=0;x<=1440;x+=90)send('pointermove',x,450-x*.3,{buttons:0})
  win.dispatchEvent(Object.assign(new Event('pointerout'),{pointerType:'mouse',relatedTarget:null}))
  assert.deepEqual(turns,[])
  assert.deepEqual(holds,[])
  assert.equal(panning(),false)
  assert.equal(canvas.captured.size,0)
})

test('a press that stays inside the slop is a click and leaves the view alone',()=>{
  const {send,turns,holds,panning,canvas}=rig()
  send('pointerdown',600,400)
  assert.ok(canvas.captured.has(1))
  send('pointerup',600,400,{buttons:0})
  send('pointerdown',600,400)
  // A hand never holds a button perfectly still.
  for(const [x,y] of [[601,401],[603,400],[600,397],[603,404],[598,402],[600,400]])send('pointermove',x,y)
  assert.equal(panning(),false)
  send('pointerup',602,401,{buttons:0})
  assert.deepEqual(turns,[])
  assert.deepEqual(holds,[])
  assert.equal(canvas.captured.size,0)
})

test('a drag turns the view by the travel past the slop, without a jump',()=>{
  const {send,turns,holds,turned,panning}=rig()
  send('pointerdown',600,400)
  send('pointermove',602,400)
  send('pointermove',605,400)
  assert.deepEqual([turns.length,panning()],[0,false])
  send('pointermove',606,400)
  // Leaving the slop starts the look where the pointer now is.
  assert.deepEqual([turns.length,panning()],[0,true])
  assert.deepEqual(holds,[true])
  send('pointermove',607,400)
  assert.deepEqual(turns,[[1,0]])
  send('pointermove',620,409)
  send('pointermove',640,391)
  assert.deepEqual(turned(),[34,-9])
  // A hand resting on the button is still looking.
  assert.deepEqual(holds,[true])
  // Coming back near the press point does not turn it into a click again.
  send('pointermove',601,400)
  assert.deepEqual(turned(),[-5,0])
  send('pointerup',601,400,{buttons:0})
  assert.deepEqual(holds,[true,false])
  assert.equal(panning(),false)
})

test('the right and middle buttons and a finger all look',()=>{
  for(const [button,buttons] of [[2,2],[1,4]]){
    const {send,turned,kinds,panning}=rig()
    send('pointerdown',300,300,{button,buttons})
    send('pointermove',300,280,{button:-1,buttons})
    send('pointermove',250,280,{button:-1,buttons})
    assert.deepEqual(turned(),[-50,0])
    assert.deepEqual(kinds,[true])
    assert.ok(panning())
    send('pointerup',250,280,{button,buttons:0})
    assert.equal(panning(),false)
  }
  assert.ok(lookSlop('touch')>lookSlop('mouse'))
  assert.equal(lookSlop('pen'),lookSlop('touch'))
  const {send,turns,turned,kinds}=rig(),finger={id:7,type:'touch'}
  send('pointerdown',200,500,finger)
  send('pointermove',207,505,finger)
  assert.deepEqual(turns,[])
  send('pointermove',210,500,finger)
  send('pointermove',260,520,finger)
  assert.deepEqual(turned(),[50,20])
  // The view is told which is which: only a mouse turns it the way it travels.
  assert.deepEqual(kinds,[false])
})

test('a look ends with the press, however the press ends',()=>{
  for(const ending of ['pointerup','pointercancel','lostpointercapture']){
    const {send,turns,holds,panning,canvas}=rig()
    send('pointerdown',500,500)
    send('pointermove',540,500)
    send('pointermove',560,500)
    send(ending,560,500,{buttons:0})
    const before=turns.length
    send('pointermove',700,300,{buttons:0})
    send('pointermove',900,300)
    assert.equal(turns.length,before,ending)
    assert.deepEqual(holds,[true,false],ending)
    assert.equal(panning(),false,ending)
    assert.equal(canvas.captured.size,0,ending)
  }
  // The button came up somewhere that never reported it.
  const {send,turns,holds,panning}=rig()
  send('pointerdown',500,500)
  send('pointermove',540,500)
  send('pointermove',560,500,{buttons:0})
  send('pointermove',700,500,{buttons:0})
  assert.deepEqual(turns,[])
  assert.deepEqual(holds,[true,false])
  assert.equal(panning(),false)
  // The next press starts cleanly from its own point.
  send('pointerdown',100,100)
  send('pointermove',103,100)
  assert.deepEqual(turns,[])
})

test('a press whose release was never reported does not lock out the next one',()=>{
  for(const next of [1,2]){
    const {send,turned,holds,panning,canvas}=rig()
    send('pointerdown',500,500)
    send('pointermove',540,500)
    send('pointermove',550,500)
    // A dialog or another window swallowed the release.
    canvas.captured.clear()
    send('pointerdown',200,200,{id:next})
    assert.deepEqual(holds,[true,false])
    assert.equal(panning(),false)
    send('pointermove',204,200,{id:next})
    assert.deepEqual(turned(),[10,0])
    send('pointermove',230,200,{id:next})
    send('pointermove',250,200,{id:next})
    assert.deepEqual(turned(),[30,0])
    assert.deepEqual(holds,[true,false,true])
  }
})

test('pausing or losing the window in the middle of a look lets go at once',()=>{
  for(const stop of ['clear','blur','hidden','paused']){
    const {send,input,turns,holds,panning,canvas,activate,win,doc}=rig()
    send('pointerdown',500,500)
    send('pointermove',520,500)
    send('pointermove',530,500)
    if(stop==='clear')input.clear()
    else if(stop==='blur')win.dispatchEvent(new Event('blur'))
    else if(stop==='hidden'){
      doc.hidden=true
      doc.dispatchEvent(new Event('visibilitychange'))
      doc.hidden=false
    }else {
      activate(false)
      send('pointermove',540,500)
      activate(true)
    }
    assert.deepEqual(holds,[true,false],stop)
    assert.equal(panning(),false,stop)
    assert.equal(canvas.captured.size,0,stop)
    send('pointermove',600,500)
    send('pointerup',600,500,{buttons:0})
    assert.deepEqual(turns,[[10,0]],stop)
    // The next press works as usual.
    send('pointerdown',100,100)
    send('pointermove',130,100)
    send('pointermove',150,100)
    assert.equal(turns.length,2,stop)
    assert.ok(panning(),stop)
  }
  const {send,turns,activate}=rig()
  activate(false)
  send('pointerdown',500,500)
  send('pointermove',560,500)
  activate(true)
  send('pointermove',620,500)
  assert.deepEqual(turns,[])
})

test('a second finger neither steals nor ends the first finger’s look',()=>{
  const {send,turned,holds,panning}=rig()
  const one={id:4,type:'touch'},two={id:5,type:'touch'}
  send('pointerdown',300,600,one)
  send('pointermove',330,600,one)
  send('pointerdown',900,200,two)
  send('pointermove',700,260,two)
  send('pointermove',350,600,one)
  send('pointerup',700,260,two)
  send('lostpointercapture',700,260,two)
  assert.ok(panning())
  send('pointermove',380,610,one)
  assert.deepEqual(turned(),[50,10])
  send('pointerup',380,610,one)
  assert.deepEqual(holds,[true,false])
})

test('a right-button look that ends off the canvas does not open the browser menu',()=>{
  const {send,win}=rig()
  const menu=(later=0)=>{
    const e=new Event('contextmenu',{cancelable:true})
    if(later)Object.defineProperty(e,'timeStamp',{value:performance.now()+later})
    win.dispatchEvent(e)
    return e.defaultPrevented
  }
  // With no press on the canvas the menu is the browser's own business.
  assert.equal(menu(),false)
  send('pointerdown',300,300,{button:2,buttons:2})
  assert.equal(menu(),true)
  send('pointermove',500,300,{button:-1,buttons:2})
  send('pointerup',500,300,{button:2,buttons:0})
  // Windows and Linux ask for the menu just after the button comes up.
  assert.equal(menu(),true)
  assert.equal(menu(400),false)
})

// The real View methods run on a bare seat. A frame stops where the head
// motion begins, after the view has decided whether to recentre.
function seat(inCabin=true){
  const stop=new Error('stop')
  const v={orbit:0,tilt:0,hold:0,held:false,gaze:undefined,intro:false,inCabin,portrait:false,consoleView:false,lookingBack:false,
    inspect:0,timer:0,palette:{time:{value:0}},ready:true,yaw:0,camera:{aspect:1.6},inertia:{step(){throw stop}}}
  const drive=(seconds:number,speed:number)=>{
    for(let i=0;i<seconds*60;i++){
      try{View.prototype.update.call(v as never,1/60,{speed,heading:0,x:0,z:0} as never,{arms:{}} as never,{} as never)}
      catch(e){if(e!==stop)throw e}
    }
  }
  const drag=(x:number,y:number,mouse?:boolean)=>View.prototype.drag.call(v as never,x,y,mouse)
  const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,a+' is not '+b)
  return {v,drive,drag,near,wiring:{turn:drag,hold:(on:boolean)=>{v.held=on}}}
}

test('a held mouse turns the view the way it travels, in the seat and behind the car',()=>{
  for(const inCabin of [true,false]){
    // The camera turns right as orbit grows and looks down as tilt grows.
    const {v,wiring,near}=seat(inCabin),{send}=rig(wiring)
    send('pointerdown',600,400)
    send('pointermove',610,400)
    send('pointermove',710,450)
    near(v.orbit,.6);near(v.tilt,.2)
    send('pointermove',510,400)
    near(v.orbit,-.6);near(v.tilt,0)
    send('pointerup',510,400,{buttons:0})
    // A finger and the controller stick keep the sideways sense they had.
    const touch=seat(inCabin),pad=seat(inCabin),finger={id:2,type:'touch'},{send:tap}=rig(touch.wiring)
    tap('pointerdown',600,400,finger)
    tap('pointermove',610,400,finger)
    tap('pointermove',710,450,finger)
    near(touch.v.orbit,-.6);near(touch.v.tilt,.2)
    pad.drag(100,50)
    near(pad.v.orbit,-.6);near(pad.v.tilt,.2)
  }
  // The portrait camera circles the driver as it always has, for mouse and finger alike.
  for(const mouse of [true,false]){
    const {v,drag,near}=seat()
    v.portrait=true
    drag(100,0,mouse)
    near(v.orbit,-.6)
  }
})

test('the view waits while a look is held and recentres two seconds after it is let go',()=>{
  const {v,drive,wiring,near}=seat(),{send,input}=rig(wiring)
  send('pointerdown',600,400)
  send('pointermove',620,400)
  send('pointermove',720,450)
  near(v.orbit,.6)
  // The hand rests on the button while the car is moving.
  drive(6,10)
  near(v.orbit,.6);near(v.tilt,.2)
  send('pointerup',720,450,{buttons:0})
  assert.equal(v.held,false)
  drive(1.9,10)
  near(v.orbit,.6)
  drive(3,10)
  assert.ok(Math.abs(v.orbit)+Math.abs(v.tilt)<.01)
  // Parked, the view stays where it was left.
  send('pointerdown',600,400)
  send('pointermove',620,400)
  send('pointermove',720,400)
  send('pointerup',720,400,{buttons:0})
  const left=v.orbit
  drive(10,0)
  near(v.orbit,left)
  // A pause in the middle of a look does not leave the view waiting for ever.
  send('pointerdown',600,400)
  send('pointermove',620,400)
  input.clear()
  assert.equal(v.held,false)
  drive(6,10)
  assert.ok(Math.abs(v.orbit)<.01)
})

// A cab with the camera at the driver's eyes and the real control positions.
function cab(wired=true){
  const r=rig()
  const camera=new T.PerspectiveCamera(65,1440/900,.05,500)
  camera.position.set(-.34,1.08,.34)
  camera.lookAt(-.2,.6,-.4)
  camera.updateMatrixWorld()
  const root=new T.Object3D()
  root.updateMatrixWorld()
  const view={inCabin:true,lookingBack:false,camera}
  const car={root,shiftKnob:(v:T.Vector3)=>v.set(-.02,.47,-.08)}
  const cockpit=new CabinInput(r.canvas as never,view as never,car as never,{adjust(){}} as never,()=>true,a=>r.commands.push(a))
  // The game drops the cab's press with every other held input.
  if(wired)r.wiring.release=()=>cockpit.letGo()
  const at=(x:number,y:number,z:number)=>{
    const p=new T.Vector3(x,y,z).project(camera)
    return [Math.round((p.x+1)*720),Math.round((1-p.y)*450)]
  }
  return {...r,cockpit,view,horn:at(-.344,.752,-.266),shifter:at(-.02,.47,-.08),lights:at(-.615,.721,-.43)}
}

test('every press in the cab is a click on a control or a look, never both',()=>{
  for(const type of ['mouse','touch'])for(let d=0;d<=14;d++){
    const {send,turns,commands,panning,shifter:[x,y]}=cab(),p={type,id:3}
    send('pointerdown',x,y,p)
    send('pointermove',x+d,y,p)
    send('pointermove',x+d,y,p)
    const looked=panning()
    send('pointermove',x+1,y,p)
    send('pointerup',x+1,y,{...p,buttons:0})
    assert.equal(looked,d>lookSlop(type),type+' '+d)
    assert.equal(turns.length>0,looked,type+' '+d)
    assert.deepEqual(commands,looked?[]:['upshift'],type+' '+d)
  }
})

test('cab controls take clicks, right clicks and hovers without the view moving',()=>{
  const {send,turns,holds,commands,canvas,hint,shifter,lights}=cab()
  send('pointermove',lights[0]+2,lights[1],{buttons:0})
  assert.ok(canvas.classList.contains('interact'))
  assert.match(hint.textContent,/Headlights/)
  assert.equal(hint.hidden,false)
  send('pointerdown',lights[0]+2,lights[1])
  send('pointermove',lights[0]+3,lights[1]+2)
  send('pointerup',lights[0]+3,lights[1]+2,{buttons:0})
  send('pointerdown',shifter[0],shifter[1],{button:2,buttons:2})
  send('pointermove',shifter[0]-2,shifter[1]+1,{button:-1,buttons:2})
  const menu=new Event('contextmenu',{cancelable:true})
  canvas.dispatchEvent(menu)
  assert.ok(menu.defaultPrevented)
  send('pointerup',shifter[0]-2,shifter[1]+1,{button:2,buttons:0})
  assert.deepEqual(commands,['lights','downshift'])
  assert.deepEqual(turns,[])
  assert.deepEqual(holds,[])
})

test('the horn sounds while its pad is pressed and stops when the press becomes a look',async()=>{
  const {send,turns,cockpit,horn:[x,y]}=cab()
  assert.equal(cockpit.horn,false)
  send('pointerdown',x,y)
  send('pointermove',x+2,y-2)
  await new Promise(done=>setTimeout(done,120))
  assert.equal(cockpit.horn,true)
  send('pointermove',x+9,y)
  assert.equal(cockpit.horn,false)
  send('pointermove',x+29,y)
  assert.deepEqual(turns,[[20,0]])
  send('pointerup',x+29,y,{buttons:0})
  assert.equal(cockpit.horn,false)
})

test('a press on the horn that a pause interrupts does not leave it sounding',async()=>{
  const rest=()=>new Promise(done=>setTimeout(done,120))
  // The game lets the cab go with every other held input.
  const paused=cab()
  paused.send('pointerdown',paused.horn[0],paused.horn[1])
  assert.equal(paused.cockpit.horn,true)
  paused.input.clear()
  assert.equal(paused.cockpit.horn,false)
  // The pointer works the controls again without having to travel first.
  paused.send('pointermove',paused.horn[0]+3,paused.horn[1],{buttons:0})
  assert.match(paused.hint.textContent,/Horn/)
  assert.equal(paused.hint.hidden,false)

  // Even on its own the cab notices that the press no longer holds the
  // canvas: its release lands on the menu, where the canvas never sees it.
  const alone=cab(false)
  alone.send('pointerdown',alone.horn[0],alone.horn[1])
  await rest()
  assert.equal(alone.cockpit.horn,true)
  alone.input.clear()
  alone.canvas.settle()
  assert.equal(alone.cockpit.horn,false)

  // The button came up where nothing reported it.
  const silent=cab(false)
  silent.send('pointerdown',silent.horn[0],silent.horn[1])
  await rest()
  assert.equal(silent.cockpit.horn,true)
  silent.send('pointermove',silent.horn[0]+2,silent.horn[1],{buttons:0})
  assert.equal(silent.cockpit.horn,false)

  // A click still lands when the capture is reported lost straight after it.
  const {send,commands,lights}=cab()
  send('pointerdown',lights[0],lights[1])
  send('pointerup',lights[0]+1,lights[1],{buttons:0})
  assert.deepEqual(commands,['lights'])
})
