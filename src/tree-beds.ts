import * as T from 'three'
import {Builder,UP,type P} from './mesh'
import {geometry,type Palette} from './materials'
import {mix,random} from './geo'

// A handful of folded leaves on the bare earth of a pit and caught against
// its kerb. They share the draw call of the bed and follow its slope.
function fallenLeaves(b:Builder){
  const rng=random(754)
  const colors=[0x958044,0x847338,0xb28445,0x826043,0x99753c,0x897749,0x72652c]
  for(let i=0;i<14;i++){
    const t=rng()*6.283,r=(i%3?.5:.86)*mix(.7,1,rng()),y=i%3?.06:.02
    const yaw=rng()*6.28,w=.048+.039*rng(),color=colors[Math.floor(rng()*colors.length)]
    const p=(x:number,z:number,h:number):P=>[
      r*Math.cos(t)+(x*Math.cos(yaw)-z*Math.sin(yaw))*w,
      y+h*w,
      r*Math.sin(t)+(z*Math.cos(yaw)+x*Math.sin(yaw))*w
    ]
    const points=[p(0,-.7,0),p(-.97,.22,.16),p(-.17,1.16,.24),p(.83,.49,.08)]
    const center=p(0,.06,.057)
    for(let j=0;j<points.length;j++)b.tri(center,points[j],points[(j+1)%points.length],color,0,UP)
  }
}

function instanced(name:string,b:Builder,material:T.Material){
  const mesh=new T.InstancedMesh(geometry(b.finish()),material,1020)
  mesh.name=name;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0
  return mesh
}

// Three groups of uneven, arching shoots, confined to grass around a trunk.
// The blade roots are buried to hide small terrain height differences.
export function groundPlants(mat:Palette){
  const b=new Builder(),rng=random(1147)
  for(let cluster=0;cluster<10;cluster++){
    const t=cluster*2.4,r=.34+rng()*.59,x=Math.cos(t)*r,z=Math.sin(t)*r
    const height=.082+.217*rng()
    for(let j=0;j<6;j++){
      const a=t+j*2.4,w=.011+rng()*.02,h=height*(.51+rng()*.65)
      const p=(side:number,bend:number,y:number):P=>[
        x+Math.cos(a)*w*side+Math.sin(a)*bend*h,y*h,
        z+Math.sin(a)*w*side-Math.cos(a)*bend*h
      ]
      const k=b.size,n:P=[Math.sin(a)*.69,.72,-Math.cos(a)*.69]
      const green=[0x61722e,0x79853d,0x728038,0x62713b][j%4]
      b.vert(p(-1,0,-.17),n,0,0,green,0,.31)
      b.vert(p(1,0,-.17),n,1,0,green,0,.27)
      b.vert(p(-.79,.25,.65),n,0,.7,green,0,.81)
      b.vert(p(.79,.25,.65),n,1,.7,green,0,.84)
      b.vert(p(0,.77,1),UP,.5,1,0x9da651,0)
      b.indices.push(k,k+2,k+3,k,k+3,k+1,k+2,k+4,k+3)
    }
  }
  return instanced('Street tree • grass tufts',b,mat.streets)
}

// A plain square cut in the paving of Novi Beograd: a flush concrete rim
// around trodden soil, without any ironwork.
export function soil(mat:Palette){
  const b=new Builder()
  const at=(i:number,r:number,y:number):P=>[i===0||i===3?-r:r,y,i<2?-r:r]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.quad(at(i,.74,-.1),at(i,.74,.036),at(j,.74,.036),at(j,.74,-.1),0x9a958a,2)
    b.quad(at(i,.74,.036),at(i,.64,.036),at(j,.64,.036),at(j,.74,.036),0xaaa598,2)
    b.tri([0,.052,0],at(j,.64,.02),at(i,.64,.02),0x54452f,0,UP)
  }
  return instanced('Novi Beograd • open soil around a street tree',b,mat.streets)
}

// The square bed of the old city: trodden earth with leaf litter inside a low
// stone kerb. No iron grate was seen in any recent picture of a street.
export function pit(mat:Palette){
  const b=new Builder()
  const at=(i:number,r:number,y:number):P=>[i===0||i===3?-r:r,y,i<2?-r:r]
  for(let i=0;i<4;i++){
    const j=(i+1)%4,edge=(r:number,y:number,v:number,h:number,color:number,ao:number)=>
      b.quad(at(i,r,y),at(i,v,h),at(j,v,h),at(j,r,y),color,2,[0,0,1.4,.12],ao)
    edge(.7,-.12,.7,.085,0x8a8478,.6)
    edge(.7,.085,.59,.085,0xa39c8e,1)
    edge(.59,.085,.585,.02,0x6f695e,.55)
    b.tri([0,.06,0],at(j,.585,.035),at(i,.585,.035),0x6b5a45,3,UP)
  }
  fallenLeaves(b)
  return instanced('Street tree • earth bed with a stone kerb',b,mat.streets)
}
