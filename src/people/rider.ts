import { Vector3, Euler, Quaternion, Matrix4, Color } from 'three'
import type { FleetCar } from '../fleet'
import { clamp, delta, heading, mix, type XZ } from '../geo'
import { courierGlance } from '../traffic/impact'
import { hips, type Thrown } from '../traffic/tumble'
import { courier, SCOOTER } from '../traffic/kinds'
import { Bone, Fabric } from './model'
import type { Look, Figure } from './ensemble'
import type { Fallen } from '../audio/bystanders'

export interface Ride {
  motor:boolean
  pitch:number
  roll:number
  pedal:number
  foot:number
  cadence:number
  spin:number
  glance:number
  /** Set once the courier has been knocked off. */
  thrown?:Thrown
  machine?:FleetCar
}

export const crankY=.30, crankZ=.104, crankLength=.17
const color = new Color()
function jacket(a:Look, motor:boolean){
  a.width=a.scale=1
  a.phone=false
  const data=a.colors
  for(const layer of [Fabric.Backpack,Fabric.Buckle,Fabric.Tag,Fabric.Hat,Fabric.Bag,
    Fabric.Phone,Fabric.ChestPatch,Fabric.LongHair,Fabric.TiedHair,Fabric.Hoodie,
    Fabric.Band,Fabric.Earrings,Fabric.Glasses,Fabric.Lens,Fabric.Pattern,Fabric.Drape,Fabric.Collar,
    Fabric.Lapel,Fabric.Scarf,Fabric.Brim,Fabric.Fold,Fabric.Boot,Fabric.Shopper,Fabric.Cup,Fabric.Screen,Fabric.Tie,Fabric.Tip,Fabric.Bobble]) data[layer*4+3]=0
  data.set([0,.002,.004,1],Fabric.Build*4)
  data.set([0,0,0,0],Fabric.Style*4)
  data.set([0,0,0,0],Fabric.Act*4)
  function dye(i:Fabric,rgb:number){
    color.setHex(rgb).toArray(data,i*4)
    data[i*4+3]=1
  }
  const dark=a.seed%5===2
  dye(Fabric.Top,dark?0x1b2c32:motor?0x04a7cb:0xffbc17)
  dye(Fabric.Sleeve,dark?0x25373d:motor?0x0085ac:0xf4ad0c)
  dye(Fabric.Shirt,0x273038)
  dye(Fabric.Glove,0x252c30)
  data[Fabric.Glove*4+3]=a.female?.205:.221
  dye(Fabric.Zip,0x303236)
  dye(Fabric.Trousers,[0x273344,0x262629,0x455770,0x384441][a.seed%4])
  dye(Fabric.Cuff,[0x243040,0x232326,0x405268,0x343f3c][a.seed%4])
}

/** Lay the figure where the body is. A figure is placed by its feet, a body by its hips. */
export function follow(a:Figure,t:Thrown,dt:number,eye:XZ){
  const lie=Math.sin(t.pitch)*hips
  a.heading=t.heading
  a.x=t.x+lie*Math.sin(t.heading);a.z=t.z-lie*Math.cos(t.heading)
  a.y=t.y-hips*Math.cos(t.pitch)
  const look=t.up>.7?clamp(delta(t.heading,heading(t,eye)),-.9,.9):.4*Math.sin(a.appearance.seed)
  a.headTurn+=(look-a.headTurn)*(1-Math.exp(-dt*5))
}

