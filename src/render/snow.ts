import type * as T from 'three'
import {snowCover} from '../winter/season'

type Program=T.WebGLProgramParametersWithUniforms

/** A shader that knows better how much snow stays on a surface sets `snowOpen`,
 * from 0 for none to 1 for a full layer, inside `#ifdef CITY_SNOW`. */
const header=`
#define CITY_SNOW
  uniform float snowCover;
  float snowOpen=1.;
  float snowHash(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float snowDrift(vec2 p){
    vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
    return mix(mix(snowHash(i),snowHash(i+vec2(1.,0.)),f.x),mix(snowHash(i+vec2(0.,1.)),snowHash(i+vec2(1.)),f.x),f.y);
  }
`
// Snow lies on whatever faces the sky, in the colour, roughness and normal the
// light is about to read. It needs no geometry, no texture and no extra draw.
const layer=(taxi:boolean)=>`
  if(snowCover>.001&&snowOpen>.001){
    vec3 snowUp=normalize(nonPerturbedNormal)*mat3(viewMatrix);
    if(snowUp.y>.3){
      vec3 snowAt=cameraPosition-vViewPosition*mat3(viewMatrix);
      float grain=.62*snowDrift(snowAt.xz*.83+snowAt.y*.4)+.38*snowDrift(snowAt.xz*3.7+17.);
      // Far away the patches are smaller than a pixel.
      grain=mix(grain,.5,smoothstep(40.,190.,length(vViewPosition)));
      float lies=smoothstep(.52,.86,snowUp.y+(grain-.5)*.34)*smoothstep(0.,.45,snowOpen*1.35-(1.-grain)*.7)*snowCover;
      ${taxi?`
      // The taxi is swept, and nothing falls inside it.
      vec3 inTaxi=(worldToTaxi*vec4(snowAt,1.)).xyz;
      if(abs(inTaxi.x)<1.02&&abs(inTaxi.z)<2.75&&inTaxi.y>.12&&inTaxi.y<2.3)lies=0.;
      `:''}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.71,.77)*(.84+.24*grain),lies);
      roughnessFactor=mix(roughnessFactor,.86,lies);
      metalnessFactor*=1.-lies;
      normal=normalize(mix(normal,nonPerturbedNormal,.75*lies));
    }
  }
`
const token='#include <lights_physical_fragment>'
/** Call after the road lights, which supply the taxi's frame. */
export function coverWithSnow(p:Program){
  if(!p.fragmentShader.includes(token)||!p.fragmentShader.includes('#include <normal_fragment_begin>'))return
  p.uniforms.snowCover=snowCover
  p.fragmentShader=header+p.fragmentShader.replace(token,layer(!!p.uniforms.worldToTaxi)+token)
}
