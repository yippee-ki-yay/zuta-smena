import {test} from 'node:test'
import assert from 'node:assert/strict'
import {closestT,d2Seg,onSeg} from '../src/geo'
import {roads} from './roads'
import {Builder} from '../src/mesh'
import type {Collider} from '../src/physics'
import {retaining} from '../src/spans/autokomanda'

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
    // The exit ramp comes down to this street at its end.
    assert.ok(Math.abs(roads.ground(p.x,p.z,y).y-y)<.06)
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

test('the motorway passes every Autokomanda deck with a lorry\'s headroom',()=>{
  const decks=[41411818,675464951,721867181,804690434,23786341,23786369,569949143]
  const lanes=[764529838,764529839,23786430,23785825,704490117,195144036]
  let crossings=0
  for(const id of lanes)for(const s of roads.byId.get(id)!.segments){
    if(Math.hypot(s.a.x-560,s.a.z-2060)>190&&Math.hypot(s.b.x-560,s.b.z-2060)>190)continue
    for(let d=0;d<=s.length;d+=1)for(const side of [-.47,0,.47]){
      const p=onSeg(s,d/s.length,side*s.road.width),y=roads.land.at(p.x,p.z)
      assert.ok(Math.abs(roads.ground(p.x,p.z,y).y-y)<.02)
      for(const deck of decks)for(const q of roads.byId.get(deck)!.segments){
        const t=closestT(q,p.x,p.z)
        if(d2Seg(q,p.x,p.z,t)>(q.road.width*.5+1.3)**2)continue
        crossings++
        assert.ok(roads.height(q,t)-1.09-y>(id===195144036?4:4.2),`${deck} over ${id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
      }
    }
    assert.ok(Math.abs(roads.height(s,1)-roads.height(s,0))/s.length<(id===195144036?.09:.045),id+' too steep')
  }
  assert.ok(crossings>300)
  // The junction, the bus platform and the tram stay near street level. The slip
  // road on the far side dips below the same decks.
  for(const [x,z,y] of [[567.5,2040.3,95.12],[539.3,2011.7,95.69],[557.8,2032.1,95.29]])
    assert.ok(Math.abs(roads.land.at(x,z)-y)<.3,`${x}, ${z}`)
  for(const id of [804690433,804690434,41456177])for(const s of roads.byId.get(id)!.segments)for(const n of [s.a,s.b])
    for(const q of n.links)assert.ok(Math.abs(roads.height(q,q.a===n?0:1)-roads.height(s,s.a===n?0:1))<.06,id+' step')
})

test('no guard rail stands in the kerb lane of Bulevar oslobođenja',()=>{
  const walls:Collider[]=[]
  for(const [ox,oz] of [[512,1536],[512,2048],[0,1536],[0,2048]])retaining(roads,ox,oz,new Builder(),new Builder(),w=>{walls.push(w)})
  const guards=walls.filter(w=>String(w.id).startsWith('guard'))
  assert.ok(guards.length>3)
  for(const id of [23786282,721867181])for(const s of roads.byId.get(id)!.segments)for(let d=0;d<s.length;d+=.5){
    const o=s.road.width/3,x=s.a.x+s.dx*d-s.dz*o,z=s.a.z+s.dz*d+s.dx*o
    for(const w of guards)if(w.kind==='wall'){
      const l=Math.hypot(w.x2-w.x1,w.z2-w.z1),t=Math.max(0,Math.min(1,((x-w.x1)*(w.x2-w.x1)+(z-w.z1)*(w.z2-w.z1))/l/l))
      assert.ok(Math.hypot(w.x1+(w.x2-w.x1)*t-x,w.z1+(w.z2-w.z1)*t-z)>1.1,`${w.id} at ${x.toFixed(1)},${z.toFixed(1)}`)
    }
  }
})
