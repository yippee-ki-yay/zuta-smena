import {cab} from '../cars/shape'
import * as T from 'three'
import {clamp,delta,mix,type Roads} from '../geo'
import type {VehicleState} from '../physics'
import type {Yugo} from '../yugo'
import {CabPath,outsideCab} from './passenger-path'
import {PassengerDetail} from './passenger-detail'
import type {CastId} from './cast'
import {PassengerPose,reverseTime,seatLoad,swing} from './passenger-pose'
import {PassengerRig,ease,V} from './passenger-rig'

export interface PassengerRequest {
  id:number
  female:boolean
  name?:string
  cast?:CastId
  x:number
  z:number
  heading:number
  stage:'offer'|'pickup'|'boarding'|'riding'|'leaving'
  talking:boolean
  mouth?:number
}

const {sin,cos,hypot,atan2}=Math
const blend=(rate:number,dt:number)=>1-Math.exp(-rate*dt)
function rotate(a:number,b:number,t:number){return a+delta(a,b)*t}

/** One articulated adult. Walking poses use a local frame above the pavement.
 * Boarding and riding use the car's frame, including pitch, roll and heave. */
export class TaxiPassenger{
  private frame=new T.Group()
  private detail=new PassengerDetail()
  private pose=new PassengerPose()
  private rig?:PassengerRig
  private stage?:PassengerRequest['stage']
  private id?:number
  private female=false
  private cast?:CastId
  private elapsed=0
  private clock=0
  private door=0
  private talk=0
  private speak=0
  private lean=0
  private nod=0
  private lastHeading=0
  private face=0
  private hail=0
  private wait=new V()
  private pickup=new V()
  private route?:CabPath
  private approach=0
  private pending=0
  private preferred=new V()
  private avoided=false
  private saved=new V()
  private along=0
  private turn=0
  private exitOrigin=new V()
  private exitRotation=new T.Quaternion()
  private pickupYaw=0
  private post=0
  private distance=0
  private lastPoint=new V()
  private sample=new V()
  private inverse=new T.Quaternion()

  constructor(private scene:T.Scene,private car:Yugo,private roads:Roads){
    this.frame.name='Taxi fare'
    this.frame.userData.motionRoot=true
    this.frame.visible=false
    this.frame.add(this.detail.shadow,this.detail.belt)
    this.scene.add(this.frame)
  }

  get doorOpen(){return this.door}
  grip(out:T.Vector3){return this.rig?.grip(1,out)}
  get approaching(){return this.stage==='boarding'&&this.pending>.001}
  get weightOnSeat(){
    if(this.stage==='riding')return 1
    if(this.stage==='boarding')return seatLoad(this.elapsed)
    if(this.stage==='leaving')return seatLoad(reverseTime(this.elapsed))
    return 0
  }

