import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {woltPrint} from '../delivery-print'
import { Bone } from './model'
import { crankY,crankLength,crankZ,type Ride } from './rider'

const glovo=0xffc327,wolt=0x00b3dc,edge=0x172126,belt=0x222b30,reflector=0xe5eeee
const {PI}=Math

// A single mipmapped atlas shared by both companies. Draw the marks in
// vectors to keep the print sharp in the mirror and around the sides.
export function deliveryPrint(){
  if(typeof document==='undefined')return null
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=512
  const g=sheet.getContext('2d')!
  g.fillStyle='#ffc327'
  g.fillRect(0,0,512,512)
  const draw=(path:string,weight:number)=>{
    g.lineWidth=weight
    g.stroke(new Path2D(path))
  }
  g.lineCap=g.lineJoin='round'
  g.strokeStyle=g.fillStyle='#00846d'
  g.save()
  g.translate(37,181)
  draw('M104 36 C79 10 14 22 14 81 C14 147 103 151 111 114 L111 84 L74 84 M142 19 L142 132',20)
  function ring(x:number){
    g.beginPath();g.arc(x,91,41,0,PI*2);g.stroke()
  }
  ring(217)
  draw('M275 52 L309 133 L343 52 M403 146 C396 130 365 109 365 83 A38 38 0 1 1 441 83 C441 109 411 130 403 146 Z',19)
  g.beginPath();g.arc(403,180,11,0,PI*2);g.fill()
  g.restore()
  g.strokeStyle=g.fillStyle='#fff'
  g.fillStyle='#00b3dc'
  g.fillRect(512,0,512,512)
  woltPrint(g,551,165,436,198)
  // Leave a white texel strip for the unprinted pieces.
  g.fillStyle='#fff';g.fillRect(0,0,64,64)
  const tex=new T.CanvasTexture(sheet)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  return tex
}

const col=new T.Color()
class Parts {
  pieces:T.BufferGeometry[]=[]
  put(input:T.BufferGeometry,x:number,y:number,z:number,rgb:number,rx=0,ry=0,rz=0,print?:boolean){
    const g=input.index?input.toNonIndexed():input
    if(g!==input)input.dispose()
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
    const n=g.attributes.position.count
    const colors=new Float32Array(n*3),uv=g.attributes.uv
    col.setHex(rgb)
    for(let i=0;i<n;i++){
      const shade=.89+.11*g.attributes.normal.getY(i)
      colors[i*3]=col.r*shade
      colors[i*3+1]=col.g*shade
      colors[i*3+2]=col.b*shade
      if(print===undefined)uv.setXY(i,.03125,.9375)
      else uv.setXY(i,(print?.50:0)+.005+uv.getX(i)*.49,.196+uv.getY(i)*.575)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    this.pieces.push(g)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=0,rx=0,ry=0,rz=0){
    this.put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,rx,ry,rz)
  }
  oval(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0,ry=0,rz=0,n=12){
    this.put(new T.SphereGeometry(1,n,Math.ceil(n*.58)).scale(w,h,d),x,y,z,c,rx,ry,rz)
  }
  finish(){
    const g=mergeGeometries(this.pieces)
    for(const p of this.pieces)p.dispose()
    return g
  }
}

