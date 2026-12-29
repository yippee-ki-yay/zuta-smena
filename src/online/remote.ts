import * as T from 'three'
import {model} from '../yugo'
import {shapeOf,yugo} from '../cars/shape'
import {roadShadow} from '../fleet-shadow'
import type {Collider,VehicleState} from '../physics'
import {cars,F,L} from './protocol'
import {PassingTaxi} from './sound'

type Part=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
const templates=new Map<string,Promise<T.Group>>()
let shadow:ReturnType<typeof roadShadow>|undefined
const blue=new T.CylinderGeometry(.085,.1,.135,10)
const glass=new T.MeshBasicMaterial({color:0x288aff})
const lamps:Record<string,number>={Headlamps:0xffe6b1,Stop:0xff1004,Reverse:0xfff5e7,SignalL:0xff6400,SignalR:0xff6400,TaxiLamp:0xffca76}
function taxiModel(id:string):Promise<T.Group>{
  let pending=templates.get(id)
  if(!pending){
    pending=Promise.all([model(id),id==='yugo'?undefined:taxiModel('yugo')]).then(([source,stock])=>{
      const group=new T.Group()
      const inside=new T.Group()
      inside.name='Interior'
      if(stock)for(const key of ['Driver','Knees'])inside.add(stock.getObjectByName(key)!.clone(false))
      source.traverse(m=>{
        if(!(m instanceof T.Mesh))return
        if(!(/^(Door)?(Lacquer|Chrome|Mirrors|Rubber|Glass|Lens)$|^Wheel|^Wiper/.test(m.name)||m.name in lamps)){
          inside.add(m.clone(false))
          return
        }
        if(m.name.endsWith('Glass')){
          m.material.transparent=true;m.material.depthWrite=false
        }
        group.add(m.clone(false))
      })
      group.add(inside)
      const sh=shadow??=roadShadow(),contact=new T.Mesh(sh.geometry,sh.material),shape=shapeOf(id)
      contact.scale.set(shape.track/.55,1,shape.wheelbase*2);contact.position.z=shape.shift
      group.add(contact)
      return group
    })
    templates.set(id,pending)
    pending.catch(()=>templates.delete(id))
  }
  return pending
}

