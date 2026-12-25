import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Buckets,CURB,inside,onSeg} from '../src/geo'
import {Builder} from '../src/mesh'
import {createPhysics,type Collider} from '../src/physics'
import {landing} from '../src/spans/branko-east'
import {level} from '../src/spans/decks'
import {pierColliders,preparePiers} from '../src/spans/model'
import {branko} from '../src/spans/sava'
import {roads} from './roads'

// A player drove up the walkway of Brankov most, fell through its paving and
// was left inside the stone abutment with no way out.
const walks=roads.roads.flatMap(r=>r.segments.filter(s=>s.walk&&inside(s.a.x,s.a.z,-60)))
const mesh=()=>new Builder()

test('the walkways of the river bridges carry a car to their outer rail',()=>{
  assert.ok(new Set(walks.map(s=>s.road.name)).size>1)
  for(const s of walks)for(let d=.5;d<s.length;d+=2)for(const out of [1.7,2.2,s.walk!-.3]){
    if(out>s.walk!-.2)continue
    const p=onSeg(s,d/s.length,s.road.width/2+out),y=roads.height(s,d/s.length)
    const g=roads.ground(p.x,p.z,y)
    assert.ok(g.y>y-.1&&g.y<y+CURB+.1,`${s.road.id} ${s.road.name} drops ${(y-g.y).toFixed(1)} m at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`)
  }
})

test('no car gets into the abutment of Brankov most from the pavement above',async()=>{
  const walls=new Buckets<Collider>(12)
  const add=(c:Collider)=>{if(c.kind==='wall')walls.insert(c,c.x1,c.z1,c.x2,c.z2,2)}
  for(const s of roads.grid.within(-700,-558,130))if(s.elevated)level(s,roads,mesh(),mesh(),mesh(),mesh(),add)
  preparePiers(roads)
  const m=branko(roads)
  for(const ox of [-1024,-512])for(const oz of [-1024,-512])pierColliders(roads,ox,oz,add)
  // The corner house closes the south side where the parapet ends.
  const [hx,,hz]=m.point(674.5,14.8,0),[ix,,iz]=m.point(693.8,24.8,0)
  add({kind:'wall',id:'corner house',x1:hx,z1:hz,x2:ix,z2:iz,y:80,height:30,thickness:.3})
  const [ax,,az]=m.point(0,0,0),c=Math.sin(m.angle),q=-Math.cos(m.angle)
  const car=await createPhysics(roads.ground,(x,z,r)=>[...walls.within(x,z,r)])
  const fallen:string[]=[]
  for(const d of [662,672,690])for(let r=-12;r<=12;r+=1.5)for(const a of [-.35,0,.35])for(const v of [6,16]){
    const [x,,z]=m.point(d,r,0)
    // Start inside the parapets.
    if(landing.some(line=>line.some(([e,o])=>Math.abs(e-d)<6&&Math.abs(o-r)<1.6)))continue
    car.reset(x,roads.land.at(x,z),z,m.angle+Math.PI+a,v)
    for(let i=0;i<100;i++)car.step(1/30,{throttle:.7,brake:0,steer:0,handbrake:false})
    const s=car.state,u=(s.x-ax)*c+(s.z-az)*q
    if(s.y<roads.height(roads.byId.get(705363890)!.segments.at(-1)!,1)-1.5&&u>560)fallen.push(`from ${d}, ${r} at ${a}, ${v} m/s to ${u.toFixed(0)}, y ${s.y.toFixed(1)}`)
  }
  car.dispose()
  assert.deepEqual(fallen,[])
})
