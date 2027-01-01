import {AirTraffic} from './airport/traffic'
import {lowGraphics} from './render/low'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {binaryAsset} from './transport'
import {clamp,delta,mix} from './geo'
import type {Palette} from './materials'
import type {City} from './city'
import type {VehicleState} from './physics'
import {brankoRoof,isInTunnel} from './spans/profiles'
import {Pipeline} from './render/pipeline'
import {installRangeDraws} from './render/mesh-bounds'
import {Atmosphere} from './atmosphere'
import type {Yugo} from './yugo'
import {cabinGain,DriverInertia} from './driver/inertia'
import {shotRange,shotRise} from './taxi/wreck'
import type {Stage} from './garage/showroom'
import {cab} from './cars/shape'
import {handheld,uploadPixels} from './device'

export const times=['Afternoon','Golden hour','Night'] as const
// Solar elevations and horizontal bearings measured from the two HDR skies.
const lightDirections=[new T.Vector3(-.75,.769,.64),new T.Vector3(-.89,.149,.51),new T.Vector3(.56,.41,-.46)]
const skyYaw=lightDirections.map((v,k)=>(k===1?.675:.626)-Math.atan2(v.z,v.x))
// The fade occupies the end of each period, including the return to day.
const stageSeconds=300,fadeSeconds=45
const colors=(...values:number[])=>values.map(hex=>new T.Color(hex))
const sunlight=colors(0xffedcf,0xffc38e,0x9bbcff)
const skylight=colors(0xe8f4ff,0xdeefff,0x8ca4ca)
const groundLight=colors(0xd4bba1,0xc09774,0x7a6454)
const clearFog=colors(0xb4cde4,0xf7caa2,0x283344)
const stormFog=colors(0x8b9cab,0x8b9cab,0x273449)
/** An outside camera pulling back from the car, whichever view was in use.
 * Yaw is a compass angle, so the picture holds while the car spins. */
export interface Shot {yaw:number;turn:number;progress:number}
/** A sky at half the size, each texel the mean of four. */
function smaller(from:Uint16Array,w:number,h:number){
  const {fromHalfFloat,toHalfFloat}=T.DataUtils,width=w>>1,height=h>>1,data=new Uint16Array(width*height*4)
  for(let y=0,to=0;y<height;y++)for(let x=0;x<width;x++)for(let k=0;k<4;k++,to++){
    const i=(y*2*w+x*2)*4+k,j=i+w*4
    data[to]=toHalfFloat((fromHalfFloat(from[i])+fromHalfFloat(from[i+4])+fromHalfFloat(from[j])+fromHalfFloat(from[j+4]))/4)
  }
  return {data,width,height}
}

function decodeSky(bytes:ArrayBuffer){
  const raw=new HDRLoader().setDataType(T.HalfFloatType).parse(bytes)
  const pixels=raw.data as unknown as Uint16Array
  const sky=handheld?smaller(pixels,raw.width,raw.height):{data:pixels,width:raw.width,height:raw.height}
  const cap=T.DataUtils.toHalfFloat(29)
  for(let i=0;i<sky.data.length;i++)if(sky.data[i]>cap)sky.data[i]=cap
  return sky
}

