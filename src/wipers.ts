import * as T from 'three'
import {yugo,type Shape,type Sweep} from './cars/shape'

// The wiper axes live on the rake of each window. The rubber follows the
// curved glass, so preserve each vertex's clearance from the glass as it moves.
class Blade {
  private initial:T.BufferAttribute
  private normals:T.BufferAttribute
  private rotation=new T.Quaternion()
  private axis:T.Vector3
  private hand:number
  private normal=new T.Vector3()
  constructor(private mesh:T.Mesh,private path:Path){
    this.initial=mesh.geometry.getAttribute('position').clone() as T.BufferAttribute
    this.normals=mesh.geometry.getAttribute('normal').clone() as T.BufferAttribute
    mesh.userData.motionVertices=true
    this.axis=new T.Vector3(0,path.ny,path.nz)
    // Seen from outside a stroke turns one way at the front and the other behind.
    this.hand=path.nz*path.ay-path.ny*path.az
    mesh.frustumCulled=false
  }
  /** `stroke` runs from 0 at rest to 1 at the far end. */
  set(stroke:number){
    const {ay,az,ny,nz,height,turn}=this.path,angle=stroke*turn
    const c=Math.cos(angle),t=Math.sin(angle)*this.hand
    const origin=this.mesh.position
    const start=this.initial,attr=this.mesh.geometry.getAttribute('position')
    const normals=this.mesh.geometry.getAttribute('normal')
    const k=this.normal
    this.rotation.setFromAxisAngle(this.axis,angle)
    for(let i=0;i<start.count;i++){
      const x=start.getX(i),y=start.getY(i),z=start.getZ(i)
      const v=ay*y+az*z
      const u=x*c-v*t,w=v*c+x*t
      const deflection=height(origin.x+u,w)-height(origin.x+x,v)
      k.set(x,y,z).applyQuaternion(this.rotation)
      attr.setXYZ(i,k.x,k.y+ny*deflection,k.z+nz*deflection)
      k.fromBufferAttribute(this.normals,i).applyQuaternion(this.rotation)
      normals.setXYZ(i,k.x,k.y,k.z)
    }
    attr.needsUpdate=true
    normals.needsUpdate=true
  }
}
/** Up the glass and out of it, the height of the pane over its plane, and what the rubber clears. */
interface Path{
  ay:number;az:number;ny:number;nz:number
  height(x:number,v:number):number
  turn:number;near:number;far:number;beside:number
}
const bowed=(bow:number)=>(x:number,v:number)=>-bow*(x/Math.max(.54,.72-v*.16))**2
const zastava=[false,false,true].map((back):Path=>{
  const ay=back?.756:.708,ny=Math.sqrt(1-ay*ay)
  return {ay,az:back?-ny:ny,ny,nz:back?ay:-ay,height:bowed(back?.041:.061),
    turn:back?2.18:1.549,near:.093,far:back?.55:.421,beside:.088}
})
const pathOf=(s:Sweep):Path=>({ay:s.along[1],az:s.along[2],ny:s.normal[1],nz:s.normal[2],
  height:(x,v)=>{
    const [a,b,c,d,e,f]=s.fit,q=x*x
    return a+v*(b+c*v)+q*(d+e*v+f*q)
  },turn:s.turn,near:s.reach[0],far:s.reach[1],beside:.107})

