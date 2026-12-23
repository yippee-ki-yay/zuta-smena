// node --import tsx scripts/landmarks/vasina-check.mjs
// Compare the traced plots with the collision source, then measure model
// clearance in the actual outbound and return lanes on the shipped map.
import assert from 'node:assert/strict'
import {MeshBook} from './kit.mjs'
import {ground} from './ground.mjs'
import {anchors,parcels} from './vasina-cadastre.mjs'
import {vasinaSites} from '../../src/landmarks/vasina.sites.ts'
import {roads,raw} from '../../tests/roads.ts'
import {decode,rings,d2Seg,d2Line,laneOffset} from '../../src/geo.ts'
const blocks=new Map()
for(const tile of ['-1_-2','-1_-3','0_-2','0_-3','-2_-3']){
  const [ox,oz]=tile.split('_').map(x=>+x*512)
  for(const [id,,,,,poly] of raw('map/b/'+tile))blocks.set(id,rings(poly).map(r=>decode(r,ox,oz)))
}
let walls=0,sites=0,samples=0,failures=0
const visited=new Set()
const laneCache=new Map()
function lanes(seg){
  if(laneCache.has(seg))return laneCache.get(seg)
  const rd=seg.road
  const directions=rd.one?[false]:[false,true]
  const result=directions.map(rev=>{
    const d=laneOffset(rd,rev)*(rev?-1:1)
    return [seg.dz*d,-seg.dx*d]
  })
  laneCache.set(seg,result)
  return result
}
for(const site of vasinaSites){
  const slug=site.id.slice(7)
  const [x,z]=anchors[slug]
  assert.deepEqual([site.x,site.z],[x,z])
  for(const id of site.remove){
    const rings=blocks.get(id)
    assert.ok(rings,'Missing outline '+id)
    assert.equal(rings.length,parcels[id].length,slug+' courtyards')
    for(let i=0;i<rings.length;i++){
      const r=rings[i]
      for(const [u,v] of parcels[id][i]){
        const delta=Math.sqrt(Math.min(...r.map((a,j)=>d2Line(u,v,a,r[(j+1)%r.length]))))
        // buildings.py simplifies the raw outlines by 14 cm before
        // storing 10 cm coordinates. Models retain the original vertices.
        assert.ok(delta<.14+Math.SQRT2*.05,slug+' '+id+' '+delta+' m off line')
        walls++
      }
    }
    visited.add(id)
  }
  const m=new MeshBook(true),build=(await import('./'+site.id+'.mjs')).default
  build(m)
  const datum=ground(x,z)
  const seen=new Set(),closest=new Map()
  let points=0
  function check(a,b,c){
    const u=x+a,v=z+c
    const height=b+datum-ground(u,v)
    if(height>2.16||height<-.24)return
    const index=Math.round(a*80)*100000+Math.round(c*80)
    if(seen.has(index))return
    seen.add(index);points++;samples++
    for(const seg of roads.grid.at(u,v)){
      if(seg.road.tunnel||seg.road.bridge||d2Seg(seg,u,v)>(seg.road.width*.5+10)**2)continue
      for(const [du,dv] of lanes(seg)){
        const gap=Math.sqrt(d2Seg(seg,u+du,v+dv))
        const prev=closest.get(seg.road.id)
        if(!prev||gap<prev.gap)closest.set(seg.road.id,{gap,seg,u,v,height})
      }
    }
  }
  for(const bucket of m.buckets)for(const [,a,b,c]of bucket){
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const n=Math.max(1,Math.ceil(Math.hypot(...p.map((u,i)=>u-q[i]))/.63))
      if(p[1]>7&&q[1]>7)continue
      for(let i=0;i<n;i++){
        const t=i/n
        check(p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2]))
      }
    }
  }
  const byGap=[...closest.values()].sort((a,b)=>a.gap-b.gap)
  for(const {gap,seg,u,v,height}of byGap){
    if(gap<1.4)failures++
    if(gap>2.6&&gap!==byGap[0].gap)break
    console.log(slug,points,seg.road.id,seg.road.name||'service',gap.toFixed(3)+' m',u.toFixed(2),v.toFixed(2),'h',height.toFixed(2))
  }
  sites++
}
assert.equal(visited.size,Object.keys(parcels).length)
console.log({sites,outlines:visited.size,walls,samples,failures})
assert.equal(failures,0)
