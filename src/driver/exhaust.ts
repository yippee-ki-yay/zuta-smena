import * as T from 'three'
import type { YugoState } from '../yugo'

const vertexShader = `
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const flare = `
  varying vec2 vUv;
  uniform float time,flow;
  void main(){
    float r=vUv.x*2.-1., z=vUv.y;
    float swirl=sin(z*22.-time*57.)*.054+sin(z*39.-time*83.)*.035;
    float radius=.176+.31*z+.037*sin(z*23.-time*27.);
    float lateral=(r+swirl*z*3.)/radius;
    float hot=exp(-2.3*lateral*lateral);
    float gas=exp(-.55*lateral*lateral);
    float edge=1.-smoothstep(.19,.96+swirl,z);
    float bands=.68+.32*sin(z*41.-time*52.);
    vec3 colour=mix(vec3(.19,.71,2.86),vec3(.97,.16,.04),smoothstep(.28,.99,z));
    vec3 core=hot*vec3(4.8,5.5,6.3)*(1.-smoothstep(.025,.32,z));
    gl_FragColor=vec4((core+colour*(gas*.2+hot*bands))*flow*edge,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const spill = `
  varying vec2 vUv;
  uniform float flow;
  void main(){
    vec2 xy=vUv*2.-1.;
    float falloff=exp(-6.7*dot(xy,xy));
    gl_FragColor=vec4(vec3(.065,.25,.93)*flow*falloff,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
function glow(fragmentShader: string) {
  return new T.ShaderMaterial({
    vertexShader, fragmentShader, uniforms:{time:{value:0},flow:{value:0}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide, forceSinglePass:true
  })
}

/** A little blue flame from the actual 46 mm pipe. The ground pool
 * follows the rear suspension independently of the chassis pitch. */
export class Exhaust {
  private root = new T.Group()
  private jet = glow(flare)
  private wash = new T.Mesh(new T.PlaneGeometry(1.54,1.82).rotateX(-Math.PI/2),glow(spill))
  private phase = 0
  /** The ground under the car is measured from the middle of the axles. */
  middle = 0
  constructor(car: T.Group, private pipe: readonly [number,number,number] = [-.322,.184,1.688]) {
    this.root.position.set(...pipe)
    this.root.name = 'Exhaust plume'
    const geometry = new T.PlaneGeometry(.226,1).translate(0,.5,0).rotateX(Math.PI/2)
    for (let i=0;i<2;i++) {
      const plume = new T.Mesh(geometry, this.jet)
      plume.rotation.z=(i+.5)*Math.PI/2
      this.root.add(plume)
    }
    this.wash.name='Exhaust spill'
    this.wash.renderOrder=4
    this.root.visible=this.wash.visible=false
    car.add(this.root,this.wash)
  }
  dispose() {
    this.root.removeFromParent();this.wash.removeFromParent()
    this.wash.geometry.dispose();this.wash.material.dispose();this.jet.dispose()
    ;(this.root.children[0] as T.Mesh).geometry.dispose()
  }
  update(s:YugoState,ground:T.Object3D) {
    const pressure = s.boost ?? 0
    this.root.visible=!s.cockpit && pressure>.055
    this.wash.visible=this.root.visible && ground.visible
    if(!this.root.visible)return
    const t=this.phase=(this.phase+(s.dt??0))%256
    const power=pressure*(.86+.105*Math.sin(41*t)+.084*Math.sin(89*t))
    this.root.scale.z=(.19+power*.31)*(.83+.15*Math.sin(57*t))
    this.jet.uniforms.time.value=t
    this.jet.uniforms.flow.value=power*(s.night?.84:1.45)
    if(this.wash.visible) {
      this.wash.quaternion.copy(ground.quaternion)
      this.wash.position.set(this.pipe[0],.012,this.pipe[2]+.182-this.middle).applyQuaternion(ground.quaternion).add(ground.position)
      this.wash.material.uniforms.flow.value=power*(s.night?.37:.12)
    }
  }
}
