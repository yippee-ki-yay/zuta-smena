import * as T from 'three'

// The scene's two spot lights are the Yugo's low beams. Project in car
// space so the cutoff follows suspension movement as well as hill crests.
// Outside the cone Three's smoothstep is zero. Keep the incident direction
// for a lit bulb and skip the extra reflector calculations.
const distribution=`
  if(spotLight.color.r<=0.||angleCos<=spotLight.coneCos){
    light.color=vec3(0.);
    if(spotLight.color.r<=0.)light.direction=vec3(0.);
    light.visible=false;
    return;
  }
  vec3 lowBeamUp=mat3(viewMatrix)*beamUp;
  float side=dot(-light.direction,normalize(cross(-spotLight.direction,lowBeamUp)));
  float height=dot(-light.direction,lowBeamUp);
  // The dipped reflector raises its right shoulder for pavements and signs.
  float cut=-.022+.040*smoothstep(.0,.26,side);
  float dipped=1.-smoothstep(cut-.022,cut+.063,height);
  float across=exp2(-9.8*side*side);
  float throwHeight=height+.066;
  float strip=exp2(-38.*throwHeight*throwHeight);
  float beamProfile=.037+.963*dipped*(.31+.69*across)*(.21+.79*strip);
  // The main filament keeps the foreground lit while projecting a
  // considerably tighter, uncut hot spot near the horizon.
  float axial=exp2(-42.*side*side-116.*height*height);
  beamProfile=mix(beamProfile,.32*beamProfile+.68*axial,beamHigh);
  float spotAttenuation=getSpotAttenuation(spotLight.coneCos,spotLight.penumbraCos,angleCos)*beamProfile;
`

const vehicleLights='uniform vec3 beamUp; uniform float beamHigh;\n'+T.ShaderChunk.lights_pars_begin
  .replace('float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );',distribution)
  .replace('light.color = spotLight.color * spotAttenuation;',`
    // Preserve inverse-square falloff outside the near field. Compress the
    // hotspot inside the first car length to retain paint and skin detail.
    float sqDistance=lightDistance*lightDistance;
    light.color=spotLight.color*spotAttenuation*sqDistance/(sqDistance+49.);
  `)
// Keep the pair of bright filaments from clipping a near vertical panel,
// especially the rear indicators of a car moving over at night. The shallow
// incidence on the road keeps its throw. Emissive lamps are unaffected.
const spotCall='getSpotLightInfo( spotLight, geometryPosition, directLight );'
const beamLighting=T.ShaderChunk.lights_fragment_begin.replace(spotCall,spotCall+`
  {
    float incidence=max(0.,dot(geometryNormal,directLight.direction));
    directLight.color/=1.+mix(.37,.245,beamHigh)*directLight.color.r*incidence*incidence;
  }
`)
// A standard surface receives no direct irradiance on the back of the
// shading normal. Keep the full shadow test for leaves, skin and clear coat.
const litFaces=beamLighting.replaceAll('directLight.visible && receiveShadow',
  'directLight.visible && receiveShadow && dot(geometryNormal,directLight.direction)>0.')

// Three's soft PCF filter first snaps UV to a texel centre. Address the
// same sixteen neighbours with fixed texel offsets, keeping the comparison,
// weights and order of addition intact for both kinds of shadow map.
const shadows=T.ShaderChunk.shadowmap_pars_fragment.replace(
  /#elif defined\( SHADOWMAP_TYPE_PCF_SOFT \)[\s\S]*?(?=#elif defined\( SHADOWMAP_TYPE_VSM \))/,`
  #elif defined( SHADOWMAP_TYPE_PCF_SOFT )
    vec2 texelSize=vec2(1.)/shadowMapSize;
    vec2 uv=shadowCoord.xy;
    vec2 f=fract(uv*shadowMapSize+.5);
    uv-=f*texelSize;
    #define shadowDepth(x,y) unpackRGBAToDepth(textureOffset(shadowMap,uv,ivec2(x,y)))
    #ifdef USE_REVERSED_DEPTH_BUFFER
      #define tap(x,y) step(shadowDepth(x,y),shadowCoord.z)
    #else
      #define tap(x,y) step(shadowCoord.z,shadowDepth(x,y))
    #endif
    shadow=(tap(0,0)+tap(1,0)+tap(0,1)+tap(1,1)
      +mix(tap(-1,0),tap(2,0),f.x)+mix(tap(-1,1),tap(2,1),f.x)
      +mix(tap(0,-1),tap(0,2),f.y)+mix(tap(1,-1),tap(1,2),f.y)
      +mix(mix(tap(-1,-1),tap(2,-1),f.x),mix(tap(-1,2),tap(2,2),f.x),f.y))*(1./9.);
    #undef tap
    #undef shadowDepth
`)
export function beamProfile(p:T.WebGLProgramParametersWithUniforms,up:T.IUniform<T.Vector3>,high:T.IUniform<number>){
  if(!p.fragmentShader.includes('#include <lights_pars_begin>'))return
  p.uniforms.beamUp=up
  p.uniforms.beamHigh=high
  const standard=p.fragmentShader.includes('#include <lights_physical_fragment>')&&!p.fragmentShader.includes('#undef RE_Direct')&&p.defines?.PHYSICAL===undefined
  p.fragmentShader=p.fragmentShader.replace('#include <lights_pars_begin>',vehicleLights)
    .replace('#include <shadowmap_pars_fragment>',shadows)
    .replace('#include <lights_fragment_begin>',standard?litFaces:beamLighting)
}
