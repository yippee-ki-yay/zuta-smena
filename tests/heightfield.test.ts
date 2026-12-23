import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {gunzipSync,gzipSync} from 'node:zlib'
import {GRID,W,ZMAX,ZMIN} from '../src/geo'
import {encodeHeightfield,decodeHeightfield} from '../src/heightfield'

test('delta compression preserves all city heights and removes at least 40% of the terrain download',()=>{
  const source=readFileSync('public/map/terrain.bin')
  const cells=W*(1+(ZMAX-ZMIN)/GRID)
  const grid=decodeHeightfield(gunzipSync(source),cells)
  const compressed=gzipSync(encodeHeightfield(grid),{level:9})
  assert.equal(grid.length,cells)
  assert.ok(compressed.byteLength<.6*source.length)
  assert.deepEqual(decodeHeightfield(gunzipSync(compressed),cells),grid)
})
test('height deltas wrap at 16 bits and malformed or truncated planes are rejected',()=>{
  const sample=new Uint16Array([0,65535,1,0,34567,999,65535,65535,0])
  const data=encodeHeightfield(sample)
  assert.deepEqual(decodeHeightfield(data,sample.length),sample)
  assert.throws(()=>decodeHeightfield(data.slice(0,-1),sample.length),/terrain/)
  data[1]^=1
  assert.throws(()=>decodeHeightfield(data,sample.length),/terrain/)
})
