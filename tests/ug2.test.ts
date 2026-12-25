import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trapezoids} from '../scripts/ug2/trapezoids'
import {hash} from '../scripts/ug2/chunks'
import {snapped,writeTrack,type Section,type Texture} from '../scripts/ug2/format'
import {ground,polygon,readTrack} from '../scripts/ug2/read'
import {AREA,bake} from '../scripts/ug2/bake'
import {loadMap} from '../scripts/ug2/map'
import {loop} from '../scripts/ug2/loop'

test('names hash as in the notes on the format',()=>{
  // Values published for real materials of the game.
  assert.equal(hash('WINDSHIELD'),0x471a1dca)
  assert.equal(hash('CARSKIN'),0xd6d6080a)
})
test('the ground is cut into pieces that neither overlap nor leave a gap',()=>{
  const ring=[4,4,20,6,18,40,10,18,2,22],hole=[8,8,12,8,12,12,8,12],other=[-5,10,40,14,40,20,-5,16]
  const all=trapezoids(0,0,32,32,[{rings:[ring,hole]},{rings:[other]}])
  const area=all.reduce((n,t)=>n+((t.b0-t.a0)+(t.b1-t.a1))/2*(t.y1-t.y0),0)
  assert.ok(Math.abs(area-1024)<1e-6)
  const inside=(x:number,y:number,r:number[])=>{let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if(r[i+1]>y!==r[j+1]>y&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;return c}
  for(let k=0;k<4000;k++){
    const x=(k*7.31)%32,y=(k*3.17)%32
    const hit=all.filter(t=>{const v=(y-t.y0)/(t.y1-t.y0);return v>=0&&v<1&&x>=t.a0+(t.a1-t.a0)*v&&x<t.b0+(t.b1-t.b0)*v})
    assert.equal(hit.length,1)
    assert.equal(hit[0].inside.includes(0),inside(x,y,ring)!==inside(x,y,hole))
    assert.equal(hit[0].inside.includes(1),inside(x,y,other))
  }
})

const map=loadMap(),city=bake(map),names=[...new Set(city.sections.flatMap(s=>s.solids.flatMap(m=>m.parts.map(p=>p.texture))))]
const blank=names.map((name):Texture=>({name,width:4,height:4,data:new Uint8Array(8).fill(name.length),levels:1}))
const files=writeTrack('TEST',city.sections as Section[],blank),track=readTrack(files.stream,files.companion)
const lap=loop(map.roads)
const packs=new Map(track.sections.filter(s=>s.pack).map(s=>[s.number,s.pack!]))
const packAt=(x:number,y:number)=>packs.get(track.outlines.find(o=>x>=o.points[0][0]&&x<o.points[1][0]&&y>=o.points[0][1]&&y<o.points[2][1])!.number)!

test('the track reads back as it was written',()=>{
  assert.equal(track.sections.length,city.sections.length+1)
  assert.deepEqual(track.textures.map(t=>t.key).sort(),names.map(hash).sort())
  const keys=new Set(track.textures.map(t=>t.key))
  for(const s of city.sections){
    const r=track.sections.find(q=>q.number===s.number)!
    assert.deepEqual(r.placed,s.solids.map(m=>hash(m.name)))
    s.solids.forEach((m,i)=>{
      const q=r.solids[i]
      assert.equal(q.name,m.name)
      assert.deepEqual(q.pos,new Float32Array(m.pos));assert.deepEqual(q.rgb,new Uint8Array(m.rgb))
      assert.deepEqual(q.parts.map(p=>[...p.index]),m.parts.map(p=>p.index))
      assert.ok(q.parts.every(p=>keys.has(p.texture)))
    })
    assert.equal(r.pack!.polys.length/32,s.polys.length)
    assert.equal(track.visible.get(s.number)![0],s.number)
    assert.ok(track.visible.get(s.number)!.length<=72)
  }
})
test('model names are unique, for they are looked up by name',()=>{
  const all=city.sections.flatMap(s=>s.solids.map(m=>hash(m.name)))
  assert.equal(new Set(all).size,all.length)
})
test('the lap has road under it at the height of the taxi game',()=>{
  assert.ok(lap.points.length>1000)
  for(const [x,y,z] of lap.points){
    const g=ground(packAt(x,y),x,y,z)
    assert.ok(g,`no ground at ${x}, ${y}`)
    assert.equal(g.surface,1)
    assert.ok(Math.abs(g.z-map.roads.ground(x,-y,z).y)<.08,`step at ${x}, ${y}`)
  }
})
test('no wall stands across the lap',()=>{
  const side=(a:number[],b:number[],c:number[])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  lap.points.forEach((a,i)=>{
    const b=lap.points[(i+1)%lap.points.length],p=packAt(a[0],a[1])
    const cx=Math.floor((a[0]-p.x)/32),cy=Math.floor((a[1]-p.y)/32),c=2*(cy*p.W+cx)
    for(let e=p.cells[c];e<p.cells[c]+p.cells[c+1];e++){
      const q=polygon(p,p.list[e*2]),[u,v]=q.v
      if(!(q.flags&2)||q.v[2][2]<a[2]+.3||u[2]>a[2]+1.5)continue
      assert.ok(side(a,b,u)*side(a,b,v)>=0||side(u,v,a)*side(u,v,b)>=0,`wall at ${a}`)
    }
  })
})
test('the rest of the square has solid ground too',()=>{
  let caught=0,total=0
  for(let x=AREA.west+9;x<AREA.east-8;x+=13.7)for(let z=AREA.north+9;z<AREA.south-8;z+=13.7){
    if(map.roads.isWater(x,z))continue
    const h=map.roads.land.at(x,z),g=ground(packAt(snapped(x),-z),x,-z,h)
    assert.ok(g,`no ground at ${x}, ${-z}`)
    total++;caught+=+g.backstop
  }
  assert.ok(caught/total<.02)
})
