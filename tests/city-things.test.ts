import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Buckets,d2Seg,inRing,rings} from '../src/geo'
import {Builder,type UV} from '../src/mesh'
import type {Collider} from '../src/physics'
import type {Signs} from '../src/signs'
import {taxiParkingReserved} from '../src/taxi/stops'
import {gapTo} from '../src/novi/props'
import {noviEast} from '../src/novi/bloks'
import {lampPlaces} from '../src/city-trees/lamps'
import {CityThings,wireAt,wireLines} from '../src/city-things/layout'
import {cobbles,east,setts,trolley} from '../src/city-things/lists'
import {kerbPaint} from '../src/city-things/paint'
import {PLAIN,ROW,WALK,SETTS,COBBLES} from '../src/city-things/ground'
import {groundPaths} from '../src/city-things/streets'
import {zoneAt} from '../src/city-things/zones'
import {roads} from './roads'

const gz=(f:string)=>JSON.parse(gunzipSync(readFileSync(f)).toString())
const uv:UV=[0,0,1,1],signs=new Proxy({},{get:()=>()=>uv}) as Signs
/** A tile with its houses, and paving everywhere else. */
function lay(key:string){
  const [ox,oz]=key.split('_').map(v=>+v*512),walls=new Buckets<Collider>(28),cells=new Uint8Array(512*512).fill(1),added:Collider[]=[]
  for(const b of gz(`public/map/b/${key}.bg`)){
    const r=rings(b[5])[0].map((v:number,i:number)=>v*.1+(i%2?oz:ox))
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)walls.insert({kind:'wall',id:`w${b[0]}_0_${i/2}`,x1:r[j],z1:r[j+1],x2:r[i],z2:r[i+1],
      y:roads.land.at(r[i],r[i+1])-.75,height:b[2]*.1+2,thickness:.16},Math.min(r[j],r[i]),Math.min(r[j+1],r[i+1]),Math.max(r[j],r[i]),Math.max(r[j+1],r[i+1]),1)
    const xs=r.filter((_:number,i:number)=>i%2===0),zs=r.filter((_:number,i:number)=>i%2)
    for(let x=Math.max(ox,Math.floor(Math.min(...xs)));x<Math.min(ox+512,Math.max(...xs));x++)
      for(let z=Math.max(oz,Math.floor(Math.min(...zs)));z<Math.min(oz+512,Math.max(...zs));z++)if(inRing(x+.5,z+.5,r))cells[(z-oz)*512+x-ox]=4
  }
  const add=(c:Collider)=>{
    added.push(c)
    if(c.kind!=='wall')walls.insert(c,c.x,c.z,c.x,c.z,c.kind==='pole'?c.radius:Math.hypot(c.width,c.length)/2)
  }
  const sample=(x:number,z:number)=>cells[Math.floor(z-oz)*512+Math.floor(x-ox)]
  const open=(x:number,z:number,off:number)=>x>=ox&&z>=oz&&x<ox+512&&z<oz+512&&!taxiParkingReserved(x,z)&&sample(x,z)!==4&&
    roads.grid.at(x,z).every(s=>s.elevated||d2Seg(s,x,z)>=(s.road.width/2+off)**2)
  const solid=new Builder(),labels=new Builder(),lights:number[]=[]
  const things=new CityThings({ox,oz,roads,walls,sample,open,kit:{solid,labels,signs},begin(){},light:(_p,_w,r)=>{lights.push(r)},
    clear:(x,z,o)=>open(x,z,o)&&walls.at(x,z).every(w=>w.kind==='wall'||Math.hypot(w.x-x,w.z-z)>1.2),
    box:(x,y,z,heading,width,length,height)=>add({kind:'box',id:'box',x,y,z,heading,width,length,height}),
    post:(x,y,z,height,radius)=>add({kind:'pole',id:`${added.length}:${height===.95?'bollard':'post'}`,x,y,z,height,radius})})
  const segments=[...roads.grid.within(ox+256,oz+256,270)]
  const street=(gz(`public/map/s/${key}.bg`)[4] as [number,number,number,string][]).map(([kind,x,z,label])=>({kind,x:ox+x*.1,z:oz+z*.1,label:String(label||'Beograd')}))
    .filter(p=>p.x>=ox&&p.z>=oz&&p.x<ox+512&&p.z<oz+512)
  things.fountain();things.fences();things.containers()
  for(const p of street)if(p.kind===3)things.stop(p.x,p.z,p.label);else if(p.kind===8)things.kiosk(p.x,p.z)
  things.taxis();things.wires(segments,lampPlaces)
  for(const s of segments)things.parking(s)
  for(const s of segments)if(s.road.name&&s.a.links.length>2&&s.road.idx>1&&s.road.idx<7&&s.length>10)things.corner(s)
  things.bollards(segments)
  const paint=new Builder()
  kerbPaint(paint,roads,street,ox,oz)
  return {added,solid,labels,paint,log:things.log,lights}
}
const keys=['-1_-1','0_-2','-1_-3','1_-1','0_0','-1_-2','1_-2','-2_-2','0_2','1_2']
const laid=keys.map(key=>({key,...lay(key)}))

