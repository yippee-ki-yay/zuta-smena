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
    roughnessFactor=.59+coatVariation;
    vec3 face=vAutoP-vec3(-.344,1.048,.147);
    float cheeks=smoothstep(-.076,-.043,face.y)*(1.-smoothstep(.004,.041,face.y));
    float jaw=cheeks*(1.-smoothstep(-.05,.005,face.z));
    float beard=jaw*smoothstep(.003,.014,abs(face.y)+.15*abs(face.x));
    // Very short growth, kept in rest space. Fade to the baked tint when
    // the individual follicles would no longer resolve in chase view.
    vec2 cell=vec2(atan(face.x,max(.001,-face.z))*.106,face.y+.07*abs(face.x))*610.;
    float detail=1.-smoothstep(.42,1.45,length(fwidth(cell)));
    vec3 seed=fract(vec3(floor(cell).xyx)*vec3(.1031,.103,.0973));
    seed+=dot(seed,seed.yzx+33.33);
    vec2 centre=fract((seed.xx+seed.yz)*seed.zy);
    float follicle=length((fract(cell)-.2-.6*centre)*vec2(1.6,1.));
    diffuseColor.rgb*=1.-beard*detail*.38*(1.-smoothstep(.07,.36,follicle));
  }else if(driverFinishId<1.5){
    roughnessFactor=.107+coatVariation;
    metalnessFactor=.18;
    diffuseColor.rgb*=.58;
  }else if(driverFinishId<2.5){
    roughnessFactor=.235+.22*coatVariation;
    metalnessFactor=.73;
  }else if(driverFinishId<3.5){
    roughnessFactor=.56+coatVariation;
  }else if(driverFinishId<4.5){
    float thread=(vAutoP.x+.006*sin(24.*vAutoP.y))*342.;
    float rib=cos(6.283185*thread)*(1.-smoothstep(.18,.6,fwidth(thread)));
    diffuseColor.rgb*=1.+.12*rib;
    roughnessFactor=.87+coatVariation;
  }else if(driverFinishId<5.5){
    // Raised loops in the towel use the existing woven normal atlas.
    normal=autoNormal(normal,1.6*slope,-vViewPosition);
    diffuseColor.rgb*=.86+.31*coat.y;
    roughnessFactor=.93;
  }
`
function dressDriver(mat:T.MeshStandardMaterial){
  const prepare=mat.onBeforeCompile
  mat.onBeforeCompile=(shader,r)=>{
    prepare.call(mat,shader,r)
    const tag='varying float driverFinishId;\n'
    shader.vertexShader=tag+shader.vertexShader
    shader.fragmentShader=tag+shader.fragmentShader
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
    }else if(name==='Driver'){
      dressDriver(mat)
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

