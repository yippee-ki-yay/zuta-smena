import * as T from 'three'
import {RoadMirror,wetHeader} from './reflections'
import {CityLighting,lampHeader} from './lighting'
import {asphaltHeader,citySurfaces,coveredLighting,facadeArray,facadeNames,roomHeader,surfaceHeader} from './city-surfaces'
import {potholeKind,potholeShader} from './potholes'
import {NOVI} from './novi/families'
import {axisOf,cellOf,kits,skins} from './quarters/families'
import {hasSites} from './waterfront/ground'
import {isWaterfrontFace,waterfrontHeaders,waterfrontShade} from './waterfront/facades'
import {footwayShader,stoneHeader} from './city-things/surface'
import type {Batch} from './mesh'
import {fit} from './device'
import {trimSlice,type CityCell} from './render/city-cells'
import {clipRanges,vertexSphere} from './render/mesh-bounds'

function attributes(b:Batch){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(b.pos,3))
  g.setAttribute('normal',new T.BufferAttribute(b.norm,3,true))
  g.setAttribute('color',new T.BufferAttribute(b.color,3,true))
  g.setAttribute('uv',new T.BufferAttribute(b.uv,2))
  g.setAttribute('kind',new T.BufferAttribute(b.kind,1))
  g.setIndex(new T.BufferAttribute(b.index,1))
  return g
}
export function geometry(b:Batch){
  const g=attributes(b)
  g.boundingSphere=vertexSphere(b.pos)
  return g
}
// Shells share a single upload. Packed trim cells upload independently
// when first visible. Both are disposed together when the block is evicted.
export function addBuildings(parent:T.Object3D,b:Batch,cells:CityCell[],mat:T.Material){
  if(!cells.length){
    const mesh=addBatch(parent,b,mat,true)
    return mesh?[mesh]:[]
  }
  const buffers=cells[0].vertices?undefined:attributes(b)
  return cells.map((cell,i)=>{
    const {start,count,min,max}=cell
    const g=!buffers?attributes(trimSlice(b,cell)):i===0?buffers:new T.BufferGeometry()
    if(buffers&&i){
      for(const [key,attr] of Object.entries(buffers.attributes))g.setAttribute(key,attr)
      g.setIndex(buffers.index)
    }
    g.setDrawRange(buffers?start:0,count)
    g.boundingBox=new T.Box3(new T.Vector3(...min),new T.Vector3(...max))
    g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
    const mesh=new T.Mesh(g,mat)
    mesh.castShadow=mesh.receiveShadow=true
    mesh.matrixAutoUpdate=false
    clipRanges(mesh)
    parent.add(mesh)
    return mesh
  })
}
export function addBatch(parent:T.Object3D,b:Batch,mat:T.Material,cast=false,receive=true){
  if(!b.index.length)return
  const mesh=new T.Mesh(geometry(b),mat)
  mesh.castShadow=cast;mesh.receiveShadow=receive
  mesh.matrixAutoUpdate=false
  clipRanges(mesh)
  parent.add(mesh);return mesh
}
export function destroy(root:T.Object3D,owned:T.Material[]=[]){
  root.removeFromParent()
  root.traverse(c=>{if(c instanceof T.Mesh&&!c.userData.shared)c.geometry.dispose()})
  for(const m of owned){
    m.userData.local?.forEach((t:T.Texture)=>{t.image?.close?.();t.dispose()})
    m.dispose()
  }
}
type Uniforms=Record<string,{value:any}>
function texture(bitmap:ImageBitmap,color:boolean){
  const t=new T.Texture(bitmap)
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace
  t.flipY=false;t.anisotropy=color?4:2;t.needsUpdate=true
  return t
}

// The two-sided decks cast shadows onto the roads beneath them. A PCF
// footprint spans more depth than the regular bias on these broad sloping
// receivers. Compute its world-space half width from the sun's orthographic
// projection, and offset only the deck, coping and elevated road paint.
const deckShadows=`
  #include <shadowmap_vertex>
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    if(kind==4.||kind==16.||kind==17.){
      mat4 sunMap=directionalShadowMatrix[0];
      vec3 lightAxis=normalize(-vec3(sunMap[0].z,sunMap[1].z,sunMap[2].z));
      float facing=dot(lightAxis,shadowWorldNormal);
      float scale=length(vec3(sunMap[0].x,sunMap[1].x,sunMap[2].x));
      float texelM=1./(scale*directionalLightShadows[0].shadowMapSize.x);
      float footprint=1.56*texelM*sqrt(max(0.,1.-facing*facing));
      float bias=directionalLightShadows[0].shadowNormalBias;
      float lift=sign(facing)*max(bias,footprint);
      vDirectionalShadowCoord[0]+=sunMap*vec4(shadowWorldNormal*(lift-bias),0.);
    }
  #endif
`

