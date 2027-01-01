import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {raw,roads} from './roads'
import {Buckets,d2Seg,decode,inside,rings,TILE,type RawBuilding,type Segment} from '../src/geo'
import {innerRoads} from '../src/area'
import {landmarks} from '../src/landmarks'
import {numbered} from '../src/landmarks/setbacks'
import {canopyOutlines} from '../src/novi/stairwells'

// Models of their own, or built open or on legs.
const own=new Set([...landmarks.flatMap(l=>l.remove),...canopyOutlines,393068153,393169132,1271095461,38539628,1219373106,839469592,824633146,341935498])
const tiles=readdirSync('public/map/b').filter(f=>f.endsWith('.bg')).map(f=>f.slice(0,-3))

test('no house stands in the path of a car',()=>{
  let near=0
  const paths=new Buckets<[Segment,number]>(8)
  for(const r of roads.roads)if(!r.tunnel&&r.idx>=1)for(const s of r.segments){
    if(s.elevated)continue
    const inner=r.idx>=2&&(innerRoads(s.a.x,s.a.z)||innerRoads(s.b.x,s.b.z))
    if(!inner&&!(inside(s.a.x,s.a.z)&&inside(s.b.x,s.b.z)))continue
    const outer=r.lanes>1?r.width/2-r.width/r.lanes/2:r.one?0:Math.max(0,r.width/2-1.24)
    const reach=Math.min(r.width/2,outer+(r.lanes===1&&r.one?1.35:1.2))-.45
    // Long diagonal pieces fill far fewer cells in short steps.
    for(let i=0,n=Math.ceil(s.length/8);i<n;i++){
      const at=(t:number)=>[s.a.x+(s.b.x-s.a.x)*t,s.a.z+(s.b.z-s.a.z)*t] as const
      paths.insert([s,reach],...at(i/n),...at((i+1)/n),reach)
    }
  }
  for(const key of tiles){
    const [ox,oz]=key.split('_').map(v=>+v*TILE)
    for(const b of raw('map/b/'+key) as RawBuilding[]){
      if(own.has(b[0])||b[4]&8||(b[9]??0)>=16||b[4]&4&&b[2]*.1-.48>1.6)continue
      const ring=rings(b[5])[0],p=decode(ring,ox,oz)
      p.forEach((a,i)=>{
        const q=p[(i+1)%p.length],l=Math.hypot(q.x-a.x,q.z-a.z)
        for(let d=0;d<l;d+=1){
          const x=a.x+(q.x-a.x)*d/l,z=a.z+(q.z-a.z)*d/l
          for(const [s,reach] of paths.at(x,z)){
            near++
            assert.ok(d2Seg(s,x,z)>reach**2,`${b[0]} in ${key} on ${s.road.name} ${s.road.id} at ${x.toFixed()},${z.toFixed()}`)
          }
        }
      })
    }
  }
  assert.ok(near>10000,String(near))
})
test('shops and doors still belong to an edge of their house, and passages have room',()=>{
  let arches=0
  for(const key of tiles)for(const b of raw('map/b/'+key) as RawBuilding[]){
    const n=rings(b[5])[0].length/2
    for(const list of [b[7]||[],b[10]??[]])for(const [e,at] of list)assert.ok(e<n&&at>=0&&at<=1000,`${b[0]} ${e} of ${n}`)
    if(b[0]<0&&b[9]){arches++;assert.ok(b[9]>=40&&b[2]>b[9]+20)}
  }
  assert.ok(arches>=4,String(arches))
})

test('every wall that is moved by number still exists in the baked outlines',()=>{
  const left=new Map(numbered)
  for(const key of tiles)for(const b of raw('map/b/'+key) as RawBuilding[]){
    const last=left.get(b[0])
    if(last===undefined)continue
    const walls=rings(b[5])[0].length/2
    assert.ok(walls>last,`house ${b[0]} has ${walls} walls, and number ${last} is moved`)
    left.delete(b[0])
  }
  assert.deepEqual([...left.keys()],[])
})
