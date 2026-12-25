// Compile what the survey knows about the small things in the bloks: walls,
// fences, game tables, waste containers, garages and car park bays.
// Run from the repository root with the cached extract in .cache:
//   node --import tsx scripts/novi/sites.mjs
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const load=f=>import(pathToFileURL(resolve(f)).href)
const {roads}=await load('tests/roads.ts')
const {d2Seg,inRing,rings,Buckets,random}=await load('src/geo.ts')
const lines=f=>readFileSync('.cache/'+f,'utf8').trim().split('\n').map(l=>JSON.parse(l))
const inside=(x,z)=>x<-1450&&x>-7700&&z>-3000&&z<2500
const r1=v=>Math.round(v*10)/10
const buildings=new Buckets(64)
for(const f of readdirSync('public/map/b')){
  const [tx,tz]=f.split('.')[0].split('_').map(Number)
  if(tx>-3||tx<-16||tz<-7||tz>5)continue
  for(const b of JSON.parse(gunzipSync(readFileSync('public/map/b/'+f)))){
    const ring=rings(b[5])[0].map((v,i)=>v*.1+(i%2?tz:tx)*512)
    const xs=ring.filter((_,i)=>i%2==0),zs=ring.filter((_,i)=>i%2)
    buildings.insert({id:b[0],ring},Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),4)
  }
}
const areas=lines('areas.ndjson'),nodes=lines('nodes.ndjson'),ways=lines('ways.ndjson')
// 0 table tennis, 1 chess, 2 waste containers, 3 playground, 4 bars for exercise
const spots=[]
const spot=(k,x,z)=>{if(inside(x,z)&&!spots.some(s=>s[0]===k&&Math.hypot(s[1]-x,s[2]-z)<(k===2?9:k>2?14:1.5)))spots.push([k,r1(x),r1(z)])}
const mid=p=>[p.reduce((n,a)=>n+a[0],0)/p.length,p.reduce((n,a)=>n+a[1],0)/p.length]
for(const [,x,z,t] of nodes){
  if(t.sport==='table_tennis')spot(0,x,z)
  if(t.sport==='chess')spot(1,x,z)
  if(/^(waste_disposal|recycling)$/.test(t.amenity))spot(2,x,z)
  if(t.leisure==='playground')spot(3,x,z)
  if(t.leisure==='fitness_station'||t.sport==='fitness'&&!t.building&&!t.shop&&t.leisure!=='fitness_centre'&&t.leisure!=='sports_centre')spot(4,x,z)
}
for(const [,p,,t] of areas){
  if(!p.length)continue
  if(t.leisure==='fitness_station'||t.leisure==='pitch'&&t.sport==='fitness')spot(4,...mid(p))
  if(t.sport==='chess')spot(1,...mid(p))
}
// 0 concrete wall, 1 retaining wall, 2 fence
const walls=[]
const wall=(p,t)=>{
  const k=t.barrier==='wall'?0:t.barrier==='retaining_wall'?1:t.barrier==='fence'?2:-1
  if(k<0||!p.length||!p.every(a=>inside(...a)))return
  const out=[p[0]]
  for(const q of p.slice(1))if(Math.hypot(q[0]-out.at(-1)[0],q[1]-out.at(-1)[1])>1.2)out.push(q)
  if(out.length>1)walls.push([k,Math.round((parseFloat(t.height)||0)*10),...out.flat().map(r1)])
}
for(const w of ways)wall(w[1],w.find(v=>v&&typeof v==='object'&&!Array.isArray(v))??{})
for(const [,p,,t] of areas)wall(p,t)
// Footprints of the low garages which get painted doors.
const garages=[]
for(const [,p,,t] of areas)if(/^garages?$/.test(t.building)&&inside(...p[0]))garages.push(p.slice(0,-1).flat().map(r1))
// Car parks. A bay is kept when a parked car fits inside the surveyed area
// clear of every lane and building.
const bays=[],taken=new Buckets(16)
const fits=(ring,x,z,h)=>{
  const s=Math.sin(h),c=-Math.cos(h)
  for(const [u,v] of [[0,0],[1.7,.65],[1.7,-.65],[-1.7,.65],[-1.7,-.65]]){
    const px=x+s*u-c*v,pz=z+c*u+s*v
    if(!inRing(px,pz,ring))return false
  }
  for(const [u,v] of [[0,0],[2.3,.95],[2.3,-.95],[-2.3,.95],[-2.3,-.95]]){
    const px=x+s*u-c*v,pz=z+c*u+s*v
    for(const q of roads.grid.at(px,pz))if(d2Seg(q,px,pz)<(q.road.width*.5+(q.elevated?1.5:.12))**2)return false
    for(const b of buildings.at(px,pz))if(inRing(px,pz,b.ring))return false
  }
  for(const o of taken.within(x,z,5)){
    const dx=x-o.x,dz=z-o.z,along=Math.abs(dx*Math.sin(o.h)-dz*Math.cos(o.h)),side=Math.abs(dx*Math.cos(o.h)+dz*Math.sin(o.h))
    if(Math.abs(Math.cos(o.h-h))>.9?along<4.9&&side<2.38:Math.hypot(dx,dz)<4.1)return false
  }
  return true
}
let run
const bay=(ring,x,z,h)=>{
  if(!inside(x,z)||!fits(ring,x,z,h)){run=undefined;return}
  taken.insert({x,z,h},x,z)
  if(run&&Math.abs(run.h-h)<1e-6){run.n++;return}
  run={x,z,h,n:1};bays.push(run)
}
const lots=areas.filter(([,p,,t])=>p.length>3&&inside(...p[0])&&/^parking(_space)?$/.test(t.amenity)&&!/underground|multi-storey|rooftop/.test(t.parking??''))
for(const [,p,,t] of lots){
  const ring=p.slice(0,-1).flat()
  const xs=p.map(a=>a[0]),zs=p.map(a=>a[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2
  const R=Math.hypot(Math.max(...xs)-cx,Math.max(...zs)-cz)
  // Beside the aisles
  for(const s of roads.grid.within(cx,cz,R)){
    if(s.road.idx>2||s.elevated||s.length<3)continue
    for(const side of [-1,1]){
      run=undefined
      for(let d=1.3;d<s.length-1;d+=2.5){
        const off=side*(s.road.width*.5+2.55),x=s.a.x+s.dx*d-s.dz*off,z=s.a.z+s.dz*d+s.dx*off
        bay(ring,x,z,s.angle+Math.PI/2)
        if(run){run.dx??=s.dx*2.5;run.dz??=s.dz*2.5}
      }
    }
  }
  // Along the outline, where the lot is only a strip next to a street
  for(let i=1;i<p.length;i++){
    const [ax,az]=p[i-1],[bx,bz]=p[i],l=Math.hypot(bx-ax,bz-az)
    if(l<2.4)continue
    const dx=(bx-ax)/l,dz=(bz-az)/l
    for(const [depth,step,turn] of [[2.4,2.5,Math.PI/2],[1.1,5.6,0]])for(const side of [-1,1]){
      run=undefined
      for(let d=step/2;d<=l-step/2+.05;d+=step){
        bay(ring,ax+dx*d-dz*depth*side,az+dz*d+dx*depth*side,Math.atan2(dx,-dz)+turn)
        if(run){run.dx??=dx*step;run.dz??=dz*step}
      }
    }
  }
}
// [x, z, count, heading]. Bays follow each other along the row, 2.5 m apart
// side by side or 5.6 m nose to tail, which a negative count marks.
const rows=bays.map(b=>[r1(b.x),r1(b.z),Math.hypot(b.dx??0,b.dz??0)>4?-b.n:b.n,Math.round(b.h*1000)/1000])
console.log({spots:[0,1,2,3,4].map(k=>spots.filter(s=>s[0]===k).length),walls:walls.length,garages:garages.length,lots:lots.length,rows:rows.length,bays:bays.reduce((n,b)=>n+b.n,0)})
const json='{'+Object.entries({spots,walls,garages,bays:rows}).map(([k,v])=>`"${k}":[\n`+v.map(a=>JSON.stringify(a)).join(',\n')+'\n]').join(',\n')+'}\n'
writeFileSync('src/novi/props-sites.json',json);console.log(json.length)
