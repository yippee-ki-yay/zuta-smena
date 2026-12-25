import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

/** Colour, roughness, metalness, and how brightly it glows by itself. */
export type Look=readonly [number,number,number,number?]
export const looks={
  chrome:[0xe9edf0,.1,1],steel:[0x9aa1a6,.36,.9],gold:[0xe5a72c,.2,1],black:[0x101113,.34,.25],matt:[0x17181a,.85,.05],
  carbon:[0x1b1d20,.24,.45],red:[0xc01418,.35,.1],white:[0xf1efe6,.6,0],yellow:[0xffc21c,.5,0]
} satisfies Record<string,Look>

// Every part from the shop shares this one material. Colour, roughness and
// metal are baked into the vertices, so a whole rim or a wing is one draw
// and the shader is compiled once, whatever is bought later.
const shared=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
shared.customProgramCacheKey=()=>'garage part'
shared.onBeforeCompile=p=>{
  p.vertexShader='attribute vec3 finish;\nvarying vec3 vFinish;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=finish;')
  p.fragmentShader='varying vec3 vFinish;\n'+p.fragmentShader
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vFinish.x;')
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=vFinish.y;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;')
}
/** The next car's parts still need it. */
export const isShared=(mat:T.Material)=>mat===shared
export type PartMesh=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
const colour=new T.Color()

/** Collects shapes in car coordinates and melts them into one mesh. */
export class Forge{
  private pieces:T.BufferGeometry[]=[]
  add(geo:T.BufferGeometry,look:Look,place?:(g:T.BufferGeometry)=>unknown){
    place?.(geo)
    const n=geo.attributes.position.count,c=new Float32Array(n*3),f=new Float32Array(n*3)
    colour.set(look[0])
    for(let i=0;i<n;i++){colour.toArray(c,i*3);f[i*3]=look[1];f[i*3+1]=look[2];f[i*3+2]=look[3]??0}
    geo.setAttribute('color',new T.BufferAttribute(c,3))
    geo.setAttribute('finish',new T.BufferAttribute(f,3))
    geo.deleteAttribute('uv')
    if(!geo.index)geo.setIndex(Array.from({length:n},(_,i)=>i))
    this.pieces.push(geo)
    return this
  }
  box(w:number,h:number,d:number,x:number,y:number,z:number,look:Look,turn=[0,0,0],cuts=1){
    return this.add(new T.BoxGeometry(w,h,d,cuts),look,g=>g.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(x,y,z))
  }
  ball(rx:number,ry:number,rz:number,x:number,y:number,z:number,look:Look,detail=14){
    return this.add(new T.SphereGeometry(1,detail,Math.ceil(detail*.7)),look,g=>g.scale(rx,ry,rz).translate(x,y,z))
  }
  /** A rod or a cone between two points. */
  rod(a:readonly number[],b:readonly number[],r:number,look:Look,r2=r,sides=14){
    const from=new T.Vector3(...a as [number,number,number]),to=new T.Vector3(...b as [number,number,number]),d=to.clone().sub(from)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())
    return this.add(new T.CylinderGeometry(r2,r,d.length(),sides),look,g=>g.applyQuaternion(q).translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2))
  }
  /** A bent pipe through these points. */
  pipe(points:readonly (readonly number[])[],r:number,look:Look,steps=40){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p as [number,number,number])),false,'catmullrom',.18)
    return this.add(new T.TubeGeometry(path,steps,r,10),look)
  }
  /** Spun around the car's x axis, as a wheel is. Pairs of radius and x. */
  spin(profile:readonly (readonly [number,number])[],look:Look,sides=48){
    return this.add(new T.LatheGeometry(profile.map(([r,x])=>new T.Vector2(r,x)),sides),look,g=>g.rotateZ(-Math.PI/2))
  }
  /** A flat outline in z and y, pulled out along x and centred on it. */
  slab(outline:readonly (readonly [number,number])[],width:number,x:number,look:Look,steps=1){
    const shape=new T.Shape(outline.map(([z,y])=>new T.Vector2(-z,y)))
    return this.add(new T.ExtrudeGeometry(shape,{depth:width,steps,bevelEnabled:false}),look,g=>g.translate(0,0,-width/2).rotateY(Math.PI/2).translate(x,0,0))
  }
  mesh(name:string,shadow=true):PartMesh{
    const merged=mergeGeometries(this.pieces)
    if(!merged)throw new Error('Cannot build '+name)
    for(const p of this.pieces)p.dispose()
    this.pieces=[]
    merged.computeBoundingSphere()
    const mesh=new T.Mesh(merged,shared)
    mesh.name=name
    mesh.castShadow=shadow;mesh.receiveShadow=true
    return mesh
  }
}

const vertexShader='varying vec2 vUv;\nvoid main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
/** Light thrown on the road under and around the car, added over it. */
export function wash(name:string,width:number,length:number,body:string,uniforms:Record<string,{value:number}>){
  const mat=new T.ShaderMaterial({vertexShader,uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-24,
    fragmentShader:`varying vec2 vUv;\n${Object.keys(uniforms).map(k=>'uniform float '+k+';').join('\n')}
    void main(){vec2 m=vUv*vec2(${(width/2).toFixed(3)},${(length/2).toFixed(3)});vec3 light=vec3(0.);${body}
      gl_FragColor=vec4(light,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`})
  const mesh=new T.Mesh(new T.PlaneGeometry(width,length).rotateX(-Math.PI/2),mat)
  mesh.name=name;mesh.renderOrder=4
  return mesh
}
