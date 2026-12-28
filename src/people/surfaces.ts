import * as T from 'three'
import {clamp,random} from '../geo'
import {Fabric} from './model'

// The wardrobe is batched. Store four bytes per vertex instead of splitting
// a character into a separate draw call for each item or face detail.
const enum Layer {Skin,Hair,Knit,Twill,Leather,Brushed,Smooth,Count}
const codes=new Uint8Array(Fabric.Count*4)
function finish(layer:Layer,rough:number,metal:number,relief:number,...parts:Fabric[]){
  for(const id of parts)codes.set([layer,Math.round(255*rough),Math.round(255*metal),Math.round(255*relief)],id*4)
}
finish(Layer.Skin,.59,0,.18,Fabric.Skin,Fabric.Nose)
finish(Layer.Skin,.41,0,.13,Fabric.Lips)
finish(Layer.Hair,.48,0,.29,Fabric.Hair,Fabric.LongHair,Fabric.TiedHair,Fabric.Beard)
finish(Layer.Knit,.85,0,.32,Fabric.Top,Fabric.Sleeve,Fabric.Shirt,Fabric.Hoodie,Fabric.Hat,Fabric.Pattern,Fabric.ChestPatch,Fabric.Tag,Fabric.Scarf,Fabric.Fold,Fabric.Collar,Fabric.Tip,Fabric.Bobble)
finish(Layer.Twill,.82,0,.35,Fabric.Trousers,Fabric.Backpack,Fabric.Cuff,Fabric.Drape,Fabric.Lapel,Fabric.Tie,Fabric.Brim)
finish(Layer.Leather,.53,0,.31,Fabric.Bag,Fabric.Shoe,Fabric.Belt,Fabric.Boot)
finish(Layer.Leather,.85,0,.20,Fabric.Sole,Fabric.Band)
finish(Layer.Brushed,.33,.91,.16,Fabric.Zip,Fabric.Buckle,Fabric.Earrings)
finish(Layer.Smooth,.14,0,.01,Fabric.Lens,Fabric.Eyes,Fabric.Whites)
finish(Layer.Smooth,.34,.05,.04,Fabric.Phone,Fabric.Glasses)
finish(Layer.Smooth,.72,0,.05,Fabric.Shopper,Fabric.Cup,Fabric.Mouth)
finish(Layer.Smooth,.12,0,.01,Fabric.Screen)

export function outfitSurfaces(g:T.BufferGeometry,slot:Fabric|((i:number)=>Fabric)){
  const count=g.getAttribute('position').count
  const packed=new Uint8Array(count*4)
  for(let i=0;i<count;i++){
    const k=4*(typeof slot==='number'?slot:slot(i))
    for(let c=0;c<4;c++)packed[4*i+c]=codes[k+c]
  }
  g.setAttribute('garment',new T.Uint8BufferAttribute(packed,4))
}

// One shared array, generated once. RG stores the tangent-space normal, B
// roughness variation and A pigment variation. Each finish has independent
// repeat wrapping and a full mip chain, without atlas bleed at distance.
let shared:T.DataArrayTexture|undefined
function materialMaps(){
  if(shared)return shared
  const n=128,bytes=new Uint8Array(n*n*4*Layer.Count)
  const relief=new Float32Array(n*n),rng=random(706151)
  const fibres=Float32Array.from({length:n},()=>rng()-.5)
  const {sin,cos,PI}=Math,encode=(v:number)=>Math.round(clamp(v)*255)
  for(let layer=0;layer<Layer.Count;layer++){
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*2*PI/n,v=y*2*PI/n,t=rng()-.5
      let h=0
      if(layer===Layer.Skin)h=.37*t+.054*sin(9*u+v)*cos(7*v)-.19*Number(t<-.39)
      if(layer===Layer.Hair){
        const comb=x+1.59*sin(v)+.43*sin(3*v+.3*sin(u))
        const i=Math.floor(comb),f=comb-i
        const strand=fibres[(i+n)%n]*(1-f)+fibres[(i+n+1)%n]*f
        h=.62*strand+.11*sin(7*u+v+.83*sin(3*u))+.086*cos(5*u+.29*cos(v))+.116*t
      }
      if(layer===Layer.Knit)h=.19*sin(24*u+.83*sin(19*v))+.14*cos(32*v)+.21*t
      if(layer===Layer.Twill)h=.18*cos(26*(u-v))+.14*cos(32*u)*sin(32*v)+.26*t
      if(layer===Layer.Leather)h=.34*t+.17*cos(13*u+sin(6*v))*sin(11*v)+.08*sin(3*u-2*v)
      if(layer===Layer.Brushed)h=.07*t+.08*cos(35*v)+.12*cos(19*v+.17*sin(3*u))
      relief[y*n+x]=h
    }
    const at=(x:number,y:number)=>relief[((y+n)%n)*n+(x+n)%n]
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const j=4*((layer*n+y)*n+x),h=at(x,y)
      const u=at(x-1,y)-at(x+1,y),v=at(x,y-1)-at(x,y+1),scale=.5/Math.sqrt(1+u*u+v*v)
      bytes[j]=encode(.5+u*scale)
      bytes[j+1]=encode(.5+v*scale)
      bytes[j+2]=encode(.5-.85*h)
      bytes[j+3]=encode(.5+h*(layer===Layer.Hair?.96:layer===Layer.Skin?.24:.48))
    }
  }
  const map=shared=new T.DataArrayTexture(bytes,n,n,Layer.Count)
  map.name='Skin, hair, woven cloth, hide and fittings'
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

