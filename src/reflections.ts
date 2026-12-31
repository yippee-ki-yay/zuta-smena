import * as T from 'three'
import {SEA,type Roads,type XYZ} from './geo'

// The reflection plane is tangent to the current road. Projected samples fade
// at crests, on diverging bridge decks and near the render target edges.
export class RoadMirror {
  captured=false
  private camera=new T.PerspectiveCamera()
  private target?:T.WebGLRenderTarget
  private normal=new T.Vector3()
  private direction=new T.Vector3()
  private plane=new T.Plane()
  private clip=new T.Vector4()
  private diagonal=new T.Vector4()
  private projection=new T.Matrix4()
  private eyePosition=new T.Vector3()
  private eyeRotation=new T.Quaternion()
  private environment:T.Texture|null=null
  private prev=-Infinity
  private sampledPosition=new T.Vector3()
  private sampledRotation=new T.Quaternion()
  private riverCheck=-Infinity
  private riverInView=false
  private waterline=new T.Vector4()
  private rendered={value:0}
  private color={value:null as T.Texture|null}
  uniforms={
    wetFrame:this.color,wetTransform:{value:this.projection},
    wetGrade:{value:this.waterline},reflectionReady:this.rendered
  }
  // Reuse the road target for the river in dry weather. Probe streamed water
  // masks instead of doing another scene traversal or capturing a second camera.
  private seesRiver(eye:T.PerspectiveCamera,roads:Roads,p:XYZ,now:number){
    if(!roads.cover||p.y<SEA||p.y>SEA+65||p.y<roads.land.at(p.x,p.z)-1)return false
    if(now-this.riverCheck<180)return this.riverInView
    this.riverCheck=now
    const dir=this.direction.set(0,0,-1).applyQuaternion(eye.quaternion)
    const spread=Math.tan(eye.fov*Math.PI/360)*eye.aspect*.85
    for(const distance of [12,36,78,142,225]){
      for(const t of [0,spread,-spread]){
        const x=eye.position.x+distance*(dir.x+dir.z*t)
        const z=eye.position.z+distance*(dir.z-dir.x*t)
        if(roads.cover(x,z)==='water')return this.riverInView=true
      }
    }
    return this.riverInView=false
  }
  update(renderer:T.WebGLRenderer,scene:T.Scene,eye:T.PerspectiveCamera,roads:Roads,p:XYZ,quality:number,wet:boolean,
    cabin?:T.Object3D){
    this.captured=false
    const now=performance.now()
    // A camera cut, jump to a distant fare or lighting change invalidates
    // both the river visibility decision and the previous projected image.
    if(this.environment!==scene.environment||this.eyePosition.distanceToSquared(eye.position)>9||
      Math.abs(this.eyeRotation.dot(eye.quaternion))<.984){
      this.riverCheck=this.prev=-Infinity
      this.environment=scene.environment
    }
    // Detect a discontinuity between frames, not the sum of a smooth
    // drive. The projection below has its own travel and rotation limits.
    this.eyePosition.copy(eye.position)
    this.eyeRotation.copy(eye.quaternion)
    if(quality===0||(!wet&&!this.seesRiver(eye,roads,p,now))){
      // Low and Economy cannot reuse this image. The next higher-quality
      // capture always starts from a fresh projection.
      if(quality===0&&this.target){this.target.dispose();this.target=undefined}
      this.color.value=null;this.rendered.value=0;return
    }
    const mode=wet?1:2
    // Projection is world-locked. A small camera displacement can reuse it
    // for a frame. Do not render the entire city again for a parked taxi.
    const travel=this.sampledPosition.distanceToSquared(eye.position)
    const rotation=Math.abs(this.sampledRotation.dot(eye.quaternion))
    const stopped=travel<.0016&&rotation>.999994
    const cadence=wet?(quality===1?(stopped?85:61):(stopped?47:35)):(quality===1?80:39)
    if(this.rendered.value===mode&&now-this.prev<cadence&&travel<.66&&rotation>.9992)return
    const width=wet?(quality===1?652:944):(quality===1?512:768)
    const height=Math.min(1080,Math.max(1,Math.round(width/eye.aspect)))
    if(!this.target){
      const hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')
      this.target=new T.WebGLRenderTarget(width,height,{
        minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,
        type:hdr?T.HalfFloatType:T.UnsignedByteType,
        depthBuffer:true,stencilBuffer:false
      })
      this.target.texture.name='Reflected street'
    }else this.target.setSize(width,height)
    const cam=this.camera,plane=this.plane,n=this.normal
    const {x,z}=p,h=roads.land.at(x,z)
    if(!wet){
      n.set(0,1,0)
      plane.set(n,-SEA)
    }else if(Math.abs(p.y-h)<.58){
      const a=roads.land
      n.set(a.at(x-6,z)-a.at(x+6,z),12,a.at(x,z-6)-a.at(x,z+6)).normalize()
      plane.setFromNormalAndCoplanarPoint(n,this.direction.set(x,h+.018,z))
    }else{
      const link=roads.snap(x,z,28,p.y)?.seg
      if(link?.elevated){
        const dh=link.ya-link.yb
        n.set(link.dx*dh,link.length,link.dz*dh).normalize()
      }else n.set(0,1,0)
      plane.setFromNormalAndCoplanarPoint(n,this.direction.set(x,p.y+.01,z))
    }
    const altitude=plane.distanceToPoint(eye.position)
    if(altitude<.12){this.color.value=null;this.rendered.value=0;return}
    this.waterline.set(n.x,n.y,n.z,plane.constant)
    this.prev=now
    this.sampledPosition.copy(eye.position)
    this.sampledRotation.copy(eye.quaternion)
    eye.updateMatrixWorld()
    cam.position.copy(eye.position).addScaledVector(n,-2*altitude)
    cam.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(n)
    cam.lookAt(eye.getWorldDirection(this.direction).reflect(n).add(cam.position))
    cam.near=.1;cam.far=wet?980:1550;cam.aspect=eye.aspect;cam.fov=eye.fov+4
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    // In reflected view space the road replaces the near plane. Preserve
    // the diagonally opposite far corner of the perspective frustum.
    plane.constant-=.046
    plane.applyMatrix4(cam.matrixWorldInverse)
    const v=this.clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant)
    const q=this.diagonal.set(Math.sign(v.x),Math.sign(v.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
    v.multiplyScalar(2/v.dot(q))
    const a=cam.projectionMatrix.elements
    a[2]=v.x;a[6]=v.y;a[10]=1+v.z;a[14]=v.w
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    this.projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    const previous=renderer.getRenderTarget()
    const auto=renderer.shadowMap.autoUpdate,needs=renderer.shadowMap.needsUpdate
    this.rendered.value=0
    this.color.value=null
    // From the driver's seat the visible asphalt starts beyond the bonnet.
    // A view from below the road should never see the dashboard through
    // the floor. Keep the whole taxi for chase and river reflections.
    const hide=wet&&cabin?.visible
    try{
      if(hide)cabin.visible=false
      renderer.shadowMap.autoUpdate=false
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(this.target)
      renderer.render(scene,cam)
    }finally{
      if(hide)cabin.visible=true
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate=auto
      renderer.shadowMap.needsUpdate=needs
    }
    this.captured=true
    this.color.value=this.target.texture
    this.rendered.value=mode
  }
}

export const wetHeader=`
  uniform sampler2D wetFrame;
  uniform mat4 wetTransform;
  uniform vec4 wetGrade;
  uniform float reflectionReady;
  // Replace the incident radiance, before the GGX integration. This avoids
  // double-counting the sky or applying Fresnel a second time over wet paint.
  vec3 planarRadiance(vec3 environment,vec3 pos,vec3 unitNormal,float rough,float coverage,float mode){
    if(reflectionReady!=mode||coverage<.001)return environment;
    vec4 q=wetTransform*vec4(pos,1.);
    if(q.w<=.05)return environment;
    vec3 ray=normalize(pos-cameraPosition);
    vec3 baseline=reflect(ray,wetGrade.xyz);
    vec3 reflected=reflect(ray,unitNormal);
    float d=length(pos-cameraPosition);
    vec4 offset=wetTransform*vec4((reflected-baseline)*min(d*.21,mode==1.?2.8:19.),0.);
    vec2 uv=(q.xy+offset.xy)/max(.001,q.w+offset.w)*.5+.5;
    float altitude=abs(dot(wetGrade,vec4(pos,1.)));
    float limit=max(abs(uv.x-.5),abs(uv.y-.5));
    float valid=1.-smoothstep(.43,.498,limit);
    if(mode==1.)valid*=(1.-smoothstep(.16,1.35,altitude))*(1.-smoothstep(52.,115.,d));
    else valid*=(1.-smoothstep(.5,4.5,altitude))*(1.-smoothstep(160.,390.,d));
    float spread=float(textureSize(wetFrame,0).x)*rough*rough;
    float mip=log2(1.+spread*(mode==1.?.092:.15));
    vec3 reflectedLight=textureLod(wetFrame,uv,mip).rgb;
    return mix(environment,reflectedLight,coverage*valid);
  }
`
