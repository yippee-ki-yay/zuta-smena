import * as T from 'three'
import type {P} from '../mesh'

const colours=new Map<number,[number,number,number]>()
function shade(hex:number){
  let c=colours.get(hex)
  if(!c){const k=new T.Color(hex);colours.set(hex,c=[k.r,k.g,k.b])}
  return c
}
/** Every small lamp of the decorations is one point, and all of them are one draw.
 * They shine, but light nothing: that is left to the street-lamp atlas. */
export class Bulbs{
  pos:number[]=[];col:number[]=[];look:number[]=[]
  get count(){return this.look.length/2}
  put(x:number,y:number,z:number,hex:number,size=.07){
    this.pos.push(x,y,z);this.col.push(...shade(hex))
    this.look.push(size,(x*12.9+y*31.7+z*7.3)%1)
  }
  /** Lamps every `gap` metres from a to b, sagging in between. */
  string(a:P,b:P,sag:number,gap:number,hex:number,size?:number){
    const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/gap))
    for(let i=0;i<=n;i++){
      const t=i/n
      this.put(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-sag*4*t*(1-t),a[2]+(b[2]-a[2])*t,hex,size)
    }
  }
}
export class LightField{
  readonly points:T.Points<T.BufferGeometry,T.ShaderMaterial>
  constructor(shared:{seconds:{value:number};night:{value:number}}){
    const pixels={value:900}
    this.points=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...shared,pixels},
      vertexShader:`attribute vec3 tint;attribute vec2 look;
        uniform float seconds,night,pixels;varying vec4 glow;varying float fine;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          float d=max(.3,-p.z);
          p.xyz*=1.-min(.4,.12/d);
          gl_Position=projectionMatrix*p;
          float size=look.x*3.4*pixels*projectionMatrix[1][1]*.5/d;
          float shown=clamp(size,2.,64.);
          gl_PointSize=shown;
          fine=smoothstep(3.,9.,shown);
          float twinkle=.82+.18*sin(seconds*(1.4+2.3*look.y)+look.y*40.);
          // Lamps closer together than a pixel add up. Dim them by the area they lost.
          float share=min(1.,size/shown);
          glow=vec4(tint*twinkle*mix(.75,2.3,night),share*sqrt(share)*exp(-d*.0021)*(1.-smoothstep(520.,640.,d)));
        }`,
      fragmentShader:`varying vec4 glow;varying float fine;
        void main(){
          float d=length(gl_PointCoord-.5)*2.;
          if(d>1.)discard;
          float core=1.-smoothstep(.18,.42,d),aura=.3*(1.-d)*(1.-d);
          gl_FragColor=vec4(mix(glow.rgb,vec3(max(glow.r,max(glow.g,glow.b))),.45*core*fine),glow.a*mix(1.-d*d,core+aura,fine));
        }`
    }))
    this.points.onBeforeRender=r=>{pixels.value=r.getRenderTarget()?.height??r.domElement.height}
    this.points.frustumCulled=false;this.points.renderOrder=5;this.points.visible=false
    this.points.name='Christmas lights'
    // In the small reflection around the taxi every lamp would be as big as a window.
    this.points.userData.omitFromProbe=true
  }
  show(b:Bulbs){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
    g.setAttribute('tint',new T.Float32BufferAttribute(b.col,3))
    g.setAttribute('look',new T.Float32BufferAttribute(b.look,2))
    this.points.geometry.dispose();this.points.geometry=g
    this.points.visible=b.count>0
  }
}