const clothingVaryings='varying vec3 garmentPoint,garmentNormal; varying vec4 garmentFinish;\n'
// Project in the neutral pose. A surface gradient in current view space
// follows shoulders, faces, fingers and fabric as the skeleton moves.
const detail=`
  float outfitLayer=floor(garmentFinish.x+.5);
  float skin=1.-step(.5,outfitLayer);
  float hair=1.-step(.5,abs(outfitLayer-1.));
  float fabric=step(1.5,outfitLayer)*step(outfitLayer,3.5);
  vec3 cut=garmentPoint*vec3(1.,1.-.72*hair,1.)*mix(12.,9.,fabric);
  if(hair>.5){
    // Locks sweep back from the temple and down behind the ear.
    float top=smoothstep(1.54,1.76,garmentPoint.y);
    cut.z+=.71*top+.046*sin(9.*cut.y+garmentPoint.x*22.);
    cut.x*=1.+.23*top;
  }
  vec3 dx=dFdx(garmentPoint),dy=dFdy(garmentPoint);
  vec3 w=pow2(garmentNormal);
  w=w*w/max(1e-8,dot(w,w));
  vec4 mx=texture(outfitMaps,vec3(cut.zy,outfitLayer));
  vec4 my=texture(outfitMaps,vec3(cut.xz,outfitLayer));
  vec4 mz=texture(outfitMaps,vec3(cut.xy,outfitLayer));
  vec2 ink=mx.ba*w.x+my.ba*w.y+mz.ba*w.z-.5;
  diffuseColor.rgb*=1.+ink.y*(.57+.17*hair);
  if(skin>.5&&garmentPoint.y>1.5){
    vec2 cheek=(vec2(abs(garmentPoint.x),garmentPoint.y)-vec2(.046,1.598))*vec2(38.,45.);
    diffuseColor.rgb*=1.+vec3(.095,-.085,-.049)*exp(-dot(cheek,cheek));
  }
  float dampCloth=garmentRain*(.94*fabric+.64*hair);
  diffuseColor.rgb*=1.-.21*dampCloth;
  float roughnessFactor=clamp(garmentFinish.y+.26*ink.x-.13*dampCloth,.09,1.);
  float metalnessFactor=garmentFinish.z;
`
const normal=`
  vec2 gx=(mx.rg*2.-1.)*w.x,gy=(my.rg*2.-1.)*w.y,gz=(mz.rg*2.-1.)*w.z;
  vec3 relief=vec3(gy.x+gz.x,gx.y+gz.y,gx.x+gy.y)*garmentFinish.w;
  vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
  vec3 a=cross(vy,normal),b=cross(normal,vx);
  float det=dot(vx,a);
  vec3 clothGradient=dot(relief,dx)*a+dot(relief,dy)*b;
  clothGradient*=sign(det)/max(1e-10,abs(det));
  normal=normalize(normal+clothGradient*min(1.,.42*inversesqrt(max(1e-8,dot(clothGradient,clothGradient)))));
`
// Approximate the softer terminator on skin without a separate blur pass.
// The wrapped lobe integrates to the same energy as the underlying Lambert.
const skinResponse=`
  #include <lights_physical_pars_fragment>
  void skinLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
    const in vec3 v,const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight lit){
    RE_Direct_Physical(light,p,n,v,coat,m,lit);
    if(garmentFinish.x<.5){
      float d=dot(n,light.direction);
      float delta=max(0.,d+.36)/pow2(1.36)-max(0.,d);
      lit.directDiffuse+=BRDF_Lambert(m.diffuseColor)*light.color*vec3(.51,.26,.18)*delta;
    }
  }
  #undef RE_Direct
  #define RE_Direct skinLight
`
export function shadeOutfit(shader:T.WebGLProgramParametersWithUniforms,rain={value:0}){
  shader.uniforms.outfitMaps={value:materialMaps()}
  shader.uniforms.garmentRain=rain
  shader.vertexShader='attribute vec4 garment;\n'+clothingVaryings+shader.vertexShader
    .replace('#include <uv_vertex>',`
      #include <uv_vertex>
      garmentPoint=position;
      garmentNormal=normal;
      garmentFinish=garment*vec4(1.,1./255.,1./255.,1./255.);
    `)
  shader.fragmentShader='uniform highp sampler2DArray outfitMaps; uniform float garmentRain;\n'+clothingVaryings+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',detail)
    .replace('#include <lights_physical_pars_fragment>',skinResponse)
    .replace('#include <metalnessmap_fragment>','')
    .replace('#include <normal_fragment_maps>',normal)
    .replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      material.specularColor*=1.-.36*skin-.51*fabric;
    `)
}

export function outfitMaterial(g:T.BufferGeometry,slot:Fabric|((i:number)=>Fabric),params:T.MeshStandardMaterialParameters,rain?:T.IUniform<number>){
  outfitSurfaces(g,slot)
  const mat=new T.MeshStandardMaterial(params)
  mat.customProgramCacheKey=()=>'passengerSurface'
  mat.userData.noSnow=true
  mat.onBeforeCompile=shader=>shadeOutfit(shader,rain)
  return mat
}
