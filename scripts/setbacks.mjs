// Clear the path of a car where a house stands in the street.
//
//   node --import tsx scripts/setbacks.mjs [--dry] [--inner-only] [--box west,north,east,south]
//
// Some outlines of the map reach over the lanes of a narrow street, because
// either of them is drawn a few metres off, or because the street passes below
// the house. This draws the strip that cars use and lets setbacks.py cut the
// houses of public/map/b back to it. Run it after buildings.py or focus.py.
// Houses that keep clear of the strip keep their bytes.
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadRoads} from './roads.mjs'
import {inside,innerRoads} from '../src/area.ts'
import {landmarks} from '../src/landmarks.ts'
import {canopyOutlines} from '../src/novi/stairwells.ts'
const strips=[],corners=[]
// Only the public streets in the inner gray area need a pass on existing tiles.
// Full rebuilds also cover the taxi zone and its 220 m fringe, including drives.
const innerOnly=process.argv.includes('--inner-only')
// Or only the public streets of the gray area within a box, in metres.
const box=process.argv.includes('--box')?process.argv[process.argv.indexOf('--box')+1].split(',').map(Number):null
const boxed=(x,z)=>x>box[0]&&z>box[1]&&x<box[2]&&z<box[3]&&!inside(x,z)
for(const r of loadRoads().roads){
  if(r.idx<1||r.tunnel)continue
  // Half a car, its mirrors and some air beside the middle of the outer lane.
  const reach=r.lanes>1?r.width/2-r.width/r.lanes/2+1.2:r.one?1.35:Math.max(0,r.width/2-1.24)+1.2,half=Math.min(r.width/2,reach)
  for(const {a,b,dx,dz,elevated} of r.segments){
    if(elevated)continue
    const inner=r.idx>=2&&(box?boxed(a.x,a.z)&&boxed(b.x,b.z):innerRoads(a.x,a.z)||innerRoads(b.x,b.z))
    const gray=inner&&(!inside(a.x,a.z)||!inside(b.x,b.z))
    if(!gray&&(innerOnly||box||!inside(a.x,a.z,-220)&&!inside(b.x,b.z,-220)))continue
    strips.push([a.x,a.z,b.x,b.z,half])
    if(gray){
      // A rounded strip misses the car's outside corners at tight bends and
      // dead ends. Keep 1.77 m of overhang plus the same .43 m as at the sides.
      corners.push([a.x-2.2*dx,a.z-2.2*dz,b.x+2.2*dx,b.z+2.2*dz,half])
    }
  }
}
// Landmarks have models of their own. The others are built open or on legs,
// see bridgeBases and `suspended` in src/architecture.ts.
const keep=[...landmarks.flatMap(l=>l.remove),...canopyOutlines,393068153,393169132,1271095461,38539628,1219373106,839469592,824633146,341935498]
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/setbacks.json',JSON.stringify({strips,corners,keep}))
process.exitCode=spawnSync('.venv/bin/python',['scripts/setbacks.py',...process.argv.slice(2)],{stdio:'inherit'}).status??1
