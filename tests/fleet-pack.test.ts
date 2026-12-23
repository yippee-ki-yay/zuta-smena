import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {gunzipSync,gzipSync} from 'node:zlib'
import {decodeFleet,encodeFleet} from '../src/fleet-pack'

test('Patch vehicle transport preserves every model and LOD and cuts the network payload by at least half',()=>{
  const source=readFileSync('public/fleet/vehicles.bin.gz')
  const original=gunzipSync(source)
  const packed=gzipSync(encodeFleet(original),{level:9})
  assert.ok(packed.length<source.length*.5)
  assert.ok(original.equals(decodeFleet(gunzipSync(packed))))
  assert.equal(decodeFleet(original),original)
})

function sample(){
  const count=260,vertices=count*18
  const bytes=Buffer.alloc(8+vertices+12)
  bytes.writeUInt32LE(count)
  bytes.writeUInt32LE(6,4)
  for(let i=0;i<vertices;i++)bytes[i+8]=(i*89+Math.floor(i/18))&255
  const indices=[259,0,256,255,1,253]
  indices.forEach((index,i)=>bytes.writeUInt16LE(index,8+vertices+i*2))
  return bytes
}

test('both byte planes wrap independently and restart at the next model',()=>{
  const raw=Buffer.concat([sample(),sample()])
  const data=encodeFleet(raw,2)
  const unaligned=Buffer.concat([Buffer.alloc(1),data]).subarray(1)
  assert.ok(raw.equals(decodeFleet(unaligned,2)))
})

test('both source and Patch formats reject bad dimensions, indices, truncation and extra data',()=>{
  const raw=sample(),delta=encodeFleet(raw,1)
  for(const data of [raw,delta]){
    const offset=data.length-raw.length
    for(const end of [offset+7,data.length-1])
      assert.throws(()=>decodeFleet(data.subarray(0,end),1),/fleet/)
    assert.throws(()=>decodeFleet(Buffer.concat([data,Buffer.alloc(1)]),1),/fleet/)
    assert.throws(()=>decodeFleet(data,2),/fleet header/)
    for(const [pos,value] of [[0,0],[0,65537],[4,4],[4,0xffffffff]]){
      const bad=Buffer.from(data)
      bad.writeUInt32LE(value,offset+pos)
      assert.throws(()=>decodeFleet(bad,1),/fleet dimensions/)
    }
    const index=Buffer.from(data)
    index[offset+8+260*18]=255
    assert.throws(()=>decodeFleet(index,1),/fleet index/)
  }
  delta[3]++
  assert.throws(()=>decodeFleet(delta,1),/fleet/)
})
