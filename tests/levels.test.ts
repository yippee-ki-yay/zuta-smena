import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {Buckets,closestT,d2Seg,inside,laneOffset,mix,onMap,onSeg,type RoadNode,type Segment} from '../src/geo'
import {improved} from '../src/area'
import {cuts} from '../src/spans/profiles'
import {level} from '../src/spans/decks'
import {overpasses} from '../src/motorway/overpass'
import {Builder} from '../src/mesh'
import {TramNetwork} from '../src/trams/network'
import {roads} from './roads'

const land=roads.land
const decks:Segment[]=roads.roads.flatMap(r=>r.tunnel?[]:r.segments.filter(s=>s.elevated&&!cuts.has(s)&&(inside(s.a.x,s.a.z,-60)||improved(s.a.x,s.a.z))))
const spot=(s:Segment,x:number,z:number)=>`${s.road.id} ${s.road.name??''} at ${x.toFixed(0)}, ${z.toFixed(0)}`

test('every bridge meets the next deck or street without a step',()=>{
  assert.ok(decks.length>2500)
  for(const s of decks)for(const [n,y] of [[s.a,s.ya],[s.b,s.yb]] as const)for(const q of n.links)
    assert.ok(Math.abs(roads.height(q,q.a===n?0:1)-y)<.08,`step of ${(roads.height(q,q.a===n?0:1)-y).toFixed(2)} m on ${spot(s,n.x,n.z)}`)
})

test('no lane is cut by the side of another deck or by the ground',()=>{
  // Service lanes that the map draws into the side of a ramp, and the open
  // cuts beside the tunnels, which have their own walls.
  const known=new Set([1093960041,33063309,448103775])
  let samples=0
  const clash=new Map<string,string>()
  for(const s of decks)for(let d=0;d<=s.length;d+=1.5)for(const o of [-.45,0,.45]){
    const p=onSeg(s,d/s.length,o*s.road.width),h=roads.height(s,d/s.length)
    samples++
    if(land.at(p.x,p.z)>h+.2)clash.set('ground '+s.road.id,spot(s,p.x,p.z))
    for(const q of roads.grid.at(p.x,p.z)){
      if(q.road===s.road||q.road.tunnel||cuts.has(q)||known.has(q.road.id)||known.has(s.road.id))continue
      const t=closestT(q,p.x,p.z)
      // Only where the middle of the other lane is crossed, not its rounded end.
      if(t===0||t===1||d2Seg(q,p.x,p.z,t)>(q.road.width*.45)**2)continue
      const gap=Math.abs((q.elevated?roads.height(q,t):land.at(p.x,p.z))-h)
      if(gap>.45&&gap<3.2)clash.set(s.road.id+' '+q.road.id,`${gap.toFixed(2)} m to ${q.road.id} on ${spot(s,p.x,p.z)}`)
    }
  }
  assert.ok(samples>50000)
  assert.deepEqual([...clash.values()],[])
})

test('no street on the whole map runs into the slab of a bridge above it',()=>{
  // Below the wheels' reach a car is lifted onto the deck, above that its roof
  // is in the concrete. Streets that fork off a bridge nearby belong to it.
  const joined=(s:Segment,q:Segment)=>{
    const seen=new Map<RoadNode,number>([[s.a,0],[s.b,0]]),todo=[s.a,s.b]
    while(todo.length){
      const n=todo.pop()!
      for(const e of n.links){
        const m=e.a===n?e.b:e.a,d=seen.get(n)!+e.length
        if(d<60&&d<(seen.get(m)??1e9)){seen.set(m,d);todo.push(m)}
      }
    }
    return seen.has(q.a)||seen.has(q.b)
  }
  const low=new Map<string,string>()
  let under=0
  for(const r of roads.roads)for(const s of r.segments){
    if(r.tunnel||cuts.has(s))continue
    const n=Math.ceil(s.length)
    for(let i=0;i<=n;i++)for(const k of [-.45,-.2,0,.2,.45]){
      const p=onSeg(s,i/n,k*r.width)
      if(!onMap(p.x,p.z))continue
      for(const q of roads.grid.at(p.x,p.z)){
        if(q.road===r||!q.elevated||q.road.tunnel||cuts.has(q))continue
        const t=closestT(q,p.x,p.z)
        if(t<=0||t>=1||d2Seg(q,p.x,p.z,t)>(q.road.width/2)**2)continue
        const room=mix(q.ya,q.yb,t)-(s.elevated?roads.height(s,i/n):land.at(p.x,p.z))
        if(room>=3.1)under++
        if(room>.2&&room<3.1&&!joined(s,q))low.set(r.id+' '+q.road.id,`${room.toFixed(2)} m under ${q.road.id} on ${spot(s,p.x,p.z)}`)
      }
    }
  }
  // A short overpass may also lie flat on the street it should cross.
  for(const r of roads.roads)for(const s of r.segments){
    if(!s.elevated||r.tunnel||cuts.has(s))continue
    for(const q of roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+4)){
      const turn=s.dx*q.dz-s.dz*q.dx
      if(q.road===r||q.road.tunnel||cuts.has(q)||Math.abs(turn)<.1)continue
      const x=q.a.x-s.a.x,z=q.a.z-s.a.z,d=(x*q.dz-z*q.dx)/turn,e=(x*s.dz-z*s.dx)/turn
      if(d<0||d>s.length||e<0||e>q.length)continue
      const p=onSeg(s,d/s.length),room=roads.height(s,d/s.length)-roads.height(q,e/q.length)
      if(onMap(p.x,p.z)&&Math.abs(room)<4&&!joined(s,q))low.set(r.id+' x '+q.road.id,`${r.id} crosses ${q.road.id} with ${room.toFixed(2)} m at ${p.x.toFixed()},${p.z.toFixed()}`)
    }
  }
  assert.ok(under>10000,`${under} samples`)
  assert.deepEqual([...low.values()],[])
})

