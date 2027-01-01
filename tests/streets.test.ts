import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { d2Line, d2Seg, decode, inFootprints, inRing, mix, rings, type RawBuilding } from '../src/geo'
import { passages, span } from '../src/passages'
import { level } from '../src/spans/decks'
import { Builder } from '../src/mesh'
import type { Collider } from '../src/physics'
import { streetLevel } from '../src/landmarks/ground-plans'
import * as places from '../src/places'
import { streetStarts,PlaceBook } from '../src/places'
import { inService } from '../src/area'
import { makeFare,approach } from '../src/taxi/dispatch'
import {roads} from './roads'

test('footprint bounds preserve the polygon test at edges, corners and recesses',()=>{
  const sites:[number,number][][]=[
    [[-6,1],[-4,-2],[1,-2],[1,4],[-2,1],[-4,4]],
    [[3,1],[5,0],[6,3],[4,4]]
  ]
  const contains=inFootprints(sites),rings=sites.map(site=>site.flat())
  for(let x=-7;x<=7;x+=.25)for(let z=-3;z<=5;z+=.25){
    assert.equal(contains(x,z),rings.some(ring=>inRing(x,z,ring)))
  }
})

test('Guide streets and map searches land on the same named roads and can offer a reachable pickup',()=>{
  const book=new PlaceBook(roads)
  for(const [slug,p] of streetStarts){
    assert.equal(book.search(p.title,{x:790,z:206})[0],p)
    const start=roads.place(p.x,p.z,p.heading)!
    const expected=({'vasina':'Vase Čarapića','merkator':'Bulevar umetnosti','kaplari':'Milentija Popovića','prolaz':'Studentski trg'} as Record<string,string>)[slug]??p.title
    assert.equal(start.road.name,expected)
    assert.ok(Math.cos(start.heading-p.heading!)>.96)
    assert.ok(Math.hypot(start.x-p.x,start.z-p.z)<8)
    const fare=makeFare(roads,start,2,undefined,1)
    if(!inService(start.x,start.z)){assert.equal(fare,undefined,slug);continue}
    assert.ok(fare&&approach(roads,start,fare.pickup),slug)
  }
})
test('nothing in the game address or on the map can place the taxi',()=>{
  assert.equal('streetFromLink' in places,false)
  const main=readFileSync('src/main.ts','utf8'),map=readFileSync('src/city-map.ts','utf8')
  assert.doesNotMatch(main,/location\.(search|hash)|URLSearchParams/)
  assert.doesNotMatch(map,/goPlace|Start here/)
  // The development build keeps its own hook for captures and checks.
  assert.match(main,/import\.meta\.env\.DEV\)Object\.assign\(window,\{game:\{go,/)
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
    assert.ok(Math.min(...gaps)>2.72,'PMF lacks lateral clearance for '+id+' at '+Math.min(...gaps))
    if(id>=569310274&&id<=569310277)assert.ok(Math.min(...gaps)<3.67,'Missing covered way wall at '+id)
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


test('The yard lane behind Cetinjska 15 stops short of the footpath to the foot tunnel',()=>{
  const lane=roads.roads.find(r=>r.id===415643948)!
  assert.ok(Math.hypot(lane.points[0].x-437.8,lane.points[0].z+920.2)<.01)
  assert.deepEqual(lane.segments.map(s=>s.i),[3,4,5,6,7])
  assert.equal(lane.points[0].links.length,1)
  assert.ok(lane.points.every(p=>p.x>437))
})

test('The service lane of Dvadeset sedmog marta runs between two wings and under a deck',()=>{
  const blocks:RawBuilding[]=JSON.parse(gunzipSync(readFileSync('public/map/b/2_-1.bg')).toString())
  const split=passages('2_-1',blocks)
  assert.equal(split.length,blocks.length+2)
  assert.equal(passages('2_-2',blocks),blocks)
  const ring=(from:RawBuilding[],id:number)=>decode(rings(from.find(b=>b[0]===id)![5])[0],1024,-512)
  const area=(r:{x:number,z:number}[])=>Math.abs(r.reduce((n,p,i)=>n+p.x*r[(i+1)%r.length].z-p.z*r[(i+1)%r.length].x,0))*.5
  const wings=[839469592,-839469592].map(id=>ring(split,id))
  // The three pieces cover the outline they replace, and the shops stay on their edge.
  assert.ok(Math.abs(area(ring(blocks,839469592))-area(ring(split,span))-wings.reduce((n,r)=>n+area(r),0))<.2)
  assert.deepEqual((split.find(b=>b[0]===839469592)![7]||[]).map(s=>[s[0],s[3]]),[[1,'Izlog'],[1,'Lilly'],[1,'Fly Fly Travel']])
  // The lane is the line between the ends of its two mapped halves. The shop
  // wall stands 2.4 m from it and the far wall 3.8 m, beyond the parked row.
  const a=roads.roads.find(r=>r.id===839469591)!.points.at(-1)!,b=roads.roads.find(r=>r.id===207370093)!.points[0]
  wings.forEach((wall,side)=>{
    for(let i=0;i<=24;i++){
      const x=mix(a.x,b.x,i/24),z=mix(a.z,b.z,i/24)
      const gap=Math.sqrt(Math.min(...wall.map((p,j)=>d2Line(x,z,p,wall[(j+1)%wall.length]))))
      assert.ok(Math.abs(gap-(side?3.8:2.4))<.07,'Passage wall at '+gap)
    }
  })
})

test('Viaduct rails keep their feet over cars on the roads below',()=>{
  const rails=(id:number,from:number,to:number)=>{
    const walls:Collider[]=[]
    for(const s of roads.byId.get(id)!.segments.slice(from,to))level(s,roads,new Builder(),new Builder(),new Builder(),new Builder(),c=>walls.push(c))
    return walls.filter(w=>w.kind==='wall'&&String(w.id).startsWith('deck'))
  }
  // The raised flyover carries whole rails, a lorry's height over the link.
  const high=rails(41411820,1,4)
  assert.ok(high.length>=6)
  for(const w of high)if(w.kind==='wall')
    for(const t of [0,.5,1]){
      const x=mix(w.x1,w.x2,t),z=mix(w.z1,w.z2,t)
      if(roads.grid.at(x,z).some(s=>!s.elevated&&d2Seg(s,x,z)<(s.road.width/2)**2))assert.ok(w.y-roads.land.at(x,z)>4.5,String(w.id))
    }
  // A ramp that comes down across another road still needs its rail in two.
  assert.deepEqual(rails(593948561,3,4).filter(w=>/_-1(_1)?$/.test(String(w.id))).map(w=>w.id),['deck593948561_3_-1','deck593948561_3_-1_1'])
})
