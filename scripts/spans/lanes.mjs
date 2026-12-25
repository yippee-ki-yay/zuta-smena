// Does a pier, sign leg, stair or wall stand on a lane? Run with
// node --import tsx scripts/spans/lanes.mjs. It takes the solid parts the tiles
// add around the motorway and tests them against every lane at their height.
import {Builder} from '../../src/mesh.ts'
import {d2Seg,closestT,onSeg} from '../../src/geo.ts'
import {level} from '../../src/spans/decks.ts'
import {overpasses} from '../../src/motorway/overpass.ts'
import {footbridges} from '../../src/motorway/footbridges.ts'
import {signSteel} from '../../src/motorway/signs.ts'
import {roads} from './network.mjs'
const solid=[],seen=new Set(),b=()=>new Builder()
const add=c=>{const k=c.kind+c.id+(c.x??c.x1)+(c.z??c.z1);if(!seen.has(k)){seen.add(k);solid.push(c)}}
for(let ox=-6144;ox<-1024;ox+=512)for(let oz=-2560;oz<1536;oz+=512){
  overpasses(ox,oz,roads,b(),b(),[],add)
  footbridges(ox,oz,roads,b(),b(),add)
  signSteel(roads,ox,oz,b(),add)
  for(const s of roads.grid.within(ox+256,oz+256,278)){
    const p=onSeg(s,.5)
    if(s.elevated&&p.x>=ox&&p.z>=oz&&p.x<ox+512&&p.z<oz+512)level(s,roads,b(),b(),b(),b(),add)
  }
}
// Two short tunnels of an estate run out between their own walls.
const bad=[]
for(const c of solid){
  if(c.id.startsWith('bore'))continue
  const n=c.kind==='wall'?Math.max(1,Math.ceil(Math.hypot(c.x2-c.x1,c.z2-c.z1))):0
  const spots=[]
  if(c.kind==='wall')for(let i=0;i<=n;i++)spots.push([c.x1+(c.x2-c.x1)*i/n,c.z1+(c.z2-c.z1)*i/n,c.y1!==undefined?c.y1+(c.y2-c.y1)*i/n:c.y])
  else if(c.kind==='box'){
    const s=Math.sin(c.heading),q=Math.cos(c.heading)
    for(const a of [-.5,0,.5])for(const e of [-.5,-.25,0,.25,.5]){
      const w=a*c.width,l=e*c.length
      spots.push([c.x+w*q+l*s,c.z-w*s+l*q,c.y])
    }
  }else spots.push([c.x,c.z,c.y])
  for(const [x,z,y] of spots){
    const hit=[...roads.grid.at(x,z)].find(s=>{
      if(d2Seg(s,x,z)>(s.road.width/2-.25)**2)return false
      const h=roads.height(s,closestT(s,x,z))
      return y+(c.height??1)>h+.35&&y<h+2.5
    })
    if(hit){bad.push([c.kind,c.id,x.toFixed(1),z.toFixed(1),hit.road.name??hit.road.id,hit.road.idx,Math.sqrt(d2Seg(hit,x,z)).toFixed(2)+'/'+hit.road.width/2]);break}
  }
}
console.log(solid.length,'solids,',bad.length,'on a lane')
for(const e of bad.slice(0,40))console.log(e.join(' '))
if(bad.length)process.exitCode=1
