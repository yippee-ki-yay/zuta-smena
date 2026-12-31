import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {uploadPixels} from '../src/device'
import {Horizon} from '../src/horizon'
import type {Heights} from '../src/geo'
import {cityGrid} from '../src/area'
import {useSheet} from '../src/novi/art'
import {installRangeDraws} from '../src/render/mesh-bounds'
import {lighten,thin} from '../src/render/low'
import {join,Skyline,sectorOf,SiteTable,SECTOR} from '../src/landmarks/skyline'
import {siteCode} from '../src/landmarks/lighting'
import type {Landmark} from '../src/landmarks/runtime'
import type {Palette} from '../src/materials'

test('outer terrain leaves GPU memory well inside the city and reuses its image on return',t=>{
  const outer=new T.Texture()
  let fetches=0,released=0
  outer.addEventListener('dispose',()=>released++)
  t.mock.method(T.TextureLoader.prototype,'load',(url:string,done:(map:T.Texture)=>void)=>{
    if(!url.endsWith('terrain-old.webp'))return new T.Texture()
    fetches++
    done(outer)
    return outer
  })
  const scene=new T.Scene(),horizon=new Horizon(scene,{at:()=>10} as unknown as Heights)
  const usingOuter=()=>horizon['old'].value===outer
  const at=(distance:number)=>horizon.update(0,cityGrid.north+distance)
  at(4096);assert.equal(fetches,0)
  at(3072);assert.ok(usingOuter())
  at(3584);assert.equal(released,0)
  at(4096);assert.equal(released,1);assert.ok(!usingOuter())
  at(3584);assert.ok(!usingOuter())
  at(3072);assert.ok(usingOuter())
  assert.equal(fetches,1)
})
test('district art is released once the last tile leaves and can be used again',()=>{
  const texture=new T.Texture(),a=new T.BufferGeometry(),b=new T.BufferGeometry()
  let released=0
  texture.addEventListener('dispose',()=>released++)
  useSheet(texture,a);useSheet(texture,b)
  a.dispose();a.dispose();assert.equal(released,0)
  b.dispose();assert.equal(released,1)
  useSheet(texture,b);b.dispose()
  assert.equal(released,2)
})
test('an empty draw skips GPU work but the next camera can draw the same mesh',()=>{
  const scene=new T.Scene(),camera=new T.Camera(),geometry=new T.BoxGeometry(),material=new T.MeshBasicMaterial()
  const mesh=new T.Mesh(geometry,material),group=new T.InstancedMesh(geometry,material,3)
  const seen:T.Object3D[]=[]
  const r={renderBufferDirect(_cam:T.Camera,_scene:T.Scene,_geo:T.BufferGeometry,_mat:T.Material,obj:T.Object3D){seen.push(obj)}} as unknown as T.WebGLRenderer
  installRangeDraws(r)
  const draw=(obj:T.Mesh)=>r.renderBufferDirect(camera,scene,geometry,material,obj,null)
  geometry.setDrawRange(0,0);draw(mesh)
  geometry.setDrawRange(0,6);draw(mesh)
  group.count=0;draw(group)
  group.count=1;draw(group)
  assert.deepEqual(seen,[mesh,group])
})

test('immutable texture pixels rebuild once per new upload and keep their layer dimensions',()=>{
  const pixels=new Uint8Array(48).fill(34)
  const texture=new T.DataArrayTexture(pixels,2,2,3)
  let rebuilds=0
  uploadPixels(texture,()=>{rebuilds++;return pixels.slice()})
  const image=texture.image
  assert.equal(image.data,pixels)
  for(let i=0;i<2;i++){
    const before:T.DataArrayTexture['image']['data']=image.data
    texture.onUpdate!(texture)
    assert.deepEqual([image.width,image.height,image.depth],[2,2,3])
    assert.equal(rebuilds,i)
    const next:T.DataArrayTexture['image']['data']=image.data
    assert.notEqual(next,before)
    assert.deepEqual(next,pixels)
    assert.equal(texture.image.data,next)
    assert.equal(rebuilds,i+1)
  }
})