export class Riders {
  private poses=new WeakMap<FleetCar,Figure>()
  private visible:Figure[]=[]
  constructor(private outfit:(seed:number)=>Look){}
  reset(){
    this.poses=new WeakMap()
    this.visible.length=0
  }
  update(cars:readonly FleetCar[],dt:number,eye:XZ&{heading?:number},horn:boolean,flash=false,fallen?:Fallen[]){
    this.visible.length=0
    for(const car of cars){
      if(!courier(car.type)||car.parked)continue
      let a=this.poses.get(car)
      if(!a){
        const seed=11377+car.id*721
        const appearance=this.outfit(seed),motor=car.type===SCOOTER
        jacket(appearance,motor)
        a={appearance,x:0,y:0,z:0,heading:0,phase:0,pace:0,headTurn:0,alarm:0,lean:0,slope:0,
          delivery:{motor,pitch:0,roll:0,pedal:seed%6.28,foot:car.speed<.6?1:0,cadence:0,spin:car.spin,glance:0}}
        this.poses.set(car,a)
      }
      a.x=car.x;a.y=car.y;a.z=car.z;a.heading=car.heading
      const r=a.delivery!
      if(car.fall){
        const t=car.fall.rider
        if(r.thrown!==t)fallen?.push({at:a,female:a.appearance.female,seed:a.appearance.seed})
        r.thrown=t;r.machine=car
        follow(a,t,dt,eye)
        r.pitch=t.pitch;r.roll=0
        r.cadence*=Math.exp(-dt*4)
        this.visible.push(a)
        continue
      }
      r.pitch=car.pitch;r.roll=car.roll
      // The freewheel lets a braking cyclist coast. Start on a high pedal after a stop.
      if(!r.motor){
        const gain=car.braking?0:clamp((car.speed-.26)/1.1)
        r.cadence+=(gain-r.cadence)*(1-Math.exp(-dt*8))
        r.pedal=(r.pedal+Math.max(0,car.spin-r.spin)*r.cadence/2.4)%(Math.PI*2)
        if(car.speed<.55&&r.foot<.94)r.pedal+=delta(r.pedal,-.65)*dt*2.4
      }
      r.spin=car.spin
      r.foot+=(clamp(1-car.speed/.9)-r.foot)*(1-Math.exp(-dt*10))
      if(horn&&(car.x-eye.x)**2+(car.z-eye.z)**2<14**2)r.glance=.88
      if(flash&&eye.heading!==undefined&&Math.abs(delta(eye.heading,car.heading))<.66){
        const x=car.x-eye.x,z=car.z-eye.z,c=Math.cos(eye.heading),f=Math.sin(eye.heading)
        if(x*f-z*c>1&&x*f-z*c<42&&Math.abs(x*c+z*f)<2.5)r.glance=.82
      }
      r.glance=Math.max(0,r.glance-dt)
      const target=courierGlance(car)||(r.glance>0?clamp(delta(car.heading,heading(car,eye)),-.82,.82):
        -r.roll*.88+Math.sin(car.spin*.06+a.appearance.seed)*.063)
      a.headTurn+=(target-a.headTurn)*(1-Math.exp(-dt*6))
      this.visible.push(a)
    }
    return this.visible
  }
}

const origin=new Vector3(),elbow=new Vector3(),end=new Vector3()
const shoulder=new Vector3(),middle=new Vector3(),goal=new Vector3()
const pole=new Vector3(),line=new Vector3(),v=new Vector3(),u=new Vector3()
const rot=new Quaternion(),angles=new Euler()
function bind(out:Matrix4,anchor:Vector3,target:Vector3){
  out.makeRotationFromQuaternion(rot)
  out.setPosition(v.copy(anchor).applyMatrix4(out).negate().add(target))
}
function orient(out:Matrix4,anchor:Vector3,target:Vector3,x:number,y=0,z=0){
  rot.setFromEuler(angles.set(x,y,z,'YXZ'))
  bind(out,anchor,target)
}

// Rest points and targets are all in vehicle space. Choose the bend direction
// independently of the hand/foot contact so elbows stay out and knees go forward.
function limb(m:Matrix4[],k:number){
  const upper=origin.distanceTo(elbow),lower=elbow.distanceTo(end)
  line.subVectors(goal,shoulder)
  const distance=Math.max(.001,line.length())
  line.multiplyScalar(1/distance)
  const d=clamp(distance,Math.abs(upper-lower)+.00001,upper+lower-.00001)
  const t=(upper*upper-lower*lower+d*d)/(2*d)
  pole.addScaledVector(line,-pole.dot(line)).normalize()
  middle.copy(shoulder).addScaledVector(line,t).addScaledVector(pole,Math.sqrt(Math.max(0,upper*upper-t*t)))
  rot.setFromUnitVectors(u.subVectors(elbow,origin).normalize(),v.subVectors(middle,shoulder).normalize())
  bind(m[k],origin,shoulder)
  rot.setFromUnitVectors(u.subVectors(end,elbow).normalize(),v.subVectors(goal,middle).normalize())
  bind(m[k+1],elbow,middle)
}

