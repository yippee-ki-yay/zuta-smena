import * as T from 'three'
import { coat, vehicleLayer } from './surface'
import { yugo, type Shape } from '../cars/shape'
import * as own from '../cars/finish'

// Positions stay in vehicle space on the door and in part-local space
// for the steering wheel and the shifter. Colour and relief both move
// with the part, even when the camera looks over the driver's shoulder.
const finish: Record<string, number> = {
  Cabin: 0,
  DoorCabin: 0,
  Steering: 1,
  HornPad: 1,
  Seatcloth: 2,
  Knees: 3,
  Gearstick: 1,
}
/** 1 with the leopard covers on the seats. */
export const leopard = { value: 0 }
const shape = `
  uniform sampler2D uCabinGrain;
  uniform float uLeopard;
  // Where the cloth of the door card and of the headliner begins.
  uniform vec2 uCloth;
  vec3 cabSample(vec3 p,vec3 n){
    vec3 b=abs(n);
    b*=b;b*=b;b*=b;
    b/=max(.0001,b.x+b.y+b.z);
    return texture2D(uCabinGrain,p.zy).rgb*b.x+
        texture2D(uCabinGrain,p.xz).rgb*b.y+
        texture2D(uCabinGrain,p.xy).rgb*b.z;
  }
`
const patina = `
  vec3 trim=cabSample(vAutoP*4.7,vAutoN)-.5;
  float fabric=0.;
  #if TRIM == 2
    if(uLeopard>.5){
      // Broken rings around the points of a jittered grid.
      vec3 side=abs(vAutoN);
      vec2 pelt=(side.y>max(side.x,side.z)?vAutoP.xz:side.x>side.z?vAutoP.zy:vAutoP.xy)*21.;
      float near=9.,bearing=0.;vec2 own=vec2(0.);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 cell=floor(pelt)+vec2(float(i),float(j));
        vec2 seed=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3))))*43758.5453);
        vec2 off=cell+.18+.64*seed-pelt;
        float d=length(off*vec2(1.,.84+.3*seed.x));
        if(d<near){near=d;bearing=atan(off.y,off.x);own=seed;}
      }
      float size=.27+.13*own.x,soft=fwidth(near)+.03;
      float ring=smoothstep(size-.13-soft,size-.13+soft,near)*(1.-smoothstep(size-soft,size+soft,near));
      ring*=smoothstep(-.62,-.38,sin(bearing*(2.+floor(own.y*2.))+own.x*19.));
      float heart=1.-smoothstep(size-.12,size-.02,near);
      vec3 fur=mix(vec3(.60,.33,.115),vec3(.34,.135,.035),heart);
      diffuseColor.rgb=mix(fur,vec3(.018,.012,.009),ring)*(1.+trim.b*.9);
    }
    #ifndef OWN
    float piping=smoothstep(.89,.98,sin(vAutoP.x*129.4+.008*sin(vAutoP.y*212.)));
    diffuseColor.rgb*=vec3(.875,.905,.949)*(1.+trim.g*.94-.062*piping);
    diffuseColor.rgb+=vec3(.009,.008,.006)*abs(vAutoN.y);
    fabric=1.;
    #endif
  #elif TRIM == 3
    diffuseColor.rgb*=.98+.87*trim.b;
    fabric=1.;
  #elif defined(OWN)
  #elif TRIM == 1
    diffuseColor.rgb*=.983+trim.r*.53;
  #else
    fabric=1.-smoothstep(.415,.526,vAutoP.y);
    fabric=max(fabric,smoothstep(uCloth.y,uCloth.y+.07,vAutoP.y));
    fabric=max(fabric,smoothstep(uCloth.x,uCloth.x+.08,abs(vAutoP.x))*(1.-smoothstep(.79,.91,vAutoP.y)));
    diffuseColor.rgb*=vec3(.973,.986,1.)*(.998+mix(trim.r*.4,trim.b*.69,fabric));
  #endif
  #ifdef OWN
    ${own.upholstery}
  #endif
`
const relief = `
  #ifdef OWN
    ${own.lustre}
  #elif TRIM == 0
    roughnessFactor=clamp(mix(.656,.92,fabric)+coatVariation,.42,1.);
  #elif TRIM == 1
    // The worn rim and shifter are polished where fingers touch them.
    float grip=1.-smoothstep(.015,.084,abs(vAutoP.z));
    roughnessFactor=clamp(roughnessFactor-.138*grip,.275,.85);
    // Polished fork badge on the horn pad, bare steel below the shift knob.
    float alloy=step(.409,diffuseColor.g)*(1.-step(.1,vAutoP.y));
    if(metalness>.2)alloy=step(.092,diffuseColor.g)*(1.-step(.121,vAutoP.y));
    roughnessFactor=mix(roughnessFactor,.272+.49*coatVariation,alloy);
    metalnessFactor=mix(.022,.761,alloy);
    normal=normalize(mix(normal,nonPerturbedNormal,.74*alloy));
  #endif
`
// A broad amber pool below the heater controls. Keep the illumination
// local to cabin trim and the driver without another scene-wide light.
export class ConsoleLamp {
  private anchor = new T.Vector3()
  private lamp = { value: new T.Vector4() }
  update(root: T.Group, period: number) {
    const p = this.anchor.set(-0.013, 0.678, -0.244).applyQuaternion(root.quaternion).add(root.position)
    this.lamp.value.set(p.x, p.y, p.z, period === 2 ? 1 : period === 1 ? 0.32 : 0)
  }
  illuminate(shader: Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0], skin = false) {
    shader.uniforms.uConsoleLamp = this.lamp
    shader.fragmentShader =
      'uniform vec4 uConsoleLamp;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 consoleRay=(viewMatrix*vec4(uConsoleLamp.xyz,1.)).xyz+vViewPosition;
      float consoleD2=dot(consoleRay,consoleRay);
      float lampFalloff=uConsoleLamp.w*(1.-smoothstep(.027,.226,consoleD2))/(1.+16.*consoleD2);
      consoleRay*=inversesqrt(.0001+consoleD2);
      float facing=smoothstep(-.46,1.,dot(normal,consoleRay));
      float sheen=pow(max(0.,dot(normal,normalize(consoleRay+normalize(vViewPosition)))),19.);
      vec3 lampBounce=diffuseColor.rgb*(.15+.85*facing)*${skin ? '.145' : '.51'}+sheen*${skin ? '.006' : '.023'};
      outgoingLight+=lampBounce*vec3(1.,.602,.329)*lampFalloff;
      #include <opaque_fragment>
    `
      )
  }
}
export function cabinTrim() {
  const texture = new T.TextureLoader().load(import.meta.env.BASE_URL + 'yugo/trim.webp')
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}
export function dressCabin(model: T.Group, light: ConsoleLamp, texture: T.Texture, car: Shape = yugo) {
  const other = car !== yugo
  const cloth = { value: car === yugo ? new T.Vector2(0.58, 1.18) : new T.Vector2(car.wide - 0.12, car.roof - 0.2) }
  const hinge = { value: new T.Vector3(...car.hinge) }
  model.traverse(obj => {
    if (!(obj instanceof T.Mesh) || finish[obj.name] === undefined) return
    const mat = obj.material as T.MeshStandardMaterial & { defines: Record<string, number | string> }
    mat.defines = { ...mat.defines, TRIM: finish[obj.name], ...(other && { OWN: 1 }) }
    mat.onBeforeCompile = program => {
      if (finish[obj.name] <= 1) light.illuminate(program)
      program.uniforms.uCabinGrain = { value: texture }
      program.uniforms.uLeopard = leopard
      program.uniforms.uCloth = cloth
      program.fragmentShader =
        shape +
        program.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
${patina}`
        )
    }
    coat(mat, 'vinyl', {
      coord: (obj.name === 'DoorCabin' ? 'vAutoP+=uHinge;' : '') + (other ? own.place : ''),
      declare: 'uniform vec3 uHinge;\n' + (other ? 'varying vec2 vPane;\n' : ''),
      uniforms: { uHinge: hinge },
      selector: other ? own.lustreGrade(vehicleLayer('seat'), vehicleLayer('metal')) : `fabric>.50?${vehicleLayer('seat')}:uVehicleGrade`,
      finish: relief,
    })
  })
}
