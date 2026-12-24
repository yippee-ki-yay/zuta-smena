import assert from 'node:assert/strict'
import {test} from 'node:test'
import {frameWreck,shotRange,shotRise} from '../src/taxi/wreck'
import type {Collider,VehicleState} from '../src/physics'

const car={x:0,y:0,z:0,heading:0} as VehicleState
const front={localX:0,localZ:-1.8}
const spot=(shot:ReturnType<typeof frameWreck>,p:number)=>{
  const yaw=shot.yaw+shot.turn*p,flat=Math.cos(shotRise(p))*shotRange(p)
  return {x:-Math.sin(yaw)*flat,z:Math.cos(yaw)*flat}
}
test('the wreck camera looks at the damaged side and pulls back',()=>{
  const shot=frameWreck(car,front,()=>[])
  // Heading 0 faces -z, so a camera ahead of the car sits at negative z.
  assert.ok(spot(shot,0).z<-2)
  assert.ok(shotRange(1)>3*shotRange(0))
})
test('the wreck camera moves round to the open side of a wall or a lorry',()=>{
  const wall:Collider={id:1,kind:'wall',x1:-40,z1:-2.2,x2:40,z2:-2.2,y:0,height:18}
  const lorry:Collider={id:2,kind:'box',x:0,z:-6,width:2.5,length:9,heading:Math.PI/2,y:0,height:3.6}
  for(const obstacle of [wall,lorry]){
    const shot=frameWreck(car,front,()=>[obstacle])
    for(const p of [0,.5,1]){
      const {x,z}=spot(shot,p)
      // In front of the obstacle, or past the end of the lorry.
      assert.ok(z>-2||obstacle===lorry&&(z>-4.5||Math.abs(x)>4.8),obstacle.kind+' '+p)
    }
  }
})
