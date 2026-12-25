// node --import tsx scripts/ug2/build.ts [folder] [stem]
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {loadMap} from './map'
import {bake} from './bake'
import {textures} from './textures'
import {writeTrack} from './format'
import {loop} from './loop'
const out=resolve(process.argv[2]??'artifacts/ug2'),stem=process.argv[3]??'L9BG',begin=performance.now()
const map=loadMap(),city=bake(map),art=await textures(),track=writeTrack(stem,city.sections,art)
mkdirSync(out+'/TRACKS',{recursive:true})
writeFileSync(`${out}/TRACKS/STREAM${stem}.BUN`,track.stream)
writeFileSync(`${out}/TRACKS/${stem}.BUN`,track.companion)
writeFileSync(out+'/loop.json',JSON.stringify(loop(map.roads)))
const sum=(f:(s:typeof city.sections[0])=>number)=>city.sections.reduce((n,s)=>n+f(s),0)
console.log({sections:city.sections.length,models:sum(s=>s.solids.length),triangles:sum(s=>s.solids.reduce((n,m)=>n+m.parts.reduce((k,p)=>k+p.index.length/3,0),0)),
  collision:sum(s=>s.polys.length),lamps:city.lamps,textures:art.length,megabytes:+(track.stream.length/2**20).toFixed(1),seconds:+((performance.now()-begin)/1000).toFixed(1)})
