import * as T from 'three'

const passClip=new T.Matrix4(),passFrustum=new T.Frustum()
const transform=new T.Matrix4(),sphere=new T.Sphere()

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

  constructor(readonly mesh:T.InstancedMesh,animatedBounds?:T.Sphere){
    if(!animatedBounds&&!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere()
    this.local=animatedBounds??mesh.geometry.boundingSphere!
    this.slots=new Float32Array(mesh.instanceMatrix.count*4)
    mesh.boundingSphere=this.bounds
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
  }

  private clip(camera:T.Camera){
    if(this.count<2)return // Three has already checked the whole sphere.
    passClip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.mesh.matrixWorld)
    passFrustum.setFromProjectionMatrix(passClip,camera.coordinateSystem,camera.reversedDepth)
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
