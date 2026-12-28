import * as T from 'three'
import {random} from '../geo'
import {lowGraphics} from '../render/low'

const flakes=7500
/** Flakes in a box that travels with the camera, one draw. Each keeps its own
 * way down, so the fall looks the same from a standing taxi and a moving one. */
export class Snowfall{
  readonly points:T.Points<T.BufferGeometry,T.ShaderMaterial>
  private uniforms={seconds:{value:0},amount:{value:0},pixels:{value:900},light:{value:1}}
  constructor(){
    const rng=random(24122),g=new T.BufferGeometry(),p=new Float32Array(flakes*3)
    for(let i=0;i<p.length;i+=3)p.set([rng()*32,rng()*16,rng()*32],i)
    g.setAttribute('position',new T.BufferAttribute(p,3))
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:this.uniforms,
      vertexShader:`uniform float seconds,amount,pixels;varying float alpha;
        void main(){
          float a=fract(dot(position,vec3(.713,.377,.531))),b=fract(a*17.31),birth=fract(a*5.77);
          vec3 v=position+vec3(-.75,-1.5-.9*a,.4)*seconds;
          v.xz+=.34*vec2(sin(seconds*(1.1+b)+a*40.),cos(seconds*(.9+a)+b*40.));
          v=mod(v-cameraPosition,vec3(32.,16.,32.))-vec3(16.,5.5,16.);
          float d=length(v);
          alpha=smoothstep(birth*.9,birth*.9+.1,amount)*(1.-smoothstep(11.,15.9,d))*smoothstep(1.3,2.8,d);
          vec4 eye=viewMatrix*vec4(v+cameraPosition,1.);
          gl_Position=projectionMatrix*eye;
          float size=(.03+.04*b)*abs(projectionMatrix[1][1])*pixels*.5/max(.4,-eye.z);
          // A flake smaller than a pixel dims instead of shrinking away.
          alpha*=min(1.,size/1.6);
          gl_PointSize=alpha>.004?clamp(size,1.6,26.):0.;
        }`,
      fragmentShader:`uniform float light;varying float alpha;
        void main(){
          vec2 q=gl_PointCoord-.5;
          float soft=1.-smoothstep(.12,.5,length(q));
          gl_FragColor=vec4(vec3(.9,.94,1.)*light,alpha*soft*.88);
        }`
    })
    this.points=new T.Points(g,mat)
    this.points.name='Snowfall'
    // Flakes beside the taxi would be specks of light in its paint.
    this.points.userData.omitFromProbe=true
    this.points.frustumCulled=false;this.points.visible=false;this.points.renderOrder=8
    this.points.onBeforeRender=r=>{this.uniforms.pixels.value=r.getRenderTarget()?.height??r.domElement.height}
  }
  update(dt:number,amount:number,night:boolean){
    this.uniforms.seconds.value+=dt
    this.uniforms.amount.value=amount
    this.uniforms.light.value=night?.8:1.05
    this.points.visible=amount>.002
    this.points.geometry.setDrawRange(0,lowGraphics.on?2000:flakes)
  }
}
