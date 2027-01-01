import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {roads} from './roads'
import {Builder} from '../src/mesh'
import {lanesOf} from '../src/lanes'
import {legible} from '../src/markings'
import {frame} from '../src/spans/sections'
import {cuts} from '../src/spans/profiles'
import {level} from '../src/spans/decks'
import {asphaltAt} from '../src/ground-grid'
import {onMap} from '../src/geo'

const root=process.env.MAP_S??'public/map/s'
// The map ends a street under the bridge that carries it on, with a kerb round
// the end. Where the deck comes down, that kerb stood up between the lanes.
test('no kerb of the ground stands in the lanes at the end of a bridge',()=>{
  let points=0
  const bad:string[]=[]
  for(const file of readdirSync(root)){
    if(!file.endsWith('.bg'))continue
    const [ox,oz]=file.slice(0,-3).split('_').map(v=>+v*512)
    const edges=JSON.parse(gunzipSync(readFileSync(`${root}/${file}`)).toString())[1] as number[][]
    for(const e of edges)for(let i=2;i<e.length;i+=2){
      const ax=ox+e[i-2]/10,az=oz+e[i-1]/10,bx=ox+e[i]/10,bz=oz+e[i+1]/10
      const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)))
      for(let k=0;k<n;k++){
        const x=ax+(bx-ax)*(k+.5)/n,z=az+(bz-az)*(k+.5)/n
        points++
        for(const s of roads.grid.at(x,z)){
          if(!s.elevated||s.road.tunnel||cuts.has(s))continue
          const d=(x-s.a.x)*s.dx+(z-s.a.z)*s.dz,side=(z-s.a.z)*s.dx-(x-s.a.x)*s.dz
          if(d<.5||d>s.length-.5||Math.abs(side)>s.road.width/2-.3)continue
          const gap=frame(s)(d,side,0)[1]-roads.land.at(x,z)
          if(gap>-.3&&gap<.15)bad.push(`${s.road.name||s.road.id} ${x.toFixed()},${z.toFixed()}`)
        }
      }
    }
  }
  assert.ok(points>100_000,`${points} points`)
  assert.deepEqual(bad.slice(0,8),[],`${bad.length} m of kerb in the lanes`)
})
test('no street stands above the slab of the bridge it runs onto',()=>{
  // The lanes of the next street start right at this one.
  const known=new Set([383419823])
  // Lower than a kerb is left at the corners of a few junctions.
  const ledges:string[]=[]
  let joins=0
  for(const r of roads.roads)for(const s of r.segments){
    if(!s.elevated||r.tunnel||cuts.has(s))continue
    for(const [n,y] of [[s.a,s.ya],[s.b,s.yb]] as const){
      if(!n.links.some(q=>!q.elevated&&!q.road.tunnel)||!onMap(n.x,n.z))continue
      joins++
      for(const o of [-.95,-.5,0,.5,.95]){
        const x=n.x-s.dz*o*r.width/2,z=n.z+s.dx*o*r.width/2,step=asphaltAt(roads.land,x,z)-y
        if(step>.15&&!known.has(r.id))ledges.push(`${r.id} ${r.name} ${step.toFixed(2)} m at ${x.toFixed()},${z.toFixed()}`)
      }
    }
  }
  assert.ok(joins>500,`${joins} joins`)
  assert.deepEqual(ledges,[])
})
test('the bus lane onto Brankov most opens along the kerb',()=>{
  const r=roads.byId.get(205987189)!,lanes=lanesOf(roads)
  for(let d=0;d<=r.length;d+=2)assert.ok(Math.abs(lanes.offset(r,r.lanes,d)-r.width/2)<.05,`outer line at ${d} m`)
  const edge=(k:number,d:number)=>lanes.offset(r,k,d)
  assert.ok(!legible(edge,2,r.length/2),'no words across a lane that is still opening')
})
test('handrails of Brankov most are kept apart from the bars, to be seen from afar',()=>{
  const rail=new Builder(),bars=new Builder()
  for(const s of roads.byId.get(676108741)!.segments)level(s,roads,new Builder(),rail,new Builder(),new Builder(),()=>{},bars)
  const far=rail.finish().index.length,near=bars.finish().index.length
  assert.ok(far>0&&near>far,`${far} and ${near}`)
})
