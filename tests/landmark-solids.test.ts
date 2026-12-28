import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {roads} from './roads'
import {onSeg,type XZ} from '../src/geo'
import {solids} from '../src/landmarks/solids'
import {createPhysics,type Collider} from '../src/physics'
import {stops} from '../src/taxi/stops'
import {fuelSites} from '../src/fuel/sites'

// The steps of the Skupština were only drawn, and so were the terraces, pedestals
// and planters of about 150 other landmarks. A taxi drove into all of them.
type Wall=Extract<Collider,{kind:'wall'}>
const stone=solids(JSON.parse(gunzipSync(readFileSync('public/landmarks/solids.bg')).toString()),roads.land)
const walls=[...new Set([...stone.cells.values()].flat())] as Wall[]
const gap=(w:Wall,p:XZ)=>{
  const u=w.x2-w.x1,v=w.z2-w.z1,t=Math.max(0,Math.min(1,((p.x-w.x1)*u+(p.z-w.z1)*v)/(u*u+v*v||1)))
  return Math.hypot(p.x-w.x1-u*t,p.z-w.z1-v*t)-w.thickness!/2
}
const free=(p:XZ,r:number)=>![...stone.within(p.x,p.z,r)].some(w=>gap(w as Wall,p)<r)

test('the stone round the landmarks leaves lanes, stops and pumps free',()=>{
  assert.ok(walls.length>10000,`only ${walls.length} pieces`)
  const bad:string[]=[]
  for(const r of roads.roads)for(const s of r.segments)if(!r.tunnel)for(let d=0;d<=s.length;d+=1)for(const side of [-.5,0,.5]){
    const p=onSeg(s,d/s.length,side*r.width)
    if(s.elevated&&Math.abs(roads.height(s,d/s.length)-roads.land.at(p.x,p.z))>1.8)continue
    if(!free(p,.35))bad.push(`${r.id} ${r.name} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
  }
  for(const s of stops)if(!free(s,2.8))bad.push(s.id)
  for(const s of fuelSites)if(!free(s,4))bad.push(s.name)
  assert.deepEqual(bad.slice(0,8),[])
})
test('a taxi stops at the stone in front of the landmarks',async()=>{
  const car=await createPhysics(roads.ground,(x,z,r)=>[...stone.within(x,z,r)])
  let runs=0
  try{
    // Straight at every fortieth long side that has room for a run-up.
    for(const w of walls.filter(w=>Math.hypot(w.x2-w.x1,w.z2-w.z1)>4).filter((_,i)=>i%40===0)){
      const l=Math.hypot(w.x2-w.x1,w.z2-w.z1),mid={x:(w.x1+w.x2)/2,z:(w.z1+w.z2)/2}
      // The outlines run clockwise, with the stone on the right.
      const out={x:(w.z2-w.z1)/l,z:-(w.x2-w.x1)/l},from={x:mid.x+out.x*9,z:mid.z+out.z*9}
      if([3,5,7,9,11].some(d=>!free({x:mid.x+out.x*d,z:mid.z+out.z*d},1.2)))continue
      const y=roads.land.at(from.x,from.z)
      if(Math.abs(y-roads.land.at(mid.x,mid.z))>.6||Math.abs(roads.ground(from.x,from.z,y).y-y)>.3)continue
      car.reset(from.x,y,from.z,Math.atan2(-out.x,out.z),14)
      // It may slide off past the end, but never crosses the line of the wall itself.
      let closest=Infinity
      for(let i=0;i<60;i++){
        const {x,z}=car.step(1/30,{throttle:.6,brake:0,steer:0,handbrake:false}),dx=x-mid.x,dz=z-mid.z
        if(Math.abs(dx*out.z-dz*out.x)<l/2-.3)closest=Math.min(closest,dx*out.x+dz*out.z)
      }
      assert.ok(closest>.6,`it went ${(-closest).toFixed(1)} m into the stone at ${mid.x.toFixed(0)}, ${mid.z.toFixed(0)}`)
      assert.ok(closest<4,`it never got to the stone at ${mid.x.toFixed(0)}, ${mid.z.toFixed(0)}`)
      runs++
    }
  }finally{car.dispose()}
  assert.ok(runs>25,`only ${runs} runs`)
})
