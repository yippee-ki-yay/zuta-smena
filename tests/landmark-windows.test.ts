import { test } from 'node:test'
import assert from 'node:assert/strict'
import { windowLayout } from '../src/landmarks/windows'

function street(n:number,w=1.49,offset=0){
  const pos:number[]=[],norm:number[]=[],tris:number[]=[]
  for(let j=0;j<n;j++){
    const x=offset+j*3.14
    for(const [u,y]of [[0,0],[w,0],[w,2.33],[0,2.33]]){
      pos.push(x+u,4.08+y,5.73)
      norm.push(0,0,127)
    }
    tris.push(...[0,1,2,0,2,3].map(i=>i+4*j))
  }
  return windowLayout(Float32Array.from(pos),Int8Array.from(norm),Uint16Array.from(tris))
}

test('Each room has one lighting state for the entire pane, even at a facade cell boundary',()=>{
  const data=street(128)
  const seeds=new Set<number>()
  for(let j=0;j<128;j++){
    const b=16*j
    for(let k=0;k<4;k++){
      assert.equal(data[b+k*4+2],data[b+2])
      assert.equal(data[b+k*4+3],data[b+3])
      assert.equal(data[b+k*4],k===1||k===2?255:0)
      assert.equal(data[b+k*4+1],k>1?255:0)
    }
    assert.ok(data[b+2]>0)
    seeds.add(data[b+2])
  }
  assert.ok(seeds.size>80)
  assert.deepEqual(data,street(128))
})
test('A wide glass curtain and a skylight fall back to the continuous material',()=>{
  assert.deepEqual(street(2,14.5),new Uint8Array(32))
  const pos=Float32Array.of(0,0,0,1,0,0,1,0,1)
  assert.deepEqual(windowLayout(pos,Int8Array.of(0,127,0,0,127,0,0,127,0),Uint32Array.of(0,1,2)),new Uint8Array(12))
})
test('The frames of a long subdivided pane share occupancy across connected quads',()=>{
  const p=[],n=[],t=[]
  for(let j=0;j<20;j++){
    for(let a=0;a<2;a++){p.push(j*.24,8+a*2,5);n.push(0,0,127)}
    if(j){const k=2*j;t.unshift(k,k+1,k-1,k,k-1,k-2)}
  }
  const data=windowLayout(Float32Array.from(p),Int8Array.from(n),Uint32Array.from(t))
  assert.ok(data[2])
  assert.equal(new Set(data.filter((_,i)=>i%4===2)).size,1)
})
