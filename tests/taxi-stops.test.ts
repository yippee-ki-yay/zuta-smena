import assert from 'node:assert/strict'
import {test} from 'node:test'
import {roads,raw} from './roads'
import {angle,dist,delta,onSeg,permitted,inside,from,to} from '../src/geo'
import {routeBetween,type Leg} from '../src/navigation'
import {TramNetwork} from '../src/trams/network'
import {stops,taxiParkingReserved,type TaxiStop} from '../src/taxi/stops'

const trams=new TramNetwork(roads,raw('trams/network'))
const relative=(q:TaxiStop,right:number,forward:number)=>{
  const c=Math.cos(q.heading),s=Math.sin(q.heading)
  return {x:q.x+right*c+forward*s,z:q.z+right*s-forward*c}
}
test('every retained district has several usable stops, from Zemun to Rakovica',()=>{
  assert.ok(stops.length>=170)
  for(const district of ['Stari grad','Dorćol','Novi Beograd','Banovo brdo','Vračar','Voždovac','Karaburma','Zvezdara','Mirijevo','Kaluđerica','Zemun','Rakovica','Čukarica'])
    assert.ok(stops.filter(s=>s.district===district).length>=4,district)
  assert.equal(new Set(stops.map(s=>s.id)).size,stops.length)
  for(const id of ['republika','kalemegdan','hram','tesla','savski','ada','arena','banovo','blok-45','blok-70','roda','pionir','bogoslovija','autokomanda']){
    assert.ok(stops.some(s=>s.id===id),id)
  }
  for(const id of ['cvetko','opservatorija','konjarnik','mali-mokri-lug','mml-crkva','dragojlo','kaludjerica','gardos','banjica','zarkovo','altina','rakovica','medakovic','veliki-mokri-lug'])
    assert.ok(stops.some(s=>s.id===id),id)
  for(const id of ['borca','kotez','bsk'])assert.ok(!stops.some(s=>s.id===id),id)
  for(const s of stops){
    assert.ok(s.title&&s.street&&s.district&&inside(s.x,s.z,30),s.id)
    for(const q of stops)if(q!==s)assert.ok(dist(s,q)>73.9,s.id+' overlaps '+q.id)
  }
})
test('3.49 m Yugo fits a level stretch of the right curb lane clear of rails and junctions',()=>{
  for(const s of stops){
    const y=roads.land.at(s.x,s.z)
    const hit=roads.snap(s.x,s.z,20,y,true,s.heading)!
    assert.ok(hit,s.id)
    const {seg}=hit,r=seg.road
    assert.equal(r.name,s.street,s.id)
    assert.ok(!seg.elevated&&!(r.bits&14)&&[2,3,4,6,8].includes(r.idx),s.id)
    const rev=Math.cos(s.heading-seg.angle)<0
    assert.ok(!rev||!r.one,s.id)
    assert.ok(Math.abs(delta(s.heading,seg.angle+(rev?Math.PI:0)))<.0001,s.id)
    const expected=onSeg(seg,hit.t,(rev?-1:1)*(r.width*.5-1.37))
    assert.ok(dist(expected,s)<.011,s.id)
    for(const link of roads.grid.within(s.x,s.z,17)){
      if(link.elevated)continue
      for(const n of [link.a,link.b])if(n.signal||n.links.length>2)assert.ok(dist(n,s)>10.39,s.id)
    }
    for(const f of [-3.25,-1.76,0,1.76,3.25])for(const side of [-.95,0,.95]){
      const p=relative(s,side,f)
      assert.equal(roads.ground(p.x,p.z,y).surface,'road',s.id)
      assert.ok(!trams.near(p.x,p.z,2.20,y),s.id+' crosses rails')
      assert.ok(Math.abs(roads.land.at(p.x,p.z)-y)<.41,s.id)
    }
  }
})
test('waiting passengers stand on the pavement and parking leaves room for the front door',()=>{
  for(const s of stops){
    const y=roads.land.at(s.x,s.z),wait=relative(s,2.4,1.3)
    assert.equal(roads.ground(wait.x,wait.z,y).surface,'paving',s.id)
    assert.ok(!trams.near(wait.x,wait.z,2.95,y),s.id)
    const exit=relative(s,2.413,-.938)
    assert.equal(roads.ground(exit.x,exit.z,y).surface,'paving',s.id)
    assert.ok(!trams.near(exit.x,exit.z,2.9,y),s.id)
    for(const along of [-5.1,-2.5,0,1.3,5.1])for(const side of [1.1,2.59,3.6]){
      const p=relative(s,side,along)
      assert.ok(taxiParkingReserved(p.x,p.z),s.id)
    }
    for(const seg of roads.grid.within(s.x,s.z,12)){
      if(seg.length<17||seg.road.bits&14)continue
      for(const side of [-1,1])for(let a=6;a<seg.length-6;a+=6.7){
        const p=onSeg(seg,a/seg.length,side*(seg.road.width/2+1.22))
        if(taxiParkingReserved(p.x,p.z))continue
        assert.ok(dist(p,s)>2.5&&dist(p,wait)>2.5,s.id+' parked too close')
      }
    }
  }
  const start=stops.find(p=>p.id==='madera')!
  for(let d=0;d<=30;d++){
    const p=relative(start,2.59,-d)
    assert.ok(taxiParkingReserved(p.x,p.z),'Madera approach '+d)
  }
  assert.equal(taxiParkingReserved(9000,9000),false)
})
test('every stop routes both ways via Trg republike and arrives facing the legal curb direction',()=>{
  const centre=stops.find(s=>s.id==='republika')!
  let shortRides=0
  for(const stop of stops)if(stop!==centre){
    for(const [a,b] of [[centre,stop],[stop,centre]]){
      const name=a.id+' → '+b.id
      const route=routeBetween(roads,{...a,y:roads.land.at(a.x,a.z)},{...b,detail:b.street,curb:true})
      assert.ok(route?.legs.length,name)
      assert.ok(Math.abs(delta(angle(route.legs[0]),a.heading))<.0001,name+' reverses at departure')
      const last=route.legs.at(-1)!
      assert.ok(Math.abs(delta(angle(last),b.heading))<.0001,name+' wrong side of street')
      assert.equal(last.seg.road.name,b.street,name)
      if(route.distance<500)shortRides++
      for(let i=0;i<route.legs.length;i++){
        const leg:Leg=route.legs[i]
        assert.ok(!leg.rev||!leg.seg.road.one,name)
        if(i===0)continue
        const prev:Leg=route.legs[i-1]
        assert.notEqual(prev.seg,leg.seg,name+' dead-end reversal')
        assert.equal(to(prev).key,from(leg).key,name)
        assert.ok(permitted(prev,leg.seg),name)
      }
    }
  }
  assert.ok(shortRides>=2)
})

