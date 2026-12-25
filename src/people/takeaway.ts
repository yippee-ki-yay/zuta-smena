import * as T from 'three'
import {Piece,type Car} from '../breakables'
import type {FleetCar} from '../fleet'
import {random,type Roads} from '../geo'
import {SCOOTER} from '../traffic/kinds'
import {Parts} from './parts'

/** Middle of the pack on the courier's back, and half its size. */
export const packCentre=new T.Vector3(0,1.282,.31)
const packHalf=new T.Vector3(.231,.234,.188)
const {PI}=Math

interface Dish{name:string;count:number;half:T.Vector3;shape:()=>T.BufferGeometry}
const dish=(name:string,count:number,x:number,y:number,z:number,draw:(p:Parts)=>void):Dish=>
  ({name,count,half:new T.Vector3(x,y,z),shape(){const p=new Parts();draw(p);return p.finish()}})
const tube=(r:number,R:number,h:number,n=12)=>new T.CylinderGeometry(r,R,h,n)

/** What a courier carries, each centred on its own middle and lying flat. */
export const menu:readonly Dish[]=[
  dish('Pizza box',1,.18,.024,.18,p=>{
    p.box(0,0,0,.36,.045,.36,0xc9995f)
    p.box(0,.023,0,.35,.003,.35,0xe9dcc2)
    p.put(tube(.115,.115,.004,20),0,.025,0,0xc0322a)
    p.put(tube(.09,.09,.005,20),0,.0255,0,0xf0e4cb)
  }),
  dish('Pizza slice',3,.085,.013,.115,p=>{
    const wedge=(r:number,h:number)=>new T.CylinderGeometry(r,r,h,5,1,false,PI-.38,.76)
    p.put(wedge(.23,.014),0,-.005,.115,0xd9a051)
    p.put(wedge(.205,.012),0,.004,.112,0xf2bf3d)
    p.box(0,.003,-.108,.155,.028,.026,0xb9762f,.01)
    for(const [x,z] of [[-.03,-.055],[.035,-.045],[.002,.012]])p.put(tube(.017,.017,.006,9),x,.011,z,0xb3301f)
  }),
  dish('Burger',2,.066,.05,.066,p=>{
    p.put(tube(.064,.058,.026,14),0,-.036,0,0xc98639)
    p.put(tube(.07,.07,.01,9),0,-.018,0,0x6fa53a)
    p.put(tube(.064,.064,.02,14),0,-.003,0,0x55301d)
    p.box(0,.009,0,.108,.006,.108,0xf5b72e,0,0,.6)
    p.oval(0,.012,0,.065,.04,.065,0xd18f42)
  }),
  dish('Drink cup',1,.048,.092,.048,p=>{
    p.put(tube(.046,.034,.15,14),0,-.012,0,0xc7332c)
    p.put(tube(.0425,.0395,.05,14),0,-.012,0,0xf6f1e8)
    p.put(tube(.045,.049,.014,14),0,.07,0,0xf4f4f0)
    p.put(tube(.0045,.0045,.07,6),.012,.095,0,0xf4f4f0,0,0,-.18)
  }),
  dish('Chips',1,.055,.08,.03,p=>{
    p.box(0,-.025,0,.1,.11,.045,0xd0342c,.006)
    p.box(0,-.022,-.0235,.055,.05,.003,0xf6c437)
    for(let i=0;i<11;i++)p.box(-.042+i*.0084,.03+.017*Math.sin(i*2.7),.012*Math.sin(i*1.9),.009,.09,.009,0xf3c34a,0,.1*Math.sin(i*3.1),0,.13*Math.sin(i*1.3))
  }),
  dish('Paper bag',1,.11,.15,.07,p=>{
    p.box(0,-.01,0,.21,.28,.13,0xb98a57)
    p.box(0,.14,0,.212,.035,.02,0xa57746)
    p.box(0,-.02,-.066,.085,.075,.002,0xf1ead9)
  }),
]

export interface Food{
  id:number
  /** Index in the menu, or −1 for the pack itself. */
  dish:number
  motor:boolean
  piece:Piece
}
/** Orders left lying about at once, and how far away nobody misses them. */
const orders=8,forgotten=150

/** Throws the pack off a courier who has been knocked over, and the order out of the pack. */
export class Spill{
  readonly food:Food[]=[]
  private seen=new WeakSet<object>()
  private serial=0
  private centre=new T.Vector3()
  clear(){this.food.length=0}
  private open(car:FleetCar){
    const {rider}=car.fall!,rng=random(car.id*7919+11),motor=car.type===SCOOTER
    const s=Math.sin(car.heading),c=Math.cos(car.heading)
    const toss=(dish:number,half:T.Vector3,forward:number,side:number,height:number)=>{
      this.centre.set(car.x+s*forward+c*side,car.y+height,car.z-c*forward+s*side)
      const piece=new Piece(this.centre,half,{...this.centre,vx:rider.vx,vz:rider.vz,spin:0})
      const way=rng()*PI*2,out=dish<0?.5:.5+rng()*1.7,keep=dish<0?.9:.6+rng()*.45
      piece.velocity.set(rider.vx*keep+Math.sin(way)*out,1.4+rng()*2.1,rider.vz*keep+Math.cos(way)*out)
      piece.spin.set((rng()-.5)*13,(rng()-.5)*9,(rng()-.5)*13)
      piece.root.rotation.set(0,-car.heading+(dish<0?0:rng()*6),0)
      this.food.push({id:++this.serial,dish,motor,piece})
    }
    toss(-1,packHalf,-.45,0,1.35)
    menu.forEach((d,i)=>{
      for(let n=0;n<d.count;n++)toss(i,d.half,-.45+(rng()-.5)*.3,(rng()-.5)*.36,1.3+rng()*.45)
    })
  }
  update(dt:number,s:Car,cars:readonly FleetCar[],roads:Pick<Roads,'ground'>):readonly Food[]{
    for(const car of cars){
      if(!car.fall||this.seen.has(car.fall))continue
      this.seen.add(car.fall)
      const each=1+menu.reduce((n,d)=>n+d.count,0)
      if(this.food.length>=orders*each)this.food.splice(0,each)
      this.open(car)
    }
    let kept=0
    for(const f of this.food){
      const p=f.piece.root.position
      if((p.x-s.x)**2+(p.z-s.z)**2>forgotten**2)continue
      f.piece.step(dt,(x,z,y)=>({y:roads.ground(x,z,y).y+.03}),s)
      this.food[kept++]=f
    }
    this.food.length=kept
    return this.food
  }
}
