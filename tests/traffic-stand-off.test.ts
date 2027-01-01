import assert from 'node:assert/strict'
import {test} from 'node:test'
import type {City} from '../src/city'
import type {Fleet} from '../src/fleet'
import {onSeg,random} from '../src/geo'
import type {VehicleState} from '../src/physics'
import {type Agent,besideTraffic,Course,Traffic} from '../src/traffic'
import {separation} from '../src/yielding'
import {roads} from './roads'

// A queue on Tuzlanska, which is 6.4 m wide, faces the taxi. The taxi
// stands `side` metres off the line of the first car.
function queue(types:number[],side:number,turn=Math.PI,ahead=5){
  const traffic=new Traffic(roads,{update(){}} as unknown as Fleet,{cover:()=>undefined} as unknown as City)
  traffic.density=0
  const streets=[...roads.byId.values()].filter(r=>r.name==='Tuzlanska'&&!r.one)
  const seg=streets.sort((a,b)=>b.length-a.length)[0].segments[0]
  let back=-45
  types.forEach((type,i)=>{
    const route=new Course(roads,seg,.5,false,0,random(4),false,type)
    const car={id:i+1,type,route,speed:0,pace:.9,x:0,y:0,z:0,heading:0,pitch:0,roll:0,spin:0,
      vx:0,vz:0,omega:0,stuck:0,target:0,crashed:false,parked:false,braking:false,color:'#fff'} as Agent
    while(route.s< -back){route.s=Math.min(-back,route.s+10);route.place(car,0)}
    back+=5.4
    traffic.cars.push(car)
  })
  const a=traffic.cars[0],c=Math.cos(a.heading),s=Math.sin(a.heading)
  const taxi={x:a.x+s*ahead+c*side,z:a.z-c*ahead+s*side,y:a.y,heading:a.heading+turn,speed:0,vx:0,vz:0} as VehicleState
  return {traffic,taxi,a}
}
for(const [name,types,side,turn,ahead] of [
  ['a car',[11],.3],['a queue of cars',[11,14,9,0],-.6],['a cyclist with a car behind',[15,1],.4],['a car turning into its path',[7,11],1.2,2.3,4.4]
] as [string,number[],number,number?,number?][])test(`${name} face to face with the taxi makes room, then drives on`,()=>{
  const {traffic,taxi,a}=queue(types,side,turn,ahead)
  const gap=()=>separation(a,taxi)
  const before=gap(),start={x:a.x,z:a.z}
  for(let t=0;t<16;t+=.05){
    traffic.update(.05,taxi)
    for(const b of traffic.cars)assert.ok(separation(b,taxi)>0)
    for(const b of traffic.cars)for(const d of traffic.cars)if(b.id<d.id)assert.ok(separation(b,d)>0,`${b.id} backed into ${d.id}`)
  }
  assert.ok(gap()>before+3.2,`${before.toFixed(1)} > ${gap().toFixed(1)} m`)
  taxi.x+=60;taxi.z+=60
  for(let t=0;t<12;t+=.05)traffic.update(.05,taxi)
  assert.ok(Math.hypot(a.x-start.x,a.z-start.z)>6&&a.speed>2,`still at ${a.speed} m/s`)
})

test('cars nose to nose with a tram that is held up make room, then drive on',()=>{
  // On Vojvode Stepe the track crosses the lane at a narrow angle, and a car
  // and a tram waited there for each other until the whole junction was full.
  const {traffic,taxi,a}=queue([11,14],.8,2.5,8)
  const nose={...taxi,id:'tram',width:2.4,length:7},tram={waited:0,sections:[nose]}
  Object.assign(taxi,{x:taxi.x+150})
  traffic.city.trams={vehicles:[tram],sections:[nose],safeSpeed:(b:Agent,v:number)=>separation(b,nose)<3?0:v} as unknown as City['trams']
  const start={x:a.x,z:a.z},back=()=>(start.x-a.x)*Math.sin(a.heading)-(start.z-a.z)*Math.cos(a.heading)
  for(let t=0;t<10;t+=.05)traffic.update(.05,taxi)
  const waited=back()
  assert.ok(waited<.05,`backed up ${waited.toFixed(1)} m for a tram at its stop`)
  tram.waited=9
  for(let t=0;t<14;t+=.05){
    traffic.update(.05,taxi)
    for(const b of traffic.cars)assert.ok(separation(b,nose)>0)
    assert.ok(separation(traffic.cars[0],traffic.cars[1])>0)
  }
  assert.ok(back()>waited+3.2,`${back().toFixed(1)} m`)
  nose.x+=60;nose.z+=60;tram.waited=0
  for(let t=0;t<12;t+=.05)traffic.update(.05,taxi)
  assert.ok(back()<-6&&a.speed>2,`still at ${a.speed} m/s`)
})

test('a queue that merely stands beside the taxi or behind it stays where it is',()=>{
  for(const [side,turn,ahead] of [[2.9,Math.PI,4],[0,0,5]]){
    const {traffic,taxi,a}=queue([11,14],side,turn,ahead),{x,z}=a
    for(let t=0;t<16;t+=.05){
      traffic.update(.05,taxi)
      const back=(x-a.x)*Math.sin(a.heading)-(z-a.z)*Math.cos(a.heading)
      assert.ok(back<.05,`backed up ${back.toFixed(1)} m`)
    }
  }
})

test('nobody parks in the line of traffic where a street gets wider',()=>{
  // Cars going north on Braće Jerković drift towards the kerb before its
  // four-lane part, and so do others where two streets of unequal width meet.
  for(const [name,x,z] of [['Braće Jerković',2220,4337],['Danila Kiša',2603,1762],['Luke Vojvodića',-2335,6971],['Aleksinačkih rudara',-3296,-2009]] as [string,number,number][]){
    const near=[...roads.grid.within(x,z,12)].filter(s=>s.road.name===name)
    assert.ok(near.some(s=>besideTraffic(roads,s,{x,z})),name)
  }
  // An ordinary stretch keeps its parked cars.
  const seg=[...roads.grid.within(2209,4301,70)].find(s=>s.road.id===681410521)!
  assert.ok(!besideTraffic(roads,seg,onSeg(seg,.5,seg.road.width/2+1.22)))
})
