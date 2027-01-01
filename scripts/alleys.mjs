// List the alleys and drives that a house blocks.
//
//   node --import tsx scripts/alleys.mjs
//
// The map keeps no building passages or parking decks, so some service roads
// run into a wall. Nothing is cut open for them. The satnav reads the list and
// takes such a road only where there is no other way (src/navigation.ts). Run
// it after setbacks.mjs. scripts/roads.mjs describes the graph.
import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadRoads} from './roads.mjs'
import {Buckets,decode,inside,rings,TILE} from '../src/geo.ts'
import {landmarks} from '../src/landmarks.ts'
import {canopyOutlines} from '../src/novi/stairwells.ts'
const own=new Set([...landmarks.flatMap(l=>l.remove),...canopyOutlines])
const walls=new Buckets(8)
for(const f of readdirSync('public/map/b')){
  const [ox,oz]=f.slice(0,-3).split('_').map(v=>+v*TILE)
  for(const b of JSON.parse(gunzipSync(readFileSync('public/map/b/'+f)))){
    // Open shelters and storeys over a street leave room, as in setbacks.py.
    if(own.has(b[0])||b[4]&8||(b[9]??0)>=16||b[4]&4&&b[2]*.1-.48>1.6)continue
    const p=decode(rings(b[5])[0],ox,oz)
    p.forEach((a,i)=>{
      const q=p[(i+1)%p.length],n=Math.ceil(Math.hypot(q.x-a.x,q.z-a.z)/8)||1
      const at=t=>[a.x+(q.x-a.x)*t,a.z+(q.z-a.z)*t]
      for(let k=0;k<n;k++)walls.insert([a.x,a.z,q.x,q.z],...at(k/n),...at((k+1)/n),0)
    })
  }
}
const side=(ax,az,bx,bz,x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax)
const crosses=(a,b,[x,z,u,v])=>side(a.x,a.z,b.x,b.z,x,z)*side(a.x,a.z,b.x,b.z,u,v)<0&&side(x,z,u,v,a.x,a.z)*side(x,z,u,v,b.x,b.z)<0
const blocked=[]
for(const r of loadRoads().roads){
  if(r.idx>0||r.tunnel)continue
  const hit=r.segments.some(s=>{
    if(s.elevated||!inside(s.a.x,s.a.z,-220))return false
    // The middle of the car and both of its sides.
    for(const o of [-.85,0,.85]){
      const at=t=>({x:s.a.x+s.dx*t-s.dz*o,z:s.a.z+s.dz*t+s.dx*o}),a=at(0),b=at(s.length)
      for(let d=0;d<=s.length+4;d+=4){
        const p=at(Math.min(d,s.length))
        for(const w of walls.at(p.x,p.z))if(crosses(a,b,w))return true
      }
    }
    return false
  })
  if(hit)blocked.push(r.id)
}
blocked.sort((a,b)=>a-b)
writeFileSync('src/alleys.json',JSON.stringify(blocked)+'\n')
console.log(blocked.length,'alleys end at a wall')
