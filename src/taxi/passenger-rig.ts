import * as T from 'three'
import {clamp,mix,random} from '../geo'
import {look,type Look} from '../people/ensemble'
import {bodyMesh,Bone,Fabric,TopStyle} from '../people/model'
import {outfitMaterial} from '../people/surfaces'
import {passengerFace,replaceAtCloseRange} from './passenger-face'
import type {CastId} from './cast'

const handL=Bone.Count,handR=Bone.Count+1
const up=new T.Vector3(0,1,0)
export const V=T.Vector3
export const sides=[-1,1] as const
export const radians=(pitch=0,yaw=0,roll=0)=>new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
export const ease=(a:number,b:number,x:number)=>{
  const f=clamp((x-a)/(b-a))
  return f*f*(3-2*f)
}

/** Scripted roles wear the same thing whatever the street wardrobe deals their id. */
export type Attire='bride'|'groom'|CastId
function outfit(id:number,female:boolean,attire?:Attire){
  // Reuse the pedestrians' wardrobe, with the accessories stowed before
  // the passenger gets into the small front bucket seat.
  let seed=Math.imul(id+73,0x49d05333)
  let l=look(seed)
  while(l.female!==female)l=look(++seed)
  const data=l.colors
  // Keep the shared street wardrobe and full skin-tone range. Cast hair
  // independently from clothing, then tint the nape, crown and stubble
  // together so the same head stays consistent from all camera angles.
  const tones=[0x251b18,0x35231f,0x704328,0x2f1d17,0x704f3b,0x544540,0x934b34,0x4b2d22,
    0x392622,0x2e1f17,0x6c655f,0xb38e62,0x472d1f,0x2f2824,0x806547,0xd0b38d]
  const hair=new T.Color().fromArray(data,Fabric.Hair*4)
  if(!female)hair.setHex(id===2?0x342520:tones[Math.floor(random(seed^0x324593)()*tones.length)])
  for(const [slot,f]of [[Fabric.Hair,1],[Fabric.LongHair,1.03],[Fabric.TiedHair,.98],[Fabric.Beard,.87]]){
    data.set([hair.r*f,hair.g*f,hair.b*f],slot*4)
  }
  if(!female&&id===2)data[Fabric.Beard*4+3]=1
  for(const slot of [Fabric.Bag,Fabric.Tag,Fabric.Backpack,Fabric.Buckle,Fabric.Phone,Fabric.Screen,Fabric.Cup,Fabric.Shopper,Fabric.Mouth])data[slot*4+3]=0
  // Coat tails and skirts are draped by the crowd shader. The seated rig
  // wears the matching top and trousers instead.
  if(data[Fabric.Style*4+3])data.copyWithin(Fabric.Trousers*4,Fabric.Drape*4,Fabric.Drape*4+3)
  data[Fabric.Drape*4+3]=data[Fabric.Boot*4+3]=0
  if(data[Fabric.Pattern*4+3]>1)data[Fabric.Pattern*4+3]=0
  if(attire){
    const dye=(slot:Fabric,hex:number,show=true)=>data.set([...new T.Color(hex).toArray(),+show],slot*4)
    for(const slot of [Fabric.Collar,Fabric.Lapel,Fabric.Scarf,Fabric.Hat,Fabric.Fold,Fabric.Brim,Fabric.Hoodie,Fabric.Zip,Fabric.ChestPatch,Fabric.Pattern])data[slot*4+3]=0
    data[Fabric.Style*4]=TopStyle.Plain
    // Whatever the seed wore on its head, the hair fits this one.
    if(attire!=='bride'&&attire!=='groom')data[Fabric.Shape*4+3]=attire==='nigel'?2:0
    if(attire==='gane'){
      // Yesterday's suit, open, with the tie still on and a nose that has had enough.
      data[Fabric.Style*4]=TopStyle.Blazer
      dye(Fabric.Top,0x5b4a3a);dye(Fabric.Sleeve,0x5b4a3a);dye(Fabric.Lapel,0x66543f);dye(Fabric.Collar,0xe9e3cf)
      dye(Fabric.Shirt,0xe9e3cf);dye(Fabric.Tie,0x8d2430);dye(Fabric.Trousers,0x3a352f);dye(Fabric.Cuff,0x3a352f)
      dye(Fabric.Skin,0xdf9478);dye(Fabric.Nose,0xd37a66);dye(Fabric.Lips,0x9a4a44)
      for(const slot of [Fabric.Hair,Fabric.LongHair,Fabric.TiedHair,Fabric.Beard])dye(slot,0x6a625b,!!data[slot*4+3])
      dye(Fabric.Beard,0x6a625b);dye(Fabric.Glasses,0,false);dye(Fabric.Lens,0,false)
    }else if(attire==='nigel'){
      // A sun hat, a loud shirt and a day's worth of sunburn.
      dye(Fabric.Top,0x1f8f9a);dye(Fabric.Sleeve,0x1f8f9a);dye(Fabric.Shirt,0xf4e9c8);dye(Fabric.Collar,0xf0c04a)
      dye(Fabric.Trousers,0xc7b48a);dye(Fabric.Cuff,0xc7b48a)
      dye(Fabric.Hat,0xe9dcb8);dye(Fabric.Brim,0xe0d0a4);dye(Fabric.Fold,0xb0453a)
      dye(Fabric.Skin,0xee8f78);dye(Fabric.Nose,0xe57c68);dye(Fabric.Lips,0xb05a50)
      for(const slot of [Fabric.Hair,Fabric.LongHair,Fabric.TiedHair])dye(slot,0xd6cfc2,!!data[slot*4+3])
      dye(Fabric.Beard,0xd6cfc2,false);dye(Fabric.Glasses,0x2a2623);dye(Fabric.Lens,0x56453c)
    }else if(attire==='jovana'){
      // The veil hangs where long hair would.
      dye(Fabric.Top,0xf7f2ea);dye(Fabric.Shirt,0xf7f2ea);dye(Fabric.Sleeve,0xf7f2ea,false)
      dye(Fabric.Trousers,0xf4eee4);dye(Fabric.Cuff,0xf4eee4);dye(Fabric.Shoe,0xf7f2ea);dye(Fabric.Belt,0xe9d9c4)
      dye(Fabric.Hair,0x3a271d);dye(Fabric.TiedHair,0,false);dye(Fabric.LongHair,0xfbf8f2)
      dye(Fabric.Lips,0xb0303a);dye(Fabric.Earrings,0xf3e6c8);dye(Fabric.Glasses,0,false);dye(Fabric.Lens,0,false)
    }else if(attire==='lana'){
      dye(Fabric.Top,0xc6f03c);dye(Fabric.Sleeve,0xc6f03c);dye(Fabric.Shirt,0x1c1c22);dye(Fabric.Hoodie,0xb4dc30)
      dye(Fabric.Trousers,0x23232b);dye(Fabric.Cuff,0x23232b)
      dye(Fabric.Hair,0xe85aa5);dye(Fabric.LongHair,0xe85aa5);dye(Fabric.TiedHair,0,false)
      dye(Fabric.Lips,0xd2356e);dye(Fabric.Earrings,0xffd76a);dye(Fabric.Glasses,0,false);dye(Fabric.Lens,0,false)
    }else if(attire==='marija'){
      dye(Fabric.Top,0xe9a7a0);dye(Fabric.Sleeve,0xe9a7a0);dye(Fabric.Shirt,0xe9a7a0)
      dye(Fabric.Trousers,0x4a5568);dye(Fabric.Cuff,0x4a5568)
      dye(Fabric.Hair,0x6b442a);dye(Fabric.LongHair,0,false);dye(Fabric.TiedHair,0x6b442a)
      dye(Fabric.Glasses,0,false);dye(Fabric.Lens,0,false)
    }else if(attire==='bride'){
      // Sleeveless, in the cream of the dress that hangs from it.
      dye(Fabric.Top,0xf2ede5);dye(Fabric.Shirt,0xf2ede5);dye(Fabric.Sleeve,0xf2ede5,false)
    }else{
      dye(Fabric.Top,0x282d37);dye(Fabric.Sleeve,0x282d37);dye(Fabric.Trousers,0x1f232b);dye(Fabric.Cuff,0x1f232b)
      dye(Fabric.Shirt,0xf2f2e9)
    }
  }
  return l
}

