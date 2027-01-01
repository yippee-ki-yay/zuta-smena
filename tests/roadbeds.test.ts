import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Heights,inside,onMap,type Segment} from '../src/geo'
import {asphaltSampler} from '../src/ground-grid'
import {roads} from './roads'

function slopes(s:Segment){
  const w=Math.max(.8,s.road.width/2-.6),n=Math.ceil(s.length)
  let cross=0,grade=0,kink=0
  for(let i=0;i<=n;i++){
    const d=i*s.length/n,x=s.a.x+s.dx*d,z=s.a.z+s.dz*d
    if(!onMap(x,z,2))continue
    const h=(o:number,t=0)=>roads.land.at(x-s.dz*o+s.dx*t,z+s.dx*o+s.dz*t)
    const centre=h(0),a=Math.min(1,d),b=Math.min(1,s.length-d)
    for(const o of [-w,0,w]){
      const y=h(o),before=h(o,-a),after=h(o,b)
      cross=Math.max(cross,Math.abs(y-centre)/w)
      if(a+b>.25)grade=Math.max(grade,Math.abs(after-before)/(a+b))
      if(a>.7&&b>.7)kink=Math.max(kink,Math.abs((after-y)/b-(y-before)/a)/2)
    }
  }
  return {cross,grade,kink}
}

test('hillside lanes and bridge approaches stay smooth across the carriageway',()=>{
  // Pionirska, Košutnjak, Radnička, Požeška, the Mišića slip road and Brankova.
  for(const [id,i] of [[31820743,35],[31820824,92],[245452568,2],[519179021,4],[236292414,2],[290014336,0]]){
    const s=roads.byId.get(id)?.segments.find(q=>q.i===i)
    assert.ok(s&&!s.elevated)
    const {cross,grade,kink}=slopes(s)
    assert.ok(cross<.095&&grade<.145&&kink<.06,JSON.stringify({id,i,cross,grade,kink}))
  }
})

test('survey both sides and the centre of every ground segment, including the outer map',()=>{
  let city=0,total=0,steep=0,bumps=0
  for(const r of roads.roads)for(const s of r.segments)if(!s.elevated){
    const {cross,grade,kink}=slopes(s)
    if(cross>.15){
      total++
      if(inside(s.a.x,s.a.z))city++
    }
    if(grade>.2)steep++
    if(kink>.1)bumps++
  }
  // Before grading, 3,551 in the taxi zone and 4,469 overall leaned over
  // 15%. Check longitudinal slopes independently of transverse ones.
  assert.ok(city<600&&total<900&&steep<315&&bumps<12,JSON.stringify({city,total,steep,bumps}))
})

test('tile workers sample the same roadbeds as the wheels',()=>{
  const {data,levels,relief}=roads.land
  assert.ok(levels?.data instanceof Int16Array)
  const copy=new Heights(data,structuredClone(levels))
  for(const [i,j] of levels.cells){
    const x=i*32+13.6,z=j*32+7.4
    assert.equal(copy.at(x,z),roads.land.at(x,z))
    assert.equal(copy.relief?.uneven(x,z,true),relief?.uneven(x,z,true))
    assert.equal(copy.relief?.steep(x,z),relief?.steep(x,z))
  }
})

test('the paint follows smooth asphalt on both carriageways of Radnička',()=>{
  const y=asphaltSampler(roads.land)
  for(const id of [245452568,1184785076,677746698,917939159]){
    const r=roads.byId.get(id)!
    for(const s of r.segments)for(let j=0;j<=r.lanes;j++){
      const w=r.width/2-.18,o=j===0?-w:j===r.lanes?w:r.width*(j/r.lanes-.5)
      for(let d=1;d<s.length-1;d+=.25){
        const h=(t:number)=>y(s.a.x+s.dx*t-s.dz*o,s.a.z+s.dz*t+s.dx*o)
        const wave=Math.abs(h(d)-(h(d-1)+h(d+1))/2)
        assert.ok(wave<.035,`${id}.${s.i} line ${j} at ${d} m deviates by ${wave} m`)
      }
    }
  }
})

test('waves along kerbs, lane markings and wheel paths stay within two centimetres',()=>{
  const y=asphaltSampler(roads.land)
  const failures:string[]=[]
  // Repeat the original metre survey and then shift the chord in much
  // smaller steps along and across the lanes to catch narrow crests.
  for(const stride of [1,4]){
    const heights=new Float64Array(2*stride+1)
    for(const r of roads.roads)for(const s of r.segments)if(!s.elevated){
      const n=Math.ceil(s.length*stride),w=r.width/2-.18
      const lines=r.lanes*stride
      let worst=0
      for(let j=0;j<=lines;j++){
        const o=j===0?-w:j===lines?w:r.width*(j/lines-.5)
        for(let i=0;i<=n;i++){
          const d=i/n*s.length,x=s.a.x+d*s.dx-o*s.dz,z=s.a.z+d*s.dz+o*s.dx
          const h=y(x,z)
          heights[i%heights.length]=h
          if(i<2*stride)continue
          const wave=Math.abs((h+heights[(i-2*stride)%heights.length])/2-heights[(i-stride)%heights.length])
          if(wave>worst&&onMap(x,z,2))worst=wave
        }
      }
      if(worst>.02)failures.push(`${r.id}.${s.i} ${r.name} ${(worst*100).toFixed(2)} cm`)
    }
  }
  assert.deepEqual(failures,[])
})
