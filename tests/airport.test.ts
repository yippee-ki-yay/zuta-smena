import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {roads,raw} from './roads'
import {inside,TILE} from '../src/geo'
import {hasTile,inService} from '../src/area'
import {airfieldEdge,airside,ground,runways,taxiways} from '../src/airport/field'
import {airportSites} from '../src/landmarks/airport.sites'
import {fareStops,makeFare} from '../src/taxi/dispatch'
import {PlaceBook,airport} from '../src/places'
import {routeBetween} from '../src/navigation'
import {lampPlaces} from '../src/city-trees/lamps'
import {verges} from '../src/city-trees/rows'
import {wired} from '../src/gray/poles'
import power from '../src/gray/power.json'
import type {RawBuilding,Road} from '../src/geo'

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

test('airport searches lead to the departures lane and western destinations stay free drive only',()=>{
  const book=new PlaceBook(roads),center=roads.place(792,204)!
  for(const term of ['Aerodrom','Airport','BEG','Nikola Tesla Airport','Аеродром Никола Тесла']){
    assert.equal(book.search(term,center)[0],airport,term)
  }
  const surcin=book.search('Surčin',center)[0]
  assert.equal(surcin.title,'Surčin')
  assert.ok(fareStops.every(p=>inService(p.x,p.z,20)))
  for(const place of [airport,surcin]){
    assert.ok(!inService(place.x,place.z))
    const car=roads.place(place.x,place.z,place.heading)!
    assert.equal(makeFare(roads,car,3),undefined)
    assert.equal(routeBetween(roads,center,{...place,fare:true}),null)
    const route=routeBetween(roads,center,place)
    assert.ok(route&&route.end.distance<10,place.title)
    if(place===airport)assert.ok(route.end.seg.elevated,'departures is on the upper deck')
    assert.ok(routeBetween(roads,car,{...center,title:'Terazije',detail:''}))
  }
})

test('a route leads from Terazije to the terminal and back',()=>{
  const city=roads.place(792,204)!,terminal=roads.place(airport.x,airport.z,airport.heading)!
  for(const [from,to] of [[city,terminal],[terminal,city]]){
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
  assert.ok(airside(-11000,-200)&&!airside(airport.x,airport.z))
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

const by=(id:number)=>roads.roads.filter(r=>r.id===id)
/** The two directions of the boulevard, without its circles. */
const outbound=[1489506034,1505842267].flatMap(by),inbound=[398706809,892836159,931018647,834546031,931018644,677667299,677667298,848301091,848301089,848301088,1073232603,1281082727,1305388046,1281082725,1305388048,1281082726,1305388047,667631479,714421217].flatMap(by)
const near=(r:Road,x:number,z:number)=>Math.min(...r.segments.map(s=>{
  const t=Math.max(0,Math.min(1,((x-s.a.x)*s.dx+(z-s.a.z)*s.dz)/s.length))
  return Math.hypot(x-s.a.x-s.dx*t*s.length,z-s.a.z-s.dz*t*s.length)
}))

test('the boulevard has two lanes each way, with a green strip between them',()=>{
  assert.ok(outbound.length>=2&&inbound.length>=14)
  for(const r of [...outbound,...inbound])assert.ok(r.one&&r.lanes===2&&Math.abs(r.width-6.7)<.01,String(r.id))
  // Out to the south-east on one side, in to the north-west on the other.
  for(const r of outbound)assert.ok(r.points.at(-1)!.x>r.points[0].x)
  for(const r of inbound)assert.ok(r.points.at(-1)!.x<r.points[0].x)
  // Between the circles the sides keep more than a kerb's width apart.
  for(const r of outbound)for(const s of r.segments)for(let d=0;d<s.length;d+=20){
    const x=s.a.x+s.dx*d,z=s.a.z+s.dz*d,gap=Math.min(...inbound.map(q=>near(q,x,z)))-6.7
    if(Math.hypot(x+12320,z-304)>60&&Math.hypot(x+11016,z-1254)>25&&Math.hypot(x+14049,z+1313)>70)assert.ok(gap>1.2&&gap<20,`${x|0},${z|0}: ${gap}`)
  }
  const strip=verges(roads,-25*TILE,0)
  let grass=0
  for(let i=0;i<strip.length;i+=6)if(!strip[i+5])grass+=Math.hypot(strip[i+2]-strip[i],strip[i+3]-strip[i+1])
  assert.ok(grass>350,'grass '+grass)
})

test('street lamps line the boulevard, not village poles or power pylons',()=>{
  const all=[...outbound,...inbound]
  assert.ok(all.every(r=>r.segments.every(s=>!wired(s))))
  assert.ok(all.flatMap(r=>r.segments).reduce((n,s)=>n+lampPlaces(s).length,0)>180)
  for(const [,stands,p] of power.lines as [number,string,number[]][])for(let i=0;i<stands.length;i++)
    if(stands[i]==='1'&&p[i*2]< -10900&&p[i*2]> -14150)assert.ok(all.every(r=>near(r,p[i*2],p[i*2+1])>3.4),p.slice(i*2,i*2+2).join())
})

test('both roundabouts turn to the left and lead everywhere',()=>{
  for(const [id,x,z] of [[1489506033,-14049,-1314],[1545055104,-11018,1254]]){
    const [ring]=by(id),area=ring.points.reduce((n,p,i,a)=>{const q=a[(i+1)%a.length];return n+(p.x-x)*(q.z-z)-(q.x-x)*(p.z-z)},0)
    assert.ok(ring.one&&area<0,'circle '+id)
  }
  const at=(x:number,z:number)=>roads.place(x,z)!
  const motorway=at(-14230,-2000),away=at(-14246,-2090),vojvodjanska=at(-10700,1200),surcin=at(-11500,1363),terminal=at(-13498,-504)
  for(const [from,to,most] of [[vojvodjanska,terminal,4000],[terminal,vojvodjanska,4000],[terminal,surcin,3600],[vojvodjanska,away,5900],[surcin,terminal,4000],[motorway,terminal,16000]] as const){
    const r=routeBetween(roads,from,{...to,title:'',detail:''} as never)
    assert.ok(r&&r.distance<most,`${from.x|0} to ${to.x|0}: ${r?.distance}`)
  }
})

test('no house stands in the lanes of the streets near the airport road',()=>{
  // Vojvođanska at the bend, and Diane Budisavljević, where three sheds closed the street.
  for(const [x,z] of [[-10616,1161],[-11001,971]]){
    const tx=Math.floor(x/TILE),tz=Math.floor(z/TILE),segments=[...roads.grid.at(x,z)].filter(s=>s.road.idx>=2)
    assert.ok(segments.length)
    for(const b of raw(`map/b/${tx}_${tz}`) as RawBuilding[]){
      const ring=(Array.isArray(b[5][0])?b[5][0]:b[5]) as number[]
      for(let i=0;i<ring.length;i+=2)for(const s of segments){
        const u=tx*TILE+ring[i]/10,v=tz*TILE+ring[i+1]/10
        if(Math.hypot(u-x,v-z)<40)assert.ok(near(s.road,u,v)>2.3,b[0]+' '+near(s.road,u,v))
      }
    }
  }
})
