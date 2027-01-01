import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import {fleetDimensions,type Fleet} from '../src/fleet'
import {delta,dist,random,type Roads} from '../src/geo'
import {createPhysics,type Collider,type VehicleState} from '../src/physics'
import {menu,Spill} from '../src/people/takeaway'
import {Course,Traffic,type Agent} from '../src/traffic'
import {courierGlance,shove,slide} from '../src/traffic/impact'
import {BICYCLE,SCOOTER} from '../src/traffic/kinds'
import {obstacleGap,type Pedestrian} from '../src/yielding'
import {roads} from './roads'

const segment=roads.byId.get(478280102)!.segments[1]
const city=(...walls:Collider[])=>({obstacles:()=>walls} as unknown as City)
const empty=city()
function rider(type:number,speed:number){
  const route=new Course(roads,segment,.35,false,1,random(1),false,type)
  const a:Agent={id:1,type,route,pace:1,speed,target:speed,parked:false,
    x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,braking:false,color:'#bbc',
    vx:0,vz:0,omega:0,stuck:0,crashed:false}
  route.place(a,0)
  return a
}
function offset(a:Agent,forward:number,side=0){
  const c=Math.cos(a.heading),s=Math.sin(a.heading)
  return {x:a.x+s*forward+c*side,z:a.z-c*forward+s*side,y:a.y,heading:a.heading}
}
function hit(a:Agent,forward:number,side:number,yaw:number,mild:boolean){
  const v=offset(a,forward,side)
  shove(a,v.x-a.x,v.z-a.z,yaw,mild)
}

