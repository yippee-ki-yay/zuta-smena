import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {fleetDimensions,vehicleBounds,type FleetCar} from '../src/fleet'
import {Ensemble,look} from '../src/people/ensemble'
import {Riders} from '../src/people/rider'
import {BICYCLE,SCOOTER} from '../src/traffic/kinds'
import {InstanceBounds} from '../src/render/instance-bounds'
import {PreviousInstances} from '../src/render/motion'

const renderer={} as T.WebGLRenderer
const scene=new T.Scene(),group=new T.Group(),paint=new T.MeshStandardMaterial()
const eye=new T.PerspectiveCamera(65,1.6,.05,180)
const box=new T.BoxGeometry()
const position=(x:number,z:number)=>new T.Matrix4().makeTranslation(x,0,z)

test('crowd uploads cover every actor, including a sudden jump to maximum density',()=>{
  const crowd=new Ensemble(),tex=crowd['tex']
  const people=Array.from({length:176},(_,i)=>({
    appearance:look(i+1),x:i%10,y:0,z:-10-Math.floor(i/10),heading:0,phase:.03*i,
    headTurn:.1,pace:1,alarm:0,lean:0,slope:0
  }))
  try{
    for(const n of [88,3,176,0,176]){
      crowd.draw(people.slice(0,n),n*.1,{x:0,z:0})
      const groups=crowd['groups']
      assert.equal(groups.reduce((sum,m)=>sum+m.count,0),n)
      assert.ok(tex.image.height>=n)
      if(n===88)assert.ok(tex.image.height<people.length)
      assert.equal(tex.image.data!.length,tex.image.width*tex.image.height*4)
      assert.equal(tex.image.data!.buffer,crowd['data'].buffer)
      for(const mesh of [...groups,crowd['contact']]){
        if(!mesh.count)continue
        const attr=mesh.geometry.getAttribute(mesh===crowd['contact']?'contactStrength':'actor') as T.InstancedBufferAttribute
        for(const a of [mesh.instanceMatrix,attr])assert.deepEqual(a.updateRanges,[{start:0,count:mesh.count*a.itemSize}])
      }
    }
  }finally{crowd.dispose()}
})

function submitted(mesh:T.InstancedMesh,camera:T.Camera,shadow=false){
  const total=mesh.count
  camera.updateMatrixWorld()
  const projection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const frustum=new T.Frustum().setFromProjectionMatrix(projection)
  if(mesh.frustumCulled&&!frustum.intersectsObject(mesh))return 0
  const args=[renderer,scene,camera,mesh.geometry,paint,group] as const
  const depth=[renderer,scene,eye,camera,mesh.geometry,paint,group] as const
  if(shadow)mesh.onBeforeShadow(...depth)
  else mesh.onBeforeRender(...args)
  const drawn=mesh.count
  if(shadow)mesh.onAfterShadow(...depth)
  else mesh.onAfterRender(...args)
  assert.equal(mesh.count,total)
  return drawn
}

test('windshield, rear view, cube faces and shadows see their own cars without shifting motion IDs',()=>{
  const mesh=new T.InstancedMesh(box,paint,3),ids=new Int32Array([13,17,42])
  const batch=new InstanceBounds(mesh,vehicleBounds(fleetDimensions[10]))
  mesh.setMatrixAt(0,position(0,-17))
  mesh.setMatrixAt(1,position(0,26))
  mesh.setMatrixAt(2,position(55,0))
  batch.update()
  const original=mesh.instanceMatrix.array.slice()
  const mirror=eye.clone(),probe=new T.PerspectiveCamera(90,1,.08,90)
  const sun=new T.OrthographicCamera(-64,64,64,-64,.1,120)
  sun.position.set(0,80,0)
  sun.rotation.x=-Math.PI/2
  mirror.rotation.y=Math.PI
  assert.equal(submitted(mesh,eye),1)
  assert.equal(submitted(mesh,mirror),2)
  probe.rotation.y=-Math.PI/2
  assert.equal(submitted(mesh,probe),3)
  probe.rotation.y=Math.PI/2
  assert.equal(submitted(mesh,probe),0)
  assert.equal(submitted(mesh,sun,true),3)
  assert.equal(submitted(mesh,mirror,true),2)
  assert.equal(submitted(mesh,eye,true),1)
  assert.deepEqual(mesh.instanceMatrix.array,original)
  const history=new PreviousInstances(3)
  history.record(ids,mesh,new T.Matrix4())
  const previous=new T.InstancedBufferAttribute(new Float32Array(48),16)
  history.remap(new Int32Array([42,13,17]),3,previous)
  assert.equal(previous.array[12],55)
  assert.equal(previous.array[16+14],-17)
  assert.equal(previous.array[32+14],26)
  mesh.count=1
  mesh.setMatrixAt(0,position(0,105))
  batch.update()
  assert.equal(submitted(mesh,eye),0)
  assert.equal(submitted(mesh,mirror),1)
})

