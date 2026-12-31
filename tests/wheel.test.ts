import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Learn,Wheel,type Control} from '../src/driver/wheel'
import {USBWheel,WheelUSB,type Hardware} from '../src/driver/wheel-hid'
import {PARK_LOCK,Steering} from '../src/physics/steering'

const device=(id='wheel')=>({id,name:id,axes:[0,1,0],buttons:[{value:0},{value:0}]})
function calibrate(w:Wheel,d:ReturnType<typeof device>,key:Control,index:number,...stroke:number[]){
  const learn=new Learn(key,d)
  const rest=d.axes[index]
  for(const value of stroke){
    d.axes[index]=value
    assert.equal(learn.read(d),undefined)
  }
  d.axes[index]=rest
  const b=learn.read(d)
  assert.ok(b)
  w.assign(key,b)
}
const noop=()=>{}

test('calibration learns reversed asymmetric steering and ignores jitter',()=>{
  const w=new Wheel(),d=device()
  w.devices.set(d.id,d)
  d.axes[0]=.1
  calibrate(w,d,'steer',0,.11,-.4,-.7,.1,.8)
  for(const [angle,result] of [[-.7,1],[.09,0],[.8,-1],[1,-1]]){
    d.axes[0]=angle
    assert.equal(w.value('steer'),result)
  }
  d.axes[0]=-.3
  assert.ok(Math.abs(w.value('steer')-.49)<.01)
  w.sensitivity=200
  assert.ok(w.value('steer')>.69)
  d.axes[0]=NaN
  assert.equal(w.value('steer'),0)
})

test('split USB pedals and inverted travel stay idle until released even after reconnect',()=>{
  const w=new Wheel(),d=device(),p=device('pedals')
  w.devices.set(d.id,d);w.devices.set(p.id,p)
  calibrate(w,d,'steer',0,1,-1)
  calibrate(w,p,'throttle',1,-1)
  calibrate(w,p,'brake',2,1)
  p.axes[1]=-1
  const gas=()=>w.poll(true,noop).throttle
  assert.equal(gas(),0)
  p.axes[1]=1;gas()
  p.axes[1]=0
  assert.ok(Math.abs(gas()-.49)<.01)
  w.devices.delete(d.id)
  assert.equal(gas(),0)
  w.devices.set(d.id,d)
  assert.equal(gas(),0)
  p.axes[1]=1;gas()
  p.axes[1]=-1
  assert.equal(gas(),1)
  w.poll(false,noop)
  assert.equal(gas(),0)
  p.axes[1]=1;gas()
  p.axes[1]=-1
  p.axes[2]=NaN
  assert.equal(gas(),0)
})

test('combined axis keeps opposite pedals independent and reassigns conflicting bindings',()=>{
  const w=new Wheel(),d=device()
  w.devices.set(d.id,d)
  calibrate(w,d,'throttle',2,-1)
  calibrate(w,d,'brake',2,1)
  w.poll(true,noop)
  d.axes[2]=1
  assert.equal(w.poll(true,noop).brake,1)
  assert.equal(w.poll(true,noop).throttle,0)
  d.axes[2]=-1
  assert.equal(w.poll(true,noop).brake,0)
  assert.equal(w.poll(true,noop).throttle,1)
  d.axes[2]=0
  calibrate(w,d,'clutch',2,1)
  assert.equal(w.bindings.brake,undefined)
  assert.ok(w.bindings.throttle)
})

test('wheel paddles fire once with current clutch, buttons hold and setup consumes input',()=>{
  const w=new Wheel(),d=device(),events:string[]=[]
  w.devices.set(d.id,d)
  calibrate(w,d,'clutch',1,-1)
  for(const [index,key] of (['upshift','horn'] as const).entries()){
    const l=new Learn(key,d)
    d.buttons[index].value=1
    w.assign(key,l.read(d))
    d.buttons[index].value=0
  }
  const poll=()=>w.poll(true,a=>events.push(a+' '+w.clutch))
  poll()
  d.buttons[0].value=d.buttons[1].value=1
  d.axes[1]=-1
  assert.ok(poll().horn);assert.ok(poll().horn)
  assert.deepEqual(events,['upshift 1'])
  w.editing=true
  assert.ok(!poll().horn)
  w.editing=false
  poll()
  assert.equal(events.length,1)
})

