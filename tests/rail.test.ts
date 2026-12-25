import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {test} from 'node:test'
import {gunzipSync} from 'node:zlib'
import {Buckets,Heights,Roads,clamp,delta,onSeg} from '../src/geo'
import {Builder} from '../src/mesh'
import {createPhysics,type Collider} from '../src/physics'
import {railwayWest} from '../src/rail'
import {END,bed,carve,place,railTop,spot} from '../src/rail/ground'

const bg=(name:string)=>gunzipSync(readFileSync('public/map/'+name))
const json=(name:string)=>JSON.parse(bg(name+'.bg').toString('utf8'))
const land=new Heights(new Uint16Array(bg('terrain.bin').buffer as ArrayBuffer),json('levels'))
const roads=new Roads(land,json('roads'),json('outline'),json('turns'))
const under=[676073904,681176487,526498190,526498193]
const near=(x:number,z:number)=>{const {s,r}=spot(x,z);return s>0&&s<END&&Math.abs(r)<45}

const colliders:Collider[]=[],barriers=new Buckets<Collider>(21)
let triangles=0,lamps=0
for(let ox=-11*512;ox<=-7*512;ox+=512)for(let oz=-1024;oz<=0;oz+=512){
  const b=new Builder(),fine=new Builder(),lights:[]=[]
  railwayWest(ox,oz,land,b,fine,lights,c=>colliders.push(c))
  triangles+=(b.indices.length+fine.indices.length)/3;lamps+=lights.length
  for(const m of [b,fine])assert(m.pos.every(Number.isFinite),'broken vertex in '+ox+'_'+oz)
}
for(const c of colliders)if(c.kind==='wall')barriers.insert(c,c.x1,c.z1,c.x2,c.z2,2);else barriers.insert(c,c.x,c.z,c.x,c.z,6)

test('the bank carries the track along the whole line',()=>{
  for(let s=2;s<END-1;s+=2){
    const [x,z]=place(s),q=spot(x,z)
    assert(Math.abs(q.s-s)<.3&&Math.abs(q.r)<.05,`line folds at ${s}`)
    assert(Math.abs(land.at(x,z,s>END-15?0:2)-bed(s))<.02,`no formation at ${s}`)
    assert(Math.abs(railTop(s)-railTop(s-2))<.026,`steep track at ${s}`)
  }
})
test('streets keep their level and a lorry fits below the bridges',()=>{
  for(const id of under)for(const seg of roads.byId.get(id)!.segments)for(let d=0;d<=seg.length;d+=1)for(const o of [-.5,0,.5]){
    const p=onSeg(seg,d/seg.length,o*seg.road.width)
    if(!near(p.x,p.z))continue
    assert(Math.abs(land.at(p.x,p.z)-land.at(p.x,p.z,1))<.02,`bank on ${id} at ${p.x|0}, ${p.z|0}`)
    const {s,r}=spot(p.x,p.z)
    if(Math.abs(r)<6)assert(railTop(s)-1.9-land.at(p.x,p.z)>4.9,`only ${railTop(s)-1.9-land.at(p.x,p.z)} m below the bridge on ${id}`)
  }
})
test('the bank stands on no street and in no house',()=>{
  const lifted=(x:number,z:number)=>Math.abs(land.at(x,z)-land.at(x,z,1))
  for(const r of roads.roads)for(const s of r.segments){
    if(!near((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)||s.elevated)continue
    for(let d=0;d<=s.length;d+=2)for(const o of [-.5,.5]){const p=onSeg(s,d/s.length,o*r.width);assert(lifted(p.x,p.z)<.05,`${r.id} ${r.name} is under the bank at ${p.x|0}, ${p.z|0}`)}
  }
  for(let tx=-11;tx<=-7;tx++)for(let tz=-2;tz<=0;tz++){
    const file='b/'+tx+'_'+tz
    if(!existsSync('public/map/'+file+'.bg'))continue
    for(const b of json(file)){
      const p:number[]=Array.isArray(b[5][0])?b[5][0]:b[5]
      for(let i=0;i<p.length;i+=2){
        const x=tx*512+p[i]*.1,z=tz*512+p[i+1]*.1
        assert(!near(x,z)||lifted(x,z)<.6,`building ${b[0]} stands ${lifted(x,z).toFixed(2)} m in the bank at ${x|0}, ${z|0}`)
      }
    }
  }
})
test('the ground mesh is whole where walls cut it',()=>{
  // Area of the parts equals the area of the triangle, on every square.
  for(let s=-4;s<END+4;s+=3)for(const r of [-30,-22,-14,-6,0,6,14,22,30]){
    const [x,z]=place(s,r),tri:[number,number,number][]=[[x,0,z],[x+4,0,z+4],[x+4,0,z]]
    let area=0
    carve(tri,(u,v,side)=>land.at(u,v,side),(a,b,c)=>{area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/2})
    assert(Math.abs(area-8)<.01,`ground missing at ${s}, ${r}: ${area}`)
  }
})
test('cars drive every carriageway below both bridges',async()=>{
  const physics=await createPhysics(roads.ground,(x,z,r)=>[...barriers.within(x,z,r)])
  for(const id of under)for(const lane of [-.25,.25]){
    const r=roads.byId.get(id)!,path:[number,number,number][]=[]
    for(const s of r.segments)for(let d=0;d<s.length;d+=.5){const p=onSeg(s,d/s.length,lane*r.width);if(near(p.x,p.z))path.push([p.x,p.z,s.angle])}
    const [x,z,a]=path[0]
    physics.reset(x,land.at(x,z),z,a,10)
    let i=0,off=0
    for(let j=0;j<900&&i<path.length-12;j++){
      const c=physics.state
      while(i<path.length-1&&Math.hypot(c.x-path[i+1][0],c.z-path[i+1][1])<=Math.hypot(c.x-path[i][0],c.z-path[i][1]))i++
      off=Math.max(off,Math.hypot(c.x-path[i][0],c.z-path[i][1]))
      const to=path[Math.min(path.length-1,i+12)]
      physics.step(1/30,{throttle:clamp((12-c.speed)*.5+.14),brake:0,steer:clamp(delta(c.heading,Math.atan2(to[0]-c.x,c.z-to[1]))*1.3,-1,1),handbrake:false})
    }
    assert(i>=path.length-12,`${id} is blocked after ${i/2} of ${path.length/2} m`)
    assert(off<1.6,`${id} pushed ${off} m aside`)
    assert(Math.abs(physics.state.y-land.at(physics.state.x,physics.state.z))<.4,'left the street')
  }
})
test('the railway stays cheap',()=>{
  assert(lamps<=4)
  assert(triangles<60000,`${triangles} triangles`)
  console.log('railway triangles',triangles)
})
