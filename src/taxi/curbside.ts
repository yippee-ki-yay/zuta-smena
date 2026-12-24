import * as T from 'three'
import {angle,clamp,delta,dist,factor,mix,type XZ} from '../geo'
import type {VehicleState,Collider} from '../physics'
import type {City} from '../city'
import type {TaxiShift} from './dispatch'
import {PassengerRig} from './passenger-rig'
import {PassengerDetail} from './passenger-detail'
import {PassengerPose} from './passenger-pose'
import {Fabric} from '../people/model'
import {outfitMaterial} from '../people/surfaces'

type Role='father'|'bride'|'groom'
type Spot={x:number;z:number;y:number;heading:number}
function blocks(q:XZ,b:Collider){
  if(b.kind==='wall'){
    const a={x:b.x1,z:b.z1},k={x:b.x2,z:b.z2}
    const f=factor(q.x,q.z,a,k)
    return Math.hypot(mix(a.x,k.x,f)-q.x,mix(a.z,k.z,f)-q.z)<.58+(b.thickness||.05)
  }
  if(b.kind==='pole')return dist(q,b)<b.radius+.67
  const dx=q.x-b.x,dz=q.z-b.z,c=Math.cos(b.heading),s=Math.sin(b.heading)
  return Math.abs(dx*c+dz*s)<b.width*.5+.55&&Math.abs(dx*s-dz*c)<b.length*.5+.57
}

// Locate a visible pair of free paving stones, using the actual directed
// lane. Stay on the pedestrian side of the kerb, clear of shop walls and
// tram poles. Each placement is resolved once, before the rider calls out.
function pavement(city:City,t:TaxiShift,s:VehicleState,pair:boolean){
  const route=t.rides.route
  if(!route)return
  const along=route.distance-(t.rides.step?.remaining??route.distance)
  const lead=t.fare.intro?97:along+clamp(s.speed*4.1,33,83)
  for(let k=0;k<52;k++){
    const d=lead+(k%2?1:-1)*Math.floor((k+1)/2)*1.76
    if(d<along+21)continue
    const a=route.legs.find(l=>l.along<=d&&l.along+l.distance>=d)
    if(!a||a.seg.elevated||a.seg.road.tunnel)continue
    const h=angle(a),u=Math.sin(h),c=Math.cos(h)
    const points:Spot[]=[]
    for(const gap of [1.29,1.94,2.67,.83]){
      points.length=0
      const side=a.seg.road.width*.5+gap
      for(const shift of (pair?[-.49,.49]:[0])){
        const x=a.start.x+u*(d-a.along+shift)+c*side
        const z=a.start.z-c*(d-a.along+shift)+u*side
        const ground=city.roads.ground(x,z,s.y)
        if(ground.surface!=='paving')break
        const p={x,z,y:ground.y,heading:h}
        if(city.obstacles(x,z,2.2).some(b=>Math.abs(ground.y-b.y)<3&&blocks(p,b)))break
        points.push(p)
      }
      if(points.length===(pair?2:1))return points
    }
  }
}

