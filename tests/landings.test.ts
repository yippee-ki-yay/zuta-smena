import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {inside,onSeg} from '../src/geo'

test('wheels roll from a bridge onto the street without a step',()=>{
  let ends=0
  for(const r of roads.roads)if(!r.tunnel&&r.idx>=2)for(const s of r.segments){
    for(const [end,n,y,shore] of [[1,s.a,s.ya,s.shoreA],[2,s.b,s.yb,s.shoreB]] as const){
      if(!shore||shore[0]!==n.x||shore[1]!==n.z||!inside(n.x,n.z))continue
      for(const q of n.links){
        // The street that carries on, not one that turns off beside the ramp.
        const away=q.a===n?1:-1,turn=(s.dx*q.dx+s.dz*q.dz)*away*(end===1?-1:1)
        if(q.elevated||q.road.tunnel||q.road.idx<2||turn<.95)continue
        ends++
        let last=y
        for(let d=0;d<=Math.min(12,q.length);d+=.25){
          const x=n.x+q.dx*away*d,z=n.z+q.dz*away*d,h=roads.ground(x,z,last).y
          assert.ok(Math.abs(h-last)<.15,`${r.name} ${r.id} onto ${q.road.id}: ${(h-last).toFixed(2)} m at ${x.toFixed()},${z.toFixed()}`)
          last=h
        }
      }
    }
  }
  assert.ok(ends>60,String(ends))
})
test('both wheels stay level where a road crosses a bank or meets a tunnel',()=>{
  // The ramp beside the railway, the tunnel at Zeleni venac, Drinićka.
  for(const [id,from,to,most] of [[195144034,100,146,.3],[448103775,52,60,.12],[667393981,1,18,.42]]){
    const r=roads.byId.get(id)!
    let last:number[]=[]
    for(let d=from;d<=to;d+=.5){
      const s=r.segments.filter(q=>q.along<=d).at(-1)!,t=Math.min(1,(d-s.along)/s.length)
      const y=[-1,1].map(k=>{const p=onSeg(s,t,k*(r.width/2-1.2));return roads.land.at(p.x,p.z)})
      assert.ok(Math.abs(y[0]-y[1])<most,`${id} leans ${(y[0]-y[1]).toFixed(2)} m at ${d}`)
      if(last.length)y.forEach((h,i)=>assert.ok(Math.abs(h-last[i])<.14,`${id} steps ${(h-last[i]).toFixed(2)} m at ${d}`))
      last=y
    }
  }
})
