import {cab} from './cars/shape'
import * as T from 'three'
import type {Collider,Impact,VehicleState} from './physics'
import {clamp,mix} from './geo'

export type Part=[start:number,count:number]
/** A sign, bench or bollard: its collider and its share of the indices in
 * each of the street's merged meshes. */
export interface Fixture {wall:Exclude<Collider,{kind:'wall'}>;parts:Part[]}
/** One merged mesh, and the material its pieces take once they move. A mesh
 * without one, like the shadow on the pavement, just disappears. */
interface Layer {mesh?:T.Mesh;material?:T.Material}
interface Block {addWall(w:Collider):void;walls:{remove(w:Collider):void}}
export type Car=Pick<VehicleState,'x'|'y'|'z'|'heading'|'vx'|'vz'>
type Ground=(x:number,z:number,y:number)=>{y:number}
interface Broken {fixture:Fixture;indices:(T.TypedArray|undefined)[];piece?:Piece}

const attributes=['position','normal','color','uv','kind']
// Far enough that nobody sees the sign stand up again.
const mended=230
const pieces=24
// The taxi as falling things meet it, in metres from the middle of the axles.
const sill=.3
const outline=(z:number)=>mix(.86+cab.taller*.5,1.44+cab.taller,clamp((z+.8)/.55)*clamp((1.75+cab.behind-z)/.4))
const points:T.Vector3[]=[]
for(let a=-1;a<=1;a+=.25)for(const b of [-1,0,1])for(const c of [-1,0,1])
  points.push(new T.Vector3(b,a,c),new T.Vector3(a,b,c))

/** Copy a range of triangles out of a merged mesh, centred on `centre`. */
export function extract(from:T.BufferGeometry,[start,count]:Part,centre:T.Vector3){
  const source=from.index!.array,slots=new Map<number,number>()
  const index=new Uint16Array(count)
  for(let i=0;i<count;i++){
    const v=source[start+i]
    let slot=slots.get(v)
    if(slot===undefined)slots.set(v,slot=slots.size)
    index[i]=slot
  }
  const g=new T.BufferGeometry()
  for(const name of attributes){
    const a=from.getAttribute(name) as T.BufferAttribute|undefined
    if(!a)continue
    const size=a.itemSize
    const array=new (a.array.constructor as new(n:number)=>T.TypedArray)(slots.size*size)
    for(const [v,slot] of slots)for(let k=0;k<size;k++)array[slot*size+k]=a.array[v*size+k]
    g.setAttribute(name,new T.BufferAttribute(array,size,a.normalized))
  }
  g.setIndex(new T.BufferAttribute(index,1))
  g.translate(-centre.x,-centre.y,-centre.z)
  return g
}
/** Take a range out of the drawing without moving the rest. */
function blank(g:T.BufferGeometry,[start,count]:Part){
  const index=g.index!,old=index.array.slice(start,start+count)
  index.array.fill(index.array[start],start,start+count)
  index.addUpdateRange(start,count);index.needsUpdate=true
  return old
}
function restore(g:T.BufferGeometry,start:number,old:T.TypedArray){
  const index=g.index!
  index.array.set(old,start)
  index.addUpdateRange(start,old.length);index.needsUpdate=true
}
function bounds(layers:Layer[],parts:Part[]){
  const box=new T.Box3(),p=new T.Vector3()
  layers.forEach(({mesh,material},i)=>{
    if(!mesh||!material)return
    const g=mesh.geometry,[start,count]=parts[i]
    for(let k=start;k<start+count;k++)box.expandByPoint(p.fromBufferAttribute(g.attributes.position,g.index!.array[k]))
  })
  return box
}