export class View {
  renderer:T.WebGLRenderer
  readonly pipeline:Pipeline
  private skyKey=''
  private cloudCover=0
  private lastShadow=-Infinity
  private lastBeam=new T.Vector3()
  private lastAim=new T.Vector3()
  private previousLamps=-1
  private shadowSide=new T.Vector3()
  private shadowUp=new T.Vector3()
  private centre=new T.Vector3()
  scene=new T.Scene()
  camera=new T.PerspectiveCamera(47,1,.12,3400)
  sun=new T.DirectionalLight()
  hemi=new T.HemisphereLight()
  fog=new T.FogExp2(0xc3d3df,.00145)
  skies:T.DataTexture[]=[]
  headlights:T.SpotLight[]=[]
  mode:0|1=1
  portrait=false
  shot?:Shot
  /** The shop's camera, looking at a part of the parked car. */
  stage?:Stage
  private stageEye=new T.Vector3()
  private stageAim=new T.Vector3()
  get inCabin(){return this.stage?this.stage.inside:this.mode===1&&!this.portrait&&!this.shot}
  /** Move to another part, or with nothing to show, hand the view back. */
  present(stage?:Stage){
    const before=this.stage
    this.stage=stage
    if(before?.inside===stage?.inside&&before&&stage)return
    // Žika works under a lamp. The street keeps its own light otherwise.
    if(!before||!stage)this.overcast(this.cloudCover,true)
    if(!before&&stage)this.renderer.toneMappingExposure*=this.level(1,1.15,2.1)
    // Cut between the street, the cabin and the way back to driving.
    if(stage){this.stageEye.copy(stage.eye);this.stageAim.copy(stage.aim)}
    this.ready=false
    this.pipeline.reset()
  }
  time=2
  private cycleTime=true
  private stageAge=0
  private daylightBlend=0
  private stormColor=new T.Color()
  raining=false
  snowing=false
  automaticLights=true
  lights=false
  highBeam=false
  flashDark=false
  get beamOn(){return !this.flashDark&&(this.highBeam||this.lights)}
  private boost=0
  lookingBack=false
  consoleView=false
  private inspect=0
  private readonly inertia=new DriverInertia()
  private readonly motionPreference=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined
  private chasePitch=0
  yaw=0; orbit=0; tilt=0
  hold=0
  // Set while a look-drag still has its button down.
  held=false
  private gaze?:{x:number,y:number}
  private pendingImpact=0
  intro=true
  private sky:Atmosphere
  private flights=new AirTraffic()
  private timer=0
  private zoom=1
  private focal=new T.Vector3()
  private ready=false
  private previousFov=0
  resolution=1
  /** Economy, balanced or high. Low graphics are economy with `lowGraphics` on. */
  quality=1
  constructor(public palette:Palette,canvas:HTMLCanvasElement){
    this.renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
    installRangeDraws(this.renderer)
    // The scene origin never moves. Recomputing its matrix would force
    // every fixed building to recompute its own for each camera.
    this.scene.matrixAutoUpdate=false
    this.pipeline=new Pipeline(this.renderer,palette)
    this.scene.onBeforeRender=(_renderer,_scene,camera)=>this.pipeline.surfaces.roadLights.forCamera(camera)
    this.renderer.shadowMap.enabled=true
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.outputColorSpace=T.SRGBColorSpace
    this.scene.fog=this.fog
    this.sky=new Atmosphere(this.scene,palette)
    this.scene.add(this.hemi,this.sun,this.sun.target,palette.lamps.root)
    this.sun.castShadow=true
    Object.assign(this.sun.shadow.camera,{left:-79,right:79,bottom:-79,top:79,near:.3,far:370})
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.mapSize.set(2048,2048)
    this.sun.shadow.bias=-.000108;this.sun.shadow.normalBias=.029
    this.sun.shadow.radius=1.75
    for(let i=0;i<2;i++){
      const light=new T.SpotLight(0xffe9bc,0,54,.592,.72,2)
      light.castShadow=true
      light.shadow.autoUpdate=false
      light.shadow.mapSize.set(640,640)
      light.shadow.camera.near=.24
      light.shadow.bias=-.000056
      light.shadow.normalBias=.019
      light.shadow.intensity=.91
      this.headlights.push(light)
      this.scene.add(light,light.target)
    }
    this.refreshTime()
    this.resize()
    window.addEventListener('resize',()=>this.resize())
    canvas.addEventListener('webglcontextrestored',()=>{
      this.sky.contextRestored()
      this.refreshTime()
    })
  }
  resize(){
    this.pipeline.budget.reset(this.quality)
    const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
    const limit=lowGraphics.on?640000:[handheld?820000:1140000,2290000,3840000][this.quality]
    const ratio=Math.min(devicePixelRatio*this.resolution,
      Math.sqrt(limit/(w*h)),[1460,2120,2760][this.quality]/Math.max(w,h))
    this.renderer.setDrawingBufferSize(w,h,Math.max(ratio,1/Math.min(w,h)))
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
  }
  async loadSky(index:number) {
    const name=['kloofendal_38d_partly_cloudy_puresky_2k','kloppenheim_06_puresky_2k'][index]
    const bytes=await binaryAsset('./textures/'+name+'.hdr')
    const sky=decodeSky(bytes)
    const hdr=new T.DataTexture(sky.data,sky.width,sky.height,T.RGBAFormat,T.HalfFloatType)
    uploadPixels(hdr,()=>decodeSky(bytes).data)
    hdr.wrapS=T.RepeatWrapping
    hdr.flipY=true
    hdr.colorSpace=T.LinearSRGBColorSpace
    hdr.minFilter=hdr.magFilter=T.LinearFilter
    hdr.needsUpdate=true
    hdr.mapping=T.EquirectangularReflectionMapping
    this.skies[index]=hdr
    if(index===(this.time===1?1:0))this.refreshTime()
    return hdr
  }
  setTime(k:number,cycle=this.cycleTime){
    this.cycleTime=cycle
    this.stageAge=0
    this.daylightBlend=0
    this.time=k
    this.refreshTime()
  }
  advanceTime(dt:number){
    if(!this.cycleTime)return
    this.stageAge+=dt
    if(this.stageAge>=stageSeconds){
      const elapsed=this.stageAge
      this.setTime((this.time+Math.floor(elapsed/stageSeconds))%times.length)
      this.stageAge=elapsed%stageSeconds
    }
    if(this.stageAge<=stageSeconds-fadeSeconds)return
    this.daylightBlend=T.MathUtils.smoothstep(this.stageAge,stageSeconds-fadeSeconds,stageSeconds)
    this.blendLighting()
    this.overcast(this.cloudCover,true)
  }
  refreshTime(){
    const k=this.time
    const hdr=this.skies[k===1?1:0]||this.skies[0]
    this.scene.background=this.fog.color
    this.sky.update(hdr,k,skyYaw[k],this.fog.color)
    const skyKey=k+'-'+hdr?.uuid
    if(this.skyKey!==skyKey){this.pipeline.reset(true);this.skyKey=skyKey}
    this.blendLighting()
    this.overcast(this.cloudCover,true)
    if(this.automaticLights)this.lights=k!==0||this.cloudCover>.66
  }
  private blendLighting(){
    const k=this.time,next=(k+1)%times.length,t=this.daylightBlend
    this.sky.transition(this.skies[next===1?1:0]||this.skies[0],skyYaw[next],t)
    this.palette.night.value=this.level(0,.15,1)
    this.sun.color.lerpColors(sunlight[k],sunlight[next],t)
    this.hemi.color.lerpColors(skylight[k],skylight[next],t)
    this.hemi.groundColor.lerpColors(groundLight[k],groundLight[next],t)
    this.palette.sunDir.value.lerpVectors(lightDirections[k],lightDirections[next],t).normalize()
    this.shadowSide.crossVectors(this.sun.up,this.palette.sunDir.value).normalize()
    this.shadowUp.crossVectors(this.palette.sunDir.value,this.shadowSide).normalize()
  }
  private level(day:number,gold:number,night:number){
    const t=this.daylightBlend
    return this.time===0?mix(day,gold,t):this.time===1?mix(gold,night,t):mix(night,day,t)
  }
  overcast(cover:number,force=false){
    if(!force&&this.cloudCover===cover)return
    this.cloudCover=cover
    const k=this.time,next=(k+1)%times.length,t=this.daylightBlend
    this.stormColor.lerpColors(stormFog[k],stormFog[next],t)
    this.fog.color.lerpColors(clearFog[k],clearFog[next],t).lerp(this.stormColor,.78*cover)
    this.fog.density=this.level(.00058,.00092,.00226)*(1+.68*cover)
    this.sun.intensity=this.level(3.91,4.1,.41)*(1-.53*cover)
    const ambient=this.pipeline.hdr?this.level(.398,.274,.315):this.level(2.29,1.95,.66)
    this.hemi.intensity=ambient*(1-.07*cover)
    this.scene.environmentIntensity=this.level(.715,.53,1.11)
    this.renderer.toneMappingExposure=this.level(1.07,1.0,1.32)*(1+this.level(.13,.13,.08)*cover)
    this.sky.overcast(cover)
    if(this.pipeline.hdr)this.scene.environment=this.sky.environment(this.renderer)
  }
  setQuality(choice:number){
    this.pipeline.reset(true)
    lowGraphics.on=choice<0
    const q=this.quality=Math.max(0,choice)
    // Shadows on the street around the taxi only, as sharp as on Economy.
    const size=lowGraphics.on?512:[1024,2048,3072][q],reach=this.shadowReach
    Object.assign(this.sun.shadow.camera,{left:-reach,right:reach,bottom:-reach,top:reach})
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.mapSize.set(size,size)
    for(const light of this.headlights){
      // Keep the two spot slots constant across all profiles. Removing
      // them forces Three to recompile every lit material in Belgrade.
      // With the map released and updates disabled, Economy does no
      // shadow draws for the headlamps and uses unoccluded direct light.
      light.shadow.intensity=q===0?0:.91
      light.shadow.needsUpdate=false
      light.shadow.matrix.identity()
      const headSize=q===2?1024:640
      light.shadow.mapSize.set(headSize,headSize)
      light.shadow.map?.dispose()
      light.shadow.map=null
    }
    this.sun.shadow.map?.dispose();this.sun.shadow.map=null
    this.resolution=lowGraphics.on?.62:[.76,1,1.18][q];this.resize()
  }
  private get shadowReach(){return lowGraphics.on?40:79}
  shake(n:number){
    this.pendingImpact=Math.min(1,this.pendingImpact+n)
  }
  inspectConsole(){
    this.gaze=undefined
    this.intro=false
    this.consoleView=!this.consoleView
    this.hold=0
    this.orbit=0
    this.tilt=0
  }
  // Recorded drives aim the view at a gaze target in the windscreen; the
  // player drags instead. A broad centre and a resting zone over the wheel
  // and phone keep the controls steady.
  look(x:number,y:number){
    if(this.portrait||this.consoleView||this.lookingBack)return
    const side=x*2-1,up=y*2-1
    const axis=(v:number,dead:number)=>Math.sign(v)*clamp((Math.abs(v)-dead)/(1-dead))**1.26
    let turn=axis(side,.103),pitch=axis(up,.138)
    if(this.inCabin){
      const phone=.5+.60/this.camera.aspect
      const panel=clamp((y-.43)/.114)*clamp((x-.309)/.095)*clamp((phone+.21-x)/.075)
      turn*=1-panel
      pitch*=1-panel
    }
    if(!turn&&!pitch&&this.intro&&this.inCabin)return
    this.intro=false
    this.gaze={x:turn*(this.inCabin?1.86:Math.PI),y:pitch*(this.inCabin?(up<0?.56:1.04):up<0?.16:.79)}
    this.hold=turn||pitch?1.68:.32
  }
  center(){
    if(this.portrait)this.reset()
    this.consoleView=false
    this.gaze={x:0,y:0}
    this.intro=false
    this.hold=.28
  }
  // A held mouse turns the view the way it travels, sideways as well as up
  // and down. A finger and the stick keep the sideways sense they had, and
  // the portrait camera circles the driver as before.
  drag(dx:number,dy:number,follow=false){
    this.gaze=undefined
    if(this.consoleView){
      this.orbit+=.502*this.inspect
      this.tilt+=.579*this.inspect
      this.consoleView=false
      this.inspect=0
    }
    this.intro=false
    if(this.portrait){
      this.orbit=clamp(this.orbit-dx*.006,-1.13,.19)
      this.tilt=clamp(this.tilt+dy*.001,-.045,.08)
      return
    }
    this.orbit-=(follow?-dx:dx)*.006
    this.tilt=clamp(this.tilt+dy*.004,this.inCabin?-.53:-.16,this.inCabin?1.09:.81)
    this.hold=2.1
    if(this.inCabin){this.orbit=clamp(this.orbit,-1.84,1.84)}
  }
  reset(active=false,portrait=false){
    this.portrait=portrait
    this.shot=this.stage=undefined
    this.pipeline.reset()
    this.gaze=undefined;this.ready=false;this.orbit=0;this.tilt=0;this.hold=0;this.intro=active
    this.pendingImpact=0;this.zoom=1
    this.consoleView=false;this.inspect=0
    this.inertia.reset()
    this.boost=0
    this.highBeam=this.flashDark=false
  }
  private blockDistance(city:City,origin:T.Vector3,dir:T.Vector3,range:number){
    let best=range
    for(const c of city.obstacles(origin.x,origin.z,range+1)){
      if(c.kind!=='wall'||c.height<2.5||origin.y<c.y-1.2||origin.y>c.y+c.height)continue
      const dx=c.x2-c.x1,dz=c.z2-c.z1
      const det=dx*dir.z-dz*dir.x
      if(Math.abs(det)<1e-5)continue
      const t=((origin.x-c.x1)*dir.z-(origin.z-c.z1)*dir.x)/det
      const d=((origin.x-c.x1)*dz-(origin.z-c.z1)*dx)/det
      if(t>=0&&t<=1&&d>.07&&d<best)best=Math.max(.1,d-.37)
    }
    return best
  }
  update(dt:number,s:VehicleState,car:Yugo,city:City){
    const speed=Math.abs(s.speed),inside=this.inCabin
    if(speed>.9)this.intro=false
    this.timer+=dt
    this.palette.time.value=this.timer
    // A hand resting mid-drag has not finished looking.
    this.hold=this.held?2.1:Math.max(0,this.hold-dt)
    if(this.gaze&&(this.hold||speed<=1.4)){
      this.orbit=T.MathUtils.damp(this.orbit,this.gaze.x,14,dt)
      this.tilt=T.MathUtils.damp(this.tilt,this.gaze.y,14,dt)
      if(Math.abs(this.gaze.x-this.orbit)+Math.abs(this.gaze.y-this.tilt)<.0008){
        this.orbit=this.gaze.x;this.tilt=this.gaze.y;this.gaze=undefined
      }
    }else if(!this.hold&&speed>1.4){
      this.gaze=undefined
      this.orbit+=delta(this.orbit,0)*(1-Math.exp(-dt*3.4))
      this.tilt*=Math.exp(-dt*3.4)
    }
    if(this.intro&&inside){this.orbit=0;this.tilt=0}
    else if(this.intro){
      const atSlavija=s.z>913&&s.z<948&&Math.abs(s.x-496)<10
      this.orbit=atSlavija?(this.camera.aspect<.94?-.17:-.355):-.505
      this.tilt=atSlavija?-.075:-.119
    }
    const chaseYaw=s.heading+(this.lookingBack?Math.PI:0)
    if(!this.ready)this.yaw=chaseYaw
    else this.yaw+=delta(this.yaw,chaseYaw)*(1-Math.exp(-dt*(this.lookingBack?15:6.35)))
    const cam=this.camera
    const centred=!this.lookingBack&&this.hold===0&&Math.abs(this.orbit)+Math.abs(this.tilt)<.095
    const glance=inside&&centred?car.arms.glance:undefined
    const automatic=centred&&!this.intro&&!this.consoleView&&!(glance&&glance.pitch>.035)
    const motion=this.inertia.step(dt,s,automatic,this.pendingImpact,this.motionPreference?.matches)
    if(dt>0)this.pendingImpact=0
    const gain=inside?cabinGain(cam.aspect,innerHeight):1
    const boost=this.motionPreference?.matches||this.lookingBack||this.consoleView?0:s.boost||0
    this.boost=T.MathUtils.damp(this.boost,boost,boost>this.boost?7:4,dt)
    const newFov=this.stage?this.stage.fov+(cam.aspect<1?8:0):this.portrait?58+Math.max(0,1-cam.aspect)*36:(inside?65:45.7)+this.boost*(inside?3.1:4.6)+motion.fov*gain*(inside?.78:1)+(cam.aspect<1.22?(1.22-cam.aspect)*28:0)
    if(Math.abs(this.previousFov-newFov)>.01||!this.ready){
      cam.near=inside?.047:.095
      cam.fov=newFov;cam.updateProjectionMatrix();this.previousFov=newFov
    }
    if(this.stage){
      const {eye,aim,inside,covered,below}=this.stage,ease=1-Math.exp(-dt*5.5)
      this.stageEye.lerp(eye,ease);this.stageAim.lerp(aim,ease)
      this.focal.copy(this.stageAim).applyQuaternion(s.quaternion).add(car.root.position)
      cam.position.copy(this.stageEye).applyQuaternion(s.quaternion).add(car.root.position)
      if(!inside){
        const dir=cam.position.clone().sub(this.focal),range=dir.length()*(1+clamp(1.15-cam.aspect)*.45)
        dir.normalize()
        const free=this.blockDistance(city,this.focal,dir,range)
        cam.position.copy(this.focal).addScaledVector(dir,free)
        const ground=city.roads.ground(cam.position.x,cam.position.z,s.y)
        if(ground.y-s.y<3)cam.position.y=Math.max(cam.position.y,ground.y+.3)
      }
      cam.lookAt(this.focal)
      // Put the part in the middle of what the shop leaves free.
      const half=Math.tan(T.MathUtils.degToRad(cam.fov/2))
      if(below)cam.rotateX(-Math.atan(half*covered))
      else cam.rotateY(-Math.atan(half*cam.aspect*covered))
    }else if(this.portrait){
      // A temporary dash-mounted camera. Stay inside the glass and below
      // the mirror as the player drags around the seated driver.
      const angle=.32+this.orbit
      cam.position.set(-.344-.52*Math.sin(angle),1.083+this.tilt,.086-.52*Math.cos(angle))
        .applyQuaternion(s.quaternion).add(car.root.position)
      this.focal.set(-.344,1,.086).applyQuaternion(s.quaternion).add(car.root.position)
      cam.lookAt(this.focal)
    }else if(inside){
      const pos=car.cockpit.clone()
      if(speed>2.5)this.consoleView=false
      this.inspect=T.MathUtils.damp(this.inspect,this.consoleView?1:0,10,dt)
      const head=gain*(1-this.inspect)
      pos.x+=motion.x*head
      pos.y+=motion.y*head
      pos.z+=motion.z*head
      cam.position.copy(pos.applyQuaternion(s.quaternion)).add(car.root.position)
      cam.quaternion.copy(s.quaternion)
      const c=!this.lookingBack?this.inspect:0
      const follow=this.lookingBack?0:motion.look*head
      cam.rotateY(-this.orbit-(this.lookingBack?Math.PI:0)-follow-mix(glance?.yaw||0,.502,c))
      cam.rotateX(-.209-this.tilt-mix(glance?.pitch||0,.579,c))
      if(!this.lookingBack){
        // Counter a fraction of the sprung body's roll without flattening
        // the actual road banking. The seat remains fixed at rest.
        cam.rotateZ(motion.x*head)
        cam.rotateX(motion.z*head*.32)
      }
    }else{
      const shot=this.shot
      const spin=shot?shot.yaw+shot.turn*shot.progress:this.yaw+this.orbit+motion.slip
      const sin=Math.sin(spin),cos=Math.cos(spin)
      const range=(shot?shotRange(shot.progress):5.95+Math.max(0,cab.longer)*.55+this.boost*.31+motion.fov*.255+motion.z*4.4)*(1+clamp(.9-cam.aspect)*.39)
      const lookY=1.05+cab.taller*.6+motion.y*1.2
      const lag=motion.x*3.5
      this.focal.set(s.x+lag*cos,s.y+lookY,s.z+lag*sin)
      const horizontal=new T.Vector3(-sin,0,cos)
      const pitch=new T.Vector3(0,0,-1).applyQuaternion(s.quaternion).y
      this.chasePitch=this.ready?T.MathUtils.damp(this.chasePitch,pitch,10,dt):pitch
      const inTunnel=isInTunnel(city.roads,s)
      const elevation=clamp(shot?shotRise(shot.progress):.231+this.tilt-this.chasePitch*Math.cos(this.orbit)*.8,.06,inTunnel?.315:1.16-.68*brankoRoof(s,11))
      const dir=horizontal.clone().multiplyScalar(Math.cos(elevation))
      dir.y=Math.sin(elevation)
      const wall=this.blockDistance(city,this.focal,dir,range)
      this.zoom=Math.min(wall/range,this.zoom+dt*1.3)
      if(this.zoom<.37){
        cam.position.copy(this.focal).addScaledVector(dir,range*this.zoom)
        cam.position.y+=3.45*(1-this.zoom/.37)
      }else cam.position.copy(this.focal).addScaledVector(dir,range*this.zoom)
      const ground=city.roads.ground(cam.position.x,cam.position.z,s.y)
      if(ground.y-s.y<3)cam.position.y=Math.max(cam.position.y,ground.y+.64)
      const shift=shot?0:this.intro?(cam.aspect<.98?-.13:.08):motion.look*5.8*this.zoom*Math.min(1,cam.aspect)
      cam.lookAt(this.focal.x+shift*cos,this.focal.y,this.focal.z+shift*sin)
      cam.rotateX(.065+motion.fov*.0077-clamp(.95-cam.aspect)*.145)
    }
    const forwardX=Math.sin(s.heading),forwardZ=-Math.cos(s.heading)
    // Snap perpendicular to sunlight in shadow texels, not in world axes.
    // This keeps roof lines and branch shadows still as the driver creeps.
    const ahead=lowGraphics.on?16:23,centre=this.centre.set(s.x+forwardX*ahead,s.y,s.z+forwardZ*ahead)
    const texel=2*this.shadowReach/this.sun.shadow.mapSize.x
    for(const axis of [this.shadowSide,this.shadowUp]){
      const d=centre.dot(axis)
      centre.addScaledVector(axis,Math.round(d/texel)*texel-d)
    }
    this.sun.target.position.copy(centre)
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.palette.sunDir.value,170)
    for(let i=0;i<2;i++){
      const l=this.headlights[i],side=i?1:-1
      l.intensity=this.beamOn?(this.highBeam?5360:1590):0
      l.distance=this.highBeam?96:54
      l.shadow.needsUpdate=this.beamOn&&this.quality>0
      l.position.set(car.shape.head.x*side,car.shape.head.y,car.shape.head.z).applyQuaternion(s.quaternion).add(car.root.position)
      l.target.position.set(side*(this.highBeam?.97:1.74),this.highBeam?.48:-.85,-20).applyQuaternion(s.quaternion).add(car.root.position)
    }
    this.pipeline.surfaces.beamHigh.value=Number(this.highBeam)
    this.pipeline.surfaces.beamUp.value.set(0,1,0).applyQuaternion(s.quaternion)
    this.flights.update(this.scene,cam.position,city.roads.land,this.timer)
    this.palette.lamps.update(s,city,this.renderer.domElement.height)
    this.pipeline.prepare(this.scene,car.root,dt)
    this.palette.mirror.update(this.renderer,this.scene,cam,city.roads,s,this.quality,
      this.palette.rain.value>.03&&!isInTunnel(city.roads,s),this.inCabin?car.root:undefined)
    this.ready=true
  }
  draw(still=false){
    // Reuse the last shadow maps for one busy frame at night, only while
    // the two beams still agree to within 22 cm on a 20 m stretch of road.
    const lamp=this.headlights[0],mapper=this.renderer.shadowMap,auto=mapper.autoUpdate
    const reuse=!still&&this.time===2&&this.pipeline.stats.history>0
      &&(this.palette.mirror.captured||this.pipeline.rearPass||this.quality===1&&this.raining)
      &&this.timer>this.lastShadow&&this.timer-this.lastShadow<.024&&this.previousLamps===lamp.intensity
      &&this.lastBeam.distanceToSquared(lamp.position)<.04&&this.lastAim.distanceToSquared(lamp.target.position)<.0484
    if(reuse)mapper.autoUpdate=false
    else{
      this.lastShadow=this.timer
      this.previousLamps=lamp.intensity
      this.lastBeam.copy(lamp.position)
      this.lastAim.copy(lamp.target.position)
    }
    try{this.pipeline.render(this.scene,this.camera,this.quality,still)}
    finally{mapper.autoUpdate=auto}
  }
}
