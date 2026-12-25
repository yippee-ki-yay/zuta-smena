import test from 'node:test'
import assert from 'node:assert/strict'
import {TILE,closestT,d2Seg,inRing} from '../src/geo'
import type {Lamp} from '../src/lighting'
import {Builder} from '../src/mesh'
import {isWell,pits,stopBeside,wells} from '../src/novi/stairwells'
import {stairwells} from '../src/novi/stairwell-mesh'
import type {Collider} from '../src/physics'
import {isMouth} from '../src/spans/portals'
import {roads} from './roads'

const tileOf=(x:number,z:number)=>`${Math.floor(x/TILE)}_${Math.floor(z/TILE)}`
function build(key:string){
  const [tx,tz]=key.split('_').map(Number),solid=new Builder(),fine=new Builder(),lamps:Lamp[]=[],walls:Collider[]=[]
  const glass=stairwells(roads,tx*TILE,tz*TILE,solid,fine,lamps,c=>{walls.push(c)})
  return {solid,fine,glass,lamps,walls}
}
const keys=[...new Set([...wells.map(w=>tileOf(w.x+w.ux*w.length/2,w.z+w.uz*w.length/2)),...pits.map(p=>tileOf(p.ring[0],p.ring[1]))])]
const tiles=keys.map(build)

test('stairs stay clear of every carriageway and its kerb',()=>{
  for(const w of wells)for(let u=-w.wall;u<=w.length+.4;u+=.5)for(const k of [-1,1]){
    const v=k*(w.width/2+w.wall),x=w.x+w.ux*u-w.uz*v,z=w.z+w.uz*u+w.ux*v
    for(const s of roads.grid.within(x,z,20)){
      const gap=Math.sqrt(d2Seg(s,x,z))-s.road.width/2
      assert.ok(gap>1.2,`${w.style} at ${w.x},${w.z} is ${gap.toFixed(2)} m from ${s.road.name}`)
    }
  }
})
test('pits do not cut into a lane',()=>{
  for(const {ring} of pits)for(let i=0;i<ring.length;i+=2)for(let t=0;t<1;t+=.1){
    const j=(i+2)%ring.length,x=ring[i]+(ring[j]-ring[i])*t,z=ring[i+1]+(ring[j+1]-ring[i+1])*t
    for(const s of roads.grid.within(x,z,20)){
      const c=closestT(s,x,z)
      if(c<=0||c>=1)continue
      const gap=Math.sqrt(d2Seg(s,x,z))-s.road.width/2
      assert.ok(gap>.9,`pit at ${x.toFixed(1)},${z.toFixed(1)} is ${gap.toFixed(2)} m from ${s.road.name}`)
    }
  }
})
test('nothing else is placed on a mouth',()=>{
  for(const w of wells){
    const x=w.x+w.ux*w.length/2,z=w.z+w.uz*w.length/2
    assert.ok(inRing(x,z,w.ring)&&isWell(x,z)&&isMouth(x,z))
    assert.equal(isWell(w.x+w.ux*(w.length+6),w.z+w.uz*(w.length+6),0),false)
  }
  const [x,z]=stopBeside(-5973,794.8)
  assert.equal(isWell(x,z,1),false)
  assert.deepEqual(stopBeside(10,20),[10,20])
})
test('a solid body covers each stair',()=>{
  const boxes=tiles.flatMap(t=>t.walls).filter(c=>c.kind==='box'&&String(c.id).startsWith('stairs'))
  assert.equal(boxes.length,wells.length)
  for(const w of wells)for(const u of [.2,w.length-.2])for(const v of [-w.width/2,w.width/2]){
    const x=w.x+w.ux*u-w.uz*v,z=w.z+w.uz*u+w.ux*v
    assert.ok(boxes.some(c=>{
      if(c.kind!=='box')return false
      const dx=x-c.x,dz=z-c.z,a=Math.cos(c.heading),b=Math.sin(c.heading)
      return Math.abs(dx*a+dz*b)<=c.width/2&&Math.abs(dz*a-dx*b)<=c.length/2
    }),`open stairs at ${x},${z}`)
  }
})
test('meshes are finite and cheap, and only canopies are lit and glazed',()=>{
  let total=0
  tiles.forEach((t,i)=>{
    for(const b of [t.solid,t.fine,t.glass])assert.ok(b.pos.every(Number.isFinite))
    const n=(t.solid.indices.length+t.fine.indices.length+t.glass.indices.length)/3
    total+=n
    assert.ok(n<12000,`${keys[i]} has ${n} triangles`)
  })
  assert.ok(total<32000,`${total} triangles`)
  assert.equal(tiles.reduce((n,t)=>n+t.lamps.length,0),wells.filter(w=>w.style==='canopy').length*2)
  assert.ok(tiles.every(t=>!!t.glass.size===!!t.lamps.length))
})
