// Writes ground.json.gz: what the real Roads and Potholes of the game answer
// all over the map. tests/ground.rs asks the Rust port the same questions.
//   node --import tsx native/sim/golden/ground.mts [output file]
// from the root of the repository. The kerbs depend on src/lanes.ts too, so
// run it on committed sources.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {angle,closestT,d2Seg,Heights,mix,onLane,onSeg,outgoing,permitted,random,Roads,to,type Segment} from '../../../src/geo'
import {decodeHeightfield} from '../../../src/heightfield'
import {grid,improved} from '../../../src/area'
import {widened} from '../../../src/kerbs'
import {Potholes} from '../../../src/potholes'
import {TramNetwork} from '../../../src/trams/network'
import {cuts,brankoRoof,isInTunnel} from '../../../src/spans/profiles'
import {banks} from '../../../src/spans/autokomanda'
import {isMouth} from '../../../src/spans/portals'
import * as rail from '../../../src/rail/ground'
import * as motorway from '../../../src/motorway/cut'
import * as underpass from '../../../src/spans/underpass'

const gz=(file:string)=>gunzipSync(readFileSync('public/'+file)),raw=(name:string)=>JSON.parse(gz(name+'.bg').toString())
const cells=((grid.east-grid.west)/16+1)*((grid.south-grid.north)/16+1)
const roads=new Roads(new Heights(decodeHeightfield(new Uint8Array(gz('map/terrain.bin')),cells),raw('map/levels')),raw('map/roads'),raw('map/outline'),raw('map/turns'))
const trams=new TramNetwork(roads,raw('trams/network'))
const railAt=(x:number,z:number,r:number,y:number)=>trams.near(x,z,r,y)
roads.railAt=railAt
const potholes=new Potholes(roads),{land}=roads
const rng=random(20261226),pick=<T>(a:T[])=>a[Math.floor(rng()*a.length)],span=(a:number,b:number)=>a+(b-a)*rng()
const mm=(v:number)=>Math.round(v*1000),um=(v:number)=>Math.round(v*1e6)

