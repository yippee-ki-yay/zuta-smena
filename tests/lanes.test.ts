import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {inside,type Road} from '../src/geo'
import {lanesOf} from '../src/lanes'

const lanes=lanesOf(roads)
const streets=roads.roads.filter(r=>r.idx>=3&&r.lanes>1&&r.segments.length&&inside(r.points[0].x,r.points[0].z))
const plain=(r:Road,k:number)=>r.width*(k/r.lanes-.5)

test('lane lines run on where a street gains or loses a lane',()=>{
  let joins=0,before=0
  const jumps:string[]=[]
  for(const r of streets)for(const atStart of [true,false]){
    const c=lanes.of(r),j=atStart?c.start:c.end
    if(!j||j.road===r||j.road.lanes<2||j.road.idx<3||j.road.lanes<r.lanes)continue
    const q=j.road,d=atStart?0:r.length,e=atStart===j.flip?0:q.length
    if(c.gaps.some(([a,b])=>a<=d&&b>=d))continue
    joins++
    // Where a middle lane changes hands, one divider ends and another begins.
    if(!r.one&&r.lanes===q.lanes&&q.forward!==(j.flip?r.lanes-r.forward:r.forward))continue
    const worst=(line:(r:Road,k:number,d:number)=>number)=>{
      const others=Array.from({length:q.lanes+1},(_,k)=>line(q,k,e)*(j.flip?-1:1))
      return Math.max(...Array.from({length:r.lanes-1},(_,i)=>Math.min(...others.map(o=>Math.abs(o-line(r,i+1,d))))))
    }
    if(worst(plain)>.25)before++
    if(worst((r,k,d)=>lanes.offset(r,k,d))>.25)jumps.push(`${r.name} ${r.id}/${q.id}`)
  }
  assert.ok(joins>1500&&before>300,`${joins} joins, ${before} jumps`)
  assert.ok(jumps.length<=1,jumps.join(', '))
})
test('dashes keep their rhythm from one way to the next',()=>{
  for(const r of streets){
    const c=lanes.of(r)
    if(!c.end||c.end.road===r)continue
    const q=lanes.of(c.end.road),there=c.phase+c.dir*r.length,here=q.phase+q.dir*(c.end.flip?c.end.road.length:0)
    if(q.street===c.street&&Math.abs(there-here)>.01)
      // Only where a street closes on itself does the count start over.
      assert.ok(Math.min(there,here)<.01,`${r.name} ${r.id}: ${there} ${here}`)
  }
})
test('lines of a bend meet and stay on the asphalt',()=>{
  for(const r of streets)for(let i=1;i<r.segments.length;i++){
    const a=r.segments[i-1],b=r.segments[i]
    if(a.dx*b.dx+a.dz*b.dz<.5)continue
    for(const off of [-r.width/2,r.width/2]){
      const p=lanes.on(a,a.length,off),q=lanes.on(b,0,off)
      assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.01,r.name)
    }
  }
  for(const r of streets)for(let d=0;d<=r.length;d+=3)for(let k=1;k<=r.lanes;k++)
    assert.ok(lanes.offset(r,k,d)>=lanes.offset(r,k-1,d)-.35,`${r.name} ${r.id} at ${d}`)
})
