import * as THREE from 'three'
import {surfaceHeader} from '../city-surfaces'
import type {Palette} from '../materials'
import rings from '../../scripts/landmarks/slavija-nozzles.json'

// Shared pressure programs for a central column and six annular banks.
// At any given time each droplet samples the actual launch instant and
// follows a ballistic path under gravity. Water already in flight does
// not change course when the following musical phrase begins.
const lighting=`
  uniform float night;
  uniform float seconds;
  vec3 showColour(float r, float angle) {
    float k=.53*seconds + .077*r + .38*cos(3.*angle+.47*seconds);
    vec3 color=.5+.5*cos(k+vec3(0.,2.094,4.189));
    color=color*color*color;
    float violet=.5+.5*sin(seconds*.37);
    return mix(vec3(.065,.32,1.),color*.98+vec3(.024,.025,.09),.67+.32*violet);
  }
`

// The jet mist is translucent. The water below it uses the same directional
// light, PMREM sky and local reflection probe as the paved square.
export function lightPool(material:THREE.MeshStandardMaterial,palette:Palette){
  material.customProgramCacheKey=()=>'slavija-basin'
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,palette.common())
    shader.vertexShader='varying vec2 poolPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      poolPoint=position.xy;
    `)
    shader.fragmentShader=lighting+surfaceHeader+'varying vec2 poolPoint;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 p=poolPoint;
        float r=length(p),a=atan(p.x,-p.y);
        vec3 mist=finishAt(15.,p*.39+seconds*vec2(.067,-.081));
        vec3 wash=finishAt(15.,p.yx*.117-seconds*vec2(.032,.041));
        float ring=sin(11.*r-seconds*4.)*.053*(1.-smoothstep(.13,.43,fwidth(r)));
        vec2 slope=mist.xy+.74*wash.yx+p/max(.001,r)*ring;
        normal=surfaceNormal(normal,-vViewPosition,p,slope,faceDirection);
        roughnessFactor=.048+mix(wash.z,mist.z,.47);
        float lamps=cos(75.*a)*.14+.75;
        float poolLight=.39+.48*pow(abs(sin(r*1.2)),2.)+slope.x*.59;
        totalEmissiveRadiance+=showColour(r,a)*night*lamps*poolLight;
      `)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor=vec3(.02037);
      `)
  }
}

// The aerator has a single high plume. It shares the droplet physics and
// lighting clock with Slavija but needs neither its pool nor its light rings.
export function waterJets(lake=false) {
  const group=new THREE.Group()
  const geometry=new THREE.BufferGeometry()
  const positions:number[]=[],flights:number[]=[],phases:number[]=[]
  for (const [count,radius,reach,height,n] of lake?[[16,.27,3.1,60,640]]:rings) {
    const duration=Math.sqrt(8*height/9.81)
    for (let i=0;i<count;i++) {
      const angle=Math.PI*2*i/count
      const dx=Math.sin(angle),dz=Math.cos(angle)
      for(let j=0;j<n;j++) {
        positions.push(dx*radius,.815,dz*radius)
        flights.push(dx*reach/duration,dz*reach/duration,duration,radius)
        phases.push((j+Math.sin(angle*47+j*2.411)*.44)/n,(i*.61+j*.61803)%1,angle)
      }
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geometry.setAttribute('flight',new THREE.Float32BufferAttribute(flights,4))
  geometry.setAttribute('phase',new THREE.Float32BufferAttribute(phases,3))
  geometry.boundingSphere=lake?new THREE.Sphere(new THREE.Vector3(0,30,0),39):new THREE.Sphere(new THREE.Vector3(0,7,0),19)
  const uniforms=()=>THREE.UniformsUtils.merge([THREE.UniformsLib.fog,
    {seconds:{value:0},night:{value:0},screenHeight:{value:768}}])
  const material=new THREE.ShaderMaterial({
    defines:lake?{LAKE_JET:1}:{},
    name:'Fountain show',uniforms:uniforms(),fog:true,transparent:true,depthWrite:false,
    vertexShader:`
      #include <fog_pars_vertex>
      ${lighting}
      attribute vec4 flight;
      attribute vec3 phase;
      uniform float screenHeight;
      varying vec4 spray;
      varying float fine;
      void main(){
        float age=fract(seconds/flight.z+phase.x);
        float t=age*flight.z;
        float launch=seconds-t;
        float r=flight.w;
        float angle=phase.z;
        bool core=r<.5;
        float wave=.5+.5*sin(launch*1.65+3.*angle+.24*r);
        float phrase=.5+.5*cos(launch*.54);
        float pressure=.61+.27*wave+.1*cos(r*5.+launch*1.21);
        if(r>11.)pressure=.83+.103*sin(launch*1.9+angle*4.+r)+.058*phrase;
        if(r>9.5&&r<10.3)pressure=.715+.105*sin(launch*1.65)+.164*phrase;
        if(core)pressure=.774+.178*phrase+.048*sin(launch*1.97);
        #ifdef LAKE_JET
        pressure=.984+.016*sin(launch*1.28);
        #endif
        float strength=4.905*pressure*flight.z;
        strength*=.975+.025*sin(phase.y*41.);
        float y=t*(strength-4.905*t);
        vec2 scatter=vec2(sin(phase.y*87.31),cos(phase.y*42.17));
        float mist=smoothstep(.41,.94,age);
        vec2 xz=position.xz+t*(flight.xy+scatter*(.009+.042*age+mist*(core?.267:.143)));
        xz+=vec2(.038,-.014)*t*t;
        #ifdef LAKE_JET
        xz+=t*scatter*age*.88+vec2(-.037,.055)*t*t;
        #endif
        vec4 mvPosition=modelViewMatrix*vec4(xz.x,position.y+y,xz.y,1.);
        gl_Position=projectionMatrix*mvPosition;
        float width=(core?.115:.052)+.037*phase.y+.068*age+.17*mist;
        #ifdef LAKE_JET
        width=.49+.21*phase.y+.67*age+1.31*mist;
        #endif
        float pixels=width*.5*screenHeight*abs(projectionMatrix[1][1])/max(-mvPosition.z,.001);
        gl_PointSize=clamp(pixels,1.,max(1.,screenHeight*.024));
        float glint=.21*sin(phase.y*341.+t*11.);
        float high=clamp(y/10.,0.,1.);
        vec3 sun=mix(vec3(.57,.70,.75),vec3(.95,1.,1.),high)+glint;
        vec3 lamp=mix(showColour(r,angle)*1.62,vec3(.57,.79,1.),.065+.31*high)+glint*.44;
        float falling=step(pressure*.54,age);
        float alpha=step(-.07,y)*clamp(pixels,.29,1.)*mix(.83,.31,falling);
        #ifdef LAKE_JET
        alpha*=mix(.91,.27,age);
        #endif
        spray=vec4(mix(sun,lamp,night),alpha);
        fine=mix(.17,.015,falling);
        #include <fog_vertex>
      }`,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec4 spray;
      varying float fine;
      void main(){
        float d=length(gl_PointCoord-vec2(.5));
        if(d>.5||spray.a<=.001)discard;
        gl_FragColor=vec4(spray.rgb,spray.a*(1.-smoothstep(fine,.5,d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`
  })
  const jets=new THREE.Points(geometry,material)
  jets.renderOrder=3
  jets.onBeforeRender=renderer=>{material.uniforms.screenHeight.value=renderer.getRenderTarget()?.height??renderer.domElement.height}
  group.add(jets)
  if(lake)return group

  const surface=new THREE.Mesh(new THREE.CircleGeometry(15.975,128),new THREE.MeshStandardMaterial({
    name:'Fountain pool',color:0x4f7c86,roughness:.19
  }))
  surface.material.userData.noLampSpill=true
  surface.receiveShadow=true
  surface.rotation.x=-Math.PI/2;surface.position.y=.754
  group.add(surface)
  // Soft light scattered in spray just above the lit jets.
  const glints:number[]=[]
  for(const n of [8,36,75])for(let i=0;i<n;i++) {
    const a=i*Math.PI*2/n,r=n===8?1.8:n===36?9.8:15.98
    glints.push(r*Math.sin(a),n===75?.91:1.35,r*Math.cos(a))
  }
  const spots=new THREE.BufferGeometry()
  spots.setAttribute('position',new THREE.Float32BufferAttribute(glints,3))
  const bloom=new THREE.Points(spots,new THREE.ShaderMaterial({
    name:'Fountain show',uniforms:uniforms(),transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,
    vertexShader:`
      ${lighting}
      uniform float screenHeight;
      varying vec3 glow;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float r=length(position.xz);
        float a=atan(position.x,position.z);
        glow=showColour(r,a)*night*(r>14.?.17:.147);
        gl_Position=projectionMatrix*p;
        float pixels=(r>14.?1.64:3.73)*screenHeight*abs(projectionMatrix[1][1])/max(-p.z,.001);
        gl_PointSize=clamp(pixels,1.,max(1.,screenHeight*.148));
      }`,
    fragmentShader:`
      varying vec3 glow;
      void main(){
        float d=length(gl_PointCoord-.5);
        if(d>.5)discard;
        gl_FragColor=vec4(glow,pow(1.-d*2.,2.4));
      }`
  }))
  bloom.renderOrder=4
  bloom.onBeforeRender=renderer=>{bloom.material.uniforms.screenHeight.value=renderer.getRenderTarget()?.height??renderer.domElement.height}
  group.add(bloom)
  return group
}