// ---- Where to look ----
const places:string[]=[],points:number[][]=[]
let place=0
const at=(name:string)=>{place=places.push(name)-1}
/** One spot with the heights a wheel may come from: the ground, every deck here, between and beyond them. */
function probe(x:number,z:number,most=6){
  x=mm(x)/1000;z=mm(z)/1000
  const base=land.at(x,z),refs=[base+span(-.25,.35)]
  for(const s of roads.grid.at(x,z)){
    if(!s.elevated)continue
    const t=closestT(s,x,z)
    if(d2Seg(s,x,z,t)>(s.road.width/2+4)**2)continue
    const h=mix(s.ya,s.yb,t)
    refs.push(h+span(-.2,.3),mix(base,h,span(.2,.8)),h+span(1,3),h-span(1.2,3))
  }
  for(const y of refs.slice(0,most))points.push([place,mm(x),mm(z),mm(y)])
}
const all=roads.roads.flatMap(r=>r.segments)
const beside=(s:Segment,o:number)=>onSeg(s,rng(),o*(rng()<.5?-1:1))
const spots=(name:string,n:number,from:Segment[],off:(s:Segment)=>number,most?:number)=>{
  at(name)
  if(!from.length)throw new Error('nothing for '+name)
  for(let i=0;i<n;i++){const s=pick(from),p=beside(s,off(s));probe(p.x,p.z,most)}
}
const box=(name:string,n:number,x0:number,x1:number,z0:number,z1:number)=>{at(name);for(let i=0;i<n;i++)probe(span(x0,x1),span(z0,z1))}
const half=(s:Segment)=>s.road.width/2
const decks=all.filter(s=>s.elevated&&!s.road.tunnel&&!cuts.has(s))
const surface=all.filter(s=>!s.elevated)
spots('lanes',2500,surface.filter(s=>s.road.idx>=2),s=>half(s)*rng())
spots('footpaths and alleys',500,surface.filter(s=>s.road.idx<2),s=>half(s)*rng()*1.3)
spots('kerbs',2500,surface.filter(s=>s.road.idx>=2),s=>half(s)+span(-.15,.35))
spots('tapered kerbs',900,surface.filter(s=>s.road.kerbs),s=>half(s)+span(-1,1.2))
at('junctions')
const junctions=[...roads.nodes.values()].filter(n=>n.links.length>2)
for(let i=0;i<2200;i++){const n=pick(junctions);probe(n.x+span(-12,12),n.z+span(-12,12),3)}
spots('setts',250,surface.filter(s=>s.road.bits&16),s=>half(s)*rng()*1.2)
spots('bridges',420,decks,s=>half(s)*rng())
spots('edges of bridges',240,decks,s=>half(s)+span(-.2,4))
spots('flared decks',90,decks.filter(s=>s.flare),s=>half(s)+span(-.5,3),4)
spots('walkways of river bridges',90,decks.filter(s=>s.walk),s=>half(s)+span(0,4),4)
at('ends of decks')
const shores=decks.filter(s=>s.shoreA||s.shoreB)
for(let i=0;i<240;i++){const s=pick(shores),[x,z]=(s.shoreA??s.shoreB)!;probe(x+span(-7,7),z+span(-7,7),5)}
at('under bridges')
const under=surface.filter(s=>s.road.idx>=2&&roads.grid.at((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2).some(q=>decks.includes(q)))
for(let i=0;i<500;i++){const s=pick(under),p=beside(s,half(s)*rng()*1.2);probe(p.x,p.z,5)}
spots('tunnels',200,all.filter(s=>s.road.tunnel),s=>half(s)*rng()*1.3,5)
spots('open cuts of tunnels',110,all.filter(s=>cuts.has(s)),s=>half(s)*rng()*1.5,5)
at('railway')
for(let i=0;i<1300;i++){const [x,z]=rail.place(span(-60,rail.END+40),span(-1,1)*pick([8,30,66]));probe(x,z,4)}
at('motorway cut')
for(let i=0;i<700;i++){const p=motorway.place(span(150,4100),span(-50,50));probe(p.x,p.z,4)}
at('Autokomanda')
for(let i=0;i<500;i++){const p=underpass.place(span(-240,170),span(-30,36));probe(p.x,p.z)}
box('Autokomanda flyovers',150,440,640,2140,2420)
box('Brankova and Zeleni venac',600,-680,-500,-625,-470)
box('Savamala',400,-815,-600,-672,-440)
box('west of Brankov most',200,-1500,-1300,-560,-470)
box('Slavija',500,430,566,766,904)
at('tram rails')
const rails=[...new Set([...trams.edges.cells.values()].flat())]
for(let i=0;i<700;i++){const {a}=pick(rails);probe(a.x+span(-2.2,2.2),a.z+span(-2.2,2.2),4)}
at('potholes')
for(let i=0;i<1300;i++){
  const h=pick(potholes.all),u=span(-1,1)*h.long,v=span(-1,1)*h.wide,s=Math.sin(h.angle),c=Math.cos(h.angle)
  points.push([place,mm(h.x+u*s+v*c),mm(h.z-u*c+v*s),mm(h.y+span(-.1,.1))])
}
at('water')
const banked=roads.water.flatMap(p=>p)
for(let i=0;i<500;i++){const r=pick(banked),k=2*Math.floor(rng()*r.length/2);probe(r[k]+span(-40,40),r[k+1]+span(-40,40))}
box('open land',2000,grid.west,grid.east,grid.north,grid.south)
box('past the rim',60,grid.west-60,grid.west+30,grid.north,grid.south)
box('past the rim',60,grid.west,grid.east,grid.south-30,grid.south+60)

// ---- What the game answers ----
const kinds=['road','paving','grass','water'] as const
// A cover of stripes, since the real one comes from the tiles of the city.
const cover=(x:number,z:number)=>([undefined,'grass','paving','water','grass'] as const)[((Math.floor(x/7)*3+Math.floor(z/11))%5+5)%5]
// 0: the game on a dry day. 1: with a cover, in the rain. 2: neither rails nor potholes.
const hits:number[][]=[]
points.forEach((p,i)=>{
  const [,x,z,y]=p
  for(const mode of i%4===0?[0,1]:i%8===1?[0,2]:[0]){
    roads.railAt=mode<2?railAt:undefined;roads.cover=mode===1?cover:undefined;roads.wet=mode===1?.7:0
    const g=(mode<2?potholes:roads).ground(x/1000,z/1000,y/1000)
    hits.push([i,mode,um(g.y),kinds.indexOf(g.surface as any),Math.round(g.grip!*1e6),um(g.dip??0),Math.round((g.pothole?.size??0)*1e6)])
  }
})
roads.railAt=railAt;roads.cover=undefined;roads.wet=0

const sides:number[][]=[]
for(let i=0;i<1500;i++){
  const [x,z]=rail.place(span(-60,rail.END+20),span(-60,60)),q=[mm(x),mm(z)]
  sides.push([...q,...[0,1,2].map(k=>um(land.at(q[0]/1000,q[1]/1000,k)))])
}
// Every piece of deck, cut and tunnel, with all that was worked out for it.
const pieces=all.filter(s=>s.elevated).map(s=>[s.road.id,um(s.i),um(s.along),um(s.length),um(s.ya),um(s.yb),
  +cuts.has(s)+2*+banks.has(s),um(s.walk??0),...(s.flare??[0,0,0]).map(um),...(s.shoreA??[0,0,0,0]).map(um),...(s.shoreB??[0,0,0,0]).map(um)])
const kerbs=roads.roads.filter(r=>r.kerbs).map(r=>[r.id,...r.kerbs!.flatMap((side,k)=>side.flatMap(e=>[k,+e.atStart,um(e.by),um(e.length),+e.plain]))])

const snaps:number[][]=[],placed:number[][]=[]
for(let i=0;i<1500;i++){
  const [,x,z,h]=pick(points),aim=i%3?um(span(-4,4)):null,y=i%2?h:null,radius=[2,30,100][i%5%3],plain=+(i%7<3)
  const q=roads.snap(x/1000,z/1000,radius,y===null?undefined:y/1000,!!plain,aim===null?undefined:aim/1e6)
  snaps.push([x,z,radius,y as number,plain,aim as number,...(q?[q.seg.road.id,um(q.seg.i),um(q.x),um(q.y),um(q.z),um(q.t),um(q.distance),um(q.angle)]:[])])
  const p=roads.place(x/1000,z/1000,aim===null?undefined:aim/1e6,!!plain,y===null?undefined:y/1000)
  placed.push([x,z,aim as number,plain,y as number,...(p?[p.road.id,um(p.seg.i),um(p.x),um(p.y),um(p.z),um(p.heading)]:[])])
}
// Yes or no questions, beside the places where the answer changes.
const asked:number[][]=[]
const mouths=[...all.filter(s=>s.road.tunnel).flatMap(s=>[s.a,s.b]),{x:-3330,z:-308},{x:-2020,z:-566},{x:-4765,z:-1348},{x:-5965,z:797}]
for(let i=0;i<3000;i++){
  const n=pick(mouths),x=mm(n.x+span(-14,14)),z=mm(n.z+span(-14,14)),y=mm(land.at(x/1000,z/1000)-span(0,7))
  const X=mm(span(-1400,-650)),Z=mm(span(-600,-460)),Y=mm(span(74,92))
  asked.push([x,z,y,+isMouth(x/1000,z/1000),+isInTunnel(roads,{x:x/1000,y:y/1000,z:z/1000}),+roads.isWater(x/1000,z/1000),
    X,Z,Y,um(brankoRoof({x:X/1000,y:Y/1000,z:Z/1000},i%2*3))])
}
// Every fourth will do: one that differs moves all that follow in its street.
const holes=potholes.all.filter((_,i)=>i%4===0).map(h=>[mm(h.x),mm(h.z),um(h.y),um(h.long),um(h.wide),um(h.angle)])
const count={roads:roads.roads.length,segments:all.length,nodes:roads.nodes.size,controls:roads.controls.length,holes:potholes.all.length}
const kerbed=all.filter(s=>s.road.kerbs)
// Which ways lead on from the end of a street and which of them the signs
// allow, with a point in the lane. Half of them where a sign forbids something.
const ruled=[...roads.nodes.values()].filter(n=>n.rules)
const onward=Array.from({length:3000},(_,i)=>{
  const seg=i%2?pick(all):pick(pick(ruled).links),rev=rng()<.5,s={seg,rev},d=mm(span(-2,seg.length+2)),lane=Math.floor(rng()*4),p=onLane(s,d/1000,lane)
  return [seg.road.id,um(seg.i),+rev,d,lane,um(p.x),um(p.z),um(angle(s)),
    ...outgoing(to(s),i%3===0).flatMap(q=>[q.seg.road.id,um(q.seg.i),+q.rev,+permitted(s,q.seg)])]
})
const near=Array.from({length:1000},(_,i)=>{
  const h=pick(potholes.all),x=mm(h.x+span(-9,9)),z=mm(h.z+span(-9,9)),r=i%2?4:25
  return [x,z,r,...[...potholes.within(x/1000,z/1000,r)].map(q=>potholes.all.indexOf(q))]
})
const borders=Array.from({length:2000},()=>{
  const x=mm(span(1000,5200)),z=mm(span(1500,6500)),t=mm(span(0,rail.END)),s=pick(kerbed),p=onSeg(s,rng(),span(-9,9)),u=mm(p.x),v=mm(p.z)
  return [x,z,+improved(x/1000,z/1000),t,um(rail.bearing(t/1000)),um(rail.railTop(t/1000)),s.road.id,um(s.i),u,v,um(widened(s,u/1000,v/1000))]
})
const columns=(rows:number[][])=>rows[0].map((_,k)=>rows.map(r=>r[k]))
const text=JSON.stringify({places,count,points:columns(points),hits:columns(hits),sides:columns(sides),pieces,kerbs,snaps,placed,asked:columns(asked),holes:columns(holes),onward,near,borders:columns(borders)})
const file=process.argv[2]??fileURLToPath(new URL('./ground.json.gz',import.meta.url))
writeFileSync(file,gzipSync(text,{level:9}))
console.log(`${points.length} points, ${hits.length} answers, ${pieces.length} raised pieces, ${kerbs.length} tapered ways, ${potholes.all.length} holes`,count)
console.log(`${onward.length} ends of streets, ${onward.flatMap(r=>r.slice(8).filter((_,i)=>i%4===3&&!r[8+i])).length} turns forbidden, ${borders.filter(b=>b[2]).length} of ${borders.length} spots in the improved part`)
places.forEach((p,i)=>console.log(p,points.filter(q=>q[0]===i).length))
const tally=new Map<string,number>()
for(const [,mode,,kind,grip,dip] of hits){const k=`mode ${mode}, ${kinds[kind]}, grip ${grip/1e6}${dip?', in a pothole':''}`;tally.set(k,(tally.get(k)??0)+1)}
for(const [k,n] of [...tally].sort())console.log(k,n)
