import test from 'node:test'
import assert from 'node:assert/strict'
import {raw,roads} from './roads'
import {CURB,closestT,d2Line,d2Seg,decode,inRing,random,rings,TILE,type RawSurface} from '../src/geo'
import {kerbAt,widened} from '../src/kerbs'
import {lanesOf} from '../src/lanes'
import {routeBetween} from '../src/navigation'
import {airport} from '../src/places'
import {shiftStart} from '../src/taxi/dispatch'
import {Course} from '../src/traffic'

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

test('the approaches beyond the service boundary widen on the road and in the surface tiles',()=>{
  // Višnjička, Pančevački put, Zrenjaninski put. Sample from the narrow side.
  for(const [id,start] of [[195576448,false],[240849419,true],[56691941,false]] as const){
    const r=roads.byId.get(id)!,d=start?.5:r.length-.5
    for(const side of [0,1] as const){
      assert.ok(kerbAt(r,side,d)>.5,r.name)
      const p=lanes.at(r,d,(side?1:-1)*(r.width/2+.35))
      assert.ok(asphalt(p.x,p.z),r.name)
      const y=roads.land.at(p.x,p.z)
      assert.ok(roads.ground(p.x,p.z,y).y<=y+.02,r.name)
    }
  }
})
test('kerbs run on without a step where a street changes width',()=>{
  let joins=0
  for(const r of eased)for(const atStart of [true,false]){
    const j=lanes.join(r,atStart)
    if(!j?.road.kerbs||lanes.part(r,atStart)||lanes.part(j.road,j.flip===atStart)||j.road===r)continue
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
test('an eased kerb is never felt where the street is drawn, nor stands in the way of traffic',()=>{
  const land=roads.land,raised=(x:number,z:number)=>{const y=land.at(x,z);return roads.ground(x,z,y).y>y+.06}
  /** Within the plain width of a way that gave some of it to its kerb. */
  const given=(x:number,z:number)=>roads.grid.at(x,z).some(s=>!s.elevated&&!!s.road.kerbs&&d2Seg(s,x,z)<(s.road.width/2-.05)**2)
  let points=0,poses=0
  for(const r of eased)for(const side of [0,1] as const)for(const e of r.kerbs![side])if(e.by<0)for(let u=.5;u<e.length;u+=1){
    const d=e.atStart?u:r.length-u,edge=r.width/2+kerbAt(r,side,d)
    for(let off=edge+.3;off<r.width/2-.1;off+=.3){
      const p=lanes.at(r,d,(side?1:-1)*off)
      if(!raised(p.x,p.z))continue
      points++
      assert.ok(![[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(([a,b])=>asphalt(p.x+a,p.z+b)),`${r.name} ${r.id} at ${p.x.toFixed()},${p.z.toFixed()}`)
    }
  }
  for(const r of eased)r.segments.forEach((s,i)=>{
    if(s.elevated)return
    for(const rev of r.one?[false]:[false,true]){
      // Join from the way before, as cars do.
      if(r.segments.length>1&&i===(rev?r.segments.length-1:0))continue
      for(let lane=0;lane<Math.max(1,rev?r.lanes-r.forward:r.forward||r.lanes);lane++){
        const c=new Course(roads,s,.02,rev,lane,random(r.id%1e6+lane),false)
        for(let d=c.line[1].d+3;d<Math.min(c.line[1].d+30,c.remaining);d+=1.5){
          const p=c.target(d),q=c.target(d+.6),a=Math.atan2(q.x-p.x,p.z-q.z)
          if(p.elevated)continue
          for(const w of [-.75,.75]){
            const x=p.x+Math.cos(a)*w,z=p.z+Math.sin(a)*w
            poses++
            assert.ok(Math.abs(p.y-land.at(x,z))>.6||!given(x,z)||!raised(x,z),`${r.name} ${r.id} lane ${lane} at ${x.toFixed()},${z.toFixed()}`)
          }
        }
      }
    }
  })
  assert.ok(points>1000&&poses>50000,`${points} ${poses}`)
})

test('both wheel tracks stay on the new Savamala asphalt across the tile seam and junctions',()=>{
  for(const id of [706050479,23066628,725884940,2000000001,2000000002]){
    const r=roads.byId.get(id)!
    for(let d=0;d<r.length;d+=.5)for(const sign of r.one?[0]:[-1,1])for(const tyre of [-.8,.8]){
      const {x,z}=lanes.at(r,d,sign*r.width/4+tyre)
      assert.ok(asphalt(x,z),`kerb across ${r.name} at ${x},${z}`)
      assert.equal(roads.ground(x,z,roads.land.at(x,z)).surface,'road')
    }
  }
})

test('all open lanes to departures have road under both wheels and visible asphalt',()=>{
  const start=roads.place(shiftStart.x,shiftStart.z,shiftStart.h)!
  const route=routeBetween(roads,start,airport)!
  for(const leg of route.legs){
    const s=leg.seg,r=s.road,split=r.lanes-r.forward
    if(s.elevated||r.tunnel)continue
    const from=closestT(s,leg.start.x,leg.start.z)*s.length
    for(let t=0;t<leg.distance;t+=.5){
      const u=from+(leg.rev?-t:t),d=s.along+u
      for(let j=leg.rev?0:split;j<(leg.rev?split:r.lanes);j++){
        if(lanes.offset(r,j+1,d)-lanes.offset(r,j,d)<2.25)continue
        for(const side of [-.73,.73]){
          const {x,z}=lanes.on(s,u,lanes.lane(r,j,d)+side),y=roads.land.at(x,z)
          assert.ok(asphalt(x,z)&&roads.ground(x,z,y).y<y+.07,`road ${r.id} lane ${j} at ${x},${z}`)
        }
      }
    }
  }
})
