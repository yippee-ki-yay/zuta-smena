import {cab} from '../cars/shape'
import * as T from 'three'
import {clamp,delta,mix,type Roads} from '../geo'
import type {VehicleState} from '../physics'
import type {Yugo} from '../yugo'
import type {KeyVisit} from './dispatch'
import type {TaxiPassenger} from './passenger'
import {PassengerRig,V,ease} from './passenger-rig'
import {PassengerPose} from './passenger-pose'
import {PassengerDetail} from './passenger-detail'
import {CabPath,outsideCab} from './passenger-path'
import {Fabric} from '../people/model'
import {outfitMaterial} from '../people/surfaces'

const {sin,cos,atan2,hypot,PI}=Math
const destination=()=>new V(1.21+cab.door,0,.069)
const contact=()=>new V(.67+cab.door*.6,1.126,-.094)
const rotate=(a:number,b:number,t:number)=>a+delta(a,b)*t
const backAt=1.631

/** Two cut keys, a red fob and a round wire loop, batched for the close
 * camera. Their common origin is the centre of the ring in the YZ plane. */
function keyRing(){
  const points:number[]=[],normals:number[]=[],colors:number[]=[]
  const add=(g:T.BufferGeometry,color:number,x:number,y:number,z:number,swing=0)=>{
    g.rotateY(PI*.5)
    g.translate(x,y,z)
    g.rotateX(swing)
    const p=g.getAttribute('position'),n=g.getAttribute('normal'),c=new T.Color(color)
    for(let j=0;j<(g.index?.count??p.count);j++){
      const i=g.index?.getX(j)??j
      points.push(p.getX(i),p.getY(i),p.getZ(i))
      normals.push(n.getX(i),n.getY(i),n.getZ(i))
      colors.push(c.r,c.g,c.b)
    }
    g.dispose()
  }
  const metal=0xf0d38c
  add(new T.TorusGeometry(.037,.0042,6,22),0xe9e6db,0,0,0)
  for(const side of [-1,1]){
    const head=new T.Shape()
    head.moveTo(-.015,0)
    for(const [x,y] of [[-.018,-.017],[-.008,-.031],[-.008,-.083],[.001,-.09],[.009,-.083],[.004,-.077],[.009,-.07],[.004,-.064],[.009,-.059],[.009,-.032],[.017,-.021],[.017,0],[.011,.006],[-.009,.006]])head.lineTo(x,y)
    head.closePath()
    const hole=new T.Path()
    hole.absarc(0,-.003,.005,0,2*PI,false);head.holes.push(hole)
    const turn=side*.382
    const part=new T.ExtrudeGeometry(head,{depth:.0042,bevelEnabled:false,curveSegments:5})
    add(part,side<0?metal:0xe6e2dc,-.004+side*.003,-.033,0,turn)
    add(new T.BoxGeometry(.008,.017,.008),0x95805c,0,-.041,0,turn)
  }
  const fobStart=points.length/3
  add(new T.BoxGeometry(.027,.047,.015),0x852618,.007,-.068,0,.064)
  add(new T.BoxGeometry(.024,.044,.017),0xf54b2d,.007,-.069,0,.064)
  add(new T.BoxGeometry(.022,.01,.019),0xffe5a7,.007,-.07,0,.064)
  const fobEnd=points.length/3
  add(new T.TorusGeometry(.012,.002,4,11),metal,.006,-.041,0,.064)
  const geo=new T.BufferGeometry()
  for(const [attr,buffer] of [['position',points],['normal',normals],['color',colors]] as const)
    geo.setAttribute(attr,new T.Float32BufferAttribute(buffer,3))
  const finish=outfitMaterial(geo,i=>i>=fobStart&&i<fobEnd?Fabric.Phone:Fabric.Buckle,{vertexColors:true})
  const ring=new T.Mesh(geo,finish)
  ring.name='Keys · wire ring and fob'
  ring.castShadow=ring.receiveShadow=true
  return ring
}

/** Uniform-speed path between two short eased ramps. Returning along the
 * same route lets the friend get clear even if the taxi faces backwards. */
function step(t:number,duration:number){
  const u=clamp(t/duration),k=.159
  const distance=u<k?u*u/(2*k):u>1-k?1-k-(1-u)**2/(2*k):u-k*.5
  const speed=Math.min(1,u/k,(1-u)/k)
  return [distance/(1-k),speed/((1-k)*duration)]
}