// Keep streamed geometry in one draw per batch. Feed per-texel parameters
// into Three's standard GGX path, including its shadows and prefiltered sky.
function shader(id:string,params:Uniforms,shared:string,shade:string,planar=false,double=false){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:double?T.DoubleSide:T.FrontSide})
  mat.name='City · '+id
  mat.customProgramCacheKey=()=>'city-standard-'+id
  mat.onBeforeCompile=program=>{
    Object.assign(program.uniforms,params)
    program.vertexShader=`
      attribute float kind;
      varying vec2 tex;
      varying vec3 worldP,worldN;
      varying float code;
    `+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      tex=uv;
      vec4 localP=vec4(position,1.);
      #ifdef USE_INSTANCING
        localP=instanceMatrix*localP;
      #endif
      worldP=(modelMatrix*localP).xyz;
      worldN=transformedNormal*mat3(viewMatrix);
      code=kind;
    `)
    if(id==='street'||id==='paint')program.vertexShader=program.vertexShader.replace('#include <shadowmap_vertex>',deckShadows)
    program.fragmentShader=`
      varying vec2 tex;
      varying vec3 worldP,worldN;
      varying float code;
      uniform float night,rain,seconds;
      ${lampHeader}
      ${surfaceHeader}
      ${planar?wetHeader:''}
      ${shared}
    `+program.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        vec2 surfaceUV=tex;
        vec2 slope=vec2(0.);
        float film=0.;
        bool graded=false;
        float c=floor(code+.5);
        ${shade}
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(graded){
          // Road paint can be wound in either direction and has explicit
          // vertical vertex normals. Its actual plane follows the street.
          vec3 n=cross(dFdx(vViewPosition),dFdy(vViewPosition));
          if(dot(n,n)>1e-19)normal=normalize(n);
          nonPerturbedNormal=normal;
        }
        normal=surfaceNormal(normal,-vViewPosition,surfaceUV,slope,graded?1.:faceDirection);
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        // Fresnel reflectance at normal incidence for a thin water film.
        material.specularColor=mix(material.specularColor,vec3(.02037),film);
      `)
      .replace('#include <lights_fragment_maps>',`
        #include <lights_fragment_maps>
        ${planar?`radiance=planarRadiance(radiance,worldP,geometryNormal*mat3(viewMatrix),material.roughness,film,1.);`:''}
        ${id==='paint'?`if(c==18.){${coveredLighting}}`:''}
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*streetPool(worldP)*(.49+.56*max(worldN.y,0.));
        #include <opaque_fragment>
      `)
  }
  return mat
}

