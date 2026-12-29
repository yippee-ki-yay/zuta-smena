// The passes below operate on linear radiance. Only the presentation pass
// applies display tone mapping and the sRGB transfer function.
export const triangle=`
  varying vec2 st;
  void main(){
    st=position.xy*.5+.5;
    gl_Position=vec4(position.xy,0.,1.);
  }
`

const sampling=`
  varying vec2 st;
  uniform vec2 texel;
  uniform highp sampler2D motionTex;
  uniform highp sampler2D lightTex;
  float filmLuma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
  float noise(vec2 pixel){
    return fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))));
  }
`

// Depth-aware obscurance plus a short, directional screen-space ray
// towards the sun. It fills the gap between casters and the shadow map's
// receiver bias without tracing another copy of the city.
export const contacts=sampling+`
  uniform highp sampler2D faces;
  uniform vec3 sunVS;
  uniform vec2 focal,jitter;
  uniform float phase,strength;
  vec3 getNormal(vec2 f){
    vec2 xy=f*2.-1.;
    vec3 n=vec3(xy,1.-dot(abs(xy),vec2(1.)));
    n.xy+=mix(vec2(1.),vec2(-1.),step(0.,n.xy))*max(-n.z,0.);
    return normalize(n);
  }
  vec3 point(vec2 q,float z){return z*vec3((q-jitter-.5)/focal,-1.);}
  void main(){
    vec2 uv=(floor(st/texel)+.5)*texel;
    float z=texture2D(motionTex,uv).a;
    vec4 mat=texture2D(faces,uv);
    float fade=1.-smoothstep(39.,95.,z);
    #ifdef BARE
    fade=0.;
    #endif
    if(z<=.02||mat.a<.01||fade<=0.){
      gl_FragColor=vec4(1.,abs(z),0.,0.);
      return;
    }
    vec3 n=getNormal(mat.rg);
    vec3 p=point(uv,z);
    float radius=clamp(.129*z,.069,2.12);
    float bias=max(.0007,z*.00074);
    float extent=max(2.,min(60.,focal.y/texel.y*radius/z));
    float sequence=fract(noise(gl_FragCoord.xy)+phase);
    float angle=sequence*6.2831853;
    vec2 stepDir=vec2(cos(angle),sin(angle));
    const mat2 turn=mat2(-.7373689,.6754903,-.6754903,-.7373689);
    float ao=0.;
    for(int i=0;i<AO_TAPS;i++){
      float f=(float(i)+.53)/float(AO_TAPS);
      vec2 sampleAt=clamp(uv+floor(stepDir*(1.3+extent*f*f)+.5)*texel,.5*texel,1.-.5*texel);
      float hit=texture2D(motionTex,sampleAt).a;
      vec3 d=point(sampleAt,hit)-p;
      float len2=dot(d,d);
      float cone=max(0.,(dot(n,d)-bias)*inversesqrt(.0000004+len2)-.055);
      float falloff=max(0.,1.-len2/(radius*radius));
      ao+=cone*falloff*falloff;
      stepDir=turn*stepDir;
    }
    float sunOnFace=max(0.,dot(sunVS,n));
    float contact=0.;
    if(sunOnFace>.03&&strength>.01&&z<60.){
      float reach=clamp(z*.042,.034,.45);
      for(int j=0;j<SUN_TAPS;j++){
        float t=(float(j)+.52+sequence*.44)/float(SUN_TAPS);
        vec3 q=p+sunVS*(reach*t)+n*bias*1.6;
        vec2 proj=jitter+.5-focal*q.xy/q.z;
        if(any(greaterThan(abs(proj-.5),vec2(.5))))break;
        float d=-q.z-texture2D(motionTex,proj).a;
        float thick=reach*(.18+.10*t);
        float occ=smoothstep(bias,bias*3.,d)*(1.-smoothstep(thick,thick*1.4,d));
        contact=max(contact,occ*(1.-.66*t*t));
      }
    }
    float occlusion=min(.71,ao*(2.69/float(AO_TAPS)))*mat.a;
    float shadow=contact*strength*min(1.,sunOnFace*2.)*.31;
    float visibility=1.-min(.68,occlusion+shadow)*fade;
    gl_FragColor=vec4(visibility,z,0.,0.);
  }
`

