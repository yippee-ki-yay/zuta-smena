import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Builder,UV01} from '../src/mesh'
import {CityLighting} from '../src/lighting'
import type {City} from '../src/city'
import {postal,frontage} from '../src/shopfronts'
import {lobby,streetWindows} from '../src/frontage-trim'
import {canopy,cutFront,insetDepth,recess,shopFrame,shopInterior,shopLight,type Bay} from '../src/shop-display'

const face={x:0,z:0,u:1,v:0,len:13,angle:0}
const rect=(x:number,z:number,w:number,d:number)=>[{x,z},{x:x+w,z},{x:x+w,z:z+d},{x,z:z+d}]
const ground=rect(0,0,13,6)
const bay:Bay={left:1,right:8,bottom:0,top:3.28,lintel:2.62,depth:0,category:0,code:17,name:'Pekara',seed:342}

test('recesses fit the exterior and courtyard walls, or retain a flush panel',()=>{
  assert.ok(recess(face,bay,[ground],6)>.8)
  assert.equal(recess(face,bay,[ground,rect(3,.11,2.8,3)],6),0)
  assert.equal(recess(face,bay,[rect(0,0,13,.18)],6),0)
  assert.equal(recess(face,bay,[ground,rect(2,.17,.21,.12)],6),0)
  assert.equal(insetDepth(face,2,3,[ground,rect(2.11,.48,.13,.13)],.67),.48-.035)
  assert.ok(recess(face,bay,[rect(0,0,13,.47)],6)<=.47)
  assert.equal(recess(face,bay,[ground],2.6),0)
  assert.equal(recess(face,{...bay,right:2.7},[ground],6),0)
})

// Traverse the undetailed shell from pavement height. Even after the trim
// batch is hidden, every beam through an opening must reach a shop surface.
function covered(b:Builder,x:number,y:number,slope:number){
  const p=b.pos
  for(let i=0;i<b.indices.length;i+=3){
    const a=b.indices[i]*3,q=b.indices[i+1]*3,r=b.indices[i+2]*3
    const ax=p[a]+slope*p[a+2],ay=p[a+1]
    const bx=p[q]+slope*p[q+2]-ax,by=p[q+1]-ay
    const cx=p[r]+slope*p[r+2]-ax,cy=p[r+1]-ay
    const det=bx*cy-cx*by
    if(Math.abs(det)<1e-9)continue
    const u=((x-ax)*cy-(y-ay)*cx)/det,v=(bx*(y-ay)-by*(x-ax))/det
    if(u>=-1e-8&&v>=-1e-8&&u+v<1.00000001)return true
  }
  return false
}
test('all photo panels and fittings stay inside their bay and close a cut wall at oblique angles',()=>{
  for(let code=17;code<=55;code++)for(const width of [2.35,6.1,10.5]){
    if(code>24&&code<32)continue
    const b={...bay,code,right:1+width}
    b.depth=recess(face,b,[ground],6)
    assert.ok(b.depth>0)
    const shell=new Builder(),trim=new Builder()
    cutFront(shell,face,[b],{base:0,top:6,bottom1:-.38,bottom2:-.47,color:0xffffff,trim:0x6d6651,tags:2,uv:UV01,ao:.7})
    shopInterior(shell,trim,face,b,0x495458,code===32?{board:UV01,number:()=>UV01}:undefined)
    const fittings=trim.pos.length
    shopFrame(trim,face,b,0x444444,0x262626)
    for(let i=0;i<trim.pos.length;i+=3){
      const [x,y,z]=trim.pos.slice(i,i+3)
      const projection=i<fittings?.19:y<b.lintel-.18?.235:code===46?.705:.346
      assert(x>=b.left-1e-6&&x<=b.right+1e-6&&y>-.1&&y<b.top+.1&&z>=-projection&&z<=b.depth+.001,'Out of bounds on panel '+code)
    }
    assert(shell.uv.every(Number.isFinite)&&trim.uv.every(Number.isFinite))
    for(const yaw of [-1.35,0,1.35])for(let j=0;j<15;j++){
      const x=b.left+width*(j+.37)/15
      for(const y of [.27,1.49,2.42,3.08]){
        assert(covered(shell,x,y,yaw),'Open shell on panel '+code)
      }
    }
  }
})
test('canvas stays clear of low shop doors and postal counters are distinct from travel and bank branches',()=>{
  const trim=new Builder()
  canopy(trim,face,{...bay,lintel:2.14},0x693132)
  for(let i=1;i<trim.pos.length;i+=3)assert(trim.pos[i]>1.97)
  assert.equal(postal('11125 Beograd 51','post_office'),true)
  assert.equal(postal('Poštanska štedionica','bank'),false)
  assert.notEqual(frontage(8,'11125 Beograd 51','post_office'),frontage(8,'Kon Tiki','travel_agency'))
})
test('a window illuminates the pavement in front and never enters the local lamp list',()=>{
  const lighting=new CityLighting({value:1})
  const light=shopLight(face,{...bay,bottom:91})
  const city={tiles:new Map([[0,{lamps:[],shopLights:[light]}]])} as unknown as City
  lighting.update({x:0,y:91,z:0},city,950)
  assert.equal(lighting.local.length,0)
  const {lampOrigin,lampLight}=lighting.uniforms
  const {data,width}=lampLight.value.image
  function red(x:number,z:number){
    const u=Math.floor((x-lampOrigin.value.x)*width/640)
    const v=Math.floor((z-lampOrigin.value.y)*width/640)
    return data[(v*width+u)*4]
  }
  assert(red(light.x,-1.7)>red(light.x,-4))
  assert.equal(red(light.x,2.1),0)
  assert.equal(red(12,-1.7),0)
})

