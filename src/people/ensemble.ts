import * as T from 'three'
import { clamp, random, type XYZ } from '../geo'
import { riderPose,type Ride } from './rider'
import { InstanceBounds } from '../render/instance-bounds'
import { DeliveryGear } from './delivery-gear'
import { Bone, Fabric, bodyMesh } from './model'
import {outfitSurfaces,shadeOutfit} from './surfaces'

const twoPi=Math.PI*2
const smooth=(a:number,b:number,v:number)=>{
  const t=clamp((v-a)/(b-a))
  return t*t*(3-2*t)
}
const capacity=176
const paletteStart=Bone.Count*6 // Current and previous pose, three texels per joint.
const width=paletteStart+Fabric.Count
type Motion={id:number;frame:number;bones:Float32Array}

export interface Look {
  seed:number; female:boolean; scale:number; width:number; stride:number; phone:boolean
  colors:Float32Array
}
export interface Figure extends XYZ {
  delivery?:Ride
  shopLight?:number
  appearance:Look
  heading:number; phase:number; pace:number; headTurn:number; alarm:number
  lean:number; slope:number
}
const skinTones=[0xb97450,0xe4a47e,0xe1aa83,0xdd9972,0xdca883,0xcf8866,0xf0bb95,0xc58b65,0xb57554,0xe3b592,0x925434,0xd49c7b]
const tops=[0xf2eee6,0xded8c4,0x3c4659,0x232934,0x171b20,0x607483,0x9fa98b,0xedebe9,0x376d91,0xe6e0d9,0xc59f74,0x726457,0x1e3c52,0x292b2b,0x2c3033,0x813c39,0x8d9eac,0x596451,0x185359,0x974032,0xcd9b53,0x632d42,0xeee6db,0x19516a,0x507374,0xa7a6a2,0xaf6955,0x513742,0x28364b,0xb2c4ce,0x8b5e62,0xa68f74]
const bottoms=[0x283d55,0x264161,0x1f252a,0x4b5154,0x4d6482,0x414244,0x565f4c,0x161c25,0x8d7d6f,0x88725f,0x9da7b0,0x333039,0x181a1c,0x363c4a,0x484951,0x4f6981]
const hairColors=[0x201810,0x2d1c15,0x36221c,0x553320,0x423331,0x1d1617,0x4f3521,0x66482e,0x853f29,0xaf8a58,0x4c3930,0x211b1c,0x251810,0x716e6c,0xaca397,0xa67540]
const accents=[0xf8f5f3,0x24252c,0xc88d35,0xd24830,0x62766b,0x29446b,0x604232]
const shoes=[0xd5c8b7,0xf2eeed,0x593e2d,0x262228,0x202328,0x282a37,0xededee,0xebe1d6,0x39312c,0x1f3445]
export function look(seed:number):Look {
  const rng=random(seed),pick=(p:number[])=>p[Math.floor(rng()*p.length)]
  const data=new Float32Array(Fabric.Count*4)
  const col=new T.Color()
  function set(i:Fabric,n:number,scale=1,show=true){
    col.setHex(n)
    data[i*4]=col.r*scale
    data[i*4+1]=col.g*scale
    data[i*4+2]=col.b*scale
    data[i*4+3]=show?1:0
  }
  const female=rng()<.5,hair=pick(hairColors),skin=pick(skinTones)
  const top=pick(tops),trousers=pick(bottoms),sneaker=pick(shoes)
  const sleeve=rng()<.57,hood=sleeve&&rng()<.5,cap=rng()<.165
  const backpack=rng()<(female?.24:.34),glasses=rng()<.20,phone=!backpack&&rng()<.13
  const zip=hood||sleeve&&rng()<.3
  set(Fabric.Skin,skin);set(Fabric.Nose,skin,.91)
  set(Fabric.Eyes,0x322725);set(Fabric.Whites,0xdbc7b2)
  set(Fabric.Hair,hair);set(Fabric.Lips,female?0x974439:0x844a3d)
  set(Fabric.Top,top);set(Fabric.Sleeve,top,.975,sleeve)
  set(Fabric.Shirt,rng()<.66?top:pick(accents),.89)
  set(Fabric.Zip,rng()<.5?0x4d4b48:0xd9d5ca,.88,zip)
  set(Fabric.Hoodie,top,.94,hood)
  set(Fabric.Trousers,trousers)
  set(Fabric.Shoe,sneaker)
  set(Fabric.Sole,0xeae3da,rng()<.78?.88:.16)
  set(Fabric.Belt,0x49332b)
  set(Fabric.Band,0x2a2e37,.85,rng()<.58)
  set(Fabric.Backpack,pick([0x27313d,0x3e342d,0x982a25,0x4b4a39,0x1e1f24]),.95,backpack)
  set(Fabric.Buckle,0x74766d,1,backpack)
  set(Fabric.Tag,pick(accents),.88,backpack)
  set(Fabric.Glasses,0x212125,1,glasses)
  set(Fabric.Lens,rng()<.55?0x31383d:0x56453c,1,glasses)
  set(Fabric.Hat,pick(accents),1,cap)
  set(Fabric.Beard,hair,.93,!female&&rng()<.39)
  set(Fabric.Earrings,0xefcb74,1,female&&rng()<.55)
  set(Fabric.Bag,pick([0x482b22,0x976047,0x6f312b,0x1d2021]),1,female&&!backpack&&rng()<.56)
  set(Fabric.ChestPatch,pick(accents),1,rng()<.39)
  set(Fabric.Phone,0x151519,1,phone)
  const scale=(female?.91:.96)+rng()*.104
  const width=.874+rng()*.212,long=female?rng()<.63:!cap&&rng()<.42
  set(Fabric.LongHair,hair,1.03,long)
  set(Fabric.TiedHair,hair,.98,!long)
  set(Fabric.Pattern,pick([0xe1dacf,0xece6df,0xb1b4ad,0x23334a,0x842924,0x363d47]),.86,!hood&&rng()<.24)
  return {seed,female,scale,width,stride:1.32*scale,phone,colors:data}
}

