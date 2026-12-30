import test from 'node:test'
import assert from 'node:assert/strict'
import {roads} from './roads'
import {Builder,type P} from '../src/mesh'
import {inside,type Segment} from '../src/geo'
import {innerRoads} from '../src/area'
import {lanesOf} from '../src/lanes'
import {paintLanes} from '../src/pavement'

interface Piece {x:number;z:number;y:number;l:number;dx:number;dz:number;s:Segment}
const lanes=lanesOf(roads),pieces:Piece[]=[],cells=new Map<string,Piece[]>()
const surveyed=(x:number,z:number)=>innerRoads(x,z)||inside(x,z)
const cell=(x:number,z:number)=>Math.floor(x/4)+','+Math.floor(z/4)
// The lines of every way, one segment at a time, so that each piece of paint
// is known by the way it belongs to.
{
  const b=new Builder(),grid=roads.grid,within=grid.within
  let from!:Segment
  b.quad=((a:P,c:P,d:P,e:P,color:number,_:number,uv?:number[])=>{
    const w=Math.hypot(a[0]-e[0],a[2]-e[2]),x0=(a[0]+e[0])/2,z0=(a[2]+e[2])/2,x1=(c[0]+d[0])/2,z1=(c[2]+d[2])/2,l=Math.hypot(x1-x0,z1-z0)
    // Not zebras, letters or the shafts of arrows.
    if(!uv||w>.32||l<.3||Math.abs(w-.17)<.0015&&color===0xfff9e8)return
    pieces.push({x:(x0+x1)/2,z:(z0+z1)/2,y:(a[1]+c[1])/2,l,dx:(x1-x0)/l,dz:(z1-z0)/l,s:from})
  }) as Builder['quad']
  b.tri=()=>{}
  for(const r of roads.roads)if(r.idx>=2&&r.segments.length&&surveyed(r.points[0].x,r.points[0].z))for(const s of r.segments){
    from=s
    grid.within=(()=>{grid.within=within;return new Set([s])}) as typeof within
    paintLanes(b,roads,0,0,1)
    grid.within=within
  }
  for(const p of pieces){const k=cell(p.x,p.z);if(!cells.has(k))cells.set(k,[]);cells.get(k)!.push(p)}
}
function* near(p:Piece){
  const i=Math.floor(p.x/4),j=Math.floor(p.z/4)
  for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of cells.get((i+a)+','+(j+c))??[]){
    if(q===p||Math.abs(q.y-p.y)>1||Math.abs(q.dx*p.dx+q.dz*p.dz)<.9)continue
    const t=(p.x-q.x)*q.dx+(p.z-q.z)*q.dz
    if(Math.abs(t)<q.l/2)yield {q,off:Math.abs((p.z-q.z)*q.dx-(p.x-q.x)*q.dz)}
  }
}
test('no line is painted over another',()=>{
  let total=0,twice=0
  const at=new Map<string,number>()
  for(const p of pieces){
    total+=p.l
    for(const {q,off} of near(p)){
      if(p.s.road===q.s.road&&p.s!==q.s&&off<.02)continue
      if(off<.2){twice+=p.l;const k=p.s.road.id+'/'+q.s.road.id+' '+Math.round(p.x/30)*30+','+Math.round(p.z/30)*30;at.set(k,(at.get(k)??0)+p.l);break}
    }
  }
  if(process.env.LIST)console.log([...at].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([k,v])=>k+' '+v.toFixed(1)).join('; '))
  assert.ok(total>400_000,`${total.toFixed()} m of paint`)
  assert.ok(twice<60,`${twice.toFixed()} m painted twice`)
})
test('halves of a street that run together share one double line',()=>{
  // Mostar, Autokomanda, the Gazela ramp, Bulevar Nikole Dobrovića and Autoput za Niš.
  for(const id of [705746873,721887014,437072200,26500482,230838115]){
    const r=roads.byId.get(id)!,spots=r.segments.flatMap(s=>[.25,.5,.75].map(t=>({s,d:s.along+t*s.length,...lanes.edge(s,-1,t*s.length)})))
    const {s,d,off,apart}=spots.reduce((a,b)=>b.apart<a.apart?b:a)
    assert.ok(apart<.3,`${r.name}: ${apart}`)
    const p=lanes.on(s,d-s.along,off)
    const drawn=pieces.filter(q=>q.s.road!==r&&q.s.road.one&&q.s.dx*s.dx+q.s.dz*s.dz<-.85&&Math.hypot(q.x-p.x,q.z-p.z)<1.6)
    assert.ok(drawn.length,`${r.name} has the line of the other half beside its own`)
    for(const q of drawn){
      const gap=Math.abs((p.z-q.z)*q.dx-(p.x-q.x)*q.dz)
      assert.ok(gap>.2,`${r.name}: ${gap.toFixed(2)} m between the lines`)
    }
  }
})
test('the lines along the edges of a bridge do not stop where it ends',()=>{
  let ends=0
  for(const r of roads.roads)for(let i=0;i<r.segments.length;i++){
    const s=r.segments[i],c=lanes.of(r)
    if(!s.elevated||r.idx<6||r.tunnel||!surveyed(s.a.x,s.a.z))continue
    for(const end of [true,false]){
      const d=end?s.along+s.length:s.along
      if(end?i<r.segments.length-1:i>0){
        const next=r.segments[i+(end?1:-1)]
        if(next.elevated||c.gaps.some(([a,b])=>a<=d+2&&b>=d-2))continue
        ends++
        assert.ok(c.rims.some(([a,b])=>a<d-.1&&b>d+.1),`${r.name} ${r.id} at ${d.toFixed()}`)
      }else{
        const j=end?c.end:c.start
        if(!j||j.road.tunnel||c.gaps.some(([a,b])=>a<=d+2&&b>=d-2))continue
        ends++
        const there=end===j.flip?j.road.length:0
        assert.ok(lanes.of(j.road).rims.some(([a,b])=>a<=there+.1&&b>=there-.1),`${r.name} ${r.id} into ${j.road.id}`)
      }
    }
  }
  assert.ok(ends>60,`${ends} ends`)
})
test('where a slip road leaves or joins, one line parts it from the street',()=>{
  // Two lines may run up to each other at the tip of a fork, not on side by side.
  const kinds=new Set([5,7,9,11,13]),at=new Map<string,number>()
  let total=0
  for(const p of pieces)if(kinds.has(p.s.road.idx))for(const {q,off} of near(p)){
    if(p.s.road===q.s.road||off>.35)continue
    const k=[p.s.road.id,q.s.road.id].sort().join('/')
    at.set(k,(at.get(k)??0)+p.l);total+=p.l
    break
  }
  const [worst,most]=[...at].sort((a,b)=>b[1]-a[1])[0]??['',0]
  assert.ok(total<120,`${total.toFixed()} m side by side`)
  assert.ok(most<12,`${worst}: ${most.toFixed()} m side by side`)
})