test('a dense part keeps its size with far fewer triangles, and gets all of them back',()=>{
  const mesh=new T.Mesh(new T.SphereGeometry(.1,120,120)),g=mesh.geometry,all=g.index!
  const fewer=thin(g,.02),box=new T.Box3(),p=new T.Vector3()
  assert.ok(fewer.count<all.count/3)
  for(let i=0;i<fewer.count;i++)box.expandByPoint(p.fromBufferAttribute(g.attributes.position,fewer.getX(i)))
  assert.ok(Math.abs(box.getSize(p).x-.2)<.02)
  lighten(mesh,true)
  assert.ok(g.index!.count<all.count)
  lighten(mesh,false)
  assert.equal(g.index,all)
})
test('wheels are left to the shop, and small parts are left alone',()=>{
  const wheel=new T.Mesh(new T.SphereGeometry(.1,60,60));wheel.name='WheelFL'
  const box=new T.Mesh(new T.BoxGeometry(1,1,1))
  for(const m of [wheel,box]){const all=m.geometry.index;lighten(m,true);assert.equal(m.geometry.index,all)}
})
test('Low groups identical corners without folding positions, normals, sheets or colours at key limits',()=>{
  const geo=new T.BufferGeometry()
  const fields=[
    [-1024,-1024,-1024,-1,-64,0],[1023,1023,1023,1,63,1],
    [1023,1023,1023,1,63,.8],[1023,1023,1023,1,62,1],[1023,1023,1023,0,63,1],
    [1023,1023,1022,1,63,1],[1023,1022,1023,1,63,1],[1022,1023,1023,1,63,1],
    [1023,1023,1024,1,63,1],[1023,1024,-1024,1,63,1],[1023,1023,1023,1,64,1],
    [-1025,-1024,-1024,-1,-64,0],[-1024,-1024,-1024,-1,-65,0]
  ]
  const rows=[...fields,...fields]
  geo.setAttribute('position',new T.Float32BufferAttribute(rows.flatMap(r=>r.slice(0,3)),3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(rows.flatMap(r=>[r[3],r[3],r[3]]),3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(rows.flatMap(r=>[r[4],0]),2))
  geo.setAttribute('color',new T.Float32BufferAttribute(rows.flatMap(r=>[r[5],r[5],r[5]]),3))
  geo.setIndex(rows.flatMap((_,i)=>[0,1,i]))
  const expected=fields.slice(2).flatMap((_,i)=>[0,1,i+2])
  assert.deepEqual(Array.from(thin(geo,1).array),[...expected,...expected])
})

const site=(name:string,x:number,z:number)=>({id:name,name,x,z,radius:20,remove:[]}) as unknown as Landmark
function model(finish:number){
  const g=new T.BoxGeometry(10,20,10)
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(g.attributes.position.count*3).fill(200),3,true))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(g.attributes.normal.array.length),3,true))
  return new T.Mesh(g,Object.assign(new T.MeshStandardMaterial(),{userData:{landmarkFinish:finish}}))
}
test('joined sites stand where each stood, and know their own place',()=>{
  const a=site('marko',100,50),b=site('tasmajdan',300,60)
  const table=new SiteTable([b,a],x=>(x===a.x?3:7)-.115)
  const {geometry:g,spans}=join([{site:a,geometry:model(0).geometry},{site:b,geometry:model(0).geometry}],table)
  assert.deepEqual(spans,[[a.name,0,36],[b.name,36,36]])
  const p=g.attributes.position,s=g.attributes.siteSlot,data=table.texture.image.data!
  assert.ok(s.array instanceof Uint16Array&&g.index!.array instanceof Uint16Array)
  for(const [from,l,y] of [[0,a,3],[24,b,7]] as const)for(let i=from;i<from+24;i++){
    const offset=s.getX(i)*4
    assert.deepEqual(Array.from(data.slice(offset,offset+4)),[l.x-SECTOR/2,y,l.z-SECTOR/2,siteCode(l.id)])
    assert.equal(Math.abs(p.getX(i)-data[offset]),5)
    assert.equal(Math.abs(p.getY(i)-data[offset+1]),10)
    assert.equal(Math.abs(p.getZ(i)-data[offset+2]),5)
  }
  assert.ok(Array.from(g.index!.array.slice(36)).every(k=>k>=24))
})
test('large skyline sectors retain 32-bit faces and place vertices before rounding offsets',()=>{
  const a=site('a',-1192.33333333,-15.11111111)
  const table=new SiteTable([a],()=>74.5533333333)
  const piece={site:a,geometry:model(0).geometry}
  const pos=piece.geometry.attributes.position
  pos.setXYZ(0,40.25,10.125,1.375)
  const {geometry:g}=join(Array(2732).fill(piece),table)
  assert.ok(g.index!.array instanceof Uint32Array)
  assert.equal(g.index!.getX(2731*36),2731*24+piece.geometry.index!.getX(0))
  assert.deepEqual(Array.from(g.attributes.position.array.slice(0,3)),[
    Math.fround(pos.getX(0)+(a.x+SECTOR*1.5)),
    Math.fround(pos.getY(0)+(74.5533333333+.115)),
    Math.fround(pos.getZ(0)+(a.z+SECTOR*.5))
  ])
})
test('a site leaves the skyline for its detailed model and comes back whole',()=>{
  const sites=[site('a',100,50),site('b',300,60)],scene=new T.Scene()
  assert.equal(sectorOf(100,50),sectorOf(300,60))
  const palette={textures:{},common:()=>({})} as unknown as Palette
  const sky=new Skyline(scene,sites,()=>model(0),()=>0,palette)
  sky.show(sites[0],false)
  sky.plan(1000,0,2000,100)
  for(let i=0;i<5;i++)sky.update(50)
  const joined=()=>{const out:T.Mesh[]=[];scene.traverse(o=>{if(o instanceof T.Mesh&&o.geometry.index)out.push(o)});return out}
  const [mesh]=joined(),index=mesh.geometry.index!
  const drawn=()=>{let n=0;for(let i=0;i<index.count;i+=3)if(new Set([index.getX(i),index.getX(i+1),index.getX(i+2)]).size===3)n++;return n}
  assert.equal(drawn(),12)
  sky.show(sites[0],true)
  assert.equal(drawn(),24)
  const original=index.array.slice()
  sky.show(sites[1],false);sky.show(sites[1],false)
  assert.equal(drawn(),12)
  sky.show(sites[0],false)
  assert.equal(drawn(),0)
  sky.show(sites[1],true);sky.show(sites[0],true)
  assert.deepEqual(index.array,original)
  sky.plan(9000,9000,2000,100)
  assert.equal(joined().length,0)
})
