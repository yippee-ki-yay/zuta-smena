import {lowGraphics} from './render/low'
import * as T from 'three'
import {groundPlants,pit,soil} from './tree-beds'
import {grassCapacity,grassClump,grassNear} from './city-trees/grass'
import {season} from './winter/season'
import {handheld} from './device'
import {plantCity} from './city-trees/plant'
import {eastOfSava} from './city-trees/rows'
import {plantNovi} from './novi/trees'
import {NoviGrove,type Plant} from './novi/trees-mesh'
import {uploadInstances} from './render/instance-bounds'
import {geometry,type Palette} from './materials'
import {clamp,type Roads} from './geo'
import type {Block,City} from './city'

type Bed='grass'|'soil'|'pit'
type Tree=Plant&{pit?:boolean;bed?:Bed|'none';angle?:number;bedScale?:number}

/** Every plant of a tile, on whichever bank of the Sava it lies. */
export const plantBlock=(block:Block,roads:Roads,tram?:City['trams']):Tree[]=>
  (eastOfSava(block.ox,block.oz)?plantCity:plantNovi)(block,roads,tram)

function rootContact(){
  const n=48,pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n*2-1,z=(Math.floor(i/n)+.5)/n*2-1
    const r2=x*x+z*z
    pixels[i*4+3]=Math.round(255*(.49*Math.exp(-11*r2)+.23*clamp(1-r2)**2))
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,1020)
  mesh.name='Tree root occlusion'
  mesh.frustumCulled=false
  return mesh
}

/** Draws all trees around the driver, with their beds and the shade at their feet. */
export class Grove{
  private cache=new WeakMap<Block,Tree[]>()
  private x=Infinity
  private z=Infinity
  private n=-1
  private low=false
  private body=new T.Object3D()
  private shade=rootContact()
  private beds:Record<Bed,T.InstancedMesh>
  private up=new T.Vector3(0,1,0)
  private slope=new T.Vector3()
  private plants:NoviGrove
  private lawn:T.InstancedMesh
  private winter=false
  root=new T.Group()
  constructor(mat:Palette){
    this.plants=new NoviGrove(mat)
    this.beds={grass:groundPlants(mat),soil:soil(mat),pit:pit(mat)}
    this.lawn=new T.InstancedMesh(geometry(grassClump()),mat.streets,grassCapacity)
    this.lawn.name='Nearby grass'
    this.lawn.count=0
    this.lawn.receiveShadow=true
    this.root.add(this.lawn)
    this.shade.count=0
    this.root.add(this.shade,...Object.values(this.beds),this.plants.root)
  }
  update(city:City,x:number,z:number){
    if(Math.abs(this.x-x)+Math.abs(this.z-z)<6&&this.n===city.tiles.size&&this.low===lowGraphics.on&&this.winter===season.on)return
    this.winter=season.on
    this.low=lowGraphics.on
    this.x=x;this.z=z;this.n=city.tiles.size
    this.plants.clear()
    this.shade.count=0
    for(const bed of Object.values(this.beds))bed.count=0
    for(const b of city.tiles.values()){
      let trees=this.cache.get(b)
      if(!trees){
        trees=plantBlock(b,city.roads,city.trams)
        this.cache.set(b,trees)
      }
      for(const t of trees){
        const d=(x-t.x)**2+(z-t.z)**2
        if(!this.plants.put(t,d)||this.shade.count>=this.shade.instanceMatrix.count)continue
        const s=this.body,h=city.roads.land
        s.position.set(t.x,t.y,t.z)
        this.slope.set(h.at(t.x-.5,t.z)-h.at(t.x+.5,t.z),1,h.at(t.x,t.z-.5)-h.at(t.x,t.z+.5)).normalize()
        s.quaternion.setFromUnitVectors(this.up,this.slope)
        if(t.bed&&t.bed!=='none'){
          s.rotateY(t.angle??t.turn)
          s.scale.setScalar(t.bedScale??1)
          s.updateMatrix()
          const bed=this.beds[t.bed]
          bed.setMatrixAt(bed.count++,s.matrix)
        }
        s.position.y+=t.pit?.051:.022
        s.scale.setScalar(t.pit?2.35:clamp(t.w*.263,1.91,3.54))
        s.updateMatrix()
        this.shade.setMatrixAt(this.shade.count++,s.matrix)
      }
    }
    this.plants.finish()
    this.lawn.count=0
    if(!handheld&&!this.low&&!this.winter)grassNear(city,x,z,(u,y,v,turn,height)=>{
      this.body.position.set(u,y,v)
      this.body.rotation.set(0,turn,0)
      this.body.scale.set(1,height,1)
      this.body.updateMatrix()
      this.lawn.setMatrixAt(this.lawn.count++,this.body.matrix)
    })
    this.lawn.visible=this.lawn.count>0
    if(this.lawn.visible){
      this.lawn.computeBoundingSphere()
      uploadInstances(this.lawn.instanceMatrix,this.lawn.count)
    }
    for(const m of [this.shade,...Object.values(this.beds)]){
      m.visible=m.count>0
      uploadInstances(m.instanceMatrix,m.count)
      if(m.instanceColor)uploadInstances(m.instanceColor,m.count)
    }
  }
}
