import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {ResolutionBudget} from '../src/render/budget'
import {RoadMirror} from '../src/reflections'
import type {Roads} from '../src/geo'
import {halton} from '../src/render/pipeline'
import {PreviousInstances} from '../src/render/motion'
import {RoadLights} from '../src/render/road-lights'
import {WorldSurfaces} from '../src/render/surfaces'
import type {Agent} from '../src/traffic'
import type {VehicleState} from '../src/physics'
import type {Palette} from '../src/materials'

test('temporal samples centre on the unjittered camera used for cabin picking',()=>{
  const points=halton(8)
  assert.equal(new Set(points.map(v=>v.toArray().join(','))).size,points.length)
  const sum=new T.Vector2()
  for(const p of points){
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<.5)
    sum.add(p)
  }
  assert.ok(sum.length()<1e-12)
})

test('wet captures reuse smooth motion, handle camera cuts and restore the cabin', t=>{
  const mirror=new RoadMirror(),cab=new T.Group(),scene=new T.Scene()
  const eye=new T.PerspectiveCamera(62,1.6,.1,1500)
  eye.position.set(30,101.12,-4)
  const pose={x:30,y:100,z:-4}
  const roads={land:{at:()=>100}} as unknown as Roads
  const visible:boolean[]=[]
  let time=0,target:T.WebGLRenderTarget|null=null,fail=false
  t.mock.method(performance,'now',()=>time)
  const shadowMap={autoUpdate:true,needsUpdate:true}
  const renderer={
    getRenderTarget:()=>target,
    setRenderTarget:(next:T.WebGLRenderTarget|null)=>target=next,
    shadowMap,extensions:{has:()=>true},
    render:()=>{
      assert.ok(target)
      assert.ok(!shadowMap.autoUpdate&&!shadowMap.needsUpdate)
      visible.push(cab.visible)
      if(fail)throw Error('capture interrupted')
    }
  } as unknown as T.WebGLRenderer
  function advance(distance:number,ms:number,cockpit=true){
    pose.z=eye.position.z-=distance
    time+=ms
    mirror.update(renderer,scene,eye,roads,pose,1,true,cockpit?cab:undefined)
    assert.ok(cab.visible&&shadowMap.autoUpdate&&shadowMap.needsUpdate)
    assert.equal(target,null)
    return mirror.captured
  }
  assert.ok(advance(0,0))
  for(let i=1;i<=22;i++)assert.equal(advance(.15,16.66),i%4===0)
  assert.ok(advance(3.4,4,false))
  assert.equal(visible.pop(),true)
  assert.ok(visible.length>0&&visible.every(v=>!v))
  eye.rotation.y=Math.PI/2
  assert.ok(advance(0,4))
  const original=mirror['target']!
  let disposed=0
  original.addEventListener('dispose',()=>disposed++)
  mirror.update(renderer,scene,eye,roads,pose,0,true)
  assert.equal(disposed,1)
  assert.equal(mirror['target'],undefined)
  assert.ok(advance(0,4))
  assert.notEqual(mirror['target'],original)
  fail=true
  assert.throws(()=>advance(10,5),/interrupted/)
  assert.ok(cab.visible&&shadowMap.autoUpdate&&shadowMap.needsUpdate)
  assert.equal(target,null)
})

test('the GPU budget ignores isolated stalls and recovers gradually after sustained pressure',()=>{
  const budget=new ResolutionBudget()
  const frames=(count:number,ms:number)=>{for(let i=0;i<count;i++)budget.observe(ms)}
  budget.reset()
  frames(160,16.67)
  budget.observe(3400)
  frames(110,16.67)
  assert.equal(budget.scale,1)
  frames(50,250)
  assert.equal(budget.scale,.88)
  frames(90,16.67)
  assert.equal(budget.scale,.88)
  frames(680,16.67)
  assert.equal(budget.scale,1)
  budget.idle()
  frames(1000,28)
  assert.equal(budget.scale,.66)
  budget.reset(2)
  frames(1200,22)
  assert.equal(budget.scale,1)
  frames(450,27)
  assert.equal(budget.scale,.88)
  frames(160,33)
  assert.equal(budget.scale,.76)
  budget.reset(0)
  frames(650,35)
  assert.equal(budget.scale,.76)
})

test('a stationary car never inherits the velocity of another actor after batch compaction',()=>{
  const actors=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),3)
  const history=new PreviousInstances(3)
  const attr=new T.InstancedBufferAttribute(new Float32Array(3*16),16)
  const row=(k:number)=>new T.Matrix4().fromArray(attr.array,16*k)
  const previousCamera=new T.Matrix4().makeTranslation(-10,3,4)
  const empty=new T.Matrix4().multiplyScalar(0)
  const pose=(id:number)=>new T.Matrix4().makeTranslation(id,.53,id*3)
  const ids=new Int32Array([23,31,8])
  ids.forEach((id,i)=>actors.setMatrixAt(i,pose(id)))
  history.record(ids,actors,previousCamera)
  ids.set([8,42,31])
  history.remap(ids,3,attr)
  const expected=(id:number)=>previousCamera.clone().multiply(pose(id)).toArray().map(Math.fround)
  assert.deepEqual(row(0).toArray(),expected(8))
  assert.ok(row(1).equals(empty))
  assert.deepEqual(row(2).toArray(),expected(31))
  history.reset()
  history.remap(ids,3,attr)
  for(const i of [0,1,2])assert.ok(row(i).equals(empty))
  actors.geometry.dispose()
})

