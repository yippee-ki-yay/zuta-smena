import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {inside} from '../src/area'
import {CURB,decode,onSeg,rings,type RawBuilding} from '../src/geo'
import {Builder} from '../src/mesh'
import {lampPlaces,POLES} from '../src/city-trees/lamps'
import {village} from '../src/gray/village'
import {lines,power,round,tanks} from '../src/gray/power'
import {garden} from '../src/quarters/fences'
import {lookOf} from '../src/quarters/looks'
import {Plots,STREET,YARD} from '../src/quarters/plots'
import {quarterAt} from '../src/quarters/rings'
import {wearPaths} from '../src/motorway/edges'
import type {Collider} from '../src/physics'
import {raw,roads} from './roads'

const resnik=[-248,10748] as const
/** Where a line of pylons meets a carriageway, or nothing. */
const onRoad=(x:number,z:number,r:number)=>[...roads.grid.at(x,z)].some(s=>{
  const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.length)),p=onSeg(s,t)
  return Math.hypot(p.x-x,p.z-z)<s.road.width/2+r
})

test('villages lie outside the taxi zone only and their houses have gardens',()=>{
  assert.ok(village(...resnik));assert.ok(!village(0,0))
  assert.equal(quarterAt(...resnik)?.name,'selo')
  const looks=Array.from({length:200},(_,i)=>lookOf({id:i+1,x:resnik[0],z:resnik[1],floors:2,style:5,area:110,street:true,corner:false})!)
  assert.ok(looks.every(l=>l.garden&&l.deep))
  assert.equal(new Set(looks.map(l=>l.garden)).size,4)
  // Barns and halls keep their own walls.
  assert.equal(lookOf({id:1,x:resnik[0],z:resnik[1],floors:1,style:5,area:500,street:true,corner:false}),undefined)
})
test('a village garden is fenced, has a drive for the car and leaves the street free',()=>{
  const plots=new Plots([50,90,150,90,6,2,2,0]),ring=[{x:100,z:100},{x:112,z:100},{x:112,z:109},{x:100,z:109}],land={at:()=>70} as never
  plots.add(1,ring)
  const look=Array.from({length:60},(_,i)=>lookOf({id:i+1,x:resnik[0],z:resnik[1],floors:2,style:5,area:110,street:true,corner:false})!).find(l=>l.garden==='boards')!
  const walls=garden(new Builder(),plots,land,{id:1,ring,sides:[STREET,YARD,YARD,YARD],look,doors:[{x:106,z:100}],seed:3})
  assert.ok(walls.length>3)
  assert.equal(plots.drives.length,2)
  for(const w of walls)if(w.kind==='wall')for(const z of [w.z1,w.z2])assert.ok(z>90+3+2)
})
test('the added houses keep off the streets and carry their own ids',()=>{
  const ids=new Set<number>();let added=0,near=0
  for(const f of readdirSync('public/map/b')){
    const key=f.replace('.bg',''),[tx,tz]=key.split('_').map(Number)
    for(const b of raw('map/b/'+key) as RawBuilding[]){
      const twice=ids.has(b[0]);ids.add(b[0])
      if(b[0]<1e12)continue
      assert.ok(!twice,`twice: ${b[0]}`)
      added++
      const ring=decode(rings(b[5])[0],tx*512,tz*512)
      assert.ok(!inside(ring[0].x,ring[0].z,3),`in the city: ${b[0]}`)
      if(ring.some(p=>onRoad(p.x,p.z,.1)))near++
    }
  }
  assert.ok(added>9000)
  assert.equal(near,0)
  for(const id of tanks)assert.ok(ids.has(id))
})
test('pylons and tanks stand clear of the carriageways and wires hang above them',()=>{
  let count=0
  for(const [kind,stands,p] of lines){
    assert.equal(p.length,stands.length*2)
    for(let i=0;i<stands.length;i++)if(stands[i]==='1'){count++;assert.ok(!onRoad(p[i*2],p[i*2+1],kind?1:.3),`pylon at ${p[i*2]}, ${p[i*2+1]}`)}
  }
  assert.ok(count>900)
  for(const [,x,z,r] of round)assert.ok(!onRoad(x,z,r))
  // The tile with the first big pylon draws it, with a foot to run into.
  const l=lines.find(l=>l[0]===3&&l[1][0]==='1')!,[x,z]=l[2],ox=Math.floor(x/512)*512,oz=Math.floor(z/512)*512,m=new Builder(),walls:Collider[]=[]
  power(m,walls,ox,oz,roads.land)
  assert.ok(walls.some(w=>w.kind==='box'&&w.x===x&&w.z===z))
  const ground=roads.land.at(x,z)+CURB
  assert.ok(m.pos.some((v,i)=>i%3===1&&v>ground+36&&Math.abs(m.pos[i-1]-x)<2))
})
test('village poles stand on one side of the street at even distances',()=>{
  const road=[...roads.grid.within(...resnik,900)].map(s=>s.road).find(r=>r.idx>=2&&r.idx<5&&r.length>200&&r.segments.every(s=>!s.elevated&&village(s.a.x,s.a.z)))!
  assert.ok(road)
  const all=road.segments.flatMap(s=>lampPlaces(s).map(([d,side])=>[s.along+d,side]))
  assert.ok(all.length>3)
  assert.equal(new Set(all.map(p=>p[1])).size,1)
  for(let i=1;i<all.length;i++)assert.ok(Math.abs((all[i][0]-all[i-1][0])/POLES-Math.round((all[i][0]-all[i-1][0])/POLES))<.01,all.join(' '))
})
test('gardens never cross a carriageway in a real village',()=>{
  const tx=-1,tz=20,ox=tx*512,oz=tz*512,p=new Plots(wearPaths(roads,tx,tz),ox,oz),houses=raw('map/b/-1_20') as RawBuilding[]
  for(const b of houses)p.add(b[0],decode(rings(b[5])[0],ox,oz))
  let built=0
  for(const b of houses){
    const ring=decode(rings(b[5])[0],ox,oz),sides=p.sides(b[0],ring)
    const look=lookOf({id:b[0],x:ring[0].x,z:ring[0].z,floors:b[1],style:b[3],street:sides.includes(STREET),corner:false,area:90})
    if(!look?.garden||b[7])continue
    const walls=garden(new Builder(),p,roads.land,{id:b[0],ring,sides,look,doors:[],seed:b[0]%97})
    if(walls.length)built++
    for(const w of walls)if(w.kind==='wall')for(const t of [0,.5,1])assert.ok(p.roadway(w.x1+(w.x2-w.x1)*t,w.z1+(w.z2-w.z1)*t)>1.2)
  }
  assert.ok(built>120,`${built} gardens`)
})