interface Wall {id:string;x1:number;z1:number;x2:number;z2:number;y:number;height:number;thickness:number}
const walls=new Buckets<Wall>(16)
const wall=(c:{kind:string})=>{
  const w=c as unknown as Wall
  if(c.kind==='wall')walls.insert(w,w.x1,w.z1,w.x2,w.z2,2)
}
for(const s of decks)level(s,roads,new Builder(),new Builder(),new Builder(),new Builder(),wall)
// The bridges over the motorway have one body for both carriageways.
for(let ox=-6144;ox<-1024;ox+=512)for(let oz=-2560;oz<1024;oz+=512)overpasses(ox,oz,roads,new Builder(),new Builder(),[],wall)
const near=(x:number,z:number,y:number,r:number)=>walls.at(x,z).some(w=>{
  if(w.y>y+1.3||w.y+w.height<y+.35)return false
  const dx=w.x2-w.x1,dz=w.z2-w.z1,t=Math.max(0,Math.min(1,((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-w.x1-dx*t,z-w.z1-dz*t)<r+w.thickness/2
})

test('no rail stands in a lane where bridges fork, merge or narrow',()=>{
  // A car park lane that the map draws into the side of a ramp.
  const known=new Set([732611222]),blocked=new Set<string>()
  for(const r of roads.roads)if(!r.tunnel&&r.width>=2.4&&!known.has(r.id))for(const s of r.segments){
    if(cuts.has(s))continue
    const lanes=(r.one?[false]:[false,true]).flatMap(rev=>
      Array.from({length:Math.max(1,rev?r.lanes-r.forward:r.forward)},(_,i)=>laneOffset(r,rev,i)*(rev?-1:1)))
    for(let d=0;d<=s.length;d++)for(const o of lanes){
      const p=onSeg(s,d/s.length,o),y=s.elevated?roads.height(s,d/s.length):land.at(p.x,p.z)
      if(near(p.x,p.z,y,.7))blocked.add(spot(s,p.x,p.z))
    }
  }
  assert.ok(blocked.size<=1,[...blocked].join('\n'))
})

test('a car cannot leave the side of a bridge',()=>{
  let open=0,worst=0
  for(const s of decks)for(const side of [-1,1]){
    let run=0
    for(let d=.25;d<s.length;d+=.5){
      let y=roads.height(s,d/s.length),falls=false
      for(let e=-.3;e<=3.1;e+=.2){
        const p=onSeg(s,d/s.length,side*(s.road.width/2+e))
        if(near(p.x,p.z,y,.12))break
        const g=roads.ground(p.x,p.z,y).y
        if(y-g>.8){falls=true;break}
        y=g
      }
      run=falls?run+.5:0
      if(falls)open+=.5
      worst=Math.max(worst,run)
    }
  }
  assert.ok(open<60&&worst<2.5,`${open} m open, ${worst} m in one place`)
})

test('trams pass over streets and under bridges with room to spare',()=>{
  const net=new TramNetwork(roads,JSON.parse(gunzipSync(readFileSync('public/trams/network.bg')).toString()))
  const low=new Set<string>()
  for(const e of new Set([...(net.edges as any).cells.values()].flat() as {a:{x:number;y:number;z:number};id:number}[])){
    const {x,y,z}=e.a
    for(const s of roads.grid.at(x,z)){
      const t=closestT(s,x,z)
      if(s.road.tunnel||cuts.has(s)||t===0||t===1||d2Seg(s,x,z,t)>(s.road.width/2)**2)continue
      const gap=y-(s.elevated?roads.height(s,t):land.at(x,z))
      if(gap>.8&&gap<4.7||gap<-.8&&gap>-5.4)low.add(`${gap.toFixed(2)} tram ${e.id} on ${spot(s,x,z)}`)
    }
  }
  assert.deepEqual([...low],[])
})
