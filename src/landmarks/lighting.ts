import * as T from 'three'
import type {Palette} from '../materials'
import {lampHeader} from '../lighting'
import {roomHeader,surfaceHeader} from '../city-surfaces'
import {lightPool} from './fountain'

const facades=new Set(['vracar-tesla','skadarlija-bend','skadarlija-keys','skadarlija-pasic','skadarlija-pizza','skadarlija-hotel','skadarlija-pisci','skadarlija-dom','skadarlija-hats','waterfront-galerija','waterfront-galerijasava','waterfront-bristol','nemanjina-stari','nemanjina-jadran','madera','madera-maxi','madera-pandora','madera-vulkan','nemanjina-vlada','nemanjina-msp','nemanjina-railway','nemanjina-court','nemanjina-puk','nemanjina-office','nemanjina-labour','fort-patriarchate','hram-library','hram-parish','hram-north','hram-corner','slavija-sw-villa','slavija-sw-caribic','slavija-sw-stem','slavija-sw-bulevar','slavija-sw-futura','slavija-sw-deligradska','slavija-east-court','slavija-ne-corner','slavija-ne-sojat','slavija-ne-lab','slavija-nw-kings','slavija-nw-court','slavija-east-block','slavija-east-bank','slavija-east-maikhana','novi-siv','novi-arena','novi-sava','novi-blue','novi-hotel','savski-post','savski-hotel','savski-hospital','savski-station','posta','moskva','balkan','igumanov','royal-old','royal-new','muzej','pozoriste','albanija','bulevar-ceska','terazije-east-fond','terazije-east-kasina','terazije-east-sindikat'])
const towers=new Set(['shl-skyline','shl-kcs','shl-ineks','jgs-bbc','nbw-orao','slavija-ne-hilton','slavija-nw-bank','slavija-east-tower','slavija-east-garni','beogradjanka','usce1','usce2','genex','kula'])
const monuments=new Set(['waterfront-regis','madera-park','fort-park','fort-victor','fort-sahat','hram-monuments','hram-terraces','slavija-ne-park','slavija-nw-plaza','savski-nemanja','savski-plaza','mihailo','terazije','slavija','sahat','royal-garden','royal-park','terazije-east-square'])
const churches=new Set(['old-sabor','old-nevski','old-vaznesenje','fort-cathedral','hram-chapel','sava','marko'])
const pools=new Set(['slavija','royal-garden','royal-park','terazije-east-square','novi-siv-pool','novi-sava','waterfront-regis','dorcol-bazeni','tasmajdan'])
// Swimming pools with lamps below the water, open in the evening.
const lamplit=new Set(['tasmajdan'])
const floodlit=/^(?:old-(?:patrijarsija|geozavod|pravda|biblioteka|francuska)|vasina-(?:courtyard|rektorat|pmf|lutrija|kolarac|etno|kino|realka|filoloski|pariska|rajiceva)|kolar-(?:centar|riunione|izvozna|evropa|zaduzbina|batinjol)|dusan-zitarski|pupin-mercator)$/
function blockType(id:string){
  if(id==='west65-tower')return 9
  if(id==='west65-mall')return 10
  if(id==='west65-avenija')return 11
  if(id==='shl-prokop')return 12
  if(id==='pupin-office')return 8
  if(id==='pupin-mercator')return 7
  if(id==='savski-nemanja')return 6
  if(churches.has(id))return 5
  if(id==='parliament')return 4
  if(monuments.has(id))return 3
  if(towers.has(id))return 2
  return facades.has(id)||floodlit.test(id)?1:0
}

