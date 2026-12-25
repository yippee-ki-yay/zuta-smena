import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plantCity} from '../src/city-trees/plant'
import {eastOfSava,footway,lined,rowsAt,verges} from '../src/city-trees/rows'
import {lampPlaces} from '../src/city-trees/lamps'
import {streets,parks,singles} from '../src/city-trees/streets'
import {plain,species,type Kind} from '../src/city-trees/species'
import {names,BUSH,GIANT,MAPLE,PAGODA,PLANE,STUBS} from '../src/novi/trees-mesh'
import {Buckets,d2Seg,inRing,onSeg,rings,type RawBuilding,type RawSurface} from '../src/geo'
import type {Block} from '../src/city'
import type {Collider} from '../src/physics'
import {raw,roads} from './roads'

const areas=(tx:number,tz:number)=>raw(`map/s/${tx}_${tz}`) as RawSurface
const buildings=(tx:number,tz:number)=>(raw(`map/b/${tx}_${tz}`) as RawBuilding[]).filter(b=>!(b[4]&8)).flatMap(b=>rings(b[5]).slice(0,1).map(r=>r.map((v,i)=>v*.1+(i%2?tz:tx)*512)))
/** A tile with its real houses, parks and trees, sampled as the map worker does it. */
function realTile(tx:number,tz:number){
  const ox=tx*512,oz=tz*512,samples=new Uint8Array(512*512).fill(1),data=areas(tx,tz),walls=new Buckets<Collider>(28)
  const fill=(ring:number[],value:number)=>{
    const xs=ring.filter((_,i)=>i%2===0),zs=ring.filter((_,i)=>i%2===1)
    for(let z=Math.max(0,Math.floor(Math.min(...zs)-oz));z<Math.min(512,Math.max(...zs)-oz);z++)
      for(let x=Math.max(0,Math.floor(Math.min(...xs)-ox));x<Math.min(512,Math.max(...xs)-ox);x++)if(inRing(ox+x+.5,oz+z+.5,ring))samples[z*512+x]=value
  }
  for(const [kind,...shapes] of data[2])if(kind<4)for(const s of shapes)fill(rings(s)[0].map((v,i)=>v*.1+(i%2?oz:ox)),kind===3?5:2)
  for(const s of roads.grid.within(ox+256,oz+256,380))if(!s.elevated)for(let d=0;d<=s.length;d+=.5)for(let o=-s.road.width/2-2.2;o<=s.road.width/2+2.2;o+=.5){
    const p=onSeg(s,d/s.length,o),u=Math.floor(p.x-ox),v=Math.floor(p.z-oz)
    if(u>=0&&v>=0&&u<512&&v<512)samples[v*512+u]=1
  }
  const block={ox,oz,samples,walls,
    props:{trees:data[4].filter(p=>p[0]===1).map(([,x,z,h])=>({x:ox+x*.1,z:oz+z*.1,size:+h||9,mapped:true})),street:[],walks:[]},
    sample:(x:number,z:number)=>samples[Math.floor(z-oz)*512+Math.floor(x-ox)],
    tarmac:(x:number,z:number)=>roads.grid.at(x,z).some(s=>!s.elevated&&!s.road.tunnel&&d2Seg(s,x,z)<(s.road.width/2)**2),
    addWall:(w:Collider)=>{if(w.kind==='wall')walls.insert(w,w.x1,w.z1,w.x2,w.z2,1);else walls.insert(w,w.x,w.z,w.x,w.z,1)}} as unknown as Block
  for(const ring of buildings(tx,tz)){
    fill(ring,4)
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)block.addWall({kind:'wall',id:'w',x1:ring[j],z1:ring[j+1],x2:ring[i],z2:ring[i+1],y:0,height:12})
  }
  return block
}
const at=[[0,-2],[1,-1],[1,0],[2,-1],[-3,3],[0,2],[2,-2],[-3,6],[0,0],[0,-3]]
const tiles=at.map(([x,z])=>realTile(x,z)),planted=tiles.map(block=>plantCity(block,roads)),all=planted.flat()
const stems=all.filter(t=>t.novi!==BUSH)
/** Trees of the first kerb rows of a street, away from its junctions. */
const along=(name:string,reach=4)=>stems.filter(t=>[...roads.grid.within(t.x,t.z,12)].some(s=>s.road.name===name&&!s.elevated&&Math.sqrt(d2Seg(s,t.x,t.z))-s.road.width/2<reach))

test('stems keep off carriageways, houses and each other',()=>{
  assert.ok(stems.length>2500,'only '+stems.length)
  const houses=at.map(([x,z])=>buildings(x,z))
  planted.forEach((list,k)=>{
    const sorted=list.filter(t=>t.novi!==BUSH).sort((a,b)=>a.x-b.x)
    sorted.forEach((t,i)=>{
      const place=`${names[t.novi]} at ${t.x.toFixed(1)},${t.z.toFixed(1)}`
      for(let j=i+1;j<sorted.length&&sorted[j].x-t.x<2.5;j++)assert.ok(Math.hypot(sorted[j].x-t.x,sorted[j].z-t.z)>1.2,'crowded: '+place)
      assert.ok(t.h>1.8&&t.h<36&&t.w>.8,place)
      for(const s of roads.grid.at(t.x,t.z))if(!s.elevated&&!s.road.tunnel)assert.ok(Math.sqrt(d2Seg(s,t.x,t.z))-s.road.width/2>.3,`${place} stands in ${s.road.name}`)
      for(const ring of houses[k])assert.ok(!inRing(t.x,t.z,ring),place+' in a house')
    })
  })
})

