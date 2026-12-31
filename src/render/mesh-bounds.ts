import * as T from 'three'
import {lowGraphics} from './low'

const stride=128*3
const minGap=32 // 4096 triangles
const spans=new WeakMap<T.Object3D,number[]>()
const projection=new T.Matrix4(),frustum=new T.Frustum()

/** Draw hooks run after Three builds its render list. Keep both hooks but
 * avoid setting up shaders, uniforms and bindings for fully clipped draws. */
export function installRangeDraws(renderer:T.WebGLRenderer){
  const draw=renderer.renderBufferDirect
  renderer.renderBufferDirect=function(camera,scene,geometry,material,object,group){
    const range=geometry.drawRange
    if(range.count===0||object instanceof T.InstancedMesh&&object.count===0)return
    const runs=lowGraphics.on?spans.get(object):undefined
    if(!runs?.length||group||!geometry.index||range.start!==runs[0]||
      range.count!==runs[runs.length-1]-runs[0]||('wireframe' in material&&material.wireframe)){
      return draw.call(this,camera,scene,geometry,material,object,group)
    }
    // Only ordinary indexed triangle meshes reach here. Three binds the
    // program, vertex array and index buffer for the first run. Draw the
    // rest immediately with the same bindings, in the original order.
    const count=range.count,bytes=geometry.index.array.BYTES_PER_ELEMENT
    range.count=runs[1]-runs[0]
    try{
      draw.call(this,camera,scene,geometry,material,object,group)
      const gl=this.getContext(),type=bytes===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
      for(let i=2;i<runs.length;i+=2){
        const length=runs[i+1]-runs[i]
        gl.drawElements(gl.TRIANGLES,length,type,runs[i]*bytes)
        this.info.update(length,gl.TRIANGLES,1)
      }
    }finally{range.count=count}
  }
}

// Same centre and radius as computeBoundingSphere for our packed XYZ
// positions. Large city meshes need two linear passes over the vertices.
export function vertexSphere(p:Float32Array){
  if(!p.length)return new T.Sphere(new T.Vector3(),0)
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity
  for(let i=0;i<p.length;i+=3){
    minX=Math.min(minX,p[i]);minY=Math.min(minY,p[i+1]);minZ=Math.min(minZ,p[i+2])
    maxX=Math.max(maxX,p[i]);maxY=Math.max(maxY,p[i+1]);maxZ=Math.max(maxZ,p[i+2])
  }
  const x=(minX+maxX)*.5,y=(minY+maxY)*.5,z=(minZ+maxZ)*.5
  let far=0
  for(let i=0;i<p.length;i+=3)far=Math.max(far,(p[i]-x)**2+(p[i+1]-y)**2+(p[i+2]-z)**2)
  return new T.Sphere(new T.Vector3(x,y,z),Math.sqrt(far))
}

// Keep the existing index order. Consecutive triangles tend to belong to
// the same building, stretch of street or part of the car. Bound all three
// corners, including triangles that straddle a chunk or a tile boundary.
function bounds(position:T.BufferAttribute,index:T.BufferAttribute,start:number,end:number){
  const p=position.array,faces=index.array
  const boxes=new Float32Array(6*Math.ceil((end-start)/stride))
  for(let i=start,k=0;i<end;k+=6){
    const stop=Math.min(i+stride,end)
    let x=Infinity,y=Infinity,z=Infinity,u=-Infinity,v=-Infinity,w=-Infinity
    for(;i<stop;i++){
      const at=faces[i]*3,a=p[at],b=p[at+1],c=p[at+2]
      x=Math.min(x,a);y=Math.min(y,b);z=Math.min(z,c)
      u=Math.max(u,a);v=Math.max(v,b);w=Math.max(w,c)
    }
    boxes[k]=x;boxes[k+1]=y;boxes[k+2]=z
    boxes[k+3]=u;boxes[k+4]=v;boxes[k+5]=w
  }
  return boxes
}

function visible(boxes:Float32Array,i:number){
  // Same furthest-corner test as Frustum.intersectsBox. Read the packed
  // bounds directly so an early rejection only needs three coordinates.
  const k=i*6
  for(let p=0;p<6;p++){
    const plane=frustum.planes[p],n=plane.normal
    const x=boxes[n.x>0?k+3:k],y=boxes[n.y>0?k+4:k+1],z=boxes[n.z>0?k+5:k+2]
    if(n.x*x+n.y*y+n.z*z+plane.constant<0)return false
  }
  return true
}