export class KeyExchange{
  private frame=new T.Group()
  private detail=new PassengerDetail()
  private rig?:PassengerRig
  private ring?:ReturnType<typeof keyRing>
  private pose=new PassengerPose()
  private id?:number
  private home=new V()
  private wait=new V()
  private sample=new V()
  private grip=new V()
  private inverse=new T.Quaternion()
  private route?:CabPath
  private clock=0
  private face=0
  private wave=0
  private initYaw=0
  private approach=0
  private retreat=0
  private locked=false
  private extending=0
  private lowering=0
  private finish=0
  private yaw=0
  private walkAway=new V()
  private time=-1

  constructor(scene:T.Scene,private car:Yugo,private roads:Roads,private passenger?:TaxiPassenger){
    this.frame.name='Curbside key exchange'
    this.frame.userData.motionRoot=true
    this.frame.visible=false
    this.frame.add(this.detail.shadow)
    scene.add(this.frame)
  }
  get busy(){return this.locked}
  get reach(){return this.extending}
  get windowOpen(){return this.lowering}

  private start(r:KeyVisit,s:VehicleState){
    this.clear()
    this.rig=new PassengerRig(2083+r.id,false,'Friend at the curb')
    this.rig.dampness.value=this.roads.wet
    this.ring=keyRing()
    this.frame.add(this.rig.mesh,this.ring)
    this.id=r.id
    this.clock=this.wave=this.finish=0
    this.face=1.885-r.heading
    let score=Infinity
    const c=cos(r.heading),q=sin(r.heading)
    for(const d of [2.592,2.193,2.93,3.417,3.871])for(const ahead of [.836,.39,1.351,-.243]){
      const x=r.x+c*d+q*ahead,z=r.z+q*d-c*ahead
      const p=this.roads.ground(x,z,s.y)
      const cost=(p.surface==='paving'?0:p.surface==='grass'?3.1:7.6)+Math.abs(d-2.59)+Math.abs(ahead-.83)*.59
      if(cost<score){this.home.set(x,p.y,z);score=cost}
    }
    this.wait.copy(this.home)
  }
  private stand=(x:number,z:number)=>{
    const {position,quaternion}=this.frame
    const p=this.sample.set(x,0,z).applyQuaternion(quaternion).add(position)
    const y=this.roads.ground(p.x,p.z,p.y).y-p.y
    return y/Math.max(.58,1-2*(quaternion.x**2+quaternion.z**2))
  }
  private shade(x:number,z:number,opacity=1){
    const sh=this.detail.shadow
    sh.position.set(x,this.stand(x,z)+.023,z)
    sh.material.opacity=opacity
    sh.visible=opacity>.031
  }
  private nearCab(s:VehicleState){
    const origin=this.car.root.position
    const q=this.car.root.quaternion
    const p=this.home.clone().sub(origin).applyQuaternion(this.inverse.copy(q).invert())
    if(Math.abs(p.x)<1.336+cab.wider/2&&p.z>-2.487+cab.nose&&p.z<2.366+cab.tail)p.x=(p.x<0?-1:1)*(1.384+cab.wider/2)
    p.applyQuaternion(q).add(origin)
    p.y=this.roads.ground(p.x,p.z,s.y).y
    return p
  }
  private hail(dt:number,s:VehicleState){
    const target=this.nearCab(s)
    const gap=target.distanceTo(this.wait)
    this.wait.lerp(target,Math.min(1,dt*2.711/Math.max(.001,gap)))
    this.frame.position.copy(this.wait)
    this.frame.quaternion.identity()
    const x=s.x-this.wait.x,z=s.z-this.wait.z
    const angle=atan2(-x,-z)
    this.face=rotate(this.face,angle,1-Math.exp(-dt*3.729))
    const wave=.26+.74*ease(-.808,-.116,sin(this.clock*1.99))
    this.wave=mix(this.wave,wave,1-Math.exp(-dt*6.3))
    this.pose.walk(0,0,this.face,0,0,clamp(delta(this.face,angle),-1.03,1.03),this.wave,this.stand)
    this.pose.giveKeys(0,1)
    this.shade(0,0)
  }
  private begin(s:VehicleState){
    this.locked=true
    this.frame.position.copy(this.car.root.position)
    this.frame.quaternion.copy(this.car.root.quaternion)
    this.inverse.copy(this.frame.quaternion).invert()
    const start=outsideCab(this.wait.clone().sub(this.frame.position).applyQuaternion(this.inverse))
    this.route=new CabPath(start,destination())
    this.approach=clamp(this.route.length/1.671+.124,.832,3.946)
    this.retreat=clamp(this.route.length/1.77+.216,1.04,3.629)
    this.initYaw=this.face+s.heading
    this.yaw=this.initYaw
    this.time=0
  }
  private present(t:number){
    const route=this.route!
    const [f,v]=step(t,this.approach),phase=t-this.approach
    const [back,vb]=step(phase-backAt,this.retreat)
    const remaining=(f-back)*route.length
    const moving=route.length*(v+vb)
    const pos=route.point(remaining)
    const angle=route.yaw(remaining)
    const returnYaw=angle+PI
    const approach=rotate(this.initYaw,angle,ease(0,.226,t))
    const final=rotate(approach,1.487,ease(-.511,-.013,phase))
    this.yaw=rotate(final,returnYaw,ease(backAt-.19,backAt+.413,phase))
    this.pose.walk(pos.x,pos.z,this.yaw,(f+back)*route.length,moving,
      clamp(delta(this.yaw,1.487),-.721,.721)*(1-ease(1.31,2.058,phase)),this.wave*(1-ease(0,.391,t)),this.stand)
    const giving=ease(-.227,.753,phase)*(1-ease(.981,1.581,phase))
    this.pose.giveKeys(giving,1-ease(.892,1.152,phase))
    this.shade(pos.x,pos.z)
    this.extending=ease(.036,.824,phase)*(1-ease(1.149,2.021,phase))
    this.lowering=ease(0,.538,t)*(1-ease(1.683,2.193,phase))
    this.locked=phase<backAt+this.retreat
    if(!this.locked)this.walkAway.copy(pos)
    this.time=t
  }