const header=`
  varying vec3 modelLocal;
  varying vec3 modelNorm;
  varying vec3 modelWorld;
  varying vec4 bay;
  uniform float night,scheme,pane,finishKind,basin,rain,seconds;
  ${lampHeader}
  ${surfaceHeader}
  ${roomHeader}
  uniform sampler2D cracked;
  float pattern(vec2 xy){
    // A decorrelated cell hash avoids repeated horizontal stripes.
    vec3 a=fract(xy.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  // Project through the pane to the first side, ceiling or back wall of a
  // shallow room. Its reveal darkens as the taxi passes. Ground floor shops
  // have their own display cases and stay independent of this approximation.
  float roomLight(){
    if(abs(modelNorm.y)>.35||modelLocal.y<3.45||scheme==10.)return 1.;
    vec3 eye=cameraPosition-modelWorld;
    float range=length(eye);
    if(range>148.)return 1.;
    eye/=max(range,.01);
    vec3 axis=normalize(vec3(modelNorm.z,0.,-modelNorm.x));
    vec2 pitch=vec2(scheme==2.?4.9:3.82,3.46);
    vec2 panel=vec2(dot(axis,modelLocal),modelLocal.y+.27)/pitch;
    vec2 d=-vec2(dot(axis,eye),eye.y)/pitch;
    vec2 gap=mix(fract(panel),1.-fract(panel),step(vec2(0.),d));
    vec2 hit=gap/max(abs(d),vec2(.0001));
    float farWall=3.2/max(.04,dot(modelNorm,eye));
    float depth=min(min(hit.x,hit.y),farWall);
    vec2 inner=fract(panel)+d*depth;
    float back=smoothstep(.97,1.,depth/farWall);
    float light=mix(.67,1.11,back)+.18*clamp(inner.y,.0,1.);
    light*=.82+.24*pattern(floor(panel));
    return mix(light,1.,smoothstep(72.,148.,range));
  }
  vec3 architectural(vec3 base){
    vec3 p=modelLocal;
    vec3 n=normalize(modelNorm);
    float y=p.y;
    float horizontal=1.-abs(n.y);
    float side=dot(p.xz,vec2(.842,.539));
    float u=abs(n.x)>abs(n.z)?p.z:p.x;
    float level=floor((y+.17)/3.48);
    float down=clamp(-n.y,0.,1.);
    vec3 spill=streetPool(modelWorld)*.41;
    if(pane>.5){
      // West 65: rooms light by the flat, spandrels stay dark. The red glass
      // of its mall is a screen, only the clear panes below it glow.
      if(scheme>8.5&&scheme<10.5){
        bool mall=scheme==10.;
        float storey=(y-5.2)/3.72;
        if(mall?base.r>base.b*1.08:storey>0.&&fract(storey)<.27)return spill*base;
        float home=pattern(vec2(floor(u/(mall?6.3:4.26)),floor(storey))+floor(n.xz*3.)*7.1);
        float glow=mall||storey<0.?.55+.45*home:storey<38.?step(.74,home)*(.42+.5*fract(home*31.7)):0.;
        return mix(vec3(1.,.58,.27),vec3(.92,.9,.86),mall?.12:step(.8,fract(home*17.3)))*glow*(.55+.45*clamp((base.r+base.g+base.b)*2.,0.,1.))+spill*base;
      }
      // Mercator's cobalt curved glazing encloses a shared concourse.
      // It follows the interior light strips instead of apartment rooms.
      if(scheme==7.&&y>4.4){
        float stripe=1.-smoothstep(.036,.087,abs(fract((y-.18)/3.47)-.94));
        float blue=.066+.027*cos(side*.31)+.089*stripe;
        return vec3(.21,.503,1.)*blue*horizontal+spill*base;
      }
      // The station hall is one bright room behind its green glass; the bluer
      // windows of the office wings light one by one.
      if(scheme==12.&&base.b<base.g*1.7)return vec3(1.,.79,.55)*(.3+.07*sin(u*.9))*horizontal*(1.-smoothstep(-2.,26.,y))+spill*base;
      // Separate warm and cool interiors from the dark glazing of empty floors.
      vec2 block=floor((modelWorld.xz-p.xz)*.001)*29.77;
      float wing=bay.z>0.?bay.z:pattern(vec2(floor(u/4.),level)+block);
      float floorLight=bay.z>0.?bay.w:pattern(vec2(level,ceil(modelWorld.z*.002)));
      float activeWindow=smoothstep(.46,.86,wing);
      if(scheme==8.&&y>5.){
        float office=pattern(vec2(level,floor(side/19.)));
        activeWindow=.055+.52*mix(activeWindow,office,.46);
        floorLight=.58+.32*floorLight;
      }
      if(scheme==2.)activeWindow*=.22+smoothstep(.22,.83,floorLight)*.78;
      if(scheme==4.)activeWindow=.26+.47*smoothstep(.48,.61,pattern(vec2(floor((u+1.35)/5.),floor((y-4.)/5.7))));
      if(scheme==11.&&y<4.4)activeWindow=.62+.38*activeWindow;
      if(scheme<1.5)activeWindow=mix(.12+activeWindow*.36,activeWindow,smoothstep(3.32,4.36,y));
      vec2 unit=bay.z>0.?bay.xy:fract(vec2(u/4.,(y+.27)/3.46));
      float bands=.42+.19*smoothstep(.14,.89,unit.y)+.2*smoothstep(.69,.72,unit.y);
      // A narrow curtain on one jamb and a dark sill add depth without
      // needing a separate interior texture or a light per apartment.
      if(bay.z>0.){
        float curtain=mix(unit.x,1.-unit.x,step(.5,wing));
        float shadeWidth=.08+.27*fract(floorLight*7.37);
        bands*=.59+.41*smoothstep(shadeWidth-.012,shadeWidth+.016,curtain);
        bands*=.51+.49*smoothstep(.03,.138,unit.y);
      }
      if(activeWindow>.002&&bay.z>0.&&scheme!=4.&&scheme!=7.&&y>2.48){
        vec3 ray=modelWorld-cameraPosition;
        vec2 opening=.14+unit*.72;
        float depth=roomDepth(opening,ray,n,fract(floorLight*4.119));
        bands*=mix(1.,depth,.71*smoothstep(2.48,4.6,y));
      }
      vec3 lamp=mix(vec3(1.,.504,.203),vec3(.71,.847,1.),smoothstep(.52,.95,floorLight));
      float glass=clamp((base.r+base.g+base.b)*2.34+.17,.23,1.);
      vec3 unlit=vec3(.005,.009,.016)*smoothstep(2.5,5.,y)*(1.-activeWindow);
      return lamp*bands*activeWindow*glass*(.34+.78*horizontal)+spill*base+unlit;
    }
    vec3 tone=vec3(1.,.678,.402);
    float lamp=0.;
    if(scheme==4.){
      // The main portico and wing colonnades use different spacings.
      vec2 plan=vec2(dot(p.xz,vec2(.7342,.6789)),dot(p.xz,vec2(-.6789,.7342)));
      float a=abs(plan.x);
      float across=abs(dot(n.xz,vec2(.7342,.6789)))>.77?plan.y:a;
      float arch=abs(fract((across-12.05)/4.83+.5)-.5);
      float beam=exp(-arch*arch*max(3.,41.-y*2.35));
      float source=1./(1.+max(0.,y-3.4)*.132);
      lamp=(.24+beam*1.91)*source*(.23+.77*horizontal)*smoothstep(1.,4.2,y);
      if(plan.y>30.&&a<12.4)lamp=(.77+.7*max(.0,dot(n,normalize(vec3(-.57,-.52,.71)))))*(.61+.55*source);
      lamp+=.33*down;
      tone=vec3(1.,.766,.546);
      if(y>16.3){
        lamp+=.43+.86*max(.0,dot(n,normalize(vec3(-.95,.08,-.52))));
        tone=mix(tone,vec3(.58,.887,1.26),smoothstep(19.,32.,y));
      }
      if(plan.y>40.&&y<5.)lamp+=.19;
    }else if(scheme==2.){
      lamp=.067+.21*max(0.,-n.y);
      tone=vec3(.482,.626,.98);
    }else if(scheme==3.){
      lamp=.22+.57*max(0.,dot(n,normalize(vec3(-.75,-.52,.56))));
      tone=y<1.1?vec3(.53,.804,1.):vec3(1.,.75,.478);
    }else if(scheme==6.){
      lamp=(.67+1.72*max(0.,dot(n,normalize(vec3(.82,-.27,.53)))))*(1.+.92*smoothstep(2.,6.,y));
      tone=vec3(1.,.739,.461);
    }else if(scheme==5.){
      lamp=.48+.95*max(0.,dot(n,normalize(vec3(-.74,-.32,.48))))+.24*sin(side*1.26);
      tone=mix(vec3(1.,.86,.596),vec3(.63,.92,1.),smoothstep(35.,61.,y));
    }else if(scheme==1.||scheme==7.){
      float t=abs(fract(side/5.07)-.5);
      float beam=exp(-t*t*max(3.,30.-y*1.45));
      lamp=(.21+beam*.865)*(.19+.8*horizontal)/(1.+max(0.,y-4.)*.09);
      lamp+=.24*down+.087;
    }else{
      lamp=.047+.375*(1.-smoothstep(2.,7.,y));
    }
    if(finishKind==16.)return base*(spill+night*vec3(1.,.84,.6)*1.05);
    return base*(spill+night*tone*lamp);
  }
`

