import * as T from 'three'
import {Builder,UP,add,mul,sub,unit,type P} from './mesh'
import {geometry,type Palette} from './materials'
import {random} from './geo'

// A handful of folded plane-tree leaves caught against the rim. Build these
// into the bed so they share its draw call and follow the pavement grade.
export function fallenLeaves(b:Builder,square:boolean){
  const rng=random(square?754:142)
  const colors=[0x958044,0x847338,0xb28445,0x826043,0x99753c,0x897749,0x72652c]
  for(let i=0;i<(square?17:11);i++){
    const t=(i%3===0?1.24:4.23)+rng()*1.15
    const r=(square?.688/Math.max(Math.abs(Math.sin(t)),Math.abs(Math.cos(t))):.62)+rng()**2*.47
    const yaw=rng()*6.28,w=.048+.039*rng(),color=colors[Math.floor(rng()*colors.length)]
    const p=(x:number,z:number,y:number):P=>[
      r*Math.cos(t)+(x*Math.cos(yaw)-z*Math.sin(yaw))*w,
      .014+y*w,
      r*Math.sin(t)+(z*Math.cos(yaw)+x*Math.sin(yaw))*w
    ]
    const points=[p(0,-.7,0),p(-.97,.22,.16),p(-.37,.34,.05),p(-.17,1.16,.24),
      p(.26,.44,.13),p(.83,.49,.08),p(.45,-.42,0)]
    const center=p(0,.06,.057)
    for(let j=0;j<points.length;j++)b.tri(center,points[j],points[(j+1)%points.length],color,0,UP)
  }
}

function instanced(name:string,b:Builder,material:T.Material){
  const mesh=new T.InstancedMesh(geometry(b.finish()),material,1020)
  mesh.name=name;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0
  return mesh
}

// A quartered iron grate on downtown pavements. Use open slots and a soil
// inset so the openings remain dark even directly under the headlights.
export function grate(mat:Palette){
  const b=new Builder()
  const iron=0x484944,stone=0x98958b
  b.box(0,-.079,0,1.272,.176,1.272,0x382a1d,0,3,false,.56)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    const p=(u:number,d:number,y:number):P=>[Math.cos(a)*u-Math.sin(a)*d,y,Math.sin(a)*u+Math.cos(a)*d]
    const band=(r:number,y:number,v:number,z:number,color:number,kind:number)=>{
      b.quad(p(-r,r,y),p(r,r,y),p(v,v,z),p(-v,v,z),color,kind,[0,0,1.36,.15],y<0?.46:1)
    }
    band(.637,-.144,.637,.037,stone,2)
    band(.637,.037,.623,.049,0xb5afa4,2)
    band(.623,.049,.562,.049,0x99988d,2)
    band(.562,.049,.55,.027,0x615f54,2)
    band(.55,.035,.512,.035,iron,14)
    band(.36,.033,.343,.033,iron,14)
    band(.298,.032,.271,.032,iron,14)
    band(.271,.032,.271,.008,0x34352f,14)
    for(let j=-8;j<=8;j++){
      const u=.061*j
      const q=Math.max(Math.abs(u),.298),r=.016
      b.quad(p(u-r,.514,.031),p(u+r,.514,.031),p(u+r,q,.031),p(u-r,q,.031),j%4?iron:0x53544c,14)
    }
    b.quad(p(.281,.295,.034),p(.295,.281,.034),p(.551,.534,.034),p(.534,.551,.034),iron,14)
    for(let j=0;j<7;j++){
      const r=.185+.091*Math.sin(j*3.81+i),w=.022+.017*Math.cos(j)
      b.tri(p(-w,r,.011),p(w,r,.012),p(w-.031,r-.05,.021),j%2?0x705135:0x53422a,0,UP)
    }
  }
  fallenLeaves(b,true)
  return instanced('Street tree • square iron grating',b,mat.streets)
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

export function shrubs(foliage:T.Material){
  const b=new Builder(),rng=random(1821)
  for(let i=0;i<3;i++){
    const a=i*2.1+.37,r=.59+.25*rng()
    const root:P=[Math.cos(a)*r,0,Math.sin(a)*r]
    for(let j=0;j<8;j++){
      const t=j*2.4+i,c=Math.cos(t),s=Math.sin(t)
      const w=.33+.19*rng(),h=.72*w
      const center=add(root,[s*.118,.17+.14*rng(),-c*.118])
      const u:P=[c*w,0,s*w],v:P=[s*h*.58,h*.84,-c*h*.58]
      const k=b.size,color=[0xe6f3dd,0xb5d699,0xe7da9c][i]
      for(const [x,y] of [[0,0],[0,1],[1,1],[1,0]]){
        const p=add(add(center,mul(u,x*2-1)),mul(v,y*2-1))
        b.vert(p,unit(sub(p,root)),x,y,color,0,y?.94:.37)
      }
      b.indices.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  return instanced('Street tree • understory shrubs',b,foliage)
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
