import type * as T from 'three'
import type {Palette} from '../materials'
import {lampPool,lampCandela} from '../lighting'

type Program=T.WebGLProgramParametersWithUniforms

// The street and its trees read the lamp atlas in their own shaders. Cars,
// trams and people stand in the same pools, and without it only the two
// lamps nearest the taxi reach them.
//
// The atlas stores how much light falls on a spot, not where it comes from.
// A pool is brightest under its lamp, so the way the light rises across the
// ground points at the lamp, and how steeply it rises says how far off the
// lamp is: overhead in the middle of a pool, low and from one side at its
// edge. That is enough to light the near side of a car and leave the far
// side dark. The Yugo's cabin is left out, because its roof is in the way.
//
// The two lamps nearest the taxi are also real lights, and the atlas holds
// them too. Within their reach the atlas is turned down by about what the
// real lamp supplies, so a car is as bright under the third lamp as under
// the first, and as bright as the paving it stands on.
const spill=`
  if(spillNight>.015&&spillGain>0.){
    vec3 spillPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    vec3 pool=lampSpill(spillPoint);
    // Both lamp colours are full red, so red is the amount of light.
    if(pool.r>.003){
      vec3 spillFacing=normal*mat3(viewMatrix);
      vec2 rise=vec2(lampSpill(spillPoint+vec3(1.9,0.,0.)).r,lampSpill(spillPoint+vec3(0.,0.,1.9)).r)-pool.r;
      vec2 lean=rise*(4.2/(pool.r+.01));
      lean*=min(1.,1.6*inversesqrt(dot(lean,lean)+.0001));
      vec3 toLamp=normalize(vec3(lean.x,1.,lean.y));
      float lit=.14+.96*saturate((dot(spillFacing,toLamp)+.35)/1.35);
      // The cabin in the taxi's own frame. Deep inside, nothing is lit. In
      // the shell between trim and bodywork, only faces turned outwards are.
      vec3 fromSeat=(worldToTaxi*vec4(spillPoint,1.)).xyz-vec3(0.,.72,.35);
      // The shell reaches above the headliner. The roof skin over it faces out and stays lit.
      vec3 shell=abs(fromSeat-vec3(0.,.04,0.))-vec3(.70,.64,1.17);
      vec3 core=abs(fromSeat)-vec3(.57,.50,1.08);
      float within=1.-smoothstep(-.03,.03,max(shell.x,max(shell.y,shell.z)));
      float deep=1.-smoothstep(-.03,.03,max(core.x,max(core.y,core.z)));
      float outward=dot(mat3(worldToTaxi)*spillFacing,normalize(fromSeat/vec3(.70,.60,1.17)));
      float cabin=within*max(deep,1.-smoothstep(-.15,.2,outward));
      float real=0.;
      #if NUM_POINT_LIGHTS>0
        for(int i=0;i<NUM_POINT_LIGHTS;i++){
          float reach=length(pointLights[i].position+vViewPosition)/max(pointLights[i].distance,1.);
          // Both lamp colours are full red, so red over full strength is how far the lamp has faded in.
          real=max(real,(1.-smoothstep(.3,1.,reach))*saturate(pointLights[i].color.r/(${lampCandela}.*spillNight)));
        }
      #endif
      outgoingLight+=material.diffuseColor*pool*(.8*lit*spillGain*(1.-cabin)*(1.-.55*real));
    }
  }
`

export class LampSpill{
  /** Zero switches the light off: in a tunnel, or for a like-for-like comparison capture. */
  readonly gain={value:1}
  /** The atlas cannot tell a tunnel from the street above it. Fade the light out while the taxi is under cover. */
  shelter(covered:boolean,dt:number){
    this.gain.value=Math.min(1,Math.max(0,this.gain.value+(covered?-1:1)*dt*2.5))
  }
  constructor(private palette:Palette){}
  /** Call after the road lights, which supply the taxi's frame. */
  inject(p:Program){
    const token='#include <opaque_fragment>'
    if(!p.uniforms.worldToTaxi||!p.fragmentShader.includes(token)||p.fragmentShader.includes('streetPool('))return
    Object.assign(p.uniforms,this.palette.lamps.uniforms,{spillNight:this.palette.night,spillGain:this.gain})
    p.fragmentShader='uniform float spillNight,spillGain;\n'+lampPool('lampSpill','spillNight')+
      p.fragmentShader.replace(token,spill+token)
  }
}