function carrier(motor:boolean,near:boolean){
  const p=new Parts(),brand=motor?wolt:glovo,accent=motor?0x03698b:0x128066
  const x=.231,y=1.282,z=.310,d=.188,h=.234
  p.box(0,y,z,2*x,2*h,2*d,brand,near?.027:0)
  p.box(0,y-h+.027,z,2*x+.003,.062,2*d+.003,edge,near?.023:0)
  p.box(0,y+h-.051,z,2*x+.004,.012,2*d+.004,edge,near?.005:0)
  p.box(0,y+h-.02,z,2*x+.008,.044,2*d+.008,brand,near?.015:0)
  p.put(new T.PlaneGeometry(.424,.249),0,y+.012,z+d+.001,0xffffff,0,0,0,motor)
  for(const s of [-1,1]){
    p.put(new T.PlaneGeometry(.328,.209),s*(x+.001),y+.023,z,0xffffff,0,s*PI/2,0,motor)
    if(!near)continue
    // Webbing runs from the box over the sloping shoulder, down the
    // collarbone and on to the chest strap.
    p.box(s*.108,1.466,.045,.05,.011,.165,belt,.005,-.03,0,-s*.45)
    p.box(s*.108,1.433,-.0645,.05,.092,.011,belt,.005,.81)
    p.box(s*.127,1.3275,-.093,.056,.172,.023,belt,.01,.02,0,-s*.19)
    p.box(s*.122,1.345,-.108,.035,.05,.012,reflector,.004,.02,0,-s*.18)
    p.box(s*.154,1.225,-.046,.054,.116,.022,belt,.009,-.96,0,s*.61)
    p.box(s*.179,1.170,.077,.026,.039,.209,belt,.006,.23)
    p.box(s*.18,1.169,.062,.033,.047,.021,0x606972,.005)
    p.box(s*(x-.016),y,z+d-.007,.012,.389,.016,accent,.004)
    p.box(s*.053,y+h+.015,z,.022,.048,.031,belt,.005,0,0,s*.53)
    p.box(s*(x+.001),y-.121,z,.013,.017,.32,reflector,.004)
    p.box(s*(x+.002),y-.152,z,.014,.026,.305,accent,.004)
    p.box(s*.115,y-.126,z+d,.184,.019,.008,reflector,.002)
    p.box(s*.174,y+h-.055,z+d+.003,.019,.021,.018,0x919495,.004)
    p.box(s*.18,y+h-.075,z+d+.016,.009,.041,.009,0x393f40,.003,-.22,0,s*.39)
  }
  if(near){
    p.box(0,y+h+.036,z,.096,.017,.03,belt,.006)
    p.box(0,y-.163,z+d,.398,.011,.007,accent)
    p.box(0,y-.196,z+d+.002,.085,.028,.004,0x566168)
    p.box(0,y-.195,z+d+.005,.066,.007,.002,reflector)
    p.box(0,1.313,-.122,.234,.024,.014,belt,.004)
    p.box(0,1.312,-.131,.042,.032,.011,0x464c51,.003)
  }
  return p.finish()
}

function helmet(motor:boolean,near:boolean){
  const p=new Parts(),n=near?24:9
  if(motor){
    p.oval(0,1.661,.014,.119,.149,.131,0x151d25,0,0,0,n)
    p.oval(0,1.692,.008,.121,.127,.134,wolt,-.15,0,0,n)
    p.oval(0,1.643,-.055,.123,.083,.112,0x233541,.1,0,0,n)
    p.oval(0,1.557,-.052,.111,.038,.106,0x0b6f8b,0,0,0,n)
    if(near){
      p.oval(0,1.566,-.145,.06,.015,.011,edge)
      p.oval(0,1.693,-.096,.102,.011,.052,edge,.19)
      p.box(0,1.636,.146,.07,.014,.005,reflector,.002,-.104)
      for(const s of [-1,1]){
        p.oval(s*.102,1.604,.003,.025,.055,.055,wolt)
        p.put(new T.CylinderGeometry(.023,.023,.008,12),s*.125,1.648,-.034,belt,0,0,PI/2)
        p.put(new T.CylinderGeometry(.011,.011,.009,10),s*.126,1.648,-.034,0x7b8995,0,0,PI/2)
        p.oval(s*.046,1.798,-.041,.011,.006,.035,belt,.30)
      }
    }
  }else{
    p.oval(0,1.717,.008,.104,.073,.136,edge,-.13,0,0,n)
    p.oval(0,1.731,.008,.105,.074,.14,glovo,-.13,0,0,n)
    if(near){
      p.oval(0,1.70,-.112,.086,.012,.062,edge,.215)
      p.oval(0,1.796,.005,.014,.012,.069,belt,-.11)
      for(const s of [-1,1]){
        p.oval(s*.052,1.785,0,.011,.013,.071,edge,-.121,0,-s*.37)
        p.oval(s*.09,1.747,.025,.014,.012,.073,belt,-.11,0,s*.43)
        p.box(s*.072,1.612,-.04,.012,.162,.012,belt,.26,0,-s*.16)
        p.box(s*.08,1.637,.018,.012,.121,.012,belt,.78)
      }
      p.box(0,1.697,.135,.079,.018,.01,reflector,.004)
      p.box(0,1.537,-.06,.136,.017,.017,edge,.006)
    }
  }
  return p.finish()
}

