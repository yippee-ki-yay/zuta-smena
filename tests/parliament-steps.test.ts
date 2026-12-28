import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {CURB,inside,onSeg} from '../src/geo'
import {customBoxes,parliamentBoxes} from '../src/landmarks/streets'
import {createPhysics,type Collider} from '../src/physics'

// The steps of the Skupština were drawn, but only the wall behind them was
// solid. A player drove up to the door through the staircase.
const turn=42.76*Math.PI/180,c=Math.cos(turn),s=Math.sin(turn)
const at=(u:number,v:number)=>({x:467.95+u*c-v*s,z:-187.21+u*s+v*c})
const out=(x:number,z:number)=>(z+187.21)*c-(x-467.95)*s
const across=(x:number,z:number)=>(x-467.95)*c+(z+187.21)*s
const walls=parliamentBoxes.map(([x,z,heading,width,length,height],i):Collider=>
  ({kind:'box',id:'steps'+i,x,z,y:roads.land.at(x,z)+CURB,heading,width,length,height}))

test('a taxi stops at the steps of the Skupština',async()=>{
  assert.ok(parliamentBoxes.every(b=>customBoxes.includes(b)),'the street does not know the steps')
  const car=await createPhysics(roads.ground,()=>walls)
  try{
    for(const [u,edge] of [[0,48.95],[-5,48.95],[5,48.95],[-7.7,49.29],[7.7,49.29]])for(const speed of [4,12,25])for(const slant of [-.25,0,.25]){
      // Aim at the same place on the front whatever the angle.
      const p=at(u+Math.tan(slant)*-14,edge+14)
      car.reset(p.x,roads.land.at(p.x,p.z),p.z,turn+slant,speed)
      let hits=0
      for(let i=0;i<120;i++){
        hits+=car.step(1/30,{throttle:.8,brake:0,steer:0,handbrake:false}).impacts.length
        // A taxi may slide round the side of a pedestal, but the middle of it
        // never comes over the stone.
        const {x,z}=car.state,near=Math.abs(across(x,z))<8.6&&out(x,z)<edge+.7
        assert.ok(!near,`it got to ${(out(x,z)-edge).toFixed(2)} m from the front at ${u}, ${speed} m/s, ${slant}`)
      }
      assert.ok(hits,`no impact at ${u}, ${speed} m/s, ${slant}`)
    }
  }finally{car.dispose()}
})
test('the steps of the Skupština leave the lanes free',()=>{
  for(const g of roads.grid.within(467.95,-187.21,80))for(let d=0;d<=g.length;d+=1)for(const side of [-.5,-.25,0,.25,.5]){
    const p=onSeg(g,d/g.length,side*g.road.width)
    if(!inside(p.x,p.z)||Math.hypot(p.x-467.95,p.z+187.21)>80)continue
    for(const [x,z,a,w,l] of parliamentBoxes){
      const u=(p.x-x)*Math.cos(a)+(p.z-z)*Math.sin(a),v=(p.z-z)*Math.cos(a)-(p.x-x)*Math.sin(a)
      assert.ok(Math.abs(u)>w/2||Math.abs(v)>l/2,`${g.road.id} ${g.road.name}`)
    }
  }
})
