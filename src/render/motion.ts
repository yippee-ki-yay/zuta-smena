import * as T from 'three'

// Rows of seats, the driver's hands, the wheels and the crowd can all share
// one material. Keep the previous clip transform on the geometry, not on
// material uniforms (Three can reuse uniforms between consecutive draws).
const zero=new T.Matrix4().multiplyScalar(0)
const scratch=new T.Matrix4()
const product=new T.Matrix4()
function attribute(geo:T.BufferGeometry,name:string,size:number,capacity=1){
  const attr=new T.InstancedBufferAttribute(new Float32Array(capacity*size),size)
  attr.setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,attr)
  return attr
}

// The draw list is compacted and sorted by detail level every tick.
// IDs always refer to actors, never to the current GPU buffer index.
export class PreviousInstances{
  private slots=new Map<number,number>()
  private prior:Float32Array
  constructor(capacity:number){
    this.prior=new Float32Array(capacity*16)
  }
  remap(ids:Int32Array,count:number,out:T.InstancedBufferAttribute){
    const a=out.array
    for(let i=0;i<count;i++){
      const id=this.slots.get(ids[i])
      if(id===undefined)zero.toArray(a,i*16)
      else for(let n=0;n<16;n++)a[i*16+n]=this.prior[id*16+n]
    }
    out.clearUpdateRanges()
    if(count){
      out.addUpdateRange(0,16*count)
      out.needsUpdate=true
    }
  }
  record(ids:Int32Array,mesh:T.InstancedMesh,clip:T.Matrix4){
    this.slots.clear()
    for(let i=0;i<mesh.count;i++){
      this.slots.set(ids[i],i)
      mesh.getMatrixAt(i,scratch)
      product.multiplyMatrices(clip,scratch).toArray(this.prior,i*16)
    }
  }
  reset(){this.slots.clear()}
}

export class HistoryTransform {
  private previous:T.InstancedBufferAttribute
  private instances?:PreviousInstances
  private lastVertices?:T.BufferAttribute
  private pose?:T.InstancedBufferAttribute
  private shape?:T.InstancedBufferAttribute
  private bones?:T.Matrix4[]
  private clip=new T.Matrix4()
  readonly key:string
  private local:boolean
  constructor(private mesh:T.Mesh){
    const g=mesh.geometry,userdata=mesh.userData
    const count=mesh instanceof T.InstancedMesh?mesh.instanceMatrix.count:1
    this.previous=attribute(g,'lastClip',16,count)
    if(mesh instanceof T.InstancedMesh)this.instances=new PreviousInstances(count)
    if(userdata.motionVertices){
      this.lastVertices=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
      this.lastVertices.setUsage(T.DynamicDrawUsage)
      g.setAttribute('lastPosition',this.lastVertices)
    }
    if(mesh.morphTargetInfluences){
      this.pose=attribute(g,'lastPose',4)
      this.shape=attribute(g,'lastShape',4)
    }
    if(mesh instanceof T.SkinnedMesh)this.bones=mesh.skeleton.bones.map(()=>new T.Matrix4())
    this.local=!!userdata.motionLocal
    this.key=['tracked',this.lastVertices?'cpu':'',this.local?'rig':'',this.pose?(g.morphTargetsRelative?'delta':'morph'):'',this.bones?.length||0].join('-')
  }
  prepare(valid:boolean){
    if(!valid){
      this.instances?.reset()
      zero.toArray(this.previous.array)
      this.previous.needsUpdate=true
    }
    if(this.instances){
      const mesh=this.mesh as T.InstancedMesh
      this.instances.remap(mesh.userData.motionIds,mesh.count,this.previous)
    }
  }
  // Snapshot after the main draw. Neither a mirror pass nor a reflection
  // probe can displace the previous frame's motion information.
  record(previousVP:T.Matrix4){
    const mesh=this.mesh
    this.clip.multiplyMatrices(previousVP,mesh.matrixWorld)
    if(this.instances){
      this.instances.record(mesh.userData.motionIds,mesh as T.InstancedMesh,this.clip)
    }else{
      this.clip.toArray(this.previous.array)
      this.previous.needsUpdate=true
    }
    if(this.lastVertices){
      const pos=mesh.geometry.attributes.position
      this.lastVertices.array.set(pos.array)
      this.lastVertices.needsUpdate=true
    }
    if(this.pose&&this.shape){
      const w=mesh.morphTargetInfluences!
      this.pose.setXYZW(0,w[0]||0,w[1]||0,w[2]||0,w[3]||0)
      this.shape.setXYZW(0,w[4]||0,w[5]||0,w[6]||0,w[7]||0)
      this.shape.needsUpdate=this.pose.needsUpdate=true
    }
    if(this.bones&&mesh instanceof T.SkinnedMesh){
      const sk=mesh.skeleton
      for(let i=0;i<this.bones.length;i++)
        this.bones[i].multiplyMatrices(sk.bones[i].matrixWorld,sk.boneInverses[i])
    }
  }
  inject(p:T.WebGLProgramParametersWithUniforms,freeze:T.IUniform<boolean>){
    let definitions='attribute mat4 lastClip;\nvarying vec4 pastClip;\n'
    let position='vec3 lastLocal='+ (this.lastVertices?'lastPosition':this.local?'motionLocal':'transformed')+';\n'
    if(this.local){
      p.uniforms.freezePose=freeze
      definitions+='uniform bool freezePose;\n'
      position+='if(freezePose)lastLocal=transformed;\n'
    }
    if(this.lastVertices)definitions+='attribute vec3 lastPosition;\n'
    if(this.pose){
      // Absolute poses displace a fraction of the original vertex.
      // Relative morphs (faces, clothing) add deltas to the full base.
      const base=this.mesh.geometry.morphTargetsRelative?'1.0':'(1.0-dot(lastPose+lastShape,vec4(1.0)))'
      definitions+='attribute vec4 lastPose;\nattribute vec4 lastShape;\n'
      position+=`
        #ifdef USE_MORPHTARGETS
          lastLocal=position*${base};
          for(int j=0;j<MORPHTARGETS_COUNT;j++){
            float amount=j<4?lastPose[min(j,3)]:lastShape[clamp(j-4,0,3)];
            if(amount!=0.)lastLocal+=getMorph(gl_VertexID,j,0).xyz*amount;
          }
        #endif
      `
    }
    if(this.bones){
      definitions+='uniform mat4 lastBones['+this.bones.length+'];\n'
      p.uniforms.lastBones={value:this.bones}
      position+=`
        #ifdef USE_SKINNING
          mat4 oldBone=lastBones[int(skinIndex.x)]*skinWeight.x+lastBones[int(skinIndex.y)]*skinWeight.y+
                       lastBones[int(skinIndex.z)]*skinWeight.z+lastBones[int(skinIndex.w)]*skinWeight.w;
          lastLocal=(bindMatrixInverse*oldBone*bindMatrix*vec4(lastLocal,1.)).xyz;
        #endif
      `
    }
    p.vertexShader=definitions+p.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n'+position+'pastClip=lastClip*vec4(lastLocal,1.);\n')
  }
}
