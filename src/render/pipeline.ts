import {lowGraphics} from './low'
import * as T from 'three'
import type {Palette} from '../materials'
import {LampScatter} from './scatter'
import {ResolutionBudget} from './budget'
import {WorldSurfaces} from './surfaces'
import {triangle,contacts,temporal,glare,presentation} from './shading'

const nearest=T.NearestFilter
function target(name:string,count=1){
  const rt=new T.WebGLRenderTarget(1,1,{
    count,type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,
    depthBuffer:count>1,stencilBuffer:false,generateMipmaps:false
  })
  rt.texture.name=name
  return rt
}
function fullScreen(){
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  const mesh=new T.Mesh(geom,new T.ShaderMaterial())
  mesh.frustumCulled=false
  return mesh
}
function pass(name:string,fragmentShader:string,uniforms:Record<string,T.IUniform>){
  return new T.ShaderMaterial({name,uniforms,vertexShader:triangle,fragmentShader,depthTest:false,
    depthWrite:false,blending:T.NoBlending,toneMapped:name==='Display'})
}
function radical(i:number,b:number){
  let n=0
  for(let f=1/b;i>0;i=Math.floor(i/b),f/=b)n+=(i%b)*f
  return n
}

// Center the finite sequence exactly. Changing quality or resetting history
// must not introduce a systematic offset from projected HUD button positions.
export function halton(count:number){
  const offsets=Array.from({length:count},(_,i)=>new T.Vector2(radical(i+1,2),radical(i+1,3)))
  const centre=offsets.reduce((sum,p)=>sum.add(p),new T.Vector2()).divideScalar(count)
  return offsets.map(p=>p.sub(centre))
}
const sequence=halton(8)

