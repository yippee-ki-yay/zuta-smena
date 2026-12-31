import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {roads,raw} from './roads'
import {inside,TILE} from '../src/geo'
import {hasTile} from '../src/area'
import {airfieldEdge,airside,ground,runways,taxiways} from '../src/airport/field'
import {airportSites} from '../src/landmarks/airport.sites'
import {PlaceBook} from '../src/places'
import {routeBetween} from '../src/navigation'

const DEPARTURES={x:-13385,z:-1080}

test('the airport lies on the old map, with every tile it needs',()=>{
  for(const s of airportSites){
    assert.ok(!inside(s.x,s.z,0),s.id)
    assert.ok(hasTile(Math.floor(s.x/TILE),Math.floor(s.z/TILE)),s.id)
    assert.ok(existsSync('public/landmarks/'+s.id+'.lm'),s.id)
  }
  assert.ok(raw('map/places-old').some(([name,,x]:[string,string,number])=>name==='Surčin'&&x< -14000))
  const book=new PlaceBook(roads),center={x:792,z:204}
  for(const q of ['Aerodrom Nikola Tesla','Аеродром Никола Тесла','Muzej vazduhoplovstva']){
    const hit=book.search(q,center)[0]
    assert.ok(hit&&hit.x< -12000,q)
  }
})

test('a route leads from Terazije to the terminal and back',()=>{
  const city=roads.place(792,204)!,airport=roads.place(DEPARTURES.x,DEPARTURES.z)!
  for(const [from,to] of [[city,airport],[airport,city]]){
    const r=routeBetween(roads,from,{...to,title:'',detail:''} as never)
    assert.ok(r,'no route')
    const end=r!.points.at(-1)!
    assert.ok(Math.hypot(end.x-to.x,end.z-to.z)<150)
  }
})

test('runways and taxiways are paved from end to end',()=>{
  assert.deepEqual(runways.map(r=>r.ref).sort(),['12L/30R','12R/30L'])
  for(const {a,b,width,ref} of runways){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l
    assert.ok(l>3000,ref)
    for(let d=2;d<l-2;d+=10)for(const s of [-.45,0,.45]){
      const x=a[0]+dx*d-dz*width*s,z=a[1]+dz*d+dx*width*s
      assert.ok(airfieldEdge(x,z)<0,ref+' at '+d)
    }
  }
  for(const t of taxiways)for(const [x,z] of t.line)assert.ok(airfieldEdge(x,z)<1,t.ref)
})

test('the airfield is level enough to drive, and level with the grass beside it',()=>{
  for(const {a,b,ref} of runways){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),at=(d:number)=>roads.land.at(a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l)
    for(let d=0;d<l-16;d+=16)assert.ok(Math.abs(at(d+16)-at(d))<.3,ref+' at '+d)
  }
  for(const [ring] of ground)for(const [x,z] of ring)assert.ok(Math.abs(roads.land.at(x+3,z)-roads.land.at(x-3,z))<.7,x+','+z)
})

test('no house stands on a runway or taxiway, and the middle of it is airside',()=>{
  assert.ok(airside(-11000,-200)&&!airside(DEPARTURES.x,DEPARTURES.z))
  // The hangars stand on the paving of the aprons, clear of the lines.
  const lines=[...runways.map(r=>({line:[r.a,r.b],half:r.width/2})),...taxiways.map(t=>({line:t.line,half:8}))]
  const onLine=(x:number,z:number)=>lines.some(({line,half})=>line.some((b,i)=>{
    if(!i)return false
    const a=line[i-1],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)))
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)<half
  }))
  const gone=new Set(airportSites.flatMap(s=>s.remove))
  for(let i=-28;i<=-18;i++)for(let j=-5;j<=3;j++)for(const b of raw(`map/b/${i}_${j}`)){
    if(gone.has(b[0]))continue
    const r=Array.isArray(b[5][0])?b[5][0]:b[5]
    for(let k=0;k<r.length;k+=2)assert.ok(!onLine(i*TILE+r[k]/10,j*TILE+r[k+1]/10),'house '+b[0])
  }
})