test('each street has its own trees',()=>{
  const share=(name:string,...kinds:number[])=>{const list=along(name);assert.ok(list.length>8,name+' '+list.length);return list.filter(t=>kinds.includes(t.novi)).length/list.length}
  assert.ok(share('Džordža Vašingtona',PLANE)>.8)
  assert.ok(share('Makedonska',MAPLE)>.75)
  assert.ok(share('Dalmatinska',PAGODA)>.8)
  assert.ok(share('Kneginje Ljubice',STUBS)>.6)
  const great=stems.filter(t=>t.novi===GIANT)
  assert.ok(great.length===1&&great[0].w>26,'one great plane in Topčider, as wide as its place allows')
})

test('a street listed as bare gets no row, only trees the survey has there',()=>{
  const mapped=tiles.flatMap(b=>b.props.trees)
  for(const name of ['Svetogorska','Kondina'])for(const t of along(name,2.6)){
    const own=[...roads.grid.within(t.x,t.z,12)].filter(s=>!s.elevated).sort((a,b)=>d2Seg(a,t.x,t.z)-d2Seg(b,t.x,t.z))[0]
    if(own.road.name===name)assert.ok(mapped.some(m=>Math.hypot(m.x-t.x,m.z-t.z)<2.2),`${name} ${t.x} ${t.z}`)
  }
})

test('rows are straight, and trees stand between parked cars and lamps',()=>{
  for(const s of roads.grid.within(1300,-250,60)){
    if(s.road.name!=='Dalmatinska')continue
    const row=stems.filter(t=>{const u=(t.x-s.a.x)*s.dx+(t.z-s.a.z)*s.dz;return u>0&&u<s.length&&Math.sqrt(d2Seg(s,t.x,t.z))<s.road.width/2+1.2})
    for(const t of row)assert.ok(Math.abs(Math.sqrt(d2Seg(s,t.x,t.z))-s.road.width/2-.85)<.06,'out of line')
    for(const [d,side] of lampPlaces(s)){const p=onSeg(s,d/s.length,side*(s.road.width/2+1.08));for(const t of row)assert.ok(Math.hypot(t.x-p.x,t.z-p.z)>1.5,'at a lamp')}
  }
})

test('people walk behind a mown strip, which stays off other carriageways',()=>{
  const s=[...roads.grid.within(-1090,2040,80)].find(s=>s.road.name==='Bulevar vojvode Putnika')!
  assert.ok(footway(roads,s,1)[0]>2.5)
  let strips=0
  for(const [tx,tz] of [[-3,3],[0,2],[4,5]]){
    const v=verges(roads,tx*512,tz*512)
    for(let i=0;i<v.length;i+=6)for(const t of [.02,.5,.98]){
      strips++
      const x=tx*512+v[i]+(v[i+2]-v[i])*t,z=tz*512+v[i+1]+(v[i+3]-v[i+1])*t
      for(const q of roads.grid.at(x,z))if(!q.elevated&&!q.road.tunnel&&q.road.idx>3)assert.ok(Math.sqrt(d2Seg(q,x,z))>q.road.width/2-.4,`strip in ${q.road.name} at ${x|0},${z|0}`)
    }
  }
  assert.ok(strips>60)
  // Past the beds at the kerb, or beside the stems where the footway is narrow.
  assert.deepEqual(footway(roads,[...roads.grid.within(1328,-270,30)].find(s=>s.road.name==='Dalmatinska')!,1).map(v=>+v.toFixed(2)),[2.15,1.35])
})

test('the data names real streets and known species',()=>{
  const known=new Set(roads.roads.map(r=>r.name))
  for(const [name,rows] of Object.entries(streets)){
    assert.ok(known.has(name),name)
    for(const r of rows)for(const [kind] of r.kinds)assert.ok(plain(kind),name+' '+kind)
    for(const r of rows)assert.ok(roads.roads.some(q=>q.name===name&&q.segments.some(s=>lined(s)&&[-1,1].some(side=>rowsAt(roads,s,side).rows.includes(r)))),`a row of ${name} fits nowhere`)
  }
  for(const p of parks)for(const [kind] of p.kinds)assert.ok(kind in species)
  for(const [,,kind] of singles)assert.ok((kind as Kind) in species)
})

test('the Sava parts the two ways of planting',()=>{
  // Banovo brdo and Topčider lie west of Ušće, but on the old bank.
  for(const [x,z] of [[-8,7],[-4,6],[0,0],[-2,-3]])assert.ok(eastOfSava(x*512,z*512),x+' '+z)
  for(const [x,z] of [[-9,1],[-6,-1],[-3,-1],[-11,2],[-4,-3]])assert.ok(!eastOfSava(x*512,z*512),x+' '+z)
})

test('planting is the same on every visit',()=>{
  const again=plantCity(realTile(0,-2),roads)
  assert.deepEqual(again.map(t=>[t.x,t.z,t.novi,t.h]),planted[0].map(t=>[t.x,t.z,t.novi,t.h]))
})