export class Pipeline{
  readonly budget=new ResolutionBudget()
  readonly hdr:boolean
  readonly surfaces:WorldSurfaces
  readonly stats={hdr:false,slots:0,width:0,height:0,history:0,cuts:0,calls:0,triangles:0,shutter:0}
  motionBlur=true
  rearPass=false
  /** Low graphics go without the shade in corners and where things touch. */
  private bare=false
  private fullWorld=target('Scene radiance',3)
  private lowWorld=target('Scene radiance',2)
  private world=this.fullWorld
  private indirect=target('Contact visibility')
  private history=[target('Film A'),target('Film B')]
  private bloom=Array.from({length:4},(_,i)=>target('Glare '+i))
  private card=fullScreen()
  private camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private before=new T.Matrix4()
  private current=new T.Matrix4()
  private saved=new T.Matrix4()
  private previousPos=new T.Vector3()
  private previousRot=new T.Quaternion()
  private sunVS=new T.Vector3()
  private jitter=new T.Vector2()
  private texel=new T.Vector2()
  private aoSize=new T.Vector2()
  private focal=new T.Vector2()
  private frame=0
  private slot=0
  private quality=-1
  private taxi?:T.Object3D
  private step=0
  private scatter:LampScatter
  private ao:T.ShaderMaterial
  private resolve:T.ShaderMaterial
  private down:T.ShaderMaterial
  private present:T.ShaderMaterial
  constructor(private r:T.WebGLRenderer,private palette:Palette){
    const [light,motion,surface]=this.world.textures
    for(const velocity of [motion,this.lowWorld.textures[1]]){
      velocity.magFilter=velocity.minFilter=nearest
      velocity.name='Screen velocity and eye depths'
    }
    surface.magFilter=surface.minFilter=nearest
    surface.name='View normal, roughness, indirect response'
    surface.type=T.UnsignedByteType
    this.scatter=new LampScatter(palette,motion,this.aoSize)
    this.indirect.texture.minFilter=this.indirect.texture.magFilter=nearest
    const gl=r.getContext()
    const complete=(t:T.WebGLRenderTarget)=>{
      r.setRenderTarget(t)
      return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
    }
    this.hdr=(r.extensions.has('EXT_color_buffer_float')||r.extensions.has('EXT_color_buffer_half_float'))
      &&complete(this.world)&&complete(this.indirect)
    r.setRenderTarget(null)
    this.stats.hdr=this.hdr
    this.surfaces=new WorldSurfaces(palette,this.hdr)
    const common={texel:{value:this.texel},motionTex:{value:motion},lightTex:{value:light}}
    this.ao=pass('Contacts',contacts,{...common,faces:{value:surface},sunVS:{value:this.sunVS},
      focal:{value:this.focal},phase:{value:0},strength:{value:0},jitter:{value:this.jitter}})
    this.resolve=pass('Temporal resolve',temporal,{...common,oldFrame:{value:null},trust:{value:0},
      indirect:{value:this.indirect.texture},aoSize:{value:this.aoSize},sampleOffset:{value:new T.Vector2()}})
    this.down=pass('Glare',glare,{source:{value:null},radius:{value:new T.Vector2()},cutoff:{value:1}})
    this.present=pass('Display',presentation,{...common,lightTex:{value:null},sharpness:{value:.32},
      glare0:{value:this.bloom[0].texture},glare1:{value:this.bloom[1].texture},glare2:{value:this.bloom[2].texture},
      glare3:{value:this.bloom[3].texture},night:palette.night,wet:palette.rain,bloomPower:{value:.055},shutter:{value:0}})
    r.domElement.addEventListener('webglcontextrestored',()=>this.reset(true))
  }
  reset(relight=false){
    if(relight)this.surfaces.probe.reset()
    this.frame=this.stats.history=0
    this.stats.cuts++
  }
  private configure(w:number,h:number,q:number){
    if(this.quality===q&&this.bare===lowGraphics.on&&this.world.width===w&&this.world.height===h)return
    this.reset()
    // Low still reconstructs visibility from depth for the temporal pass.
    // It never reads surface normals, so omit that colour attachment.
    if(this.bare!==lowGraphics.on){
      this.world.dispose()
      this.world=lowGraphics.on?this.lowWorld:this.fullWorld
      // These uniforms are shared with the contact and display passes.
      this.resolve.uniforms.lightTex.value=this.world.texture
      this.resolve.uniforms.motionTex.value=this.world.textures[1]
    }
    this.world.setSize(w,h)
    this.stats.width=w;this.stats.height=h
    this.texel.set(1/w,1/h)
    this.history.forEach(t=>t.setSize(w,h))
    const factor=[.364,.5,.675][q]
    this.aoSize.set(Math.ceil(w*factor),Math.ceil(h*factor))
    this.indirect.setSize(this.aoSize.x,this.aoSize.y)
    this.bloom.forEach((target,i)=>{
      const scale=(q===0?4:2)*(1<<i)
      target.setSize(Math.ceil(w/scale),Math.ceil(h/scale))
    })
    if(this.quality!==q||this.bare!==lowGraphics.on){
      this.quality=q
      this.bare=lowGraphics.on
      this.ao.defines={AO_TAPS:[5,9,15][q],SUN_TAPS:[3,5,8][q],...(this.bare?{BARE:1}:{})}
      this.resolve.defines=q?{CUBIC_HISTORY:1}:{}
      this.present.defines={BLUR_SAMPLES:[4,6,9][q]}
      this.ao.needsUpdate=this.resolve.needsUpdate=this.present.needsUpdate=true
    }
  }
  // Submit all of the world's shader variants together. Without a warm-up,
  // first use synchronously queries every program before linking the next.
  async warmup(scene:T.Scene,cam:T.PerspectiveCamera,q:number,progress:(n:number)=>void){
    this.surfaces.prepare(scene)
    const r=this.r,previous=r.getRenderTarget()
    const gl=r.getContext()
    const parallel=gl.getExtension('KHR_parallel_shader_compile')
    try{
      if(this.hdr){
        this.configure(this.world.width,this.world.height,q)
        r.setRenderTarget(this.world)
      }
      r.compile(scene,cam)
      if(this.hdr){
        // Compile screen passes before the first scene draw. Synchronous
        // linking after that draw would wait for the entire city to render.
        if(q)r.compile(this.scatter.mesh,cam)
        for(const m of [this.ao,this.resolve,this.down,this.present]){
          this.card.material=m
          if(m===this.present)r.setRenderTarget(null)
          r.compile(this.card,this.camera)
        }
      }
    }finally{
      r.setRenderTarget(previous)
    }
    // Stage the largest images before the first draw. Texture conversion
    // in the middle of a render can synchronise pending GPU work.
    progress(.1)
    const images=Object.values(this.palette.textures)
    let start=performance.now()
    for(let i=0;i<images.length;i++){
      r.initTexture(images[i])
      progress(.1+.36*(i+1)/images.length)
      if(performance.now()-start>=16){
        await new Promise<void>(resolve=>setTimeout(resolve,0))
        start=performance.now()
      }
    }
    // Prime uniforms as each linked program becomes available. Waiting for
    // the slowest shader before starting this work left the bar stuck.
    const pending=new Set(r.info.programs)
    const total=pending.size
    while(pending.size){
      if(gl.isContextLost())throw new Error('Graphics context lost')
      start=performance.now()
      for(const program of pending){
        if(program.usedTimes>0){
          if(parallel&&!gl.getProgramParameter(program.program,parallel.COMPLETION_STATUS_KHR))continue
          program.getUniforms()
        }
        pending.delete(program)
        if(performance.now()-start>=16)break
      }
      progress(.46+.54*(1-pending.size/total))
      if(pending.size)await new Promise<void>(resolve=>setTimeout(resolve,8))
    }
  }
  // ANGLE can defer final native pipeline creation until the first draw.
  // Let that work finish behind the loading screen before starting the clock.
  async ready(){
    const gl=this.r.getContext() as WebGL2RenderingContext
    const sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!sync)return
    const start=performance.now()
    try{
      gl.flush()
      do{
        await new Promise<void>(resolve=>setTimeout(resolve,12))
        if(gl.clientWaitSync(sync,0,0)!==gl.TIMEOUT_EXPIRED)break
      }while(performance.now()-start<5000&&!gl.isContextLost())
    }finally{
      gl.deleteSync(sync)
    }
  }
  prepare(scene:T.Scene,car:T.Object3D,dt:number){
    this.taxi=car
    this.step=dt
    this.surfaces.prepare(scene)
  }
  private blit(material:T.ShaderMaterial,out:T.WebGLRenderTarget|null){
    this.card.material=material
    this.r.setRenderTarget(out)
    this.r.render(this.card,this.camera)
  }
  render(scene:T.Scene,cam:T.PerspectiveCamera,q:number,still=false){
    const r=this.r
    if(still)this.surfaces.prepare(scene)
    if(!this.hdr){
      r.render(scene,cam)
      return
    }
    const scale=still?1:this.budget.scale
    const w=Math.round(r.domElement.width*scale),h=Math.round(r.domElement.height*scale)
    if(!w||!h)return
    this.configure(w,h,q)
    if(!still&&this.taxi)this.surfaces.probe.update(r,scene,this.taxi,this.step,q,this.palette.mirror.captured||this.rearPass)
    cam.updateMatrixWorld()
    if(this.previousRot.angleTo(cam.quaternion)>.32||cam.position.distanceToSquared(this.previousPos)>25)this.reset()
    this.previousRot.copy(cam.quaternion)
    this.previousPos.copy(cam.position)
    this.saved.copy(cam.projectionMatrix)
    this.current.multiplyMatrices(this.saved,cam.matrixWorldInverse)
    this.focal.set(.5*this.saved.elements[0],.5*this.saved.elements[5])
    this.sunVS.copy(this.palette.sunDir.value).transformDirection(cam.matrixWorldInverse)
    const auto=r.info.autoReset
    const shadowAuto=r.shadowMap.autoUpdate
    r.info.autoReset=false
    r.info.reset()
    if(still)this.reset()
    try{
      const n=still?sequence.length:1
      for(let sample=0;sample<n;sample++){
        if(sample>0)r.shadowMap.autoUpdate=false
        this.expose(scene,cam,w,h,still)
      }
    }finally{
      cam.projectionMatrix.copy(this.saved)
      cam.projectionMatrixInverse.copy(this.saved).invert()
      r.setRenderTarget(null)
      r.shadowMap.autoUpdate=shadowAuto
      r.info.autoReset=auto
    }
    this.stats.slots=this.surfaces.moving
    this.stats.calls=r.info.render.calls;this.stats.triangles=r.info.render.triangles
    if(still)this.reset()
  }
  private expose(scene:T.Scene,cam:T.PerspectiveCamera,w:number,h:number,still:boolean){
    const r=this.r,day=this.palette.night.value,wet=this.palette.rain.value
    const ready=this.frame>0
    if(!ready)this.before.copy(this.current)
    const offset=sequence[this.frame%sequence.length]
    this.resolve.uniforms.sampleOffset.value.copy(offset)
    this.jitter.copy(offset).multiply(this.texel)
    const e=cam.projectionMatrix.elements
    e[8]=this.saved.elements[8]-2*this.jitter.x
    e[9]=this.saved.elements[9]-2*this.jitter.y
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    this.surfaces.begin(cam,this.before,this.jitter,w,h,ready,still||this.step<=0)
    r.setRenderTarget(this.world)
    r.render(scene,cam)
    this.surfaces.commit(this.current)
    this.before.copy(this.current)

    this.ao.uniforms.strength.value=(1.-day*.92)*(1.-wet*.67)
    this.ao.uniforms.phase.value=(this.frame%8)*.375
    this.blit(this.ao,this.indirect)
    if(this.quality)this.scatter.draw(r,cam)
    this.resolve.uniforms.trust.value=ready?Math.min(1,this.frame/(this.frame+1)*1.15):0
    this.resolve.uniforms.oldFrame.value=this.history[this.slot].texture
    this.slot=1-this.slot
    const film=this.history[this.slot]
    this.blit(this.resolve,film)
    let source=film
    for(const level of this.bloom){
      const radius=source===film?.51:1.04
      this.down.uniforms.source.value=source.texture
      this.down.uniforms.cutoff.value=source===film?1.11-day*.51:0
      this.down.uniforms.radius.value.set(radius/source.width,radius/source.height)
      this.blit(this.down,level)
      source=level
    }
    // Fixed time shutter across 30/60/120 Hz, capped at a fraction of a
    // frame. Cuts, still photographs, pauses and new history never smear.
    const speed=ready&&this.motionBlur&&!still&&this.step>.0005?Math.min(.82,.0075/this.step):0
    const u=this.present.uniforms
    u.lightTex.value=film.texture
    u.bloomPower.value=.089+.087*day+wet*.026
    u.sharpness.value=[.36,.285,.205][this.quality]+(still?0:(1-this.budget.scale)*.36)
    this.stats.shutter=u.shutter.value=speed
    this.blit(this.present,null)
    this.stats.history=++this.frame
  }
}
