import {test} from 'node:test'
import assert from 'node:assert/strict'
import {footway,verges} from '../src/city-trees/rows'
import {KERB_GRASS,kerbGrass} from '../src/novi/verges'
import {roads} from './roads'

const named=(name:string)=>roads.roads.filter(r=>r.name===name).flatMap(r=>r.segments).filter(s=>!s.elevated)

test('the main streets of Novi Beograd have grass at the kerb and the path behind it',()=>{
  for(const name of ['Jurija Gagarina','Bulevar Mihajla Pupina','Bulevar Zorana Đinđića','Omladinskih brigada']){
    const list=named(name).filter(s=>s.a.x<-1450&&s.road.idx>=4),grass=list.filter(kerbGrass)
    assert.ok(grass.length>list.length*.8,`${name}: ${grass.length} of ${list.length}`)
    const s=grass.find(s=>s.road.idx!==7&&s.road.idx!==9&&!s.road.tunnel&&!(s.road.bits&8))!
    assert.ok(footway(roads,s,1)[0]>KERB_GRASS,name)
  }
})
test('the old city has no such strips',()=>{
  for(const s of named('Resavska'))assert.ok(!kerbGrass(s))
})
test('strips stay inside sensible widths and have a finite place',()=>{
  const strips=verges(roads,-9*512,512)
  assert.ok(strips.length>6*20,'only '+strips.length/6)
  assert.ok(strips.every(Number.isFinite))
  for(let i=0;i<strips.length;i+=6)assert.ok(strips[i+4]>1&&strips[i+4]<=24,'width '+strips[i+4])
})