function pedals(rotating:boolean){
  const p=new Parts()
  if(rotating){
    for(const s of [-1,1]){
      p.box(s*.076,s*crankLength*.5,0,.021,crankLength+.024,.029,0x293035,.009)
      p.put(new T.CylinderGeometry(.009,.009,.076,9),s*.111,s*crankLength,0,0xb7b8b6,0,0,PI/2)
    }
  }else{
    p.box(0,0,0,.089,.024,.079,0x131518,.006)
    for(const s of [-1,1])p.box(0,0,s*.04,.063,.011,.003,0xf1ad31)
  }
  return p.finish()
}
const mat=new T.Matrix4()
const cap=32

export class DeliveryGear {
  private readonly material=new T.MeshStandardMaterial({map:deliveryPrint(),roughness:.67,metalness:.07,vertexColors:true})
  private meshes:T.InstancedMesh[]=[]
  constructor(private root:T.Group){
    for(const near of [true,false])for(const motor of [false,true]){
      const label=motor?'Wolt':'Glovo'
      this.make(label+' delivery pack',carrier(motor,near))
      this.make(label+' helmet',helmet(motor,near))
    }
    this.make('Bicycle cranks',pedals(true))
    this.make('Bicycle pedals',pedals(false))
  }
  private make(label:string,g:T.BufferGeometry){
    const mesh=new T.InstancedMesh(g,this.material,cap)
    mesh.name=label
    mesh.castShadow=mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.userData.motionIds=new Int32Array(cap)
    mesh.frustumCulled=false;mesh.count=0
    this.root.add(mesh);this.meshes.push(mesh)
  }
  begin(){for(const mesh of this.meshes)mesh.count=0}
  private addPart(i:number,id:number){
    const mesh=this.meshes[i],slot=mesh.count++
    mesh.userData.motionIds[slot]=id
    mesh.setMatrixAt(slot,mat)
  }
  add(r:Ride,base:T.Matrix4,bones:T.Matrix4[],id:number,d2:number){
    const i=(r.motor?2:0)+(d2>32*32?4:0)
    mat.multiplyMatrices(base,bones[Bone.Chest])
    this.addPart(i,id)
    mat.multiplyMatrices(base,bones[Bone.Head])
    this.addPart(i+1,id)
    if(!r.motor&&d2<47**2){
      mat.makeRotationX(-r.pedal).setPosition(0,crankY,crankZ).premultiply(base)
      this.addPart(8,id)
      for(let s=-1;s<=1;s+=2){
        mat.makeTranslation(s*.133,crankY+s*crankLength*Math.cos(r.pedal),crankZ-s*crankLength*Math.sin(r.pedal)).premultiply(base)
        this.addPart(9,id*2+(s>0?1:0))
      }
    }
  }
  finish(){
    for(const mesh of this.meshes){
      mesh.visible=!!mesh.count
      if(mesh.count)mesh.instanceMatrix.needsUpdate=true
    }
  }
  dispose(){
    for(const m of this.meshes){m.geometry.dispose();m.dispose();m.removeFromParent()}
    this.material.map?.dispose()
    this.material.dispose()
  }
}
