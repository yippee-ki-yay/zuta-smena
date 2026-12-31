import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {raw,roads} from './roads'
import {Buckets,TILE,d2Seg,inside,onSeg} from '../src/geo'
import {mappedWalls,streetRows,underLanes} from '../src/mapped-walls'
import {Builder} from '../src/mesh'
import {wearPaths} from '../src/motorway/edges'
import {createPhysics,type Collider} from '../src/physics'

// Walls of the map were drawn, but nothing stopped a car. A player drove
// through the one above the loop of Brankov most.
type Wall=Extract<Collider,{kind:'wall'}>
const grid=new Buckets<Wall>(28),drawn=new Builder()
let metres=0
for(const file of readdirSync('public/map/s')){
  if(!file.endsWith('.bg'))continue
  const key=file.slice(0,-3),[tx,tz]=key.split('_').map(Number)
  const rows=streetRows(wearPaths(roads,tx,tz),wearPaths(roads,tx,tz,true))
  for(const w of mappedWalls(raw('map/s/'+key)[3],tx*TILE,tz*TILE,roads.land,rows,drawn) as Wall[]){
    if(underLanes(w,roads))continue
    grid.insert(w,w.x1,w.z1,w.x2,w.z2,1)
    metres+=Math.hypot(w.x2-w.x1,w.z2-w.z1)
  }
}
const gap=(w:Wall,x:number,z:number)=>{
  const u=w.x2-w.x1,v=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*u+(z-w.z1)*v)/(u*u+v*v)))
  return Math.hypot(x-w.x1-u*t,z-w.z1-v*t)-w.thickness!/2
}
test('the walls of the map are solid',()=>{
  assert.ok(metres>20000,`only ${metres.toFixed(0)} m`)
})
test('no wall of the map stands in the middle of a lane',()=>{
  const bad:string[]=[]
  for(const r of roads.roads)for(const s of r.segments)for(let l=0;l<Math.max(1,r.lanes);l++)for(let d=0;d<=s.length;d+=.5){
    const p=onSeg(s,d/s.length,((l+.5)/Math.max(1,r.lanes)-.5)*r.width)
    const y=s.elevated?roads.height(s,d/s.length):roads.land.at(p.x,p.z)
    // Half the width of a Yugo.
    if(grid.at(p.x,p.z).some(w=>y<w.y+w.height-.1&&y>w.y-1.3&&gap(w,p.x,p.z)<(inside(p.x,p.z)?.77:.5)))
      bad.push(`${r.id} ${r.name} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
  }
  assert.deepEqual(bad.slice(0,8),[])
})
test('a taxi stops at the wall above the loop of Brankov most',async()=>{
  const car=await createPhysics(roads.ground,(x,z,r)=>[...grid.within(x,z,r)])
  try{
    // From Pop Lukina, straight at the wall and at a slant, slow and fast.
    for(const heading of [4.42,4.71,5])for(const speed of [6,20]){
      const x=-547,z=-589
      car.reset(x,roads.land.at(x,z),z,heading,speed)
      for(let i=0;i<120;i++)car.step(1/30,{throttle:.8,brake:0,steer:0,handbrake:false})
      const {x:u,z:v}=car.state
      assert.ok(u>-556.6,`it went through to ${u.toFixed(1)}, ${v.toFixed(1)}`)
    }
  }finally{car.dispose()}
})

test('the hedge beside Mihaila Mike Jankovića ends at the kerb',()=>{
  const [hedge]=raw('map/s/-2_4')[3].filter(([type,,a]:[number,number,number[]])=>type===8&&a[0]===4511&&a[1]===4505)
  const mesh=new Builder(),rows=streetRows(wearPaths(roads,-2,4),wearPaths(roads,-2,4,true))
  const walls=mappedWalls([hedge],-1024,2048,roads.land,rows,mesh)
  assert.equal(walls.length,0)
  assert.ok(mesh.size>0)
  for(let i=0;i<mesh.pos.length;i+=3){
    const x=mesh.pos[i],z=mesh.pos[i+2]
    for(const s of roads.grid.at(x,z))if(!s.elevated)
      assert.ok(d2Seg(s,x,z)>(s.road.width/2)**2,`hedge on ${s.road.name} at ${x},${z}`)
  }
})
