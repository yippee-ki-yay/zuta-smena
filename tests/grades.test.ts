import test from 'node:test'
import assert from 'node:assert/strict'
import {architecture} from '../src/architecture'
import {foundation,threshold} from '../src/foundation'
import {CURB,decode,mix,rings,type RawBuilding} from '../src/geo'
import {asphaltAt} from '../src/ground-grid'
import {Builder} from '../src/mesh'
import {paintLanes} from '../src/pavement'
import {raw,roads} from './roads'

test('the window rows on Brankova clear the uphill pavement and the foundation reaches downhill',()=>{
  // Low detail draws the same window sheets without painting any signs.
  const canvas=globalThis.OffscreenCanvas
  globalThis.OffscreenCanvas=class {getContext(){}transferToImageBitmap(){}} as unknown as typeof OffscreenCanvas
  try{
    const block=(raw('map/b/-1_-2') as RawBuilding[]).find(b=>b[0]===394732455)!
    const outline=decode(rings(block[5])[0],-512,-1024)
    const {shell}=architecture(-512,-1024,roads.land,[block],new Set(),true)
    const ground=outline.map(p=>roads.land.at(p.x,p.z)+CURB)
    assert.ok(Math.max(...ground)-Math.min(...ground)>4)
    const bottom=(kind:number)=>Math.min(...Array.from(shell.kind,(k,i)=>k===kind?shell.pos[i*3+1]:Infinity))
    assert.ok(bottom(15)<Math.min(...ground))
    const floor=bottom(shell.kind[0])
    assert.ok(Math.abs(floor-Math.max(...ground))<.01)
  }finally{globalThis.OffscreenCanvas=canvas}
})

test('wall sampling catches mid-wall relief and courtyards, preserving the datum of suspended parts',()=>{
  const outer=decode([0,0,120,0,120,100,0,100]),yard=decode([30,20,30,80,90,80,90,20])
  const land={at:(x:number,z:number)=>z===0?100-Math.abs(x-6):z===2?92:95}
  assert.deepEqual(foundation(land,[outer,yard]),{min:92,max:100})
  assert.deepEqual(foundation(land,[outer,yard],false),{min:94,max:95})
})

test('shop thresholds follow both ends and the back wall of each individual bay',()=>{
  const s={x:0,z:0,u:1,v:0,len:20,angle:0}
  const slope={at:(x:number,z:number)=>90+.1*x+.05*z}
  assert.ok(Math.abs(threshold(slope,s,0,8,1)-90.85-CURB)<1e-6)
  assert.ok(Math.abs(threshold(slope,s,8,16,1)-91.65-CURB)<1e-6)
})

test('adjacent asphalt meshes join on the banks of Brankova and the motorway',()=>{
  for(const [x,z] of [[-635,-576],[-3872,-759],[-5536,-1791],[-4035,-864],[-557,-544],[-2405,224],[-4032,-863]]){
    const y=asphaltAt(roads.land,x,z)
    const other=asphaltAt(roads.land,x-(x%32===0?.0001:0),z-(z%32===0?.0001:0))
    assert.ok(Math.abs(y-other)<.025,`seam at ${x}, ${z}`)
  }
})

test('lane lines and stop bars stay on the asphalt through hills and cuttings',()=>{
  const paint=new Builder()
  let checked=0
  paint.quad=(a,b,c,d,_col,kind,uv)=>{
    if(kind!==5||!uv)return
    for(const end of [b,c,d])for(const t of [.25,.5,.75]){
      const x=mix(a[0],end[0],t),z=mix(a[2],end[2],t),gap=mix(a[1],end[1],t)-asphaltAt(roads.land,x,z)
      assert.ok(gap>0&&gap<.08,`paint ${gap} m from road at ${x}, ${z}`)
      checked++
    }
  }
  for(const [x,z] of [[-840,1820],[-3455,2534],[-4057,-878],[-558,-535],[-2803,2084]])paintLanes(paint,roads,x,z,85)
  assert.ok(checked>10000)
})