// Probe at intervals, then walk both ways from a miss. Every omitted
// chunk has failed the same conservative test as the two ends.
function split(runs:number[],boxes:Float32Array,lo:number,hi:number,start:number,to:number){
  let next=lo
  for(let probe=lo+minGap;probe<hi-1;probe+=minGap){
    if(visible(boxes,probe))continue
    let left=probe,right=probe+1
    while(left>next+1&&!visible(boxes,left-1))left--
    while(right<hi-1&&!visible(boxes,right))right++
    if(right-left>=minGap){
      runs.push(start+next*stride,start+left*stride)
      next=right
    }
    probe=right
  }
  if(runs.length)runs.push(start+next*stride,to)
}

/** For large, rigid, indexed meshes with a single material. Install before
 * uploading, since phones release the vertex arrays after that. Limits are
 * local to one draw, including each independent shadow and reflection view. */
export function clipRanges(mesh:T.Mesh){
  const g=mesh.geometry,position=g.attributes.position
  let index=g.index
  const {start,count}=g.drawRange
  let end=Math.min(start+count,index?.count??0)
  if(!index||end-start<3*1500||!(position instanceof T.BufferAttribute)||position.itemSize!==3||
    !(position.array instanceof Float32Array)||!position.array.length||!index.array.length||
    Array.isArray(mesh.material)||mesh.material.transparent||mesh.morphTargetInfluences||
    mesh instanceof T.InstancedMesh||mesh instanceof T.SkinnedMesh||
    mesh instanceof T.BatchedMesh||g instanceof T.InstancedBufferGeometry)return
  // Leave meshes that already manage their own draw state alone.
  const defaults=T.Mesh.prototype
  if(mesh.onBeforeRender!==defaults.onBeforeRender||mesh.onAfterRender!==defaults.onAfterRender||
    mesh.onBeforeShadow!==defaults.onBeforeShadow||mesh.onAfterShadow!==defaults.onAfterShadow)return
  let version=position.version,changed=false
  let boxes=bounds(position,index,start,end)
  const runs:number[]=[]
  spans.set(mesh,runs)
  const clip=(camera:T.Camera)=>{
    if(mesh.geometry!==g||!g.index||g.attributes.position!==position||
      g.drawRange.start!==start||g.drawRange.count!==count)return
    // Dents, repairs, terrain shifts and Low's replacement index change
    // the shape. In-place edits only blank and restore existing triangles
    // (breakable signs and skyline sites). Keep their original bounds.
    if(index!==g.index||version!==position.version){
      if(!position.array.length||!g.index.array.length||g.index.count<=start)return
      index=g.index
      end=Math.min(start+count,index.count)
      boxes=bounds(position,index,start,end)
      version=position.version
    }
    projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld)
    // Leave room for float rounding at the clip planes, particularly when
    // the near and far distances differ by several orders of magnitude.
    const e=projection.elements
    for(let i=3;i<16;i+=4)e[i]*=1.000002
    frustum.setFromProjectionMatrix(projection,camera.coordinateSystem,camera.reversedDepth)
    for(const plane of frustum.planes)plane.constant+=.015
    let lo=0,hi=boxes.length/6
    while(lo<hi&&!visible(boxes,lo))lo++
    while(hi>lo+1&&!visible(boxes,hi-1))hi--
    const from=Math.min(start+lo*stride,end),to=Math.min(start+hi*stride,end)
    if(lowGraphics.on&&hi-lo>minGap+1&&(index.array instanceof Uint16Array||index.array instanceof Uint32Array)){
      split(runs,boxes,lo,hi,start,to)
    }
    if(!runs.length&&lo===0&&hi*6===boxes.length)return
    g.setDrawRange(from,to-from)
    changed=true
  }
  mesh.onBeforeRender=(_r,_s,camera)=>clip(camera)
  mesh.onBeforeShadow=(_r,_s,_eye,shadow)=>clip(shadow)
  mesh.onAfterRender=mesh.onAfterShadow=()=>{
    if(changed)g.setDrawRange(start,count)
    runs.length=0
    changed=false
  }
}