test('the light budget preserves both taxi lights and excludes parked or distant vehicles',()=>{
  const lights=new RoadLights()
  const driver={x:100,y:73,z:20,gear:1,braking:false,quaternion:new T.Quaternion()} as VehicleState
  const car=(x:number,parked=false)=>({x,y:73,z:20,type:1,heading:.25,pitch:0,braking:false,parked} as Agent)
  lights.update(driver,[car(1000),car(99,true)],[],false,true,1)
  assert.equal(lights.count.value,0)
  lights.update(driver,[],[],true,false,1)
  assert.equal(lights.count.value,1)
  assert.ok(lights.sources.value[0].w<0)
  const running=lights.sources.value[0].w
  driver.braking=true
  driver.gear=-1
  driver.quaternion.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2)
  const cars=Array.from({length:90},(_,i)=>car(101+i*2))
  for(const q of [0,1,2]){
    lights.update(driver,cars,[],true,true,q)
    assert.ok(lights.count.value>=2&&lights.count.value<=[2,7,10][q])
    const [stop,reverse]=lights.sources.value
    assert.ok(stop.w<running&&reverse.w>0)
    assert.ok(stop.x>101.7&&Math.abs(stop.z-driver.z)<1e-5)
    assert.ok(lights.axes.value[0].x>.999)
    if(q)assert.ok(lights.sources.value.slice(2,lights.count.value).some(v=>v.w>0))
  }
})

test('surface injection still finds physical lighting, contact and motion hooks in Three',()=>{
  const palette={rain:{value:0},night:{value:0},sunDir:{value:new T.Vector3()},lamps:{uniforms:{lampLight:{value:null},lampOrigin:{value:new T.Vector2()}}}} as unknown as Palette
  const graph=new WorldSurfaces(palette,true)
  const scene=new T.Scene()
  const m=new T.MeshStandardMaterial(),geo=new T.BoxGeometry()
  const model=new T.Mesh(geo,m)
  model.userData.motionRoot=true
  scene.add(model)
  graph.prepare(scene)
  const compile=()=>{
    const shader={...T.ShaderLib.standard,uniforms:{}} as T.WebGLProgramParametersWithUniforms
    m.onBeforeCompile(shader,{} as T.WebGLRenderer)
    return shader
  }
  const shader=compile()
  assert.match(shader.vertexShader,/lastClip\*vec4/)
  for(const expr of [/frameMotion=vec4\(delta/,/packFacing\(normal\)/,/beamProfile=/,/directLight.color\.r\*incidence\*incidence/,/RE_Direct\(vehicleLamp/,/textureLod\(streetProbe/,/hazeSun/,/lampSpill\(spillPoint\)/,/pointLights\[i\]\.position\+vViewPosition/]){
    assert.match(shader.fragmentShader,expr)
  }
  m.transparent=true
  const clear=compile().fragmentShader
  assert.match(clear,/frameMotion=vec4\(0\.\)/)
  assert.doesNotMatch(clear,/lampSpill/)
  // A figure that fades out keeps the lamp light, on a program of its own.
  const plain=m.customProgramCacheKey()
  m.userData.lampSpill=true
  assert.match(compile().fragmentShader,/lampSpill\(spillPoint\)/)
  assert.notEqual(m.customProgramCacheKey(),plain)
  // Water and tunnel linings opt out, solid or not.
  m.userData.noLampSpill=true
  assert.doesNotMatch(compile().fragmentShader,/lampSpill/)
  m.transparent=false
  assert.doesNotMatch(compile().fragmentShader,/lampSpill/)
  m.dispose();geo.dispose()
})

test('no surface can hand a NaN or an infinity to the reflections, which would keep it alive',()=>{
  const palette={rain:{value:0},night:{value:0},sunDir:{value:new T.Vector3()},lamps:{uniforms:{lampLight:{value:null},lampOrigin:{value:new T.Vector2()}}}} as unknown as Palette
  const geo=new T.BoxGeometry(),seal='gl_FragColor=finiteLight(gl_FragColor);'
  for(const hdr of [true,false])for(const m of [new T.MeshStandardMaterial(),new T.MeshStandardMaterial({transparent:true}),
    new T.MeshBasicMaterial({toneMapped:false}),new T.ShaderMaterial({fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})]){
    const scene=new T.Scene();scene.add(new T.Mesh(geo,m))
    new WorldSurfaces(palette,hdr).prepare(scene)
    const lib=m instanceof T.ShaderMaterial?m:m instanceof T.MeshBasicMaterial?T.ShaderLib.basic:T.ShaderLib.standard
    const shader={vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader,uniforms:{}} as T.WebGLProgramParametersWithUniforms
    m.onBeforeCompile(shader,{} as T.WebGLRenderer)
    const code=shader.fragmentShader,at=code.indexOf(seal)
    assert.ok(at>0&&code.indexOf('floatBitsToUint')<at)
    // The seal is the last word on colour, whatever else is written after it.
    assert.doesNotMatch(code.slice(at+seal.length),/gl_FragColor(\.\w+)?\s*[-+*/]?=[^=]/)
    assert.equal(code.match(/void\s+main\s*\(/g)?.length,1)
    m.dispose()
  }
  geo.dispose()
})
