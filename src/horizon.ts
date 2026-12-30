import * as T from 'three'
import {XMIN,XMAX,ZMIN,ZMAX, type Heights} from './geo'
import {cityGrid as city} from './area'
import {fit,handheld} from './device'
import {clipRanges,vertexSphere} from './render/mesh-bounds'

// A single draped mesh under the high-detail tiles keeps distant shorelines
// and the skyline together. Re-centre on 512 m steps so texels stay fixed.
export class Horizon {
  private lastX=Infinity
  private lastZ=Infinity
  private readonly n=176
  private readonly geometry=new T.PlaneGeometry(5632,5632,this.n,this.n).rotateX(-Math.PI/2)
  private readonly root:T.Mesh
  /** The old map's ground, fetched once the taxi can see past the city's. */
  private readonly old={value:null as T.Texture|null}
  private readonly mat:T.MeshStandardMaterial
  private outer?:T.Texture
  private asked=false
  constructor(scene:T.Scene,private heights:Heights){
    const tex=this.load('terrain-far')
    const mat=new T.MeshStandardMaterial({name:'Distant terrain',color:0xd6d6cd,map:tex,roughness:.94})
    this.mat=mat
    mat.onBeforeCompile=shader=>{
      shader.uniforms.oldGround=this.old
      const x=(city.east-city.west)/(XMAX-XMIN),z=(city.south-city.north)/(ZMAX-ZMIN)
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_pars_fragment>',[
        '#include <map_pars_fragment>',
        '#ifdef OLD_GROUND',
        'uniform sampler2D oldGround;',
        '#endif'
      ].join('\n')).replace('#include <map_fragment>',[
        '#ifdef OLD_GROUND',
        // The map uv runs over the city alone and leaves 0 to 1 beyond it.
        `vec2 wideUv=vMapUv*vec2(${x.toFixed(8)},${z.toFixed(8)})+vec2(${((city.west-XMIN)/(XMAX-XMIN)).toFixed(8)},${((ZMAX-city.south)/(ZMAX-ZMIN)).toFixed(8)});`,
        'vec4 wideColor=texture2D(oldGround,wideUv);',
        'vec4 cityColor=texture2D(map,vMapUv);',
        'vec2 rim=min(vMapUv,1.-vMapUv);',
        'diffuseColor*=mix(wideColor,cityColor,smoothstep(0.,.012,min(rim.x,rim.y)));',
        '#else',
        '#include <map_fragment>',
        '#endif',
        '#ifdef CITY_SNOW',
        // Rivers stay open.
        'snowOpen=1.-smoothstep(-.005,.03,diffuseColor.b-diffuseColor.r);',
        '#endif'
      ].join('\n'))
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',[
        '#include <clipping_planes_fragment>',
        'if(dot(vViewPosition,vViewPosition)<110224.)discard;'
      ].join('\n'))
    }
    this.root=new T.Mesh(this.geometry,mat)
    this.root.matrixAutoUpdate=false
    this.root.frustumCulled=false;this.root.visible=false
    this.root.name='Distant hills'
    scene.add(this.root)
  }
  private load(name:string,ready?:(t:T.Texture)=>void){
    const tex=new T.TextureLoader().load('./map/'+name+'.webp',t=>{fit(t,1536);ready?.(t)})
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=2
    return tex
  }
  private groundMap(){
    const x=this.lastX,z=this.lastZ
    const margin=Math.min(x-city.west,city.east-x,z-city.north,city.south-z)
    const defines=(this.mat as unknown as {defines:Record<string,string>}).defines
    if(margin<3328){
      if(!this.asked){
        this.asked=true
        this.load('terrain-old',t=>{this.outer=t;this.groundMap()})
      }
      if(this.outer&&!this.old.value){
        this.old.value=this.outer
        defines.OLD_GROUND=''
        this.mat.needsUpdate=true
      }
    }else if(this.old.value&&!handheld&&margin>=4096){
      // The mesh reaches 2816 m, plus a narrow blend at the map edge.
      // Leave a gap before eviction so a turn won't re-upload 85 MiB.
      // Desktop retains the original image for a return without a fetch.
      this.old.value.dispose()
      this.old.value=null
      delete defines.OLD_GROUND
      this.mat.needsUpdate=true
    }
  }
  update(a:number,b:number){
    const x=Math.round(a/512)*512,z=Math.round(b/512)*512
    if(this.lastX===x&&this.lastZ===z)return
    this.lastX=x;this.lastZ=z
    this.groundMap()
    const pos=this.geometry.getAttribute('position'),uv=this.geometry.getAttribute('uv')
    for(let j=0;j<=this.n;j++)for(let i=0;i<=this.n;i++){
      const index=i+(this.n+1)*j,u=x+32*i-2816,v=z+32*j-2816
      pos.setXYZ(index,u,this.heights.at(u,v)-3.6,v)
      uv.setXY(index,(u-city.west)/(city.east-city.west),1-(v-city.north)/(city.south-city.north))
    }
    pos.needsUpdate=uv.needsUpdate=true
    this.geometry.computeVertexNormals()
    this.geometry.boundingSphere=vertexSphere(pos.array as Float32Array)
    if(!this.root.visible)clipRanges(this.root)
    this.root.visible=true
  }
}
