import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {gunzipSync} from 'node:zlib'
import {inRing,type Heights,type RawBuilding} from '../src/geo'
import {Builder} from '../src/mesh'
import type {Collider} from '../src/physics'
import plan from '../src/waterfront/plan.json'
import {designs} from '../src/waterfront/designs'
import {faces,WATERFRONT} from '../src/waterfront/facades'
import {hasSites,lawns,saplings,sites,tended} from '../src/waterfront/ground'
import {basin,berths,cabins,cranes,frames,scenery} from '../src/waterfront/scenery'
import {heightOf,isTower,offset,raise,row,silhouette,streetLevel} from '../src/waterfront/towers'

const tile=(key:string)=>JSON.parse(gunzipSync(readFileSync(new URL('../public/map/b/'+key+'.bg',import.meta.url))).toString()) as RawBuilding[]
const flat={at:()=>72} as unknown as Heights

test('every surveyed tower has a design, and every design a tower',()=>{
  assert.deepEqual(Object.keys(designs).sort(),Object.keys(plan.masses).sort())
  for(const [id,masses] of Object.entries(plan.masses)){
    const d=designs[+id]
    if(Array.isArray(d))assert.equal(d.length,masses.length,id)
    for(const [floors,ring] of masses as [number,number[]][]){assert.ok(floors>2&&floors<30);assert.ok(ring.length>5&&ring.every(Number.isFinite))}
  }
})
test('the towers of the map keep their street level and get their real steps',()=>{
  const houses=tile('-2_0').filter(b=>isTower(b[0]))
  assert.ok(houses.length>12)
  for(const b of houses){
    const low=streetLevel(b)
    assert.equal(low[1],1);assert.equal(low[2],50);assert.equal(low[5],b[5]);assert.equal(low[7],b[7]);assert.notEqual(low,b)
  }
  const heights=silhouette(1320110601)!.map(v=>Math.round(v[0]))
  assert.equal(new Set(heights).size,3)
  const generic=tile('-1_0').find(b=>!isTower(b[0]))!
  assert.equal(streetLevel(generic),generic)
})
test('a front is filled from end to end',()=>{
  for(const d of Object.values(designs).flat())for(const l of [2,4.7,11,23.4,71]){
    const strips=row(d.main,l)
    assert.equal(strips[0].a,0);assert.ok(Math.abs(strips.at(-1)!.b-l)<1e-6)
    strips.forEach((s,i)=>{assert.ok(s.b>s.a);if(i)assert.ok(Math.abs(s.a-strips[i-1].b)<1e-9)})
  }
})
test('masses are closed, reach their height and stay cheap',()=>{
  for(const [id,masses] of Object.entries(plan.masses)){
    const m=new Builder(),fine=new Builder();raise(m,fine,+id,72,(masses[0] as [number,number[]])[1])
    const y=m.pos.filter((_,i)=>i%3===1)
    assert.ok(m.pos.every(Number.isFinite),id)
    const d=designs[+id],top=Math.max(...masses.map(([n],i)=>heightOf(Array.isArray(d)?d[i]:d,n as number)))
    assert.ok(Math.max(...y)>=72+top-.5&&Math.max(...y)<72+top+12,id)
    assert.ok(m.indices.length/3<7000,id+' '+m.indices.length/3)
    assert.ok(m.tag.every(k=>k<WATERFRONT+faces.length))
  }
  assert.ok(Math.abs(Math.max(...offset([0,0,10,0,10,10,0,10],1))-11)<1e-9)
})
test('lawns, plots and their trees keep apart',()=>{
  assert.ok(hasSites(-1024,512));assert.ok(!hasSites(-4096,0))
  assert.ok(tended(-920,690));assert.ok(!tended(0,0))
  for(const [x,z] of saplings){
    assert.ok(lawns.some(l=>inRing(x,z,l.ring)));assert.ok(!sites.some(s=>inRing(x,z,s.ring)))
  }
})
test('frames, cranes and cabins stand inside a closed plot, clear of one another',()=>{
  const inside=(x:number,z:number)=>sites.some(s=>inRing(x,z,s.ring))
  const within=(x:number,z:number,pad:number)=>frames.some(f=>{
    const a=(x-f.x)*Math.cos(f.angle)+(z-f.z)*Math.sin(f.angle),b=(z-f.z)*Math.cos(f.angle)-(x-f.x)*Math.sin(f.angle)
    return Math.abs(a)<f.length/2+pad&&Math.abs(b)<f.depth/2+pad
  })
  for(const f of frames)for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const x=a*f.length/2,z=b*f.depth/2;assert.ok(inside(f.x+Math.cos(f.angle)*x-Math.sin(f.angle)*z,f.z+Math.sin(f.angle)*x+Math.cos(f.angle)*z),`frame ${f.x} ${f.z}`)
  }
  for(const [x,z] of cranes){assert.ok(inside(x,z),`crane ${x} ${z}`);assert.ok(!within(x,z,2.6),`crane ${x} ${z}`)}
  for(const [x,z] of cabins){assert.ok(inside(x,z),`cabins ${x} ${z}`);assert.ok(!within(x,z,8),`cabins ${x} ${z}`)}
  for(const [x,z] of berths())assert.ok(inRing(x,z,basin))
})
test('scenery adds solid things only where it belongs',()=>{
  const build=(ox:number,oz:number)=>{const shell=new Builder(),fine=new Builder(),walls:Collider[]=[];scenery(shell,fine,walls,ox,oz,flat);return {n:(shell.indices.length+fine.indices.length)/3,walls,ok:[...shell.pos,...fine.pos].every(Number.isFinite)}}
  const south=build(-1024,512),park=build(0,-2560),far=build(1536,0)
  assert.ok(south.ok&&park.ok);assert.ok(south.n>2000&&south.n<16000,String(south.n));assert.ok(park.n>1000&&park.n<30000,String(park.n))
  assert.equal(far.n,0);assert.equal(far.walls.length,0)
  const ids=[...south.walls,...park.walls].map(w=>w.id);assert.equal(new Set(ids).size,ids.length)
})
