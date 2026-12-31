import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {RoadLights} from '../src/render/road-lights'
import {beamProfile} from '../src/render/headlamps'
import type {VehicleState} from '../src/physics'
import type {Agent} from '../src/traffic'

function programs(lights:RoadLights){
  const p={uniforms:{},fragmentShader:'#include <lights_fragment_begin>'} as T.WebGLProgramParametersWithUniforms
  lights.inject(p)
  return p.uniforms
}

function covers(masks:Int32Array,point:T.Vector3,i:number){
  const bin=(v:number)=>Math.trunc(Math.max(0,Math.min(7,v)))
  const z=bin(-point.z*.25),x=bin(4-point.x*.25)
  return !!(masks[z]&masks[8+x]&(1<<i))
}

test('each view selects its own lamps without displacing the original light slots',()=>{
  const lights=new RoadLights(),u=programs(lights)
  const driver={x:0,y:0,z:0,gear:-1,braking:true,quaternion:new T.Quaternion()} as VehicleState
  const traffic=Array.from({length:12},(_,i)=>({
    x:i%2?1:-1,y:0,z:-5-i*2,type:1,heading:Math.PI,pitch:.02,parked:false,braking:i%2===1
  } as Agent))
  lights.update(driver,traffic,[],true,true,2)
  const n=lights.count.value,mask=u.roadMasks.value as Int32Array
  assert.equal(n,10)
  for(const [uniform,source] of [[u.roadLightSource,lights.sources],[u.roadLightAxis,lights.axes]] as const){
    assert.deepEqual(uniform.value,Float32Array.from(source.value.flatMap(v=>v.toArray())))
  }
  const camera=new T.PerspectiveCamera(57,1.6,.1,100)
  camera.position.y=1
  camera.updateMatrixWorld()
  lights.forCamera(camera)
  const ahead=mask.slice()
  assert.ok(ahead.some(bits=>bits))
  // Both taxi lamps point back and lie behind the cabin camera.
  assert.ok(ahead.every(bits=>(bits&3)===0))
  camera.rotation.y=Math.PI
  camera.updateMatrixWorld()
  lights.forCamera(camera)
  assert.ok(covers(mask,new T.Vector3(0,-.42,-4),0))
  assert.ok(covers(mask,new T.Vector3(0,-.42,-4),1))
  camera.rotation.y=0
  camera.updateMatrixWorld()
  lights.forCamera(camera)
  assert.deepEqual(mask,ahead)
  assert.equal(lights.count.value,n)
  driver.braking=false;driver.gear=1
  lights.update(driver,[],[],false,false,2)
  assert.equal(u.roadLightCount.value,0)
  assert.ok(mask.every(bits=>bits===0))
})

test('light arrays are uploaded again when a mirror can see the rear bulbs',()=>{
  const lights=new RoadLights(),u=programs(lights)
  const driver={x:0,y:0,z:0,gear:-1,braking:true,quaternion:new T.Quaternion()} as VehicleState
  lights.update(driver,[],[],true,false,0)
  const cam=new T.PerspectiveCamera(60,1.6,.1,400)
  for(const behind of [false,true,false,true]){
    cam.rotation.y=behind?Math.PI:0
    cam.updateMatrixWorld()
    lights.forCamera(cam)
    assert.equal(lights.count.value,2)
    assert.equal(u.roadLightCount.value,behind?2:0)
    for(const uniform of [u.roadMasks,u.roadLightSource,u.roadLightAxis]){
      assert.ok('needsUpdate' in uniform)
      assert.equal(uniform.needsUpdate,behind)
    }
  }
})

test('no contributing point is culled at a cell edge, on a hill or at either offset headlamp',()=>{
  const lights=new RoadLights(),u=programs(lights),masks=u.roadMasks.value as Int32Array
  const cam=new T.PerspectiveCamera(76,1.9,.047,3400)
  cam.position.set(-4250,110,2130)
  cam.rotation.set(.12,-.35,.1,'YXZ')
  cam.updateMatrixWorld()
  const forward=new T.Vector3(.2,.04,-1).normalize()
  const side=new T.Vector3(-forward.z,0,forward.x).normalize()
  const world=new T.Vector3(),view=new T.Vector3(),clip=new T.Vector3()
  const origins=[[-1,-.6,-.1],[0,.1,-12],[24,3,-35],[-24,0,-12],[5.5,2,-.25]]
  // Include the top bit of the ten-bit mask and a pair outside the view
  // whose light can still land on visible pavement.
  lights.count.value=10
  for(let i=0;i<10;i++){
    const p=world.fromArray(origins[i>>1]).applyMatrix4(cam.matrixWorld)
    lights.sources.value[i].set(p.x,p.y,p.z,i%2?880:i%4?-5.6:18)
    lights.axes.value[i].set(forward.x,forward.y,forward.z,i%2?-1.1:.64)
  }
  lights.forCamera(cam)
  let visible=0
  for(let i=0;i<10;i++){
    const lamp=lights.sources.value[i],axis=lights.axes.value[i]
    const radius=axis.w<0?28:lamp.w<0?Math.sqrt(30):8
    const origin=new T.Vector3(lamp.x,lamp.y,lamp.z)
    for(const range of [.02,.25,1,2,3.99,4,6,7.99,8,12,16,20,24,27.99]){
      for(const width of [-8,-2,-1.1,-.4,0,.4,1.1,2,8]){
        if(range**2+width**2>radius**2)continue
        const split=Math.abs(axis.w)*T.MathUtils.smoothstep(Math.abs(width),.023,.38)*(1-T.MathUtils.smoothstep(range,2,6))
        if(axis.w<0&&range/Math.hypot(range,Math.abs(width)-split)<.65)continue
        world.copy(origin).addScaledVector(forward,range).addScaledVector(side,width)
        clip.copy(world).project(cam)
        if(Math.max(Math.abs(clip.x),Math.abs(clip.y),Math.abs(clip.z))>1)continue
        view.copy(world).applyMatrix4(cam.matrixWorldInverse)
        assert.ok(covers(masks,view,i),'missed lamp '+i+' at '+view.toArray())
        visible++
      }
    }
  }
  assert.ok(visible>200)
})

test('the shadow shortcut leaves transmitted light and clear coat on their full lighting path',()=>{
  const compile=(extra:string,defines:Record<string,string>={})=>{
    const p={...T.ShaderLib.standard,defines,fragmentShader:extra+T.ShaderLib.standard.fragmentShader,uniforms:{}} as T.WebGLProgramParametersWithUniforms
    beamProfile(p,{value:new T.Vector3(0,1,0)},{value:0})
    return p.fragmentShader
  }
  const faces='receiveShadow && dot(geometryNormal,directLight.direction)>0.'
  const standard=compile('')
  assert.ok(standard.includes('angleCos<=spotLight.coneCos'))
  assert.ok(standard.includes(faces))
  assert.ok(!compile('#undef RE_Direct\n').includes(faces))
  assert.ok(!compile('',{PHYSICAL:''}).includes(faces))
  // Every texel in the original four by four PCF footprint is read once.
  const taps=[...standard.matchAll(/tap\((-?\d+),(-?\d+)\)/g)].map(m=>m[1]+','+m[2])
  assert.equal(taps.length,16)
  for(let x=-1;x<=2;x++)for(let y=-1;y<=2;y++)assert.ok(taps.includes(x+','+y))
})
