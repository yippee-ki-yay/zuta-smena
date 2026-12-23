// Rebuild the worker's cutouts after changing the road or DEM extracts.
import {writeFileSync} from 'node:fs'
import {cuts} from '../../src/spans/profiles.ts'
import {roads} from './network.mjs'
const mask=[]
for(const road of roads.roads){
  for(const s of road.segments){
    if(!cuts.has(s)&&!road.tunnel)continue
    const depth=Math.min(roads.land.at(s.a.x,s.a.z)-s.ya,roads.land.at(s.b.x,s.b.z)-s.yb)
    // Entirely subterranean sections keep a solid surface, including the
    // surrounding square and every road that crosses the tunnel from above.
    if(!cuts.has(s)&&depth>([23672605,1110818371,1110818372].includes(road.id)?5.34:2.3))continue
    mask.push([s.a.x,s.a.z,s.b.x,s.b.z,road.width/2+.99].map(x=>Math.round(x*100)/100))
  }
}
writeFileSync('src/spans/mouths.json',JSON.stringify(mask)+'\n')
console.log(mask.length,'open-cut segments')