  private curb(r:PassengerRequest,s:VehicleState,drop=false){
    const c=cos(r.heading),d=sin(r.heading)
    let best=Infinity
    const ans=new V()
    for(const side of [drop?2.413:2.4,2.126,2.754,3.032,3.318,3.619]){
      for(const forward of drop?[-.938,-.517,.166]:[1.3,.671,1.66,-.011]){
        const x=r.x+c*side+d*forward,z=r.z+d*side-c*forward
        const g=this.roads.ground(x,z,s.y)
        if(g.surface==='water')continue
        const weight=g.surface==='paving'?0:g.surface==='grass'?3.1:7.2
        const score=weight+Math.abs(side-(drop?2.413:2.4))+Math.abs(forward-(drop?-.938:1.3))*.491
        if(score<best){best=score;ans.set(x,g.y,z)}
      }
    }
    if(!Number.isFinite(best))ans.set(r.x+2.31*c,s.y,r.z+2.31*d)
    return ans
  }
  private indoor(){
    if(this.frame.parent!==this.car.root)this.car.root.add(this.frame)
    this.frame.position.set(0,0,0)
    this.frame.quaternion.identity()
  }
  private outdoor(at:T.Vector3){
    if(this.frame.parent!==this.scene)this.scene.add(this.frame)
    this.frame.position.copy(at)
    this.frame.quaternion.identity()
  }
  private toCar(s:VehicleState,p:T.Vector3){
    const q=p.clone().sub(this.sample.set(s.x,s.y,s.z)).applyQuaternion(this.inverse.copy(s.quaternion).invert())
    // The cabin sits a little ahead of the middle of a longer car.
    q.z+=cab.shift
    return q
  }
  private streetFloor=(x:number,z:number)=>{
    const p=this.frame.position
    return this.roads.ground(p.x+x,p.z+z,p.y).y-p.y
  }
  private carFloor=(x:number,z:number)=>{
    const origin=this.car.root.position
    const q=this.car.root.quaternion
    const p=this.sample.set(x,0,z).applyQuaternion(q).add(origin)
    return (this.roads.ground(p.x,p.z,origin.y).y-p.y)/Math.max(.55,1-2*(q.x*q.x+q.z*q.z))
  }
  private shadow(x:number,y:number,z:number,opacity=1){
    const sh=this.detail.shadow
    sh.visible=opacity>.015
    sh.position.set(x,y+.024,z)
    sh.material.opacity=opacity
  }
  private start(s:VehicleState,r:PassengerRequest){
    this.rig?.dispose()
    this.id=r.id
    this.female=r.female
    this.cast=r.cast
    this.stage=undefined
    this.rig=new PassengerRig(r.id,r.female,r.name,r.cast)
    this.frame.add(this.rig.mesh)
    this.preferred.copy(this.curb(r,s))
    this.wait.copy(this.preferred)
    this.avoided=false
    this.face=-r.heading+1.947
    this.clock=Math.abs((r.id*.13187)%27)
    this.hail=this.talk=this.speak=this.post=this.nod=this.lean=0
    this.along=r.heading
    this.lastHeading=s.heading
  }
  private enter(s:VehicleState,r:PassengerRequest){
    this.stage=r.stage
    this.elapsed=0
    this.distance=0
    this.post=0
    if(r.stage==='boarding'){
      this.pickup.copy(outsideCab(this.toCar(s,this.wait)))
      this.route=new CabPath(this.pickup,new V(1.287+cab.door,0,.682+cab.hinge))
      this.approach=Math.max(0,this.route.length-2.31)
      this.pending=this.approach/1.991
      this.pickupYaw=this.face+s.heading
      this.lastPoint.copy(this.pickup)
    }else if(r.stage==='leaving'){
      const away=this.toCar(s,this.curb(r,s,true))
      this.lastPoint.set(1.287+cab.door,0,.682+cab.hinge)
      this.route=new CabPath(this.lastPoint,away)
      const along=s.heading-r.heading
      const destination=new V(-sin(along)*9,0,-cos(along)*9).add(away)
      this.route.continueTo(destination)
    }
  }
  private waiting(dt:number,s:VehicleState){
    // Step aside for a cab that pulls up on the waiting mark itself.
    if(hypot(this.wait.x-s.x,this.wait.z-s.z)<7||this.avoided){
      const relative=this.toCar(s,this.preferred)
      if(Math.abs(relative.x)<1.34+cab.wider/2&&relative.z>-2.49+cab.nose&&relative.z<2.37+cab.tail){
        const local=this.toCar(s,this.wait)
        const side=local.x<0?-1:1
        relative.x=side*(1.379+cab.wider/2)
        this.avoided=true
      }else this.avoided=false
      relative.z-=cab.shift
      const target=relative.applyQuaternion(s.quaternion).add(this.sample.set(s.x,s.y,s.z))
      const distance=hypot(target.x-this.wait.x,target.z-this.wait.z)
      this.wait.lerp(target,clamp(2.616*dt/Math.max(.001,distance)))
      this.wait.y=this.roads.ground(this.wait.x,this.wait.z,s.y).y
    }
    this.outdoor(this.wait)
    const x=s.x-this.wait.x,z=s.z-this.wait.z,r=hypot(x,z)
    const target=atan2(-x,-z)
    this.face=rotate(this.face,target,blend(2.3,dt))
    const gaze=clamp(delta(this.face,target),-1.07,1.07)
    const attention=(1-ease(83,125,r))*(.168+.832*ease(-.884,-.29,sin(this.clock*1.639)))
    this.hail=mix(this.hail,attention,blend(5.94,dt))
    // A man who has been drinking since yesterday does not stand quite still.
    const sway=this.cast==='gane'?.3*sin(this.clock*1.13)+.14*sin(this.clock*2.31):0
    this.pose.walk(0,0,this.face+sway,0,0,gaze-sway*.5,this.hail,this.streetFloor)
    this.shadow(0,0,0)
  }
  private opening(dt:number){
    const t=this.elapsed
    const route=this.route!
    const distance=this.approach-1.991*this.pending+(route.length-this.approach)*clamp(t/.951)
    const {x,z}=route.point(distance)
    const y=this.carFloor(x,z)
    const step=hypot(x-this.lastPoint.x,z-this.lastPoint.z)
    this.distance+=step
    this.lastPoint.set(x,y,z)
    const moveYaw=route.yaw(distance)
    const yaw=rotate(rotate(this.pickupYaw,moveYaw,ease(0,.537,distance)),1.092,ease(.49,.917,t))
    if(t<=1.002)this.pose.walk(x,z,yaw,this.distance,step/Math.max(dt,.001),0,this.hail*(1-ease(0,.574,distance))*(1-ease(0,.357,t)),this.carFloor)
    this.pose.board(t,this.carFloor)
    this.shadow(mix(x,1.075,ease(1.461,1.947,t)),y,z,1-ease(1.863,2.461,t))
    this.door=swing(t)
    this.detail.belt.visible=t>3.439
  }
  private seated(dt:number,s:VehicleState){
    // Use the same measured acceleration as the driver's view. During a
    // skid the car can spin without accelerating the rider sideways.
    const moving=s.grounded?clamp(Math.hypot(s.speed,s.sideSpeed)/1.3):0
    const forward=clamp(s.longitudinalG*.081*moving,-.151,.097)
    const lateral=clamp(-s.lateralG*.09*moving,-.124,.124)
    this.nod=mix(this.nod,forward,blend(6.73,dt))
    this.lean=mix(this.lean,lateral,blend(6.33,dt))
    if(dt>0)for(const hit of s.impacts){
      if(hit.id==='@ground'||!hit.energy)continue
      const kick=hit.energy/Math.max(.3,Math.hypot(hit.localX,hit.localZ))
      this.nod=clamp(this.nod+hit.localZ*kick*.15,-.151,.097)
      this.lean=clamp(this.lean-hit.localX*kick*.12,-.124,.124)
    }
    const loose=this.cast==='gane'?1:0
    this.pose.ride(1,this.talk,this.lean*(1+loose*.7)+loose*.06*sin(this.clock*.9),this.nod+loose*(.035+.05*sin(this.clock*.57)))
    this.detail.belt.visible=true
  }
  private afterDoor(){
    const walking=Math.max(0,this.elapsed+this.post-2.418)
    const d=1.385*(walking-.095*clamp(walking/.19))
    const path=this.route!
    const pos=path.point(d),a=path.point(d-.197),b=path.point(d+.324)
    const angle=atan2(a.x-b.x,a.z-b.z)
    const yaw=rotate(1.061,angle,ease(0,.514,walking))
    this.distance=d
    return {pos,yaw}
  }
  private leaving(s:VehicleState){
    const t=reverseTime(this.elapsed)
    const {pos:{x,z},yaw}=this.afterDoor()
    const y=this.carFloor(x,z)
    if(t<=1.002)this.pose.walk(x,z,yaw,this.distance,1.385*ease(0,.231,this.distance),0,0,this.carFloor)
    this.pose.board(t,this.carFloor)
    this.shadow(x,y,z,1-ease(1.863,2.461,t))
    this.door=swing(t)
    this.detail.belt.visible=t>3.439
    this.exitOrigin.set(0,0,-cab.shift).applyQuaternion(s.quaternion)
    this.exitOrigin.x+=s.x;this.exitOrigin.y+=s.y;this.exitOrigin.z+=s.z
    this.exitRotation.copy(s.quaternion)
    this.lastHeading=s.heading
  }
  private continueWalk(dt:number){
    if(!this.rig||this.stage!=='leaving'||this.elapsed<2.49||this.post>=5.894){
      this.frame.visible=false;this.stage=undefined
      return
    }
    this.post+=dt
    this.clock+=dt
    const {pos,yaw}=this.afterDoor()
    const angle=yaw-this.lastHeading
    this.saved.copy(pos).setY(0).applyQuaternion(this.exitRotation).add(this.exitOrigin)
    this.saved.y=this.roads.ground(this.saved.x,this.saved.z,this.saved.y).y
    this.outdoor(this.saved)
    this.pose.begin(this.rig,this.clock)
    this.pose.walk(0,0,angle,this.distance,1.385,0,0,this.streetFloor)
    this.pose.finish(this.rig,0)
    this.fade()
  }
  private fade(){
    if(!this.rig)return
    const fade=1-ease(4.74,5.861,this.post)
    this.rig.mesh.material.opacity=fade
    if(fade<1&&!this.rig.mesh.material.transparent){
      this.rig.mesh.material.transparent=true
      this.rig.mesh.material.depthWrite=false
      this.rig.mesh.material.needsUpdate=true
    }
    this.shadow(0,0,0,fade)
  }
  /** Nobody came, or the driver cancelled. The rider sets off along the pavement, away from the cab. */
  private giveUp(dt:number,s:VehicleState){
    if(!this.rig||!this.frame.visible||this.post>=5.894){
      this.frame.visible=false;this.stage=undefined
      return
    }
    if(!this.post){
      const ahead=(s.x-this.wait.x)*sin(this.along)-(s.z-this.wait.z)*cos(this.along)
      this.turn=ahead>0?Math.PI-this.along:-this.along
      this.distance=0
    }
    this.post+=dt
    this.clock+=dt
    this.face=rotate(this.face,this.turn,blend(4.2,dt))
    this.hail=mix(this.hail,0,blend(5.94,dt))
    const speed=1.385*ease(.25,1.1,this.post)
    this.distance+=speed*dt
    this.wait.x-=sin(this.face)*speed*dt
    this.wait.z-=cos(this.face)*speed*dt
    this.wait.y=this.roads.ground(this.wait.x,this.wait.z,this.wait.y).y
    this.outdoor(this.wait)
    this.pose.begin(this.rig,this.clock)
    this.pose.walk(0,0,this.face,this.distance,speed,0,this.hail,this.streetFloor)
    this.pose.finish(this.rig,0)
    this.fade()
  }
  update(dt:number,s:VehicleState,request?:PassengerRequest,reach=0){
    this.door=0
    this.detail.belt.visible=false
    this.detail.shadow.visible=false
    if(!request){
      if(this.stage==='pickup')this.giveUp(dt,s)
      else this.continueWalk(dt)
      return
    }
    if(!this.rig||this.stage===undefined||this.id!==request.id||this.female!==request.female||this.cast!==request.cast||this.post>0)this.start(s,request)
    if(this.stage!==request.stage)this.enter(s,request)
    const rig=this.rig!
    this.clock+=dt
    if(this.approaching)this.pending=Math.max(0,this.pending-dt)
    else this.elapsed+=dt
    const street=this.stage==='offer'||this.stage==='pickup'
    // Rain darkens the weave outdoors. Keep the same wet garment through
    // the boarding animation, then let it dry gradually inside the taxi.
    const outside=street||(this.stage==='leaving'&&this.elapsed>1.95)
    rig.dampness.value=outside?this.roads.wet:rig.dampness.value*Math.exp(-dt*.041)
    this.frame.visible=!street||hypot(this.wait.x-s.x,this.wait.z-s.z)<183
    if(!this.frame.visible)return
    this.speak=mix(this.speak,request.talking?1:0,blend(19,dt))
    this.talk=mix(this.talk,request.talking?1:0,blend(request.talking?4.136:2.59,dt))
    this.pose.begin(rig,this.clock)
    if(street)this.waiting(dt,s)
    else {
      this.indoor()
      if(this.stage==='boarding')this.opening(dt)
      else if(this.stage==='riding'){
        this.seated(dt,s)
        this.pose.receiveKeys(reach)
      }
      else this.leaving(s)
    }
    this.pose.finish(rig,this.speak,request.mouth)
    this.lastHeading=s.heading
  }
  dispose(){
    this.rig?.dispose()
    this.detail.dispose()
    this.frame.removeFromParent()
  }
}

