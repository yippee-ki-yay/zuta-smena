import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {oldTownBoxes,oldTownBushes,oldTownClear,oldTownPlants,oldTownSites,oldTownTrees,oldTownView} from '../src/landmarks/old-town.sites'
import {stops} from '../src/taxi/stops'
import {roads} from './roads'

test('every historic building is baked and replaces its own outlines',()=>{
  const ways=oldTownSites.flatMap(s=>s.remove)
  assert.equal(new Set(ways).size,ways.length)
  for(const s of oldTownSites)assert.ok(existsSync(new URL(`../public/landmarks/${s.id}.lm`,import.meta.url)),s.id)
})
test('plants, railings and pedestals stand off every carriageway',()=>{
  const free=(x:number,z:number,name:string)=>{
    const near=roads.snap(x,z,30)
    if(near)assert.ok(near.distance>near.seg.road.width/2+.3,`${name} ${x},${z}: ${near.distance}`)
  }
  for(const [x,z] of [...oldTownTrees,...oldTownPlants,...oldTownBushes])free(x,z,'plant')
  for(const [x,z,turn,length] of oldTownBoxes)for(const t of [-.5,0,.5])free(x+Math.cos(turn)*length*t,z+Math.sin(turn)*length*t,'box')
})
test('cleared yards keep off the taxi ranks, and views stay open',()=>{
  for(const s of stops)assert.ok(!oldTownClear(s.x,s.z),s.id)
  assert.ok(oldTownClear(-606,-890));assert.ok(!oldTownClear(-660,-915))
  assert.ok(oldTownView(-610,2420));assert.ok(!oldTownView(-500,2420))
})
