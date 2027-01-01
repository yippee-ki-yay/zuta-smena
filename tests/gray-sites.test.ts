import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {roads,raw} from './roads'
import {inside,TILE} from '../src/geo'
import {hasTile} from '../src/area'
import {graySites} from '../src/landmarks/gray.sites'
import {airportSites} from '../src/landmarks/airport.sites'
import {PlaceBook} from '../src/places'
import type {RawBuilding} from '../src/geo'

test('the landmarks beyond the taxi zone replace a building of the old map where they stand',()=>{
  for(const s of [...graySites,...airportSites]){
    assert.ok(!inside(s.x,s.z,0),s.id)
    assert.ok(hasTile(Math.floor(s.x/TILE),Math.floor(s.z/TILE)),s.id)
    assert.ok(existsSync('public/landmarks/'+s.id+'.lm'),s.id)
  }
  for(const s of graySites){
    const tx=Math.floor(s.x/TILE),tz=Math.floor(s.z/TILE),found=new Set<number>()
    for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++)if(hasTile(i,j))for(const b of raw(`map/b/${i}_${j}`) as RawBuilding[]){
      if(!s.remove.includes(b[0]))continue
      const r=(Array.isArray(b[5][0])?b[5][0]:b[5]) as number[]
      let near=Infinity
      for(let k=0;k<r.length;k+=2)near=Math.min(near,Math.hypot(i*TILE+r[k]/10-s.x,j*TILE+r[k+1]/10-s.z))
      assert.ok(near<160,`${s.id}: ${b[0]} is ${near|0} m away`);found.add(b[0])
    }
    assert.deepEqual([...found].sort(),[...s.remove].sort(),s.id)
  }
})

test('the search on the map finds each of them',()=>{
  const book=new PlaceBook(roads),center={x:792,z:204}
  for(const [q,id] of [['IKEA','ikea'],['Nacionalni stadion','surcin-stadion'],['Opština Surčin','surcin-opstina'],['Šećer sokak','surcin-opstina'],['Restoran Balkan','avala-restorani'],['Crkva Svetog Nikole Ostružnica','ostruznica-crkva'],['Crkva Svete Petke Ovča','ovca-crkva']]){
    const s=graySites.find(s=>s.id===id)!,hit=book.search(q,center)[0]
    assert.ok(hit&&Math.hypot(hit.x-s.x,hit.z-s.z)<200,`${q}: ${hit?.title}`)
  }
})
