import assert from 'node:assert/strict'
import {test,type TestContext} from 'node:test'
import {perksOf,setupOf} from '../src/garage/catalogue'
import {createPhysics,type DriveInput,type Physics,type VehicleState} from '../src/physics'
import {DT} from '../src/physics/powertrain'
import {stock,type Setup} from '../src/physics/types'

const gas:DriveInput={throttle:1,brake:0,handbrake:false,steer:0,digitalPedals:true}
async function rig(t:TestContext,setup:Partial<Setup>={},grip=1,surface:'road'|'grass'='road'){
  const car=await createPhysics(()=>({y:0,surface,grip}),()=>[])
  t.after(()=>car.dispose())
  car.tune({...stock,...setup})
  car.reset(0,0,0,0)
  return car
}
const drive=(car:Physics,seconds:number,input:DriveInput)=>{
  let s!:VehicleState
  for(let i=0;i<seconds/DT;i++)s=car.step(DT,input,0)
  return s
}

test('šljivovica lifts the top speed by about a tenth and lets it fall back',async t=>{
  const car=await rig(t)
  const plain=drive(car,70,gas).speed
  car.tune(setupOf(perksOf([]),true))
  const merry=drive(car,15,gas).speed
  assert.ok(merry/plain>1.08&&merry/plain<1.125,(merry/plain).toFixed(3))
  car.tune(setupOf(perksOf([])))
  assert.ok(drive(car,15,gas).speed<merry*.96)
})

test('tyres stop the car sooner and roll further, and rain tyres hold in a shower',async t=>{
  const stopping=async(setup:Partial<Setup>,grip=1)=>{
    const car=await rig(t,setup,grip)
    let s=drive(car,14,gas)
    while(s.speed>16.7)s=car.step(DT,{...gas,throttle:0,brake:.2},0)
    const z=s.z
    for(let i=0;i<2000&&s.speed>.2;i++)s=car.step(DT,{...gas,throttle:0,brake:1,brakeOnly:true},0)
    return Math.abs(s.z-z)
  }
  const slick=setupOf(perksOf(['tyres-slick'])),rain=setupOf(perksOf(['tyres-rain']))
  const [dry,fast,wet,treaded,slippery]=[await stopping({}),await stopping(slick),await stopping({},.72),await stopping(rain,.72),await stopping(slick,.72)]
  assert.ok(fast<dry*.95,[fast,dry].join())
  assert.ok(treaded<wet*.93,[treaded,wet].join())
  assert.ok(slippery>fast*1.15)
  const roll=async(setup:Partial<Setup>)=>{
    const car=await rig(t,setup)
    drive(car,9,gas)
    return drive(car,6,{...gas,throttle:0,clutch:1}).speed
  }
  assert.ok(await roll(setupOf(perksOf(['tyres-sport'])))>await roll({}))
})

test('the big suspension leans less in a corner, stays upright, and settles at rest',async t=>{
  const lean=async(setup:Partial<Setup>)=>{
    const car=await rig(t,setup)
    drive(car,7,gas)
    let most=0
    for(let i=0;i<3/DT;i++){
      const s=car.step(DT,{...gas,throttle:.35,steer:.8},0)
      const {x,y,z,w}=s.quaternion,lean=Math.abs(Math.asin(2*(x*y+z*w)))
      most=Math.max(most,lean)
      assert.ok(Number.isFinite(s.x)&&lean<.3)
    }
    const still=drive(car,9,{...gas,throttle:0,brake:1,brakeOnly:true})
    assert.ok(Math.abs(still.speed)<.05&&still.travel.every(v=>Math.abs(v)<.1))
    return most
  }
  const plain=await lean({}),lifted=await lean(setupOf(perksOf(['springs-lift']))),low=await lean(setupOf(perksOf(['springs-low'])))
  assert.ok(lifted<plain*.93,[lifted,plain].join())
  assert.ok(low<lifted)
})

test('gloves and coffee turn the car more, the exhaust pulls harder, and a wing keeps the car on the ground at speed',async t=>{
  const turn=async(setup:Partial<Setup>)=>{
    const car=await rig(t,setup)
    drive(car,4,gas)
    return Math.abs(drive(car,1.2,{...gas,throttle:.3,steer:.5}).heading)
  }
  const bare=await turn({}),gloved=await turn(setupOf(perksOf(['gloves'])))
  assert.ok(gloved>bare*1.02&&gloved<bare*1.1,[bare,gloved].join())
  assert.ok(await turn(setupOf(perksOf(['gloves']),false,true))>gloved)
  const sprint=async(setup:Partial<Setup>)=>{
    const car=await rig(t,setup)
    let ticks=0
    while(car.step(DT,gas,0).speed<16.7&&ticks<4000)ticks++
    return ticks*DT
  }
  const slow=await sprint({}),loud=await sprint(setupOf(perksOf(['exhaust']))),snick=await sprint(setupOf(perksOf(['shifter'])))
  assert.ok(loud<slow*.95&&snick<=slow,[slow,loud,snick].join())
  const press=async(setup:Partial<Setup>)=>drive(await rig(t,setup),20,gas).travel.reduce((a,b)=>a+b)
  assert.ok(await press(setupOf(perksOf(['wing-gt'])))>await press({})+.01)
})
