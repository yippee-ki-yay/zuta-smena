import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {smoothNormals} from '../src/render/normals'

test('the arm skin gets exactly the normals Three would compute, pose after pose',()=>{
  const ours=new T.CylinderGeometry(.04,.06,.5,30,40),theirs=ours.clone()
  for(let pose=0;pose<5;pose++){
    for(const g of [ours,theirs]){
      const p=g.getAttribute('position')
      for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.013*Math.sin(i*1.7+pose))
    }
    // A collapsed triangle must stay finite too.
    for(const g of [ours,theirs])for(let k=0;k<3;k++)g.getAttribute('position').setXYZ(k,0,0,0)
    smoothNormals(ours);theirs.computeVertexNormals()
    assert.deepEqual(ours.getAttribute('normal').array,theirs.getAttribute('normal').array)
  }
})
test('a mesh without normals still receives them',()=>{
  const g=new T.PlaneGeometry(1,1,3,3).deleteAttribute('normal')
  smoothNormals(g)
  assert.equal(g.getAttribute('normal').count,16)
})
