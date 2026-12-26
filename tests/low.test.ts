import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as T from 'three'
import {lighten,thin} from '../src/render/low'
import {join,Skyline,sectorOf} from '../src/landmarks/skyline'
import type {Landmark} from '../src/landmarks/runtime'
import type {Palette} from '../src/materials'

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

const site=(name:string,x:number,z:number)=>({id:name,name,x,z,radius:20,remove:[]}) as unknown as Landmark
function model(finish:number){
  const g=new T.BoxGeometry(10,20,10)
  g.setAttribute('color',new T.BufferAttribute(new Uint8Array(g.attributes.position.count*3).fill(200),3,true))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(g.attributes.normal.array.length),3,true))
  return new T.Mesh(g,Object.assign(new T.MeshStandardMaterial(),{userData:{landmarkFinish:finish}}))
}
test('joined sites stand where each stood, and know their own place',()=>{
  const a=site('a',100,50),b=site('b',300,60),{geometry:g,spans}=join([{site:a,geometry:model(0).geometry,y:3},{site:b,geometry:model(0).geometry,y:7}],200,0,id=>id==='a'?2:33)
  assert.deepEqual([spans[0][0],spans[1][0],spans[1][1]],['a','b',36])
  const p=g.attributes.position,s=g.attributes.site
  for(const [from,l,y,code] of [[0,a,3,2],[24,b,7,33]] as const)for(let i=from;i<from+24;i++){
    assert.deepEqual([s.getX(i),s.getY(i),s.getZ(i),s.getW(i)],[l.x-200,y,l.z,code])
    assert.equal(Math.abs(p.getX(i)-s.getX(i)),5)
    assert.equal(Math.abs(p.getY(i)-s.getY(i)),10)
  }
  assert.ok(Array.from(g.index!.array.slice(36)).every(k=>k>=24))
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
  sky.show(sites[1],false);sky.show(sites[1],false)
  assert.equal(drawn(),12)
  sky.plan(9000,9000,2000,100)
  assert.equal(joined().length,0)
})
