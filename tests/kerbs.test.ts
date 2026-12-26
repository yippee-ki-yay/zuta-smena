import test from 'node:test'
import assert from 'node:assert/strict'
import {raw,roads} from './roads'
import {CURB,d2Line,d2Seg,decode,inRing,inside,rings,TILE,type RawSurface} from '../src/geo'
import {kerbAt,widened} from '../src/kerbs'
import {lanesOf} from '../src/lanes'

const lanes=lanesOf(roads),tiles=new Map<string,RawSurface>()
/** Whether the map tiles draw a carriageway here. */
function asphalt(x:number,z:number){
  const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),key=tx+'_'+tz
  if(!tiles.has(key))tiles.set(key,raw('map/s/'+key))
  const u=x-tx*TILE,v=z-tz*TILE,row=tiles.get(key)![0].find(c=>c[0]===(v>>5)*16+(u>>5))
  return !!row&&!(row.slice(1) as (number[]|number[][])[]).some(s=>rings(s).filter(r=>inRing(u*10,v*10,r)).length%2===1)
}
/** Tram tracks and narrow gaps between two carriageways are asphalt as well. */
function shared(id:number,x:number,z:number){
  if([...roads.grid.at(x,z)].some(s=>s.road.id!==id&&Math.sqrt(d2Seg(s,x,z))-s.road.width/2-Math.max(0,s.road.kerbs?widened(s,x,z):0)<3.2))return true
  const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE)
  return tiles.get(tx+'_'+tz)![3].some(([kind,,line])=>kind===4&&decode(line,tx*TILE,tz*TILE).some((b,i,p)=>i>0&&d2Line(x,z,p[i-1],b)<4.6**2))
}
const eased=roads.roads.filter(r=>r.kerbs)

test('kerbs run on without a step where a street changes width',()=>{
  let joins=0
  for(const r of eased)for(const atStart of [true,false]){
    const j=lanes.join(r,atStart),n=atStart?r.points[0]:r.points[r.points.length-1]
    if(!j?.road.kerbs||!inside(n.x,n.z)||lanes.part(r,atStart)||lanes.part(j.road,j.flip===atStart)||j.road===r)continue
    const q=j.road,here=atStart?0:r.length,there=j.flip===atStart?0:q.length
    if(!r.kerbs!.flat().some(e=>e.atStart===atStart)||!q.kerbs!.flat().some(e=>e.atStart===(j.flip===atStart)))continue
    joins++
    for(const side of [0,1] as const){
      const a=r.width/2+kerbAt(r,side,here),b=q.width/2+kerbAt(q,j.flip?side?0:1:side,there)
      assert.ok(Math.abs(a-b)<.05,`${r.name} ${r.id}/${q.id}: ${a} ${b}`)
    }
  }
  assert.ok(joins>500,String(joins))
})
test('the wheels meet the eased kerbs where the tiles draw them',()=>{
  let points=0
  const wrong:string[]=[]
  for(const r of eased)for(const side of [0,1] as const)for(const e of r.kerbs![side]){
    for(const f of [.05,.3,.6]){
      const d=e.atStart?e.length*f:r.length-e.length*f,sign=side?1:-1
      const edge=r.width/2+kerbAt(r,side,d)
      const on=lanes.at(r,d,sign*(edge-.45)),off=lanes.at(r,d,sign*(edge+.45))
      if(r.segments.some(s=>s.elevated))continue
      points++
      const y=roads.land.at(on.x,on.z),wheel=roads.ground(on.x,on.z,y)
      if(!asphalt(on.x,on.z)||wheel.y>y+.02)wrong.push(`${r.name} ${r.id} in at ${on.x.toFixed()},${on.z.toFixed()} ${asphalt(on.x,on.z)} ${(wheel.y-y).toFixed(2)}`)
      // Outside, a footway: unless a side street opens there.
      const h=roads.land.at(off.x,off.z),kerb=roads.ground(off.x,off.z,h).y-h>CURB*.8
      if(kerb&&asphalt(off.x,off.z)&&!shared(r.id,off.x,off.z))wrong.push(`${r.name} ${r.id} out at ${off.x.toFixed()},${off.z.toFixed()}`)
    }
  }
  assert.ok(points>5000,String(points))
  assert.ok(wrong.length<points*.01,`${wrong.length} of ${points}: `+wrong.slice(0,40).join('\n'))
})
