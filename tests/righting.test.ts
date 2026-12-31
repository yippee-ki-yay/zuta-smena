import assert from 'node:assert/strict'
import {test,type TestContext} from 'node:test'
import {Quaternion,Vector3} from 'three'
import {createPhysics,type Collider,type Ground,type Physics} from '../src/physics'
import {chassisOf,shapeOf,type CarId} from '../src/cars/shape'
import type {Contacts} from '../src/physics/contacts'

const flat:Ground=()=>({y:0,surface:'road'})
const coast={throttle:0,brake:0,steer:0,handbrake:false}
const X=new Vector3(1,0,0),Z=new Vector3(0,0,1)
async function car(t:TestContext,ground=flat,walls:Collider[]=[]){
  const p=await createPhysics(ground,()=>walls)
  t.after(()=>p.dispose())
  return p
}
/** Drop the car from just above the road, turned about one of its axes. */
function drop(p:Physics,angle:number,axis=Z,y=0,height=1.5){
  p.reset(0,y,0,0)
  const {body}=(p as unknown as {contacts:Contacts}).contacts
  body.setTranslation({x:0,y:height,z:0},true)
  body.setRotation(new Quaternion().setFromAxisAngle(axis,angle),true)
}
const upright=(p:Physics)=>new Vector3(0,1,0).applyQuaternion(p.state.quaternion).y
function run(p:Physics,seconds:number,each?:()=>void){
  for(let i=0;i<seconds*60;i++){p.step(1/60,coast);each?.()}
}

