import * as T from 'three'
import {gunzipSync} from 'fflate'

// One WebGL2 array keeps the paint, vinyl, yarn, pores, metal, glass,
// lamp ribs and rain bead normal/roughness data in a single sampler.
const size=128, layers=8
const surface=new T.DataArrayTexture(null,size,size,layers)
surface.name='Vehicle finish · normal XY, roughness, cavity'
surface.wrapS=surface.wrapT=T.RepeatWrapping
surface.generateMipmaps=true
surface.minFilter=T.LinearMipmapLinearFilter
surface.magFilter=T.LinearFilter
surface.anisotropy=2
const tex={value:surface}
export const vehicleRain={value:0}
let loading:Promise<void>|undefined
async function read(){
  const response=await fetch(import.meta.env.BASE_URL+'yugo/surfaces.bin.gz')
  if(!response.ok)throw new Error('Missing vehicle surfaces')
  const raw=new Uint8Array(await response.arrayBuffer())
  const data=raw[0]===31&&raw[1]===139?gunzipSync(raw):raw
  if(data.length!==4*size*size*layers)throw new Error('Invalid vehicle surfaces')
  surface.image.data=data
  surface.needsUpdate=true
}
export function loadVehicleSurfaces(){return loading??=read()}

// Layer, tiles/metre, slope amplitude and roughness amplitude. Units in
// object space keep the map stationary through movement and articulation.
const profiles={
  lacquer:[0,3.4,.049,.36],
  vinyl:[1,6.3,.112,.43],
  rubber:[1,5.6,.081,.38],
  seat:[2,9.0,.165,.32],
  skin:[3,13.889,.119,.36],
  metal:[4,5,.061,.42],
  chrome:[4,4.6,.024,.23],
  glass:[5,1.8,.009,.086],
  prism:[6,6.25,.225,.19],
  frosted:[1,7.8,.05,.28],
  lens:[5,7.8,.004,.056]
} as const
type Grade=keyof typeof profiles
type Program=Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0]
type Options={
  wet?:boolean
  exposure?:string
  coord?:string
  // Material selectors that reuse a single draw call for mixed surfaces.
  selector?:string
  finish?:string
  // Names and values of anything else the snippets above read.
  declare?:string
  uniforms?:Record<string,T.IUniform>
}
const varying=`
  varying vec3 vAutoP, vAutoN;
`
const sampler=`
  uniform highp sampler2DArray uVehicleSurface;
  uniform vec4 uVehicleGrade;
  uniform float uVehicleRain;
  // Tri-planar mapping on the original local geometry. The paint follows
  // the door, wheels, wipers and morphing fingers without UV unwrapping.
  vec2 sampleCoat(vec3 p,vec3 weights,float layer,out vec3 slope){
    vec4 a=texture(uVehicleSurface,vec3(p.zy,layer));
    vec4 b=texture(uVehicleSurface,vec3(p.xz,layer));
    vec4 c=texture(uVehicleSurface,vec3(p.xy,layer));
    a.xy=(a.xy*2.-1.)*weights.x;
    b.xy=(b.xy*2.-1.)*weights.y;
    c.xy=(c.xy*2.-1.)*weights.z;
    slope=vec3(b.x+c.x,a.y+c.y,a.x+b.y);
    return a.ba*weights.x+b.ba*weights.y+c.ba*weights.z;
  }
  // Project the sampled object-space slope into the deformed view-space
  // tangent plane. This also handles mirrored hands and instanced cars.
  vec3 autoNormal(vec3 n,vec3 slope,vec3 eyeP){
    vec3 x=dFdx(eyeP),y=dFdy(eyeP);
    vec3 a=cross(y,n),b=cross(n,x);
    float det=dot(x,a);
    vec3 grad=dot(dFdx(vAutoP),slope)*a+dot(dFdy(vAutoP),slope)*b;
    grad*=sign(det)/max(1.e-10,abs(det));
    return normalize(n+grad*inversesqrt(1.+3.*dot(grad,grad)));
  }
`
export function vehicleLayer(kind:Grade){
  return 'vec4('+profiles[kind].map(x=>x.toFixed(4)).join(',')+')'
}

export function shadeVehicle(s:Program,kind:Grade,options:Options={}){
  s.uniforms.uVehicleSurface=tex
  s.uniforms.uVehicleGrade={value:new T.Vector4(...profiles[kind])}
  s.uniforms.uVehicleRain=vehicleRain
  Object.assign(s.uniforms,options.uniforms)
  s.vertexShader=varying+(options.declare??'')+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vAutoP=position;
    vAutoN=normal;
    ${options.coord??''}
  `)
  s.fragmentShader=varying+(options.declare??'')+sampler+s.fragmentShader
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec4 grade=${options.selector??'uVehicleGrade'};
      vec3 weights=abs(vAutoN);
      weights*=weights;weights*=weights;weights*=weights;
      weights/=max(.0001,weights.x+weights.y+weights.z);
      vec3 slope;
      vec2 coat=sampleCoat(vAutoP*grade.y,weights,grade.x,slope);
      float coatVariation=(coat.x-.5)*grade.w;
      slope*=grade.z;
      diffuseColor.rgb*=1.+(coat.y-.5)*min(.33,grade.z*1.8);
      float droplets=0.;
      ${options.wet?`
      if(uVehicleRain>.001){
        float rainAmount=uVehicleRain${options.exposure?'*('+options.exposure+')':''};
        vec3 bead;
        droplets=sampleCoat(vAutoP*5.38,weights,7.,bead).y*rainAmount;
        slope+=bead*(.28*rainAmount);
        coatVariation-=.21*droplets+.035*rainAmount;
      }`:''}
      roughnessFactor=clamp(roughnessFactor+coatVariation,.061,1.);
      normal=autoNormal(normal,slope,-vViewPosition);
      ${options.finish??''}
    `)
    .replace('#include <clearcoat_normal_fragment_maps>',`
      #include <clearcoat_normal_fragment_maps>
      #ifdef USE_CLEARCOAT
        clearcoatNormal=normal;
      #endif
    `)
    .replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoatRoughness=clamp(material.clearcoatRoughness+.59*coatVariation,.062,1.);
      #endif
    `)
}
/** Preserve any existing trim, glazing, emission or skin shader edits. */
export function coat<TMat extends T.MeshStandardMaterial>(mat:TMat,kind:Grade,options:Options={}):TMat{
  const base=mat.onBeforeCompile
  const key=[mat.customProgramCacheKey(),options.coord,!!options.wet,options.exposure,options.selector,options.finish,...options.declare?[options.declare]:[]].join('|')
  mat.customProgramCacheKey=()=>key
  mat.onBeforeCompile=(s,r)=>{
    base.call(mat,s,r)
    shadeVehicle(s,kind,options)
  }
  return mat
}