class Relative{
  private frame=new T.Group()
  private actor:PassengerRig
  private detail=new PassengerDetail()
  private pose=new PassengerPose()
  private clock:number
  private yaw:number
  private hail=0
  private leave=0
  private extras=new T.Group()
  private flowers?:T.Group
  constructor(scene:T.Scene,private spot:Spot,role:Role){
    const id=role==='father'?4624:role==='bride'?633:3090
    const a=this.actor=new PassengerRig(id,role==='bride',role,role==='father'?undefined:role)
    this.frame.name='Street encounter • '+role
    this.frame.userData.motionRoot=true
    this.clock=(id%17)*.174
    this.yaw=-spot.heading+2.26
    this.frame.position.set(spot.x,spot.y,spot.z)
    this.frame.add(a.mesh,this.detail.shadow,this.extras)
    this.detail.shadow.position.y=.027
    this.extras.scale.set(a.width,a.height,a.height)
    if(role!=='father')this.wedding(role)
    scene.add(this.frame)
  }
  private wedding(role:'bride'|'groom'){
    const wet=this.actor.dampness
    function add(parent:T.Object3D,geo:T.BufferGeometry,color:number,x:number,y:number,z:number){
      const mesh=new T.Mesh(geo,outfitMaterial(geo,Fabric.Top,{color,side:T.DoubleSide},wet))
      mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true
      parent.add(mesh)
      return mesh
    }
    const puff=(parent:T.Object3D,color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const m=add(parent,new T.SphereGeometry(1,10,8),color,x,y,z)
      m.scale.set(w,h,d)
      return m
    }
    const g=this.extras
    if(role==='bride'){
      const dress=add(g,new T.CylinderGeometry(.166,.407,.883,32,4,true),0xfaf6e8,0,.529,0)
      const coords=dress.geometry.attributes.position
      for(let i=0;i<coords.count;i++){
        const a=Math.atan2(coords.getX(i),coords.getZ(i))
        const f=1+Math.sin(12*a)*.055
        coords.setX(i,coords.getX(i)*f)
        coords.setZ(i,coords.getZ(i)*f*.89)
      }
      dress.geometry.computeVertexNormals()
      const veil=puff(g,0xfffcf4,0,1.457,.086,.178,.34,.126)
      veil.material.transparent=true;veil.material.opacity=.47;veil.material.depthWrite=false
      for(let i=-4;i<=4;i++){
        const a=i*.256
        puff(g,i%3?0xfff8da:0xd48b75,.091*Math.sin(a),1.727+.019*Math.cos(a),-.048*Math.cos(a),.018,.025,.023)
      }
      const bunch=this.flowers=new T.Group()
      g.add(bunch)
      for(let i=0;i<11;i++){
        const a=i*2.41,r=Math.sqrt(i)*.024
        puff(bunch,[0xc44449,0xf4ded9,0xf7f7ef,0x557446][i%4],r*Math.cos(a),.081-r*.6,r*Math.sin(a),.026,.037,.026)
      }
      add(bunch,new T.CylinderGeometry(.035,.012,.176,8),0x427244,0,-.034,0)
    }else{
      // The shirt front stops under the collar line and leans back with the chest.
      puff(g,0xf2f2e9,0,1.326,-.12,.066,.094,.016).rotation.x=.07
      for(const side of [-1,1])puff(g,0x191722,side*.03,1.404,-.13,.032,.022,.015)
      puff(g,0xd3a391,-.096,1.383,-.115,.024,.019,.024)
    }
  }
  update(dt:number,s:VehicleState,answered:boolean,wet:number){
    this.actor.dampness.value=wet
    this.clock+=dt
    const p=this.spot
    const deltaX=s.x-p.x,deltaZ=s.z-p.z
    const d=Math.hypot(deltaX,deltaZ)
    this.frame.visible=d<149
    if(!this.frame.visible)return
    const dir=Math.atan2(-deltaX,-deltaZ)
    this.yaw+=delta(this.yaw,dir)*(1-Math.exp(-dt*3.7))
    const raised=answered||d<31?.98:d<67?.32:0
    this.hail=mix(this.hail,raised,1-Math.exp(-dt*7.8))
    this.frame.rotation.y=this.yaw
    if(d<2.26)this.leave=1
    this.leave=Math.max(0,this.leave-dt*.51)
    this.frame.position.x=p.x+Math.cos(p.heading)*this.leave
    this.frame.position.z=p.z+Math.sin(p.heading)*this.leave
    this.pose.begin(this.actor,this.clock)
    this.pose.walk(0,0,0,0,0,clamp(delta(this.yaw,dir),-.93,.93),this.hail,()=>0)
    this.pose.finish(this.actor,answered?.26:0)
    if(this.flowers){
      this.actor.grip(-1,this.flowers.position).divide(this.extras.scale)
      this.flowers.rotation.z=-.32
    }
  }
  dispose(){
    this.actor.dispose()
    this.detail.dispose()
    this.extras.traverse(obj=>{
      if(obj instanceof T.Mesh){obj.material.dispose();obj.geometry.dispose()}
    })
    this.frame.removeFromParent()
  }
}

export class Curbside{
  private id=-1
  private relatives:Relative[]=[]
  constructor(private scene:T.Scene,private city:City){}
  update(dt:number,t:TaxiShift,s:VehicleState){
    const pair=t.story.name==='wave'
    if(t.stage!=='riding'||!(pair||t.story.name==='hello')){
      if(this.id!==-1)this.clear()
      return
    }
    if(t.fare.id!==this.id&&(t.fare.intro||t.story.active)){
      this.clear()
      this.id=t.fare.id
      const points=pavement(this.city,t,s,pair)
      if(points)for(const [key,p] of points.entries()){
        this.relatives.push(new Relative(this.scene,p,pair?key?'groom':'bride':'father'))
      }
    }
    for(const actor of this.relatives)actor.update(dt,s,!!t.story.bonus,this.city.roads.wet)
  }
  private clear(){
    for(const a of this.relatives)a.dispose()
    this.id=-1;this.relatives.length=0
  }
}
