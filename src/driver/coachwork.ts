import * as T from 'three'
import {coat,vehicleLayer} from './surface'
import {illuminateBumper,illuminateRoof} from './coachwork-light'
import * as own from '../cars/finish'
import {yugo,type Shape} from '../cars/shape'

const wheel=`
  // Tyres and pressed steel rims share each wheel geometry.
  float rim=1.-smoothstep(.171,.181,length(vAutoP.yz));
  float steel=rim*smoothstep(.022,.092,diffuseColor.g);
  metalnessFactor=.02+.76*steel;
  roughnessFactor=clamp(mix(.758,.336,steel)+coatVariation,.15,.95);
  diffuseColor.rgb*=1.-.15*uVehicleRain*(1.-steel);
`
const paint=`
  // The lower sill picks up road dust. Use the same coordinates at the
  // hinged panel so that closing the door leaves a continuous paint film.
  float sill=(1.-smoothstep(.225,.58,vAutoP.y))*smoothstep(.49,.70,abs(vAutoP.x));
  float grime=sill*(.07+.13*coat.y)*(1.-.69*uVehicleRain);
  roughnessFactor+=grime;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.081,.057),grime);
  // Fine orange peel in the enamel sits under a smoother, slightly
  // uneven lacquer. A shallow crown gives the pressed door skin a broad
  // rolling highlight as it passes a light source.
  float flank=smoothstep(.81,.985,abs(vAutoN.x))*(1.-smoothstep(.67,.85,vAutoP.y));
  vec3 crown=flank*vec3(0.,(vAutoP.y-.53)*.28,.021*sin(4.4*vAutoP.z));
  normal=autoNormal(normal,crown,-vViewPosition);
  coatVariation=coatVariation*.72+grime*.61;
`
const glass=`
  float hatch=step(1.11,vAutoP.z)*step(.58,vAutoN.z);
  float quarter=smoothstep(.395,.45,vAutoP.z)*(1.-hatch);
  // Bow the quarter lights a few millimetres across the frame. Preserve
  // the original windscreen and the unobstructed view from inside.
  float side=smoothstep(.78,.94,abs(vAutoN.x));
  float centre=mix(-.058,.865,quarter);
  vec3 warp=vec3(0.,.12*(vAutoP.y-1.098),.12*(vAutoP.z-centre));
  normal=autoNormal(normal,gl_FrontFacing?side*warp:vec3(0.),-vViewPosition);
  float tint=gl_FrontFacing?(.69*hatch+.55*quarter+.12*side):0.;
  roughnessFactor=mix(roughnessFactor,.061+.16*coatVariation,gl_FrontFacing?1.:0.);
  // The pressed perimeter and bus bars darken the smoked rear pane.
  float h=clamp((vAutoP.y-.884)/.454,0.,1.);
  float x=abs(vAutoP.x)/(.721-.108*h);
  float rim=max(x/.88,abs(h-.505)/.423);
  tint+=.215*hatch*smoothstep(.38,.925,h);
  tint=mix(tint,.955,hatch*smoothstep(.89,1.025,rim));
  diffuseColor.a=mix(diffuseColor.a,1.,tint);
`
// The enamel inside the door and the inward sides of the seals share
// materials with the exterior panels. Keep the sheltered surfaces dry.
const exposure=`1.-(1.-smoothstep(.722,.742,abs(vAutoP.x)))*
  step(-.707,vAutoP.z)*step(vAutoP.z,1.16)*step(.505,vAutoP.y)*step(vAutoP.y,1.29)`
