import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { d2Line, decode, rings, type RawBuilding } from '../src/geo'
import { streetLevel } from '../src/landmarks/ground-plans'
import { streetStarts,streetFromLink,PlaceBook } from '../src/places'
import { makeFare,approach } from '../src/taxi/dispatch'
import {roads} from './roads'

test('Street links and map searches land on the same named roads and can offer a reachable pickup',()=>{
  const book=new PlaceBook(roads)
  for(const [slug,p] of streetStarts){
    assert.equal(streetFromLink('?street='+slug),p)
    assert.equal(book.search(p.title,{x:790,z:206})[0],p)
    const start=roads.place(p.x,p.z,p.heading)!
    const expected=({'vasina':'Vase Čarapića','merkator':'Bulevar umetnosti','kaplari':'Milentija Popovića','prolaz':'Studentski trg'} as Record<string,string>)[slug]??p.title
    assert.equal(start.road.name,expected)
    assert.ok(Math.cos(start.heading-p.heading!)>.96)
    assert.ok(Math.hypot(start.x-p.x,start.z-p.z)<8)
    const fare=makeFare(roads,start,2,undefined,1)
    assert.ok(fare&&approach(roads,start,fare.pickup),slug)
  }
  for(const query of ['','?street=','?x=vasina','?street=unlisted','?street=12%2C15','?street=toString']){
    assert.equal(streetFromLink(query),undefined)
  }
})

test('Both Studentski trg lanes clear the two covered passages and the open court at PMF',()=>{
  const rings=streetLevel(-16766243,[])
  assert.equal(rings.length,27) // two wings, three enclosed courts and 22 piers
  for(const id of [569310274,569310275,569310276,569310277,1227482936,1227482937,1227482938,1227482939]){
    const lane=roads.roads.find(r=>r.id===id)!
    assert.ok(lane.one&&!lane.tunnel)
    const gaps=lane.segments.flatMap(({a,b})=>Array.from({length:51},(_,i)=>{
      const x=a.x+(b.x-a.x)*i/50,z=a.z+(b.z-a.z)*i/50
      return Math.sqrt(Math.min(...rings.flatMap(r=>r.map((p,j)=>d2Line(x,z,p,r[(j+1)%r.length])))))
    }))
    assert.ok(Math.min(...gaps)>1.94,'PMF lacks lateral clearance for '+id+' at '+Math.min(...gaps))
    if(id>=569310274&&id<=569310277)assert.ok(Math.min(...gaps)<2.85,'Missing covered way wall at '+id)
  }
})

test('The Rajićeva garage mouth clears both lanes to the endpoint on Kralja Petra',()=>{
  const blocks:RawBuilding[]=JSON.parse(gunzipSync(readFileSync('public/map/b/-1_-3.bg')).toString())
  const id=38575554
  const ring=decode(rings(blocks.find(b=>b[0]===id)![5])[0],-512,-1536)
  const wall=streetLevel(id,[ring])[0]
  assert.equal(wall.length,ring.length+4)
  const driveway=roads.roads.find(r=>r.id===610050176)!
  for(const p of driveway.points){
    const gap=Math.sqrt(Math.min(...wall.map((a,i)=>d2Line(p.x,p.z,a,wall[(i+1)%wall.length]))))
    assert.ok(gap>3.1,'Exit has insufficient clearance '+gap)
  }
})

test('Nušićeva 21 has walls on both sides of the opening over delivery lane 1218860233',()=>{
  const plots=streetLevel(393068171,[])
  assert.equal(plots.length,2)
  for(let j=0;j<=100;j++){
    const t=j/100
    for(const ring of plots){
      const d=Math.sqrt(Math.min(...ring.map((a,i)=>d2Line(291.74-4.74*t,-547.97-7.31*t,a,ring[(i+1)%ring.length]))))
      assert.ok(d>3.05&&d<3.32,'Wall outside portal clearance '+d)
    }
  }
})

test('The D59B side lane stays open underneath the upper floor at Kralja Petra 70',()=>{
  const blocks:RawBuilding[]=JSON.parse(gunzipSync(readFileSync('public/map/b/-1_-3.bg')).toString())
  const id=392651895
  const ring=decode(rings(blocks.find(b=>b[0]===id)![5])[0],-512,-1536)
  const [a,b,c,d]=streetLevel(id,[ring])[0]
  assert.deepEqual([a,d],[ring[0],ring[3]])
  for(const v of [ring[1],ring[2]])assert.ok(Math.abs(Math.sqrt(d2Line(v.x,v.z,b,c))-1.5)<.01)
})

test('Cara Dušana 62 and 64 retain solid walls along both sides of their service roads',()=>{
  const blocks:RawBuilding[]=JSON.parse(gunzipSync(readFileSync('public/map/b/0_-3.bg')).toString())
  const ground=(id:number)=>streetLevel(id,rings(blocks.find(b=>b[0]===id)![5]).map(r=>decode(r,0,-1536)))
  const plots=[...ground(393057209),...ground(473148380)]
  assert.equal(plots.length,3)
  function clearance(x:number,z:number){
    return Math.sqrt(Math.min(...plots.flatMap(r=>r.map((p,i)=>d2Line(x,z,p,r[(i+1)%r.length])))))
  }
  for(let i=0;i<=100;i++){
    const t=i/100
    const gap=clearance(201.907+9.928*t,-1275.195+7.622*t)
    assert.ok(gap>3.29&&gap<4.32,'Cross lane is blocked or missing an inside wall, distance '+gap)
    const side=clearance(197.6+24*t,-1269.5-31.6*t)
    assert.ok(side>2.4&&side<4.4,'Side road lost clearance or a wing, distance '+side)
  }
})

