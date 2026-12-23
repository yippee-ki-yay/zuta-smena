import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {addresses} from '../src/addresses'
import {postal} from '../src/shopfronts'
import {frontagePlan} from '../src/entrances'
import {rings,type RawBuilding,type Shop} from '../src/geo'

test('separate a mapped apartment entrance from a commercial bay without losing either address',()=>{
  const bakery:Shop=[2,500,0,'Pekara']
  const {shops,doors}=frontagePlan(9,[bakery],[[2,350,2,'47A']])
  assert.equal(shops.length,1)
  assert.equal(shops[0].shop[3],'Pekara')
  assert.ok(shops[0].left>doors[0].at+1)
  assert.equal(doors[0].label,'47A')
  assert.equal(doors[0].plateOnly,false)
  assert.ok(Math.abs(doors[0].at-3.15)<.001)
})
test('address plates share a shop entrance on narrow properties',()=>{
  const {shops,doors}=frontagePlan(3,[[0,640,4,'Trafika']],[[0,355,1,'72']])
  assert.equal(shops.length,1)
  assert.equal(doors[0].plateOnly,true)
  assert.ok(doors[0].at>=shops[0].left)
  assert.ok(doors[0].at<=shops[0].right)
})
test('map entrances have valid fractions and reference edges in the corresponding OSM rings',()=>{
  const stats=JSON.parse(readFileSync('public/map/buildings.json','utf8'))
  let numbered=0,total=0,labels=0,maxHeight=0
  const counts=[0,0,0]
  for(const f of readdirSync('public/map/b').filter(f=>f.endsWith('.bg'))){
    const raw=JSON.parse(gunzipSync(readFileSync('public/map/b/'+f)).toString()) as RawBuilding[]
    const plates=new Set<string>()
    let signs=0
    for(const b of raw){
      if(addresses[b[0]]?.board)signs++
      if(b[7]){
        signs+=b[7].length
        if(b[7].some(t=>postal(t[3],t[4])))for(const label of ['01','02','03'])plates.add(label)
      }
      for(const [edge,fraction,kind,label] of b[10]??[]){
        total++
        assert.ok(edge>=0&&2*edge<rings(b[5])[0].length)
        assert.ok(fraction>=0&&fraction<=1000)
        assert.ok(kind>=0&&kind<=2)
        counts[kind]++
        if(label){plates.add(label);numbered++}
      }
    }
    labels+=plates.size
    maxHeight=Math.max(maxHeight,Math.ceil((signs+Math.ceil(plates.size/4))/4)*56)
  }
  assert.equal(total,counts.reduce((a,b)=>a+b))
  assert.deepEqual(counts,[stats.inferred_entries,stats.address_nodes,stats.entrance_nodes])
  assert.equal(numbered,stats.numbered_entries)
  assert.ok(labels>10000)
  assert.ok(maxHeight<=8192,'Address atlas must fit in the texture limit')
})
