// node --import tsx scripts/landmarks/jgs-check.mjs
// Read-only clearance check for the eastern end of Jurija Gagarina.
// Road levels are independent of terrain where the viaduct passes over BAS.
import assert from 'node:assert/strict'
import {loadRoads} from '../roads.mjs'
import {d2Line,factor,CURB} from '../../src/geo.ts'
import {taxiParkingReserved} from '../../src/taxi/stops.ts'
import {jgsBoxes,jgsParking,jgsTrees,jgsSites} from '../../src/landmarks/jgs.sites.ts'
import {MeshBook} from './kit.mjs'
import {site as local} from './jgs-kit.mjs'

const roads=loadRoads()
const ids=new Set()
const station=local(new MeshBook(true),-3364,336)
const groups=[
  ['collider',jgsBoxes],
  ['sapling',jgsTrees.map(([x,z,h,dy])=>[x,z,0,.224,.224,h*.49,dy])],
  ['parking',jgsParking.map(([x,z,a])=>[x,z,a,2.16,4.91,2])],
]
let samples=0
function verifyRoad(label,x,z,low,high,margin=0){
  samples++
  for(const seg of roads.grid.at(x,z)){
    const gap=Math.sqrt(d2Line(x,z,seg.a,seg.b))-.5*seg.road.width
    if(gap>margin)continue
    const ground=seg.elevated?seg.ya+(seg.yb-seg.ya)*factor(x,z,seg.a,seg.b):roads.land.at(x,z)
    if(high<=ground+.32||low>=ground+3.48)continue
    assert.fail(label+' intersects road '+seg.road.id+' at '+x.toFixed(2)+', '+z.toFixed(2))
  }
}
for(const [label,items] of groups){
  const seen=new Set()
  for(const [x,z,a,w,d,h,dy=0] of items){
    const key=x+':'+z
    assert(!seen.has(key),'duplicate '+label+' ID '+key)
    seen.add(key)
    const c=Math.cos(a),s=Math.sin(a),y=roads.land.at(x,z)+CURB+dy
    const nu=Math.ceil(w/.24),nv=Math.ceil(d/.24)
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
      const u=w*(i/nu-.5),v=d*(j/nv-.5)
      const px=x+c*u-s*v,pz=z+s*u+c*v
      verifyRoad(label,px,pz,y,y+h,.05)
      assert(!taxiParkingReserved(px,pz),label+' overlaps a pickup bay')
      if(label==='parking')for(const [bx,bz,t,W,D] of jgsBoxes){
        const dx=px-bx,dz=pz-bz
        if(Math.abs(dx)+Math.abs(dz)>W+D)continue
        assert(Math.abs(Math.cos(t)*dx+Math.sin(t)*dz)>W*.5||
          Math.abs(Math.cos(t)*dz-Math.sin(t)*dx)>D*.5,'Parking bay intersects '+bx+','+bz)
      }
    }
  }
  console.log(label,items.length)
}
for(const {x,z,id,remove} of jgsSites){
  const make=(await import('./'+id+'.mjs')).default
  const ground=roads.land.at(x,z)+.115
  for(const way of remove){
    assert(!ids.has(way),'Duplicate outline '+way)
    ids.add(way)
    station.building(way)
  }
  const test=([u,y,v])=>verifyRoad(id,x+u,z+v,ground+y,ground+y,.04)
  for(const near of [false,true]){
    const book=new MeshBook(near)
    make(book)
    for(const batch of book.buckets)for(const [,a,b,c] of batch){
      // Check each vertex and add samples to the faces of large objects.
      test(a);test(b);test(c)
      const distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
      const n=Math.ceil(Math.max(distance(a,b),distance(a,c),distance(b,c))/2)
      if(n<2)continue
      for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){
        test(a.map((v,k)=>v+(b[k]-v)*i/n+(c[k]-v)*j/n))
      }
    }
  }
}
console.log('Verified',jgsSites.length,'sites,',ids.size,'OSM outlines,',samples,'sampled points')
