import * as T from 'three'

/** Low graphics, for computers on which even Economy crawls. Everything that has a simpler form
 * reads this flag as it draws, so the driver can switch in the middle of a drive. */
export const lowGraphics={on:false}

const full=new WeakMap<T.BufferGeometry,T.BufferAttribute>()
const thinned=new WeakMap<T.BufferGeometry,T.BufferAttribute>()

/** Triangles for the same vertices, with every vertex pulled to one that speaks for its cell.
 * Faces that turn different ways or have another colour or sheet stay apart. */
export function thin(geometry:T.BufferGeometry,cell:number){
  const {position,normal,uv,color}=geometry.attributes,index=geometry.index!
  const cells=new Map<string,number>(),lead=new Uint32Array(position.count)
  for(let i=0;i<position.count;i++){
    const key=[Math.round(position.getX(i)/cell),Math.round(position.getY(i)/cell),Math.round(position.getZ(i)/cell),
      normal?Math.round(normal.getX(i)*1.3)*9+Math.round(normal.getY(i)*1.3)*3+Math.round(normal.getZ(i)*1.3):0,
      uv?Math.floor(uv.getX(i)):0,
      color?Math.round(color.getX(i)*5)*36+Math.round(color.getY(i)*5)*6+Math.round(color.getZ(i)*5):0].join()
    const first=cells.get(key)
    if(first===undefined)cells.set(key,i)
    lead[i]=first??i
  }
  const kept:number[]=[]
  for(let i=0;i<index.count;i+=3){
    const a=lead[index.getX(i)],b=lead[index.getX(i+1)],c=lead[index.getX(i+2)]
    if(a!==b&&b!==c&&a!==c)kept.push(a,b,c)
  }
  return new T.BufferAttribute(position.count>65535?new Uint32Array(kept):new Uint16Array(kept),1)
}

/** Seven millimetres on the cabin and the arms, and finer on small things such as the watch. */
function cellOf(g:T.BufferGeometry){
  if(!g.boundingSphere)g.computeBoundingSphere()
  return Math.min(.007,g.boundingSphere!.radius*.06)
}
/** Draw the dense parts of the taxi and its driver with fewer triangles, or with all of them again. */
export function lighten(root:T.Object3D,on:boolean){
  root.traverse(o=>{
    // The wheels change their triangles with the rims from the shop.
    if(!(o instanceof T.Mesh)||o instanceof T.InstancedMesh||o.name.startsWith('Wheel'))return
    const g=o.geometry as T.BufferGeometry,index=full.get(g)??g.index
    if(!index||index.count<4500||g.groups.length||g.drawRange.count!==Infinity)return
    full.set(g,index)
    if(on&&!thinned.has(g)){
      const fewer=thin(g,cellOf(g))
      // Large flat parts have little to give, and keep their shape.
      thinned.set(g,fewer.count<index.count*.75?fewer:index)
    }
    g.setIndex(on?thinned.get(g)!:index)
  })
}
/** The work a geometry needs all its triangles for, such as new normals after a dent. */
export function whole(geometry:T.BufferGeometry,work:()=>void){
  const now=geometry.index
  geometry.setIndex(full.get(geometry)??now)
  work()
  geometry.setIndex(now)
}