function clothing(l:Look,wet:T.IUniform<number>,attire?:Attire){
  const g=bodyMesh(l.female,0),p=g.getAttribute('position')
  const rig=g.getAttribute('rig'),shade=g.getAttribute('shade')
  const colors=new Float32Array(p.count*3),weights=new Float32Array(p.count*4),joint=new Uint16Array(p.count*4)
  const words=new Float32Array(p.count*3),blink=new Float32Array(p.count*3)
  const palette=l.colors,band=Fabric.Pattern*4,cut:TopStyle=palette[Fabric.Style*4]
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),slot:Fabric=rig.getW(i)
    const a=i*4,b=i*3
    if(attire==='marija'&&(slot===Fabric.Top||slot===Fabric.Belt)&&z<.03){
      // Nine months, near enough.
      const round=Math.exp(-((y-1.1)**2)/.019-(x*x)/.03)*ease(.03,-.04,z)
      p.setXYZ(i,x*(1+.3*round),y,z-.2*round)
    }
    joint[a]=rig.getX(i)
    joint[a+1]=rig.getY(i)
    weights[a]=1-rig.getZ(i)
    weights[a+1]=rig.getZ(i)
    // The original forearm has a flat projecting end. Narrow it to fit
    // inside the heel of the hand when the wrist rotates toward the keys.
    if(slot===Fabric.Skin&&(joint[a]===Bone.LForearm||joint[a]===Bone.RForearm)&&joint[a+1]!==joint[a]&&y<.854){
      const cx=Math.sign(x)*(l.female?.205:.221)
      p.setXYZ(i,mix(cx,x,.756),.842,mix(-.060,z,.789))
      joint[a+1]=x<0?handL:handR
      weights[a]=.81;weights[a+1]=.19
    }
    if(!l.female&&slot===Fabric.Hair&&y<1.644&&z>0){
      const taper=ease(1.644,1.548,y)
      p.setXYZ(i,x*(1-.072*taper),y+.046*taper,z*(1-.108*taper))
    }
    // The street shader tucks hair under a hat. The seated rig does the same.
    if(slot===Fabric.Hair&&palette[Fabric.Shape*4+3]>1.5&&y>1.66)p.setXYZ(i,x*.93,y*.994,z*.9)
    let f=0
    if(slot===Fabric.Top||slot===Fabric.Sleeve){
      const d=Math.abs(y-1.325+.006*Math.sin(x*23+z*12))
      if(d<.049||Math.abs(d-.063)<.005)f=.85*palette[band+3]
    }
    for(let c=0;c<3;c++)colors[b+c]=shade.getX(i)*mix(palette[slot*4+c],palette[band+c],f)
    // The street shader paints a jacket's opening per pixel. The seated rig
    // has only vertex colours, so the shirt and tie show as a soft wedge.
    if(slot===Fabric.Top&&z<-.02&&y>1&&(cut===TopStyle.Blazer||cut===TopStyle.Open)){
      const across=Math.abs(x)
      const gap=cut===TopStyle.Blazer?(y-1.205)*.285-across:.026+.03*ease(1.24,1.47,y)+.022*ease(1.12,.9,y)-across
      const open=ease(-.018,.012,gap)
      const tie=cut===TopStyle.Blazer&&palette[Fabric.Tie*4+3]>.5&&across<.016+.012*ease(1.42,1.2,y)?Fabric.Tie:Fabric.Shirt
      for(let c=0;c<3;c++)colors[b+c]=mix(colors[b+c],shade.getX(i)*palette[tie*4+c],open)
    }
    if(joint[a]!==Bone.Head)continue
    if(slot===Fabric.Skin&&palette[Fabric.Beard*4+3]){
      // Fade a short beard into the existing jawline and sideburns.
      const side=ease(.032,.070,Math.abs(x))
      const beard=ease(1.566+.053*side,1.533+.051*side,y)*ease(.036,.002,z)
      for(let c=0;c<3;c++)colors[b+c]=mix(colors[b+c],palette[Fabric.Beard*4+c],beard*.87)
    }
    // Move the lip edges, jaw and beard together. The eyelids compress
    // against the iris independently of speech.
    if(y<1.589&&z<-.032&&(slot===Fabric.Skin||slot===Fabric.Beard||slot===Fabric.Lips||slot===Fabric.Nose)){
      const influence=ease(1.589,1.546,y)*ease(.077,.027,Math.abs(x))
      words[b+1]=-.0096*influence
      words[b+2]=-.003*influence
      if(slot===Fabric.Lips&&y<1.575&&y>1.55){
        words[b+1]=clamp((y-1.566)*1.46,-.0056,.004)-.003
        words[b+2]=-.0027
        if(Math.abs(y-1.566)<.0019)for(let j=0;j<3;j++)colors[b+j]*=.36
      }
    }
    if(y>1.626&&y<1.649&&z<-.08&&(slot===Fabric.Hair||slot===Fabric.Whites||slot===Fabric.Eyes)){
      blink[b+1]=(1.638-y)*.942
      blink[b+2]=.001
    }
  }
  let brow=0
  while(brow<p.count&&rig.getW(brow)!==Fabric.Whites)brow++
  const indices:number[]=[],source=g.index!
  for(let i=0;i<source.count;i+=3){
    const k=source.getX(i),slot=rig.getW(k)
    if(!palette[slot*4+3]||k>=brow&&replaceAtCloseRange(slot,p.getX(k),p.getY(k),p.getZ(k)))continue
    // Replace distant-model hand primitives and the projecting beard shell.
    const arm=rig.getX(k)
    if(slot===Fabric.Beard||slot===Fabric.Skin&&(arm===Bone.LForearm||arm===Bone.RForearm)&&rig.getY(k)===arm)continue
    indices.push(k,source.getX(i+1),source.getX(i+2))
  }
  g.setIndex(indices)
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.deleteAttribute('rig')
  g.deleteAttribute('shade')
  g.morphTargetsRelative=true
  g.morphAttributes.position=[new T.Float32BufferAttribute(words,3),new T.Float32BufferAttribute(blink,3)]
  const extensions=passengerFace(g,l)
  const material=outfitMaterial(g,i=>i<p.count?rig.getW(i):extensions[i-p.count],{vertexColors:true},wet)
  // The figure turns transparent to fade out. It keeps the street-lamp light while it does.
  material.userData.lampSpill=true
  return {g,material}
}

