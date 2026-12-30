import * as T from 'three'
import {InstanceBounds,uploadInstances} from '../render/instance-bounds'
import {roadShadow} from '../fleet-shadow'
import {geometry} from '../materials'
import {delta,dist,type XYZ} from '../geo'
import {body,type Part} from './body'
import {finish} from './finish'
import type {Tram} from './service'
import type {TramNetwork} from './network'

const tatra:Part[]=['redFront','redRear']
const urbos:Part[]=['lowFront','saloon','mid','saloon','lowRear']
const cap=28
export class Vehicles {
  root=new T.Group()
  private night={value:0}
  private paint:T.Material
  private batches=new Map<string,{set:T.InstancedMesh;data:T.InstancedBufferAttribute;bounds:InstanceBounds}>()
  private helper=new T.Object3D()
  private priorDoors=new WeakMap<Tram,number>()
  private shadows:T.InstancedMesh
  constructor(network:TramNetwork){
    this.root.name='GSP tramcar fleet'
    this.paint=finish(network.services,this.night)
    const s=roadShadow()
    this.shadows=new T.InstancedMesh(s.geometry,s.material,32)
    this.shadows.userData.motionIds=new Int32Array(32)
    this.shadows.frustumCulled=false;this.shadows.count=0
    this.shadows.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.root.add(this.shadows)
  }
  private part(key:Part,near:boolean,tram:Tram,motionId:number){
    const id=key+Number(near)
    let batch=this.batches.get(id)
    if(!batch){
      const g=geometry(body(key,near))
      const data=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
      data.setUsage(T.DynamicDrawUsage)
      g.setAttribute('labels',data)
      g.setAttribute('priorDoors',new T.InstancedBufferAttribute(new Float32Array(cap),1).setUsage(T.DynamicDrawUsage))
      const set=new T.InstancedMesh(g,this.paint,cap)
      set.userData.motionIds=new Int32Array(cap)
      set.userData.motionLocal=true
      set.name='GSP '+id
      set.instanceMatrix.setUsage(T.DynamicDrawUsage)
      set.count=0
      set.castShadow=near;set.receiveShadow=true
      this.root.add(set)
      // Door leaves slide up to .714 m along the car and .069 m outwards.
      const shape=g.boundingSphere!.clone()
      shape.radius+=Math.hypot(.714,.069)
      this.batches.set(id,batch={set,data,bounds:new InstanceBounds(set,shape,'initial')})
    }
    const {set,data}=batch
    set.userData.motionIds[set.count]=motionId
    set.geometry.getAttribute('priorDoors').setX(set.count,this.priorDoors.get(tram)??tram.doors)
    data.setXYZW(set.count,tram.service.display,tram.doors,+tram.brake,(tram.serial*5+3)%12)
    this.helper.updateMatrix()
    set.setMatrixAt(set.count++,this.helper.matrix)
  }
  update(fleet:Tram[],p:XYZ,night:boolean){
    this.night.value=+night
    this.shadows.count=0
    const h=this.helper
    for(const {set} of this.batches.values())set.count=0
    for(const t of fleet){
      const d=dist(p,t.sections[0])
      if(d>402)continue
      const near=d<128
      const types=t.type==='tatra'?tatra:urbos
      for(let i=0;i<t.sections.length;i++){
        const a=t.sections[i]
        h.position.set(a.x,a.y,a.z)
        h.rotation.set(a.pitch,-a.heading,0,'YXZ')
        h.scale.setScalar(1)
        // Separate the repeated saloon and bellows on articulated cars.
        const motionId=t.serial*16+2*i
        this.part(types[i],near,t,motionId)
        if(d<340){
          h.position.y+=.042
          h.scale.set(a.width+1.04,1,a.length+1.46)
          h.updateMatrix()
          this.shadows.userData.motionIds[this.shadows.count]=motionId
          this.shadows.setMatrixAt(this.shadows.count++,h.matrix)
        }
        if(i===0)continue
        const b=t.sections[i-1]
        const angle=delta(b.heading,a.heading)
        h.rotation.set((a.pitch+b.pitch)/2,-b.heading-angle/2,0,'YXZ')
        h.position.set(
          (a.x+b.x+a.length*.5*Math.sin(a.heading)-b.length*.5*Math.sin(b.heading))*.5,
          (a.y+b.y+a.length*.5*Math.sin(a.pitch)-b.length*.5*Math.sin(b.pitch))*.5,
          (a.z+b.z-a.length*.5*Math.cos(a.heading)+b.length*.5*Math.cos(b.heading))*.5)
        h.scale.set(1,1,1+Math.abs(angle)*.84)
        this.part(t.type==='urbos'?'fold':'link',near,t,motionId+1)
      }
      this.priorDoors.set(t,t.doors)
    }
    this.shadows.visible=this.shadows.count>0
    uploadInstances(this.shadows.instanceMatrix,this.shadows.count)
    for(const {set,data,bounds} of this.batches.values()){
      set.visible=set.count>0
      if(set.count){
        bounds.update()
        uploadInstances(data,set.count)
        uploadInstances(set.geometry.getAttribute('priorDoors') as T.InstancedBufferAttribute,set.count)
        uploadInstances(set.instanceMatrix,set.count)
      }
    }
  }
}