test('nothing solid stands on a carriageway, in a house or on a taxi stop',()=>{
  let n=0
  for(const {key,added} of laid)for(const c of added){
    if(c.kind==='wall')continue
    n++
    const name=`${key} ${c.id} at ${c.x|0},${c.z|0}`
    assert.ok(!taxiParkingReserved(c.x,c.z),name+' on a taxi stop')
    for(const s of roads.grid.at(c.x,c.z)){
      if(s.elevated)continue
      assert.ok(d2Seg(s,c.x,c.z)>(s.road.width/2+.2)**2,name+' on '+s.road.name)
      if(c.kind==='box')for(let t=0;t<=1;t+=.05)assert.ok(gapTo(c,s.a.x+(s.b.x-s.a.x)*t,s.a.z+(s.b.z-s.a.z)*t)>s.road.width/2-.05,name+' reaches into '+s.road.name)
    }
  }
  assert.ok(n>1500,String(n))
})
test('every kind of thing appears, within budget',()=>{
  const all=new Map<string,number>()
  for(const {key,solid,labels,paint,log,lights} of laid){
    for(const [k] of log)all.set(k,(all.get(k)??0)+1)
    const triangles=(solid.indices.length+labels.indices.length+paint.indices.length)/3
    assert.ok(triangles<42000,`${key} ${triangles}`)
    assert.ok([...solid.pos,...labels.pos,...paint.pos].every(Number.isFinite),key)
    assert.ok(lights.length<60,`${key} ${lights.length} lamps`)
  }
  if(process.env.LOG)for(const {key,log,solid,labels,paint} of laid)console.log(key,solid.indices.length/3,labels.indices.length/3,paint.indices.length/3,JSON.stringify(log.reduce((a,[k])=>({...a,[k]:(a[k]??0)+1}),{} as Record<string,number>)))
  if(process.env.LOG)for(const k of all.keys())console.log(k,all.get(k),laid.flatMap(l=>l.log).filter(l=>l[0]===k).slice(0,8).map(l=>`${l[1]|0},${l[2]|0}`).join(' '))
  for(const k of ['kiosk','shelter','stop sign','taxi sign','container','bollard','parking plate','blades','lantern','wire post','hoarding','fountain'])assert.ok(all.get(k),k)
})
test('a tile is always laid out alike',()=>assert.deepEqual(lay(keys[0]).log,laid[0].log))
test('the street lists still match the road map',()=>{
  assert.equal(east,noviEast)
  const ids=new Set(roads.roads.map(r=>r.id))
  for(const [name,list] of Object.entries({setts,cobbles,trolley})){
    const missing=[...list].filter(id=>!ids.has(id))
    assert.ok(missing.length<=list.size*.05,`${name}: ${missing}`)
  }
  assert.ok(roads.roads.filter(r=>cobbles.has(r.id)).every(r=>r.bits&16))
})
test('the ground of a tile is laid along its streets',()=>{
  const rows=groundPaths(roads,-512,-1536)
  assert.ok(rows.length>0&&rows.length%ROW===0&&rows.every(Number.isFinite))
  for(let i=0;i<rows.length;i+=ROW)assert.ok(rows[i+4]>0&&rows[i+5]>=PLAIN&&rows[i+5]<=WALK)
  assert.equal(groundPaths(roads,-2560,0).length,0)
})
test('wires join up along a street and hang clear of a bus',()=>{
  let joints=0
  for(const s of roads.roads.flatMap(r=>r.segments)){
    if(!trolley.has(s.road.id)||s.road.tunnel||s.elevated)continue
    const lines=wireLines(roads,s)
    for(const l of lines)for(let u=0;u<=1;u+=.1){const p=wireAt(roads,l,u);assert.ok(p[1]-roads.land.at(p[0],p[2])>4.6,`${s.road.name} ${p}`)}
    const next=s.b.links.find(q=>q!==s&&q.road===s.road&&q.a===s.b)
    if(!next||!lines.length)continue
    const after=wireLines(roads,next)
    if(after.length!==lines.length)continue
    lines.forEach(([,q],i)=>{assert.ok(Math.hypot(q[0]-after[i][0][0],q[2]-after[i][0][2])<.35);joints++})
  }
  assert.ok(joints>500)
})
test('parking zones follow the change of 2025',()=>{
  assert.equal(zoneAt(-600,-850).name,'ЗОНА A');assert.equal(zoneAt(505,1500).color,'#1f7a4d')
})

test('Gardoš uses stone on the climb and keeps Gardoška asphalt',()=>{
  const rows=groundPaths(roads,-4096,-4608),kinds=new Set<number>()
  for(let i=0;i<rows.length;i+=ROW)kinds.add(rows[i+5])
  assert.deepEqual(kinds,new Set([SETTS,COBBLES]))
  for(const id of [25208265,330469053,25208266,444473879]){
    assert.ok(roads.roads.find(r=>r.id===id)!.bits&16)
  }
  assert.ok(!setts.has(25309236)&&!cobbles.has(25309236))
})