test('a lobby has a permanent recessed back, a rain hood and no open seams after trim culling',()=>{
  const shell=new Builder(),trim=new Builder()
  const door={left:5,right:6.2,bottom:0,lintel:2.4,depth:.67}
  cutFront(shell,face,[door],{base:0,top:6,bottom1:-.3,bottom2:-.25,color:0xffffff,trim:0x70684a,tags:9,uv:UV01,ao:.7})
  lobby(shell,trim,face,5,6.2,.04,2.4,.67,7,0x979797,3.6)
  const z=shell.tag.flatMap((k,i)=>k===63?[shell.pos[3*i+2]]:[])
  assert.deepEqual(z,[.67,.67,.67,.67])
  assert.ok(trim.pos.some((v,i)=>i%3===2&&v<-.76))
  for(const angle of [-2,0,2])for(let i=0;i<16;i++){
    assert.ok(covered(shell,5+1.2*i/16,1.6,angle))
  }
})

test('curtain wall trim leaves the ground floor glass clear at shops and entrances',()=>{
  const trim=new Builder()
  streetWindows(trim,face,8,1.6,0,3.6,3,[{left:1,right:6,lintel:2.8},{left:8,right:9.2,lintel:2.3}],0x777777)
  for(const x of [1.1,2,3.5,5,8.65])assert.equal(covered(trim,x,1.5,0),false)
  assert.ok(covered(trim,3.5,3.6*1.74,0))
  assert.ok(trim.pos.some((v,i)=>i%3===2&&v<-.12))
})

test('a downhill lobby below the first window row has a solid wall above its lintel',()=>{
  const shell=new Builder()
  const door={left:5,right:6.2,bottom:0,lintel:2.4,depth:.67}
  cutFront(shell,face,[door],{base:4,top:10,bottom1:-.4,bottom2:-.4,color:0xffffff,trim:0x70684a,tags:9,uv:UV01,ao:.7})
  assert.equal(covered(shell,5.5,1.5,0),false)
  for(const y of [2.41,3.5,4,5])assert.ok(covered(shell,5.5,y,0))
})