const sweep=1.54
function drops(anchors:T.Vector3[],paths:Path[],sash:{value:number},door:boolean,own:boolean){
  const slide=own?'vPane.x>9.5&&vPane.x<11.&&vPane.y<sash':'p.z>.303&&p.y>sash'
  const mat=new T.ShaderMaterial({
    uniforms:{
      cycle:{value:0},previous:{value:5},time:{value:0},pivot:{value:anchors},sash,
      light:{value:1},spray:{value:0},speed:{value:0},sideDoor:{value:+door},
      glass:{value:paths.map(a=>new T.Vector2(a.ay,a.az))},arc:{value:paths.map(a=>new T.Vector4(a.near,a.far,a.turn,a.beside))},
      skyLight:{value:null as T.Texture|null},layoutSky:{value:new T.Vector3()},
      solar:{value:new T.Vector3()},irradiance:{value:new T.Color()}
    },
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec3 p,n,eye,upward,across,glassN;
      varying vec2 vPane;
      void main(){
        p=position;n=normal;vPane=uv;
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        vec3 along=abs(n.x)>.66?vec3(0.,0.,1.):vec3(1.,0.,0.);
        vec3 vertical=normalize(cross(n,along));
        upward=mat3(modelMatrix)*(vertical*sign(vertical.y));
        across=mat3(modelMatrix)*along;
        glassN=mat3(modelMatrix)*n;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 p,n,eye,upward,across,glassN;
      varying vec2 vPane;
      uniform vec2 glass[3];
      uniform vec4 arc[3];
      uniform vec3 pivot[3],solar,irradiance,layoutSky;
      uniform sampler2D skyLight;
      uniform float cycle,previous,time,light,spray,speed,sideDoor,sash;
      #define ENVMAP_TYPE_CUBE_UV
      #define CUBEUV_MAX_MIP layoutSky.z
      #define CUBEUV_TEXEL_WIDTH layoutSky.x
      #define CUBEUV_TEXEL_HEIGHT layoutSky.y
      #include <cube_uv_reflection_fragment>
      vec3 seed(vec2 cell){
        vec3 v=fract(vec3(cell.xyx)*vec3(.1847,.15077,.13121));
        v+=dot(v,v.yzx+33.33);
        return fract((v.xxy+v.yzz)*v.zyx);
      }
      float clearAge(vec3 delta,float s,vec2 up,vec4 arc){
        vec2 a=vec2(s*delta.x,dot(delta.yz,up));
        float r=length(a);
        if(r<arc.x||r>arc.y)return 2.;
        float q=(atan(a.y,a.x)-asin(min(.99,arc.w/r)))/arc.z;
        if(q<-.04||q>1.01)return 2.;
        float peak=acos(clamp(1.-2.*q,-1.,1.))*.159154943;
        // During the pause between sweeps, keep ageing the same cleared arc.
        float outTime=peak*1.54,backTime=1.54-outTime;
        float pass=cycle>=backTime?cycle-backTime:
          cycle>=outTime?cycle-outTime:cycle+previous-backTime;
        return pass*.77;
      }
      // XY is the slope of the spherical cap, Z its area coverage and W
      // the attenuated rim. Separate clocks make neighbouring beads age
      // independently. Small drops cling until larger drops run through.
      vec4 beads(vec2 uv,float size,float age){
        vec2 g=uv*size;
        vec3 r=seed(floor(g));
        float tick=fract(time*(.15+.28*r.z)+r.x*13.2);
        float visible=smoothstep(0.,.115,tick)*(1.-smoothstep(.76,1.,tick));
        float fill=smoothstep(.021,.43,age-r.z*1.23)*visible;
        vec2 a=fract(g)-.5-(r.xy-.5)*.515;
        a.y+=.159*(tick-.5)*r.y;
        a.y/=1.+.52*r.z;
        float radius=(.047+.119*r.y*r.y)*(.68+.35*visible);
        float d=length(a);
        float edge=clamp(.64*fwidth(d),.013,.18);
        float rim=1.-smoothstep(0.,edge,abs(d-radius));
        float alpha=1.-smoothstep(radius-edge,radius+edge,d);
        return vec4(a/max(d,radius),alpha*fill,rim*fill);
      }
      // Long, irregular runnels on unswept glass, moving down under
      // gravity or diagonally towards the rear on the side windows.
      vec4 runnels(vec2 uv,float age,float wind){
        vec2 g=vec2((uv.x+wind*uv.y)*27.,uv.y*4.3);
        g.y+=seed(vec2(floor(g.x),2.)).r;
        vec3 r=seed(floor(g));
        vec2 q=fract(g)-.5;
        float t=fract(time*(.092+.33*r.y)+r.x*27.);
        float growing=smoothstep(.02,.22,t)*(1.-smoothstep(.68,1.,t));
        float fill=smoothstep(.37,1.44,age)*growing*smoothstep(.44,.96,r.z);
        float tip=.195-.614*t*t;
        float y=q.y-tip;
        float wiggle=.058*sin(g.y*12.+21.*r.y)+.018*cos(g.y*36.+42.*r.z);
        float x=q.x-(r.x-.5)*.55-wiggle;
        float width=.016+.034*r.z;
        float trail=smoothstep(-.009,.014,y)*(1.-smoothstep(.07,.299+.243*r.x,y));
        float edge=max(.009,.54*fwidth(x));
        float streak=1.-smoothstep(width-edge,width+edge,abs(x));
        float head=length(vec2(x,y*5.13))*.6;
        float bead=1.-smoothstep(width-edge,width+edge,head);
        float amount=max(streak*trail*.59,bead)*fill;
        return vec4(clamp(vec2(x,y*3.)/width,vec2(-1.),vec2(1.)),amount,amount*.49);
      }
      void main(){
        if(sideDoor>.5&&${slide})discard;
        float age=2.,wind=0.;
        vec2 pane;
        if(abs(n.x)>.66){
          pane=p.zy;
          #ifdef DRIVER_WINDOW
            if(vDriverPane.y>0.)pane.y+=driverTravel;
          #endif
          wind=speed*.67;
        }else if(p.z<.6){
          age=min(clearAge(p-pivot[0],-1.,glass[0],arc[0]),clearAge(p-pivot[1],-1.,glass[1],arc[1]));
          pane=vec2(p.x,dot(p.yz,glass[0]));
        }else{
          age=clearAge(p-pivot[2],1.,glass[2],arc[2]);
          pane=vec2(p.x,dot(p.yz,glass[2]));
        }
        vec4 drop=beads(pane,71.,age);
        vec4 fine=beads(pane+1.7,138.,age);
        fine.zw*=.41;
        if(fine.z>drop.z)drop=fine;
        vec4 trail=runnels(pane,age,wind);
        if(trail.z>drop.z)drop=trail;
        if(drop.z<.013)discard;
        vec3 N=normalize(glassN);
        vec3 V=normalize(eye);
        vec2 slope=drop.xy*.867;
        vec3 D=normalize(N*sqrt(max(.011,1.-dot(slope,slope)))+slope.x*across+slope.y*upward);
        float nv=abs(dot(D,V));
        float fresnel=.0204+.9796*pow(1.-min(1.,nv),5.);
        vec3 ray=reflect(-V,D);
        if(dot(V,N)<0.){
          vec3 exitRay=refract(-V,-D,1.333);
          if(dot(exitRay,exitRay)>.01)ray=exitRay;
        }
        vec3 sky=vec3(.224,.314,.405)*light;
        if(layoutSky.z>0.)sky=textureCubeUV(skyLight,ray,.168).rgb;
        float direct=pow(clamp(dot(ray,solar),0.,1.),86.);
        vec3 tint=sky*(.59+.63*fresnel)+irradiance*direct*.74;
        tint+=vec3(.043,.066,.091)*(.37+.63*light);
        float alpha=drop.z*(.21+.38*fresnel)+.24*drop.w;
        gl_FragColor=vec4(tint,min(.75,alpha*spray));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  mat.forceSinglePass=true
  let sun:T.DirectionalLight|undefined
  mat.onBeforeRender=(_,scene)=>{
    const u=mat.uniforms
    sun??=scene.children.find(o=>o instanceof T.DirectionalLight) as T.DirectionalLight|undefined
    if(sun){
      u.solar.value.subVectors(sun.position,sun.target.position).normalize()
      u.irradiance.value.copy(sun.color).multiplyScalar(sun.intensity)
    }
    const env=scene.environment
    if(env&&env.mapping===T.CubeUVReflectionMapping){
      const {width,height}=env.image as {width:number,height:number}
      u.skyLight.value=env
      u.layoutSky.value.set(1/width,1/height,Math.log2(height)-2)
    }else{
      u.skyLight.value=null
      u.layoutSky.value.set(0,0,0)
    }
  }
  return mat
}

export class RainGlass {
  private blades:Blade[]
  private deposits:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]
  private cycle=0
  private previous=5
  get phase(){return this.cycle}
  private time=0
  private level=0
  constructor(glass:T.Mesh,window:T.Mesh,arms:T.Mesh[],sash:{value:number},shape:Shape=yugo){
    const own=shape!==yugo,paths=own?shape.wipers.map(pathOf):[...zastava]
    this.blades=arms.map((m,i)=>new Blade(m,paths[i]))
    const anchors=arms.map(m=>m.position.clone())
    if(arms.length<3){
      // A boot has no wiper on the glass above it. The drops still run down that pane.
      const [,y0,z0]=shape.backBase,[,y1,z1]=shape.backTop,l=Math.hypot(y1-y0,z1-z0)
      paths.push({...paths[0],ay:(y1-y0)/l,az:(z1-z0)/l,near:1,far:0})
      anchors.push(new T.Vector3())
    }
    this.deposits=[glass,window].map((pane,i)=>{
      const layer=new T.Mesh(pane.geometry,drops(anchors,paths,sash,!!i,own))
      layer.name='Raindrops'
      layer.renderOrder=9
      layer.visible=false
      pane.add(layer)
      return layer
    })
  }
  update(dt:number,rain:number,night:boolean,rate:number,cockpit:boolean){
    if(!rain&&!this.level&&!this.cycle)return
    this.time+=dt
    const target=Math.sqrt(rain)
    this.level=T.MathUtils.damp(this.level,target,target>this.level?2.3:.81,dt)
    if(!rain&&this.level<.003)this.level=0
    // The motor sweeps at a steady speed. Light rain simply leaves a longer
    // interval at the bottom. Finish the current stroke on entering a tunnel.
    const wiping=rain>.078
    const moving=this.cycle>0&&this.cycle<sweep
    if(wiping||this.cycle>0){
      this.cycle+=dt*(.93+Math.min(1,rate*.018))
      const interval=sweep+.175+3.62*(1-rain)**2
      if(this.cycle>=sweep&&!wiping){
        this.previous=5
        this.cycle=0
      }else if(this.cycle>=interval){
        this.previous=this.cycle
        this.cycle=0
      }
    }
    if(moving||this.cycle>0&&this.cycle<sweep){
      const k=.5-.5*Math.cos(Math.PI*2*Math.min(this.cycle/sweep,1))
      for(const blade of this.blades)blade.set(k)
    }
    for(const layer of this.deposits){
      const u=layer.material.uniforms
      u.time.value=this.time
      u.cycle.value=this.cycle
      u.previous.value=this.previous
      u.speed.value=Math.min(1,rate/23)
      u.light.value=night?.58:.98
      u.spray.value=this.level*(cockpit?.86:.69)
      layer.visible=this.level>0
    }
  }
  dispose(){
    for(const layer of this.deposits){layer.removeFromParent();layer.material.dispose()}
  }
}
