import test from 'node:test'
import assert from 'node:assert/strict'
import {quarters,quarterAt} from '../src/quarters/rings'
import {cells,kindOf,kits,skins} from '../src/quarters/families'
import {families,NOVI} from '../src/novi/families'
import {lookOf} from '../src/quarters/looks'
import {inset,PARTY,Plots,rounded,STREET,YARD} from '../src/quarters/plots'
import {garden} from '../src/quarters/fences'
import {crown} from '../src/quarters/roofs'
import {quarterDetails} from '../src/quarters/details'
import {Builder} from '../src/mesh'
import {random,type XZ} from '../src/geo'

// Outlines run as the map stores them, with the outward normal (v,-u).
const box=(x:number,z:number,w:number,d:number):XZ[]=>[{x,z},{x:x+w,z},{x:x+w,z:z+d},{x,z:z+d}]
const plot=(id:number,x:number,z:number,floors=2)=>({id,x,z,floors,style:5,area:120,street:true,corner:false})
const middle=(name:string)=>{
  const ring=quarters.find(q=>q.name===name)!.ring
  for(let i=0;i<400;i++){
    const xs=ring.filter((_,j)=>j%2===0),zs=ring.filter((_,j)=>j%2===1),span=(v:number[],t:number)=>Math.min(...v)+t*(Math.max(...v)-Math.min(...v))
    const x=span(xs,(i%20+.5)/20),z=span(zs,(Math.floor(i/20)+.5)/20)
    if(quarterAt(x,z)?.name===name)return [x,z] as const
  }
  throw Error('empty ring '+name)
}

test('every quarter is on the map and its shares are usable',()=>{
  assert.equal(new Set(quarters.map(q=>q.name)).size,quarters.length)
  for(const q of quarters){const [x,z]=middle(q.name);assert.ok(lookOf(plot(7,x,z)),q.name)}
  assert.equal(quarterAt(-2845,172),undefined)
})
test('kinds of the painted walls fit a byte and follow those of Novi Beograd',()=>{
  assert.ok(NOVI+kits.length<=255)
  assert.equal(kindOf(skins[0].name),NOVI+families.length)
  assert.equal(new Set(kits.map(k=>k.name)).size,kits.length)
  assert.equal(cells.length,16)
})
test('a house keeps its look and a street mixes several',()=>{
  const [x,z]=middle('vracar')
  assert.deepEqual(lookOf(plot(4711,x,z,5)),lookOf(plot(4711,x,z,5)))
  const seen=new Set(Array.from({length:60},(_,i)=>lookOf(plot(1000+i,x,z,5))!.family))
  assert.ok(seen.size>4,[...seen].join())
  // Senjak and Dedinje are villas behind garden walls.
  const [u,v]=middle('senjak'),villas=Array.from({length:200},(_,i)=>lookOf(plot(1000+i,u,v))!)
  assert.ok(villas.filter(l=>l.family==='F14').length>100)
  assert.ok(villas.filter(l=>l.garden).length>80)
})
test('a wall against a neighbour is blind and a wall behind it is a yard',()=>{
  const plots=new Plots([-50,-10,50,-10,8,2,2,0]),a=box(0,0,12,10),b=box(12,0,12,10)
  plots.add(1,a);plots.add(2,b)
  assert.deepEqual(plots.sides(1,a),[STREET,PARTY,YARD,YARD])
  assert.equal(plots.kerb(a[0],a[1],1),6)
})
test('corners are rounded inside the plot and outlines shrink cleanly',()=>{
  const ring=box(0,0,14,14),r=rounded(ring,[STREET,STREET,YARD,YARD],4)!
  assert.equal(r.ring.length,ring.length+r.steps)
  assert.equal(r.sides.length,r.ring.length)
  assert.ok(r.ring.every(p=>p.x>-.01&&p.x<14.01&&p.z>-.01&&p.z<14.01))
  assert.equal(inset(ring,()=>2)!.length,4)
  assert.equal(inset(box(0,0,3,3),()=>2),undefined)
})
test('garden walls stay off carriageways, footpaths and other gardens',()=>{
  const [x,z]=middle('senjak'),land={at:()=>0} as never
  const look=Array.from({length:300},(_,i)=>lookOf(plot(i+1,x,z))!).find(l=>l.garden)!
  const row=(foot=false)=>{
    const plots=new Plots([0,90,300,90,8,2,2,0]),rings=[box(100,100,10,9),box(114,100,10,9)]
    if(foot)plots.reserve(112,80,112,120,1.3)
    rings.forEach((r,i)=>plots.add(i+1,r))
    return rings.map((ring,i)=>garden(new Builder(),plots,land,{id:i+1,ring,sides:[STREET,YARD,YARD,YARD],look,doors:[{x:ring[0].x+5,z:100}],seed:3}))
  }
  const [a,b]=row(),ends=(l:typeof a)=>l.flatMap(w=>w.kind==='wall'?[w.x1,w.x2]:[])
  assert.ok(a.length&&b.length)
  assert.ok(Math.max(...ends(a))<Math.min(...ends(b))-.5)
  for(const w of [...a,...b])assert.ok(w.kind==='wall'&&w.z1>94+2.2&&w.z1<100)
  assert.ok(row(true).flatMap(ends).every(t=>Math.abs(t-112)>1.3))
})
test('the stairwells of Medaković III share their gables',()=>{
  const peak=(id:number,x:number,z:number)=>{
    const look=lookOf({id,x,z,floors:8,style:6,area:330,street:true,corner:false})!,m=new Builder()
    assert.equal(look.roof,'ridge');assert.equal(kits[look.skin].name,'brickgrid')
    crown(m,{ring:box(x-9,z-7,18,14),sides:[STREET,PARTY,YARD,PARTY],y:23,story:2.85,look,seed:id})
    assert.ok(m.pos.every(Number.isFinite)&&m.indices.length/3<120)
    const ys=m.pos.filter((_,i)=>i%3===1);assert.ok(Math.min(...ys)>22)
    return [look.ridge!,Math.max(...ys)] as const
  }
  // Two in the middle of a row of four, and one at its end.
  const [a,top]=peak(271835304,3469,4205),[b]=peak(271835305,3491,4197),[c,low]=peak(271835306,3512,4189)
  assert.deepEqual(a,b);assert.deepEqual(a,c)
  assert.ok(top>30&&top<34&&low<top-1,top+' '+low)
})
test('roofs and wall parts are finite and light',()=>{
  const names=new Set<string>()
  for(const q of quarters){
    const [x,z]=middle(q.name)
    for(let id=1;id<120;id++){
      const look=lookOf(plot(id,x,z,1+id%8))
      if(!look)continue
      const m=new Builder(),ring=box(x,z,14,11)
      crown(m,{ring,sides:[STREET,PARTY,YARD,YARD],y:12,story:3,look,seed:id})
      names.add(look.roof)
      assert.ok(m.pos.every(Number.isFinite),look.family+' '+look.roof)
      assert.ok(m.indices.length/3<700,look.family+' '+look.roof+' '+m.indices.length/3)
      if(look.skin<0)continue
      const d=new Builder(),wall={x:0,z:0,u:1,v:0,len:21,angle:0}
      quarterDetails(d,wall as never,look,{floor:0,story:3,floors:6,bays:7,start:0,phase:0,base:0,shops:false,doors:[10],street:true},random(id))
      assert.ok(d.pos.every(Number.isFinite),look.family)
      assert.ok(d.indices.length/3<1600,look.family+' '+d.indices.length/3)
    }
  }
  assert.ok(names.size>=4,[...names].join())
})
