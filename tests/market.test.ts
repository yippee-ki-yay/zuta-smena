import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MeshStandardMaterial} from 'three'
import {Builder} from '../src/mesh'
import {automaticEntrance,shopInterior,type Bay} from '../src/shop-display'
import {MarketDoors,localPoint,localDepth} from '../src/market-doors'
import {ShoppingTrip,approach} from '../src/people/shopping'
import {look,type Figure} from '../src/people/ensemble'
import type {Routes} from '../src/people/routes'

const face={x:0,z:0,u:1,v:0,len:12,angle:0}
const bay:Bay={name:'Maxi',code:46,seed:77,category:3,left:1,right:8.8,depth:1.34,bottom:0,lintel:2.8,top:3.5}
const footprint=[{x:0,z:0},{x:12,z:0},{x:12,z:8},{x:0,z:8}]
const market=automaticEntrance(face,bay,[footprint])!
function entrance(){
  const metal=new MeshStandardMaterial()
  return new MarketDoors({...market,u:-.6,v:.8},metal,metal)
}

test('a supermarket needs a deep unobstructed room and full sliding clearance',()=>{
  assert.ok(market.depth>4)
  assert.equal(automaticEntrance(face,{...bay,right:5},[footprint]),undefined)
  assert.equal(automaticEntrance(face,{...bay,code:49},[footprint]),undefined)
  assert.equal(automaticEntrance(face,bay,[footprint.map(p=>({...p,z:p.z*.36}))]),undefined)
  const shell=new Builder(),trim=new Builder()
  shopInterior(shell,trim,face,bay,0x777777,undefined,market)
  assert.ok(shell.pos.every(Number.isFinite)&&trim.pos.every(Number.isFinite))
  assert.ok(shell.pos.some((n,i)=>i%3===2&&n>=market.depth))
  // No baked central door or crossbar left in the walking corridor.
  for(const mesh of [shell,trim])for(let i=0;i<mesh.indices.length;i+=3){
    const ids=mesh.indices.slice(i,i+3).map(n=>n*3)
    assert.ok(ids.every(n=>mesh.pos[n]<market.x-.42)||ids.every(n=>mesh.pos[n]>market.x+.42)||
      ids.every(n=>mesh.pos[n+1]<.15)||ids.every(n=>mesh.pos[n+1]>2)||
      ids.every(n=>mesh.pos[n+2]>3.1),'blocked aisle')
  }
})

test('a door ignores other floors, holds through a pause and reopens while closing',()=>{
  const d=entrance(),m=d.market
  d.update(1,[{...m,y:m.y+3}])
  assert.equal(d.clearance,0)
  d.update(.7,[m])
  assert.equal(d.clearance,1)
  d.update(0,[])
  d.update(.8,[])
  assert.equal(d.clearance,1)
  d.update(.4,[])
  assert.ok(d.clearance>0&&d.clearance<1)
  d.update(.6,[m])
  assert.equal(d.clearance,1)
  d.reset()
  assert.equal(d.clearance,0)
})

test('a walker enters, shops behind closed doors, exits and rejoins the original pavement',()=>{
  for(const hz of [15,30,60]){
    const d=entrance(),m=d.market,origin=localPoint(m,0,-4)
    const a:Figure={...origin,y:m.y,appearance:look(21),heading:0,pace:0,phase:0,headTurn:0,lean:0,alarm:0,slope:0}
    assert.equal(approach(d,a,{clear:()=>false} as unknown as Routes),false)
    const trip=new ShoppingTrip(d,a)
    let inside=false,closed=false,out=false,active=true
    for(let i=0;active&&i<30*hz;i++){
      d.update(1/hz,[a])
      active=trip.step(a,1/hz,i/hz,()=>true,()=>m.y)
      const z=localDepth(m,a)
      if(Math.abs(z)<.35)assert.ok(d.clearance>.75)
      if(z>2)inside=true
      if(inside&&z>2&&d.clearance===0)closed=true
      if(closed&&z<-.5)out=true
    }
    assert.ok(inside&&closed&&out&&!active)
    assert.ok(Math.hypot(a.x-origin.x,a.z-origin.z)<.05)
    // The sensor delay can outlast the final step back to the footway.
    d.update(.35,[a])
    assert.equal(d.clearance,0)
  }
})
