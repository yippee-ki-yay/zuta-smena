// Map-wide gridlock survey. Output one JSON record per observation point.
// SHARD=i/n splits the same ordered list between n processes, starting at i=0.
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
import {onMap} from '../../src/area.ts'
import {roads,survey} from './gridlock.mjs'

export const network=roads.roads.filter(r=>r.idx>=2)
export const narrow=network.filter(r=>!r.one&&r.width<5.5)
const links=n=>n.links.filter(s=>s.road.idx>=2)
export const junctions=[...roads.nodes.values()].filter(n=>links(n).length>=3)
const score=n=>links(n).reduce((a,s)=>a+s.road.lanes+s.road.idx,0)+10*(n.signal&1)
junctions.sort((a,b)=>score(b)-score(a))
export const busy=junctions.filter(n=>n.signal&1||links(n).length>=5||links(n).filter(s=>s.road.idx>=4).length>=3)

export function sites(){
  const spots=[]
  function add({x,z},radius,kind){
    if(onMap(x,z)&&!spots.some(p=>(p.x-x)**2+(p.z-z)**2<radius*radius))spots.push({x,z,kind})
  }
  // Start on narrow streets and keep the busiest junction in each cluster.
  // Include peripheral roads with no junctions inside the traffic spawn radius.
  for(const r of narrow.toSorted((a,b)=>a.width-b.width))add(r.points[r.points.length>>1],100,'narrow')
  for(const n of busy)add(n,200,'busy')
  for(const n of junctions)add(n,275,'junction')
  for(const r of network)for(const n of r.points)add(n,275,'road')
  // Direct probes at three short ways and three junctions missed in the
  // first sweep, then offset starts so refills can use those short ways.
  for(const [x,z] of [[-5602.6,1029],[1457.7,-276.5],[-3567.8,-4008.5],
    [-313.8,1150.4],[6130,3831.7],[1074.6,1588.1],
    [-5553,1029],[1477,-375],[-3606,-3973]])spots.push({x,z,kind:'followup'})
  return spots
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const spots=sites(),[i,n]=(process.env.SHARD??'0/1').split('/').map(Number)
  assert.ok(Number.isInteger(i)&&Number.isInteger(n)&&0<=i&&i<n)
  const only=process.argv.slice(2).map(Number)
  assert.ok(only.every(id=>Number.isInteger(id)&&spots[id]),'unknown observation point')
  console.error('Observation points',spots.length,Object.fromEntries(Object.entries(Object.groupBy(spots,s=>s.kind)).map(([key,v])=>[key,v.length])))
  for(let id=i;id<spots.length;id+=n){
    if(only.length&&!only.includes(id))continue
    const {x,z,kind}=spots[id]
    console.log(JSON.stringify({id,kind,...survey(x,z,true)}))
  }
}
