import assert from 'node:assert/strict'
import test from 'node:test'
import {islandBeds,islandLights,prolece,promenade,terrace,vukLights,vukSeats} from '../src/city-things/squares'
import {d2Seg,inside,tileAt} from '../src/geo'
import {parkWalks} from '../src/city-things/park-walks'
import {hramBoxes,hramLamps} from '../src/landmarks/hram.sites'
import {Builder} from '../src/mesh'
import {roads} from './roads'
import {grassClump,grassCapacity,grassNear,grassRadius} from '../src/city-trees/grass'
import type {City} from '../src/city'

test('grass fits one batch and leaves the path and the road bare',()=>{
  const block={ox:0,oz:0,sample:(x:number)=>x<120?1:2,tarmac:(_:number,z:number)=>z<121}
  const city={roads,tiles:new Map([[tileAt(128,128),block]])} as unknown as City
  const sites=(x:number)=>{
    const set=new Set<string>()
    grassNear(city,x,128,(u,y,v,a,h)=>{
      assert.ok(u>=121&&v>=121&&Math.hypot(u-x,v-128)<grassRadius)
      assert.ok(Number.isFinite(y)&&h>0)
      set.add([u,v,a].join(','))
    })
    return set
  }
  const before=sites(128),after=sites(134)
  assert.ok(before.size>100&&[...before].filter(q=>after.has(q)).length>100)
  assert.ok(sites(190).size<=grassCapacity)
  assert.ok(grassClump().index.length/3*grassCapacity<=20000)
})

test('the terrace seats and pedestrian lanterns are set back from the road',()=>{
  for(const [places,radius] of [[terrace,1.2],[promenade,.8],[vukSeats,1.2],[vukLights,.8],[prolece,.8]] as const){
    assert.ok(places.length>10)
    const free=places.filter(([x,z])=>roads.grid.at(x,z).every(s=>s.elevated||
      d2Seg(s,x,z)>(s.road.width/2+radius)**2))
    assert.ok(free.length>=places.length*.9)
  }
})

test('Autokomanda flowers and lamps clear both tram lines and the circular lanes',()=>{
  const m=new Builder()
  islandBeds(m,roads.land)
  assert.ok(m.size>0)
  const clear=(x:number,z:number)=>{
    for(const s of roads.grid.at(x,z))assert.ok(d2Seg(s,x,z)>(s.road.width/2+1)**2)
    for(const [a,b,u,v] of [[448.6,2469.9,465.9,2499.8],[452,2468.3,469.6,2497.8]]){
      const gap=Math.abs((x-a)*(v-b)-(z-b)*(u-a))/Math.hypot(u-a,v-b)
      assert.ok(gap>1.9,`${gap} m from the tram at ${x},${z}`)
    }
  }
  for(const [x,z] of islandLights)clear(x,z)
  for(let i=0;i<m.pos.length;i+=3)clear(m.pos[i],m.pos[i+2])
})

test('park walks stay in the taxi zone, clear of lanes and on a single tile per fixture',()=>{
  const all=[...parkWalks.values()].flat()
  const parks=new Set(all.map(p=>p.park))
  assert.equal(parks.size,15)
  for(const park of parks)assert.ok(all.some(p=>p.park===park&&p.kind!=='seat'))
  for(const [key,places] of parkWalks){
    assert.ok(places.length<=40)
    for(const p of places){
      const {x,z,yaw}=p
      assert.ok(inside(x,z)&&Number.isFinite(yaw),p.park)
      assert.equal(tileAt(x,z),key)
      for(const s of roads.grid.at(x,z))assert.ok(s.elevated||d2Seg(s,x,z)>(s.road.width/2+1.3)**2,p.park)
      for(const q of all)if(q!==p){
        const gap=(p.kind==='seat')===(q.kind==='seat')?12:3
        assert.ok(Math.hypot(x-q.x,z-q.z)>=gap,p.park)
      }
      if(p.park==='savski'&&p.kind==='seat')assert.ok(Math.cos(yaw)>.9)
    }
  }
})

test('the plaza uses the existing temple lamp posts and leaves the stone seats in place',()=>{
  assert.equal(hramLamps.length,38)
  for(const [x,z] of hramLamps){
    const posts=hramBoxes.filter(b=>b[0]===x&&b[1]===z&&b[5]>4)
    assert.equal(posts.length,1)
  }
})
