// Combine the JSONL shards from map-gridlock.mjs. Each row in the CSV
// references one reproducible example, not every driver in the same queue.
import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {inside,onMap} from '../../src/area.ts'
import {busy,junctions,narrow,network,sites} from './map-gridlock.mjs'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const mapped=p=>onMap(p.x,p.z)
const isNarrow=c=>!c.one&&c.width<5.5
const countBy=(rows,key)=>Object.fromEntries(Object.entries(Object.groupBy(rows,key)).map(([k,v])=>[k,v.length]))

// Follow the obstructing vehicles until the path ends or loops back.
// Require everyone in the loop to have remained stopped for two cycles.
// One late snapshot cannot establish the cause of every long wait.
function cycle(alert){
  for(const start of alert.blocked){
    const path=[]
    let c=alert.queue.find(q=>q.id===start)
    while(c){
      if(path.includes(c)){
        const loop=path.slice(path.indexOf(c))
        if(loop.every(q=>q.stuck>=64))return loop
        break
      }
      path.push(c)
      c=alert.queue.find(q=>q.id===c.obstruction?.id)
    }
  }
  return []
}
function example(site,a){
  const loop=cycle(a)
  const cars=loop.length?loop:a.at.filter(c=>a.blocked.includes(c.id))
  const x=Math.round(cars.reduce((n,c)=>n+c.x,0)/cars.length),z=Math.round(cars.reduce((n,c)=>n+c.z,0)/cars.length)
  const names=[...new Set(cars.map(c=>c.name||'Road '+c.road))]
  const angle=loop.length===2?Math.cos((loop[0].heading-loop[1].heading)*Math.PI/180):0
  const pattern=!loop.length?'Long wait':loop.length>2?'Multi-vehicle loop':
    angle<-.8?'Opposing pair':angle>.8?'Parallel pair':'Crossing pair'
  return {x,z,street:names.join(' / '),zone:inside(x,z)?'Taxi':'Old',pattern,
    narrow:cars.some(isNarrow),busy:busy.some(j=>distance(j,{x,z})<22),
    queue:a.queue.filter(q=>q.stuck>=64).length,site:site.id,seconds:a.tick/20,detector:a.kind,
    ids:cars.map(c=>c.id).join(' '),roads:[...new Set(cars.map(c=>c.road))].join(' ')}
}
export function report(files){
  const runs=files.flatMap(file=>readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l)))
    .sort((a,b)=>a.id-b.id)
  assert.equal(new Set(runs.map(r=>r.id)).size,runs.length,'duplicate sites')
  const planned=sites()
  for(const r of runs)assert.ok(planned[r.id]&&distance(r,planned[r.id])<.01,'unknown site '+r.id)
  const observed=new Set(runs.flatMap(r=>r.visited)),passed=new Set(runs.flatMap(r=>r.junctions))
  const coverage=(list,has)=>[list.filter(has).length,list.length]
  const alerts=runs.flatMap(r=>r.alerts)
  // Some approaches run past the playable edge of the old map.
  const persistent=runs.flatMap(r=>r.alerts.filter(a=>a.blocked).map(a=>example(r,a)))
  const examples=persistent.filter(mapped)
  const groups=[]
  // Use an actual location as the anchor. A queue cannot extend a cluster
  // indefinitely by chaining more observations onto the back of it.
  examples.sort((a,b)=>Number(a.pattern==='Long wait')-Number(b.pattern==='Long wait')||b.queue-a.queue)
  for(const e of examples){
    const group=groups.find(g=>distance(e,g)<40)
    if(group)group.observations.push(e)
    else groups.push({...e,observations:[e]})
  }
  const areas=groups.map(({observations,...g})=>({...g,
    sites:new Set(observations.map(e=>e.site)).size,examples:observations.length,
    replay:'node --import tsx scripts/slavija/map-gridlock.mjs '+g.site}))
    .sort((a,b)=>b.sites-a.sites||b.queue-a.queue)
  const loops=areas.filter(g=>g.pattern!=='Long wait')
  const stats={sites:runs.length,planned:planned.length,withTraffic:runs.filter(r=>r.drivers).length,
    byTarget:countBy(runs,r=>r.kind),drivers:runs.reduce((n,r)=>n+r.drivers,0),
    roads:coverage(network.filter(r=>r.points.some(mapped)),r=>observed.has(r.id)),
    narrow:coverage(narrow,r=>observed.has(r.id)),
    junctions:coverage(junctions.filter(mapped),n=>passed.has(n.key)),
    busy:coverage(busy.filter(mapped),n=>passed.has(n.key)),
    alerts:alerts.length,byOutcome:countBy(alerts,a=>a.delay?'moving':a.replayed?'recovered':a.lost?'lost':a.blocked?'persistent':'nearby'),
    beyondMap:persistent.length-examples.length,persistentByDetector:countBy(examples,e=>e.detector),
    affectedSites:new Set(examples.map(e=>e.site)).size,
    areas:areas.length,patterns:countBy(areas,g=>g.pattern),zones:countBy(areas,g=>g.zone),
    narrowAreas:areas.filter(g=>g.narrow).length,busyAreas:areas.filter(g=>g.busy).length,
    multipleSites:areas.filter(g=>g.sites>1).length,
    loops:loops.length,loopsByZone:countBy(loops,g=>g.zone),
    narrowLoops:loops.filter(g=>g.narrow).length,busyLoops:loops.filter(g=>g.busy).length}
  return {stats,areas,runs,examples}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {stats,areas}=report(process.argv.slice(2))
  console.error(JSON.stringify(stats,null,2))
  if(areas.length)console.log(Object.keys(areas[0]).join(','))
  for(const row of areas)console.log(Object.values(row).map(v=>typeof v==='string'?'"'+v.replaceAll('"','""')+'"':v).join(','))
}