const lamps=`
  // The prisms scatter light inside the housing as well as at the surface.
  totalEmissiveRadiance*=.72+.61*coat.y;
`
const headlights=lamps+`
  // Rectangular pressed bowls. The filament is reflected by
  // the silvered back while the flutes soften the horizontal beam.
  vec2 q=(vec2(abs(vAutoP.x),vAutoP.y)-vec2(.577,.573))/vec2(.09,.07);
  float r2=dot(q,q);
  float reflector=exp(-2.7*r2);
  float shoulder=exp(-41.*pow(abs(r2-.61),2.));
  float ribs=sin(q.x*43.98)*(1.-smoothstep(.03,.115,fwidth(q.x)));
  float lens=clamp(.53+.16*ribs+.55*coat.y,.36,1.33);
  float core=exp(-30.*dot(q*vec2(.74,1.62),q*vec2(.74,1.62)));
  diffuseColor.rgb*=(.26+.57*shoulder+.61*reflector)*lens;
  float frame=1.-smoothstep(.75,1.,max(abs(q.x),abs(q.y)));
  totalEmissiveRadiance*=lens*(.022+.36*shoulder+frame*(1.33*reflector+2.56*core));
`
const rear=lamps+`
  if(vAutoP.z>1.60&&vAutoP.y<.76){
    vec2 q=vec2(abs(vAutoP.x),vAutoP.y);
    vec2 centre=q.y<.598?vec2(.602,.552):q.x<.587?vec2(.539,.645):vec2(.65,.645);
    vec2 spread=q.y<.598?vec2(.107,.043):q.x<.587?vec2(.045,.041):vec2(.061,.041);
    vec2 d=(q-centre)/spread;
    float rim=smoothstep(.71,1.,max(abs(d.x),abs(d.y)));
    float hotspot=exp(-4.6*dot(d,d));
    float reflector=exp(-33.*pow(abs(dot(d,d)-.52),2.));
    float grid=cos(vAutoP.x*785.398)*(1.-smoothstep(.001,.006,fwidth(vAutoP.x)));
    float ribs=cos(vAutoP.y*392.699)*(1.-smoothstep(.003,.011,fwidth(vAutoP.y)));
    float lens=.93+.27*grid+.17*ribs;
    diffuseColor.rgb*=(.44+.88*hotspot+.36*reflector)*lens*(1.-.57*rim);
    totalEmissiveRadiance*=(.26+4.8*hotspot+.85*reflector)*lens*(1.-.68*rim);
    if(q.y<.598)totalEmissiveRadiance.gb+=totalEmissiveRadiance.r*hotspot*vec2(.044,.009);
    roughnessFactor=.134+.115*rim+coatVariation;
  }
`
const diffuser=lamps+`
  vec2 uv=vec2(vAutoP.x,vAutoP.y-1.511);
  float tube=exp(-dot(uv*vec2(3.1,14.),uv*vec2(3.1,14.)));
  float foot=1.-smoothstep(1.433,1.466,vAutoP.y);
  totalEmissiveRadiance*=(.52+1.26*tube)*(1.-.54*foot);
`
// scripts/yugo_driver.py marks each island in the first UV component.
// Surface selection stays stable under occlusion baking and animation.
const driverGrade=`
  driverFinishId<.5?${vehicleLayer('skin')}:
  driverFinishId<1.5?${vehicleLayer('lens')}:
  driverFinishId<2.5?${vehicleLayer('metal')}:uVehicleGrade
`
const driverFinish=`
  if(driverFinishId<.5){
    // Painted pores, stubble and hair catch less light than bare skin.
    float bare=smoothstep(.05,.34,driverPaint.r);
    roughnessFactor=mix(.72,.5,bare)+coatVariation;
  }else if(driverFinishId<1.5){
    // Belgrade at dusk in the dark green glass.
    vec2 q=vMapUv*2.-1.;
    float block=floor(q.x*8.5+3.*step(0.,vAutoP.x+.344));
    float roof=-.02+.2*fract(sin(block*12.9898)*43758.5453)*step(.25,fract(q.x*8.5));
    float sky=smoothstep(0.,max(.012,fwidth(q.y)),q.y-roof);
    vec3 dusk=mix(vec3(.62,.21,.035),vec3(.018,.06,.066),smoothstep(-.02,.62,q.y+.05*sin(q.x*5.+q.y*9.)));
    diffuseColor.rgb*=mix(vec3(.004,.012,.008),dusk,sky);
    roughnessFactor=.107+coatVariation;
    metalnessFactor=.12;
  }else if(driverFinishId<2.5){
    roughnessFactor=.235+.22*coatVariation;
    metalnessFactor=.73;
  }else if(driverFinishId<3.5){
    roughnessFactor=.8+coatVariation;
  }else if(driverFinishId<4.5){
    // Ribbed knit, gathered into a plain band with a double seam.
    vec2 q=vMapUv*100.;
    float rib=q.x/4.6,far=smoothstep(.2,.65,fwidth(rib));
    float knit=smoothstep(8.5,10.,q.y);
    float wale=cos(6.283185*rib)*(1.-far)*knit;
    float seam=1.-smoothstep(.35,.75+fwidth(q.y),min(abs(q.y-8.8),abs(q.y-6.9)));
    diffuseColor.rgb*=(1.+.2*wale-.07*far*knit)*(1.-.3*seam)*mix(1.06,1.,knit);
    slope=vec3(0.);
    normal=autoNormal(normal,vec3(-.42*sin(6.283185*rib)*(1.-far)*knit,0.,0.),-vViewPosition);
    roughnessFactor=.9;
  }else if(driverFinishId<5.5){
    // Terry loops, two woven stripes and a flat hem.
    vec2 q=vMapUv*100.;
    float edge=.35+fwidth(q.y),wobble=.5*sin(q.x*1.9)+.35*sin(q.x*4.3);
    float h=q.y+wobble;
    float stripe=smoothstep(-edge,edge,h-19.)*smoothstep(-edge,edge,25.5-h)
      +smoothstep(-edge,edge,h-32.)*smoothstep(-edge,edge,38.5-h);
    float pile=smoothstep(3.,5.,q.y)*(1.-.65*stripe);
    diffuseColor.rgb*=mix(vec3(.026,.124,.138),vec3(.76,.68,.47),stripe)*(.55+.95*coat.y);
    normal=autoNormal(normal,(1.+2.6*pile)*slope,-vViewPosition);
    float nap=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),2.);
    diffuseColor.rgb*=1.+1.1*nap*pile;
    roughnessFactor=.95;
  }
`
/** Skin, glass, gold and cloth of the seated driver. Comes after his cabin light. */
export function dressDriver(mat:T.MeshStandardMaterial){
  const prepare=mat.onBeforeCompile
  mat.onBeforeCompile=(shader,r)=>{
    prepare.call(mat,shader,r)
    const tag='varying float driverFinishId;\n'
    shader.vertexShader=tag+shader.vertexShader
    // The second set of coordinates finds the painted skin, or measures the cloth.
    shader.fragmentShader=tag+shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 driverPaint=texture2D(map,vMapUv).rgb;
      if(driverFinishId<.5)diffuseColor.rgb*=driverPaint;
    `).replace('#include <opaque_fragment>',`
      if(driverFinishId<.5){
        outgoingLight-=.7*(1.-smoothstep(.05,.34,driverPaint.r))*totalSpecular;
        // The same warmth under the skin as on the arms.
        float rim=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.);
        outgoingLight+=totalDiffuse*(vec3(.061,.025,.014)+rim*vec3(.205,.072,.038));
      }
      // The coating on the lenses holds the reflected sky back.
      if(driverFinishId>.5&&driverFinishId<1.5)outgoingLight-=.8*totalSpecular;
      if(driverFinishId>2.5&&driverFinishId<3.5)outgoingLight-=.7*totalSpecular;
      #include <opaque_fragment>
    `)
  }
  coat(mat,'seat',{coord:'driverFinishId=uv.x*8.;',selector:driverGrade,finish:driverFinish})
}
type Part = T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>

/** Blend the transmitted view once. The reflected specular component
 * is already weighted by the dielectric Fresnel term in the BRDF. */
function laminate(mat:T.MeshStandardMaterial){
  const prepare=mat.onBeforeCompile
  mat.onBeforeCompile=(s,r)=>{
    prepare.call(mat,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      // Account for both air/glass interfaces and the longer optical
      // path through the pane when viewed at a grazing angle.
      float cosIn=saturate(dot(normalize(vViewPosition),normal));
      float f=.042+.958*pow(1.-cosIn,5.);
      float cosOut=sqrt(1.-(1.-cosIn*cosIn)/2.31);
      float transmission=pow(1.-diffuseColor.a,1./cosOut)*(1.-f)/(1.+f);
      diffuseColor.a=1.-transmission;
      // A smoked film reflects more at normal incidence while the
      // same Fresnel limit applies at grazing angles.
      float reflectance=mix(2.,2.44+1.68*tint,gl_FrontFacing?1.:0.);
      float interfaces=mix(reflectance,2.,f)/(1.+f);
      outgoingLight+=totalSpecular*(interfaces/diffuseColor.a-1.);
      outgoingLight-=totalDiffuse*(.88*tint);
      #include <opaque_fragment>
    `)
  }
}

