import {test} from 'node:test'
import assert from 'node:assert/strict'
import {closestT,d2Seg,onSeg} from '../src/geo'
import {roads} from './roads'

test('the Autokomanda flyover clears its signed 4.2 m link and comes down gently',()=>{
  const link=roads.byId.get(721914241)!
  // Slab soffits hang 1.09 m below the asphalt. Probe both edges of the link
  // wherever a slab, including its walkway, lies over it.
  const over=new Set<number>()
  let lowest=Infinity
  for(const s of link.segments)for(let d=0;d<=s.length;d+=.5)for(const side of [-link.width*.5,0,link.width*.5]){
    const p=onSeg(s,d/s.length,side)
    for(const id of [41411818,41411820])for(const q of roads.byId.get(id)!.segments){
      const t=closestT(q,p.x,p.z)
      if(d2Seg(q,p.x,p.z,t)>(q.road.width*.5+1.32)**2)continue
      over.add(id);lowest=Math.min(lowest,roads.height(q,t)-1.09-roads.land.at(p.x,p.z))
    }
  }
  assert.equal(over.size,2)
  assert.ok(lowest>4.15,'headroom '+lowest.toFixed(2))
  for(const s of link.segments)for(const t of [.1,.5,.9]){
    const p=onSeg(s,t),y=roads.land.at(p.x,p.z)
    assert.ok(Math.abs(roads.ground(p.x,p.z,y).y-y)<.02)
  }
  // Every piece meets the next at one height, and the last meets the street.
  for(const id of [41411820,721867518,41411818,41411814,195144120,41411815,41695707]){
    const road=roads.byId.get(id)!
    for(const s of road.segments){
      if(!s.elevated)continue
      assert.ok(Math.abs(s.yb-s.ya)/s.length<.064,id+' too steep')
      for(const n of [s.a,s.b]){
        const y=s.a===n?s.ya:s.yb
        for(const q of n.links)assert.ok(Math.abs(roads.height(q,q.a===n?0:1)-y)<.03,`${id} step at ${n.x},${n.z}`)
      }
    }
  }
})
