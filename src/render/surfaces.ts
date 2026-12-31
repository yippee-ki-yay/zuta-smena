import * as T from 'three'
import type {Palette} from '../materials'
import {HistoryTransform} from './motion'
import {beamProfile} from './headlamps'
import {StreetProbe} from './probe'
import {RoadLights} from './road-lights'
import {LampSpill} from './lamp-spill'
import {coverWithSnow} from './snow'

type Renderable=T.Mesh|T.Sprite|T.Line|T.Points
type Program=T.WebGLProgramParametersWithUniforms

/** Call once a piece of fixed scenery is fully assembled. The renderer still
 * chooses levels of detail and updates lighting and shader uniforms per view. */
export function fixedScenery(root:T.Object3D){
  root.traverse(node=>{
    if(node.matrixAutoUpdate)node.updateMatrix()
    node.matrixAutoUpdate=false
  })
  root.userData.fixedScenery=true
}

// Integrate a decaying layer of aerosols along the line of sight. Use the
// same density and solar phase response in the mirrors and the main frame.
const atmosphere=`
  #if defined(USE_FOG) && defined(FOG_EXP2)
  {
    vec3 sightDirection=atmoRay;
    float rangeM=max(length(sightDirection),.001);
    float gradient=clamp(sightDirection.y*.006,-2.,4.);
    float vertical=abs(gradient)<.002?1.-gradient*.5:(1.-exp(-gradient))/gradient;
    float layer=clamp(exp((109.-cameraPosition.y)*.004)*vertical,.31,1.64);
    float mass=rangeM*fogDensity*mix(1.,layer,.72);
    // A thin, nearly neutral near layer creates separation between
    // street fronts. Keep most of the scattering above the cabin.
    float foreground=smoothstep(6.,42.,rangeM);
    vec3 optical=vec3(.917,.993,1.086)*(mass*(.032+.139*foreground)+mass*mass*.934);
    vec3 transmissionSky=exp(-optical);
    float mu=clamp(dot(sightDirection/rangeM,hazeSun),-1.,1.);
    float phase=.030/pow(max(.14,1.42-1.296*mu),1.44);
    vec3 scatter=fogColor+phase*vec3(1.,.827,.597)*(.84-.796*hazeNight)*(1.-hazeRain*.65);
    float horizon=exp(-6.2*abs(sightDirection.y/rangeM));
    scatter+=vec3(.031,.014,.006)*horizon*hazeNight*(.72+hazeRain);
    gl_FragColor.rgb=mix(scatter,gl_FragColor.rgb,transmissionSky);
  }
  #elif defined(USE_FOG)
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
  #endif
`

function aerial(p:Program,palette:Palette){
  if(!p.vertexShader.includes('#include <fog_vertex>')||!p.fragmentShader.includes('#include <fog_fragment>'))return
  p.vertexShader='varying vec3 atmoRay;\n'+p.vertexShader.replace('#include <fog_vertex>',`
    #include <fog_vertex>
    atmoRay=mvPosition.xyz*mat3(viewMatrix);
  `)
  Object.assign(p.uniforms,{hazeSun:palette.sunDir,hazeNight:palette.night,hazeRain:palette.rain})
  p.fragmentShader=`
    varying vec3 atmoRay;
    uniform vec3 hazeSun;
    uniform float hazeNight,hazeRain;
  `+p.fragmentShader.replace('#include <fog_fragment>',atmosphere)
}

