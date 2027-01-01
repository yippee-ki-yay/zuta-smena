import assert from 'node:assert/strict'
import {test} from 'node:test'
import {roads} from './roads'
import {angle,permitted,to,from,inside} from '../src/geo'
import {Navigation,routeBetween} from '../src/navigation'
import {drives,clean} from '../src/places'
import alleys from '../src/alleys.json'

const spawn=(i:number)=>{
  const p=drives[i]
  return roads.place(p.x,p.z,p.heading)!
}

test('navigation preserves both approaches to a restricted junction in Vračar',()=>{
  const destination=drives.find(d=>d.title==='Hram Svetog Save')!
  const route=routeBetween(roads,spawn(0),destination)!
  assert.ok(route)
  const enter=route.legs.findIndex(l=>l.seg.road.name==='Krušedolska')
  assert.ok(enter>0)
  assert.equal(route.legs[enter-1].seg.road.id,1394784974)
  assert.equal(route.legs[enter-1].rev,true)
  assert.ok(route.legs.some(l=>l.seg.road.name==='Nebojšina'))
})

test('scenic starts have connected outbound and return routes respecting one-way streets and turn rules',()=>{
  for(let i=1;i<drives.length;i++)for(const [fromIndex,toIndex] of [[0,i],[i,0]]){
    const route=routeBetween(roads,spawn(fromIndex),drives[toIndex])
    assert.ok(route,drives[fromIndex].title+' to '+drives[toIndex].title)
    assert.ok(route.distance>100)
    assert.equal(route.points.length,route.legs.length+1)
    assert.ok(route.end.distance<45,drives[toIndex].title+' too far from lane')
    route.legs.forEach((a,j)=>{
      assert.ok(!a.rev||!a.seg.road.one)
      assert.ok(inside(a.start.x,a.start.z))
      if(j>0){
        const prev=route.legs[j-1]
        assert.equal(to(prev).key,from(a).key)
        assert.ok(permitted(prev,a.seg))
      }
    })
  }
})

test('the satnav stays out of alleys that end at the wall of a house',()=>{
  // The shortest way up from Karaburma was a drive with a house across it.
  const start=roads.place(4059.96,-408.24)!
  const route=routeBetween(roads,start,{x:4161.83,z:730.51,title:'Opservatorija',detail:''})!
  assert.ok(route&&route.distance<4000,String(route?.distance))
  const walled=new Set(alleys)
  assert.ok(walled.has(956136008))
  assert.deepEqual(route.legs.filter(l=>walled.has(l.seg.road.id)).map(l=>l.seg.road.id),[])
})

test('turn-by-turn directions follow the route and clear on arrival',()=>{
  const notes:string[]=[]
  const nav=new Navigation(roads,s=>notes.push(s))
  const route=routeBetween(roads,spawn(0),drives[3])!
  nav.use(route)
  for(const leg of route.legs){
    nav.update(.21,{...leg.start,heading:angle(leg),y:roads.height(leg.seg,leg.rev?1:0)})
    if(nav.step)assert.ok(nav.step.remaining>=0&&nav.step.remaining<=route.distance)
  }
  nav.update(.2,{...route.end,heading:route.end.angle})
  assert.equal(nav.route,undefined)
  assert.equal(notes.length,1)
  assert.match(notes[0],/^Arrived/)
})

test('search understands Latin, Cyrillic and unaccented input',()=>{
  assert.equal(clean('Београд'),clean('BEOGRAD'))
  assert.equal(clean('Ушће'),clean('Usce'))
  assert.equal(clean('Ђорђа Јовановића 1'),clean('Djordja Jovanovica 1'))
  assert.equal(clean('Војводе Мишића'),clean('Vojvode Mišića'))
})

