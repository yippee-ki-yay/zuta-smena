// Rebuild the worker's cutouts after changing the road or DEM extracts.
import {writeFileSync} from 'node:fs'
import {cuts} from '../../src/spans/profiles.ts'
import {mix,onSeg} from '../../src/geo.ts'
import {asphaltAt} from '../../src/ground-grid.ts'
import {roads} from './network.mjs'
const mask=[],round=row=>mask.push(row.map(x=>Math.round(x*100)/100))
/** Ground above the lane at a distance along a segment, lowest and highest across it. */
function cover(s,d,half){
  const y=mix(s.ya,s.yb,d/s.length),over=[-1,-.5,0,.5,1].map(k=>{
    const p=onSeg(s,d/s.length,k*half)
    return asphaltAt(roads.land,p.x,p.z)-y
  })
  return [Math.min(...over),Math.max(...over)]
}
// Rows that run up to a node. Two of them leave a wedge outside a bend.
const ends=new Map()
const reach=(node,s,half)=>ends.set(node,[...ends.get(node)??[],[s,half]])
let bores=0,decks=0,bends=0
for(const road of roads.roads){
  const half=road.width/2
  for(const s of road.segments){
    const whole=()=>{round([s.a.x,s.a.z,s.b.x,s.b.z,half+.99]);reach(s.a,s,half+.99);reach(s.b,s,half+.99)}
    if(cuts.has(s)){whole();continue}
    if(road.tunnel){
      const depth=Math.min(roads.land.at(s.a.x,s.a.z)-s.ya,roads.land.at(s.b.x,s.b.z)-s.yb)
      // Entirely subterranean sections keep a solid surface, including the
      // surrounding square and every road that crosses the tunnel from above.
      if(depth<=([23672605,1110818371,1110818372].includes(road.id)?5.34:2.3)){whole();continue}
      // The ground must not hang into the bore below its ceiling either.
      const ceiling=road.idx>=10?5.47:4.41,n=Math.ceil(s.length)
      if(Array.from({length:n+1},(_,i)=>cover(s,i*s.length/n,half+.9)[0]).some(low=>low<ceiling)){whole();bores++}
      continue
    }
    if(!s.elevated)continue
    // A deck that the ground rises through. Open only that stretch: beside it
    // the ground lies under the bridge and shows from below.
    const n=Math.ceil(s.length*2),step=s.length/n
    for(let i=0;i<=n;i++){
      if(cover(s,i*step,half)[1]<.04)continue
      const from=i
      while(i<n&&cover(s,(i+1)*step,half)[1]>=.04)i++
      // The worker paints .28 m past both ends of a row. That may reach under
      // the next piece of the bridge, but not into the street it lands on.
      const lands=node=>node.links.some(q=>!q.elevated)?.28:0
      const d=Math.max(lands(s.a),(from-1)*step),e=Math.min(s.length-lands(s.b),(i+1)*step)
      if(e-d<.1)continue
      const a=onSeg(s,d/s.length),b=onSeg(s,e/s.length)
      round([a.x,a.z,b.x,b.z,half]);decks++
      if(!d)reach(s.a,s,half)
      if(e===s.length)reach(s.b,s,half)
    }
  }
}
for(const [node,rows] of ends)for(const [i,[p,w]] of rows.entries())for(const [q,v] of rows.slice(i+1)){
  if(p===q)continue
  const half=Math.min(w,v)
  // Both directions as if driven through the node.
  const k=(p.b===node?1:-1),m=(q.a===node?1:-1)
  const x=p.dx*k+q.dx*m,z=p.dz*k+q.dz*m,l=Math.hypot(x,z)
  if(l<1.4)continue
  const along=half*Math.sqrt(1-l*l/4)
  if(along<=.28)continue
  round([node.x-x/l*along,node.z-z/l*along,node.x+x/l*along,node.z+z/l*along,half]);bends++
}
writeFileSync('src/spans/mouths.json',JSON.stringify(mask)+'\n')
console.log(mask.length,'openings,',bores,'over shallow bores,',decks,'through decks,',bends,'at bends')
