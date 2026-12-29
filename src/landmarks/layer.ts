import {lowGraphics} from '../render/low'
import * as T from 'three'
import {landmarks,type Landmark} from '../landmarks'
import {packed,type Roads} from '../geo'
import type {Palette} from '../materials'
import {addWaterfrontInteriors} from './waterfront.sites'
import {addSlavijaSwInteriors} from './slavija-sw.sites'
import {addSlavijaInteriors} from './slavija-east.sites'
import {lightDetail} from './lighting'
import {skylineArchive} from './runtime'
import {Skyline} from './skyline'
import {handheld} from '../device'

const buffer=190
export class LandmarkLayer {
  readonly places=new Map<string,T.Object3D>()
  private pending=new Map<string,Promise<void>>()
  private local=new WeakMap<T.Object3D,Set<T.Material>>()
  private archive?:ReturnType<typeof skylineArchive>
  private skyline:Skyline
  private get range(){return lowGraphics.on?1000:handheld?1500:2550}
  private x=Infinity
  private z=Infinity
  private ready=false
  private queue:Landmark[]=[]
  constructor(private scene:T.Scene,private roads:Roads,private palette:Palette){
    this.skyline=new Skyline(scene,landmarks,id=>this.archive?.(id),(x,z)=>roads.land.at(x,z),palette)
  }
  private detach(l:Landmark){
    const root=this.places.get(l.name)
    if(!root)return
    this.places.delete(l.name)
    this.skyline.show(l,true)
    root.removeFromParent()
    root.traverse(c=>{
      if(c instanceof T.Mesh||c instanceof T.Points)c.geometry.dispose()
    })
    // Glazing, masonry textures and city lighting are shared with other
    // sites. Only the original model materials belong to this instance.
    this.local.get(root)?.forEach(m=>m.dispose())
    this.local.delete(root)
  }
  private attach(l:Landmark,obj:T.Object3D){
    lightDetail(obj,l.id,this.palette)
    const own=new Set<T.Material>()
    obj.traverse(c=>{
      if(c instanceof T.Mesh||c instanceof T.Points){
        if(Array.isArray(c.material))c.material.forEach(m=>own.add(m))
        else own.add(c.material)
      }
    })
    this.local.set(obj,own)
    if(l.id.startsWith('slavija-east-'))addSlavijaInteriors(obj,l.id,this.palette)
    if(l.id.startsWith('waterfront-'))addWaterfrontInteriors(obj,l.id,this.palette)
    if(l.id.startsWith('slavija-sw-'))addSlavijaSwInteriors(obj,l.id,this.palette)
    obj.position.set(l.x,this.roads.land.at(l.x,l.z)+.115,l.z)
    this.detach(l)
    this.places.set(l.name,obj)
    this.scene.add(obj)
    this.skyline.show(l,false)
  }
  private distance(l:Landmark){return Math.hypot(this.x-l.x,this.z-l.z)}
  private request(l:Landmark){
    if(this.places.has(l.name))return Promise.resolve()
    const inflight=this.pending.get(l.id)
    if(inflight)return inflight
    const p=l.build().then(obj=>{
      if(this.distance(l)>this.range+buffer)return
      this.attach(l,obj)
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
      this.archive=skylineArchive(await packed('./landmarks/distant.bg'))
    }catch(err){
      console.warn('Loading the skyline directly from the individual models',err)
    }
    this.ready=true
    this.plan(this.x,this.z)
  }
  plan(x:number,z:number){
    const viewRange=this.range
    this.x=x;this.z=z
    if(!this.ready)return
    this.queue.length=0
    for(const l of landmarks){
      const d=this.distance(l)
      // Without the archive every site in view has to be its own model.
      if(d<(this.archive?l.radius+buffer:viewRange)){
        if(!this.places.has(l.name)&&!this.pending.has(l.id))this.queue.push(l)
      }
      else if(d>(this.archive?l.radius+buffer+183:viewRange+buffer))this.detach(l)
    }
    this.queue.sort((a,b)=>(this.distance(b)-b.radius)-(this.distance(a)-a.radius))
    if(this.archive)this.skyline.plan(x,z,viewRange,buffer)
  }
  update(){
    if(!this.ready)return
    // Keep nearby teleport preparation independent of background streaming.
    if(this.queue.length&&this.pending.size<2)this.request(this.queue.pop()!).catch(console.warn)
    this.skyline.update(1.4)
  }
}
