import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {clipRanges,installRangeDraws,vertexSphere} from '../src/render/mesh-bounds'
import {lowGraphics} from '../src/render/low'
import {fixedScenery,WorldSurfaces} from '../src/render/surfaces'
import type {Palette} from '../src/materials'

const paint=new T.MeshStandardMaterial(),scene=new T.Scene(),group=new T.Group()
const eye=new T.PerspectiveCamera(50,1,.1,100)
const section=640*3

// A facade ahead of the taxi, one behind, and one to its right.
function building(wide=false,padding=0){
  const positions=[-1,0,-10, 1,0,-10, 0,2,-10, -1,0,10, 1,0,10, 0,2,10, 29,0,-10, 31,0,-10, 30,2,-10]
  const indices=new (wide?Uint32Array:Uint16Array)(section*3+padding*2)
  for(let i=0;i<3*section;i++)indices[padding+i]=Math.floor(i/section)*3+i%3
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  if(padding)g.setDrawRange(padding,section*3)
  const mesh=new T.Mesh(g,paint)
  clipRanges(mesh)
  return mesh
}

function draw(mesh:T.Mesh,cam:T.Camera,shadow=false){
  const g=mesh.geometry,saved={...g.drawRange},ranges:{start:number;count:number}[]=[]
  const capture=()=>{
    const {start,count}=g.drawRange
    ranges.push({start,count:Math.min(count,g.index!.count-start)})
  }
  const renderer={renderBufferDirect:capture} as unknown as T.WebGLRenderer
  cam.updateMatrixWorld()
  mesh.updateMatrixWorld()
  const color=[renderer,scene,cam,g,paint,group] as const
  const depth=[renderer,scene,eye,cam,g,paint,group] as const
  if(shadow)mesh.onBeforeShadow(...depth)
  else mesh.onBeforeRender(...color)
  capture()
  if(shadow)mesh.onAfterShadow(...depth)
  else mesh.onAfterRender(...color)
  assert.deepEqual(g.drawRange,saved)
  let end=saved.start
  for(const r of ranges){
    assert.ok(r.start>=end&&r.count>=0&&r.start%3===0&&r.count%3===0)
    end=r.start+r.count
    assert.ok(end<=Math.min(saved.start+saved.count,g.index!.count))
  }
  return (i:number)=>ranges.some(r=>i>=r.start&&i<r.start+r.count)
}

test('packed bounds agree exactly with Three for empty, asymmetric and distant geometry',()=>{
  for(const xyz of [[],[1,-4,0],[0,0,0,-10,5,-4,10254.3,122.7,-7138.832,20,6,11.1]]){
    const g=new T.BufferGeometry(),p=new Float32Array(xyz)
    g.setAttribute('position',new T.BufferAttribute(p,3))
    g.computeBoundingSphere()
    assert.deepEqual(vertexSphere(p),g.boundingSphere)
  }
})

test('each camera sees its own triangles and the complete original range is restored',()=>{
  const rear=eye.clone(),spot=eye.clone(),sun=new T.OrthographicCamera(-3,3,3,-3,.1,100)
  rear.rotation.y=Math.PI
  spot.position.x=sun.position.x=30
  for(const wide of [true,false])for(const padding of [0,93]){
    const mesh=building(wide,padding),indices=mesh.geometry.index!.array.slice()
    const a=padding+section/2,b=a+section,c=b+section
    for(const [camera,shadow,expected] of [
      [eye,false,[true,false,false]], [rear,false,[false,true,false]],
      [sun,true,[false,false,true]], [spot,true,[false,false,true]], [eye,false,[true,false,false]]
    ] as const){
      const contains=draw(mesh,camera,shadow)
      assert.deepEqual([a,b,c].map(contains),expected)
    }
    mesh.position.x=500
    assert.ok(![a,b,c].some(draw(mesh,eye)))
    mesh.position.x=0
    mesh.rotation.y=Math.PI
    assert.ok(draw(mesh,eye)(b))
    assert.deepEqual(mesh.geometry.index!.array,indices)
  }
})

test('Low skips only fully rejected interior runs and keeps byte offsets, order and draw state',t=>{
  const saved=lowGraphics.on
  t.after(()=>{lowGraphics.on=saved})
  lowGraphics.on=true
  for(const Index of [Uint16Array,Uint32Array]){
    const stride=128*3,pad=93,count=76*stride+9
    const index=new Index(pad+count)
    for(let i=0;i<count;i++){
      const k=Math.floor(i/stride),behind=(k>=1&&k<33)||(k>=36&&k<76)
      index[pad+i]=i%3+(behind?3:0)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-10,1,0,-10,0,2,-10,-1,0,10,1,0,10,0,2,10],3))
    g.setIndex(new T.BufferAttribute(index,1))
    g.setDrawRange(pad,count)
    const mesh=new T.Mesh(g,paint),ranges:number[][]=[],stats:number[]=[]
    const gl={
      TRIANGLES:4,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,
      drawElements(mode:number,n:number,type:number,offset:number){
        assert.equal(mode,4)
        assert.equal(type,Index===Uint16Array?5123:5125)
        ranges.push([offset/Index.BYTES_PER_ELEMENT,n])
      }
    }
    const renderer={
      getContext:()=>gl,info:{update:(n:number)=>stats.push(n)},
      renderBufferDirect:()=>ranges.push([g.drawRange.start,g.drawRange.count])
    } as unknown as T.WebGLRenderer
    installRangeDraws(renderer)
    clipRanges(mesh)
    eye.updateMatrixWorld()
    mesh.onBeforeRender(renderer,scene,eye,g,paint,group)
    renderer.renderBufferDirect(eye,scene,g,paint,mesh,null)
    assert.deepEqual(ranges,[[pad,stride],[pad+33*stride,3*stride],[pad+76*stride,9]])
    assert.deepEqual(stats,[3*stride,9])
    assert.deepEqual(g.drawRange,{start:pad,count})
    renderer.renderBufferDirect(eye,scene,g,paint,mesh,{start:pad,count})
    assert.deepEqual(ranges.at(-1),[pad,count])
    mesh.onAfterRender(renderer,scene,eye,g,paint,group)
    const rear=eye.clone()
    rear.rotation.y=Math.PI
    rear.updateMatrixWorld()
    mesh.onBeforeShadow(renderer,scene,eye,rear,g,paint,group)
    renderer.renderBufferDirect(rear,scene,g,paint,mesh,null)
    mesh.onAfterShadow(renderer,scene,eye,rear,g,paint,group)
    assert.equal(ranges.length,5)
    assert.deepEqual(ranges.at(-1),[pad+stride,75*stride])
    assert.deepEqual(g.drawRange,{start:pad,count})
  }
})