function pivots(female:boolean){
  const arm=female?.205:.221,leg=female?.088:.082
  return [
    new V(0,.938,0),new V(0,1.086,0),new V(0,1.518,-.014),
    ...sides.flatMap(s=>[new V(s*leg,.938,0),new V(s*leg,.51,0),new V(s*leg,.089,0)]),
    ...sides.flatMap(s=>[new V(s*arm*.868,1.414,0),new V(s*arm,1.12,.014)]),
    ...sides.map(s=>new V(s*arm,.85,-.057)),
  ]
}

/** One pedestrian mesh with independent joints for planted feet, wrist
 * articulation and both door handles. Solve in the current actor frame so
 * that a ride far from the world origin retains sub-centimetre precision. */
export class PassengerRig{
  readonly mesh:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>
  readonly height:number
  readonly width:number
  readonly dampness={value:0}
  private pivot:T.Vector3[]
  private bones:T.Bone[]
  private skeleton:T.Skeleton
  private delta=new V()
  private pole=new V()
  private joint=new V()
  private dest=new V()
  private scratch=new V()
  private axis=new V()
  private turn=new T.Quaternion()

  constructor(id:number,female:boolean,name?:string,attire?:Attire){
    const l=outfit(id,female,attire)
    this.height=clamp(l.scale,female?.907:.937,female?.973:1.017)
    this.width=this.height*clamp(l.width,.936,1.051)
    this.pivot=pivots(female)
    this.bones=this.pivot.map(()=>new T.Bone())
    this.skeleton=new T.Skeleton(this.bones,this.pivot.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)))
    const {g,material}=clothing(l,this.dampness,attire)
    this.mesh=new T.SkinnedMesh(g,material)
    this.mesh.name=name||'Taxi passenger '+id
    this.mesh.frustumCulled=false
    this.mesh.castShadow=true
    this.mesh.receiveShadow=true
    this.mesh.bindMode=T.DetachedBindMode
    this.mesh.bind(this.skeleton,new T.Matrix4())
  }

  private place(i:number,p:T.Vector3,q:T.Quaternion,height=this.height){
    const bone=this.bones[i]
    bone.position.copy(p)
    bone.quaternion.copy(q)
    bone.scale.set(this.width,height,this.height)
    bone.updateMatrixWorld()
  }
  private at(i:number,p:T.Vector3){
    return p.clone().sub(this.pivot[i]).applyMatrix4(this.bones[i].matrixWorld)
  }
  private from(i:number,parent:number){return this.at(parent,this.pivot[i])}
  spine(p:T.Vector3,hips:T.Quaternion,chest:T.Quaternion,head:T.Quaternion,seated:number,breath:number){
    this.place(Bone.Hips,p,hips)
    const c=this.from(Bone.Chest,Bone.Hips)
    c.y-=.033*seated
    this.place(Bone.Chest,c,chest,this.height*(1-.095*seated+.004*breath))
    this.place(Bone.Head,this.from(Bone.Head,Bone.Chest),head)
  }
  expression(blink:number,talk:number,glance:number,grasp:number){
    const f=this.mesh.morphTargetInfluences!
    f[0]=talk;f[1]=blink;f[2]=glance;f[3]=grasp
  }
  private align(i:number,j:number,v:T.Vector3,p:T.Vector3){
    const ref=this.axis.subVectors(this.pivot[j],this.pivot[i]).normalize()
    this.turn.setFromUnitVectors(ref,this.scratch.copy(v).normalize())
    this.place(i,p,this.turn)
  }
  private solve(i:number,j:number,k:number,parent:Bone,aim:T.Vector3,bend:T.Vector3,terminal?:T.Quaternion){
    const start=this.from(i,parent)
    const l1=this.height*this.pivot[i].distanceTo(this.pivot[j])
    const l2=this.height*this.pivot[j].distanceTo(this.pivot[k])
    const v=this.delta.subVectors(aim,start)
    const d=clamp(v.length(),Math.abs(l1-l2)+.005,l1+l2-.0001)
    v.normalize()
    const along=(l1*l1+d*d-l2*l2)/(2*d)
    const normal=this.pole.copy(bend).addScaledVector(v,-v.dot(bend))
    if(normal.lengthSq()<1e-7)normal.crossVectors(v,up)
    const offset=Math.sqrt(Math.max(0,l1*l1-along*along))
    const mid=this.joint.copy(v).multiplyScalar(along).addScaledVector(normal.normalize(),offset)
    this.align(i,j,mid,start)
    mid.add(start)
    const end=this.dest.copy(start).addScaledVector(v,d)
    this.align(j,k,v.subVectors(end,mid),mid)
    this.place(k,end,terminal||this.bones[j].quaternion)
  }
  foot(s:number,ankle:T.Vector3,knee:T.Vector3,rotation:T.Quaternion){
    const i=s<0?Bone.LThigh:Bone.RThigh
    this.solve(i,i+1,i+2,Bone.Hips,ankle,knee,rotation)
  }
  arm(s:number,wrist:T.Vector3,elbow:T.Vector3,rotation?:T.Quaternion){
    const i=s<0?Bone.LBicep:Bone.RBicep
    this.solve(i,i+1,s<0?handL:handR,Bone.Chest,wrist,elbow,rotation)
  }
  /** Grip point measured from the wrist toward the first finger joints. */
  grip(s:number,out:T.Vector3){
    const i=s<0?handL:handR
    if(s<0)out.set(.008,-.103,-.009)
    else out.set(-.021,-.109,-.011)
    return out.applyMatrix4(this.bones[i].matrixWorld)
  }
  dispose(){
    this.mesh.removeFromParent()
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
    this.skeleton.dispose()
  }
}

