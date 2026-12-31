import * as T from 'three'

const passClip=new T.Matrix4(),passFrustum=new T.Frustum()
const transform=new T.Matrix4(),sphere=new T.Sphere()

/** The active instances occupy the start of each buffer. A hidden batch
 * can go several frames without Three consuming its previous update. */
export function uploadInstances(attribute:T.BufferAttribute,count:number){
  attribute.clearUpdateRanges()
  if(!count)return
  attribute.addUpdateRange(0,count*attribute.itemSize)
  attribute.needsUpdate=true
}

/**
 * One dynamic instance buffer serves the street, mirror, probe and shadow
 * cameras. Refit the whole-batch bound after updating transforms, then clip
 * against each pass's camera. Three uploads attributes before draw hooks,
 * so never repack slots here. Only skip a fully offscreen suffix, restoring
 * the complete count before another pass or motion-history capture.
 */
export class InstanceBounds {
  private readonly slots:Float32Array
  private readonly local:T.Sphere
  private readonly bounds=new T.Sphere()
  private count=0

  constructor(readonly mesh:T.InstancedMesh,animatedBounds?:T.Sphere,private readonly sort:'moving'|'initial'='moving'){
    if(!animatedBounds&&!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    this.local=animatedBounds??mesh.geometry.boundingSphere!
    this.slots=new Float32Array(mesh.instanceMatrix.count*4)
    if(sort==='moving')mesh.boundingSphere=this.bounds
    mesh.frustumCulled=true
    mesh.onBeforeRender=(_r,_s,camera)=>this.clip(camera)
    mesh.onBeforeShadow=(_r,_s,_cam,shadow)=>this.clip(shadow)
    mesh.onAfterRender=mesh.onAfterShadow=()=>{mesh.count=this.count}
  }

  update(){
    this.bounds.makeEmpty()
    this.count=this.mesh.count
    for(let i=0;i<this.count;i++){
      this.mesh.getMatrixAt(i,transform)
      sphere.copy(this.local).applyMatrix4(transform)
      sphere.center.toArray(this.slots,4*i)
      this.slots[4*i+3]=sphere.radius
      this.bounds.union(sphere)
    }
    // Three sorts opaque draws by the sphere centre. Trees and trams used
    // the centre of the first batch for their entire lifetime. Moving it
    // can change which overlapping leaves win a depth tie. Keep that
    // centre, expanding the radius to include the current batch.
    if(this.sort==='initial'&&this.count){
      if(!this.mesh.boundingSphere)this.mesh.computeBoundingSphere()
      const fixed=this.mesh.boundingSphere!
      fixed.radius=this.bounds.radius+fixed.center.distanceTo(this.bounds.center)
    }
  }

  private clip(camera:T.Camera){
    if(this.count<2&&this.sort==='moving')return // Three checked the exact sphere.
    passClip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.mesh.matrixWorld)
    passFrustum.setFromProjectionMatrix(passClip,camera.coordinateSystem,camera.reversedDepth)
    // The original centre can be kilometres away after a map jump.
    if(this.sort==='initial'&&!passFrustum.intersectsSphere(this.bounds)){
      this.mesh.count=0
      return
    }
    let end=this.count
    while(end){
      const offset=(end-1)*4
      sphere.center.fromArray(this.slots,offset)
      sphere.radius=this.slots[offset+3]
      if(passFrustum.intersectsSphere(sphere))break
      end--
    }
    this.mesh.count=end
  }
}