test('tree and tram batches keep their original depth sort while culling at their new location',()=>{
  const mesh=new T.InstancedMesh(box,paint,2),reference=new T.InstancedMesh(box,paint,2)
  const shape=new T.Sphere(new T.Vector3(),1.8)
  const batch=new InstanceBounds(mesh,shape,'initial')
  for(const m of [mesh,reference]){
    m.setMatrixAt(0,position(0,-10))
    m.setMatrixAt(1,new T.Matrix4().makeScale(2,2,2).setPosition(7,0,-10))
  }
  reference.computeBoundingSphere()
  batch.update()
  const original=reference.boundingSphere!.center
  assert.deepEqual(mesh.boundingSphere!.center,original)
  const far=eye.clone(),back=eye.clone()
  far.position.x=back.position.x=3500
  back.rotation.y=Math.PI
  mesh.setMatrixAt(0,position(3500,-10))
  mesh.setMatrixAt(1,position(3500,25))
  batch.update()
  assert.deepEqual(mesh.boundingSphere!.center,original)
  assert.ok(mesh.boundingSphere!.containsPoint(new T.Vector3(3501.79,0,25)))
  assert.equal(submitted(mesh,eye),0)
  assert.equal(submitted(mesh,far),1)
  assert.equal(submitted(mesh,back,true),2)
  mesh.count=1
  batch.update()
  assert.equal(submitted(mesh,eye),0)
  assert.equal(submitted(mesh,far),1)
  assert.equal(submitted(mesh,back,true),0)
  assert.deepEqual(mesh.boundingSphere!.center,original)
})

test('a scaled silhouette crossing the camera edge stays visible under a moving parent',()=>{
  const parent=new T.Group(),mesh=new T.InstancedMesh(box,paint,3)
  const camera=new T.PerspectiveCamera(90,1,.1,80)
  const batch=new InstanceBounds(mesh)
  parent.add(mesh)
  parent.position.set(20,0,0)
  parent.updateMatrixWorld()
  mesh.setMatrixAt(0,position(10,-10))
  // In world space the centre is outside x = -z. Only its left edge
  // crosses the frustum at the new width.
  mesh.setMatrixAt(1,new T.Matrix4().makeScale(4,1,1).setPosition(-8.5,0,-10))
  mesh.setMatrixAt(2,position(24,-10))
  batch.update()
  assert.equal(submitted(mesh,camera),2)
  assert.equal(submitted(mesh,camera,true),2)
  parent.position.x+=8
  parent.updateMatrixWorld()
  assert.equal(submitted(mesh,camera),0)
  mesh.count=0
  batch.update()
  assert.ok(mesh.boundingSphere!.isEmpty())
})

test('bounds enclose every packed LOD with wheels through a complete revolution',()=>{
  const data=gunzipSync(readFileSync('public/fleet/vehicles.bin.gz'))
  let offset=0
  for(const [type,dim] of fleetDimensions.entries()){
    const {center,radius}=vehicleBounds(dim)
    for(let level=0;level<3;level++){
      const n=data.readUInt32LE(offset),indices=data.readUInt32LE(offset+4)
      offset+=8
      let farthest=0
      for(let i=0;i<n;i++,offset+=18){
        const x=data.readInt16LE(offset)/2000
        const y=data.readInt16LE(offset+2)/2000
        const z=data.readInt16LE(offset+4)/2000
        let yz=Math.hypot(y-center.y,z)
        if(data[offset+13]){
          const axleY=data.readInt16LE(offset+14)/4096,axleZ=data.readInt16LE(offset+16)/4096
          yz=Math.hypot(axleY-center.y,axleZ)+Math.hypot(y-axleY,z-axleZ)
        }
        farthest=Math.max(farthest,x*x+yz*yz)
      }
      assert.ok(farthest<=radius*radius,'vehicle '+type+' LOD '+level+' clipped')
      offset+=indices*2
    }
  }
  assert.equal(offset,data.length)
})

test('courier bodies and gear survive opposite camera passes, switching direction and removal',()=>{
  const crowd=new Ensemble(),rig=new Riders(look)
  const vehicle=(type:number,id:number,z:number):FleetCar=>({
    type,id,z,x:0,y:0,heading:.2,spin:.4,pitch:.1,roll:-.32,braking:false,speed:6,color:'#789'
  })
  const bicycle=vehicle(BICYCLE,42,-10),scooter=vehicle(SCOOTER,53,10)
  const view={x:0,z:0,heading:0},mirror=eye.clone()
  mirror.rotation.y=Math.PI
  function actors(){
    const riders=rig.update([scooter,bicycle],.05,view,false)
    for(const rider of riders)rider.appearance.female=false
    crowd.draw([],1,view,0,riders)
    return crowd.root.children.filter((m):m is T.InstancedMesh=>m instanceof T.InstancedMesh&&!!m.count)
  }
  const active=actors(),body=active.find(m=>m.name.startsWith('Walkers'))!
  assert.equal(body.count,2)
  assert.equal(submitted(body,eye),1)
  assert.equal(submitted(body,mirror,true),2)
  const old=body.userData.motionIds.slice(0,2)
  assert.equal(active.length,7)
  for(const part of active){
    if(part===body)continue
    const behind=part.name.startsWith('Wolt')
    assert.equal(submitted(part,eye),behind?0:part.count,part.name)
    assert.equal(submitted(part,mirror),behind?part.count:0,part.name)
    assert.equal(submitted(part,mirror,true),behind?part.count:0,part.name)
  }
  view.heading=Math.PI
  actors()
  assert.equal(submitted(body,mirror),1)
  assert.equal(submitted(body,eye),2)
  assert.deepEqual(body.userData.motionIds.slice(0,2),old.reverse())
  crowd.draw([],2,view)
  for(const part of active)assert.equal(part.count,0)
  crowd.dispose()
})
