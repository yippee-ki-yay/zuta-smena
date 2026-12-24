import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Group,Mesh,MeshBasicMaterial} from 'three'
import {Builder} from '../src/mesh'
import {apartmentDetails,type ApartmentFace} from '../src/apartment-details'
import {ApartmentLayer} from '../src/apartment-layer'
import {balconyUse,dressBalcony} from '../src/balcony'

const dubrovacka:ApartmentFace={x:64.4,z:-1585.1,u:.6,v:-.8,len:12.51,angle:Math.atan2(-.8,.6),
  floor:78,story:3.11,floors:7,style:7,phase:12,start:23,repeats:4/3,stone:0xdddccc,tint:0xffffff,gaps:[]}
function model(changes:Partial<ApartmentFace>={}){
  const s={...dubrovacka,...changes}
  const m=new Builder()
  apartmentDetails(m,s)
  const points=[]
  for(let i=0;i<m.pos.length;i+=3){
    const x=m.pos[i]-s.x,z=m.pos[i+2]-s.z
    points.push({x:x*s.u+z*s.v,y:m.pos[i+1]-s.floor,out:x*s.v-z*s.u})
  }
  return points
}

test('the apartment window grid follows the half-sheet offset and the complete bays on a fractional wall',()=>{
  const fans=(phase:number)=>model({phase}).filter(p=>p.out>.418&&p.y<3.11)
  const lower=fans(12)
  assert.ok(lower.some(p=>p.x>2&&p.x<2.6))
  assert.ok(lower.some(p=>p.x>11&&p.x<12))
  assert.equal(fans(12.5).length,0)
  assert.ok(model({phase:12.5}).some(p=>p.out>.418&&p.y>3.11&&p.y<6.22))
})

test('apartment fittings stay inside the face and clear doors and shops on the ground floor',()=>{
  for(const style of [0,1,2,3,4,5,6,7,11])for(const phase of [2,2.5]){
    const points=model({style,phase,gaps:[[1.3,5.4],[6,11]]})
    assert.ok(points.some(p=>p.out>.2))
    for(const {x,y,out} of points){
      assert.ok(x>=0&&x<=dubrovacka.len&&out>=-1e-6&&out<.72&&y>0&&y<22)
      if(y<3.11)assert.ok(x<=1.3||x>=5.4&&x<=6||x>=11)
    }
    assert.equal(model({style,phase,floors:1,gaps:[[0,13]]}).length,0)
  }
  assert.equal(model({style:8}).length,0)
  assert.equal(model({story:1}).length,0)
})

test('close details are reused, evicted and rebuilt with the block material',()=>{
  const root=new Group(),mat=new MeshBasicMaterial()
  const layer=new ApartmentLayer([dubrovacka],root,mat)
  const drive=(d:number)=>layer.update(dubrovacka.x+d*dubrovacka.v,dubrovacka.z-d*dubrovacka.u)
  drive(65)
  assert.equal(root.children.length,0)
  drive(6)
  const mesh=root.children[0] as Mesh
  assert.equal(mesh.material,mat)
  let disposed=false
  mesh.geometry.addEventListener('dispose',()=>{disposed=true})
  drive(49)
  assert.equal(root.children[0],mesh)
  drive(67)
  assert.ok(disposed)
  assert.equal(root.children.length,0)
  drive(10)
  assert.notEqual(root.children[0],mesh)
  assert.deepEqual((root.children[0] as Mesh).geometry.index!.array,mesh.geometry.index!.array)
  drive(75)
  mat.dispose()
})

test('adjacent balconies have different uses and laundry stays above street level',()=>{
  const kinds=new Set<string>()
  for(let seed=0;seed<64;seed++)for(let column=0;column<4;column++){
    const ground=balconyUse(seed,0,column)
    assert.ok(ground!=='laundry'&&ground!=='towel')
    for(let level=1;level<=3;level++){
      const use=balconyUse(seed,level,column)
      assert.notEqual(use,balconyUse(seed,level-1,column))
      assert.notEqual(use,balconyUse(seed,level,column+1))
      kinds.add(use)
    }
  }
  assert.deepEqual(kinds,new Set(['laundry','towel','flowers','garden','bare']))
})

test('the same balcony loads identical clothing and plants and fits within a narrow loggia',()=>{
  const s={x:0,z:0,angle:0,u:1,v:0,len:3}
  for(let seed=0;seed<40;seed++){
    const render=()=>{
      const m=new Builder()
      dressBalcony(m,s,.6,2.4,.9,1.27,.64,seed,1)
      return m.finish()
    }
    const mesh=render()
    assert.deepEqual(mesh,render())
    assert.equal(mesh.pos.length===0,balconyUse(seed,1)==='bare')
    for(let i=0;i<mesh.pos.length;i+=3){
      const [x,y,z]=mesh.pos.subarray(i,i+3)
      assert.ok(x>=.6&&x<=2.4&&y>0&&y<2.32&&z<=0&&z>-.72)
    }
  }
})

test('matching window grids vary roller positions and finishes by home',()=>{
  const drops=new Set<number>(),colors=new Set<string>()
  for(let start=0;start<24;start++){
    const m=new Builder()
    apartmentDetails(m,{...dubrovacka,start,floors:1})
    for(let i=0;i<m.size;i++){
      const x=m.pos[i*3]-dubrovacka.x,z=m.pos[i*3+2]-dubrovacka.z
      if(Math.abs(x*dubrovacka.v-z*dubrovacka.u-.111)>.0001)continue
      drops.add(Math.round((m.pos[i*3+1]-dubrovacka.floor)*100))
      colors.add(m.col.slice(i*3,i*3+3).join(','))
    }
  }
  assert.ok(drops.size>=7)
  assert.ok(colors.size>=4)
})