test('a dent crossing a clip plane, repair and switching detail refit the ranges',()=>{
  const mesh=building(),g=mesh.geometry,index=g.index!
  const p=g.attributes.position,i=3*section-1
  assert.ok(!draw(mesh,eye)(i))
  p.setX(8,2);p.needsUpdate=true
  // A single corner enters the view. The centre of each triangle is still outside.
  assert.ok(draw(mesh,eye)(i))
  p.setX(8,30);p.needsUpdate=true
  assert.ok(!draw(mesh,eye)(i))
  g.setIndex(new T.Uint16BufferAttribute([6,7,8,0,1,2],1))
  assert.ok(draw(mesh,eye)(5))
  g.setIndex(index)
  assert.ok(!draw(mesh,eye)(i))
})

test('a tilted, scaled mesh keeps crossing triangles when all three corners are outside the view',()=>{
  const g=new T.BufferGeometry()
  // Both ends of the index range are behind the camera. The triangle
  // between them covers the screen, even for an off-centre projection.
  const position=new T.Float32BufferAttribute([
    -1,0,20, 1,0,20, 0,1,20, -60,-25,-8, 60,-25,-8, 0,50,-8
  ],3)
  const index=new Uint16Array(3*section)
  for(let i=0;i<index.length;i++)index[i]=i%3+(i>=section&&i<section*2?3:0)
  g.setAttribute('position',position)
  g.setIndex(new T.BufferAttribute(index,1))
  const mesh=new T.Mesh(g,paint)
  mesh.position.set(-6200,67,3650)
  mesh.rotation.set(.08,.31,.23)
  mesh.scale.set(.87,1.4,.62)
  clipRanges(mesh)
  for(const camera of [eye.clone(),new T.OrthographicCamera(-3,3,3,-3,.1,60)]){
    camera.position.copy(mesh.position)
    camera.quaternion.copy(mesh.quaternion)
    camera.setViewOffset(1024,1024,131,137,768,768)
    const contains=draw(mesh,camera,camera instanceof T.OrthographicCamera)
    const ndc=new T.Box3(new T.Vector3(-1,-1,-1),new T.Vector3(1,1,1))
    for(let i=3;i<6;i++){
      const corner=new T.Vector3().fromBufferAttribute(position,i)
      assert.ok(!ndc.containsPoint(corner.applyMatrix4(mesh.matrixWorld).project(camera)))
    }
    assert.ok(ndc.containsPoint(new T.Vector3(0,0,-8).applyMatrix4(mesh.matrixWorld).project(camera)))
    assert.ok(!contains(0)&&contains(section)&&contains(2*section-1)&&!contains(3*section-1))
  }
})

test('the renderer respects an existing draw hook and an externally selected range',()=>{
  const mesh=building(),g=mesh.geometry
  const other=new T.Mesh(g,paint),hook=()=>{}
  other.onBeforeRender=hook
  clipRanges(other)
  assert.equal(other.onBeforeRender,hook)
  g.setDrawRange(section,3)
  const contains=draw(mesh,eye)
  assert.ok(contains(section)&&!contains(0))
})

test('blanked and restored faces stay covered when a phone releases vertex data',()=>{
  const mesh=building(),g=mesh.geometry,index=g.index!,data=index.array.slice()
  index.array.fill(0,0,section)
  index.needsUpdate=true
  draw(mesh,eye)
  index.array.set(data)
  index.needsUpdate=true
  const p=g.attributes.position as T.BufferAttribute
  p.array=p.array.slice(0,0)
  index.array=index.array.slice(0,0)
  const contains=draw(mesh,eye)
  assert.ok(contains(0)&&contains(section-1)&&!contains(3*section-1))
})

test('fixed landmarks keep their transforms, hidden LOD materials and live neighbours',()=>{
  const world=new T.Scene(),lod=new T.LOD(),car=new T.Mesh()
  const level=()=>new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
  const near=level(),far=level()
  world.matrixAutoUpdate=false
  lod.addLevel(near,0);lod.addLevel(far,40)
  lod.position.set(450,.25,-700);near.position.set(0,3,1)
  car.userData.motionRoot=true
  world.add(lod,car)
  fixedScenery(lod)
  const surfaces=new WorldSurfaces({} as Palette,true)
  far.visible=false
  for(let i=0;i<3;i++){
    car.position.x=i
    world.updateMatrixWorld()
    surfaces.prepare(world)
    assert.equal(surfaces.moving,1)
    assert.deepEqual(near.matrixWorld.elements.slice(12,15),[450,3.25,-699])
    assert.equal(car.matrixWorld.elements[12],i)
    assert.equal(near.material.version,1)
    assert.equal(far.material.version,1)
  }
})