// Joint widths and offsets follow the dressed stone courses in runtime.ts.
// Fade the bevel once its whole width is smaller than a pixel.
const masonry=`
  vec2 st=vMapUv;
  vec3 grit=finishAt(8.,st*2.1);
  vec2 relief=grit.xy*.44;
  if(finishKind==2.||finishKind==3.||finishKind==4.||finishKind==9.){
    vec2 unit=vec2(finishKind==3.?16.:finishKind==9.?32.:64.,32.);
    vec2 p=st*512.;
    vec2 aa=fwidth(p);
    if(finishKind!=9.)p.x+=mod(floor(p.y/32.),2.)*unit.x*.5;
    vec2 edge=mod(p-.5+unit*.5,unit)-unit*.5;
    relief-=sign(edge)*.235*(1.-smoothstep(vec2(.34),vec2(1.97),abs(edge)))*(1.-smoothstep(vec2(.85),vec2(3.),aa));
  }
  float exposureToRain=rain*(.17+.83*max(0.,modelNorm.y));
  if(finishKind>9.5){
    // Ribs, tiles, boards and joints take their relief from the image itself.
    vec2 texel=vec2(.7/512.,0.);
    float here=texture2D(map,st).g;
    float close=1.-smoothstep(1.,3.4,max(fwidth(st.x),fwidth(st.y))*512.);
    // Only nearby surfaces pay for the two extra samples.
    if(close>.02)relief=relief*.5+close*1.15*vec2(here-texture2D(map,st+texel.xy).g,here-texture2D(map,st+texel.yx).g);
    if(finishKind==16.)relief=vec2(0.);
    if(finishKind==18.){
      // The baked colour belongs to the petals. Leaves keep their own green.
      vec3 plant=texture2D(map,st).rgb;
      diffuseColor.rgb=mix(vec3(.13,.27,.07)*plant.g,vColor.rgb*plant.r,smoothstep(.3,.7,plant.b));
    }
  }
  normal=surfaceNormal(normal,-vViewPosition,st,relief*(1.-.4*exposureToRain),faceDirection);
  float glaze=(finishKind==5.||finishKind==7.)?.34:0.;
  roughnessFactor=clamp((grit.z-glaze)*(1.-.45*exposureToRain),.16,.99);
  // Stock behind a shop window keeps the sheen of the pane.
  if(finishKind==16.)roughnessFactor=.14;
  else if(finishKind==10.)roughnessFactor*=.74;
  diffuseColor.rgb*=1.-.225*exposureToRain;
  // Rain drags soot down porous walls. The pavement splash zone dries slowly.
  if(finishKind==0.||finishKind==2.||finishKind==3.){
    float vertical=1.-abs(modelNorm.y);
    float splash=1.-smoothstep(.24,1.67,modelLocal.y);
    float grime=1.-smoothstep(.124,.284,texture2D(cracked,st*vec2(.527,.13)).r);
    float stain=vertical*grime*(.122+.242*splash+.074*rain);
    diffuseColor.rgb*=1.-stain*vec3(.88,.965,1.);
    roughnessFactor=clamp(roughnessFactor+.059*grime-.197*rain*stain,.13,.991);
  }
`
const glazing=`
  vec2 st=abs(modelNorm.y)>.6?modelLocal.xz:abs(modelNorm.z)>.69?modelLocal.xy:modelLocal.zy;
  if(pool){
    vec3 a=finishAt(15.,st*.165+seconds*vec2(.06,-.035));
    vec3 b=finishAt(15.,st.yx*.431+seconds*vec2(-.037,.057));
    normal=surfaceNormal(normal,-vViewPosition,st,a.xy+b.yx*.54,faceDirection);
    roughnessFactor=mix(a.z,b.z,.43);
    metalnessFactor=0.;
    if(basin>1.5){
      // Bright wandering threads of light on a shallow floor.
      vec2 w=st*1.7+vec2(a.x,b.y)*2.6;
      float net=abs(sin(w.x+sin(w.y*1.3+seconds*.7)))*abs(sin(w.y*1.1+sin(w.x*.9-seconds*.6)));
      diffuseColor.rgb*=.93+.62*pow(1.-net,7.)*(1.-smoothstep(25.,90.,length(vViewPosition)));
    }
  }else{
    vec3 film=finishAt(14.,st*.22);
    normal=surfaceNormal(normal,-vViewPosition,st,film.xy*.059,faceDirection);
    roughnessFactor=clamp(roughnessFactor+(film.z-.44)*.19-rain*.026,.083,.31);
    diffuseColor.rgb*=roomLight();
  }
`
const luminaire=`
  // West 65's light lines and letters are only switched on after dark.
  bool dusk=scheme>8.5&&!(scheme==10.&&modelLocal.y>11.6);
  totalEmissiveRadiance+=diffuseColor.rgb*(dusk?.12+night*2.1:.84+night*1.36);
  float tint=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
  diffuseColor.rgb*=dusk?(1.-.66*night)*(1.-.9*smoothstep(.12,.4,tint)):.34;
`

