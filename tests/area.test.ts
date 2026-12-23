import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {roads,raw} from './roads'
import {angle,dist,inside,onSeg,tileKey,GRID,TILE,W,XMIN,XMAX,ZMIN,ZMAX} from '../src/geo'
import {hasTile,clearance,grid,boundary,mapFocus} from '../src/area'
import {leavingZone,returnLane,zoneExit} from '../src/zone'
import {landmarks} from '../src/landmarks'
import {drives,PlaceBook} from '../src/places'
import {stops} from '../src/taxi/stops'
import {routeBetween} from '../src/navigation'

test('the cropped elevation grid, scenery margins and streaming manifest agree',()=>{
  const manifest=JSON.parse(readFileSync('public/map/coverage.json','utf8'))
  assert.deepEqual(manifest.grid,{...grid,columns:W,rows:(ZMAX-ZMIN)/GRID+1})
  assert.equal(roads.land.data.length,manifest.grid.columns*manifest.grid.rows)
  assert.deepEqual(manifest.ring,boundary.map(p=>[p.x,p.z]))
  let twice=0
  for(const [i,a] of boundary.entries()){
    const b=boundary[(i+1)%boundary.length]
    twice+=a.x*b.z-b.x*a.z
    assert.ok(Math.abs(clearance(a.x,a.z))<.000001)
  }
  assert.ok(Math.abs(Math.abs(twice)/2e6-manifest.areaKm2)<.00001)
  assert.ok(manifest.areaKm2>55&&manifest.areaKm2<70)
  const files=[]
  for(let i=XMIN/TILE;i<XMAX/TILE;i++)for(let j=ZMIN/TILE;j<ZMAX/TILE;j++)
    if(hasTile(i,j))files.push(tileKey(i,j)+'.bg')
  assert.equal(files.length,manifest.tilePairs)
  for(const q of ['b','s'])assert.deepEqual(readdirSync('public/map/'+q).filter(f=>f.endsWith('.bg')).sort(),files.sort())
  for(const p of [...boundary,...stops,...landmarks])for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    assert.ok(hasTile(Math.floor((p.x+566*Math.sin(a))/512),Math.floor((p.z+566*Math.cos(a))/512)))
  }
  assert.ok(Math.abs(roads.land.at(792,204)-132.86125)<.001)
})

test('panning at street zoom keeps the taxi zone on screen at each corner',()=>{
  for(const x of [XMIN,XMAX,-6863,3471,0]){
    for(const z of [ZMIN,ZMAX,4255,1308,0]){
      for(const margin of [0,11,122,745]){
        const c=mapFocus(x,z,margin)
        assert.ok(clearance(c.x,c.z)>=-margin-1e-5)
        if(inside(x,z))assert.deepEqual(c,{x,z})
      }
    }
  }
})

test('search, scenic starts and all local landmarks stay inside the new perimeter',()=>{
  const book=new PlaceBook(roads),center={x:792,z:204}
  for(const p of [...landmarks,...drives])assert.ok(inside(p.x,p.z,25),JSON.stringify(p))
  for(const [q,expected] of [['Нови Београд','Novi Beograd'],['Dorcol','Dorćol'],['Баново брдо','Banovo brdo'],
      ['Karaburma','Karaburma'],['Вождовац','Voždovac'],['vracar','Vračar'],['Trg republike','Trg republike']]){
    assert.equal(book.search(q,center)[0].title,expected)
  }
  for(const [,x,z] of raw('map/districts'))assert.ok(inside(x,z))
  const places=raw('map/places')
  assert.equal(places.length,JSON.parse(readFileSync('public/map/coverage.json','utf8')).places)
  for(const [name,,x,z] of places)assert.ok(inside(x,z,31),name)
  const from=roads.place(center.x,center.z)!
  for(const [x,z] of [[-3833,-4244],[-601,-7489],[-3498,5654],[1357,5903],[4467,2383],[2595,-2610]]){
    assert.equal(inside(x,z),false)
    assert.equal(routeBetween(roads,from,{x,z,title:'Outside',detail:''}),null)
  }
})

test('every outward crossing including one-way exits has a legal lane facing back into town',()=>{
  let count=0,oneWay=0,boards=0
  for(const road of roads.roads)for(const s of road.segments){
    const sign=zoneExit(s)
    if(sign){
      const p=onSeg(s,sign.t)
      assert.ok(Math.abs(clearance(p.x,p.z)-20)<.6,road.name)
      assert.ok(!sign.rev||!road.one)
      boards++
    }
    if(inside(s.a.x,s.a.z)===inside(s.b.x,s.b.z))continue
    const rev=!inside(s.a.x,s.a.z)
    if(road.one&&rev)continue
    let lo=rev?1:0,hi=1-lo
    for(let k=0;k<16;k++){
      const u=(lo+hi)/2,p=onSeg(s,u)
      if(inside(p.x,p.z))lo=u
      else hi=u
    }
    const out={...onSeg(s,hi),heading:angle({seg:s,rev}),y:roads.height(s,hi)}
    const lane=returnLane(roads,out)
    assert.ok(lane,'No inbound road from '+road.id)
    assert.ok(dist(lane,out)<900)
    assert.equal(roads.ground(lane.x,lane.z,lane.y).surface,'road')
    assert.ok(inside(lane.x,lane.z,60))
    assert.ok(inside(lane.x+Math.sin(lane.heading)*42,lane.z-Math.cos(lane.heading)*42,60))
    assert.ok(!leavingZone({...lane,speed:9}))
    count++
    if(road.one)oneWay++
  }
  assert.ok(count>=200&&oneWay>=35&&boards>=100)
})