const point=new T.Vector3(),rotation=new T.Euler(),quat=new T.Quaternion()
const matrices=Array.from({length:Bone.Count},()=>new T.Matrix4())
function bone(k:Bone,x:number,y:number,z:number,px:number,py:number,pz:number,rx:number,ry:number,rz:number) {
  const m=matrices[k],e=m.elements
  quat.setFromEuler(rotation.set(rx,ry,rz,'YXZ'))
  m.makeRotationFromQuaternion(quat)
  e[12]=px-e[0]*x-e[4]*y-e[8]*z
  e[13]=py-e[1]*x-e[5]*y-e[9]*z
  e[14]=pz-e[2]*x-e[6]*y-e[10]*z
}
function joint(k:Bone,parent:Bone,x:number,y:number,z:number,rx:number,ry:number,rz:number){
  const p=point.set(x,y,z).applyMatrix4(matrices[parent])
  bone(k,x,y,z,p.x,p.y,p.z,rx,ry,rz)
}
const hips=.938,knee=.51,ankle=.089,L1=hips-knee,L2=knee-ankle
function leg(s:number,female:boolean,t:number,pace:number,step:number,slope:number) {
  const k=s<0?Bone.LThigh:Bone.RThigh,x=s*(female?.088:.082)
  const hip=point.set(x,hips,0).applyMatrix4(matrices[Bone.Hips])
  const hx=hip.x,hy=hip.y,hz=hip.z
  const r=clamp((t-.55)/.45)
  // During stance, ankle velocity cancels the forward travel of the root.
  // During swing, the toe clears the ground and the heel reaches forward.
  const forward=(t<.55?t-.25:.30-.55*smooth(0,.97,r))*step*pace
  const pitch=pace*(.225*(1-smooth(.0,.13,t))-.59*smooth(.36,.57,t)+.82*smooth(.66,.96,t))
  const lift=pace*(Math.max(.072*Math.sin(pitch),-.193*Math.sin(pitch))+.107*Math.sin(Math.PI*r))
  const footY=ankle+lift-forward*slope
  const targetX=x*(1-.24*pace)
  const vertical=hy-footY,side=targetX-hx,dz=hz-forward
  const d=Math.max(.36,Math.min(L1+L2-.0001,Math.hypot(vertical,side,dz)))
  const phi=Math.atan2(dz,vertical),tilt=Math.atan2(side,vertical)
  const upper=phi+Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1))
  const lower=phi-Math.acos(clamp((L2*L2+d*d-L1*L1)/(2*L2*d),-1,1))
  bone(k,x,hips,0,hx,hy,hz,upper,0,tilt)
  joint(k+1,k,x,knee,0,lower,0,tilt)
  joint(k+2,k+1,x,ankle,0,pitch+slope,-s*.055,0)
}
function walkerPose(a:Figure,clock:number){
  const look=a.appearance,p=clamp(a.pace/1.07),t=a.phase-Math.floor(a.phase),v=t*twoPi
  const cycle=Math.cos(v),move=p*cycle
  const alarm=clamp(a.alarm),run=clamp((a.pace-1.5)/1.2)
  const idle=Math.sin(clock*1.82+look.seed*.011)
  const lean=clamp(a.lean,-.12,.12)
  const yaw=-.138*move,centreY=.930-(.022+.022*Math.cos(2*v))*p+(1-p)*idle*.003
  const swing=-.026*Math.sin(v)*p+(1-p)*.012*idle
  bone(Bone.Hips,0,hips,0,swing,centreY,0,0,yaw,.037*Math.sin(v)*p+.032*idle*(1-p))
  const sway=.033*Math.sin(v)*p
  const bend=-.028-.055*p-.125*run-Math.min(0,lean)
  const turn=.132*move
  joint(Bone.Chest,Bone.Hips,0,1.086,0,bend,turn,sway+lean)
  const gaze=clamp(a.headTurn,-1.09,1.09)
  joint(Bone.Head,Bone.Chest,0,1.518,-.014,-.062-.031*idle-.08*alarm,-gaze+.03*move,lean+.019*idle)
  for(const s of [-1,1]){
    leg(s,look.female,s<0?t:(t+.5)%1,p,look.stride/look.scale,a.slope)
    const k=s<0?Bone.LBicep:Bone.RBicep,phone=look.phone&&s===1&&!alarm
    const x=s*(look.female?.205:.221)
    const swing=move*s
    const upper=phone?.9:-.096+swing*(.31+.21*run)-.23*alarm
    const lower=phone?3.34:upper+.19+.057*p+.43*run+.45*alarm
    const roll=s*(.03+.018*idle+.035*p+.33*alarm)
    joint(k,Bone.Chest,x*.868,1.414,0,upper,turn*.4,phone?.018:roll)
    joint(k+1,k,x,1.12,.014,lower,phone?.047:.02,phone?-.306:roll-s*.115)
  }
}