/** A piece in flight. A box that tumbles, slides and comes to rest on its side. */
export class Piece{
  readonly root=new T.Group()
  readonly velocity=new T.Vector3()
  readonly spin=new T.Vector3()
  resting=false
  private age=0
  private axes=[new T.Vector3(),new T.Vector3(),new T.Vector3()]
  private corner=new T.Vector3()
  private turn=new T.Quaternion()
  constructor(centre:T.Vector3,private half:T.Vector3,hit:Pick<Impact,'x'|'y'|'z'|'vx'|'vz'|'spin'>){
    this.root.position.copy(centre)
    const speed=Math.hypot(hit.vx,hit.vz)||1
    this.velocity.set(hit.vx,clamp(.9+speed*.16,1,4.6),hit.vz)
    // The bumper takes the foot away, so a tall sign falls back over the
    // bonnet while something low rolls on ahead.
    const lever=clamp(centre.y-hit.y,-half.y,half.y)
    const kick=clamp(speed*lever*.5/(half.y*half.y/3+.06),-6.5,6.5)/speed
    this.spin.set(-hit.vz*kick,clamp(hit.spin,-3,3),hit.vx*kick)
  }
  step(dt:number,ground:Ground,car?:Car){
    if(car&&dt>0&&this.clear(car)&&this.resting){this.resting=false;this.age=0}
    if(this.resting)return
    for(let left=Math.min(dt,.1);left>.0001;left-=1/90){
      this.move(Math.min(left,1/90),ground)
      if(car)this.clear(car)
    }
  }
  /** Keep out of the cabin: slide up over the bonnet and roof, off to the
   * side, or along in front of the bumper, whichever is nearest. */
  private clear(car:Car){
    const {root:{position:p,quaternion:q},velocity:v,half,corner}=this
    const reach=half.length()+2
    if((p.x-car.x)**2+(p.z-car.z)**2>reach*reach||Math.abs(p.y-car.y)>reach)return false
    const s=Math.sin(car.heading),c=Math.cos(car.heading)
    let depth=0,up=0,ahead=0,side=0
    const nose=-1.8-cab.ahead,tail=1.75+cab.behind,flank=.78+cab.wider/2
    for(const point of points){
      corner.copy(point).multiply(half).applyQuaternion(q).add(p)
      const dx=corner.x-car.x,dz=corner.z-car.z
      const x=dx*c+dz*s,z=dz*c-dx*s,y=corner.y-car.y
      if(y<sill||z<nose||z>tail||Math.abs(x)>flank)continue
      const over=outline(z)-y,front=z-nose,edge=flank-Math.abs(x)
      const out=Math.min(over,front,edge)
      if(out<=depth)continue
      depth=out
      up=+(out===over);ahead=+(!up&&out===front);side=up||ahead?0:Math.sign(x)||1
    }
    if(depth<=0)return false
    const nx=ahead*s+side*c,nz=side*s-ahead*c
    p.x+=nx*depth;p.y+=up*depth;p.z+=nz*depth
    const closing=(v.x-car.vx)*nx+(v.z-car.vz)*nz
    if(closing<0){v.x-=closing*nx;v.z-=closing*nz}
    if(up)v.y=Math.max(v.y,.8)
    return true
  }
  private move(dt:number,ground:Ground){
    const {root:{position:p,quaternion:q},velocity:v,spin:w,half,axes,corner}=this
    this.age+=dt
    v.y-=9.81*dt
    p.addScaledVector(v,dt)
    const rate=w.length()
    if(rate>.001)q.premultiply(this.turn.setFromAxisAngle(corner.copy(w).multiplyScalar(1/rate),rate*dt)).normalize()
    // The lowest corner. Easing each axis as it levels out lets the piece
    // settle on a whole edge or face instead of rocking between corners.
    corner.set(0,0,0)
    let low=0
    axes.forEach((axis,i)=>{
      axis.set(+(i===0),+(i===1),+(i===2)).applyQuaternion(q)
      const e=half.getComponent(i)
      corner.addScaledVector(axis,e*clamp(-axis.y*9,-1,1))
      low+=e*Math.abs(axis.y)
    })
    const floor=ground(p.x,p.z,p.y-low+.3).y+low
    if(p.y>floor)return
    p.y=floor
    v.y=v.y<-1.2?-v.y*.24:0
    const grip=Math.exp(-dt*2.6),still=Math.exp(-dt*4.5)
    v.x*=grip;v.z*=grip
    const push=9.81*dt/(.34*half.lengthSq())
    w.x-=corner.z*push;w.z+=corner.x*push
    w.multiplyScalar(still)
    this.resting=this.age>9||this.age>.5&&v.lengthSq()<.004&&w.lengthSq()<.004
  }
}

/** The things along one block's streets that give way to a car. */
export class Breakables{
  private standing=new Map<Collider['id'],Fixture>()
  private broken:Broken[]=[]
  constructor(private root:T.Object3D,private block:Block,fixtures:Fixture[],private layers:Layer[]){
    for(const f of fixtures)this.standing.set(f.wall.id,f)
  }
  /** Break whatever this impact struck. False if it isn't on this block. */
  hit(e:Impact){
    const fixture=this.standing.get(e.id)
    if(!fixture)return false
    this.standing.delete(e.id)
    this.block.walls.remove(fixture.wall)
    const {layers}=this,{parts}=fixture
    const box=bounds(layers,parts),centre=box.getCenter(new T.Vector3())
    const piece=new Piece(centre,box.getSize(new T.Vector3()).multiplyScalar(.5),e)
    piece.root.userData.motionRoot=true
    const indices=layers.map(({mesh,material},i)=>{
      if(!mesh||!parts[i][1])return
      if(material){
        const part=new T.Mesh(extract(mesh.geometry,parts[i],centre),material)
        part.castShadow=part.receiveShadow=true
        piece.root.add(part)
      }
      return blank(mesh.geometry,parts[i])
    })
    this.root.add(piece.root)
    this.broken.push({fixture,indices,piece})
    const old=this.broken.filter(b=>b.piece)
    if(old.length>pieces)this.clear(old[0])
    return true
  }
  private clear(b:Broken){
    b.piece?.root.removeFromParent()
    b.piece?.root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    b.piece=undefined
  }
  update(dt:number,car:Car,ground:Ground){
    if(!this.broken.length)return
    this.broken=this.broken.filter(b=>{
      const {wall,parts}=b.fixture
      if((wall.x-car.x)**2+(wall.z-car.z)**2<mended**2){b.piece?.step(dt,ground,car);return true}
      this.clear(b)
      b.indices.forEach((old,i)=>{if(old)restore(this.layers[i].mesh!.geometry,parts[i][0],old)})
      this.block.addWall(wall)
      this.standing.set(wall.id,b.fixture)
      return false
    })
  }
}
