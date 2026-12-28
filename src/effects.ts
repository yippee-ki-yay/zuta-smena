import {cab} from './cars/shape'
import * as T from 'three'
import {clamp,random,type Roads} from './geo'
import type {VehicleState} from './physics'
import dimensions from '../scripts/fleet/dimensions.json'
import {courier,BICYCLE} from './traffic/kinds'
import type {Agent} from './traffic'
import {tyreMark} from './tyre-marks'
import {Snowfall} from './winter/snowfall'

const particles=376
// One hard stop from 80 km/h takes over a hundred strips. The ring has
// to outlast the minutes its marks stay on the road.
const strips=6000
class Particles{
  private cursor=0
  private pos=new Float32Array(3*particles)
  private vel=new Float32Array(3*particles)
  private time=new Float32Array(particles)
  private life=new Float32Array(particles)
  private size=new Float32Array(particles)
  private opacity=new Float32Array(particles)
  private floor=new Float32Array(particles)
  private tint=new Float32Array(4*particles)
  private scale=new Float32Array(particles)
  private grit=new Uint8Array(particles)
  private mesh:T.Points
  private rng=random(48176)
  constructor(scene:T.Scene){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(this.pos,3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('tint',new T.BufferAttribute(this.tint,4).setUsage(T.DynamicDrawUsage))
    g.setAttribute('radius',new T.BufferAttribute(this.scale,1).setUsage(T.DynamicDrawUsage))
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,
      uniforms:{screenHeight:{value:1}},
      vertexShader:`
        attribute vec4 tint;
        attribute float radius;
        uniform float screenHeight;
        varying vec4 color;
        varying float mist;
        void main(){
          color=tint;
          vec4 p=modelViewMatrix*vec4(position,1.);
          // Project the world-space diameter with this pass's focal length.
          // CubeCamera uses a negative FOV for its WebGL faces.
          float focal=.5*screenHeight*abs(projectionMatrix[1][1]);
          float pixels=abs(radius)*focal/max(-p.z,.1);
          gl_PointSize=clamp(pixels,1.,max(1.,screenHeight*.153));
          color.a*=min(1.,pixels);
          mist=step(0.,radius);
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`
        varying vec4 color;
        varying float mist;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          float r=max(0.,1.-dot(p,p));
          float a=color.a*mix(step(.19,r),r*r,mist);
          if(a<.005)discard;
          gl_FragColor=vec4(color.rgb,a);
        }`
    })
    this.mesh=new T.Points(g,material);this.mesh.frustumCulled=false;this.mesh.visible=false
    this.mesh.onBeforeRender=renderer=>{
      material.uniforms.screenHeight.value=renderer.getRenderTarget()?.height??renderer.domElement.height
    }
    this.mesh.renderOrder=6;scene.add(this.mesh)
  }
  emit(x:number,y:number,z:number,vx:number,vy:number,vz:number,life:number,size:number,c:number,sharp=false,ground=y-.1,opacity=1) {
    const i=this.cursor++%particles
    this.pos.set([x,y,z],3*i);this.vel.set([vx,vy,vz],3*i)
    this.time[i]=this.life[i]=life
    this.opacity[i]=opacity
    this.size[i]=size;this.floor[i]=ground;this.grit[i]=+sharp
    this.tint.set([(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,1],4*i)
  }
  update(dt:number,s:VehicleState,night:boolean){
    const rand=this.rng
    for(const e of s.impacts){
      if(e.speed<2.1||e.impulse<80)continue
      for(let j=0;j<clamp(e.energy*65,3,48);j++){
        const speed=rand()*Math.min(e.speed*.46,8.4),dir=rand()*Math.PI*2
        const vx=Math.sin(dir)*speed+e.vx*.32,vz=Math.cos(dir)*speed+e.vz*.32
        const color=rand()<.15?0xeffaff:rand()>.4?0x32302b:0x8a8983
        this.emit(e.x,e.y+.03,e.z,vx,rand()*3.9+.56,vz,.52+rand()*1.02,.018+rand()*.055,color,true,s.y+.04)
        if(j%4===0)this.emit(e.x,e.y,e.z,vx*.34,.62+rand(),vz*.34,.56+rand()*.7,.8+rand()*1.2,night?0x83878e:0xd7d3c9)
      }
    }
    let active=0
    for(let i=0;i<particles;i++){
      const k=i*3
      if(this.time[i]<=0)continue
      this.time[i]-=dt
      const hard=this.grit[i]===1
      const t=clamp(this.time[i]/this.life[i])
      this.pos[k]+=dt*this.vel[k];this.pos[k+1]+=dt*this.vel[k+1];this.pos[k+2]+=dt*this.vel[k+2]
      if(hard){
        this.vel[k+1]-=dt*9.81
        if(this.pos[k+1]<this.floor[i]){
          this.pos[k+1]=this.floor[i]
          this.vel[k+1]=Math.abs(this.vel[k+1])*.28
          this.vel[k]*=.67;this.vel[k+2]*=.67
        }
      }
      this.tint[4*i+3]=hard?clamp(t*4):.36*t*t*this.opacity[i]*clamp((1-t)*9)
      this.scale[i]=this.size[i]*(hard?-1:.38+(1-t)*1.55)
      active++
    }
    this.mesh.visible=active>0
    if(active>0)for(const att of Object.values(this.mesh.geometry.attributes))att.needsUpdate=true
  }
  clear(){this.time.fill(0);this.tint.fill(0)}
}
class Tracks {
  private pos=new Float32Array(strips*18)
  private uv=new Float32Array(strips*12)
  private times=new Float32Array(strips*6)
  private clock={value:0}
  private geometry=new T.BufferGeometry()
  private attributes:T.BufferAttribute[]
  private cursor=0
  private held=[false,false,false,false]
  private side=Array.from({length:8},()=>new T.Vector3())
  private next=new T.Vector3()
  private right=new T.Vector3()
  private leftEdge=new T.Vector3()
  private rightEdge=new T.Vector3()
  private strength=new Float32Array(4)
  private emission=new Float32Array(4)
  private random=random(37520)
  constructor(scene:T.Scene){
    const g=this.geometry
    g.setAttribute('position',new T.BufferAttribute(this.pos,3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('uv',new T.BufferAttribute(this.uv,2).setUsage(T.DynamicDrawUsage))
    g.setAttribute('when',new T.BufferAttribute(this.times,1).setUsage(T.DynamicDrawUsage))
    this.attributes=Object.values(g.attributes) as T.BufferAttribute[]
    g.setDrawRange(0,0)
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,
      uniforms:{now:this.clock},
      vertexShader:`attribute float when;varying vec2 vUV;uniform float now;varying float lived;
        void main(){
          lived=now-when;vUV=uv;
          // Faded strips wait in the ring to be reused. Keep them off screen.
          gl_Position=lived>210.?vec4(2.,2.,2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 vUV;varying float lived;
        void main(){
          float lane=1.-smoothstep(.39,.5,abs(vUV.x-.5));
          // A tyre held at the limit prints its ribs. A locked one smears
          // them into a solid band of rubber.
          lane*=mix(.72+.28*step(.18,fract(vUV.x*4.)),1.,smoothstep(.5,.72,vUV.y));
          gl_FragColor=vec4(.042,.034,.03,lane*vUV.y*(1.-smoothstep(150.,210.,lived)));
        }`
    })
    const mesh=new T.Mesh(g,m)
    mesh.frustumCulled=false;mesh.name='Tyre marks';mesh.renderOrder=2;scene.add(mesh)
  }
  clear(){
    this.held.fill(false)
    this.emission.fill(0)
    this.geometry.setDrawRange(0,0)
    this.cursor=0
  }

  update(dt:number,s:VehicleState,roads:Roads,particles:Particles,wet:number,night:boolean){
    if(!dt)return
    this.clock.value+=dt
    const speed=Math.hypot(s.vx,s.vz),r=this.random
    let laid=0
    for(let w=0;w<4;w++){
      const load=s.wheelLoad[w],ground=s.wheelSurfaces[w]==='grass'
      const tread=Math.abs(s.wheelSpeeds[w])
      const motion=Math.max(speed,tread)
      const water=s.wheelSurfaces[w]==='water'?1:Math.min(wet,clamp((1-s.wheelGrip[w])/.22))
      const scrub=s.skids[w]*clamp((motion-1.3)/3.8)
      const mark=tyreMark(s,w,water)
      if(load<=0||motion<1.9||scrub<.16&&mark<.08&&!ground&&water<.06){
        this.held[w]=false
        this.emission[w]=0
        continue
      }
      const side=w%2?1:-1
      const mid=this.next.set(side*cab.halfTrack,0,w<2?-cab.halfBase:cab.halfBase).applyQuaternion(s.quaternion)
      mid.x+=s.x;mid.z+=s.z
      mid.y=roads.ground(mid.x,mid.z,s.y).y+.023
      if(Math.abs(mid.y-s.y)>.58){this.held[w]=false;continue}

      // The unloaded inside wheel makes less smoke. A spinning drive wheel
      // can still lift dust while the body has barely started moving.
      const pressure=clamp(Math.sqrt(load/(w<2?2280:1520)),0,1.18)
      const spray=water*clamp((motion-3.7)/12)
      const dirt=ground?clamp((motion-2)/6)*(1-.82*water):0
      // A tyre held at the limit only gives off a wisp. A locked one pours.
      const smoke=Math.max(scrub*scrub,.22*mark*mark)*(1-water)
      const density=pressure*Math.max(dirt,smoke,spray)
      const rate=(12+Math.min(motion,30)*.95)*density
      this.emission[w]+=dt*rate
      const mist=spray>.03&&spray>=smoke
      const tint=ground&&!mist?(night?0x302720:0x94816c)
        :night?(mist?0x233047:0x30323b):(mist?0x88949d:0xb4b8bc)
      const h=s.heading+(w<2?s.steer:0),c=Math.cos(h),u=Math.sin(h)
      while(this.emission[w]>=1){
        const lag=--this.emission[w]/rate
        const scatter=side*(.13+.6*r())*(mist?1.45:1)
        const trail=mist?-.08:ground?.035:.13
        const lift=mist?.2+.28*r():.26+.49*r()
        particles.emit(mid.x-s.vx*lag,mid.y+.05,mid.z-s.vz*lag,
          s.vx*trail+scatter*c+.27*(r()-.5),lift,s.vz*trail+scatter*u+.27*(r()-.5),
          (mist?.38:ground?.71:1.06)*(.72+.48*r()),(mist?.81:1.07)*(.74+.51*r()),
          tint,false,mid.y,(mist?.49:.63)*Math.min(1,density+.16))
      }
      if(mark<.08||speed<.72){this.held[w]=false;continue}

      // Use the path of the contact patch. A sliding car can be moving
      // across the tyre face, or even backwards through a handbrake turn.
      const a=this.side[w*2],b=this.side[w*2+1]
      const dx=mid.x-(a.x+b.x)*.5,dz=mid.z-(a.z+b.z)*.5
      const d2=dx*dx+dz*dz
      // Longer strips at speed, where the path is straighter, spare the ring.
      if(this.held[w]&&d2<Math.max(.042,speed*speed*.0009))continue
      const dir=this.right.set(c,0,u)
      const linked=this.held[w]&&d2<6.25
      if(linked){
        dir.set(-dz,0,dx).normalize()
        if(dir.x*(b.x-a.x)+dir.z*(b.z-a.z)<0)dir.negate()
      }
      dir.multiplyScalar(.0725)
      const left=this.leftEdge.copy(mid).sub(dir),right=this.rightEdge.copy(mid).add(dir)
      const alpha=Math.min(.85,mark*.82)
      if(linked){
        const k=this.cursor++%strips
        for(let i=0;i<6;i++){
          const at=k*6+i
          const point=i===0?a:i===1||i===4?b:i===5?right:left
          point.toArray(this.pos,at*3)
          this.uv[at*2]=i===1||i>=4?1:0
          this.uv[at*2+1]=point===a||point===b?this.strength[w]:alpha
          this.times[at]=this.clock.value
        }
        laid++
      }
      this.held[w]=true
      this.strength[w]=linked?alpha:0
      a.copy(left);b.copy(right)
    }
    if(laid){
      this.geometry.setDrawRange(0,Math.min(this.cursor,strips)*6)
      // Upload the new strips alone, in two runs where they wrap the ring.
      const first=(this.cursor-laid)%strips,tail=Math.min(laid,strips-first)
      for(const att of this.attributes){
        const n=att.itemSize*6
        att.addUpdateRange(first*n,tail*n)
        if(laid>tail)att.addUpdateRange(0,(laid-tail)*n)
        att.needsUpdate=true
      }
    }
  }
}

export class Effects {
  private dust:Particles
  private vent=0
  private aerosol=random(4018)
  private wheelMist=random(3714)
  private ejected=new WeakMap<Agent,number>()
  private tyres:Tracks
  private rain:T.LineSegments
  private elapsed={value:0}
  private rainfall={value:0}
  private wind={value:new T.Vector2()}
  private snowfall=new Snowfall()
  constructor(scene:T.Scene,private roads:Roads){
    this.dust=new Particles(scene);this.tyres=new Tracks(scene)
    const rng=random(87210)
    const points=new Float32Array(3800*6)
    for(let i=0;i<points.length;i+=6){
      const x=rng()*40,y=rng()*21,z=rng()*40
      points.set([x,y,z,x,y,z],i)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(points,3))
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{seconds:this.elapsed,wind:this.wind,rainfall:this.rainfall},
      vertexShader:`uniform float seconds,rainfall;uniform vec2 wind;varying float alpha;
        void main(){
          float lead=mod(float(gl_VertexID),2.);
          vec3 v=position+vec3(-1.8,-15.,.7)*seconds;
          v=mod(v-cameraPosition,vec3(40.,21.,40.))-vec3(20.,5.,20.);
          float d=length(v);
          float birth=fract(dot(position.xz,vec2(.7121,.3771)));
          float density=smoothstep(.91*birth,.91*birth+.09,rainfall);
          alpha=.31*density*(1.-smoothstep(6.,21.,d))*smoothstep(.6,2.4,d)*(.3+.7*lead);
          v+=cameraPosition+lead*.031*vec3(-1.8-wind.x,-15.,.7-wind.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
        }`,
      fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.83,.89,1.,alpha);}`
    })
    this.rain=new T.LineSegments(geo,mat)
    this.rain.frustumCulled=false;this.rain.visible=false;this.rain.renderOrder=8;scene.add(this.rain,this.snowfall.points)
  }
  reset(){this.dust.clear();this.tyres.clear();this.vent=0;this.ejected=new WeakMap()}
  // Spray leaves the tread at the back axle. Keep it in the shared dust
  // batch, with sub-frame spacing even at 30 Hz and one trail per bike.
  private passingSpray(dt:number,p:VehicleState,cars:readonly Agent[],wet:number,night:boolean){
    const rng=this.wheelMist,cs=Math.cos(p.heading),sn=Math.sin(p.heading)
    for(const a of cars){
      if(a.speed<3.6||a.parked||a.route?.line[a.route.current+1].path.seg.road.tunnel)continue
      const dx=a.x-p.x,dz=a.z-p.z,d=dx*dx+dz*dz
      if(d>44**2||Math.abs(a.y-p.y)>4)continue
      const narrow=courier(a.type)
      const speed=clamp((a.speed-3.6)/(a.type===BICYCLE?3.4:10))
      const load=wet*speed*clamp(1.36-d/(43**2))
      if(load<.07)continue
      const hz=load*(narrow?14:24)
      let carry=(this.ejected.get(a)??rng())+dt*hz
      if(carry>=1){
        const shape=dimensions[a.type],x=Math.sin(a.heading),z=-Math.cos(a.heading)
        const axle=shape.length*(a.type===4?.263:.315)
        const cone=dx*sn-dz*cs
        const lit=cone>1.9&&Math.abs(dx*cs+dz*sn)<1.2+cone*.26
        const shade=night?(lit?0xb7b1a6:a.braking?0x853437:0x394559):0x87929e
        const r=narrow?0:shape.width*.407
        const span=narrow?.38:a.type===4?1.09:.78
        while(carry>=1){
          const lag=--carry/hz
          for(let side=-1;side<=1;side+=2){
            const u=side*r,scatter=(narrow?rng()-.5:side)*(.32+rng()*.59)
            const v=-a.speed*(.054+.057*rng())
            const k=-(axle+lag*a.speed)
            this.dust.emit(a.x-z*u+x*k,a.y+.072-a.pitch*axle+u*a.roll,a.z+x*u+z*k,
              v*x-z*scatter,.2+.43*rng(),v*z+x*scatter,
              .32+.21*rng(),span*(.76+.45*rng()),shade,false,a.y,
              (.12+.31*load)*(narrow?.59:1))
            if(narrow)break
          }
        }
      }
      this.ejected.set(a,carry)
    }
  }
  update(dt:number,p:VehicleState,wet:number,night:boolean,damage=0,cars:readonly Agent[]=[]){
    // Steam escapes through the right edge of the bonnet. Moving air
    // carries each puff away from the grille as the vehicle pulls away.
    if(damage>674){
      const severity=clamp((damage-630)/355)
      this.vent-=dt*(.56+severity)
      const u=Math.sin(p.heading),c=Math.cos(p.heading),r=this.aerosol
      while(this.vent<0){
        this.vent+=.068+r()*.057
        const along=1.08+r()*.41,side=.504+r()*.089
        const vx=p.vx*.42+.14+(r()-.5)*.38,vz=p.vz*.42+(r()-.5)*.32
        this.dust.emit(p.x+side*c+u*along,p.y+.75,p.z+side*u-c*along,
          vx,.68+r()*.57,vz,.6+severity*(.67+r()*.46),.26+r()*.51,night?0x878682:r()<.6?0xcbd3cd:0xe4ede9)
        // A written-off engine also pours black smoke from the middle. One
        // that went under water only steams.
        if(damage>=1000)for(let i=0;i<3;i++){
          const ahead=1.15+r()*.5,over=(r()-.5)*.8
          this.dust.emit(p.x+over*c+u*ahead,p.y+.8,p.z+over*u-c*ahead,
            vx*.6,.95+r()*.8,vz*.6,1.9+r()*1.1,1.1+r()*1,night?(r()<.5?0x1b1b1a:0x2a2928):r()<.5?0x17181a:0x2f3032,false,p.y,2.3)
        }
      }
    }else this.vent=0
    if(wet>.15&&dt>0)this.passingSpray(dt,p,cars,wet,night)
    this.tyres.update(dt,p,this.roads,this.dust,wet,night)
    this.dust.update(dt,p,night)
    this.wind.value.set(p.vx,p.vz)
  }
  /** Rain and snow in the air, on the start screen too, where nothing else moves. */
  fall(dt:number,rain:number,snow:number,night:boolean){
    this.elapsed.value+=dt
    this.rainfall.value=rain
    this.rain.visible=rain>.002
    this.snowfall.update(dt,snow,night)
  }
}