const afoot:Ride={motor:false,pitch:0,roll:0,pedal:0,foot:0,cadence:0,spin:0,glance:0}
/** Someone on foot, from the blow until they stand again. Without a delivery it is a pedestrian. */
export function riderPose(m:Matrix4[],a:Figure,clock:number){
  const {motor,pedal,cadence,foot}=a.delivery??afoot,thrown=a.fall??a.delivery?.thrown
  // Off the saddle, arms and legs fly out, then come down as they stand up.
  const out=thrown?clamp(thrown.age/.35):0,loose=a.fall?1:out
  // A pedestrian starts from standing.
  const up=a.fall?Math.max(a.fall.up,1-out):thrown?.up??0
  const female=a.appearance.female
  const breath=Math.sin(2.34*clock+a.appearance.seed),sway=Math.sin(pedal)*cadence
  const bend=mix(motor?-.142:-.45,-.7*Math.sin(up*Math.PI)-.03,loose)+breath*.008+sway*.009
  origin.set(0,.938,0)
  shoulder.set(.009*sway-.011*foot,motor?.865:.996,motor?.122:.226)
  shoulder.lerp(origin,loose)
  orient(m[Bone.Hips],origin,shoulder,bend*.35,0,sway*.021)
  origin.set(0,1.086,0)
  shoulder.copy(origin).applyMatrix4(m[Bone.Hips])
  orient(m[Bone.Chest],origin,shoulder,bend,.032*sway,sway*.037)
  origin.set(0,1.518,-.014)
  shoulder.copy(origin).applyMatrix4(m[Bone.Chest])
  orient(m[Bone.Head],origin,shoulder,-.068+.021*breath,-a.headTurn,.018*sway)
  for(let s=-1;s<=1;s+=2){
    const leg=s<0?Bone.LThigh:Bone.RThigh
    const x=s*(female?.088:.082),down=s<0?foot:0
    origin.set(x,.938,0)
    elbow.set(x,.51,0)
    end.set(x,.089,0)
    shoulder.copy(origin).applyMatrix4(m[Bone.Hips])
    const y=motor?.257:crankY+s*crankLength*Math.cos(pedal)+.012
    const z=motor?-.081:crankZ-s*crankLength*Math.sin(pedal)
    const pitch=motor?0:-.064+.12*s*Math.cos(pedal)
    goal.set(s*.133,y+.089-.085*Math.sin(pitch),z+.085)
    if(loose)goal.lerp(u.set(s*mix(.27,.13,up),.089+(s>0?.2:.05)*(1-up),0),loose)
    else if(down>0)goal.lerp(u.set(-.246,motor?.092:.167,.085),down)
    pole.set(s*(motor?.27:.135),0,-1)
    limb(m,leg)
    shoulder.copy(end).applyMatrix4(m[leg+1])
    orient(m[leg+2],end,shoulder,loose?-.5*loose*(1-up):pitch*(1-down)-(motor?0:.38)*down,-s*.034,0)
    const arm=s<0?Bone.LBicep:Bone.RBicep
    const ax=s*(female?.205:.221)
    origin.set(ax*.868,1.414,0)
    elbow.set(ax,1.12,.014)
    end.set(ax,.779,-.066)
    shoulder.copy(origin).applyMatrix4(m[Bone.Chest])
    goal.set(s*(motor?.32:.275),motor?1.059:1.05,motor?-.369:-.398)
    if(loose)goal.lerp(u.set(s*mix(.62,.28,up),mix(s>0?1.66:1.2,.8,up),mix(.05,-.07,up)),loose)
    pole.set(s*.61,-1,.68)
    limb(m,arm)
  }
}
