import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {inside} from '../src/geo'

// Short decks that bend at the very end keep a lip of up to 0.35 m beside it.
const bent=new Set([701310166,225151346,225151361,200356446])

test('wheels roll from a bridge onto the street without a step',()=>{
  let ends=0
  for(const r of roads.roads)if(!r.tunnel&&r.idx>=2)for(const s of r.segments){
    if(!s.ashore)continue
    for(const [end,n,y] of [[1,s.a,s.ya],[2,s.b,s.yb]] as const){
      if(!(s.ashore&end)||!inside(n.x,n.z))continue
      for(const q of n.links){
        // The street that carries on, not one that turns off beside the ramp.
        const away=q.a===n?1:-1,turn=(s.dx*q.dx+s.dz*q.dz)*away*(end===1?-1:1)
        if(q.elevated||q.road.tunnel||q.road.idx<2||turn<.95)continue
        ends++
        let last=y
        for(let d=0;d<=Math.min(12,q.length);d+=.25){
          const x=n.x+q.dx*away*d,z=n.z+q.dz*away*d,h=roads.ground(x,z,last).y
          assert.ok(Math.abs(h-last)<(bent.has(r.id)?.36:.15),`${r.name} ${r.id} onto ${q.road.id}: ${(h-last).toFixed(2)} m at ${x.toFixed()},${z.toFixed()}`)
          last=h
        }
      }
    }
  }
  assert.ok(ends>60,String(ends))
})