const wallHeaders=roomHeader+`
  uniform sampler2D stone,tiles,letters;
  // The atlas repeats, but adjacent rooms and shops can light independently.
  vec3 roomSeed(vec2 id){
    vec3 a=fract(id.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yxz+33.33);
    return fract((a.xxy+a.yzz)*a.zyx);
  }
  vec3 windowLight(float style,float glazing,vec3 paint){
    bool office=style==8.||style==9.;
    float bays=style==8.?5.:style==9.?7.:style==10.?1.:style==11.?2.:3.;
    vec2 grid=tex*vec2(bays,2.);
    vec2 unit=fract(grid);
    vec3 room=roomSeed(floor(grid));
    float lit=smoothstep(.52,.92,room.x);
    vec2 edge=min(unit,1.-unit);
    float opening=glazing*smoothstep(.028,.111,edge.y);
    if(style==8.){
      // The continuous glass curtain wall has opaque spandrels and mullions.
      opening*=smoothstep(.026,.084,edge.x)*(1.-smoothstep(.68,.741,unit.y));
      opening*=smoothstep(.018,.154,paint.g);
    }else if(style!=9.)opening*=smoothstep(.008,.08,edge.x);
    if(lit*opening<.001)return vec3(0.);
    vec2 local=vec2(1.-unit.x,unit.y);
    float depth=roomDepth(local,worldP-cameraPosition,worldN,room.z);
    float shade=mix(unit.x,1.-unit.x,step(.5,room.z));
    float light=depth*(.44+.48*smoothstep(.08,.78,unit.y));
    if(office){
      float tube=smoothstep(.55,.59,unit.y)*(1.-smoothstep(.602,.647,unit.y));
      light=.085+.84*light+.26*tube*smoothstep(.06,.16,edge.x);
    }else{
      light*=.48+.52*smoothstep(.14,.195,shade-.205*room.y);
      light+=.097*smoothstep(.58,.89,unit.y);
    }
    vec3 warm=vec3(1.,.54,.248),cool=vec3(.62,.806,1.);
    vec3 tint=mix(warm,cool,smoothstep(.51,.97,room.y+(office?.24:0.)));
    return tint*lit*opening*light*(.55+.45*room.z);
  }
  vec3 displayLight(vec3 paint,float strength,float type){
    // Keep the display case dark around the edges and let its actual lamps,
    // lettering and pale shelves carry the highlights.
    float brightness=dot(paint,vec3(.24,.69,.07));
    float lamp=smoothstep(.29,.82,brightness);
    vec3 shop=roomSeed(floor(tex)+vec2(.5,.5));
    float level=.68+.36*shop.x;
    if(type==34.||type==36.){
      // A changing wash from the phone demo and travel agency screens.
      vec4 box=type==34.?vec4(.37,.43,.516,.724):vec4(.327,.411,.716,.746);
      vec2 edge=min(fract(tex)-box.xy,box.zw-fract(tex));
      float monitor=smoothstep(-.018,.034,min(edge.x,edge.y));
      float slide=sin((seconds+shop.z*13.)*.53);
      paint*=mix(vec3(1.),mix(vec3(.83,1.14,1.4),vec3(1.32,.98,.87),.5+.46*slide),monitor);
      level+=.26*monitor;
    }
    float side=smoothstep(.018,.108,min(fract(tex.x),1.-fract(tex.x)));
    float glow=(.52+.39*side+.86*lamp)*level;
    bool warm=type==17.||type==19.||(type>=22.&&type<=24.)||type==38.||type==43.||type==45.||type>=48.;
    bool cool=type==18.||type==32.||type==34.||type==37.||type==42.||type==46.;
    float temperature=warm?.27*shop.y:cool?.76+.24*shop.y:shop.y;
    vec3 tone=mix(vec3(1.06,.765,.49),vec3(.896,.968,1.065),temperature);
    return paint*strength*mix(vec3(1.,.89,.74),tone*glow,night);
  }
  vec3 samplePanel(float layer,vec2 at,vec2 tiling,vec2 cell,out vec3 finish){
    vec2 pad=vec2(.007,.009);
    vec2 q=(mix(pad,1.0-pad,fract(at))+cell)/tiling;
    vec2 dx=dFdx(at)/tiling,dy=dFdy(at)/tiling;
    finish=unpackSurface(textureGrad(citySurface,vec3(q,layer),dx,dy).rgb);
    return textureGrad(facadeColor,vec3(q,layer),dx,dy).rgb;
  }
`
// Each flat in a Novi Beograd slab closes its own rollers. The sheet only
// holds bare windows. The storey picks one of its two rows at random and the
// blind over every opening gets its own height and colour, so a wall of two
// hundred flats has no repeat. The quarters across the river use the same
// sheets, and get the wear of an old street from the scan of a wall.
const list=(values:number[])=>`float[](${values.map(v=>v.toFixed(3)).join(',')})`
const kitHeaders=`
  const float kitCell[${kits.length}]=${list(kits.map(cellOf))};
  const float kitSill[${kits.length}]=${list(kits.map(f=>f.sill/3))};
  const float kitHead[${kits.length}]=${list(kits.map(f=>f.head/3))};
  const float kitWindows[${kits.length}]=${list(kits.map(f=>f.windows))};
  const float skinRow[${skins.length}]=${list(skins.map(f=>f.row??-1))};
  const float skinAxis[${skins.length}]=${list(skins.map(axisOf))};
  const float skinBase[${skins.length}]=${list(skins.map(f=>f.base))};
  const float skinSoot[${skins.length}]=${list(skins.map(f=>f.soot))};
  const float skinLoss[${skins.length}]=${list(skins.map(f=>f.loss))};
  const float skinRolls[${skins.length}]=${list(skins.map(f=>f.rolls))};
  const float skinBars[${skins.length}]=${list(skins.map(f=>+!!f.bars))};
  float cloudy(vec2 p){
    vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
    return mix(mix(roomSeed(i).x,roomSeed(i+vec2(1.,0.)).x,f.x),mix(roomSeed(i+vec2(0.,1.)).x,roomSeed(i+vec2(1.)).x,f.x),f.y);
  }
  // Weather on render: broad stains, streaks under the eaves, plaster gone
  // from the foot of the wall, the finish of the ground floor and a few tags.
  void weather(int skin,vec2 bay,float v,float cover,float open,inout vec3 paint,inout vec3 finish){
    float block=floor(bay.y/64.),level=bay.y-64.*block,high=(level+v)*3.05,metre=fract(tex.x*3.)*skinAxis[skin];
    vec2 wall=vec2(abs(worldN.z)>.69?worldP.x:worldP.z,worldP.y);
    float blot=.62*cloudy(wall*vec2(.29,.35)+90.)+.38*cloudy(wall*vec2(1.1,1.3)+40.);
    float run=mix(cloudy(vec2(wall.x*4.6,wall.y*.23)+300.),.5,smoothstep(.12,.5,fwidth(wall.x)));
    float soot=skinSoot[skin]*(.35+.3*block),skinny=max(cover,.35*(1.-open));
    paint*=mix(vec3(1.),vec3(.66,.63,.6),clamp(soot*(.75*smoothstep(.5,.92,run)*smoothstep(.2,.7,blot)+.6*smoothstep(.38,.75,blot)),0.,1.)*skinny);
    // Splashes from the pavement darken the lowest metre.
    paint*=1.-(.12+.16*soot)*(1.-smoothstep(.1,1.5,high))*skinny;
    if(level>.5&&skinLoss[skin]<.3)return;
    float grain=texture2D(stone,wall*.37).r*5.6,base=skinBase[skin];
    if(level<.5){
      if(base==1.){
        // Horizontal joints of the rusticated ground floor.
        float course=fract(v*8.),w=fwidth(v*8.),line=(1.-smoothstep(.05,.09+w,course))*(1.-smoothstep(.3,.8,w));
        paint*=1.-.42*line*cover;
        paint*=1.-.1*cover;
      }else if(base==2.){
        vec2 slab=vec2(metre/.62,v*7.),w=fwidth(slab),edge=min(fract(slab),1.-fract(slab));
        float joint=1.-min(smoothstep(0.,.025+w.x,edge.x),smoothstep(0.,.04+w.y,edge.y));
        vec3 stoneTone=mix(vec3(.2,.18,.155),vec3(.27,.245,.205),roomSeed(floor(slab)+bay).x)*(.75+.28*grain);
        paint=mix(paint,stoneTone*(1.-.3*joint*(1.-smoothstep(.2,.7,w.x))),cover);
      }
      if(base>0.)paint=mix(paint,vec3(.115,.11,.104)*(.7+.35*grain),cover*(1.-smoothstep(.14,.146,v)));
      if(skinBars[skin]>0.&&open>.5&&v<.9){
        float bar=abs(fract(metre/.13)-.5),w=fwidth(metre/.13),rail=abs(fract(v*5.)-.5);
        float iron=max(smoothstep(.36-w,.36+w,bar)*(1.-smoothstep(.4,1.2,w)),smoothstep(.465,.475,rail));
        paint=mix(paint,vec3(.16,.165,.16),.92*iron);finish.z=mix(finish.z,.6,iron);
      }
    }
    // Brick shows where the plaster has fallen, close to the ground first.
    float loss=skinLoss[skin]*(.55+.25*block)*(1.-smoothstep(.1,3.4,high))+.1*skinLoss[skin];
    float bare=cover*smoothstep(.93-.5*loss,.96-.5*loss,blot+.35*(grain-1.))*step(.02,loss);
    if(bare>.01){
      vec2 brick=vec2(wall.x*4.+.5*mod(floor(wall.y*13.),2.),wall.y*13.);
      vec2 edge=min(fract(brick),1.-fract(brick));
      float mortar=1.-min(smoothstep(.02,.07,edge.x),smoothstep(.05,.16,edge.y));
      vec3 clay=mix(vec3(.25,.105,.062),vec3(.35,.165,.1),roomSeed(floor(brick)).x);
      paint=mix(paint,mix(clay,vec3(.36,.33,.29),.8*mortar*(1.-smoothstep(.2,.6,fwidth(brick.y)))),bare);
      finish.z=mix(finish.z,.95,bare);
    }
    // One bay in seven carries a tag. It is a drawing on the last sheet.
    vec3 mark=roomSeed(bay+vec2(31.,float(skin)));
    if(level<.5&&mark.x<.05+.045*block&&cover>.3){
      vec2 at=vec2((metre-.25-mark.y*.5)/1.7,(high-.35-.5*mark.z)/1.35);
      if(min(at.x,at.y)>.01&&max(at.x,at.y)<.99){
        vec2 q=vec2(.5+(.8+.2*at.x)*.5,(.5+(.05+.43*at.y+(mark.z<.5?0.:.465))*.5)*.5);
        vec2 dx=dFdx(wall)*.06,dy=dFdy(wall)*.06;
        float ink=smoothstep(.4,.6,textureGrad(citySurface,vec3(q,23.),dx,dy).a);
        paint=mix(paint,mark.y<.4?vec3(.03):textureGrad(facadeColor,vec3(q,14.),dx,dy).rgb*mix(vec3(.7),vec3(.8,1.6,1.9),mark.y),ink*.86);
      }
    }
  }
  vec3 kitPanel(int family,vec3 tint,out vec3 finish,out float glazing){
    int skin=family-${kits.length-skins.length};
    float k=kitCell[family],storey=floor(tex.y*2.+.0001),v=clamp(tex.y*2.-storey,0.,1.);
    vec2 bay=vec2(floor(tex.x*3.),storey);
    float row=skin<0||skinRow[skin]<0.?step(.5,roomSeed(bay+vec2(k*7.,3.)).y):skinRow[skin];
    vec2 at=vec2(fract(tex.x),(row+clamp(v,.004,.996))*.5);
    vec2 cell=vec2(mod(k,2.),1.-floor(mod(k,4.)*.5)),sheet=vec2(2.);
    vec2 q=(mix(vec2(.002),vec2(.998),at)+cell)/sheet,dx=dFdx(tex)/sheet,dy=dFdy(tex)/sheet;
    vec4 relief=textureGrad(citySurface,vec3(q,17.+floor(k*.25)),dx,dy);
    vec3 paint=textureGrad(facadeColor,vec3(q,8.+floor(k*.25)),dx,dy).rgb;
    finish=unpackSurface(relief.rgb);
    float open=smoothstep(.7,.93,relief.a),cover=1.-min(1.,2.*abs(relief.a-.5));
    glazing=open*(1.-smoothstep(.22,.42,finish.z));
    paint*=mix(vec3(1.),tint,cover);
    if(open>.01&&kitHead[family]>0.){
      float n=kitWindows[family],sill=kitSill[family],head=kitHead[family];
      vec3 flat_=roomSeed(vec2(floor(tex.x*n),storey)+vec2(11.,k));
      vec3 home=roomSeed(vec2(floor(tex.x*3.),storey)+vec2(5.,k+29.));
      float drop=flat_.x<(skin<0?.4:1.-.6*skinRolls[skin])?0.:flat_.x<.56?1.03:.12+.8*flat_.y;
      float edge=head-drop*(head-sill),w=max(fwidth(v),.0015);
      float shut=open*smoothstep(edge-w,edge+w,v)*step(.001,drop);
      if(shut>0.){
        vec3 blind=home.z<.4?vec3(.66,.66,.63):home.z<.58?vec3(.5,.47,.39):home.z<.74?vec3(.33,.2,.12):home.z<.86?vec3(.47,.34,.16):home.z<.94?vec3(.32,.37,.4):vec3(.17,.27,.22);
        float slat=fract(v*56.),fade=1.-smoothstep(.12,.42,w*56.);
        blind*=.9+.16*home.x+.13*fade*(slat-.5)-.32*fade*smoothstep(.86,.95,slat);
        blind*=1.-.42*smoothstep(head-.075,head,v);
        blind*=1.-.5*(1.-smoothstep(edge+.008,edge+.014,v));
        paint=mix(paint,blind,shut);
        finish=mix(finish,vec3(0.,.26*fade*(slat-.5),.52),shut);
        glazing*=1.-shut;
      }
    }
    if(skin>=0)weather(skin,bay,v,cover,open,paint,finish);
    return paint;
  }
`
const wallShader=`
  vec3 patina=vec3(1.);
  vec3 sheet=vec3(0.,0.,.79);
  if(c>0.5&&c<12.5){
    float style=c-1.;
    vec2 cell=vec2(mod(style,2.),1.-floor(mod(style,4.)*.5));
    patina=samplePanel(floor(style*.25),tex,vec2(2.),cell,sheet);
    float glazing=1.-smoothstep(.25,.57,sheet.z);
    if(style==8.)metalnessFactor=glazing*.14;
    if(night>.01&&glazing>.01)totalEmissiveRadiance+=night*windowLight(style,glazing,patina);
    patina*=mix(1.18,.84,glazing);
  }else if(c==15.||c==29.){
    patina=.47+texture2D(stone,tex).rgb*3.07;
    sheet=finishAt(8.,tex);
  }else if(c>=17.&&c<=24.){
    float i=c-17.;
    vec2 cell=vec2(mod(i,2.),3.-floor(i/2.));
    patina=samplePanel(3.,tex,vec2(2.,4.),cell,sheet);
    totalEmissiveRadiance+=displayLight(patina,night*.65+.12,c);
  }else if(c>=${NOVI}.&&c<${NOVI+kits.length}.){
    // The vertex colour is the building tint times the shade at its foot.
    // Across the river the tints are darker than white, so there the colour
    // is the tint alone and the weather above adds the shade.
    float foot=c<${NOVI+kits.length-skins.length}.?max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)):1.,glazing;
    vec3 tint=diffuseColor.rgb/max(foot,.001);
    diffuseColor.rgb=vec3(foot);
    patina=kitPanel(int(c)-${NOVI},tint,sheet,glazing);
    if(night>.01&&glazing>.01)totalEmissiveRadiance+=night*windowLight(3.,glazing,patina);
  }else if(${isWaterfrontFace}){${waterfrontShade}
  }else if(c>=32.&&c<=55.){
    float i=mod(c-32.,8.);
    vec2 cell=vec2(mod(i,2.),3.-floor(i/2.));
    patina=samplePanel(floor(c*.125),tex,vec2(2.,4.),cell,sheet);
    totalEmissiveRadiance+=displayLight(patina,.19+night*.86,c);
  }else if(c>=56.&&c<=63.){
    float i=c-56.;
    vec2 cell=vec2(mod(i,4.),1.-floor(i/4.));
    patina=samplePanel(7.,tex,vec2(4.,2.),cell,sheet);
    if(i==4.||i==5.||i==7.)totalEmissiveRadiance+=patina*night*vec3(.84,.51,.31);
    patina*=1.06;
  }else if(c==64.){
    // Display reveals, ledges and soffits pick up light from the shop.
    sheet=finishAt(8.,tex*vec2(2.,1.));
    sheet.xy*=.17;
    float pool=.56+.64*smoothstep(.18,1.,tex.y);
    patina*=pool;
    totalEmissiveRadiance+=diffuseColor.rgb*pool*(.13+night*.38)*vec3(1.,.904,.82);
  }else if(c==65.){
    sheet=finishAt(14.,tex*vec2(2.,1.));
    sheet.xy*=.17;
    sheet.z=.28;
    metalnessFactor=.52;
    totalEmissiveRadiance+=diffuseColor.rgb*night*.115;
  }else if(c==66.){
    totalEmissiveRadiance+=diffuseColor.rgb*(.9+2.5*night);
  }else if(c==67.||c==68.){
    // Printed canvas follows the same folds and valance as its frame.
    sheet=finishAt(8.,tex);
    sheet.xy*=.25;
    sheet.z=.82;
    float edge=abs(fract(tex.x)-.5);
    float aa=clamp(fwidth(tex.x)*.65,.003,.26);
    float stripe=smoothstep(.25-aa,.25+aa,edge);
    if(c==68.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.796,.742,.628),stripe);
    float seam=smoothstep(.465-aa,.465+aa,edge);
    patina=vec3((.86+.2*tex.y-.11*seam)*(.98+.047*cos(6.283*tex.x)));
    totalEmissiveRadiance+=diffuseColor.rgb*night*.075;
  }else if(c==28.){
    patina=texture2D(tiles,tex).rgb*vec3(3.2,6.,11.)+.13;
    sheet=finishAt(9.,tex);
    sheet.xy*=.67;
  }else if(c==31.){
    patina=texture2D(letters,vec2(tex.x,1.-tex.y)).rgb;
    totalEmissiveRadiance+=patina*(.22+night*.95);
    sheet=finishAt(14.,tex*vec2(3.,1.));
    sheet.xy*=.19;
  }else{
    // Project weathering in metres so deep balcony reveals and short pieces
    // of moulding carry the same grain as an uninterrupted cornice.
    surfaceUV=(abs(worldN.y)>.62?worldP.xz:abs(worldN.z)>.69?worldP.xy:worldP.zy)*.43;
    sheet=finishAt(8.,surfaceUV);
    sheet.xy*=.38;
  }
  float damp=rain*(c>=64.&&c<=66.?.025:.18+.72*max(0.,worldN.y));
  roughnessFactor=clamp(sheet.z*(1.-damp*.49),.094,1.);
  slope=sheet.xy*(1.-damp*.36);
  diffuseColor.rgb*=patina*(1.-damp*.21);
`