for(const type of [BICYCLE,SCOOTER]){
  const name=type===BICYCLE?'bicycle':'scooter'
  test(name+' brakes with bounded yaw and a measured stopping distance at 20–144 Hz',()=>{
    const v=type===BICYCLE?5:9,rate=type===BICYCLE?4.4:5.8
    for(const fps of [20,60,144]){
      const a=rider(type,v),end=offset(a,v*v/(2*rate),1.25**2/(2*5.2))
      hit(a,v,1.25,.51,true)
      let lean=0
      for(let i=0;i<2*fps;i++){
        slide(a,1/fps,roads,empty,[a])
        lean=Math.max(lean,Math.abs(a.roll))
      }
      assert.ok(lean>.018&&lean<.2)
      assert.ok(dist(a,end)<.001)
      assert.ok(Math.abs(delta(a.heading,end.heading))<.004)
      assert.equal(a.speed,0)
      assert.ok(Math.abs(a.spin-v*v/(2*rate*fleetDimensions[type].radius))<.1)
      assert.ok(Math.abs(a.roll-.042)<.002)
      assert.ok(courierGlance(a)<-.22)
    }
  })

  test(name+' goes down when hit hard, and the rider lands clear of it and gets up',()=>{
    for(const fps of [20,60,144]){
      const a=rider(type,4),start={...a}
      hit(a,11,2,.7,false)
      assert.ok(a.fall&&a.crashed&&!a.route&&!a.resume)
      const {fall}=a,r=fall.rider
      for(let i=0;i<2.4*fps;i++)slide(a,1/fps,roads,empty,[a])
      assert.ok(Math.abs(a.roll)>1.3&&Math.abs(a.roll)<1.45)
      assert.ok(a.roll<0,'falls away from the car')
      assert.ok(Math.hypot(a.vx,a.vz)<.01&&dist(a,start)>4&&dist(a,start)<16)
      assert.ok(Math.abs(Math.abs(r.pitch)-Math.PI/2)<.02,'the rider is lying down')
      assert.ok(dist(a,r)>.5)
      assert.ok(Math.abs(r.y-roads.ground(r.x,r.z,r.y-.5).y-.18)<.03)
      for(let i=0;i<5*fps;i++)slide(a,1/fps,roads,empty,[a])
      assert.equal(r.up,1)
      assert.ok(Math.abs(r.pitch)<1e-6&&r.y>a.y+.6)
      assert.ok(a.crashed&&a.fall===fall&&Math.abs(a.roll)>1.3,'the machine stays down')
    }
  })

  test(name+' cannot be knocked over twice, and the taxi sweeps bike and rider aside',()=>{
    const a=rider(type,4),h=a.heading,s=Math.sin(h),c=Math.cos(h)
    hit(a,12,0,0,false)
    const {fall}=a
    hit(a,20,0,0,false)
    assert.equal(a.fall,fall)
    const car={...offset(a,-2.7),vx:12*s,vz:-12*c} as VehicleState
    for(let i=0;i<120;i++){
      car.x+=car.vx/60;car.z+=car.vz/60;car.y=a.y
      slide(a,1/60,roads,empty,[a],car)
      for(const p of [a,fall!.rider]){
        const x=(p.x-car.x)*c+(p.z-car.z)*s,z=(p.x-car.x)*s-(p.z-car.z)*c
        assert.ok(Math.abs(x)>1.05||z>2.05||z<-2,`${x} ${z}`)
      }
    }
    // Neither is carried along on the bumper for good.
    assert.ok(dist(a,car)>3&&dist(fall!.rider,car)>3)
  })

  test(name+' waits for a clear exit and gently rejoins with a bumper still touching behind',()=>{
    const a=rider(type,.3),route=a.route
    hit(a,.46,.7,.14,true)
    for(let i=0;i<20;i++)slide(a,1/30,roads,empty,[a])
    const stopped={...a}
    const player=(d:number)=>({...offset(a,d),vx:0,vz:0} as VehicleState)
    const person:Pedestrian={...offset(a,1.9,1.5),crossing:true,pace:1.65,heading:a.heading-Math.PI/2}
    const post=city({kind:'pole',...offset(a,1.83),height:2,id:'lamp',radius:.12})
    const flood={ground:()=>({y:a.y,surface:'water'})} as unknown as Roads
    const crossing={...rider(0,0),...offset(a,1.8,6),heading:a.heading-Math.PI/2,
      vx:-7*Math.cos(a.heading),vz:-7*Math.sin(a.heading)}
    for(const [blocker,pedestrians,c,ground,actors] of [
      [player(3.2),[],empty,roads,[a]],
      [undefined,[person],empty,roads,[a]],
      [undefined,[],post,roads,[a]],
      [undefined,[],empty,flood,[a]],
      [undefined,[],empty,roads,[a,crossing]]
    ] as const){
      for(let i=0;i<30;i++){
        slide(a,1/30,ground,c,[...actors],blocker,pedestrians)
        assert.ok(a.crashed)
      }
    }
    assert.ok(a.stuck>5)
    const behind=player(-.5*(fleetDimensions[type].length+3.49))
    for(let i=0;i<30&&a.crashed;i++){
      shove(a,.01,.01,.01,true)
      slide(a,1/30,roads,empty,[a],behind)
    }
    assert.equal(a.route,route)
    assert.equal(a.crashed,false)
    assert.equal(a.stuck,0)
    assert.equal(courierGlance(a),0)
    assert.ok(dist(a,stopped)<.003)
    assert.ok(Math.abs(delta(stopped.heading,a.heading))<.003)
  })

  test(name+' settles against a kerbside post without bouncing through it',()=>{
    const a=rider(type,6),start={...a}
    const post:Collider={kind:'pole',...offset(a,1.85),height:2,id:'lamp',radius:.12}
    const scene=city(post)
    hit(a,7,0,.7,true)
    for(let i=0;i<600;i++)slide(a,1/20,roads,scene,[a])
    assert.ok(a.stuck>27&&a.crashed)
    assert.equal(a.speed,0)
    assert.equal(a.omega,0)
    assert.ok(obstacleGap(a,post)>0&&obstacleGap(a,post)<.2)
    assert.ok(dist(a,start)>.5)
  })

  test(name+' brakes short of a pedestrian even during the initial strike',()=>{
    const a=rider(type,6),start={...a}
    const person:Pedestrian={...offset(a,2.4),pace:0,crossing:true}
    hit(a,7,0,.45,true)
    for(let i=0;i<150;i++)slide(a,1/30,roads,empty,[a],undefined,[person])
    assert.ok(a.crashed&&a.speed===0&&a.omega===0)
    assert.ok(dist(a,start)>.85)
    assert.ok(dist(a,person)>fleetDimensions[type].length*.5+.32)
  })

  test(name+' returns smoothly to a sharp turn at Braće Jugovića after a glancing nudge',()=>{
    const a=rider(type,2)
    const entry=roads.byId.get(676055081)!.segments[1]
    const route=new Course(roads,entry,.45,false,0,random(73),false,type)
    const turn=route.line[1]
    assert.ok(turn.sharpness>1.6)
    route.s=turn.d
    a.route=route;route.place(a,0);a.roll=-.31
    const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,empty)
    traffic.cars=[a];traffic.density=0
    const player={...offset(a,-15),vx:0,vz:0,speed:0} as VehicleState
    traffic.impacts([{id:a.id,x:a.x,y:a.y,z:a.z,localX:0,localZ:0,impulse:90,speed:1.1,
      energy:.02,spin:.45,vx:a.vx+.87*Math.cos(a.heading),vz:a.vz+.87*Math.sin(a.heading)}])
    assert.ok(a.crashed)
    for(let i=0;i<180&&a.crashed;i++){
      const before={...a}
      traffic.update(1/60,player)
      if(!a.crashed){
        assert.ok(dist(before,a)<.001)
        assert.ok(Math.abs(delta(before.heading,a.heading))<.001)
      }
    }
    assert.equal(a.route,route)
    for(let i=0;i<300;i++)traffic.update(1/60,player)
    assert.ok(a.speed>1&&route.s>turn.d+4)
  })
}

