import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plantNovi,rows} from '../src/novi/trees'
import {build,names,BUSH,GIANT,HEDGE,LINDEN} from '../src/novi/trees-mesh'
import {within} from '../src/novi/bloks'
import courts from '../src/novi/courts.json'
import {Buckets,d2Seg,onSeg} from '../src/geo'
import type {Block} from '../src/city'
import type {Collider} from '../src/physics'
import {roads} from './roads'

// A tile of lawn, with the real streets of the district cut into it.
function lawnTile(tx:number,tz:number){
  const ox=tx*512,oz=tz*512,samples=new Uint8Array(512*512).fill(2)
  for(const s of roads.grid.within(ox+256,oz+256,380))for(let d=0;d<=s.length;d+=.5)for(let o=-s.road.width/2-2.2;o<=s.road.width/2+2.2;o+=.5){
    const p=onSeg(s,d/s.length,o),u=Math.floor(p.x-ox),v=Math.floor(p.z-oz)
    if(u>=0&&v>=0&&u<512&&v<512)samples[v*512+u]=1
  }
  const walls=new Buckets<Collider>(28)
  const block={ox,oz,samples,walls,props:{trees:[],street:[],walks:[]},
    sample:(x:number,z:number)=>samples[Math.floor(z-oz)*512+Math.floor(x-ox)],
    addWall:(w:Collider)=>{if(w.kind!=='wall')walls.insert(w,w.x,w.z,w.x,w.z,1)}}
  return block as unknown as Block
}
const tiles=[[-9,1],[-8,-3],[-7,-4],[-11,2],[-6,-1]].map(([x,z])=>lawnTile(x,z))
const planted=tiles.map(block=>plantNovi(block,roads))

test('trees keep clear of carriageways and of sports courts',()=>{
  let count=0
  for(const list of planted)for(const t of list){
    count++
    for(const s of roads.grid.at(t.x,t.z))if(!s.elevated&&!s.road.tunnel)
      assert.ok(Math.sqrt(d2Seg(s,t.x,t.z))-s.road.width/2>.9,`${names[t.novi]} at ${t.x},${t.z} stands in ${s.road.name}`)
    for(const [,,...ring] of courts)assert.ok(!within(ring,t.x,t.z),`${names[t.novi]} at ${t.x},${t.z} on a court`)
  }
  assert.ok(count>2500,'only '+count+' plants')
})

test('stems do not overlap and nothing stands in an iron grate',()=>{
  for(const list of planted){
    const stems=list.filter(t=>t.novi<HEDGE).sort((a,b)=>a.x-b.x)
    stems.forEach((t,i)=>{
      for(let j=i+1;j<stems.length&&stems[j].x-t.x<3;j++)assert.ok(Math.hypot(stems[j].x-t.x,stems[j].z-t.z)>2.9,'crowded at '+t.x)
      assert.ok(t.bed==='none'||t.bed==='grass'||t.bed==='soil')
      assert.ok(t.h>2.8&&t.h<34&&t.w>.8&&t.w<22,`${names[t.novi]} ${t.h} by ${t.w}`)
    })
  }
})

test('planting is the same on every visit',()=>{
  const again=plantNovi(lawnTile(-9,1),roads)
  assert.deepEqual(again.map(t=>[t.x,t.z,t.novi]),planted[0].map(t=>[t.x,t.z,t.novi]))
})

test('every listed boulevard is on the map',()=>{
  for(const row of rows)assert.ok(roads.roads.some(r=>row.street.test(r.name)&&r.points[0].x<-1450),String(row.street))
})

test('models stay within their triangle budget',()=>{
  names.forEach((name,kind)=>{
    for(const level of [0,1,2])assert.ok(build(kind,level).col.every(v=>v>=0&&v<=255),name+' has a colour that overflows')
    const [near,middle,far]=[0,1,2].map(level=>build(kind,level).indices.length/3)
    if(kind===HEDGE||kind===BUSH){assert.ok(near<90&&middle<40,name);return}
    // There is only one of these in the city.
    if(kind===GIANT){assert.ok(near<1500,`${name}: ${near}`);return}
    assert.ok(near<=460&&middle<=140&&far<=32,`${name}: ${near} ${middle} ${far}`)
  })
  const b=build(LINDEN,0)
  assert.ok(b.pos.every(Number.isFinite)&&b.uv.every(v=>v>=0&&v<=1))
})