const groundHeaders=asphaltHeader+stoneHeader+`
  uniform sampler2D grass,concrete,control;
  uniform vec2 origin;
  uniform float bare;
`
const groundShader=`
  vec2 p=worldP.xz;
  surfaceUV=p;
  vec3 ctrl=texture2D(control,(p-origin)/512.0).rgb;
  if(ctrl.b>.48)discard;
  // The nearest texel, unblended: it names the surface.
  vec4 near=textureLod(control,(floor((p-origin)*2.)+.5)/1024.,0.);
  float foot=max(length(dFdx(p)),length(dFdy(p)));
  if(c<.5&&near.b>.447)diffuseColor.rgb*=stoneStreet(p,near.rgb,ctrl.b,ctrl.g,foot,rain,slope,roughnessFactor,film);
  else if(c<.5){
    // Two tracks per surveyed lane are baked into the lower blue range.
    float tracks=smoothstep(.014,.36,ctrl.b);
    diffuseColor.rgb*=lanePaving(p,rain,seconds,tracks,slope,roughnessFactor,film)*mix(.46,1.,ctrl.g);
#ifdef CITY_SNOW
  snowOpen=mix(.74,.07,tracks);
#endif
  }else if(near.b>.39&&near.b<.40&&near.r>.77&&near.r<.8){
    // Coarse, pale pebble beaches. Break up the aggregate at two scales.
    float stone=texture2D(cracked,p*1.26).r;
    float wash=texture2D(cracked,p*.09).g;
    vec3 grit=finishAt(11.,p*.77);
    diffuseColor.rgb*=mix(vec3(.32,.27,.21),vec3(.73,.63,.48),smoothstep(.08,.32,stone))*
      (.76+1.1*wash)*ctrl.g*(1.-rain*.36);
    slope=grit.xy*1.53;
    roughnessFactor=.91-rain*.32;
    film=rain*.27;
  }else if(origin.x==-1536.&&origin.y==-512.&&ctrl.b>.23&&ctrl.b<.35){
    // Crushed stone landing and compacted haul roads on Sajmište. The
    // staging area is a construction site, not a continuous tiled footway.
    vec3 coarse=finishAt(11.,p*.18);
    float grit=texture2D(cracked,p*.18).r;
    float dust=smoothstep(.15,.31,texture2D(cracked,p*.018).r);
    vec3 aggregate=mix(vec3(.47,.51,.56),vec3(1.29,1.01,.73),ctrl.r);
    diffuseColor.rgb*=aggregate*grit*(.73+dust*.39)*ctrl.g*(1.-.36*rain);
    slope=coarse.xy*(1.7-rain*.58);
    roughnessFactor=coarse.z*(1.-rain*.46);
    film=rain*.35;
  }else{
    float hard=smoothstep(.17,.84,ctrl.r);
#ifdef CITY_SNOW
  snowOpen=mix(1.,.66,hard);
#endif
    vec3 turf=texture2D(grass,p*.24).rgb*vec3(.64,1.13,.72);
    vec3 pave=texture2D(concrete,p*.28).rgb*vec3(1.05,1.155,1.28);
    vec3 field=finishAt(13.,p*.24);
    vec3 slab=finishAt(12.,p*.28);
    float stain=hard*(1.-smoothstep(.15,.307,texture2D(cracked,p*.039).r));
    slope=mix(field.xy,slab.xy,hard)*(1.-.49*rain*hard);
    roughnessFactor=mix(field.z*.85+.176,slab.z*(1.-rain*(.35+.32*stain)),hard);
    film=rain*hard*(.32+.4*stain);
    float rough=texture2D(cracked,p*.31).r,patchy=texture2D(cracked,p*.021).g;
    // Mown grass is neither one colour nor one length across a quarter.
    float dry=smoothstep(.13,.33,texture2D(cracked,p*.0093).r+.33*(patchy-.2));
    vec3 lawn=turf*mix(vec3(.7,.84,.72),vec3(1.08,.95,.74),dry)*(.66+1.3*patchy);
    vec3 cover=mix(lawn,pave*(1.09-(.18+.137*rain)*stain),hard);
    // Land nobody tends: weeds gone to straw between patches of trodden soil.
    float wild=smoothstep(.09,.14,ctrl.r)*(1.-hard);
    if(wild>.01){
      float worn=smoothstep(.18,.27,.55*texture2D(cracked,p*.027).g+.45*rough);
      vec3 weeds=lawn*vec3(1.28,1.,.66),dirt=vec3(.3,.235,.158)*(.5+2.1*rough);
      cover=mix(cover,mix(weeds,dirt,.82*worn),wild);
    }
    if(origin.x<-1500.){
      // Novi Beograd. Weathered asphalt on the paths and car parks, painted
      // courts, and tracks of bare earth with a ragged edge in the lawns.
      float earth=smoothstep(.045,.115,ctrl.b+.19*(rough-.2))*(1.-smoothstep(.18,.24,ctrl.b));
      cover=mix(cover,vec3(.196,.148,.098)*(.5+2.3*rough),earth*.86);
      float lot=smoothstep(.2,.3,ctrl.b+.1*(rough-.2));
      if(lot>.01){
        vec2 bump;float grit,water;
        vec3 tar=lanePaving(p,rain,seconds,0.,bump,grit,water)*(1.56+.7*patchy);
        cover=mix(cover,tar,lot);
        slope=mix(slope,bump,lot);roughnessFactor=mix(roughnessFactor,grit,lot);film=mix(film,water,lot);
      }
    }
    if(origin.x>-1100.){${footwayShader}}
    if(bare>.5){
      // Building plots by the rivers: dug earth, rubble and dusty haul roads.
      float site=smoothstep(.385,.425,ctrl.b);
      float grit=texture2D(cracked,p*.21).r,spread=texture2D(cracked,p*.017).g;
      float haul=smoothstep(.55,.82,ctrl.r+.5*(spread-.2)+.3*(grit-.2));
      vec3 soil=mix(vec3(.3,.215,.135),vec3(.5,.41,.29),haul)*(.52+1.5*grit+1.1*spread);
      vec3 rough=finishAt(11.,p*.21);
      cover=mix(cover,soil,site);
      slope=mix(slope,rough.xy*(1.7-rain*.6),site);
      roughnessFactor=mix(roughnessFactor,rough.z*(1.-rain*.46),site);
      film=mix(film,rain*.42*(1.-haul),site);
    }
    diffuseColor.rgb*=cover*ctrl.g*mix(1.,.68,rain);
  }
`