export class Remote{
  readonly root=new T.Group()
  private interior?:T.Object3D
  private body?:T.Group
  private parts=new Map<string,Part>()
  private beacon=new T.Mesh(blue,glass)
  private requested=''
  private target=new T.Vector3()
  private rotation=new T.Quaternion()
  private separated=false
  private tag=document.createElement('span')
  private screen=new T.Vector3()
  private shape=yugo
  private sound?:PassingTaxi
  private nextSound=0
  pose?:Float32Array
  received=0
  earned=0;rides=0
  get vx(){return this.pose?.[F.vx]??0}
  get vz(){return this.pose?.[F.vz]??0}
  x=0;y=0;z=0;heading=0;pitch=0;width=0;length=0;flags=0
  constructor(readonly id:number,readonly name:string,scene:T.Scene,hud:HTMLElement){
    this.root.name='Online taxi';this.root.visible=false;this.root.add(this.beacon);scene.add(this.root)
    this.tag.className='driver-tag';this.tag.textContent=name;this.tag.hidden=true;hud.append(this.tag)
  }
  private clearBody(){
    this.body?.removeFromParent();this.body=undefined;this.interior=undefined
    for(const part of this.parts.values())part.material.dispose()
    this.parts.clear()
  }
  private load(id:string){
    this.requested=id
    this.clearBody()
    taxiModel(id).then(source=>{
      if(this.requested!==id)return
      const body=this.body=source.clone()
      this.interior=body.getObjectByName('Interior')
      for(const child of body.children){
        const part=child as Part,key=part.name
        if(key in lamps||key.endsWith('Lacquer')){
          part.material=part.material.clone()
          if(key in lamps)part.material.emissive.setHex(lamps[key])
          this.parts.set(key,part)
        }
      }
      this.root.add(body)
    }).catch(()=>{if(this.requested===id)this.requested='failed'})
  }
  receive(a:Float32Array,now:number){
    if(!this.pose||now-this.received>1000||Math.hypot(this.x-a[1],this.z-a[3])>10){
      this.x=a[1];this.y=a[2];this.z=a[3];this.separated=false
      this.root.quaternion.fromArray(a,F.qx).normalize()
    }
    this.pose=a;this.received=now
    this.rotation.fromArray(a,F.qx).normalize()
    this.shape=shapeOf(cars[a[F.model]])
    this.width=this.shape.half*2;this.length=this.shape.stern-this.shape.nose
    this.heading=a[F.heading];this.flags=a[F.flags]
  }
  silence(){this.sound?.dispose();this.sound=undefined}
  hide(){
    this.silence();this.root.visible=false;this.tag.hidden=true
  }
  dispose(){
    this.hide();this.requested='';this.clearBody();this.root.removeFromParent();this.tag.remove()
  }
  collide(x:number,z:number,r:number,out:Collider[]){
    const a=this.pose
    if(!a||!this.root.visible||!this.separated||Math.abs(this.x-x)>r+5||Math.abs(this.z-z)>r+5)return
    out.push({kind:'box',id:'online-'+this.id,x:this.x,y:this.y+.11,z:this.z,heading:this.heading,
      width:this.width,height:this.shape.roof-.15,length:this.length,mass:1250,vx:a[F.vx],vz:a[F.vz]})
  }
  update(now:number,dt:number,s:VehicleState,camera:T.Camera,bus:AudioNode|undefined,slot:boolean,voices:boolean){
    const a=this.pose,age=(now-this.received)*.001
    if(!a||age>1.6){this.hide();return}
    const ahead=Math.min(age+.025,.115),k=1-Math.exp(-dt*38)
    this.target.set(a[1]+a[8]*ahead,a[2]+a[9]*ahead,a[3]+a[10]*ahead)
    this.x+=(this.target.x-this.x)*k;this.y+=(this.target.y-this.y)*k;this.z+=(this.target.z-this.z)*k
    const dx=this.x-s.x,dz=this.z-s.z,d=Math.hypot(dx,this.y-s.y,dz)
    if(d>5.6)this.separated=true
    if(d>180){this.hide();return}
    const shape=this.shape,f=this.flags
    if(this.requested!==shape.id&&this.requested!=='failed')this.load(shape.id)
    this.root.visible=this.separated||d>3.9
    this.root.quaternion.slerp(this.rotation,k)
    this.root.position.set(0,shape.lift+a[F.ride],-shape.shift).applyQuaternion(this.root.quaternion)
    this.root.position.x+=this.x;this.root.position.y+=this.y;this.root.position.z+=this.z
    if(this.root.visible){
      this.beacon.position.set(-.32,shape.roof+.07,0)
      this.beacon.visible=!!(f&L.beacon)&&now%420<260
      for(const [name,part] of this.parts){
        if(name.endsWith('Lacquer'))part.material.color.setHex(a[F.paint])
        else part.material.emissiveIntensity=name==='Headlamps'?f&L.high?12:f&L.head?4:0:
          name==='Stop'?f&L.stop?2:f&L.head?.35:0:name==='Reverse'?f&L.reverse?2:0:
          name==='TaxiLamp'?f&L.free?1.4:0:f&(name==='SignalL'?L.left:L.right)?3:0
      }
      if(this.interior)this.interior.visible=d<42
      if(this.body&&d<55)for(const m of this.body.children)if(m.name.startsWith('Wheel')){
        const left=m.name.endsWith('L'),spin=a[F.roll]*yugo.radius/shape.radius
        m.position.y=shape.radius-shape.lift-a[F.ride]
        m.rotation.set(left?spin:-spin,(left?Math.PI:0)-(m.name[5]==='F'?a[F.steer]:0),0,'YXZ')
      }
    }
    const p=this.screen.set(this.x,this.y+shape.roof+.6,this.z).project(camera)
    this.tag.hidden=d>95||p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1
    if(!this.tag.hidden)this.tag.style.transform='translate3d('+Math.round((1+p.x)*innerWidth/2)+'px,'+Math.round((1-p.y)*innerHeight/2)+'px,0) translate(-50%,-100%)'
    if(!bus||d>65||age>.6){this.silence();return}
    if(now<this.nextSound)return
    this.nextSound=now+32
    const distance=Math.max(1,d),pan=(dx*camera.matrixWorld.elements[0]+dz*camera.matrixWorld.elements[2])/distance
    const approach=((s.vx-a[8])*dx+(s.vz-a[10])*dz)/distance
    this.sound??=new PassingTaxi(bus)
    this.sound.update(a,d,pan,T.MathUtils.clamp(343/(343-approach),.75,1.3),age,slot,voices)
  }
}