test('a taxi on its roof or either side lies still, then rolls back onto its wheels where it is',async t=>{
  const p=await car(t)
  for(const [angle,axis] of [[Math.PI/2,Z],[-Math.PI/2,Z],[Math.PI,Z],[Math.PI-.4,Z],[Math.PI+.4,Z],[Math.PI,X],[2.6,X]] as const){
    drop(p,angle,axis)
    run(p,1.4)
    const label=angle.toFixed(2)+(axis===X?' end over end':'')
    assert.ok(Math.abs(angle)===Math.PI/2?Math.abs(upright(p))<.1:upright(p)<-.5,label+' lies there first')
    const {x,z}=p.state
    let low=Infinity,high=0,hurt=0,flagged=false
    run(p,5,()=>{flagged||=p.state.overturned;low=Math.min(low,p.state.y);high=Math.max(high,p.state.y);for(const i of p.state.impacts)hurt+=i.energy})
    const s=p.state
    assert.ok(flagged,label+' is reported')
    assert.ok(!s.overturned&&s.grounded&&upright(p)>.99,label+' is upright')
    assert.ok(Math.hypot(s.x-x,s.z-z)<3,label+' stays where it was')
    assert.ok(Math.abs(s.y)<.05&&low>-.12&&high<2.2,label+' neither sinks nor jumps')
    assert.equal(hurt,0,label+' takes no damage')
    for(let i=0;i<180;i++)p.step(1/60,{...coast,throttle:1})
    assert.ok(p.state.speed>4,label+' drives off')
  }
})
test('every car in the yard gets back on its wheels',async t=>{
  const p=await car(t)
  for(const id of ['yugo','octavia','cactus','p408','rav4','giulia','a6','eclass'] satisfies CarId[]){
    p.fit(chassisOf(shapeOf(id)))
    for(const angle of [Math.PI,Math.PI/2,-Math.PI/2]){
      drop(p,angle)
      run(p,7)
      assert.ok(!p.state.overturned&&upright(p)>.99&&Math.abs(p.state.y)<.05,id+' at '+angle)
    }
  }
})
test('it also works on a hill, beside a wall and in a narrow alley',async t=>{
  const hill=await car(t,(x,z)=>({y:80+.04*x-.12*z,surface:'road'}))
  drop(hill,Math.PI,Z,80)
  run(hill,8)
  assert.ok(!hill.state.overturned&&hill.state.grounded)
  const wall=(id:string,x:number):Collider=>({kind:'wall',id,x1:x,z1:-20,x2:x,z2:20,y:0,height:4,thickness:.2})
  for(const walls of [[wall('a',1.1)],[wall('a',-1.1)],[wall('a',1.4),wall('b',-1.4)]])for(const angle of [Math.PI,Math.PI-.3,Math.PI+.3,Math.PI/2,-Math.PI/2]){
    const p=await car(t,flat,walls)
    drop(p,angle)
    run(p,9)
    assert.ok(!p.state.overturned&&upright(p)>.99,walls.length+' walls, '+angle.toFixed(2))
    for(const w of walls)if(w.kind==='wall')assert.ok((p.state.x-w.x1)*-w.x1>0,'still on its side of the wall')
  }
})
/** The gear that does the turning, to switch it off in a second car. */
const righting=(p:Physics)=>(p as unknown as {car:{righting:{end():void}}}).car.righting
test('normal driving and falls that resolve themselves are unchanged by automatic recovery',async t=>{
  const ramp=(grade:number):Ground=>(_,z)=>({y:z>-10?0:z>-18?(-10-z)*grade:0,surface:'road'})
  const kerbs:Ground=(x,z)=>x>0&&Math.floor(-z/4)%2===1?{y:.15,surface:'paving'}:{y:0,surface:'road'}
  const steep:Ground=(x,z)=>({y:.25*x-.3*z,surface:'road'})
  const wall:Collider={kind:'wall',id:'w',x1:1.3,z1:-20,x2:1.3,z2:20,y:0,height:4,thickness:.2}
  const drive=(speed:number,input:object)=>(p:Physics)=>{p.reset(0,0,0,0,speed);return {...coast,...input}}
  const fall=(angle:number,axis=Z,height=1.5)=>(p:Physics)=>{drop(p,angle,axis,0,height);return coast}
  const cases:[string,(p:Physics)=>typeof coast,Ground?,Collider[]?][]=[
    ['leaning on a wall',fall(-.95),flat,[wall]],['rolling back off a wall',fall(-1.4),flat,[wall]],
    ['standing on its nose',fall(-Math.PI/2,X,2.3)],['dropped tilted',fall(.7)],['dropped on its nose',fall(-.8,X)],
    ['jumping a ramp',drive(28,{throttle:1}),ramp(.15)],['tumbling end over end and landing on its wheels',drive(28,{throttle:1}),ramp(.3)],['kerbs on one side',drive(16,{throttle:.5}),kerbs],
    ['parked on a steep slope',drive(0,{handbrake:true}),steep],['a handbrake turn',drive(24,{steer:1,handbrake:true})],
    ['hard cornering',drive(20,{steer:1,throttle:1})],['parked',drive(0,{})],
  ]
  for(const [name,start,ground,walls] of cases){
    const a=await car(t,ground,walls),b=await car(t,ground,walls)
    const input=start(a);start(b);righting(b).end()
    let flagged=0
    for(let i=0;i<12*60;i++){
      a.step(1/60,input);b.step(1/60,input)
      flagged=a.state.overturned?flagged+1/60:0
      assert.ok(flagged<.2,name+' counts as overturned')
      assert.deepEqual([a.state.x,a.state.y,a.state.z,...a.state.quaternion.toArray()],[b.state.x,b.state.y,b.state.z,...b.state.quaternion.toArray()],name)
    }
  }
})
test('a car still sliding, tumbling or written off is not touched',async t=>{
  const p=await car(t),{body}=(p as unknown as {contacts:Contacts}).contacts
  drop(p,Math.PI/2);body.setLinvel({x:0,y:0,z:-22},true)
  run(p,3,()=>assert.ok(!p.state.overturned&&Math.abs(upright(p))<.1,'still sliding on its side'))
  run(p,5)
  assert.ok(p.state.grounded&&upright(p)>.99,'recovers after the slide')
  drop(p,Math.PI,Z,1.5);body.setLinvel({x:0,y:0,z:-22},true)
  let turned=false
  for(let i=0;i<10*60&&!turned;i++){
    const moving=Math.hypot(p.state.vx,p.state.vz)
    p.step(1/60,coast)
    turned=upright(p)>-.8
    if(turned)assert.ok(moving<1,'turned at '+moving.toFixed(1)+' m/s')
  }
  assert.ok(turned,'turned once it had stopped')
  // Rolling through the air and landing on the wheels takes no help.
  drop(p,0,Z,0,3.2);body.setAngvel({x:0,y:0,z:8},true)
  for(let i=0;i<40;i++)p.step(1/60,coast)
  assert.ok(Math.abs(p.state.vy)>.1)
  drop(p,Math.PI);p.killEngine()
  run(p,8)
  assert.ok(upright(p)<-.9&&!p.state.overturned)
  drop(p,Math.PI/2);p.killEngine()
  run(p,8)
  assert.ok(Math.abs(upright(p))<.1&&!p.state.overturned)
  // The next car starts afresh.
  drop(p,Math.PI)
  run(p,7)
  assert.ok(upright(p)>.99)
})
