import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {savaHillsSites,savaHillsBoxes,savaHillsClear,savaHillsView} from '../src/landmarks/sava-hills.sites'
import {stops} from '../src/taxi/stops'

test('every model of the Sava hills is baked',()=>{
  for(const s of savaHillsSites)assert.ok(existsSync(new URL(`../public/landmarks/${s.id}.lm`,import.meta.url)),s.id)
})
test('the station forecourt is clear, the road and the taxi rank are not',()=>{
  assert.ok(savaHillsClear(-548,1850));assert.ok(savaHillsClear(-700,1780))
  assert.ok(!savaHillsClear(-545,1873));assert.ok(!savaHillsClear(-800,1800))
  // Every corner of the area gives an answer.
  for(let x=-760;x<=-375;x+=.7)for(const z of [1690,1800,1900,1968]){savaHillsClear(x,z);savaHillsView(x,z)}
  for(const s of stops)assert.ok(!savaHillsClear(s.x,s.z),s.id)
})
test('solid parts beside BIGZ stand off the carriageway and the rails',()=>{
  assert.equal(savaHillsBoxes.length,3)
  for(const [x,z] of savaHillsBoxes.slice(1)){
    // Between the front of the building and the tram track, 9 m out.
    const out=-.3508*(x+1088.7)-.9364*(z-1408.1)
    assert.ok(out>3&&out<6,`${out}`)
  }
})
