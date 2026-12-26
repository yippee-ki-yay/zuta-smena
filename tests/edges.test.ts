import assert from 'node:assert/strict'
import test from 'node:test'
import {inside} from '../src/geo'
import {Builder} from '../src/mesh'
import {furnish,isMotorway} from '../src/motorway/furniture'
import type {Collider} from '../src/physics'
import {level} from '../src/spans/decks'
import {covered} from '../src/terrain'
import {raw,roads} from './roads'

test('the holes of the bridge junction by Ada are paved level, with no rail in them',()=>{
  const paved=roads.roads.flatMap(r=>r.segments).filter(s=>s.pockets)
  assert.ok(paved.length>0&&paved.length<30)
  // Between the lanes of Bulevar vojvode Mišića, and where a slip road leaves.
  for(const [x,z] of [[-2163,2705.5],[-2161,2704.5],[-2164,2719.5],[-2160,2718.5]]){
    const g=roads.ground(x,z,89.9)
    assert.ok(Math.abs(g.y-89.88)<.05,`${x},${z} at ${g.y}`)
    assert.equal(g.surface,'road')
  }
  const b=new Builder(),walls:Collider[]=[]
  for(const s of paved)level(s,roads,b,b,b,b,c=>walls.push(c))
  for(const w of walls)if(w.kind==='wall'){
    const x=(w.x1+w.x2)/2,z=(w.z1+w.z2)/2
    assert.ok(!(x>-2169&&x<-2157&&z>2701&&z<2710),`a rail stands at ${x},${z}`)
  }
})
test('motorway rails leave no stubs beside a slip road',()=>{
  const b=new Builder(),r=roads.byId.get(676266820)!,rails:number[][]=[]
  for(const s of r.segments)furnish(s,roads,b,[],c=>{if(c.kind==='wall')rails.push([c.x1,c.z1,c.x2,c.z2])})
  assert.ok(rails.length>8)
  // The gore where the slip road to the Arena leaves.
  for(const [x1,z1,x2,z2] of rails){
    const x=(x1+x2)/2,z=(z1+z2)/2
    assert.ok(!(x<-4059&&x>-4085&&z>-864&&z<-845),`a stub stands at ${x},${z}`)
  }
  // Rails still line nearly the whole motorway.
  let lanes=0,length=0
  for(const q of roads.roads)if(isMotorway(q))for(const s of q.segments)if(!s.elevated&&inside(s.a.x,s.a.z)){
    lanes+=s.length
    furnish(s,roads,b,[],c=>{if(c.kind==='wall')length+=Math.hypot(c.x1-c.x2,c.z1-c.z2)})
  }
  assert.ok(length/lanes>.9,`${length} m of rail beside ${lanes} m`)
})
test('asphalt sinks below every verge that covers it, up to the sides of its square',()=>{
  // A bank with grass alone, between the motorway and a slip road.
  const x=-4192,z=-960,ox=-4608,oz=-1024
  const row=raw('map/s/-9_-2')[0].find(([i]:[number])=>i===(x-ox)/32+(z-oz)/32*16)
  const sunk=covered(x,z,2,row.slice(1),ox,oz)
  let n=0
  for(let j=0;j<=16;j++)for(let i=0;i<=16;i++)if(sunk(i,j))n++
  assert.ok(n>0)
  // The same square cut into one plain piece: all of it, borders included.
  const all=covered(0,0,2,[[0,0,320,0,320,320,0,320]],0,0)
  for(const [i,j] of [[0,0],[16,0],[0,16],[16,16],[8,8]])assert.ok(all(i,j),`${i},${j}`)
  // Lanes along one side keep the asphalt there at its own height.
  const half=covered(0,0,2,[[0,0,315,0,315,320,0,320]],0,0)
  assert.ok(half(14,8));assert.ok(!half(16,8))
})
test('the railing round both ovals at the Arena has no gap a car fits through',()=>{
  const b=new Builder(),walls:{road:string;p:number[];q:number[]}[]=[]
  const near=(x:number,z:number)=>x>-3365&&x<-2900&&z>-435&&z<-85
  for(const r of roads.roads)if(!r.tunnel)for(const s of r.segments)if(s.elevated&&near(s.a.x,s.a.z))
    level(s,roads,b,b,b,b,w=>{if(w.kind==='wall'&&String(w.id).startsWith('deck'))walls.push({road:String(w.id),p:[w.x1,w.z1],q:[w.x2,w.z2]})})
  const reach=([x,z]:number[],w:typeof walls[0])=>{
    const u=w.q[0]-w.p[0],v=w.q[1]-w.p[1],t=Math.max(0,Math.min(1,((x-w.p[0])*u+(z-w.p[1])*v)/(u*u+v*v||1)))
    return Math.hypot(w.p[0]+u*t-x,w.p[1]+v*t-z)
  }
  // The corners on the outside, where the slip roads join the ovals.
  for(const [x,z] of [[-3013,-120],[-3014,-130],[-2964,-207],[-2961,-100],[-2918,-190],[-2950,-210],[-2915,-176],[-3289,-313],[-3292,-420],[-3280,-423],[-3247,-405],[-3245,-390],[-3342,-332],[-3345,-345]]){
    const ends=walls.flatMap(w=>[w.p,w.q].filter(p=>Math.hypot(p[0]-x,p[1]-z)<4).map(p=>[w,p] as const))
    for(const [w,p] of ends){
      const gap=Math.min(...walls.filter(o=>o!==w).map(o=>reach(p,o)))
      assert.ok(gap<.7,`${w.road} ends ${gap.toFixed(2)} m from the next rail at ${p.map(n=>n.toFixed(1))}`)
    }
  }
})