// Bound reprojected history to the current 3x3 colour distribution. Work
// in a compressed luma/chroma space, so a one-pixel headlamp can't dominate
// the average for several frames as traffic passes in front of a building.
export const temporal=sampling+`
  uniform highp sampler2D oldFrame;
  uniform highp sampler2D indirect;
  uniform vec2 aoSize,sampleOffset;
  uniform float trust;
  vec3 encode(vec3 c){
    float y=dot(c,vec3(.25,.5,.25));
    return vec3(y,(c.r-c.b)*.5,c.g-y)/(1.+y);
  }
  vec3 decode(vec3 v){
    float rb=v.x-v.z;
    return max(vec3(0.),vec3(rb+v.y,v.x+v.z,rb-v.y))/max(.001,1.-v.x);
  }
  vec3 visibility(vec2 uv,float depth){
    #ifdef BARE
    return vec3(1.,0.,0.);
    #else
    if(depth<=0.)return vec3(1.,0.,0.);
    // Bilateral reconstruction prevents shadows leaking from a dashboard
    // edge onto the asphalt, or a pole onto the bright sky behind it.
    vec2 p=uv*aoSize-.5;
    vec2 f=fract(p);
    vec2 b=(floor(p)+.5)/aoSize;
    vec3 sum=vec3(.0025,0.,0.);
    float weights=.0025;
    for(int j=0;j<4;j++){
      vec2 off=vec2(j%2,j/2);
      vec4 a=texture2D(indirect,b+off/aoSize);
      vec2 w=mix(1.-f,f,off);
      float e=(a.g-depth)/max(.007,depth*.025);
      float weight=w.x*w.y/(1.+e*e);
      weights+=weight;
      sum+=a.rba*weight;
    }
    return sum/weights;
    #endif
  }
  vec4 history(vec2 uv){
    // Five bilinear taps approximate a separable cubic reconstruction.
    // The centre tap also carries the depth for disocclusion rejection.
    #ifdef CUBIC_HISTORY
      vec2 b=(floor(uv/texel-.5)+.5)*texel;
      vec2 f=(uv-b)/texel;
      vec2 w0=f*(-.5+f*(1.-.5*f));
      vec2 w1=1.+f*f*(-2.5+1.5*f);
      vec2 w2=f*(.5+f*(2.-1.5*f));
      vec2 w3=f*f*(-.5+.5*f);
      vec2 w=w1+w2;
      vec2 c=b+texel*w2/w;
      vec4 h=texture2D(oldFrame,c);
      vec3 acc=h.rgb*(w.x*w.y);
      acc+=texture2D(oldFrame,vec2(b.x-texel.x,c.y)).rgb*(w0.x*w.y);
      acc+=texture2D(oldFrame,vec2(b.x+texel.x*2.,c.y)).rgb*(w3.x*w.y);
      acc+=texture2D(oldFrame,vec2(c.x,b.y-texel.y)).rgb*(w0.y*w.x);
      acc+=texture2D(oldFrame,vec2(c.x,b.y+texel.y*2.)).rgb*(w3.y*w.x);
      return vec4(max(acc/(w.x+w.y-w.x*w.y),vec3(0.)),h.a);
    #else
      return texture2D(oldFrame,uv);
    #endif
  }
  vec3 sampleFrame(vec2 uv,vec4 light){
    return encode(clamp(texture2D(lightTex,uv).rgb,0.,128.)*light.a+light.rgb);
  }
  void main(){
    vec4 mv=texture2D(motionTex,st);
    float depth=abs(mv.a);
    vec2 oldUV=st-mv.xy;
    vec3 veil=visibility(st,mv.a);
    vec4 light=vec4(veil.g*vec3(1.,.537,.275)+veil.b*vec3(1.,.831,.632),veil.r);
    vec3 centre=sampleFrame(st,light);
    if(trust<.01||mv.z<.001||any(greaterThan(abs(oldUV-.5),vec2(.5)))){
      gl_FragColor=vec4(decode(centre),depth);
      return;
    }
    vec4 prev=history(oldUV);
    float deltaZ=abs(prev.a-mv.z)/max(.0017,mv.z);
    float speed=length(mv.xy/texel);
    // A subpixel silhouette legitimately samples either side of a large
    // depth jump. Keep those coverage samples while the camera is still.
    float stationary=1.-smoothstep(.045,1.35,speed);
    float confidence=(1.-(1.-stationary*.986)*smoothstep(.016,.068,deltaZ))*trust;
    vec3 prior=encode(max(vec3(0.),prev.rgb));
    vec3 lo=centre,hi=centre,m1=centre,m2=centre*centre;
    float w0=exp2(-4.42*dot(sampleOffset,sampleOffset));
    vec3 reconstructed=centre*w0;
    for(int i=-1;i<=1;i++){
      for(int j=-1;j<=1;j++){
        if(i==0&&j==0)continue;
        vec2 offset=vec2(i,j);
        vec3 v=sampleFrame(st+offset*texel,light);
        vec2 d=offset-sampleOffset;
        float w=exp2(-4.42*dot(d,d));
        reconstructed+=w*v;w0+=w;
        lo=min(lo,v);hi=max(hi,v);
        m1+=v;m2+=v*v;
      }
    }
    vec3 mean=m1*(1./9.);
    vec3 sigma=sqrt(max(vec3(0.),m2*(1./9.)-mean*mean));
    centre=mix(centre,reconstructed/w0,.81-.49*stationary);
    float changing=smoothstep(.08,5.,speed);
    float spread=mix(2.15,1.17,changing);
    vec3 extent=spread*sigma+vec3(.002,.0015,.0015);
    lo=max(lo-.002,mean-extent);
    hi=min(hi+.002,mean+extent);
    // Clip towards the neighbourhood centre along the original colour ray.
    vec3 pivot=(lo+hi)*.5;
    vec3 diff=prior-pivot;
    vec3 ratio=abs(diff)/max((hi-lo)*.5,vec3(.0001));
    float scale=max(1.,max(ratio.x,max(ratio.y,ratio.z)));
    vec3 bounded=pivot+diff/scale;
    float reactive=smoothstep(.045,.29,abs(prior.x-centre.x));
    float weight=mix(.927,.748,changing)*confidence*(1.-(.49-.45*stationary)*reactive);
    if(mv.a<0.)weight=min(weight,.81+.08*stationary);
    gl_FragColor=vec4(decode(mix(centre,bounded,weight)),depth);
  }
`


