import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {roads,raw} from './roads'
import {inside,onSeg,tileKey,inRing,type RawSurface,GRID,TILE,W,XMIN,XMAX,ZMIN,ZMAX} from '../src/geo'
import {hasTile,clearance,serviceClearance,grid,cityGrid,boundary,onMap} from '../src/area'
import {zoneExit} from '../src/zone'
import {landmarks} from '../src/landmarks'
import {graySites} from '../src/landmarks/gray.sites'
import {drives,PlaceBook} from '../src/places'
import {stops} from '../src/taxi/stops'
import {routeBetween} from '../src/navigation'

// Those of the old map may stand near its rim. tests/gray-sites.test.ts looks after them.
const city=landmarks.filter(p=>!graySites.some(g=>g.id===p.id))

test('the elevation grid, the detailed map and the streaming manifest agree',()=>{
  const manifest=JSON.parse(readFileSync('public/map/coverage.json','utf8'))
  assert.deepEqual(manifest.grid,{...grid,columns:W,rows:(ZMAX-ZMIN)/GRID+1})
  assert.deepEqual(manifest.cityGrid,cityGrid)
  assert.equal(roads.land.data.length,manifest.grid.columns*manifest.grid.rows)
  assert.deepEqual(manifest.ring,boundary.map(p=>[p.x,p.z]))
  let twice=0
  for(const [i,a] of boundary.entries()){
    const b=boundary[(i+1)%boundary.length]
    twice+=a.x*b.z-b.x*a.z
    assert.ok(Math.abs(clearance(a.x,a.z))<.000001)
  }
  assert.ok(Math.abs(Math.abs(twice)/2e6-manifest.areaKm2)<.00001)
  assert.ok(manifest.areaKm2>176&&manifest.areaKm2<177)
  const files=[]
  for(let i=XMIN/TILE;i<XMAX/TILE;i++)for(let j=ZMIN/TILE;j<ZMAX/TILE;j++)
    if(hasTile(i,j))files.push(tileKey(i,j)+'.bg')
  assert.equal(files.length,manifest.tilePairs)
  for(const q of ['b','s'])assert.deepEqual(readdirSync('public/map/'+q).filter(f=>f.endsWith('.bg')).sort(),files.sort())
  for(const p of [...boundary,...stops,...city])for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    assert.ok(hasTile(Math.floor((p.x+566*Math.sin(a))/512),Math.floor((p.z+566*Math.cos(a))/512)))
  }
  assert.ok(Math.abs(roads.land.at(792,204)-132.86125)<.001)
})

test('scenic starts stay in the detailed area and the city comes first in the search',()=>{
  const book=new PlaceBook(roads),center={x:792,z:204}
  for(const p of drives)assert.ok(inside(p.x,p.z,25),JSON.stringify(p))
  for(const p of city)if(!p.id.startsWith('airport-'))assert.ok(inside(p.x,p.z,25),p.id)
  for(const [q,expected] of [['Нови Београд','Novi Beograd'],['Dorcol','Dorćol'],['Баново брдо','Banovo brdo'],
      ['Karaburma','Karaburma'],['Вождовац','Voždovac'],['vracar','Vračar'],['Trg republike','Trg republike'],
      ['Звездара','Zvezdara'],['Мали Мокри Луг','Mali Mokri Lug'],['Миријево','Mirijevo'],
      ['Zemun','Zemun'],['Гардош','Gardoš'],['Medakovic','Medaković'],['Раковица','Rakovica'],
      ['Vidikovac','Vidikovac'],['Banjica','Banjica'],['Veliki Mokri Lug','Veliki Mokri Lug'],['Kaludjerica','Kaluđerica'],['Калуђерица','Kaluđerica'],['Cvetkova pijaca','Cvetkova pijaca']]){
    assert.equal(book.search(q,center)[0].title,expected)
  }
  const places=raw('map/places')
  assert.equal(places.length,JSON.parse(readFileSync('public/map/coverage.json','utf8')).places)
  for(const [name,,x,z] of places)assert.ok(inside(x,z,31),name)
  for(const [name,,x,z] of raw('map/places-old'))assert.ok(!inside(x,z,32)&&onMap(x,z),name)
})

