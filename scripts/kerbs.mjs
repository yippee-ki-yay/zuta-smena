// Ease the kerbs in the map tiles where a street changes width.
//
//   node --import tsx scripts/kerbs.mjs [--dry] [--expand previous-area.json]
//
// Draws the tapers of src/kerbs.ts as polygons and lets kerbs.py cut the tiles
// of public/map/s to them. Run it once on tiles fresh from tiles.py or focus.py.
// A second run would shift the kerbs by some centimetres, as tiles are kept in
// steps of 10 cm.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadRoads} from './roads.mjs'
import {lanesOf} from '../src/lanes.ts'
import {kerbAt} from '../src/kerbs.ts'
import {innerRoads} from '../src/area.ts'
import {inRing} from '../src/geo.ts'
const roads=loadRoads(),lanes=lanesOf(roads),sites=[]
// A zone expansion reuses finished tiles. Only cut tapers at newly zoned nodes.
const expand=process.argv.indexOf('--expand')
const previous=expand<0?null:JSON.parse(readFileSync(process.argv[expand+1],'utf8')).ring.flat()
const line=points=>points.map(p=>[+p.x.toFixed(3),+p.z.toFixed(3)])
for(const r of roads.roads)r.kerbs?.forEach((list,side)=>{
  const sign=side?1:-1,half=r.width/2
  for(const e of list){
    const node=e.atStart?r.points[0]:r.points.at(-1)
    if(previous&&(innerRoads(node.x,node.z)||inRing(node.x,node.z,previous)))continue
    const wide=Math.max(half,half+2*e.by),partner=lanes.join(r,e.atStart)?.road.id
    // The round end of the wide piece bulges past the join as well.
    const reach=e.plain?e.length:Math.max(e.length,e.by>0?Math.sqrt(wide**2-half**2)+.7:0),to=Math.min(r.length,reach)
    const n=Math.max(2,Math.ceil(to/.8)),at=o=>line(Array.from({length:n+1},(_,i)=>{
      const d=to*i/n,along=e.atStart?d:r.length-d
      return lanes.at(r,along,sign*(o??half+kerbAt(r,side,along)))
    }))
    const kerb=at()
    sites.push({road:r.id,name:r.name,with:e.plain?null:partner??null,fill:e.by>0?[...at(half-.5),...kerb.toReversed()]:null,
      cut:e.plain?null:[...kerb,...at(wide+.8).toReversed()]})
  }
})
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/kerbs.json',JSON.stringify(sites))
console.log(sites.length,'tapers')
process.exitCode=spawnSync('.venv/bin/python',['scripts/kerbs.py',...process.argv.slice(2)],{stdio:'inherit'}).status??1
