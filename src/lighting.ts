import * as T from 'three'
import {Buckets,type XYZ} from './geo'
import type {City} from './city'
import type {ShopLight} from './shop-display'

export interface Lamp extends XYZ {
  warm:boolean
  reach:number
}
const resolution=512, span=640, capacity=4608
const warm=new T.Color(0xffba72), white=new T.Color(0xffebce)
const scale=resolution/span
const falloff=Array.from({length:128},(_,i)=>{
  const t=i/127
  return Math.floor((1-t)**2.95*247)
})

// Ground light footprints are held in a local, metre-aligned atlas. Only the
// closest fixtures require dynamic lights for bodies, wheels, and pedestrians.
export class CityLighting {
  fixed:Lamp[]=[]
  root=new T.Group()
  private pixels=new Uint8Array(resolution*resolution*4)
  private texture=new T.DataTexture(this.pixels,resolution,resolution)
  private origin=new T.Vector2(-50000,-50000)
  private lamps:Lamp[]=[]
  private nearby=new Buckets<Lamp>(45)
  get local():readonly Lamp[]{return this.lamps}
  private positions=new T.BufferAttribute(new Float32Array(capacity*3),3)
  private tint=new T.BufferAttribute(new Float32Array(capacity),1)
  private halos:T.Points
  private lights:T.PointLight[]=[]
  private version=0
  uniforms={lampLight:{value:this.texture},lampOrigin:{value:this.origin}}
  constructor(private night:{value:number}){
    this.root.name='Street lighting'
    this.texture.minFilter=this.texture.magFilter=T.LinearFilter
    this.texture.needsUpdate=true
    const g=new T.BufferGeometry()
    g.setAttribute('position',this.positions)
    g.setAttribute('tint',this.tint)
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{night,pixels:{value:960}},
      vertexShader:`
        attribute float tint;
        varying float glow;
        varying float warm;
        uniform float pixels;
        uniform float night;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float d=-p.z;
          glow=night*(1.-smoothstep(135.,380.,d))*smoothstep(.1,6.,d);
          warm=tint;
          // Bring the glow a few centimetres under the lamp cover.
          p.xyz*=1.-.06/max(1.,d);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(4.8*pixels/max(2.,d),9.,335.);
        }
      `,
      fragmentShader:`
        varying float glow;
        varying float warm;
        void main(){
          vec2 q=gl_PointCoord-.5;
          float d=dot(q,q);
          if(d>.25)discard;
          float aura=.20*exp(-d*22.)+.59*exp(-d*148.)+.9*exp(-d*950.);
          float streak=.063*exp(-abs(q.y)*154.-abs(q.x)*7.);
          vec3 color=mix(vec3(1.,.89,.7),vec3(1.,.631,.287),warm);
          gl_FragColor=vec4(color,glow*(aura+streak));
        }
      `
    })
    this.halos=new T.Points(g,m)
    this.halos.onBeforeRender=(r,_scene,camera)=>{
      const pixels=r.getRenderTarget()?.height??r.domElement.height
      m.uniforms.pixels.value=pixels*Math.min(1.85,Math.abs(camera.projectionMatrix.elements[5])*.57)
    }
    g.setDrawRange(0,0)
    this.halos.renderOrder=5
    this.halos.frustumCulled=false
    this.root.add(this.halos)
    for(let i=0;i<2;i++){
      const l=new T.PointLight(0xffe7c1,0,22,2)
      this.lights.push(l);this.root.add(l)
    }
  }
  private stamp(l:Lamp){
    const {pixels:p}=this
    const cx=(l.x-this.origin.x)*scale-.5,cz=(l.z-this.origin.y)*scale-.5
    const r=l.reach*scale
    const x0=Math.max(0,Math.ceil(cx-r)),x1=Math.min(resolution-1,Math.floor(cx+r))
    const y0=Math.max(0,Math.ceil(cz-r)),y1=Math.min(resolution-1,Math.floor(cz+r))
    const h=Math.min(255,Math.max(1,Math.round(l.y-31)))
    for(let z=y0;z<=y1;z++)for(let x=x0;x<=x1;x++){
      const q=Math.round(((x-cx)**2+(z-cz)**2)*127/(r*r))
      if(q>126)continue
      const index=4*(x+z*resolution),a=falloff[q]
      if(a>p[index+3]){
        p[index+2]=h;p[index+3]=a
      }
      const at=index+(l.warm?0:1)
      p[at]=Math.min(255,p[at]+a)
    }
  }
  // Integrate the light from a display along its full frontage. Half a
  // texel of overlap at the wall keeps the edge stable under interpolation.
  private stampWindow(l:ShopLight){
    const cx=(l.x-this.origin.x)*scale-.5,cz=(l.z-this.origin.y)*scale-.5
    const r=(l.half+5.4)*scale
    if(cx < -r||cz < -r||cx>resolution+r||cz>resolution+r)return
    const pixels=this.pixels,channel=l.warm?0:1
    const h=Math.min(255,Math.max(1,Math.round(l.y-31)))
    const x0=Math.max(0,Math.ceil(cx-r)),x1=Math.min(resolution-1,Math.floor(cx+r))
    const z0=Math.max(0,Math.ceil(cz-r)),z1=Math.min(resolution-1,Math.floor(cz+r))
    for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
      const dx=(x-cx)/scale,dz=(z-cz)/scale
      const out=dx*l.v-dz*l.u
      // Keep the neighbouring empty texel at the same elevation. Blending
      // a lamp height with zero would create a dark notch at the threshold.
      if(out< -2.25)continue
      const i=4*(x+z*resolution)
      if(!pixels[i+2])pixels[i+2]=h
      if(out<-.9)continue
      const side=Math.max(0,Math.abs(dx*l.u+dz*l.v)-l.half+.26)
      const q=Math.round(127*(out*out/25+side*side/8))
      if(q>126)continue
      const a=Math.round(l.strength*falloff[q])
      if(a>pixels[i+3]){pixels[i+2]=h;pixels[i+3]=a}
      pixels[i+channel]=Math.min(255,pixels[i+channel]+a)
    }
  }
  private rebuild(p:XYZ,city:City){
    const x=Math.floor(p.x/20)*20-span/2,z=Math.floor(p.z/20)*20-span/2
    this.origin.set(x,z)
    this.pixels.fill(0)
    const add=(l:Lamp)=>{
      const i=this.lamps.length
      if(Math.abs(l.x-p.x)>418||Math.abs(l.z-p.z)>418||i>=capacity)return
      this.lamps.push(l)
      this.nearby.insert(l,l.x,l.z,l.x,l.z,Math.sqrt(500))
      this.positions.setXYZ(i,l.x,l.y,l.z)
      this.tint.setX(i,l.warm?1:0)
      this.stamp(l)
    }
    this.lamps.length=0;this.nearby.cells.clear()
    this.fixed.forEach(add)
    for(const b of city.tiles.values()){
      b.lamps.forEach(add)
      for(const bay of b.shopLights)this.stampWindow(bay)
    }
    this.positions.needsUpdate=true
    this.tint.needsUpdate=true
    this.halos.geometry.setDrawRange(0,this.lamps.length)
    this.texture.needsUpdate=true
  }
  update(p:XYZ,city:City,pixels:number){
    const k=this.night.value
    this.halos.visible=k>0
    if(!k){for(const l of this.lights)l.intensity=0;return}
    ;(this.halos.material as T.ShaderMaterial).uniforms.pixels.value=pixels
    let total=this.fixed.length
    for(const b of city.tiles.values())total+=b.lamps.length+b.shopLights.length
    if(this.version!==total||Math.abs(p.x-this.origin.x-span/2)>63||Math.abs(p.z-this.origin.y-span/2)>63){
      this.rebuild(p,city)
      this.version=total
    }
    let a:Lamp|undefined,b:Lamp|undefined,u=500,v=500
    for(const l of this.nearby.at(p.x,p.z)){
      const d=(l.x-p.x)**2+(l.z-p.z)**2+.45*(l.y-p.y-8)**2
      if(d<u){v=u;b=a;u=d;a=l}
      else if(d<v){v=d;b=l}
    }
    for(let i=0;i<2;i++){
      const l=i?b:a,point=this.lights[i]
      point.intensity=l?k*lampCandela*Math.min(1,(500-(i?v:u))/245):0
      if(l){
        point.position.set(l.x,l.y,l.z)
        point.color.copy(l.warm?warm:white)
      }
    }
  }
}
/** Full strength of the two real lamps. The lamp spill measures their fade against it. */
export const lampCandela=89
/** The atlas lookup under a chosen name. `night` names the caller's own uniform for darkness. */
export const lampPool=(name:string,night:string)=>`
  uniform sampler2D lampLight;
  uniform vec2 lampOrigin;
  vec3 ${name}(vec3 point){
    if(${night}<.015)return vec3(0.);
    vec2 p=(point.xz-lampOrigin)/640.;
    float d=max(abs(p.x-.5),abs(p.y-.5));
    if(d>.499)return vec3(0.);
    vec3 v=texture2D(lampLight,p).rgb;
    float factor=smoothstep(-3.,4.,v.b*255.+31.-point.y)*(1.-smoothstep(14.,23.,v.b*255.+31.-point.y));
    vec3 light=v.r*vec3(1.,.501,.221)+v.g*vec3(1.,.782,.575);
    return light*factor*${night}*(1.-smoothstep(.35,.497,d));
  }
`
export const lampHeader=lampPool('streetPool','night')
