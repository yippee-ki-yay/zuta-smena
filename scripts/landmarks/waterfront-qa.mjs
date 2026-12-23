// Run with node --import tsx scripts/landmarks/waterfront-qa.mjs
import {strict as assert} from 'node:assert'
import {readdirSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {shore,bankCurbs} from '../../src/shore.ts'
import {Builder} from '../../src/mesh.ts'
import {CURB,SEA,TILE,rings,d2Seg} from '../../src/geo.ts'
import {loadRoads} from '../roads.mjs'
import {waterfrontTrees,waterfrontBoxes} from '../../src/landmarks/waterfront.sites.ts'
import {taxiParkingReserved} from '../../src/taxi/stops.ts'

const roads=loadRoads(),h=roads.land
const root=new URL('../../public/map/s/',import.meta.url)
let sections=0,hidden=0,polys=0
const districts=new Set(['-2_-3.bg','-3_0.bg','-3_1.bg','-7_-8.bg'])
for(const file of readdirSync(root)){
  if(!file.endsWith('.bg'))continue
  const [ox,oz]=file.slice(0,-3).split('_').map(q=>q*TILE)
  const [,edges,areas]=JSON.parse(gunzipSync(readFileSync(new URL(file,root))))
  const water=areas.filter(([type])=>type===4).map(([,shape])=>shape)
  if(!water.length)continue
  const keep=new Set(bankCurbs(edges,water))
  for(const edge of edges){
    if(keep.has(edge))continue
    hidden++
    assert.deepEqual(edge.slice(0,2),edge.slice(-2),'A real road approach was hidden')
  }
  const b=new Builder()
  for(const shape of water){
    polys++
    for(const line of rings(shape)){
      const points=[]
      for(let j=0;j<line.length;j+=2){
        const x=ox+.1*line[j],z=oz+.1*line[j+1]
        points.push([x,Math.max(SEA,h.at(x,z)-2.12),z])
      }
      shore(line,shape,water,points,0,h,b)
    }
  }
  assert.ok(b.pos.every(Number.isFinite))
  assert.equal(b.indices.length%12,0)
  for(let i=0;i<b.pos.length;i+=24){
    sections++
    assert.ok(b.pos[i+4]>b.pos[i+1],file+' inverted waterline')
    assert.ok(b.norm[i+13]>=0,file+' inverted cap')
    for(const j of [i+3,i+15]){
      const [x,y,z]=b.pos.slice(j,j+3)
      assert.ok(y<h.at(x,z)+CURB,file+' cap above pavement')
    }
  }
  if(b.size>0)districts.delete(file)
}
assert.equal(districts.size,0,'Missing shore at Zemun, Beton Hala or waterfront')
console.log(polys,'water polygons,',sections,'bank sections,',hidden,'submerged curb loops omitted')

const objects=[...waterfrontBoxes,...waterfrontTrees.map(([x,z,t])=>[x,z,0,.3,.3,t])]
let margin=Infinity
for(const [x,z,a,w,d] of objects){
  const c=Math.cos(a),s=Math.sin(a)
  for(const u of [-w*.5,0,w*.5])for(const v of [-d*.5,0,d*.5]){
    const X=x+c*u-s*v,Z=z+s*u+c*v
    assert.ok(!taxiParkingReserved(X,Z),'Blocked boarding bay at '+[X,Z])
    for(const q of roads.grid.within(X,Z,11)){
      if(q.elevated)continue
      const e=Math.sqrt(d2Seg(q,X,Z))-q.road.width*.5
      assert.ok(e>0,'Furniture intrudes on road '+q.road.id+' at '+[X,Z])
      margin=Math.min(e,margin)
    }
  }
}
console.log(objects.length,'objects, minimum sampled road clearance',margin.toFixed(2),'m')

