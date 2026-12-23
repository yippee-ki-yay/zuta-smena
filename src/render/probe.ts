import * as T from 'three'

// A world-aligned cubemap of the surrounding buildings and traffic fills
// the specular lobe that a distant sky alone cannot describe. The diffuse
// response stays on the convolved HDR sky. Separate targets prevent a
// reflection from reading from the texture that's being rendered.
function cube(size:number){
  const target=new T.WebGLCubeRenderTarget(size,{
    type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
    magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false
  })
  target.texture.name='Street environment'
  return target
}

export class StreetProbe{
  readonly origin={value:new T.Vector3()}
  readonly texture={value:null as T.CubeTexture|null}
  readonly amount={value:0}
  private targets?:[T.WebGLCubeRenderTarget,T.WebGLCubeRenderTarget]
  private rig?:T.CubeCamera
  private slot=0
  private face=0
  private wait=0
  private size=0
  private suspended:T.Object3D[]=[]
  private eye=new T.Vector3()
  private fade=0
  private age=0
  reset(){
    this.face=this.wait=this.fade=this.age=0
    this.amount.value=0
    this.texture.value=null
  }
  private create(renderer:T.WebGLRenderer,size:number){
    this.reset()
    this.targets?.forEach(t=>t.dispose())
    this.size=size
    if(size===0){this.targets=undefined;this.rig=undefined;return}
    this.targets=[cube(size),cube(size)]
    for(const t of this.targets)renderer.initRenderTarget(t)
    this.rig=new T.CubeCamera(.18,244,this.targets[0])
    this.rig.coordinateSystem=renderer.coordinateSystem
    this.rig.updateCoordinateSystem()
  }
  update(r:T.WebGLRenderer,scene:T.Scene,taxi:T.Object3D,dt:number,q:number,occupied:boolean){
    const size=[0,192,384][q]
    if(size!==this.size)this.create(r,size)
    if(!this.rig||!this.targets)return
    this.eye.copy(taxi.position);this.eye.y+=1.24
    this.age+=dt
    if(this.texture.value){
      this.fade=Math.min(this.fade+dt*3.6,1)
      this.amount.value=this.fade
      // A parked cab still sees nearby buses, but needs fewer captures.
      if(!this.face&&this.eye.distanceToSquared(this.origin.value)<.72&&this.age<(q===2?.14:.27))return
      // Avoid scheduling a cube face over a planar reflection or rear
      // mirror. Defer at most once so fast motion can never starve it.
      this.wait--
      if(this.wait>0||(occupied&&this.wait===0))return
    }
    const c=this.rig,target=this.targets[this.slot]
    if(this.face===0){
      c.position.copy(this.eye)
      c.updateMatrixWorld()
    }
    const previous=r.getRenderTarget(),auto=r.shadowMap.autoUpdate,dirty=r.shadowMap.needsUpdate
    const active=this.amount.value
    try{
      this.amount.value=0
      r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false
      for(const o of scene.children){
        if(o.visible&&(o===taxi||o.userData.omitFromProbe||o instanceof T.LineSegments)){
          o.visible=false;this.suspended.push(o)
        }
      }
      // Complete all six faces from the same capture point before swapping.
      target.texture.generateMipmaps=this.face===5
      r.setRenderTarget(target,this.face)
      r.render(scene,c.children[this.face] as T.Camera)
    }finally{
      r.setRenderTarget(previous)
      r.shadowMap.autoUpdate=auto;r.shadowMap.needsUpdate=dirty
      for(const o of this.suspended)o.visible=true
      this.suspended.length=0
      this.amount.value=active
    }
    this.wait=q===1&&this.texture.value?2:1
    if(++this.face===6){
      this.age=0
      this.face=0
      this.origin.value.copy(c.position)
      this.texture.value=target.texture
      this.slot=1-this.slot
    }
  }
  inject(p:T.WebGLProgramParametersWithUniforms){
    const token='#include <envmap_physical_pars_fragment>'
    if(!p.fragmentShader.includes(token))return
    p.uniforms.streetProbe=this.texture
    p.uniforms.probeCenter=this.origin
    p.uniforms.probeBlend=this.amount
    const source=T.ShaderChunk.envmap_physical_pars_fragment.replace(
      'return envMapColor.rgb * envMapIntensity;',`
      vec3 farField=envMapColor.rgb*envMapIntensity;
      float weight=probeBlend*(1.-smoothstep(.23,.62,roughness));
      if(weight>.002){
        vec3 offset=cameraPosition-probeCenter-vViewPosition*mat3(viewMatrix);
        // Fade to the distant, convolved sky before exiting the box.
        // Keep the pavement just above its lower bound so gentle grades
        // do not cut specular reflections at the taxi's own contact plane.
        float extent=max(max(abs(offset.x),abs(offset.z)),offset.y-1.);
        weight*=1.-smoothstep(7.,17.,extent);
        weight*=smoothstep(-1.74,-1.26,offset.y);
        if(weight>.002){
          // Intersect the reflected ray with a local street-sized box.
          // Downward reflections terminate at the asphalt below the car.
          vec3 bounds=mix(vec3(-17.,-1.74,-17.),vec3(17.,18.,17.),step(0.,reflectVec));
          vec3 safeRay=mix(vec3(-1.),vec3(1.),step(0.,reflectVec))*max(abs(reflectVec),vec3(.0001));
          vec3 plane=(bounds-offset)/safeRay;
          float hit=min(plane.x,min(plane.y,plane.z));
          vec3 ray=normalize(offset+reflectVec*hit);
          float lod=roughness*(5.4+roughness*3.1);
          vec3 localLight=textureLod(streetProbe,ray,lod).rgb;
          // Avoid replacing the sky with an underexposed capture on
          // clear-coated trim. Keep the sharp nearby reflections.
          float sheen=1.-smoothstep(.16,.44,roughness);
          localLight*=1.+.22*sheen;
          farField=mix(farField,localLight,weight*(.85+.085*sheen));
        }
      }
      return farField;
    `)
    p.fragmentShader=p.fragmentShader.replace(token,`
      uniform highp samplerCube streetProbe;
      uniform vec3 probeCenter;
      uniform float probeBlend;
      ${source}
    `)
  }
}