const streetHeaders=asphaltHeader+`
  uniform sampler2D stone,concrete;
  uniform float trafficTime;
`
const streetShader=`
#ifdef CITY_SNOW
  snowOpen=c>=6.&&c<=15.?0.:c>=40.?.1:c==4.?.42:.8;
#endif
  if(c>=40.&&c<=43.){
    // Road hardware. Masking the circular covers in the shader leaves
    // their exact footprints on the same asphalt with no decal fringe.
    float k=c-40.;
    vec2 cell=vec2(mod(k,2.),floor(k*.5));
    if((k==0.||k==3.)&&length(tex-.5)>.475)discard;
    surfaceUV=(cell+.009+tex*.982)*.5;
    vec4 steel=texture(citySurface,vec3(surfaceUV,16.));
    vec3 top=unpackSurface(steel.rgb);
    float pit=smoothstep(.047,.31,steel.a);
    float speck=texture2D(cracked,worldP.xz*.47).r;
    diffuseColor.rgb*=vec3(.91,.876,.835)*(.025+steel.a*steel.a*2.74)*(.72+1.39*speck);
    metalnessFactor=pit*.63;
    roughnessFactor=clamp(top.z*(1.-.46*rain),.17,.96);
    slope=top.xy;
    graded=true;
    film=rain*.39;
  }else if(c==2.||c==3.||c==17.){
    surfaceUV=tex*(c==3.?1.:.55);
    vec3 stonework=finishAt(8.,surfaceUV);
    vec3 color=texture2D(stone,surfaceUV).rgb;
    if(c!=3.){
      float delta=fract(tex.x+.5)-.5;
      float fw=max(fwidth(tex.x),.0001);
      float joint=(1.-smoothstep(.006,.009+fw*.67,abs(delta)))*(1.-smoothstep(.085,.39,fw));
      float dirt=smoothstep(.12,.30,texture2D(cracked,tex*.53).r);
      float stain=smoothstep(.13,.34,texture2D(cracked,worldP.xz*.54).r);
      float cut=fract(sin(dot(floor(worldP.xz*.87),vec2(8.916,73.112)))*2121.182);
      float base=max(0.,1.-worldN.y*worldN.y);
      float edge=1.-smoothstep(.0,.046,abs(tex.y-.115)-.062);
      diffuseColor.rgb*=(.3+1.76*color.r+.12*dirt)*(.71+.15*stain+.09*cut+.05*edge)*(1.-.53*joint);
      diffuseColor.rgb*=1.-.28*base*(1.-smoothstep(.03,.24,tex.y));
      stonework.x-=joint*sign(delta)*.27;
    }else diffuseColor.rgb*=color*3.8;
    slope=stonework.xy*.82;
    float damp=rain*(.18+.82*max(0.,worldN.y));
    roughnessFactor=stonework.z*(1.-.49*damp);
    diffuseColor.rgb*=1.-.28*damp;
  }else if(c==16.){
    surfaceUV=worldP.xz*.28;
    vec3 slab=finishAt(12.,surfaceUV);
    diffuseColor.rgb*=texture2D(concrete,surfaceUV).rgb*(2.15-.6*rain);
    slope=slab.xy*(1.-.49*rain);
    roughnessFactor=slab.z*(1.-.52*rain);
    film=rain*.54;
  }else if(c==4.){
    surfaceUV=worldP.xz;
    diffuseColor.rgb*=pavingAt(surfaceUV,rain,seconds,slope,roughnessFactor,film);
  }else if(c>=6.&&c<=11.){
    float phase=mod(trafficTime+16.*step(8.5,code),32.);
    float current=phase<12.8?2.:(phase<15.?1.:0.);
    float lamp=mod(c,3.);
    vec3 glass=lamp<.5?vec3(1.,.007,.001):lamp<1.5?vec3(1.,.34,.001):vec3(.001,.96,.24);
    diffuseColor.rgb=vec3(.004)+glass*.018;
    roughnessFactor=.32;
    if(abs(current-lamp)<.1)totalEmissiveRadiance+=glass*(2.85+night);
  }else if(c==12.||c==13.){
    totalEmissiveRadiance+=vec3(1.,.73,.32)*(c==13.?1.9:night*4.7);
    roughnessFactor=.23;
  }else{
    vec3 grain=finishAt(14.,tex);
    bool rail=c==14.||c==15.;
    metalnessFactor=rail?.83:.12;
    roughnessFactor=(c==15.?.25:c==14.?.42:.61)+(grain.z-.44)*.55;
    roughnessFactor*=1.-.27*rain;
    slope=grain.xy*(rail?.53:.23);
  }
`
const paintShader=`
#ifdef CITY_SNOW
  snowOpen=c==18.?0.:.33;
#endif
  surfaceUV=worldP.xz;
  graded=true;
  float wet=c==18.?0.:rain;
  vec3 under=pavingAt(surfaceUV,wet,seconds,slope,roughnessFactor,film);
  if(c==${potholeKind}.){${potholeShader}}else{
  // Worn and chipped paint exposes the same material as the adjacent road.
  float chip=smoothstep(.157,.235,texture2D(cracked,surfaceUV*.19).r);
  float cover=.27+.715*chip;
  diffuseColor.rgb=mix(under,diffuseColor.rgb*(.835-.216*wet),cover);
  if(c==18.)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.48,.257,.121);
  roughnessFactor=mix(roughnessFactor,.56-.33*wet,.84*cover);
  slope*=1.-.47*cover;
  }
`

