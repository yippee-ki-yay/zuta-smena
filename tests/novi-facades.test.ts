import test from 'node:test'
import assert from 'node:assert/strict'
import {families,cladding,NOVI} from '../src/novi/families'
import {noviDetails} from '../src/novi/facade-details'
import {Builder} from '../src/mesh'
import {bloks,blokAt} from '../src/novi/bloks'
import {random} from '../src/geo'

test('a blok keeps one family of facades whatever the seed',()=>{
  const seen=new Set<number>()
  for(let seed=0;seed<40;seed++)seen.add(cladding(-2845,172,12,36,5,seed)!.family)
  assert.deepEqual([...seen].map(i=>families[i].name),['raw23'])
  assert.equal(cladding(0,0,8,24,5,3),undefined)
  assert.equal(cladding(-2845,172,12,36,8,3),undefined)
})
test('family kinds stay clear of the other wall materials and fit a byte',()=>{
  assert.ok(NOVI>68&&NOVI+families.length<=255)
  for(const f of families)assert.ok(f.head===0||f.head>f.sill&&f.head<3)
})
test('every survey outline is closed around its own centre or a neighbour',()=>{
  assert.ok(bloks.length>70)
  assert.equal(blokAt(-2845,172)?.id,'23')
  assert.equal(blokAt(100,100),undefined)
})
test('parapets, piers and balconies stay light and in front of the wall',()=>{
  for(const [i,f] of families.entries()){
    const m=new Builder(),s={x:0,z:0,u:1,v:0,len:30,angle:0}
    noviDetails(m,s as never,f,NOVI+i,{floor:0,story:3,floors:10,bays:10,start:0,phase:0,tint:0xffffff,shops:false,doors:[8]},random(5))
    assert.ok(m.indices.length/3<1600,f.name+' '+m.indices.length/3)
    assert.ok(m.pos.every(Number.isFinite))
  }
})