test('a bump topples a courier, who costs the taxi little of its speed, and a tap does not',async t=>{
  for(const type of [BICYCLE,SCOOTER])for(const [speed,down] of [[1.2,false],[6,true],[14,true]] as const){
    const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,empty)
    traffic.density=0
    const a=rider(type,0)
    a.pace=0
    traffic.cars=[a]
    const taxi=await createPhysics(()=>({y:a.y,surface:'road'}),(x,z,r)=>{
      const out:Collider[]=[]
      traffic.colliders(x,z,r,out)
      return out
    })
    t.after(()=>taxi.dispose())
    const p=offset(a,-4.2)
    taxi.reset(p.x,p.y,p.z,a.heading,speed)
    let before:number=speed,least=Infinity
    for(let i=0;i<240;i++){
      const s=taxi.step(1/60,{throttle:0,brake:0,steer:0,handbrake:false})
      if(s.impacts.length)least=Math.min(least,s.speed)
      else if(least===Infinity)before=s.speed
      traffic.impacts(s.impacts)
      traffic.update(1/60,s)
    }
    assert.ok(least<Infinity,'they touched')
    assert.equal(!!a.fall,down,`${type} at ${speed} m/s`)
    if(down)assert.ok(least>before*.9,`${before} to ${least} m/s`)
  }
})

test('the pack comes off and the order lands on the road, clear of the taxi, then is forgotten',()=>{
  const a=rider(SCOOTER,5)
  hit(a,11,1,0,false)
  const spill=new Spill(),far={x:a.x+30,y:a.y,z:a.z,heading:0,vx:0,vz:0}
  for(let i=0;i<60*8;i++){
    slide(a,1/60,roads,empty,[a])
    spill.update(1/60,far,[a],roads)
  }
  assert.equal(spill.food.length,1+menu.reduce((n,d)=>n+d.count,0))
  assert.equal(spill.food.filter(f=>f.dish<0).length,1)
  assert.equal(new Set(spill.food.map(f=>f.id)).size,spill.food.length)
  for(const f of spill.food){
    const p=f.piece.root.position,lift=p.y-roads.ground(p.x,p.z,p.y).y
    assert.ok(f.piece.resting,menu[f.dish]?.name??'pack')
    assert.ok(lift>0&&lift<.4,`${menu[f.dish]?.name} ${lift}`)
    assert.ok(dist(p,a)<20)
  }
  spill.update(1/60,{...far,x:a.x+400},[a],roads)
  assert.equal(spill.food.length,0)
})

test('ordinary traffic retains the existing post-impact slide and angular damping',()=>{
  const a=rider(0,4),start={...a}
  shove(a,3,4,1.8,false)
  slide(a,.1,roads,empty,[a])
  assert.ok(Math.abs(dist(a,start)-.5)<1e-9)
  assert.ok(Math.abs(a.omega-1.8*Math.exp(-.225))<1e-9)
  assert.ok(Math.abs(Math.hypot(a.vx,a.vz)-5*Math.exp(-.163))<1e-9)
  assert.equal(courierGlance(a),0)
  // The driver needs to come to a stop before driving on.
  assert.ok(a.resume?.shaken&&a.crashed&&!a.route)
})
