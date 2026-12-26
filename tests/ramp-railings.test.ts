import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {d2Line,delta} from '../src/geo'
import {Builder} from '../src/mesh'
import {createPhysics,type Collider} from '../src/physics'
import {cuts} from '../src/spans/profiles'
import {level} from '../src/spans/decks'

// A ramp down to an underpass lies between walls with a railing on top. The
// wall used to be solid only along its inner face, so a car on the street
// above drove half a metre into the bars.
const build=(ids?:number[])=>{
  const rail=new Builder(),walls:Collider[]=[],b=()=>new Builder()
  for(const r of roads.roads)if(!r.tunnel&&(!ids||ids.includes(r.id)))for(const s of r.segments)
    if(cuts.has(s))level(s,roads,b(),rail,b(),b(),c=>walls.push(c))
  return {rail,walls}
}
test('the wall beside a ramp is solid out to its railing',()=>{
  const {rail,walls}=build()
  assert.ok(rail.size>1000)
  let bare=0
  for(let i=0;i<rail.pos.length;i+=3){
    const x=rail.pos[i],z=rail.pos[i+2]
    if(!walls.some(w=>w.kind==='wall'&&Math.abs(w.x1-x)<130&&Math.abs(w.z1-z)<130&&
      d2Line(x,z,{x:w.x1,z:w.z1},{x:w.x2,z:w.z2})<(w.thickness!/2+.02)**2))bare++
  }
  assert.equal(bare,0,`${bare} of ${rail.size} points of the railings stick out of the walls`)
})
test('a taxi on Tadeuša Košćuška stops at the railing of the ramp, not in it',async()=>{
  const {rail,walls}=build([26833142])
  const car=await createPhysics(roads.ground,()=>walls)
  try{
    const x=-299,z=-2034
    car.reset(x,roads.land.at(x,z),z,Math.PI+.5,5)
    let hits=0
    for(let i=0;i<90;i++)hits+=car.step(1/30,{throttle:.6,brake:0,steer:0,handbrake:false}).impacts.length
    assert.ok(hits>0,'the taxi never met the railing')
    const {x:cx,z:cz,heading:h}=car.state
    // The body of a Yugo, less a hand's breadth all round.
    for(let i=0;i<rail.pos.length;i+=3){
      const dx=rail.pos[i]-cx,dz=rail.pos[i+2]-cz
      const along=dx*Math.sin(h)-dz*Math.cos(h),across=dx*Math.cos(h)+dz*Math.sin(h)
      assert.ok(Math.abs(along)>1.6||Math.abs(across)>.66,`the railing runs through the taxi at ${along.toFixed(2)}, ${across.toFixed(2)}`)
    }
  }finally{car.dispose()}
})
test('the wall of a ramp ends before the lanes of the street it comes up to',async()=>{
  // The wall ran on across both lanes of Tadeuša Košćuška, where the ramp out
  // of the underpass joins them.
  const {walls}=build([26833142])
  const car=await createPhysics(roads.ground,()=>walls)
  // Along the middle of the lane, south past the ramp and the other way.
  const south=[[-297.8,-2020],[-299.5,-2006],[-303,-1979.6],[-307,-1972.6],[-312,-1962.5],[-316.2,-1930]]
  const north=[[-312.4,-1930],[-309.2,-1959],[-303.5,-1967],[-298.8,-1979.5],[-296,-2002],[-292.6,-2036]]
  try{
    for(const way of [south,north]){
      const [[x,z],[u,v]]=way
      car.reset(x,roads.land.at(x,z),z,Math.atan2(u-x,z-v),7)
      let leg=1
      for(let i=0;i<500&&leg<way.length;i++){
        const s=car.state,[tx,tz]=way[leg]
        if(Math.hypot(tx-s.x,tz-s.z)<3.5){leg++;continue}
        const steer=Math.max(-1,Math.min(1,delta(s.heading,Math.atan2(tx-s.x,s.z-tz))*1.5))
        const {impacts}=car.step(1/30,{throttle:s.speed<7?.5:0,brake:0,steer,handbrake:false})
        assert.equal(impacts.length,0,`the taxi hits a wall at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`)
      }
      assert.equal(leg,way.length,'the taxi never got past the ramp')
    }
  }finally{car.dispose()}
})
