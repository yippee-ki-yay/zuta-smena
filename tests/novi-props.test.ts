import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Buckets,d2Seg,inRing,rings} from '../src/geo'
import {Builder} from '../src/mesh'
import type {Collider} from '../src/physics'
import {taxiParkingReserved} from '../src/taxi/stops'
import {fit,furnish,gapTo} from '../src/novi/props'
import {baysIn} from '../src/novi/props-lots'
import {roads} from './roads'

const gz=(f:string)=>JSON.parse(gunzipSync(readFileSync(f)).toString())
function lay(key:string){
  const [ox,oz]=key.split('_').map(v=>+v*512),walls=new Buckets<Collider>(28),cells=new Uint8Array(512*512).fill(2)
  for(const b of gz(`public/map/b/${key}.bg`)){
    const r=rings(b[5])[0].map((v:number,i:number)=>v*.1+(i%2?oz:ox))
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)walls.insert({kind:'wall',id:`w${b[0]}_0_${i/2}`,x1:r[j],z1:r[j+1],x2:r[i],z2:r[i+1],
      y:roads.land.at(r[i],r[i+1])-.75,height:b[2]*.1+2,thickness:.16},Math.min(r[j],r[i]),Math.min(r[j+1],r[i+1]),Math.max(r[j],r[i]),Math.max(r[j+1],r[i+1]),1)
    const xs=r.filter((_:number,i:number)=>i%2===0),zs=r.filter((_:number,i:number)=>i%2)
    for(let x=Math.max(ox,Math.floor(Math.min(...xs)));x<Math.min(ox+512,Math.max(...xs));x++)
      for(let z=Math.max(oz,Math.floor(Math.min(...zs)));z<Math.min(oz+512,Math.max(...zs));z++)if(inRing(x+.5,z+.5,r))cells[(z-oz)*512+x-ox]=4
  }
  const walks:{ax:number;az:number;bx:number;bz:number}[]=[]
  for(const [t,w,p] of gz(`public/map/s/${key}.bg`)[3])if(t<=2&&w>=12)for(let i=2;i<p.length;i+=2)
    walks.push({ax:ox+p[i-2]*.1,az:oz+p[i-1]*.1,bx:ox+p[i]*.1,bz:oz+p[i+1]*.1})
  const solid=new Builder(),added:Collider[]=[],posts:{x:number;z:number}[]=[]
  const done=furnish({ox,oz,roads,walls,walks,rail:()=>false,add:c=>{added.push(c)},
    sample:(x,z)=>cells[Math.floor(z-oz)*512+Math.floor(x-ox)]},
  {solid,begin(){},lamp(){},post:(x,_y,z)=>posts.push({x,z}),
    box:(x,y,z,heading,width,length,height)=>added.push({kind:'box',id:'loose',x,y,z,heading,width,length,height})})
  return {...done,solid,added,posts}
}
const tiles=['-13_2','-14_2','-13_0','-5_-1','-6_0','-10_-3','-9_-4','-10_2','-12_1'].filter(k=>existsSync(`public/map/b/${k}.bg`))
const laid=tiles.map(key=>({key,...lay(key)}))

test('a court outline fits a turned rectangle',()=>{
  const a=.4,c=Math.cos(a),s=Math.sin(a),r=fit([[-14,-7],[14,-7],[14,7],[-14,7]].flatMap(([u,v])=>[100+u*c-v*s,50+u*s+v*c]))
  assert.ok(Math.abs(r.x-100)<.01&&Math.abs(r.z-50)<.01&&Math.abs(r.l-28)<.01&&Math.abs(r.w-14)<.01&&r.fill>.99)
  assert.ok(Math.abs(Math.sin(r.a-a))<.01)
})
test('nothing solid in the bloks stands on a road or a taxi stop',()=>{
  let n=0
  for(const {key,added,posts} of laid)for(const c of [...added,...posts.map(p=>({kind:'pole' as const,id:'post',...p,y:0,height:1,radius:.08}))]){
    const [x,z]=c.kind==='wall'?[(c.x1+c.x2)/2,(c.z1+c.z2)/2]:[c.x,c.z]
    n++
    assert.ok(!taxiParkingReserved(x,z),`${key} ${c.id} on a taxi stop`)
    const ends=c.kind==='wall'?[[c.x1,c.z1],[x,z],[c.x2,c.z2]]:[[x,z]]
    for(const [px,pz] of ends)for(const s of roads.grid.at(px,pz))if(!s.elevated)
      assert.ok(d2Seg(s,px,pz)>(s.road.width/2)**2,`${key} ${c.id} ${c.kind} on ${s.road.name||'a road'} at ${px|0},${pz|0}`)
    // The rim of the collider keeps to the pavement as well.
    if(c.kind==='box')for(const s of roads.grid.at(x,z))if(!s.elevated)for(let t=0;t<=1;t+=.1)
      assert.ok(gapTo(c,s.a.x+(s.b.x-s.a.x)*t,s.a.z+(s.b.z-s.a.z)*t)>1,`${key} ${c.id} box in the lane`)
  }
  assert.ok(n>800)
})
test('the bloks get their furniture within budget',()=>{
  const total:Record<string,number>={}
  for(const {key,solid,art,film,count} of laid){
    const triangles=(solid.indices.length+art.indices.length+film.indices.length)/3
    assert.ok(triangles<48000,`${key} ${triangles}`)
    for(const b of [art,film])assert.ok(b.finish().uv.every(v=>v>=0&&v<=1),`${key} paint outside its sheet`)
    for(const k in count)total[k]=(total[k]??0)+count[k]
  }
  for(const k of ['hoops','goals','fence panels','playgrounds','benches','containers','carpet frames','lanterns','blok signs','murals'])assert.ok(total[k]>0,k)
})
test('the same tile is always laid out alike',()=>{
  assert.deepEqual(lay(tiles[0]).log,laid[0].log)
})
test('surveyed bays keep out of the lanes',()=>{
  let all=0,bad=0
  for(const key of tiles)for(const b of baysIn(key)){
    all++
    if(roads.grid.at(b.x,b.z).some(s=>!s.elevated&&d2Seg(s,b.x,b.z)<(s.road.width/2+.5)**2))bad++
  }
  assert.ok(all>500);assert.ok(bad===0,`${bad} of ${all}`)
})