test('direct steering uses the physical angle at speed in either direction',()=>{
  const s=new Steering()
  for (const steer of [-1,.5,0]) {
    s.step({directSteer:true,steer,brake:0,throttle:0,handbrake:false},30,4,.3)
    assert.equal(s.angle,steer*PARK_LOCK)
  }
})

function hardware(productId=0xc24f,length=16){
  const reports:Uint8Array[]=[]
  const item=(reportSize:number,reportCount:number,usage:number,logicalMinimum=0,logicalMaximum=1)=>
    ({reportSize,reportCount,usageMinimum:usage,logicalMinimum,logicalMaximum})
  const h:Hardware=Object.assign(new EventTarget(),{
    vendorId:0x046d,productId,productName:'Test wheel',opened:true,
    open:async()=>{},close:async()=>{},sendReport:async(id:number,data:Uint8Array)=>{assert.equal(id,0);reports.push(data)},
    collections:[{usagePage:1,usage:4,inputReports:[{reportId:0,items:[
      item(4,1,0x10039,0,7),item(1,3,0x90001),{...item(1,1,0),isConstant:true},
      item(16,1,0x10030,0,65535),item(8,1,0x10032,-127,127)
    ]}],outputReports:[{reportId:0,items:[item(8,length,0xff000002,0,255)]}]}]
  })
  const d=new USBWheel(h)
  const report=(...bytes:number[])=>d.input(Object.assign(new Event('inputreport'),{reportId:0,data:new DataView(new Uint8Array(bytes).buffer)}))
  return {h,d,report,reports}
}
test('a restricted frame never reads the USB device API',()=>{
  let allowed=false,reads=0
  const frame={featurePolicy:{allowsFeature:(name:string)=>name==='hid'&&allowed}}
  const browser={get hid(){reads++;return new EventTarget()}}
  const saved=['document','navigator'].map(key=>Object.getOwnPropertyDescriptor(globalThis,key))
  try{
    Object.defineProperty(globalThis,'document',{configurable:true,value:frame})
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:browser})
    assert.equal(new WheelUSB().available,false)
    assert.equal(reads,0)
    allowed=true
    assert.equal(new WheelUSB().available,true)
    assert.equal(reads,1)
  }finally{
    for(const [i,key] of ['document','navigator'].entries()){
      if(saved[i])Object.defineProperty(globalThis,key,saved[i]!)
      else Reflect.deleteProperty(globalThis,key)
    }
  }
})

test('USB decoder respects buttons, signed axes, bit offsets, hat and truncated reports',()=>{
  const {d,report}=hardware()
  report(0x50,255,255,129)
  assert.deepEqual(d.buttons.map(b=>b.value),[1,0,1])
  assert.deepEqual(d.axes,[1,-1])
  report(0,0)
  assert.deepEqual(d.axes,[1,-1])
})

test('USB centering is opt-in, constrained to known reports, clipped and stopped on disable',async()=>{
  for(const [product,len,ok] of [[0xc24f,16,true],[0xc29b,7,true],[0xc24f,11,false],[1,7,false]] as const){
    const {d,report,reports}=hardware(product,len)
    const usb=new WheelUSB()
    usb.devices.set(d.id,d)
    const step=()=>usb.step(d.id,.1,{speed:40,skids:[0,0]})
    report(0,0,128,0)
    step()
    assert.equal(reports.length,0)
    usb.feedback=true
    step()
    assert.equal(reports.length,+ok)
    if(ok){
      assert.equal(reports[0].length,len)
      assert.deepEqual([...reports[0].slice(0,7)],[0x11,1,127,128,0,0,30])
      usb.off()
      assert.equal(reports[1][0],0x13)
      step()
      assert.equal(reports.length,2)
    }
  }
})