// Detailed sites use uniforms. The skyline fetches both numbers together
// with the site's local origin in the vertex shader.
const joinedHeader=header.replace('uniform float night,scheme,pane,finishKind,basin,rain,seconds;',`uniform float night,pane,finishKind,rain,seconds;
  flat varying vec2 siteKind;
  #define scheme siteKind.x
  #define basin siteKind.y`)
const basinOf=(id:string)=>lamplit.has(id)?2:pools.has(id)?1:0
/** How a site is lit, in one number for the vertices of the skyline. */
export const siteCode=(id:string)=>blockType(id)+32*basinOf(id)

// Kept separate from the baked data so every LOD sees the same pattern and
// the detailed and distant materials can still share renderer programs.
export function lightDetail(obj:T.Object3D,id:string,palette:Palette){
  obj.traverse(o=>{
    if((o instanceof T.Mesh||o instanceof T.Points)&&o.material instanceof T.ShaderMaterial&&o.material.name==='Fountain show'){
      o.material.uniforms.night=palette.night
      o.material.uniforms.seconds=palette.time
      return
    }
    if(!(o instanceof T.Mesh))return
    const m=o.material
    if(!(m instanceof T.MeshStandardMaterial))return
    if(m.name==='Fountain pool')return lightPool(m,palette)
    if(m.userData.landmarkFinish!==undefined)dress(m,palette,id)
  })
}

