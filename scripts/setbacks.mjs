// Clear the path of a car where a house stands in the street.
//
//   node --import tsx scripts/setbacks.mjs [--dry] [--inner-only] [--box west,north,east,south]
//
// Some outlines of the map reach over the lanes of a narrow street, because
// either of them is drawn a few metres off, or because the street passes below
// the house. This draws the strip that cars use and lets setbacks.py cut the
// houses of public/map/b back to it. Run it after buildings.py or focus.py.
// Houses that keep clear of the strip keep their bytes. In the taxi zone the
// curves of the legal turns count as well, since a corner house can clear both
// streets and still catch the door of a car that turns from one to the other.
import {writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadRoads} from './roads.mjs'
import {inside,innerRoads} from '../src/area.ts'
import {angle,delta,laneOffset,outgoing,permitted,to} from '../src/geo.ts'
import {landmarks} from '../src/landmarks.ts'
import {numbered} from '../src/landmarks/setbacks.ts'
import {canopyOutlines} from '../src/novi/stairwells.ts'
const strips=[],corners=[],turns=[]
const graph=loadRoads()
// Only the public streets in the inner gray area need a pass on existing tiles.
// Full rebuilds also cover the taxi zone and its 220 m fringe, including drives.
const innerOnly=process.argv.includes('--inner-only')
// Or only the public streets of the gray area within a box, in metres.
const box=process.argv.includes('--box')?process.argv[process.argv.indexOf('--box')+1].split(',').map(Number):null
const boxed=(x,z)=>x>box[0]&&z>box[1]&&x<box[2]&&z<box[3]&&!inside(x,z)
for(const r of graph.roads){
  if(r.idx<1||r.tunnel)continue
  // Half a car, its mirrors and some air beside the middle of the outer lane.
  const reach=r.lanes>1?r.width/2-r.width/r.lanes/2+1.2:r.one?1.35:Math.max(0,r.width/2-1.24)+1.2,half=Math.min(r.width/2,reach)
  for(const {a,b,dx,dz,elevated,ya,yb} of r.segments){
    // A ramp that still runs at the height of a ground floor needs its room too.
    if(elevated&&(r.idx<2||Math.min(ya-graph.land.at(a.x,a.z),yb-graph.land.at(b.x,b.z))>4.5))continue
    const inner=r.idx>=2&&(box?boxed(a.x,a.z)&&boxed(b.x,b.z):innerRoads(a.x,a.z)||innerRoads(b.x,b.z))
    const gray=inner&&(!inside(a.x,a.z)||!inside(b.x,b.z))
    if(!gray&&(innerOnly||box||!inside(a.x,a.z,-220)&&!inside(b.x,b.z,-220)))continue
    strips.push([a.x,a.z,b.x,b.z,half])
    if(gray||r.idx>=2){
      // A rounded strip misses the car's outside corners at tight bends and
      // dead ends. Keep 1.77 m of overhang plus the same .43 m as at the sides.
      corners.push([a.x-2.2*dx,a.z-2.2*dz,b.x+2.2*dx,b.z+2.2*dz,half])
    }
  }
}
// The turn from the kerb lane into the kerb lane, and a left turn from the middle
// into the middle, as a parabola over the 9 m on either side of the junction.
const unit=t=>[Math.sin(angle(t)),-Math.cos(angle(t))]
if(!innerOnly&&!box)for(const r of graph.roads)if(r.idx>=2&&!r.tunnel)for(const seg of r.segments)for(const rev of r.one?[false]:[false,true]){
  const enter={seg,rev},n=to(enter)
  if(seg.elevated||n.links.length<3||!inside(n.x,n.z,-220))continue
  for(const exit of outgoing(n)){
    const q=exit.seg.road
    if(exit.seg===seg||exit.seg.elevated||q.idx<2||q.tunnel||!permitted(enter,exit.seg))continue
    const bend=Math.abs(delta(angle(enter),angle(exit)))
    if(bend<.4||bend>2.5)continue
    const [a,b]=unit(enter),[c,d]=unit(exit),left=delta(angle(enter),angle(exit))<0
    const middle=({seg:{road},rev})=>Math.max(0,(road.one?road.lanes:rev?road.lanes-road.forward:road.forward)-1)
    for(const inner of left&&middle(enter)+middle(exit)?[false,true]:[false]){
      const u=laneOffset(r,rev,inner?middle(enter):0),v=laneOffset(q,exit.rev,inner?middle(exit):0)
      const px=n.x-b*u,pz=n.z+a*u,qx=n.x-d*v,qz=n.z+c*v
      const t=((qx-px)*d-(qz-pz)*c)/(a*d-b*c),x=px+a*t,z=pz+b*t
      if(Math.hypot(x-n.x,z-n.z)>9)continue
      const l=Math.min(9,seg.length),m=Math.min(9,exit.seg.length)
      turns.push(Array.from({length:9},(_,i)=>{
        const k=i/8,h=1-k
        return [h*h*(px-a*l)+2*h*k*x+k*k*(qx+c*m),h*h*(pz-b*l)+2*h*k*z+k*k*(qz+d*m)]
      }))
    }
  }
}
// Landmarks have models of their own, and some garage walls are moved by number. The others are built open or on legs,
// see bridgeBases and `suspended` in src/architecture.ts.
const keep=[...landmarks.flatMap(l=>l.remove),...canopyOutlines,...numbered.keys(),393068153,393169132,1271095461,38539628,1219373106,839469592,824633146,341935498]
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/setbacks.json',JSON.stringify({strips,corners,turns,keep}))
process.exitCode=spawnSync(process.env.PYTHON||'.venv/bin/python',['scripts/setbacks.py',...process.argv.slice(2)],{stdio:'inherit'}).status??1
