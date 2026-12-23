import * as T from 'three'
import {XMIN,XMAX,ZMIN,ZMAX, type Heights} from './geo'

// A single draped mesh under the high-detail tiles keeps distant shorelines
// and the skyline together. Re-centre on 512 m steps so texels stay fixed.
export class Horizon {
  private lastX=Infinity
  private lastZ=Infinity
  private readonly n=176
  private readonly geometry=new T.PlaneGeometry(5632,5632,this.n,this.n).rotateX(-Math.PI/2)
  private material:T.MeshStandardMaterial
  private readonly root:T.Mesh
  constructor(scene:T.Scene,private heights:Heights){
    const tex=new T.TextureLoader().load('./map/terrain-far.webp')
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=2
    const mat=this.material=new T.MeshStandardMaterial({name:'Distant terrain',color:0xd6d6cd,map:tex,roughness:.94})
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',[
        '#include <clipping_planes_fragment>',
        'if(dot(vViewPosition,vViewPosition)<110224.)discard;'
      ].join('\n'))
    }
    this.root=new T.Mesh(this.geometry,mat)
    this.root.frustumCulled=false;this.root.visible=false
    this.root.name='Distant hills'
    scene.add(this.root)
  }
  update(a:number,b:number){
    const x=Math.round(a/512)*512,z=Math.round(b/512)*512
    if(this.lastX===x&&this.lastZ===z)return
    this.lastX=x;this.lastZ=z
    const pos=this.geometry.getAttribute('position'),uv=this.geometry.getAttribute('uv')
    for(let j=0;j<=this.n;j++)for(let i=0;i<=this.n;i++){
      const index=i+(this.n+1)*j,u=x+32*i-2816,v=z+32*j-2816
      pos.setXYZ(index,u,this.heights.at(u,v)-3.6,v)
      uv.setXY(index,(u-XMIN)/(XMAX-XMIN),1-(v-ZMIN)/(ZMAX-ZMIN))
    }
    pos.needsUpdate=uv.needsUpdate=true
    this.geometry.computeVertexNormals()
    this.geometry.computeBoundingSphere()
    this.root.visible=true
  }
}
