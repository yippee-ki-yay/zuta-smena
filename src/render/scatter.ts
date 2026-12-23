import * as T from 'three'
import type { Palette } from '../materials'

// Render just the back faces of bounds around individual street lamps.
// Integrate along the portion of each view ray in the volume, up to the
// first opaque pixel. The two free contact-buffer channels carry warm and
// cool scatter, sharing the depth-aware upsample and temporal resolve.
const bounds=64
export class LampScatter {
  private origins=new T.InstancedBufferAttribute(new Float32Array(bounds*4),4).setUsage(T.DynamicDrawUsage)
  private geometry=new T.InstancedBufferGeometry()
  private pool:{x:number,y:number,z:number,t:number,rank:number}[]=[]
  private list:typeof this.pool=[]
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.ShaderMaterial>
  constructor(private palette:Palette,depth:T.Texture,resolution:T.Vector2){
    const cube=new T.BoxGeometry(2,2,2)
    const g=this.geometry
    g.index=cube.index
    g.setAttribute('position',cube.getAttribute('position'))
    g.setAttribute('bulb',this.origins)
    g.instanceCount=0
    const m=new T.ShaderMaterial({
      name:'Lamp scatter',side:T.BackSide,depthWrite:false,depthTest:false,
      blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      transparent:true,toneMapped:false,
      uniforms:{depthImage:{value:depth},extent:{value:resolution},night:palette.night,wet:palette.rain},
      vertexShader:`
        attribute vec4 bulb;
        varying vec3 ray;
        varying vec3 localEye;
        varying vec3 span;
        varying float warm;
        void main(){
          float h=clamp(abs(bulb.w)*.435,4.6,11.8);
          span=vec3(h*.42,h*.50,h*.42);
          warm=step(0.,bulb.w);
          vec3 center=bulb.xyz-vec3(0.,span.y,0.);
          localEye=cameraPosition-center;
          ray=span*position-localEye;
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        }
      `,
      fragmentShader:`
        varying vec3 ray;
        varying vec3 localEye;
        varying vec3 span;
        varying float warm;
        uniform highp sampler2D depthImage;
        uniform vec2 extent;
        uniform float night,wet;
        void main(){
          // Exit is the back face. Clip entry to the box and exit to the
          // depth of a building, canopy, cyclist or the windscreen frame.
          vec3 dir=normalize(ray);
          vec3 nearPlane=(-span*sign(dir)-localEye)/(dir+vec3(.000001));
          float entry=max(0.,max(nearPlane.x,max(nearPlane.y,nearPlane.z)));
          float front=abs(texture2D(depthImage,gl_FragCoord.xy/extent).a);
          float end=min(length(ray),front/max(.01,-(mat3(viewMatrix)*dir).z));
          if(end<=entry)discard;
          float ds=(end-entry)/6.;
          float density=0.;
          for(int i=0;i<6;i++){
            vec3 p=localEye+dir*(entry+ds*(float(i)+.5));
            float h=span.y-p.y;
            float r=.53+.48*h;
            float q=dot(p.xz,p.xz)/(r*r);
            float edge=1.-smoothstep(.83,1.,h/(2.*span.y));
            density+=edge*(1.-smoothstep(.35,1.1,q))*exp2(-2.2*q)/(1.6+h*h);
          }
          float path=length(localEye);
          float fade=1.-smoothstep(57.,94.,path);
          float signal=density*ds*night*fade*(.034+.086*wet);
          gl_FragColor=vec4(0.,0.,signal*warm,signal*(1.-warm));
        }
      `
    })
    this.mesh=new T.Mesh(g,m)
    this.mesh.frustumCulled=false
  }
  draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    if(this.palette.night.value<.035)return
    const p=camera.position,m=camera.matrixWorld.elements
    const list=this.list
    list.length=0
    const k=Math.abs(camera.projectionMatrix.elements[0])
    for(const lamp of this.palette.lamps.local){
      const x=lamp.x-p.x,z=lamp.z-p.z,y=lamp.y-p.y-4.5
      if(Math.abs(x)>94||Math.abs(z)>94)continue
      const d=x*x+y*y+z*z
      if(d>94*94)continue
      const forward=-x*m[8]-y*m[9]-z*m[10]
      if(forward< -8||Math.abs(x*m[0]+y*m[1]+z*m[2])*k>forward+9*(1+k))continue
      const i=list.length
      const unit=this.pool[i]??={x:0,y:0,z:0,t:0,rank:0}
      unit.x=lamp.x;unit.y=lamp.y;unit.z=lamp.z
      unit.t=lamp.warm?lamp.reach:-lamp.reach
      unit.rank=d
      list.push(unit)
    }
    if(!list.length)return
    if(list.length>bounds)list.sort((a,b)=>a.rank-b.rank)
    this.geometry.instanceCount=Math.min(bounds,list.length)
    for(let i=0;i<this.geometry.instanceCount;i++){
      const a=list[i]
      this.origins.setXYZW(i,a.x,a.y,a.z,a.t)
    }
    this.origins.needsUpdate=true
    const clear=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(this.mesh,camera)}finally{renderer.autoClear=clear}
  }
}
