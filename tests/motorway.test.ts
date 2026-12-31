import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Builder,type P} from '../src/mesh'
import {closestT,d2Seg} from '../src/geo'
import {crossings,inOval,overpass,underDeck} from '../src/motorway/crossings'
import {across,along,place} from '../src/motorway/cut'
import {overpasses} from '../src/motorway/overpass'
import {footbridges} from '../src/motorway/footbridges'
import {signSteel} from '../src/motorway/signs'
import {furnish,isMotorway,median} from '../src/motorway/furniture'
import {FAST} from '../src/motorway/edges'
import {groundPaths} from '../src/city-things/streets'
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

test('one rail runs down a narrow median and stays off both carriageways',()=>{
  const walls:any[]=[]
  const near=[...roads.grid.within(-150,1616,90)].filter(s=>isMotorway(s.road)&&!s.elevated)
  for(const s of near)furnish(s,roads,new Builder(),[],c=>{if(c.kind==='wall')walls.push(c)})
  // Franše d'Eperea, where less than a metre and a half parts the lanes.
  const s=near.find(q=>q.dx<0&&q.length>60&&(median(roads,q,q.length/2)??9)<1.5)!
  assert.ok(s,'the narrow median is gone from the map')
  const x=(s.a.x+s.b.x)/2,z=(s.a.z+s.b.z)/2
  assert.ok(walls.some(w=>{
    const u=w.x2-w.x1,v=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*u+(z-w.z1)*v)/(u*u+v*v)))
    return Math.hypot(x-w.x1-t*u,z-w.z1-t*v)<s.road.width/2+.8 // the outer rail stands further off
  }),'no rail between the lanes')
  for(const w of walls)for(const q of roads.grid.at((w.x1+w.x2)/2,(w.z1+w.z2)/2)){
    if(q.elevated||q.road.idx!==FAST)continue
    assert.ok(d2Seg(q,(w.x1+w.x2)/2,(w.z1+w.z2)/2)>(q.road.width/2)**2,`${w.id} stands on a lane`)
  }
})
test('the hard shoulder is not paved like a footway',()=>{
  const rows=groundPaths(roads,-512,1536)
  for(let i=0;i<rows.length;i+=7){
    const x=(rows[i]+rows[i+2])/2-512,z=(rows[i+1]+rows[i+3])/2+1536
    if(rows[i+5]===0)continue
    const s=[...roads.grid.within(x,z,.3)].find(q=>q.road.idx>=FAST&&Math.abs((q.a.x+q.b.x)/2-x)<.05&&Math.abs((q.a.z+q.b.z)/2-z)<.05)
    assert.ok(!s,`footway slabs along ${s?.road.name} ${s?.road.id}`)
  }
})

test('the Novi Beograd slip lanes stay off the sloping bank across their full width',()=>{
  for(const id of [23578388,23788808,23578148,195144034,195144013,195144006,208996923,
    26491004,26491005,200356459,208920644,692225121,722161648]){
    const road=roads.byId.get(id)!
    for(const s of road.segments)for(let d=0;d<s.length;d+=.5){
      const height=(at:number,off:number)=>roads.land.at(s.a.x+at*s.dx-off*s.dz,s.a.z+at*s.dz+off*s.dx)
      const half=road.width/2
      assert.ok(Math.abs(height(d,half)-height(d,-half))<road.width*.035,`camber on ${id} at ${s.along+d}`)
      assert.ok(Math.abs(height(d+1,0)-height(d,0))<.075,`grade on ${id} at ${s.along+d}`)
    }
  }
})
