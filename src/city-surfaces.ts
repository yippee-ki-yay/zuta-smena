import * as T from 'three'
import {ironwork} from './render/ironwork'
import type {Palette} from './materials'
import {halve,handheld,uploadPixels} from './device'

// A single WebGL 2 array keeps filtering inside each layer and leaves room for
// shadows, the light atlas, sky and local reflection probe on 16-sampler GPUs.
// Layer order matches scripts/city-surfaces.mjs.
export async function citySurfaces(){
  const loader=new T.ImageLoader()
  const [image,...strips]=await Promise.all(['city-surfaces','novi-surfaces','quarter-surfaces'].map(n=>loader.loadAsync('./textures/'+n+'.webp')))
  const {width,height}=image
  if(width!==512||height!==16*width)throw Error('Invalid city surface maps')
  if(strips.some(s=>s.width!==width||s.height%(2*width))||strips.reduce((n,s)=>n+s.height,0)!==reliefNames.length*2*width)throw Error('Invalid facade relief maps')
  const layers=height/width+1+reliefNames.length,side=handheld?width/2:width
  const pack=()=>surfacePixels(image,strips,layers)
  const tex=new T.DataArrayTexture(pack(),side,side,layers)
  uploadPixels(tex,pack)
  tex.name='Belgrade · tangent normal XY + roughness'
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter
  tex.anisotropy=4
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

// Read a single square at a time instead of keeping several full strips
// and the packed array in memory at once. All input strips are opaque.
function surfacePixels(image:HTMLImageElement,strips:HTMLImageElement[],layers:number){
  const size=image.width,layer=size*size*4
  const canvas=new OffscreenCanvas(size,size)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  const read=(sheet:HTMLImageElement,y:number)=>{
    ctx.drawImage(sheet,0,-y)
    return ctx.getImageData(0,0,size,size).data
  }
  const side=handheld?size/2:size,packed=new Uint8Array(side*side*4*layers)
  let at=0
  const append=(rgba:Uint8Array|Uint8ClampedArray)=>{
    const data=handheld?halve(rgba,size,1):rgba
    packed.set(data,at)
    at+=data.length
  }
  for(let y=0;y<image.height;y+=size)append(read(image,y))
  append(ironwork())
  // The mask travels in alpha: 0 fixed colour, .5 building tint, 1 window.
  for(const strip of strips)for(let y=0;y<strip.height;y+=2*size){
    const relief=read(strip,y),mask=read(strip,y+size)
    for(let j=3;j<layer;j+=4)relief[j]=mask[j-3]
    append(relief)
  }
  canvas.width=canvas.height=1
  return packed
}

const reliefNames=['novi1','novi2','novi3','quarter1','quarter2','quarter3','quarter4']
export const facadeNames=['hist','apartments','offices','shops','services','retail','food','entries',...reliefNames]
// Match the first eight normal map layers (the painted sheets of both
// banks have theirs after the ironwork, from layer 17), keeping the original 1254 px
// color resolution, or half of it on a phone. Reuse one staging canvas as each sheet decodes. A single
// sampler leaves room for sky, local probe and the headlight shadow maps.
export async function facadeArray(onLayer:()=>void){
  const loader=new T.ImageLoader()
  const full=1254,size=handheld?full/2:full
  const sheet=facadeSheet(size)
  const images:HTMLImageElement[]=[]
  await Promise.all(facadeNames.map(async(name,i)=>{
    const image=await loader.loadAsync('./textures/'+name+'.webp')
    if(image.width!==full||image.height!==full)throw Error('Wrong façade dimensions for '+name)
    sheet.paint(image,i)
    // Only desktop restores textures. On phones each full-size image can
    // be released as soon as its half-size layer has been painted.
    if(!handheld)images[i]=image
    onLayer()
  }))
  const tex=new T.DataArrayTexture(sheet.finish(),size,size,facadeNames.length)
  uploadPixels(tex,restoreFacades(images,size))
  tex.name='Belgrade · façades, displays and entrances'
  tex.colorSpace=T.SRGBColorSpace
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.anisotropy=8
  tex.needsUpdate=true
  return tex
}

function facadeSheet(size:number){
  const layer=size*size*4,pixels=new Uint8Array(layer*facadeNames.length)
  const canvas=new OffscreenCanvas(size,size)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!
  ctx.setTransform(1,0,0,-1,0,size)
  const paint=(image:HTMLImageElement,i:number)=>{
    ctx.drawImage(image,0,0,size,size)
    pixels.set(ctx.getImageData(0,0,size,size).data,i*layer)
  }
  return {paint,finish(){canvas.width=canvas.height=1;return pixels}}
}

// Keep only the source images in this closure, never the original sheet.
function restoreFacades(images:HTMLImageElement[],size:number){
  return ()=>{
    const sheet=facadeSheet(size)
    images.forEach(sheet.paint)
    return sheet.finish()
  }
}

// Reuse the out-of-focus rooms behind the glass of existing displays. Only
// low-frequency luminance survives, so no shop signs appear in apartments.
// Projecting toward the rear wall gives a little parallax while driving by.
export const roomHeader=`
  uniform highp sampler2DArray facadeColor;
  float roomDepth(vec2 opening,vec3 ray,vec3 n,float choice){
    vec2 across=vec2(dot(ray.xz,vec2(n.z,-n.x)),ray.y);
    vec2 inside=opening+.39*across/max(1.,abs(dot(ray,n)));
    vec2 border=min(inside,1.-inside);
    float back=smoothstep(-.04,.1,min(border.x,border.y));
    vec2 panel=clamp(inside,0.,1.);
    // Crop the wide display to the narrower aperture, with a different
    // offset per room. Nearby windows can share a photo without tiling it.
    panel.x=.595*panel.x+.405*fract(choice*7.249);
    if(choice>.5)panel.x=1.-panel.x;
    // Offices, living areas and bars, cropped inside their window frames.
    vec3 coord=choice<.34?vec3(vec2(.219,.788)+panel*vec2(.123,.17),4.):
               choice<.65?vec3(vec2(.063,.791)+panel*vec2(.278,.174),5.):
                          vec3(vec2(.563,.058)+panel*vec2(.291,.156),6.);
    float mip=2.72+2.85*smoothstep(19.,93.,length(ray));
    vec3 furniture=textureLod(facadeColor,coord,mip).rgb;
    float luminance=dot(furniture,vec3(.25,.63,.12));
    float tint=choice<.34?3.8:choice<.65?5.3:9.4;
    return mix(.56+.13*panel.y,clamp(.31+tint*.83*luminance,.36,1.54),back);
  }
`

export const surfaceHeader=`
  uniform highp sampler2DArray citySurface;
  vec3 unpackSurface(vec3 rgb){
    return vec3((rgb.rg*255.-128.)/127.,rgb.b);
  }
  vec3 finishAt(float layer,vec2 st){
    return unpackSurface(texture(citySurface,vec3(st,layer)).rgb);
  }
  // Derive the tangent frame from the same unwrapped UVs as the material,
  // including mirrored shop fronts and the slopes of tiled roofs.
  vec3 surfaceNormal(vec3 n,vec3 viewP,vec2 st,vec2 xy,float side){
    vec3 q0=dFdx(viewP),q1=dFdy(viewP);
    vec2 a=dFdx(st),b=dFdy(st);
    vec3 x=cross(q1,n),y=cross(n,q0);
    vec3 u=x*a.x+y*b.x,v=x*a.y+y*b.y;
    float scale=side*inversesqrt(max(1e-18,max(dot(u,u),dot(v,v))));
    float z=sqrt(max(1.-dot(xy,xy),.07));
    return normalize(n*z+scale*(xy.x*u+xy.y*v));
  }
`

// The same scan UVs continue through road paint, covered sections and open
// spans. Sparse tar repairs carry independent tangent normals in G and B.
export const asphaltHeader=`
  uniform sampler2D asphalt,cracked,repairs;
  vec3 lanePaving(vec2 p,float wet,float time,float tracks,out vec2 perturb,out float grit,out float water){
    vec2 uvA=p*.32,uvB=p*.112;
    vec3 a=texture2D(asphalt,uvA).rgb;
    vec3 b=texture2D(cracked,uvB).rgb;
    // Broad, oxidised patches have a lighter aggregate and a coarser finish.
    float age=smoothstep(.043,.072,texture2D(asphalt,p*.0135).r);
    float fraction=.4+.4*age;
    vec3 aggregate=mix(finishAt(10.,uvA),finishAt(11.,uvB),fraction);
    vec3 repair=texture2D(repairs,p/26.).rgb;
    float polish=tracks*(.63+.37*smoothstep(.145,.282,b.r));
    perturb=aggregate.xy*(1.77-.48*polish)+(repair.gb*255.-128.)/127.;
    grit=clamp(aggregate.z-.226*repair.r-.14*polish,.31,1.);
    vec3 stone=mix(a,b*vec3(.304,.317,.322),fraction);
    float value=(.916+.195*age)*(1.-.26*polish)*(1.-.68*repair.r);
    water=0.;
    if(wet>.01){
      // Water first settles in depressions. Tires displace it on the driven
      // line, leaving a streak of glossy tar between the deeper reflections.
      float fill=.64*texture2D(cracked,p*.038).g+.70*b.r+.055*age;
      float pool=smoothstep(.207,.401,fill);
      water=wet*(.55+.45*pool)*(1.-.22*polish);
      grit=mix(grit,.382-.26*pool+.063*polish-.03*repair.r,wet);
      value*=1.-wet*(.32+.19*pool-.172*polish);
      perturb*=1.-wet*(.46+.47*pool);
      perturb+=finishAt(15.,p*.93+time*vec2(.071,-.138)).xy*(.077*water*pool);
    }
    // Belgrade's asphalt is bleached by the sun to a mid grey. The older
    // streets east of the Sava are the palest and warmest.
    float dry=1.-wet,bleached=smoothstep(-1450.,-1150.,p.x)*dry;
    vec3 tar=mix(vec3(1.18,1.21,1.26),vec3(2.12,2.09,2.04),dry);
    return stone*mix(tar,vec3(2.42,2.31,2.2),bleached)*value;
  }
  vec3 pavingAt(vec2 p,float wet,float time,out vec2 perturb,out float grit,out float water){
    return lanePaving(p,wet,time,0.,perturb,grit,water);
  }
`

export const coveredLighting=`
  // The roof shields most ambient light. Direct headlamps and lighting
  // from the open ends of the tunnel continue to illuminate these surfaces.
  irradiance*=.055;
  iblIrradiance*=.04;
  radiance*=.065;
`

// Printed films share the signs' existing color/opacity atlas. Fine enamel
// grain remains linear and uses a second UV scale so letters have no emboss.
export function enamel(p:Palette,texture:T.Texture,bridge=false){
  const m=new T.MeshStandardMaterial({
    name:'Enamel traffic signs',map:texture,emissiveMap:texture,
    side:bridge?T.DoubleSide:T.FrontSide,alphaTest:bridge?0:.47,
    emissive:bridge?0x404040:0x292929,roughness:.49,metalness:.042
  })
  m.customProgramCacheKey=()=>'enamel-sign'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{citySurface:{value:p.textures.citySurface},rain:p.rain})
    shader.fragmentShader=surfaceHeader+'uniform float rain;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 paint=finishAt(14.,vMapUv*13.);
        normal=surfaceNormal(normal,-vViewPosition,vMapUv,paint.xy*.21,faceDirection);
        roughnessFactor+=.29*(paint.z-.44)-rain*.175;
      `)
  }
  return m
}