/** The material of one finish for the far landmarks, many sites to a mesh. */
export function skylineMaterial(m:T.MeshStandardMaterial,palette:Palette,sites:T.DataTexture){
  dress(m,palette,sites)
  return m
}

function dress(m:T.MeshStandardMaterial,palette:Palette,id:string|T.DataTexture){
  const kind=m.userData.landmarkFinish as number,joined=typeof id!=='string'
  const pane=kind===1?1:0
  const key=pane?'glazing':kind===8?'lights':'masonry'
  m.name=(joined?'Skyline · ':'Landmark · ')+key
  m.customProgramCacheKey=()=>'landmark-'+(joined?'joined-':'standard-')+key
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{...palette.common(),facadeColor:{value:palette.textures.facadeColor},
      pane:{value:pane},finishKind:{value:kind}},joined?{siteTable:{value:id}}:{scheme:{value:blockType(id)},basin:{value:basinOf(id)}})
    shader.vertexShader=(pane?'attribute vec4 windowData; ':'')+
      (joined?'attribute float siteSlot; uniform highp sampler2D siteTable; flat varying vec2 siteKind;\n':'')+
      'varying vec3 modelLocal; varying vec3 modelNorm; varying vec3 modelWorld; varying vec4 bay;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        ${joined?'vec4 site=texelFetch(siteTable,ivec2(int(siteSlot),0),0);':''}
        modelLocal=position${joined?'-site.xyz':''};
        ${joined?'siteKind=vec2(mod(site.w,32.),floor(site.w/32.));':''}
        bay=${pane?'windowData':'vec4(0.)'};
        modelNorm=normal;
        modelWorld=(modelMatrix*vec4(position,1.)).xyz;
      `)
    shader.fragmentShader=(joined?joinedHeader:header)+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        bool pool=basin>.5&&pane>.5&&modelNorm.y>.95&&modelLocal.y<2.7;
        ${pane?glazing:kind===8?luminaire:masonry}
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        if(pool)material.specularColor=vec3(.02037);
      `)
      .replace('#include <opaque_fragment>',`
        if(night>.01&&finishKind!=8.&&!pool)outgoingLight+=architectural(diffuseColor.rgb)*(pane>.5?night:1.);
        if(pool&&basin>1.5)outgoingLight+=night*diffuseColor.rgb*vec3(.5,.62,.72);
        #include <opaque_fragment>
      `)
  }
}
