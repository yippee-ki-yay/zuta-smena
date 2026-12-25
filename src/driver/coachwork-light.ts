import * as T from 'three'

// The street probe omits the player car to prevent feedback. Integrate the
// nearby taxi sign, tail lamps and registration bulbs in the existing draws.
// Dimensions and light positions correspond to the mouldings in yugo*.py.
const roof = (rise='0.') => `
  float signY=vAutoP.y-${rise};
  if(signY>1.31&&vAutoP.z<1.23&&vAutoN.y>.5){
    vec2 offset=vAutoP.xz-vec2(0.,.262);
    vec2 clearance=max(abs(offset)-vec2(.255,.075),vec2(0.));
    float gap=dot(clearance,clearance);
    // The black plinth blocks direct light immediately under the diffuser.
    float spill=.23*smoothstep(.00015,.0064,gap)/(1.+gap*52.);
    vec3 glow=uSignLight*vec3(1.,.634,.278);
    outgoingLight+=glow*diffuseColor.rgb*spill;

    // Intersect the reflected eye ray with the closest wall of the sign.
    // Integrating a soft rectangle keeps the reflected edge stable in motion.
    vec3 ray=reflect(normalize(vAutoP-vCoachEye),normalize(vAutoN+slope));
    vec2 side=sign(offset);
    vec2 reach=(abs(offset)-vec2(.28,.072))/max(-ray.xz*side,vec2(.0001));
    float t=max(reach.x,reach.y);
    vec3 hit=vec3(vAutoP.x,signY,vAutoP.z)+ray*t-vec3(0.,1.51,.262);
    vec3 edge=abs(hit)-vec3(.277,.066,.073);
    float blur=.015+.064*min(1.,max(t,0.));
    float footprint=1.-smoothstep(-blur,blur,max(edge.y,reach.y>reach.x?edge.x:edge.z));
    if(footprint>.001&&reach.y>reach.x){
      // The four opaque strokes on the diffuser have to occlude the
      // reflection too. Mirror the artwork for the front of the sign.
      float u=hit.x*side.y,v=hit.y;
      float tee=min(max(abs(u+.128)-.045,abs(v-.045)-.012),abs(u+.128)-.014);
      float a=abs(u+.030);
      float apex=min(abs(a+.34*v-.021)-.013,max(a-.031,abs(v+.023)-.009));
      float crossMark=abs(abs(u-.070)-abs(v)*.56)-.014;
      float ink=min(min(tee,apex),min(crossMark,abs(u-.146)-.014));
      float penumbra=.008+.024*min(t,1.);
      footprint*=.28+.72*smoothstep(-penumbra,penumbra,max(ink,abs(v)-.054));
    }
    float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    float glint=.044+.956*pow(1.-facing,5.);
    outgoingLight+=glow*glint*footprint*step(.0,t);
  }
`
const bumper = `
  if(vAutoP.z>1.58&&vAutoP.y<.69){
    vec2 xy=vec2(abs(vAutoP.x),vAutoP.y);
    // The two number plate bulbs shine inwards from the black holders.
    vec2 lamp=xy-vec2(.312,.601);
    float plate=1.-smoothstep(.27,.31,xy.x);
    float falloff=1./(1.+dot(lamp,lamp)*112.);
    float running=smoothstep(.03,.32,uHeadLight);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.68,.39)*running*plate*falloff*.57;
    // Red spill is strongest on the top lip of the curved bumper.
    vec3 delta=vec3(max(0.,abs(xy.x-.602)-.06),xy.y-.552,vAutoP.z-1.663);
    float bounce=(.12+.88*max(0.,vAutoN.y))/(1.+dot(delta,delta)*162.);
    outgoingLight+=vec3(.23,.004,.001)*uTailLight*bounce;
  }
`

function brightness(lamp?:T.MeshStandardMaterial){
  return { get value(){return lamp?.emissiveIntensity??0} }
}

export function illuminateRoof(mat:T.MeshStandardMaterial,sign?:T.MeshStandardMaterial,rise?:string){
  const prepare=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'taxi roof diffuser'+(rise??'')
  mat.onBeforeCompile=(s,r)=>{
    prepare.call(mat,s,r)
    s.uniforms.uSignLight=brightness(sign)
    s.vertexShader='varying vec3 vCoachEye;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoachEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
    `)
    s.fragmentShader='varying vec3 vCoachEye; uniform float uSignLight;\n'+
      s.fragmentShader.replace('#include <opaque_fragment>',roof(rise)+'\n#include <opaque_fragment>')
  }
}

export function illuminateBumper(mat:T.MeshStandardMaterial,head?:T.MeshStandardMaterial,tail?:T.MeshStandardMaterial,own?:string){
  const prepare=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'taxi rear lights'+(own??'')
  mat.onBeforeCompile=(s,r)=>{
    prepare.call(mat,s,r)
    s.uniforms.uHeadLight=brightness(head)
    s.uniforms.uTailLight=brightness(tail)
    s.fragmentShader='uniform float uHeadLight,uTailLight;\n'+
      s.fragmentShader.replace('#include <opaque_fragment>',(own??bumper)+'\n#include <opaque_fragment>')
  }
}