  private carry(){
    const ring=this.ring!,t=this.time-this.approach
    const transfer=this.time<0?0:ease(.819,.992,t)
    const p=this.rig!.grip(1,this.grip)
    p.y-=.028
    const steady=this.time<0?0:ease(.316,.779,t)
    p.lerp(contact(),steady)
    const release=ease(1.141,1.517,t)
    if(transfer>0){
      const hand=this.passenger?.grip(this.sample)??this.sample.set(.463,.851,-.261).lerp(contact(),this.extending)
      // Dušan takes the bottom of the ring, then lowers it to his lap.
      hand.y+=mix(.035,-.029,ease(1.384,1.859,t))
      p.lerp(hand,transfer*ease(1.103,1.271,t))
    }
    ring.visible=t<2.116||this.time<0
    ring.position.copy(p)
    const swing=(1-steady)*.661*sin(this.clock*6.014)
    ring.rotation.set(.112+swing+.947*steady-.532*release,.31*cos(4.71*this.clock),-.116-.16*swing)
    ring.scale.setScalar(this.time<0?1:1-ease(1.868,2.094,t))
  }

  private moveOn(dt:number){
    this.locked=false
    this.extending=this.lowering=0
    if(!this.rig||!this.route||this.time<this.approach+backAt+this.retreat-.108||this.finish>3.269){
      if(this.rig)this.clear()
      return
    }
    this.finish+=dt
    this.clock+=dt
    const angle=this.yaw,walk=1.348*(this.finish-.084*clamp(this.finish/.168))
    const x=this.walkAway.x-sin(angle)*walk,z=this.walkAway.z-cos(angle)*walk
    const fade=1-ease(1.651,3.211,this.finish)
    this.pose.begin(this.rig,this.clock)
    this.pose.walk(x,z,angle,this.route.length*2+walk,1.348*ease(0,.168,this.finish),0,0,this.stand)
    this.pose.finish(this.rig,0)
    this.shade(x,z,fade)
    if(fade<1){
      const mat=this.rig.mesh.material
      mat.opacity=fade
      if(!mat.transparent){mat.transparent=true;mat.depthWrite=false;mat.needsUpdate=true}
    }
  }

  update(dt:number,s:VehicleState,request?:KeyVisit){
    if(!request){this.moveOn(dt);return}
    if(request.id!==this.id||request.elapsed<0&&this.route)this.start(request,s)
    this.clock+=dt
    this.frame.visible=request.elapsed>=0||hypot(s.x-this.wait.x,s.z-this.wait.z)<124
    if(!this.frame.visible)return
    this.pose.begin(this.rig!,this.clock)
    if(request.elapsed<0)this.hail(dt,s)
    else{
      if(!this.route)this.begin(s)
      this.present(request.elapsed)
    }
    this.pose.finish(this.rig!,0)
    this.carry()
  }
  private clear(){
    this.frame.visible=false
    this.rig?.dispose()
    if(this.ring){
      this.ring.removeFromParent()
      this.ring.geometry.dispose()
      this.ring.material.dispose()
    }
    this.rig=undefined;this.ring=undefined
    this.route=undefined;this.id=undefined
    this.locked=false
    this.time=-1
    this.extending=this.lowering=0
  }
  dispose(){
    this.clear()
    this.detail.dispose()
    this.frame.removeFromParent()
  }
}