// A NaN or an infinity must never leave a surface. The street probe and the wet
// road mirror each show the other's last picture, and their mipmaps widen a
// single bad pixel into a block. One was enough to turn a wet street black
// until the next cut. Look at the exponent bits, since a driver may assume
// that isnan() is always false. The limit is far above any highlight and
// leaves half floats room for additive blending on top.
export const finiteOutput=`
  vec4 finiteLight(vec4 c){
    const uvec4 exponent=uvec4(0x7f800000u);
    if(any(equal(floatBitsToUint(c)&exponent,exponent)))return vec4(0.);
    return clamp(c,0.,4096.);
  }
`
const seal='gl_FragColor=finiteLight(gl_FragColor);'
const buffers=`
  layout(location=1) out highp vec4 frameMotion;
  layout(location=2) out highp vec4 frameSurface;
`
const motionHeader=`
  uniform vec2 reciprocalSize,projectionOffset;
  varying vec4 pastClip;
  // Octahedral view-space normals retain precision at grazing angles.
  vec2 packFacing(vec3 n){
    n/=max(.0001,dot(abs(n),vec3(1.)));
    if(n.z<0.)n.xy=(1.-abs(n.yx))*mix(vec2(-1.),vec2(1.),step(vec2(0.),n.xy));
    return n.xy*.5+.5;
  }
`
function wrap(code:string,main:string,name='shadeSurface'){
  return code.replace(/void\s+main\s*\(\s*(void)?\s*\)/,`void ${name}()`)+
    `\nvoid main(){\n${name}();\n${main}\n}\n`
}

