import assert from 'node:assert/strict'
import {test} from 'node:test'
import {TramNetwork} from '../src/trams/network'
import type {Stretch} from '../src/trams/interlock'
import {Tram,TramService,type Driver,type TramCar,type Type} from '../src/trams/service'
import {separation} from '../src/yielding'
import {raw,roads} from './roads'

const network=new TramNetwork(roads,raw('trams/network'))
const nobody:Driver={x:99999,z:99999,y:0,heading:0,speed:0,vx:0,vz:0}
const kinds:[Type,Type][]=[['tatra','tatra'],['urbos','tatra'],['tatra','urbos'],['urbos','urbos']]
const step=.05

// Lines share most of their track. One pair of stretches per place will do.
const places:Stretch[]=[]
for(const line of network.loops)for(const e of line.shared){
  const mid=(s:Stretch)=>s.line.at((s.from+s.to)/2),a=mid(e),b=mid(e.other)
  const there=(p:typeof a,q:typeof a)=>Math.hypot(p.x-q.x,p.z-q.z)<6
  if(!places.some(s=>there(mid(s),a)&&there(mid(s.other),b)||there(mid(s),b)&&there(mid(s.other),a)))places.push(e)
}
const gap=(a:Tram,b:Tram)=>{
  let least=Infinity
  for(const p of a.sections)for(const q of b.sections)
    if(Math.abs(p.y-q.y)<2.5&&Math.abs(p.x-q.x)<12&&Math.abs(p.z-q.z)<12)least=Math.min(least,separation(p,q))
  return least
}
const clear=(t:Tram,e:Stretch)=>t.circuit.relative(t.d,e.to)>t.length
const before=(e:Stretch,d:number)=>(e.from-d+e.line.length)%e.line.length
/** A tram on its way to `e`, `d` metres short of it. */
function arriving(serial:number,type:Type,e:Stretch,d:number,others:Tram[]=[]){
  const t=new Tram(serial,type,e.line,before(e,d))
  t.start([],nobody,0,others)
  return t
}
const where=(e:Stretch)=>{const p=e.line.at(e.from);return Math.round(p.x)+', '+Math.round(p.z)}

test('trams that meet where two tracks clash take turns',()=>{
  assert.ok(places.length>30,'found '+places.length+' places')
  let met=0
  places.forEach((e,i)=>{
    for(const late of [-14,0,14]){
      const [one,two]=kinds[(i+(late+14)/14)%4]
      const a=arriving(1,one,e,45),b=arriving(2,two,e.other,45+late,[a]),trams=[a,b]
      // Some places are so close together that one of them starts out in the next.
      if(b.trespasses(trams)||gap(a,b)<.5)continue
      met++
      let time=0
      for(;time<150&&!(clear(a,e)&&clear(b,e.other));time+=step){
        for(const t of trams)t.update(step,time,[],nobody,trams)
        assert.ok(gap(a,b)>=0,'overlap at '+where(e)+' after '+time.toFixed(1)+' s: '+gap(a,b).toFixed(2))
      }
      assert.ok(time<150,'stuck at '+where(e))
    }
  })
  assert.ok(met>90,met+' meetings')
})

test('a tram stays out while another is held up where the tracks clash',()=>{
  const spots:[number,number][]=[[-3668,4542],[635,78],[1347,577],[171,579],[925,330]]
  for(const [x,z] of spots){
    const e=places.find(e=>{const p=e.line.at((e.from+e.to)/2);return Math.hypot(p.x-x,p.z-z)<22})
    assert.ok(e,'nothing at '+x+', '+z)
    const a=arriving(1,'tatra',e,20),b=arriving(2,'urbos',e.other,70),trams=[a,b]
    // A van stops on the track ahead while the first tram is half way through.
    const p=e.line.at(e.to+4),q=e.line.at(e.to+6)
    const van:TramCar={x:p.x,y:p.y,z:p.z,heading:Math.atan2(q.x-p.x,p.z-q.z),speed:0,vx:0,vz:0,type:1,parked:false}
    let time=0
    const run=(seconds:number,cars:TramCar[])=>{
      for(const end=time+seconds;time<end;time+=step){
        for(const t of trams)t.update(step,time,cars,nobody,trams)
        assert.ok(gap(a,b)>=0,'overlap at '+where(e))
      }
    }
    run(50,[van])
    assert.ok(a.speed<.1&&!clear(a,e),'the van does not hold the tram at '+where(e))
    assert.ok(b.speed<.1&&b.circuit.relative(b.d,e.other.from)<=0,'entered at '+where(e))
    run(90,[])
    assert.ok(clear(a,e)&&clear(b,e.other),'did not go on at '+where(e))
  }
})

test('several trams at once get through without waiting for each other',()=>{
  for(const [x,z] of [[-3668,4542],[500,800],[635,78],[1357,585],[915,327],[171,590]]){
    const taxi={...nobody,x,z,y:roads.land.at(x,z)+40},service=new TramService(network)
    service.reset(taxi,[],1.5)
    for(let time=0;time<300;time+=step){
      service.update(step,taxi,[],time)
      for(const t of service.vehicles){
        assert.ok(t.stalledTime<27,'tram '+t.serial+' stuck near '+x+', '+z+' at '+time.toFixed(0)+' s')
        for(const o of service.vehicles)if(o.serial<t.serial)assert.ok(gap(t,o)>=0,'overlap near '+x+', '+z)
      }
    }
  }
})

test('no two trams clash outside the stretches where they take turns',()=>{
  const size={tatra:18.11,urbos:32.362},on=(e:Stretch,d:number,type:Type)=>
    e.line.relative(e.from,d)<0&&e.line.relative(e.to,d)>-size[type]
  let clashes=0
  for(const e of places){
    const o=e.other
    for(const [one,two] of kinds){
      // Start and end well outside, in case the stretch is too short.
      const poses=(type:Type,s:Stretch)=>{
        const list=[]
        for(let d=s.from-8;d<s.to+size[type]+8;d+=2)list.push({d:(d+s.line.length)%s.line.length,t:new Tram(1,type,s.line,(d+s.line.length)%s.line.length)})
        return list
      }
      const others=poses(two,o)
      for(const a of poses(one,e))for(const b of others){
        if(gap(a.t,b.t)>=-.01)continue
        // One right behind the other on the same rails only has to keep its distance.
        const follows=(p:Tram,q:Tram)=>[0,4,8].some(d=>{
          const tail=q.circuit.at(q.d-q.length+d)
          for(let u=0;u<=p.length;u++){
            const m=p.circuit.at(p.d-u),n=p.circuit.at(p.d-u+1),l=q.circuit.at(q.d-q.length+d+1)
            if(Math.hypot(m.x-tail.x,m.z-tail.z)<.8&&(n.x-m.x)*(l.x-tail.x)+(n.z-m.z)*(l.z-tail.z)>.9)return true
          }
          return false
        })
        if(follows(a.t,b.t)||follows(b.t,a.t))continue
        clashes++
        assert.ok(e.line.shared.some(s=>s.other.line===o.line&&on(s,a.d,one)&&on(s.other,b.d,two)),
          'not covered: '+where(e)+' at '+a.d.toFixed(0)+' and '+b.d.toFixed(0))
      }
    }
  }
  assert.ok(clashes>1000)
})