export class Palette {
  textures:Record<string,T.Texture>={}
  time={value:0}
  trafficTime={value:0}
  night={value:0}
  rain={value:0}
  mirror=new RoadMirror()
  lamps=new CityLighting(this.night)
  sunDir={value:new T.Vector3(-.66,.76,.65).normalize()}
  streets!:T.MeshStandardMaterial
  solid=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86})
  markings!:T.MeshStandardMaterial
  water!:T.MeshStandardMaterial
  common(){
    const t=this.textures
    return {...this.lamps.uniforms,...this.mirror.uniforms,night:this.night,trafficTime:this.trafficTime,rain:this.rain,
      seconds:this.time,stone:{value:t.concrete_wall_004_diff},asphalt:{value:t.clean_asphalt_diff},
      cracked:{value:t.asphalt_04_diff},repairs:{value:t.asphalt_surface},citySurface:{value:t.citySurface}}
  }
  async load(onTexture?:(fraction:number)=>void){
    const list=['novi-leaves','clay_roof_tiles_02_diff',
      'concrete_wall_004_diff','clean_asphalt_diff','asphalt_04_diff','concrete_pavement_02_diff','leafy_grass_diff',
      'asphalt_surface','citySurface','facadeColor']
    const loader=new T.TextureLoader()
    const loaded=()=>onTexture?.(1/(list.length-1+facadeNames.length))
    await Promise.all(list.map(async name=>{
      if(name==='facadeColor'){
        this.textures[name]=await facadeArray(loaded)
        return
      }
      if(name==='citySurface')this.textures[name]=await citySurfaces()
      else {
        const tex=fit(await loader.loadAsync('./textures/'+name+'.webp'),1024)
        if(!name.endsWith('_surface'))tex.colorSpace=T.SRGBColorSpace
        tex.anisotropy=8
        tex.wrapS=tex.wrapT=T.RepeatWrapping
        this.textures[name]=tex
      }
      loaded()
    }))
    this.streets=shader('street',{...this.common(),concrete:{value:this.textures.concrete_pavement_02_diff}},streetHeaders,streetShader,true,true)
    this.markings=shader('paint',this.common(),asphaltHeader,paintShader,true,true)
    this.markings.polygonOffset=true;this.markings.polygonOffsetUnits=-2;this.markings.polygonOffsetFactor=-2
    this.water=this.river()
    return this
  }
  wall(sheet?:ImageBitmap){
    const t=this.textures,signs=sheet?texture(sheet,true):t.concrete_wall_004_diff
    const m=shader('building',{...this.common(),facadeColor:{value:t.facadeColor},
      tiles:{value:t.clay_roof_tiles_02_diff},letters:{value:signs}},wallHeaders+kitHeaders+waterfrontHeaders,wallShader,false,true)
    m.userData.local=sheet?[signs]:[]
    return m
  }
  ground(x:number,z:number,canvas:ImageBitmap){
    const t=this.textures,mask=texture(canvas,false)
    const m=shader('paving',{...this.common(),control:{value:mask},origin:{value:new T.Vector2(x,z)},bare:{value:hasSites(x,z)?1:0},grass:{value:t.leafy_grass_diff},
      concrete:{value:t.concrete_pavement_02_diff}},groundHeaders,groundShader,true)
    m.userData.local=[mask]
    return m
  }
  river(){
    const mat=new T.MeshStandardMaterial({name:'Sava and Danube',color:0x3e6266,side:T.DoubleSide})
    // Water mirrors a lamp. It does not take a matte pool of light.
    mat.userData.noLampSpill=true
    mat.customProgramCacheKey=()=>'river-water'
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.common())
      shader.vertexShader='varying vec3 worldP;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        worldP=(modelMatrix*vec4(position,1.)).xyz;
      `)
      shader.fragmentShader=`
        varying vec3 worldP;
        uniform float seconds,rain;
        ${surfaceHeader}
        ${wetHeader}
      `+shader.fragmentShader
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          vec2 drift=vec2(-.021,.013)*seconds;
          // Carry the wind ripples on a slower, longer current. Change both
          // their amplitude and direction so the river has no visible grid.
          vec3 current=finishAt(15.,worldP.xz*vec2(.0036,.0047)+drift*.162);
          vec3 swell=finishAt(15.,worldP.xz*vec2(.061,.039)+drift*.51+.36*current.xy);
          mat2 crosswind=mat2(.8,.6,-.6,.8);
          vec3 wind=finishAt(15.,crosswind*worldP.xz*.147+drift.yx+.066*swell.xy);
          float breeze=.64+1.73*min(.174,length(current.xy))+rain*.41;
          vec2 ripple=(swell.xy+.64*(wind.xy*crosswind)+.26*current.xy)*breeze;
          normal=mat3(viewMatrix)*normalize(vec3(ripple.x,1.,ripple.y));
          roughnessFactor=mix(swell.z,wind.z,.54)+rain*.062;
        `)
        .replace('#include <lights_physical_fragment>',`
          #include <lights_physical_fragment>
          material.specularColor=vec3(.02037);
        `)
        .replace('#include <lights_fragment_maps>',`
          #include <lights_fragment_maps>
          radiance=planarRadiance(radiance,worldP,geometryNormal*mat3(viewMatrix),material.roughness,1.,2.);
          // The ripples turn part of the pale sky at the horizon into deeper sky.
          radiance*=vec3(.68,.85,.96);
        `)
    }
    return mat
  }
}