// Moving surfaces store their own previous clip transform. A static mesh
// needs just one camera-to-camera transform, no history geometry at all.
export class WorldSurfaces{
  readonly beamHigh={value:0}
  readonly beamUp={value:new T.Vector3(0,1,0)}
  readonly probe=new StreetProbe()
  readonly roadLights=new RoadLights()
  readonly lampSpill:LampSpill
  private known=new WeakSet<T.Material>()
  private prepared=new WeakSet<T.Object3D>()
  private transforms=new WeakMap<T.Mesh,HistoryTransform>()
  private geometryOwner=new WeakSet<T.BufferGeometry>()
  private tracked:HistoryTransform[]=[]
  private freezePose={value:false}
  private previousFromClip={value:new T.Matrix4()}
  private offset={value:new T.Vector2()}
  private size={value:new T.Vector2()}
  private serial=0
  private seen=new WeakMap<HistoryTransform,number>()
  constructor(private palette:Palette,private hdr:boolean){
    this.lampSpill=new LampSpill(palette)
  }
  // Callers check “known” first. Entering this function allocates the
  // closures' scope, and every material in the city is visited each frame.
  private install(m:T.Material,history?:HistoryTransform){
    this.known.add(m)
    const compile=m.onBeforeCompile,key=m.customProgramCacheKey()
    const overlay=()=>m.transparent||m.blending===T.AdditiveBlending
    const screen=!m.toneMapped
    const standard=m instanceof T.MeshStandardMaterial
    const local=this.hdr&&standard&&!m.userData.noLocalProbe
    const track=history
    // Lamp light goes to solid surfaces. A figure that fades out asks to keep it,
    // and water and tunnel linings ask to be left out.
    const lamplit=()=>standard&&!m.userData.noLampSpill&&(!overlay()||!!m.userData.lampSpill)
    // Snow stays off glass, water, tunnel linings and people.
    const open=()=>standard&&!overlay()&&!m.userData.noLampSpill&&!m.userData.noSnow
    m.customProgramCacheKey=()=>[key,'surface',track?.key||'static',overlay(),screen,local,this.hdr,lamplit(),open()].join('|')
    m.onBeforeCompile=(p,r)=>{
      compile.call(m,p,r)
      aerial(p,this.palette)
      if(standard)this.roadLights.inject(p)
      if(lamplit())this.lampSpill.inject(p)
      if(open())coverWithSnow(p)
      beamProfile(p,this.beamUp,this.beamHigh)
      if(local)this.probe.inject(p)
      p.fragmentShader=finiteOutput+wrap(p.fragmentShader,seal,'colourSurface')
      if(!this.hdr)return
      // Blend only colour on glass, rain and particles. With normal or
      // additive blending a zero-alpha output leaves both other targets intact.
      if(overlay()){
        p.fragmentShader=buffers+wrap(p.fragmentShader,'frameMotion=vec4(0.);frameSurface=vec4(0.);')
        return
      }
      if(track&&p.vertexShader.includes('#include <project_vertex>'))track.inject(p,this.freezePose)
      else{
        p.uniforms.previousFromClip=this.previousFromClip
        p.vertexShader='uniform mat4 previousFromClip;\nvarying vec4 pastClip;\n'+
          wrap(p.vertexShader,'pastClip=previousFromClip*gl_Position;')
      }
      p.uniforms.reciprocalSize=this.size
      p.uniforms.projectionOffset=this.offset
      const lit=standard&&p.fragmentShader.includes('#include <opaque_fragment>')
      if(lit)p.fragmentShader=p.fragmentShader.replace('#include <opaque_fragment>',`
        #include <opaque_fragment>
        float frameEnergy=dot(max(outgoingLight,vec3(.0005)),vec3(.2126,.7152,.0722));
        float bounceFraction=dot(max(reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular,vec3(0.)),vec3(.2126,.7152,.0722))/frameEnergy;
        float surfaceLight=1.-clamp(dot(totalEmissiveRadiance,vec3(.2126,.7152,.0722))/frameEnergy,0.,1.);
        frameSurface=vec4(packFacing(normal),material.roughness,surfaceLight*clamp(.31+bounceFraction,.0,1.));
      `)
      // Velocity excludes TAA jitter. Storing linear metres avoids losing
      // distant surfaces to non-linear depth precision at a 47 mm near plane.
      p.fragmentShader=buffers+motionHeader+wrap(p.fragmentShader,`
        float eyeDistance=1./max(.00001,gl_FragCoord.w);
        float oldDistance=pastClip.w;
        vec2 st=gl_FragCoord.xy*reciprocalSize-projectionOffset;
        vec2 oldST=pastClip.xy/max(oldDistance,.001)*.5+.5;
        vec2 delta=oldDistance>.001?clamp(st-oldST,vec2(-1.),vec2(1.)):vec2(0.);
        if(gl_FragCoord.z>=1.){eyeDistance=6000.;oldDistance=6000.;}
        frameMotion=vec4(delta,clamp(oldDistance,0.,6500.),${screen?'-':''}min(eyeDistance,6500.));
        ${lit?'':'frameSurface=vec4(.5,.5,1.,0.);'}
      `)
    }
    m.needsUpdate=true
  }
  private visit=(node:T.Object3D,dynamic:boolean)=>{
    if(node.userData.fixedScenery&&!dynamic){
      if(this.prepared.has(node))return
      this.prepared.add(node)
    }
    if(node.userData.motionRoot)dynamic=true
    const mesh=node as Renderable
    if(mesh.material){
      let transform:HistoryTransform|undefined
      if(this.hdr&&mesh instanceof T.Mesh&&
        (dynamic||mesh.userData.motionVertices||mesh.userData.motionIds)&&
        !(mesh instanceof T.InstancedMesh&&!mesh.userData.motionIds)&&
        !Array.isArray(mesh.material)&&!mesh.material.transparent){
        transform=this.transforms.get(mesh)
        if(!transform){
          // Hands and wheels share a source mesh but move independently.
          // Only the extra copies of these small parts need their own VAO.
          if(this.geometryOwner.has(mesh.geometry))mesh.geometry=mesh.geometry.clone()
          this.geometryOwner.add(mesh.geometry)
          transform=new HistoryTransform(mesh)
          this.transforms.set(mesh,transform)
        }
        this.tracked.push(transform)
      }
      if(Array.isArray(mesh.material))for(const m of mesh.material){if(!this.known.has(m))this.install(m,transform)}
      else if(!this.known.has(mesh.material))this.install(mesh.material,transform)
    }
    // Include hidden levels of detail. Three switches them during culling.
    const children=node.children
    for(let i=0;i<children.length;i++)this.visit(children[i],dynamic)
  }
  prepare(scene:T.Scene){
    this.tracked.length=0
    this.visit(scene,false)
  }
  begin(cam:T.PerspectiveCamera,oldVP:T.Matrix4,jitter:T.Vector2,width:number,height:number,valid:boolean,freeze=false){
    this.freezePose.value=freeze
    this.offset.value.copy(jitter)
    this.size.value.set(1/width,1/height)
    this.previousFromClip.value.multiplyMatrices(oldVP,cam.matrixWorld).multiply(cam.projectionMatrixInverse)
    for(const tr of this.tracked)tr.prepare(valid&&this.seen.get(tr)===this.serial)
  }
  commit(vp:T.Matrix4){
    this.serial++
    for(const tr of this.tracked){
      tr.record(vp)
      this.seen.set(tr,this.serial)
    }
  }
  get moving(){return this.tracked.length}
}
