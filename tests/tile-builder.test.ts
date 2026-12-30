import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Builder,TileBuilder,transferBatch,UP} from '../src/mesh'

test('streamed tile buffers match the editable builder across pages and index widths',()=>{
  const reference=new Builder(),tile=new TileBuilder()
  const compare=()=>{
    assert.equal(tile.size,reference.size)
    const batch=tile.finish()
    assert.deepEqual(batch,reference.finish())
    const buffers=transferBatch(batch)
    assert.equal(new Set(buffers).size,6)
    for(const a of Object.values(batch))assert.equal(a.buffer.byteLength,a.byteLength)
    return batch
  }
  compare()
  for(const target of [1,8191,16383,65535]){
    for(const b of [reference,tile]){
      while(b.size<target){
        const i=b.size
        b.vert([i,-i,.01*i],UP,i/7,-i,0xeca060,i%251,.81)
        if(i>=2)b.indices.push(i-2,i-1,i)
      }
    }
    assert.ok(compare().index instanceof Uint16Array)
    for(const b of [reference,tile]){
      if(target===65535)b.vert([1,2,3],UP,1,0,0xffffff,0)
      else if(target===8191)b.quad([0,0,0],[1,2,0],[1,2,1],[0,0,1],0xe38126,3,[-1,2,3,4],.61)
      else b.tube([1,2,3],[4,9,0],.25,0xac843f,7,.12,9,.73)
    }
    compare()
  }
  assert.ok(compare().index instanceof Uint32Array)
  for(const b of [reference,tile]){
    b.box(10,-2,4,3,4,9,0xaefcf9,.51,9)
    b.tri([1,2,3],[4,5,8],[8,3,-1],0xff0044)
  }
  const {index}=compare()
  assert.equal(index.at(-1),tile.size-1)
})