// Successively downsample glare in HDR. Soft knee in scene units; the
// dim dashboard glass is kept well below the extraction threshold.
export const glare=`
  varying vec2 st;
  uniform highp sampler2D source;
  uniform vec2 radius;
  uniform float cutoff;
  vec3 extractLight(vec2 uv){
    vec3 c=max(vec3(0.),texture2D(source,uv).rgb);
    if(cutoff<=0.)return c;
    float peak=max(max(c.r,c.g),c.b);
    float knee=cutoff*.46;
    float soft=clamp(peak-cutoff+knee,0.,2.*knee);
    float response=max(soft*soft/(4.*knee+.0001),peak-cutoff);
    return min(response,9.)*c/max(peak,.0001);
  }
  void main(){
    vec2 off=radius;
    vec3 light=extractLight(st+off)+extractLight(st-off);
    light+=extractLight(st+vec2(off.x,-off.y))+extractLight(st+vec2(-off.x,off.y));
    gl_FragColor=vec4(light*.25,1.);
  }
`

export const presentation=sampling+`
  uniform highp sampler2D glare0,glare1,glare2,glare3;
  uniform float bloomPower,shutter,sharpness,night,wet;
  vec3 shutterSample(vec3 center,vec4 motion){
    vec2 speed=motion.xy/texel;
    float px=length(speed)*shutter;
    if(shutter<.0001||px<.72||motion.a<0.)return center;
    float span=min(px,16.);
    vec2 velocity=normalize(speed)*texel*span;
    float dither=noise(gl_FragCoord.xy)-.5;
    float weight=1.;
    vec3 sum=center;
    float tolerance=max(.012,motion.a*.06);
    for(int i=0;i<BLUR_SAMPLES;i++){
      float u=(float(i)+.5+.55*dither)/float(BLUR_SAMPLES)-.5;
      vec2 at=st+velocity*u;
      vec4 c=texture2D(lightTex,at);
      float z=abs(c.a-motion.a)/tolerance;
      // Never drag a bright background through the driver, dials or cab.
      float w=(1.-smoothstep(.44,1.45,z))*(1.-u*u*1.72);
      sum+=c.rgb*w;
      weight+=w;
    }
    return mix(center,sum/weight,smoothstep(.72,1.94,px));
  }
  vec3 contrast(vec3 c){
    // Very modest local contrast recovery after temporal reconstruction.
    // Bound the correction relative to the pixel to avoid light outlines.
    vec3 sum=texture2D(lightTex,st+vec2(0.,texel.y)).rgb+texture2D(lightTex,st-vec2(0.,texel.y)).rgb;
    sum+=texture2D(lightTex,st+vec2(texel.x,0.)).rgb+texture2D(lightTex,st-vec2(texel.x,0.)).rgb;
    vec3 diff=c-sum*.25;
    vec3 lim=.21*c+.004;
    return max(vec3(0.),c+clamp(diff*sharpness,-lim,lim));
  }
  vec3 halo(sampler2D t){
    vec2 px=1./vec2(textureSize(t,0));
    vec3 a=texture2D(t,st+vec2(px.x,0.)).rgb+texture2D(t,st-vec2(px.x,0.)).rgb;
    return (a+texture2D(t,st+vec2(0.,px.y)).rgb+texture2D(t,st-vec2(0.,px.y)).rgb)*.25;
  }
  void main(){
    vec4 velocity=texture2D(motionTex,st);
    vec3 base=texture2D(lightTex,st).rgb;
    vec3 c=shutterSample(contrast(base),velocity);
    if(velocity.a>=0.){
      vec3 lens=halo(glare0)*.345+halo(glare1)*.276+halo(glare2)*.221+halo(glare3)*.158;
      // The small horizontal wing of a practical light is separate
      // from broad optical scatter. It only catches bright highlights.
      vec2 dx=vec2(2.85/float(textureSize(glare1,0).x),0.);
      vec3 fringe=(texture2D(glare1,st+dx).rgb+texture2D(glare1,st-dx).rgb)*.5;
      c+=(lens+fringe*(.084+.13*night))*bloomPower;
      vec2 p=(st-.5)*2.;
      float radius2=dot(p,p);
      c*=1.-.061*radius2-.011*radius2*radius2;
      // Keep the black surround of the dials and screen readable.
      float outside=smoothstep(1.5,4.6,velocity.a);
      float dusk=smoothstep(.02,.13,night)*(1.-smoothstep(.19,.64,night));
      float toe=(1.-smoothstep(.035,.46,filmLuma(c)))*outside;
      c*=1.-toe*(.052+.098*dusk-.032*night);
      gl_FragColor=vec4(max(c,vec3(0.)),1.);
      #include <tonemapping_fragment>
      float l=filmLuma(gl_FragColor.rgb);
      float saturation=1.-outside*(.063+.087*dusk+.037*wet);
      vec3 graded=mix(vec3(l),gl_FragColor.rgb,saturation);
      vec3 low=mix(vec3(.91,.985,1.073),vec3(.979,1.013,1.009),night);
      vec3 high=vec3(1.027,1.,.951);
      vec3 stock=mix(low,high,smoothstep(.036,.77,l));
      graded*=mix(vec3(1.),stock,.24+.76*outside);
      // Slight film base on near blacks. Preserve true instrument blacks.
      graded+=vec3(.00142,.00176,.00196)*(1.-l)*outside;
      gl_FragColor.rgb=clamp(graded,0.,1.);
    }else{
      gl_FragColor=vec4(c,1.);
    }
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)/255.;
  }
`
