import * as T from 'three'
import {landmarks,type Landmark} from '../landmarks'
import {packed,type Roads} from '../geo'
import type {Palette} from '../materials'
import {addWaterfrontInteriors} from './waterfront.sites'
import {addSlavijaSwInteriors} from './slavija-sw.sites'
import {addSlavijaInteriors} from './slavija-east.sites'
import {lightDetail} from './lighting'
import {skylineArchive} from './runtime'
import {handheld} from '../device'

const viewRange=handheld?1500:2550, buffer=190
export class LandmarkLayer {
  readonly places=new Map<string,T.Object3D>()
  private pending=new Map<string,Promise<void>>()
  private local=new WeakMap<T.Object3D,Set<T.Material>>()
  private detail=new Set<string>()
  private skyline?:ReturnType<typeof skylineArchive>
  private x=Infinity
  private z=Infinity
  private distant:Landmark[]=[]
  private ready=false
  constructor(private scene:T.Scene,private roads:Roads,private palette:Palette){}
  private detach(l:Landmark){
    const root=this.places.get(l.name)
    if(!root)return
    this.places.delete(l.name)
    this.detail.delete(l.name)
    root.removeFromParent()
    root.traverse(c=>{
      if(c instanceof T.Mesh||c instanceof T.Points)c.geometry.dispose()
    })
    // Glazing, masonry textures and city lighting are shared with other
    // sites. Only the original model materials belong to this instance.
    this.local.get(root)?.forEach(m=>m.dispose())
    this.local.delete(root)
  }
  private attach(l:Landmark,obj:T.Object3D,detail:boolean){
    lightDetail(obj,l.id,this.palette)
    const own=new Set<T.Material>()
    obj.traverse(c=>{
      if(c instanceof T.Mesh||c instanceof T.Points){
        if(Array.isArray(c.material))c.material.forEach(m=>own.add(m))
        else own.add(c.material)
      }
    })
    this.local.set(obj,own)
    if(detail&&l.id.startsWith('slavija-east-'))addSlavijaInteriors(obj,l.id,this.palette)
    if(detail&&l.id.startsWith('waterfront-'))addWaterfrontInteriors(obj,l.id,this.palette)
    if(detail&&l.id.startsWith('slavija-sw-'))addSlavijaSwInteriors(obj,l.id,this.palette)
    obj.position.set(l.x,this.roads.land.at(l.x,l.z)+.115,l.z)
    this.detach(l)
    this.places.set(l.name,obj)
    if(detail)this.detail.add(l.name)
    this.scene.add(obj)
  }
  private distance(l:Landmark){return Math.hypot(this.x-l.x,this.z-l.z)}
  private request(l:Landmark){
    if(this.detail.has(l.name))return Promise.resolve()
    const inflight=this.pending.get(l.id)
    if(inflight)return inflight
    const p=l.build().then(obj=>{
      if(this.distance(l)>viewRange+buffer)return
      this.attach(l,obj,true)
    }).finally(()=>this.pending.delete(l.id))
    this.pending.set(l.id,p)
    return p
  }
  // Teleports wait for surfaces close enough to see detailed trim.
  async prepare(x:number,z:number){
    this.x=x;this.z=z
    const near=landmarks.filter(l=>this.distance(l)<l.radius+148)
    await Promise.all(near.map(l=>this.request(l)))
    this.plan(x,z)
  }
  async begin(){
    try {
      this.skyline=skylineArchive(await packed('./landmarks/distant.bg'))
    }catch(err){
      console.warn('Loading the skyline directly from the individual models',err)
    }
    this.ready=true
    this.plan(this.x,this.z)
  }
  plan(x:number,z:number){
    this.x=x;this.z=z
    if(!this.ready)return
    this.distant=[]
    for(const l of landmarks){
      const d=this.distance(l)
      if(d>viewRange+buffer){
        this.detach(l)
        continue
      }
      if(d<l.radius+buffer){
        this.request(l).catch(console.warn)
      }else if(d<=viewRange&&(!this.places.has(l.name)||(this.detail.has(l.name)&&d>l.radius+buffer+183))){
        this.distant.push(l)
      }
    }
    this.distant.sort((a,b)=>this.distance(b)-this.distance(a))
  }
  update(){
    if(!this.ready||!this.distant.length)return
    const start=performance.now()
    do{
      const l=this.distant.pop()!
      const obj=this.skyline?.(l.id)
      if(obj)this.attach(l,obj,false)
      else this.request(l).catch(console.warn)
    }while(this.distant.length&&performance.now()-start<1.4)
  }
}
