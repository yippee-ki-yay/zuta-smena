// Writes navigation.json.gz: routes between stops and spots all over the map,
// and what the driver hears on the way, some of the time off the route.
// tests/navigation.rs asks the Rust port the same.
//   node --import tsx native/sim/golden/navigation.mts [output file]
// from the root of the repository.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {angle,Heights,laneOffset,onSeg,random,Roads} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid} from '../../../src/area'
import {lengthLabel,Navigation,routeBetween,type Destination,type Position} from '../../../src/navigation'
import {insideJunction,signalAxis} from '../../../src/signals'
import {stops} from '../../../src/taxi/stops'

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const rng=random(45045),pick=<T>(a:T[])=>a[Math.floor(rng()*a.length)]
const all=roads.roads.flatMap(r=>r.segments),um=(v:number)=>Math.round(v*1e6)/1e6
const near=stops.map((s:any):Destination=>({title:s.title,detail:s.street,x:s.x,z:s.z,heading:s.heading,curb:true}))
const somewhere=():Position=>{
  const s=pick(all),t=rng(),p=onSeg(s,t,(rng()-.5)*(rng()<.3?90:6))
  return {x:um(p.x),y:um(roads.height(s,t)),z:um(p.z),heading:um(s.angle+(rng()<.4?Math.PI:0)+(rng()-.5))}
}
const goal=():Destination=>{
  if(rng()<.65)return pick(near)
  const p=somewhere();return {title:'A spot',detail:'',x:p.x,z:p.z}
}
// ---- Routes ----
const routes:any[]=[]
for(let i=0;i<500;i++){
  const a=rng()<.6?(({x,z,heading}:any)=>({x,y:um(roads.land.at(x,z)),z,heading}))(pick(near)):somewhere(),b=goal()
  const r=routeBetween(roads,a as Position,b)
  routes.push([[a.x,(a as Position).y,a.z,a.heading],[b.title,b.x,b.z,b.heading??null,!!b.curb],
    r&&[um(r.distance),r.legs.length,...r.legs.filter((_,k)=>k%7===0||k===r.legs.length-1).flatMap(l=>[l.seg.road.id,l.rev?1:0,um(l.end.x),um(l.end.z)])]])
}
// ---- Drives: along the route, and now and then down another street ----
const drives:any[]=[]
for(let n=0;n<24;n++){
  const a=pick(near),b=pick(near.filter(s=>s!==a)),said:string[]=[],track:number[][]=[],steps:any[]=[]
  const nav=new Navigation(roads,s=>said.push(s))
  let p:Position={x:a.x,y:um(roads.land.at(a.x,a.z)),z:a.z,heading:a.heading!}
  const first=routeBetween(roads,p,b);if(!first){n--;continue}
  nav.use(first)
  let aside=0
  for(let i=0;i<1500&&nav.route;i++){
    if(!aside&&rng()<.004)aside=90
    if(aside){
      aside--
      p={...p,x:um(p.x+Math.sin(p.heading)*1.6),z:um(p.z-Math.cos(p.heading)*1.6)}
      p.y=um(roads.land.at(p.x,p.z))
    }else{
      // Towards a point ahead on the line, as a driver would.
      const line=nav.line!;let to=line[line.length-1],left=4
      for(let k=1;k<line.length;k++){const d=Math.hypot(line[k].x-line[k-1].x,line[k].z-line[k-1].z);if(d>=left){const t=left/d;to={x:line[k-1].x+(line[k].x-line[k-1].x)*t,z:line[k-1].z+(line[k].z-line[k-1].z)*t};break}left-=d}
      p={x:um(to.x),y:0,z:um(to.z),heading:um(Math.atan2(to.x-p.x,p.z-to.z)||p.heading)}
      const hit=roads.snap(p.x,p.z,60,undefined,false,p.heading);p.y=um(hit?hit.y:roads.land.at(p.x,p.z))
    }
    nav.update(1/15,p)
    track.push([p.x,p.y,p.z,p.heading])
    if(i%5===0||!nav.route)steps.push([i,said.length,nav.detours,...(nav.step?[nav.step.direction,um(nav.step.distance),um(nav.step.remaining),nav.step.street,nav.line!.length]:[])])
  }
  drives.push({goal:[b.title,b.x,b.z,b.heading??null,!!b.curb],start:[a.x,um(roads.land.at(a.x,a.z)),a.z,a.heading],track,steps,said})
}
// ---- Lights: links inside a junction, and arms whose light goes by another bearing ----
const inside:any[]=[],axes:any[]=[]
for(const s of all){
  const id=[s.road.id,um(s.a.x),um(s.a.z)]
  if(insideJunction(s))inside.push(id)
  for(const n of [s.a,s.b])if(signalAxis(n,s,99)!==99)axes.push([...id,n===s.b?1:0,um(signalAxis(n,s))])
}
const labels=[0,2.4,2.5,7.5,99,180,181,185,994.9,995,1049,1050,12345].map(m=>[m,lengthLabel(m)])
const out=process.argv[2]??fileURLToPath(new URL('navigation.json.gz',import.meta.url))
writeFileSync(out,gzipSync(JSON.stringify({routes,drives,labels,inside,axes}),{level:9}))
console.log(inside.length,'links inside junctions,',axes.length,'shifted lights,',routes.filter(r=>r[2]).length,'of',routes.length,'routes found,',drives.length,'drives,',drives.reduce((a,d)=>a+d.track.length,0),'positions,',drives.reduce((a,d)=>a+d.steps.at(-1)[2],0),'detours,',drives.filter(d=>d.said.at(-1)?.startsWith('Arrived')).length,'arrivals')