function pose(a:Figure,clock:number,data:Float32Array,row:number,motion:Motion,frame:number){
  if(a.delivery)riderPose(matrices,a,clock)
  else walkerPose(a,clock)
  let n=row*width*4
  for(const m of matrices){
    const e=m.elements
    data[n++]=e[0];data[n++]=e[4];data[n++]=e[8];data[n++]=e[12]
    data[n++]=e[1];data[n++]=e[5];data[n++]=e[9];data[n++]=e[13]
    data[n++]=e[2];data[n++]=e[6];data[n++]=e[10];data[n++]=e[14]
  }
  // Sorting the six batches by LOD changes texture row numbers. Keep the
  // prior pose with the actor rather than inheriting a stranger's joints.
  const known=motion.frame===frame-1,previous=motion.bones
  for(let i=0;i<previous.length;i++){
    const current=data[n-previous.length+i]
    data[n+i]=known?previous[i]:current
    previous[i]=current
  }
  motion.frame=frame
  data.set(a.appearance.colors,n+previous.length)
}

const jointCode=`
  attribute vec4 rig;
  attribute float shade;
  attribute vec2 actor;
  varying float indoorLight;
  uniform highp sampler2D crowdTex;
  varying vec3 clothColor;
  varying vec4 stripe;
  vec4 palette(int i) {
    return texelFetch(crowdTex,ivec2(i,int(actor.x)),0);
  }
  mat4 boneMatrix(int id) {
    int a=id*3;
    return transpose(mat4(palette(a),palette(a+1),palette(a+2),vec4(0.,0.,0.,1.)));
  }
  // Only the riders use this palette entry. Wrap the palm around a
  // horizontal grip, with the individual fingertips below the bar.
  vec3 grasp(mat4 pose,vec3 original,float w){
    float side=sign(position.x);
    vec3 grip=(pose*vec4(side*w,.779,-.066,1.)).xyz;
    float theta=.27+(.825-position.y)*32.;
    float radius=.032+clamp(abs(position.x)-w,-.017,.017);
    vec3 p=grip+vec3(side*(position.z+.066),sin(theta)*radius,cos(theta)*radius);
    return mix(p,original,smoothstep(.811,.85,position.y));
  }
`
function skinMaterial(data:T.DataTexture,depth=false,rain={value:0}){
  const m=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):
    new T.MeshStandardMaterial({roughness:.86,metalness:.015})
  m.customProgramCacheKey=()=>depth?'walkDepth':'walk'
  m.onBeforeCompile=program=>{
    program.uniforms.crowdTex={value:data}
    program.vertexShader=jointCode+program.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        mat4 pose=boneMatrix(int(rig.x))*(1.-rig.z)+boneMatrix(int(rig.y))*rig.z;
        vec4 tint=palette(${paletteStart}+int(rig.w));
        float graspWidth=0.;
        if(position.y<.856&&int(rig.w)==${Fabric.Skin}&&int(rig.x)>=${Bone.LBicep}){
          vec4 glove=palette(${paletteStart+Fabric.Glove});
          graspWidth=glove.a;
          if(graspWidth>0.)tint.rgb=glove.rgb;
        }
        clothColor=shade*tint.rgb;
        indoorLight=actor.y;
        stripe=palette(${paletteStart+Fabric.Pattern});
        stripe.a*=float(int(rig.w)==${Fabric.Top} || int(rig.w)==${Fabric.Sleeve});
      `)
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        objectNormal=mat3(pose)*objectNormal;
      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed=(pose*vec4(position,1.)).xyz*tint.a;
        if(graspWidth>0.)transformed=grasp(pose,transformed,graspWidth);
        ${depth?'':`
          mat4 oldPose=boneMatrix(int(rig.x)+${Bone.Count})*(1.-rig.z)+boneMatrix(int(rig.y)+${Bone.Count})*rig.z;
          vec3 motionLocal=(oldPose*vec4(position,1.)).xyz*tint.a;
          if(graspWidth>0.)motionLocal=grasp(oldPose,motionLocal,graspWidth);
        `}
      `)
    if(depth)return
    program.fragmentShader='varying float indoorLight; varying vec3 clothColor; varying vec4 stripe;\n'+program.fragmentShader.replace('#include <color_fragment>', `
      float edge=abs(garmentPoint.y-1.325+.006*sin(garmentPoint.x*23.0+garmentPoint.z*12.0));
      float band=1.0-smoothstep(.047,.051,edge);
      band+=1.0-smoothstep(.002,.006,abs(edge-.063));
      diffuseColor.rgb*=mix(clothColor,stripe.rgb,.85*stripe.a*band);`)
    // Local ceiling spill for customers in the aisle. A single instance
    // weight avoids adding dynamic point lights to every street material.
    program.fragmentShader=program.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float upLight=clamp((normal*mat3(viewMatrix)).y*.51+.48,.12,1.);
      totalEmissiveRadiance+=diffuseColor.rgb*indoorLight*upLight*vec3(.81,.74,.64);
    `)
    shadeOutfit(program,rain)
  }
  return m
}

function contactShadows(){
  const n=48,pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=((i%n)+.5)/n*2-1,z=(Math.floor(i/n)+.5)/n*2-1
    const t=clamp(1-x*x-z*z)
    pixels.set([8,8,9,Math.round(255*t*t)],i*4)
  }
  const texture=new T.DataTexture(pixels,n,n)
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1.6,polygonOffsetUnits:-2})
  const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  g.setAttribute('contactStrength',new T.InstancedBufferAttribute(new Float32Array(capacity*3),1).setUsage(T.DynamicDrawUsage))
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float contactStrength; varying float contactAlpha;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      contactAlpha=contactStrength;
    `)
    shader.fragmentShader='varying float contactAlpha;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=contactAlpha;
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.InstancedMesh(g,material,capacity*3)
  mesh.userData.motionIds=new Int32Array(capacity*3)
  mesh.name='Pedestrian contact shadows'
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

