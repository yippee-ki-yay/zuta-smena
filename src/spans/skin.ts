import * as T from 'three'
import type {Palette} from '../materials'
import {asphaltHeader,coveredLighting,surfaceHeader} from '../city-surfaces'

// A local sodium light field supplements the headlight and specular terms in
// the closed bore. Its phase follows chainage, including across streaming tiles.
const tunnelCache=new WeakMap<Palette,T.MeshStandardMaterial>()
export function lining(p:Palette){
  let m=tunnelCache.get(p)
  if(m)return m
  m=new T.MeshStandardMaterial({name:'Tunnel lining',vertexColors:true,side:T.DoubleSide})
  // Lamps on the street above must not shine through the roof.
  m.userData.noLampSpill=true
  m.customProgramCacheKey=()=>'span-lining-standard'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,p.common())
    shader.vertexShader=`
      attribute float kind;
      varying float surface;
      varying vec2 coord;
      varying vec3 locationP;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      surface=kind;
      coord=uv;
      locationP=position;
    `)
    shader.fragmentShader=`
      varying float surface;
      varying vec2 coord;
      varying vec3 locationP;
      uniform sampler2D stone;
      ${surfaceHeader}
      ${asphaltHeader}
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 sodium=vec3(1.,.488,.187);
      vec2 st=coord;
      vec3 grain;
      if(surface<1.5){
        // Continue both layers of road aggregate inside the portal.
        st=locationP.xz;
        float film;
        diffuseColor.rgb*=pavingAt(st,0.,0.,grain.xy,grain.z,film);
        float lane=.5+.5*cos(coord.x*1.90);
        float lamp=sin(coord.y*1.16);
        sodium=vec3(1.21,.62,.254)*(.32+.088*lane+.041*lamp);
      }else if(surface<2.5){
        // Glazed tile, worn grout and grime on the lower courses.
        vec2 courses=coord*vec2(1.65,3.5);
        vec2 edge=fract(courses+.5)-.5;
        vec2 aa=fwidth(courses);
        vec2 joint=1.-smoothstep(vec2(.004,.012),vec2(.017,.034)+aa*.37,abs(edge));
        joint*=1.-smoothstep(vec2(.062),vec2(.38),aa);
        float grout=max(joint.x,joint.y);
        float soil=.38+.62*smoothstep(.08,2.8,coord.y);
        float tile=.91+.1*texture2D(stone,coord*.38).r;
        diffuseColor.rgb*=tile*soil*(1.-.37*grout);
        grain=finishAt(8.,coord*.38);
        grain.xy=grain.xy*.17-sign(edge)*joint*.26;
        grain.z=mix(.29+grain.z*.12,.78,grout);
        float scallop=.44+.24*cos(coord.x*1.16);
        sodium*=.17+.075*scallop*coord.y;
      }else if(surface<3.5){
        // Ribbed soffit stained by traffic.
        float streak=texture2D(stone,coord*.37).r;
        float ribs=step(.961,fract(coord.y*1.65));
        diffuseColor.rgb*=(.3+streak)*(.88-.23*ribs);
        grain=finishAt(8.,coord*.37);
      }else if(surface<4.5){
        // Reflectors and the individual luminous strips.
        float f=fract(coord.y*1.16);
        float strip=smoothstep(.12,.235,f)*(1.-smoothstep(.84,.96,f));
        totalEmissiveRadiance+=mix(vec3(.025,.019,.012),vec3(4.,1.96,.65),strip);
        diffuseColor.rgb*=.21;
        sodium=vec3(0.);
        grain=vec3(0.,0.,.26);
      }else{
        grain=finishAt(14.,coord);
        metalnessFactor=.21;
        sodium*=.45;
      }
      normal=surfaceNormal(normal,-vViewPosition,st,grain.xy,faceDirection);
      roughnessFactor=grain.z;
      totalEmissiveRadiance+=diffuseColor.rgb*sodium;
    `).replace('#include <lights_fragment_maps>',`
      #include <lights_fragment_maps>
      ${coveredLighting}
    `)
  }
  tunnelCache.set(p,m)
  return m
}

const lensCache=new WeakMap<Palette,T.MeshStandardMaterial>()
export function lens(p:Palette){
  let m=lensCache.get(p)
  if(m)return m
  m=new T.MeshStandardMaterial({name:'Bridge marker lenses',vertexColors:true,side:T.DoubleSide,roughness:.33})
  m.customProgramCacheKey=()=>'span-light-standard'
  m.onBeforeCompile=shader=>{
    shader.uniforms.night=p.night
    shader.fragmentShader='uniform float night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.51+night*3.72);
      diffuseColor.rgb*=.3;
    `)
  }
  lensCache.set(p,m)
  return m
}