test('Zemun, Medaković and the southern districts are mapped on both sides of the motorway',()=>{
  for(const [x,z] of [[-3765,-3823],[-3976,-4257],[-7848,-4367],[2700,3700],[2960,3900],[3640,4080],
      [2383,3901],[5450,5819],[-1557,7075],[-2903,7668],[-2759,9710],[1389,5979],[3685,7866]]){
    assert.ok(inside(x,z,32),x+','+z)
  }
  const districts=raw('map/districts')
  for(const name of ['Zemun','Medaković','Veliki Mokri Lug','Rakovica','Banjica','Žarkovo','Miljakovac','Kumodraž']){
    const hits=districts.filter(([n]:[string])=>n===name)
    assert.equal(hits.length,1,name)
    assert.ok(inside(hits[0][1],hits[0][2],32),name)
  }
})

test('the old map can be reached and left by road, and trips in the city stay out of it',()=>{
  const from=roads.place(792,204)!
  let beyond=0
  for(const [name,x,z] of raw('map/districts')){
    if(inside(x,z))continue
    if(beyond++%8)continue
    assert.ok(routeBetween(roads,from,{x,z,title:name,detail:''}),'No way to '+name)
  }
  assert.ok(beyond>=50)
  // Zemun polje, Borča, Železnik, Resnik
  for(const [x,z] of [[-10742,-6923],[-237,-7482],[-6723,9046],[-228,10728]]){
    assert.ok(!inside(x,z))
    const there=roads.place(x,z)!
    assert.ok(routeBetween(roads,there,{x:from.x,z:from.z,title:'Centre',detail:''}))
  }
  assert.equal(routeBetween(roads,from,{x:grid.east+400,z:0,title:'Off the map',detail:''}),null)
  for(const p of stops.filter((_,i)=>i%7===0)){
    const route=routeBetween(roads,from,{x:p.x,z:p.z,title:p.title,detail:'',heading:p.heading,curb:true})
    assert.ok(route,p.id)
    for(const q of route.points)assert.ok(inside(q.x,q.z,10),p.id)
  }
})

test('free routes between Zemun, the south and the east stay on the detailed map',()=>{
  for(const [start,end] of [['gardos','rakovica'],['altina','kaludjerica'],['petlovo','mali-mokri-lug'],['medakovic','magistrat']]){
    const a=stops.find(s=>s.id===start)!,b=stops.find(s=>s.id===end)!
    for(const [p,q] of [[a,b],[b,a]]){
      const name=p.title+' → '+q.title
      const route=routeBetween(roads,{...p,y:roads.land.at(p.x,p.z)},{...q,detail:q.street,curb:true})
      assert.ok(route?.legs.length,name)
      for(const point of route.points)assert.ok(inside(point.x,point.z,10),name)
    }
  }
})

test('boards mark the way out of the taxi zone',()=>{
  let boards=0
  for(const road of roads.roads)for(const s of road.segments){
    const sign=zoneExit(s)
    if(!sign)continue
    const p=onSeg(s,sign.t)
    assert.ok(Math.abs(serviceClearance(p.x,p.z)-20)<.6,road.name)
    assert.ok(!sign.rev||!road.one)
    boards++
  }
  assert.ok(boards>=100)
})

test('Savsko jezero and the beaches on both shores stay on the detailed map',()=>{
  const lake=roads.water.find(([ring])=>inRing(-4850,2650,ring))
  assert.ok(lake)
  const beaches=roads.beaches.filter(([r])=>r[0]< -4000&&r[0]> -7000&&r[1]>2300&&r[1]<3800)
  assert.equal(beaches.length,5)
  for(const [r] of [lake,...beaches]){
    for(let i=0;i<r.length;i+=2)assert.ok(inside(r[i],r[i+1],32))
  }
  // Check both the overview and the streamed surface, including the
  // previously grey west end. Coordinates in a surface tile are decimetres.
  const tiles=new Set<string>()
  for(const [r] of beaches)for(let j=0;j<r.length;j+=2){
    const tx=Math.floor(r[j]/TILE),tz=Math.floor(r[j+1]/TILE)
    tiles.add(tileKey(tx,tz))
  }
  for(const key of tiles){
    const surface:RawSurface=raw('map/s/'+key)
    assert.ok(surface[2].some(([type])=>type===9),key)
  }
  const book=new PlaceBook(roads),from=roads.place(792,204)!
  for(const title of ['Ada Ciganlija','Savsko jezero','Plaža Ada','Makiška strana','Ada · Zapadna brana',
      'Kulturni centar Čukarica','Opština Čukarica']){
    const result=book.search(title,{x:0,z:0})[0]
    assert.equal(result.title,title)
    assert.ok(result.landmark&&inside(result.x,result.z,32))
    assert.ok(!roads.isWater(result.x,result.z))
    const route=routeBetween(roads,from,result)
    assert.ok(route?.legs.length,title)
    for(const point of route.points)assert.ok(inside(point.x,point.z,10),title)
  }
})
