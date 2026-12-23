import * as T from 'three'
import {V} from './passenger-rig'
import {Fabric} from '../people/model'
import {outfitMaterial} from '../people/surfaces'

function shadowDisc(){
  const geo=new T.BufferGeometry()
  const vertices=[0,0,0],colors=[.014,.012,.01,.487],triangles:number[]=[]
  const n=20
  for(let j=1;j<=4;j++){
    const radius=j/4
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n
      vertices.push(.43*radius*Math.sin(a),0,.38*radius*Math.cos(a))
      colors.push(.014,.012,.01,.41*(1-radius**2)**3)
      const p=1+(j-1)*n+i,q=1+(j-1)*n+(i+1)%n
      if(j===1)triangles.push(0,p,q)
      else triangles.push(p-n,p,q,p-n,q,q-n)
    }
  }
  geo.setIndex(triangles)
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const mesh=new T.Mesh(geo,material)
  mesh.name='Passenger contact shadow'
  return mesh
}

function webbing(){
  const geo=new T.BufferGeometry()
  const vertices:number[]=[],indices:number[]=[]
  const knots=[
    [.625,1.069,.416],[.548,1.023,.233],[.49,.991,.089],
    [.427,.933,.036],[.341,.843,.012],[.233,.687,.017],
    [.147,.621,.035],[.099,.496,.144],[.144,.61,.037],
    [.236,.626,-.024],[.396,.629,-.021],[.519,.601,.036],[.584,.445,.196],
  ].map(([x,y,z])=>new V(x,y,z))
  for(let i=0;i<knots.length;i++){
    const p=knots[i]
    const lateral=i<7?new V(-.013,.012,-.003):new V(0,.017,-.004)
    vertices.push(...p.clone().add(lateral).toArray(),...p.clone().sub(lateral).toArray())
    const k=i*2
    if(i>0)indices.push(k-2,k,k+1,k-2,k+1,k-1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,outfitMaterial(geo,Fabric.Backpack,{color:0x26242b,side:T.DoubleSide}))
  mesh.name='Passenger seat belt'
  mesh.receiveShadow=true
  return mesh
}
export class PassengerDetail{
  shadow=shadowDisc()
  belt=webbing()
  dispose(){
    for(const m of [this.shadow,this.belt]){
      m.geometry.dispose()
      m.material.dispose()
      m.removeFromParent()
    }
  }
}