export class Ensemble {
  root=new T.Group()
  private weather={value:0}
  private data=new Float32Array(width*capacity*4)
  private tex=new T.DataTexture(this.data,width,capacity,T.RGBAFormat,T.FloatType)
  private solid=skinMaterial(this.tex,false,this.weather)
  private depth=skinMaterial(this.tex,true)
  private groups:T.InstancedMesh[]=[]
  private bounds:InstanceBounds[]=[]
  private readonly ordered:Figure[][]=[[],[],[]]
  private temp=new T.Object3D()
  private contact=contactShadows()
  private history=new WeakMap<Figure,Motion>()
  private serial=0
  private gear?:DeliveryGear
  private frame=0
  constructor(){
    this.root.name='Belgrade pedestrians'
    this.tex.needsUpdate=true
    for(let sex=0;sex<2;sex++)for(let lod=0;lod<3;lod++){
      const geometry=bodyMesh(Boolean(sex),lod)
      const rig=geometry.getAttribute('rig')
      outfitSurfaces(geometry,i=>rig.getW(i))
      geometry.setAttribute('actor',new T.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(T.DynamicDrawUsage))
      const mesh=new T.InstancedMesh(geometry,this.solid,capacity)
      mesh.userData.motionIds=new Int32Array(capacity)
      mesh.userData.motionLocal=true
      mesh.customDepthMaterial=this.depth
      mesh.castShadow=lod<2;mesh.receiveShadow=true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.count=0
      mesh.name='Walkers '+(sex?'A':'B')+' level '+lod
      this.root.add(mesh);this.groups.push(mesh)
      // Cover a full stride, outstretched hands and the leaned bicycle
      // pose before applying each actor's height, width and orientation.
      this.bounds.push(new InstanceBounds(mesh,new T.Sphere(new T.Vector3(0,.9,0),1.42)))
    }
    this.contact.count=0;this.root.add(this.contact)
  }
  private occlusion(id:number,amount:number){
    const slot=this.contact.count++
    this.temp.updateMatrix()
    this.contact.setMatrixAt(slot,this.temp.matrix)
    this.contact.userData.motionIds[slot]=id
    this.contact.geometry.getAttribute('contactStrength').setX(slot,amount)
  }
  draw(people:Figure[],clock:number,eye:{x:number,z:number,heading?:number},rain=0,deliveries:readonly Figure[]=[]){
    this.weather.value=rain
    this.frame++
    for(const m of this.groups)m.count=0
    let n=0
    const t=this.temp
    this.contact.count=0
    if(deliveries.length&&!this.gear){
      const start=this.root.children.length
      this.gear=new DeliveryGear(this.root)
      // Each helmet, pack and pedal has its own animated joint transform.
      for(const part of this.root.children.slice(start)){
        if(part instanceof T.InstancedMesh)this.bounds.push(new InstanceBounds(part))
      }
    }
    this.gear?.begin()
    // Fill the headlight and windscreen slots before the side streets so
    // a single draw can skip more offscreen walkers. Each camera still
    // chooses what to draw. Keep delivery priority at the actor cap.
    for(const list of this.ordered)list.length=0
    const sn=Math.sin(eye.heading??0),cs=Math.cos(eye.heading??0)
    let admitted=0
    for(let i=0;i<people.length+deliveries.length&&admitted<capacity;i++){
      const a=i<deliveries.length?deliveries[i]:people[i-deliveries.length]
      const dx=a.x-eye.x,dz=a.z-eye.z
      if(!a.delivery&&dx*dx+dz*dz>210**2)continue
      const ahead=dx*sn-dz*cs,side=Math.abs(dx*cs+dz*sn)
      this.ordered[side<ahead*.75?0:side<ahead*1.14?1:2].push(a)
      admitted++
    }
    for(const list of this.ordered)for(const a of list){
      const d=(a.x-eye.x)**2+(a.z-eye.z)**2
      const look=a.appearance,mesh=this.groups[(look.female?3:0)+(d<14**2?0:d<43**2?1:2)]
      let motion=this.history.get(a)
      if(!motion){
        motion={id:++this.serial,frame:-1,bones:new Float32Array(Bone.Count*12)}
        this.history.set(a,motion)
      }
      pose(a,clock,this.data,n,motion,this.frame)
      const slot=mesh.count++
      mesh.userData.motionIds[slot]=motion.id
      mesh.geometry.getAttribute('actor').setXY(slot,n,a.shopLight??0)
      t.position.set(a.x,a.y,a.z)
      t.rotation.set(a.delivery?.pitch??0,-a.heading,a.delivery?.roll??0,'YXZ')
      t.scale.set(look.scale*look.width,look.scale,look.scale)
      t.updateMatrix()
      mesh.setMatrixAt(slot,t.matrix)
      if(a.delivery)this.gear!.add(a.delivery,t.matrix,matrices,motion.id,d)
      else if(d<98**2){
        const close=1-smooth(24**2,35**2,d)
        t.scale.set(.96,1,1.09)
        t.rotation.x=a.slope
        t.position.y+=.022
        this.occlusion(motion.id*3,.38-.155*close)
        // Two smaller footprints follow the posed feet. A lifted shoe
        // gives a fainter, wider patch, with no extra draw calls.
        if(close>0){
          const sn=Math.sin(a.heading),cs=Math.cos(a.heading)
          for(const side of [-1,1]){
            const foot=side<0?Bone.LFoot:Bone.RFoot
            point.set(side*(look.female?.088:.082),.011,-.064).applyMatrix4(matrices[foot])
            const x=point.x*look.scale*look.width,z=point.z*look.scale
            const lift=clamp((point.y*look.scale+z*a.slope-.014)*5)
            t.position.set(a.x+x*cs-z*sn,a.y+.017-z*a.slope,a.z+z*cs+x*sn)
            t.scale.set(.31+.20*lift,1,.55+.14*lift)
            this.occlusion(motion.id*3+(side<0?1:2),close*(.67-.58*lift))
          }
        }
      }
      n++
    }
    this.gear?.finish()
    for(const batch of this.bounds)batch.update()
    this.tex.needsUpdate=true
    for(const mesh of this.groups){
      mesh.visible=!!mesh.count
      if(mesh.count){
        mesh.instanceMatrix.needsUpdate=true
        mesh.geometry.getAttribute('actor').needsUpdate=true
      }
    }
    this.contact.instanceMatrix.needsUpdate=true
    this.contact.geometry.getAttribute('contactStrength').needsUpdate=true
  }
  dispose(){
    this.gear?.dispose()
    this.root.removeFromParent()
    for(const m of this.groups){m.geometry.dispose();m.dispose()}
    this.solid.dispose();this.depth.dispose();this.tex.dispose()
    this.contact.geometry.dispose();this.contact.material.map?.dispose();this.contact.material.dispose();this.contact.dispose()
  }
}