/** Retain the original glTF lacquer (KHR_materials_clearcoat), baked cavity
 * shading and colour-change support. No additional draws or split meshes. */
export function dressCoachwork(parts:Iterable<Part>,shape:Shape=yugo){
  // The bought cars have lamps, rims and panes of their own.
  const other=shape!==yugo
  const fit=other?{declare:own.declare,uniforms:own.dimensions(shape)}:{}
  const shelter=other?own.exposure:exposure
  const body=Array.from(parts)
  const material=(name:string)=>body.find(part=>part.name===name)?.material
  const visited=new Set<T.Material>()
  for(const mesh of body){
    const mat=mesh.material
    if(visited.has(mat))continue
    visited.add(mat)
    const hinged=mesh.name.startsWith('Door')
    const name=mesh.name.replace(/^Door/,'')
    const coord=other?hinged?own.hinged:own.place:hinged?'vAutoP+=vec3(.730,.605,-.648);':''
    if(name==='Lacquer'){
      mat.metalness=.064;mat.roughness=.285
      if(mat instanceof T.MeshPhysicalMaterial){
        mat.clearcoat=1
        mat.clearcoatRoughness=.106
        mat.ior=1.514
      }
      if(!hinged)illuminateRoof(mat,material('TaxiLamp'),other?'uBody.w':undefined)
      coat(mat,'lacquer',{wet:true,finish:other?own.paint:paint,coord,exposure:shelter,...fit})
    }else if(name==='Glass'){
      mat.metalness=0
      mat.roughness=.099
      mat.opacity=.281
      mat.color.setHex(0x263847)
      laminate(mat)
      mat.customProgramCacheKey=()=>hinged?'opening glass':'fixed glass'
      coat(mat,'glass',{coord,finish:other?own.glass:glass,...fit})
    }else if(name==='Lens'){
      // Clear covers over the lamps.
      Object.assign(mat,{metalness:0,roughness:.07,opacity:.13,transparent:true,depthWrite:false})
      mat.color.setHex(0x8e9ba4)
      laminate(mat)
      coat(mat,'lens',{wet:true,finish:own.cover})
    }else if(name==='Chrome'||name==='Mirrors'){
      mat.metalness=name==='Chrome'?.845:.97
      mat.roughness=name==='Chrome'?.241:.096
      coat(mat,'chrome',{wet:true,...other&&{coord,finish:own.satin,...fit}})
    }else if(name==='Rubber'||name.startsWith('Wiper')){
      mat.roughness=.642
      mat.metalness=.018
      if(mesh.name==='Rubber')illuminateBumper(mat,material('Headlamps'),material('Stop'),other?own.bumper:undefined)
      coat(mat,'rubber',{wet:true,coord,exposure:name==='Rubber'?shelter:undefined,...other&&{finish:own.seals},...fit})
    }else if(name.startsWith('Wheel')){
      coat(mat,'rubber',{
        wet:true,finish:other?own.wheel:wheel,
        selector:other?own.wheelSelector(vehicleLayer('metal')):`length(vAutoP.yz)<.176?${vehicleLayer('metal')}:uVehicleGrade`,
        ...fit
      })
    }else if(['Headlamps','Stop','Reverse','SignalL','SignalR'].includes(name)){
      mat.roughness=.203
      mat.metalness=.036
      coat(mat,'prism',{wet:true,finish:other?name==='Headlamps'?own.headlights:own.rear:name==='Headlamps'?headlights:rear})
    }else if(name==='TaxiLamp'){
      coat(mat,'frosted',{wet:true,finish:other?own.diffuser:diffuser,...fit})
    }else if(name==='Key'){
      coat(mat,'metal',{
        selector:`diffuseColor.g<.15?${vehicleLayer('vinyl')}:uVehicleGrade`,
        finish:`metalnessFactor=diffuseColor.g<.15?.018:.79;
          roughnessFactor=(diffuseColor.g<.15?.54:.282)+coatVariation;`
      })
    }else if(['ArrowL','ArrowR','Speed','Tach','Dials','Ambient'].includes(name)){
      coat(mat,'lens')
    }else if(!['Cabin','Seatcloth','Knees','Gearstick','Steering','HornPad'].includes(name)){
      coat(mat,'vinyl')
    }
  }
}

/** Emissive artwork behind anti-reflective instrument glass. Limit the
 * front reflection to keep the gear and speed readable in direct sun. */
export function instrumentGlass(map:T.Texture){
  const m=new T.MeshPhysicalMaterial({
    emissiveMap:map,emissive:0xffffff,emissiveIntensity:.97,
    roughness:.285,ior:1.497,specularIntensity:.153,color:0x0b0b0c,fog:false,toneMapped:false
  })
  return coat(m,'lens')
}

