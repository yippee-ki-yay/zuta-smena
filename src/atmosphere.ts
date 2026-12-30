import * as T from 'three'
import type {Palette} from './materials'

// Far plane, rendered after opaque surfaces. Derive the direction per camera,
// including the rear-view mirror, without moving a large sphere around the city.
export class Atmosphere {
  private sky:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private dome=new T.Scene()
  private generator?:T.PMREMGenerator
  private convolved?:T.WebGLRenderTarget
  private condition=''
  private skyMap={value:null as T.DataTexture|null}
  private skyYaw={value:0}
  private nextMap={value:null as T.DataTexture|null}
  private nextYaw={value:0}
  private blend={value:0}
  private indirectBlend={value:0}
  private haze={value:new T.Color()}
  private period={value:0}
  private cover={value:0}
  private indirectCover={value:0}
  constructor(scene:T.Scene,palette:Palette){
    const mat=new T.ShaderMaterial({
      uniforms:{nextMap:this.nextMap,nextYaw:this.nextYaw,blend:this.blend,
        radiometry:{value:0},skyMap:this.skyMap,yaw:this.skyYaw,haze:this.haze,period:this.period,sunDir:palette.sunDir,wet:this.cover},
      depthWrite:false,depthTest:true,depthFunc:T.LessEqualDepth,
      vertexShader:`
        varying vec3 ray;
        void main(){
          vec2 k=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          ray=vec3((position.xy+projectionMatrix[2].xy)/k,-1.)*mat3(viewMatrix);
          gl_Position=vec4(position.xy,1.,1.);
        }
      `,
      fragmentShader:`
        uniform sampler2D skyMap,nextMap;
        uniform vec3 haze,sunDir;
        uniform float yaw,wet,period,nextYaw,blend;
        uniform float radiometry;
        varying vec3 ray;
        float h1(vec2 p){return fract(32452.23*sin(dot(p,vec2(12.217,13.467))));}
        vec3 skyColor(vec3 dir,sampler2D source,float rotation,float stage){
          float height=clamp(dir.y,0.,1.);
          float sun=clamp(dot(dir,sunDir),0.,1.);
          float u=fract((atan(dir.z,dir.x)+rotation)*.15915494+.5);
          float v=asin(clamp(height,0.,.99999))*.31830989+.5;
          vec3 raw=texture2D(source,vec2(u,v)).rgb;
          // The resolved disc is represented by the shadow-casting light.
          // Exclude it from diffuse convolution and the indirect specular lobe.
          raw=min(raw,vec3(mix(29.,2.7,radiometry)));
          if(stage>1.5)raw=min(raw,vec3(1.2));
          vec3 col;
          if(stage<.5){
            vec3 blue=mix(vec3(.325,.61,1.08),vec3(.067,.253,.62),smoothstep(0.,.6,height));
            vec3 sky=raw*vec3(.87,1.19,1.72);
            float clouds=smoothstep(.19,.47,raw.r)*.62;
            col=mix(blue,sky,.2+clouds)+vec3(1.,.76,.42)*pow(sun,35.)*.21;
            col+=vec3(1.,.87,.52)*smoothstep(.99994,.99999,sun)*21.*(1.-radiometry);
          }else if(stage<1.5){
            vec3 amber=mix(vec3(1.27,.58,.265),vec3(.292,.454,.57),smoothstep(.015,.28,height));
            // Thin bands of sunlit cloud retain the warmer horizon, while
            // most of the skylight falls on buildings from the cooler zenith.
            col=raw*vec3(.73,.60,.535)+amber*.62;
            col+=vec3(.393,.22,.058)*exp(-18.*abs(height-.064));
            col+=vec3(1.,.52,.18)*pow(sun,32.)*1.45;
          }else{
            vec2 px=dir.xz/(height+.07)*136.;
            float star=step(.987,h1(floor(px)))*(1.-smoothstep(0.,.19,distance(fract(px),vec2(.5))));
            float m=sun;
            float moon=smoothstep(.99972,.99984,m);
            vec3 air=mix(vec3(.022,.037,.06),vec3(.0015,.0047,.017),smoothstep(.015,.58,height));
            float layer=smoothstep(.05,.5,raw.r)*.54+.21;
            float district=.43+.23*cos(5.*atan(dir.z,dir.x)-.7)+.17*sin(9.*atan(dir.z,dir.x));
            vec3 city=vec3(.074,.038,.019)*exp(-8.5*height)*(district+.4*wet);
            col=air+city+raw*vec3(.021,.033,.061)*layer+star*smoothstep(.17,.46,height)*.21;
            col+=(moon*2.8+pow(max(0.,m),240.)*.16)*vec3(.83,.94,1.);
          }
          if(wet>.01){
            vec3 grey=vec3(dot(raw,vec3(.26,.62,.12))*.49+.055)*vec3(.83,.93,1.06);
            if(stage>1.5)grey*=.11;
            col=mix(col,grey,.89*wet);
          }
          float glow=stage>1.5?.94:stage>.5?.84:1.;
          col=mix(haze,col,smoothstep(-.016,.094+wet*.09,height)*glow);
          if(radiometry>.5){
            vec3 bounce=stage>1.5?vec3(.022,.017,.016):stage>.5?vec3(.085,.073,.060):vec3(.114,.108,.099);
            vec3 skylight=col;
            if(stage>.5&&stage<1.5)skylight=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.38)*vec3(.766,.831,.899);
            if(stage<.5)skylight=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.53)*vec3(.93,.854,.801);
            col=mix(bounce*(1.-.4*wet),skylight,smoothstep(-.23,.047,dir.y));
          }
          return col;
        }
        void main(){
          vec3 dir=normalize(ray);
          vec3 col=skyColor(dir,skyMap,yaw,period);
          if(blend>0.){
            col=mix(col,skyColor(dir,nextMap,nextYaw,mod(period+1.,3.)),blend);
          }
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    })
    // Use identical cloud orientation, horizon and weather for the visible
    // sky and image lighting. A separate unlit dome can be convolved without
    // capturing actors, shadows, the post-process buffers or direct sun twice.
    const skyLight=mat.clone()
    skyLight.uniforms={...mat.uniforms,wet:this.indirectCover,blend:this.indirectBlend,radiometry:{value:1}}
    skyLight.depthTest=false
    const radiant=new T.Mesh(new T.PlaneGeometry(2,2),skyLight)
    radiant.frustumCulled=false
    this.dome.add(radiant)
    this.sky=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    this.sky.frustumCulled=false;this.sky.renderOrder=800;this.sky.visible=false
    this.sky.name='Sky above Belgrade';scene.add(this.sky)
  }
  transition(map:T.DataTexture|undefined,rotation:number,blend:number){
    this.nextMap.value=map??this.skyMap.value
    this.nextYaw.value=rotation
    this.blend.value=blend
  }
  overcast(cover:number){this.cover.value=cover}
  environment(renderer:T.WebGLRenderer){
    const src=this.skyMap.value
    if(!src)return null
    // The visible sky, fog, direct lights and local probe change continuously.
    // Space out the much more expensive hemispherical convolution.
    const level=Math.round(this.cover.value*8),step=Math.round(this.blend.value*8)
    const key=[src.uuid,this.period.value,level,step].join('-')
    if(!this.convolved||this.condition!==key){
      this.indirectCover.value=level/8
      this.indirectBlend.value=step/8
      this.generator??=new T.PMREMGenerator(renderer)
      this.convolved?.dispose()
      this.convolved=this.generator.fromScene(this.dome,0,.1,2,{size:256})
      this.condition=key
      this.convolved.texture.name='Belgrade · filtered HDR sky'
    }
    return this.convolved.texture
  }
  // Losing the context already destroyed the filtered sky and scratch
  // buffers. Disposing their old WebGL handles in the new context fails.
  contextRestored(){
    this.convolved=undefined
    this.generator=undefined
    this.condition=''
  }
  update(map:T.DataTexture|undefined,k:number,rotation:number,haze:T.Color){
    this.period.value=k
    this.haze.value=haze;this.skyYaw.value=rotation
    this.sky.visible=!!map;this.skyMap.value=map??null
  }
}
