import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Builder,type P} from '../src/mesh'
import {closestT,d2Seg} from '../src/geo'
import {crossings,inOval,overpass,underDeck} from '../src/motorway/crossings'
import {across,along,place} from '../src/motorway/cut'
import {overpasses} from '../src/motorway/overpass'
import {footbridges} from '../src/motorway/footbridges'
import {signSteel} from '../src/motorway/signs'
import {roads} from './roads'

const tiles=(fn:(ox:number,oz:number)=>void)=>{for(let ox=-6144;ox<-1024;ox+=512)for(let oz=-2560;oz<1536;oz+=512)fn(ox,oz)}

test('the frame of the motorway converts both ways',()=>{
  const p=place(1200,-14)
  assert.ok(Math.abs(along(p.x,p.z)-1200)<.05&&Math.abs(across(p.x,p.z)+14)<.05)
})

test('the motorway passes below each boulevard with headroom, and the boulevard is nearly level',()=>{
  for(const c of crossings)for(const id of c.roads){
    const s=roads.byId.get(id)!.segments,ys=s.flatMap(q=>[q.ya,q.yb])
    assert.ok(Math.max(...ys)-Math.min(...ys)<1.6,`${c.name} is a hump of ${(Math.max(...ys)-Math.min(...ys)).toFixed(1)} m`)
    for(const v of [-8,8]){
      const deck=s.find(q=>(across(q.a.x,q.a.z)-v)*(across(q.b.x,q.b.z)-v)<=0)!
      const p=place(along(deck.a.x,deck.a.z),v),gap=roads.height(deck,closestT(deck,p.x,p.z))-roads.land.at(p.x,p.z)
      assert.ok(gap>4.9,`${c.name} has only ${gap.toFixed(1)} m`)
      assert.ok(underDeck(p.x,p.z))
    }
  }
  const o=place(940,0);assert.ok(inOval(o.x,o.z))
})

test('no pier, sign leg or stair of the motorway stands on a lane',()=>{
  const solid:any[]=[],add=(c:any)=>solid.push(c),b=()=>new Builder()
  tiles((ox,oz)=>{overpasses(ox,oz,roads,b(),b(),[],add);footbridges(ox,oz,roads,b(),b(),add);signSteel(roads,ox,oz,b(),add)})
  assert.ok(solid.filter(c=>String(c.id).startsWith('sign')).length>30)
  for(const c of solid){
    const x=c.x??(c.x1+c.x2)/2,z=c.z??(c.z1+c.z2)/2
    for(const s of roads.grid.at(x,z)){
      const t=closestT(s,x,z),h=roads.height(s,t)
      if(d2Seg(s,x,z,t)<(s.road.width/2-.2)**2)assert.ok(c.y+c.height<h+.35||c.y>h+2.5,`${c.id} on ${s.road.id} ${s.road.name??''}`)
    }
  }
})

test('the cobbled banks stay below the lanes of the boulevards',()=>{
  const b=new Builder(),stones:P[][]=[],quad=b.quad.bind(b)
  b.quad=((...a:Parameters<Builder['quad']>)=>{if(a[4]===0x9b988f)stones.push(a.slice(0,4) as P[]);return quad(...a)}) as Builder['quad']
  tiles((ox,oz)=>overpasses(ox,oz,roads,b,new Builder(),[],()=>{}))
  assert.ok(stones.length>=40,`${stones.length} faces`)
  let checked=0
  for(const [p,q,r,o] of stones)for(let i=0;i<=20;i++)for(const [a,c] of [[p,q],[o,r]]){
    const t=i/20,x=a[0]+(c[0]-a[0])*t,y=a[1]+(c[1]-a[1])*t,z=a[2]+(c[2]-a[2])*t
    for(const s of roads.grid.at(x,z)){
      if(!overpass.has(s.road.id))continue
      const k=closestT(s,x,z)
      if(d2Seg(s,x,z,k)>=(s.road.width/2)**2)continue
      checked++
      assert.ok(y<roads.height(s,k)-.2,`${s.road.name} ${x.toFixed()},${z.toFixed()}`)
    }
  }
  assert.ok(checked>100,`${checked} points`)
})
