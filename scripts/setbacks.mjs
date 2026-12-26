// Clear the path of a car where a house stands in the street.
//
//   node --import tsx scripts/setbacks.mjs [--dry]
//
// Some outlines of the map reach over the lanes of a narrow street, because
// either of them is drawn a few metres off, or because the street passes below
// the house. This draws the strip that cars use and lets setbacks.py cut the
// houses of public/map/b back to it. Run it after buildings.py or focus.py.
// Houses that keep clear of the strip keep their bytes.
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadRoads} from './roads.mjs'
import {inside} from '../src/geo.ts'
import {landmarks} from '../src/landmarks.ts'
import {canopyOutlines} from '../src/novi/stairwells.ts'
const strips=[]
// The taxi zone and the first streets around it.
for(const r of loadRoads().roads){
  if(r.idx<1||r.tunnel)continue
  // Half a car, its mirrors and some air beside the middle of the outer lane.
  const reach=r.lanes>1?r.width/2-r.width/r.lanes/2+1.2:r.one?1.35:Math.max(0,r.width/2-1.24)+1.2,half=Math.min(r.width/2,reach)
  for(const s of r.segments)if(!s.elevated&&(inside(s.a.x,s.a.z,-220)||inside(s.b.x,s.b.z,-220)))strips.push([s.a.x,s.a.z,s.b.x,s.b.z,half])
}
// Landmarks have models of their own. The others are built open or on legs,
// see bridgeBases and `suspended` in src/architecture.ts.
const keep=[...landmarks.flatMap(l=>l.remove),...canopyOutlines,393068153,393169132,1271095461,38539628,1219373106,839469592,824633146,341935498]
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/setbacks.json',JSON.stringify({strips,keep}))
process.exitCode=spawnSync('.venv/bin/python',['scripts/setbacks.py',...process.argv.slice(2)],{stdio:'inherit'}).status??1
