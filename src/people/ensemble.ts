import {lowGraphics} from '../render/low'
import {season} from '../winter/season'
import * as T from 'three'
import { clamp, mix, random, type XYZ } from '../geo'
import { riderPose,type Ride } from './rider'
import type { Thrown } from '../traffic/tumble'
import { blend, stanceAt, type Dodge } from './dodge'
import { InstanceBounds,uploadInstances } from '../render/instance-bounds'
import { DeliveryGear } from './delivery-gear'
import type { Food } from './takeaway'
import { Bone, Fabric, Finish, LegStyle, TopStyle, Weave, crowdMesh } from './model'
import { gestureArm, headPose, holding, type Activity, type Habit } from './gestures'
import {outfitSurfaces,shadeOutfit} from './surfaces'

const twoPi=Math.PI*2
const smooth=(a:number,b:number,v:number)=>{
  const t=clamp((v-a)/(b-a))
  return t*t*(3-2*t)
}
const capacity=176
const initialRows=96 // Usual crowd of 88, plus riders.
const paletteStart=Bone.Count*6 // Current and previous pose, three texels per joint.
const width=paletteStart+Fabric.Count
type Motion={id:number;frame:number;bones:Float32Array}

export interface Look {
  seed:number; female:boolean; scale:number; width:number; stride:number; phone:boolean
  habit:Habit
  colors:Float32Array
}
export interface Figure extends XYZ {
  delivery?:Ride
  /** On the ground, or on the way there or back. */
  fall?:Thrown
  /** Leaping or rolling clear of a car. */
  dodge?:Dodge
  /** Hands, speech and phone. Absent for riders and studio poses. */
  activity?:Activity
  shopLight?:number
  appearance:Look
  heading:number; phase:number; pace:number; headTurn:number; alarm:number
  lean:number; slope:number
}
const skinTones=[0xb97450,0xe4a47e,0xe1aa83,0xdd9972,0xdca883,0xcf8866,0xf0bb95,0xc58b65,0xb57554,0xe3b592,0x925434,0xd49c7b]
const knits=[0xf2eee6,0xded8c4,0x3c4659,0x2b3340,0x24282e,0x607483,0x9fa98b,0xedebe9,0x376d91,0xc59f74,0x726457,0x1e3c52,0x813c39,0x8d9eac,0x596451,0x185359,0x974032,0xcd9b53,0x632d42,0x19516a,0x507374,0xa7a6a2,0xaf6955,0x513742,0xb2c4ce,0x8b5e62,0xa68f74]
const shirts=[0xf1f0ec,0xe4e9ee,0xb9cbdc,0x8ea9c4,0xd9cfc0,0x39465a,0x7e8c7a,0xe3c9c4,0x5c2f36]
const coats=[0xb08a61,0x8a6b4c,0x2a2d33,0x3a4250,0x5b5a58,0x8b8984,0x6d2f33,0x2f4a43,0xc9bda9,0x73604f]
const puffers=[0x23262b,0x2f3b52,0x53603f,0x8d2f2b,0xb98a34,0x3f6f7d,0xc9c5bc,0x5d4657,0x1f4a45]
const leathers=[0x211e1d,0x3b2620,0x54382a,0x26282d]
const suits=[0x2b3345,0x33353a,0x59595a,0x4d4338,0x3c4a5d,0x7c6d5b]
const tracks=[0x1c2230,0x20242a,0x7a1f28,0x1f3f73,0x2d4b3b,0x5a5d61]
const denims=[0x2c435f,0x33547a,0x4f7095,0x7796b2,0x26303f,0x23262b,0x9db0bf]
const chinos=[0x4b5154,0x414244,0x565f4c,0x8d7d6f,0xa08a6c,0x333039,0x2a2c30,0x363c4a,0x5a4a3c]
const dresses=[0x7c2f3a,0x2d3a57,0x34453c,0xb4694d,0xc9a9a0,0x26262b,0x586f8a,0xc4a25b,0x6f4a63]
const tights=[0x201f23,0x2b2529,0x3c3230]
const hairColors=[0x2b2019,0x3a271d,0x4a3023,0x6b442a,0x30221d,0x241c1a,0x5e4027,0x7c5835,0x8f452c,0xb8925f,0x54403a,0x2a2220,0x3a271a,0x8b8784,0xb9b2ab,0xc9a468]
const accents=[0xf8f5f3,0x24252c,0xc88d35,0xd24830,0x62766b,0x29446b,0x604232]
const scarves=[0x9c2f2c,0xd8cbb4,0x3b4a63,0x6f7a68,0xc29a4b,0x57555a,0x7d4a58]
const shoes=[0xd5c8b7,0xf2eeed,0x593e2d,0x262228,0x202328,0x282a37,0xededee,0xebe1d6,0x39312c,0x1f3445]
const smart=[0x2a211e,0x4a3023,0x1f1e20,0x65432d]
type Outfit='tee'|'knit'|'hoodie'|'shirt'|'puffer'|'coat'|'blazer'|'track'|'leather'|'dress'|'skirt'
const menswear:[Outfit,number][]=[['tee',.12],['knit',.16],['hoodie',.17],['shirt',.13],['puffer',.13],['coat',.09],['blazer',.08],['track',.06],['leather',.06]]
const womenswear:[Outfit,number][]=[['tee',.10],['knit',.14],['hoodie',.08],['shirt',.07],['puffer',.12],['coat',.17],['blazer',.08],['track',.02],['leather',.06],['dress',.08],['skirt',.08]]
const habits:[Habit,number][]=[['call',.12],['text',.17],['photo',.025],['coffee',.075],['bag',.10],['pocket',.13],['none',.38]]
function weighted<T>(list:[T,number][],roll:number){
  for(const [item,share] of list)if((roll-=share)<0)return item
  return list[list.length-1][0]
}
// Nobody walks through the snow in a T-shirt.
const winterMen:[Outfit,number][]=[['puffer',.46],['coat',.26],['leather',.09],['hoodie',.1],['knit',.03],['track',.06]]
const winterWomen:[Outfit,number][]=[['puffer',.44],['coat',.42],['leather',.05],['hoodie',.05],['knit',.04]]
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
  const outfit=weighted(season.on?female?winterWomen:winterMen:female?womenswear:menswear,rng())
  const is=(...kinds:Outfit[])=>kinds.includes(outfit)
  const gown=is('dress'),skirt=is('skirt'),coat=is('coat'),jacket=is('puffer','coat','blazer','leather')
  const long=coat&&rng()<.62
  const top=pick(coat?coats:is('puffer')?puffers:is('leather')?leathers:is('blazer')?suits:is('track')?tracks:is('shirt')?shirts:gown?dresses:knits)
  const open=is('puffer','leather')&&rng()<.55||is('track')&&rng()<.3
  const suit=is('blazer')&&rng()<.5,denim=!suit&&!is('track')&&rng()<.52
  const legs=gown||skirt?pick(tights):suit||is('track')?top:pick(denim?denims:chinos)
  const under=is('blazer')||coat&&rng()<.4?pick(shirts):jacket||is('track')?pick(knits):rng()<.66?top:pick(accents)
  const sleeve=!is('tee')&&!(is('dress','shirt')&&rng()<.3),hood=is('hoodie')||is('puffer')&&rng()<.3
  const winter=jacket&&!is('blazer')
  const beanie=winter&&rng()<(season.on?.5:.24)||is('hoodie')&&rng()<.1,cap=!beanie&&!is('coat','blazer','dress','skirt')&&rng()<.13
  const scarf=!open&&rng()<(coat?.42:is('puffer','leather','knit')?.15:0)*(season.on?1.9:1)
  const backpack=!is('blazer','dress')&&!coat&&rng()<(female?.2:.3),glasses=rng()<.20
  let habit=weighted(habits,rng())
  if(habit==='pocket'&&!winter&&!is('hoodie','track'))habit='none'
  if(habit==='none'&&backpack&&rng()<.22)habit='strap'
  const phone=habit==='call'
  set(Fabric.Skin,skin);set(Fabric.Nose,skin,.91)
  set(Fabric.Eyes,0x322725);set(Fabric.Whites,0xdbc7b2)
  set(Fabric.Hair,hair);set(Fabric.Lips,female?0x974439:0x844a3d);set(Fabric.Mouth,0x35100f)
  set(Fabric.Top,top);set(Fabric.Sleeve,top,.975,sleeve)
  set(Fabric.Shirt,under,.92)
  set(Fabric.Collar,is('blazer')?under:top,is('blazer')?.98:1.03,is('shirt','blazer','coat','track','leather')||is('puffer')&&!hood)
  set(Fabric.Lapel,top,1.1,is('blazer')||coat&&!scarf)
  set(Fabric.Tie,pick([0x6e2630,0x27395c,0x3b3b40,0x5d5a35]),1,suit&&!female&&rng()<.6)
  set(Fabric.Scarf,pick(scarves),1,scarf)
  set(Fabric.Zip,rng()<.5?0x4d4b48:0xd9d5ca,.88,!open&&(is('puffer','track','leather')||is('hoodie')&&rng()<.6))
  set(Fabric.Hoodie,top,.94,hood)
  set(Fabric.Trousers,legs)
  set(Fabric.Cuff,legs,denim&&rng()<.35?1.7:.93,!gown&&!skirt)
  set(Fabric.Drape,skirt?pick(chinos.concat(dresses)):top,skirt?1:.96,gown||skirt||coat)
  const boot=(gown||skirt||female&&coat)&&rng()<.6||!female&&coat&&rng()<.25
  set(Fabric.Shoe,suit||coat||boot?pick(smart):pick(shoes))
  data.copyWithin(Fabric.Boot*4,Fabric.Shoe*4,Fabric.Shoe*4+3);data[Fabric.Boot*4+3]=boot?1:0
  set(Fabric.Sole,suit||coat||boot?0x2b2421:0xeae3da,rng()<.78?.88:.16)
  set(Fabric.Belt,0x49332b)
  set(Fabric.Band,0x2a2e37,.85,rng()<.58)
  set(Fabric.Backpack,pick([0x27313d,0x3e342d,0x982a25,0x4b4a39,0x1e1f24]),.95,backpack)
  set(Fabric.Buckle,0x74766d,1,backpack)
  set(Fabric.Tag,pick(accents),.88,backpack)
  set(Fabric.Glasses,0x212125,1,glasses)
  set(Fabric.Lens,rng()<.55?0x31383d:0x56453c,1,glasses)
  const crown=beanie?pick(scarves):pick(accents)
  set(Fabric.Hat,crown,1,cap||beanie);set(Fabric.Brim,crown,.94,cap);set(Fabric.Fold,crown,.93,beanie)
  set(Fabric.Beard,hair,.93,!female&&rng()<.39)
  set(Fabric.Earrings,0xefcb74,1,female&&!beanie&&rng()<.55)
  set(Fabric.Bag,pick([0x482b22,0x976047,0x6f312b,0x1d2021]),1,female&&!backpack&&rng()<.5)
  set(Fabric.ChestPatch,pick(accents),1,is('tee','track','puffer')&&rng()<.45)
  set(Fabric.Phone,0x151519,1,phone);set(Fabric.Screen,0xc4d8ef,1,false)
  set(Fabric.Shopper,pick([0xb98f62,0xece8e0,0x9e2e2b,0x2f5a4c,0x2a2c31]),1,habit==='bag')
  set(Fabric.Cup,0xf0ebe2,1,false)
  const scale=(female?.91:.96)+rng()*.104
  const elder=rng()<.17,heavy=Math.max(0,rng()*1.5-.62)*(elder?1.25:1)
  const width=(female?.875:.90)+rng()*.085+heavy*.04
  if(elder)for(const id of [Fabric.Hair,Fabric.Beard])set(id,pick([0x9b9792,0xbdb8b0,0x77736f]),1,!!data[id*4+3])
  const loose=female?rng()<.63:!cap&&!beanie&&rng()<.5,crop=data.slice(Fabric.Hair*4,Fabric.Hair*4+3)
  data.set(crop,Fabric.LongHair*4);data[Fabric.LongHair*4+3]=loose?1:0
  data.set(crop,Fabric.TiedHair*4);data[Fabric.TiedHair*4+3]=!loose&&!beanie?1:0
  const weave=outfit==='tee'||outfit==='knit'?(rng()<.36?(rng()<.5?Weave.Band:Weave.Breton):0):
    is('shirt')&&rng()<.42||coat&&rng()<.16?Weave.Check:0
  set(Fabric.Pattern,pick(coat?[0x3b3330,0x2b2f38]:[0xe1dacf,0xece6df,0xb1b4ad,0x23334a,0x842924,0x363d47]),.86)
  data[Fabric.Pattern*4+3]=weave
  const bald=!female&&!cap&&!beanie&&rng()<(elder?.4:.09)
  if(bald)data[Fabric.LongHair*4+3]=0
  const cut=gown||skirt?-.0065:is('track')?.006:suit?.003:female?(rng()<.5?-.005:rng()*.015):-.002+rng()*.012
  const volume=is('puffer')?.024:coat?.013:is('leather','blazer','track')?.009:is('hoodie')?.007:rng()*.004
  // Fraction of the full drape: thigh-length skirt to a coat below the knee.
  const hem=gown?.72+rng()*.28:skirt?.62+rng()*.4:long?.86+rng()*.16:.52+rng()*.12
  data.set([heavy,cut,volume,hem],Fabric.Build*4)
  data.set([.965+rng()*.085,female?-1+rng()*.7:-.3+rng()*1.3,female?(rng()<.36?.42:.8+rng()*.45):1,bald?1:cap||beanie?2:0],Fabric.Shape*4)
  const cutOf=is('blazer')||coat&&!scarf?TopStyle.Blazer:open?TopStyle.Open:is('shirt')?TopStyle.Buttoned:TopStyle.Plain
  const cloth=is('puffer')?Finish.Puffer:is('leather')?Finish.Leather:coat||is('blazer')?Finish.Wool:Finish.Knit
  data.set([cutOf,denim&&!gown&&!skirt?LegStyle.Denim:is('track')?LegStyle.Track:LegStyle.Plain,cloth,gown||skirt?1:0],Fabric.Style*4)
  data.set([0,.3,.3,0],Fabric.Act*4)
  set(Fabric.Tip,0xb0141d,1,false);set(Fabric.Bobble,0xf4f1ea,1,false)
  // The seed alone decides who wears a Santa hat, whatever else they have on.
  if(season.on&&random(seed+9041)()<.3){
    set(Fabric.Hat,0xb0141d);set(Fabric.Tip,0xb0141d,.96);set(Fabric.Fold,0xf4f1ea);set(Fabric.Bobble,0xf4f1ea)
    data[Fabric.Brim*4+3]=data[Fabric.TiedHair*4+3]=0
    if(!bald)data[Fabric.Shape*4+3]=2
  }
  return {seed,female,scale,width,stride:1.32*scale,phone,habit,colors:data}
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
function hinge(k:Bone,parent:Bone,x:number,y:number,z:number,q:T.Quaternion){
  const p=point.set(x,y,z).applyMatrix4(matrices[parent]),m=matrices[k],e=m.elements
  m.makeRotationFromQuaternion(q)
  e[12]=p.x-e[0]*x-e[4]*y-e[8]*z
  e[13]=p.y-e[1]*x-e[5]*y-e[9]*z
  e[14]=p.z-e[2]*x-e[6]*y-e[10]*z
}
const chestTurn=new T.Quaternion(),upperTurn=new T.Quaternion(),lowerTurn=new T.Quaternion()
const nod={pitch:0,yaw:1,tilt:0}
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
  chestTurn.copy(quat)
  headPose(a,nod)
  joint(Bone.Head,Bone.Chest,0,1.518,-.014,-.062-.031*idle*(1-p)-.08*alarm+nod.pitch,-gaze*nod.yaw+.03*move,lean+.019*idle+nod.tilt)
  for(const s of [-1,1]){
    leg(s,look.female,s<0?t:(t+.5)%1,p,look.stride/look.scale,a.slope)
    const k=s<0?Bone.LBicep:Bone.RBicep
    const x=s*(look.female?.205:.221)
    const swing=move*s
    const upper=-.096+swing*(.31+.21*run)-.23*alarm
    const lower=upper+.19+.057*p+.43*run+.45*alarm
    const roll=s*(.03+.018*idle+.035*p+.33*alarm)
    upperTurn.setFromEuler(rotation.set(upper,turn*.4,roll,'YXZ'))
    lowerTurn.setFromEuler(rotation.set(lower,.02,roll-s*.115,'YXZ'))
    gestureArm(a,s,clock,chestTurn,upperTurn,lowerTurn)
    hinge(k,Bone.Chest,x*.868,1.414,0,upperTurn)
    hinge(k+1,k,x,1.12,.014,lowerTurn)
  }
}

const usual=matrices.map(()=>new T.Matrix4())
// The parts of the body that can touch the ground: bone, point and thickness.
const touching:[Bone,number,number,number,number][]=[
  [Bone.Head,0,1.67,0,.12],[Bone.Chest,0,1.42,.02,.13],[Bone.Hips,0,.95,.02,.14],
  [Bone.LThigh,-.085,knee,0,.06],[Bone.RThigh,.085,knee,0,.06],
  [Bone.LFoot,-.085,0,.05,0],[Bone.RFoot,.085,0,.05,0],[Bone.LFoot,-.085,0,-.17,0],[Bone.RFoot,.085,0,-.17,0]
]
/** Where a dodge puts the figure, from its feet: turned over, raised and shifted along its heading. */
const placed={pitch:0,rise:0,shift:0}
function dodgePose(a:Figure,d:Dodge,clock:number){
  const w=blend(d)
  walkerPose(a,clock)
  for(let i=0;i<usual.length;i++)usual[i].copy(matrices[i])
  const s=stanceAt(d.roll,d.age),female=a.appearance.female
  bone(Bone.Hips,0,hips,0,0,hips,0,s.bend*.3,0,0)
  joint(Bone.Chest,Bone.Hips,0,1.086,0,s.bend,0,0)
  // The chin goes down to the chest in a roll and stays up in a leap.
  joint(Bone.Head,Bone.Chest,0,1.518,-.014,s.bend*(d.roll?1.35:.4)-.04,0,0)
  for(const side of [-1,1]){
    const k=side<0?Bone.LThigh:Bone.RThigh,x=side*(female?.088:.082)
    const thigh=s.thigh+side*s.split,shin=s.shin+side*s.split*.6
    joint(k,Bone.Hips,x,hips,0,thigh,0,side*.05)
    joint(k+1,k,x,knee,0,shin,0,side*.03)
    // Flat on the ground, or pointing along the shin in the air.
    joint(k+2,k+1,x,ankle,0,mix(-s.pitch,shin-.5,clamp(s.lift*5+(d.roll?Math.sin(clamp(s.pitch/-twoPi)*Math.PI):0))),0,0)
    const arm=side<0?Bone.LBicep:Bone.RBicep,ax=side*(female?.205:.221)
    joint(arm,Bone.Chest,ax*.868,1.414,0,s.arm+side*s.split*.4,0,side*s.out)
    joint(arm+1,arm,ax,1.12,.014,s.fore+side*s.split*.4,0,side*s.out*.7)
  }
  for(let i=0;i<usual.length;i++){
    const e=matrices[i].elements,u=usual[i].elements
    for(let j=0;j<16;j++)e[j]=mix(u[j],e[j],w)
  }
  placed.pitch=s.pitch
  const sin=Math.sin(s.pitch),cos=Math.cos(s.pitch)
  let low=Infinity
  for(const [b,x,y,z,r] of touching){
    point.set(x,y,z).applyMatrix4(matrices[b])
    low=Math.min(low,point.y*cos-point.z*sin-r)
  }
  placed.rise=s.lift-low
  placed.shift=hips*sin
}

function pose(a:Figure,clock:number,data:Float32Array,row:number,motion:Motion,frame:number){
  if(a.delivery||a.fall)riderPose(matrices,a,clock)
  else if(a.dodge)dodgePose(a,a.dodge,clock)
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
  n+=previous.length
  data.set(a.appearance.colors,n)
  if(a.delivery)return
  const now=holding(a),act=n+Fabric.Act*4
  data[act]=now.speech;data[act+1]=now.right;data[act+2]=now.left;data[act+3]=now.screen
  data[n+Fabric.Phone*4+3]=now.phone?1:0
  data[n+Fabric.Screen*4+3]=now.screen>0?1:0
  data[n+Fabric.Cup*4+3]=now.cup?1:0
}

const entry=(part:Fabric)=>paletteStart+part
const jointCode=`
  attribute vec4 rig;
  attribute vec4 swell;
  attribute vec2 actor;
  uniform highp sampler2D crowdTex;
  vec4 palette(int i) {
    return texelFetch(crowdTex,ivec2(i,int(actor.x)),0);
  }
  mat4 boneMatrix(int id) {
    int a=id*3;
    return transpose(mat4(palette(a),palette(a+1),palette(a+2),vec4(0.,0.,0.,1.)));
  }
  mat4 skeleton(int past){
    mat4 m=boneMatrix(int(rig.x)+past);
    // Most vertices follow one bone. Only joints pay for the second.
    return rig.z>0.?m*(1.-rig.z)+boneMatrix(int(rig.y)+past)*rig.z:m;
  }
  // Fit the shared mesh to one person: waist, trouser cut, jacket volume,
  // face, hair length, relaxed or closed fingers, and the speaking jaw.
  vec3 tailor(vec3 p,int part,vec4 act){
    vec4 build=palette(${entry(Fabric.Build)});
    bool torso=rig.x<=${Bone.Chest}.;
    if(part==${Fabric.Trousers}||part==${Fabric.Cuff}){
      float leg=1.-smoothstep(.72,.92,p.y);
      p+=swell.xyz*build.y*leg*(1.+.8*smoothstep(.5,.1,p.y));
    }else if(part==${Fabric.Top}||part==${Fabric.Sleeve}||part==${Fabric.Drape}||part==${Fabric.Collar}){
      p+=swell.xyz*build.z*(part==${Fabric.Collar}?.4:part==${Fabric.Sleeve}?.66:1.)*smoothstep(1.49,1.40,p.y);
    }else if(part==${Fabric.Zip}||part==${Fabric.Lapel}||part==${Fabric.Hoodie}||part==${Fabric.ChestPatch}){
      p.z-=build.z*step(p.z,0.)*smoothstep(1.49,1.40,p.y);
    }else if(torso&&(part==${Fabric.Backpack}||part==${Fabric.Buckle}||part==${Fabric.Tag}||part==${Fabric.Bag})){
      // Packs, bags and their straps ride on top of a padded jacket.
      p.xz+=normalize(p.xz*vec2(1.,1.7)+vec2(0.,1e-5))*(build.z*smoothstep(1.49,1.40,p.y));
    }
    if(part==${Fabric.Drape})p.y=1.045-(1.045-p.y)*build.w;
    // Under a skirt, dress or coat tails the hem of the top is tucked in.
    if(part==${Fabric.Top}&&p.y<1.045&&palette(${entry(Fabric.Drape)}).a>0.)p.xz*=1.-.07*smoothstep(1.045,1.,p.y);
    if(torso&&p.y>.86&&p.y<1.4){
      float up=(p.y-1.075)/.135,girth=build.x*exp(-up*up);
      p.x*=1.+.13*girth;
      p.z-=girth*.058*smoothstep(.05,-.09,p.z);
    }
    if(rig.x==${Bone.Head}.){
      vec4 form=palette(${entry(Fabric.Shape)});
      p.x*=mix(1.,form.x,smoothstep(1.50,1.56,p.y))*(1.+.085*form.y*smoothstep(1.615,1.54,p.y)*step(p.z,.03));
      if(part==${Fabric.Nose}&&p.y>1.58)p.z-=.004*form.y;
      p.z-=form.y*.005*smoothstep(1.60,1.55,p.y)*step(p.z,-.05);
      if(part==${Fabric.LongHair}&&p.y<1.62)p.y=1.62-(1.62-p.y)*form.z;
      if(part==${Fabric.Mouth}){
        // The dark of the mouth hangs from the upper lip and opens down to the jaw.
        p.y-=act.x*.0105*clamp((1.5648-p.y)/.0056,0.,1.);
        p.z-=act.x*.0035;
      }else if(part!=${Fabric.Lips}&&p.y<1.589&&p.z<-.032)
        p.y-=act.x*.0105*smoothstep(1.589,1.558,p.y)*smoothstep(.08,.02,abs(p.x))*step(p.y,1.5655);
    }else if(part==${Fabric.Skin}&&p.y<.788&&rig.x>=${Bone.LBicep}.){
      float side=sign(p.x),t=.788-p.y,a=min(t*15.,1.5)*(side>0.?act.y:act.z);
      float dx=p.x-side*.213;
      p.x=side*.213+dx*cos(a)-side*t*sin(a);
      p.y=.788-t*cos(a)-side*dx*sin(a);
    }
    return p;
  }
  // Cloth hangs straight from the hips. A thigh that swings far enough to
  // reach it pushes it out, as a knee does to a coat, and no further.
  mat3 hang=mat3(1.);
  // Where the front (way -1) or back (way 1) of a thigh crosses the height
  // of a hanging cloth point, with two centimetres to spare.
  float thighReach(mat4 thigh,vec3 p,float level,float way){
    vec3 s=(thigh*vec4(p.x,p.y,way*.11,1.)).xyz;
    float along=clamp((s.y-level)/max(thigh[1].y,.5),-.3,p.y-.47);
    return s.z-thigh[1].z*along;
  }
  vec3 drape(int past,vec3 p){
    mat4 hips=boneMatrix(${Bone.Hips}+past);
    vec3 h=(hips*vec4(p,1.)).xyz;
    hang=mat3(hips);
    if(p.y>.95)return h;
    mat4 left=boneMatrix(${Bone.LThigh}+past),right=boneMatrix(${Bone.RThigh}+past);
    float lf=thighReach(left,p,h.y,-1.),rf=thighReach(right,p,h.y,-1.);
    float lb=thighReach(left,p,h.y,1.),rb=thighReach(right,p,h.y,1.);
    float facing=smoothstep(.07,-.07,p.z);
    float pushed=(mix(max(h.z,max(lb,rb)),min(h.z,min(lf,rf)),facing)-h.z)*smoothstep(.95,.9,p.y);
    h.z+=pushed;
    // A pushed panel leans with the thigh behind it, and is lit that way.
    float lean=.6*min(abs(pushed)/.08,1.);
    if(lean>0.)hang=hang*(1.-lean)+mat3(facing>.5?(lf<rf?left:right):(lb>rb?left:right))*lean;
    return h;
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
// What a vertex hands to the pixel shader is the expensive part on tile-based
// GPUs. Pass only the person's row and the garment, and let the pixels that
// need a lining, a weave or a tie look them up in the same small texture.
const wardrobeVaryings=(way:'out'|'in')=>`
  varying vec2 lights;
  varying vec3 clothColor;
  // Whole triangles share these two numbers, so they travel as plain floats.
  // A flat output would put every crowd draw on the browser's slow path.
  varying vec2 wearing;         // x = palette row, y = garment part
  ${way==='in'?'#define wear ivec2(wearing+.5)':''}
`
// Openings, plackets, seams and weaves are painted in the garment's rest
// coordinates. They stay attached as it moves and add no geometry.
const wardrobeLookup=`
  uniform highp sampler2D crowdTex;
  vec4 wornStyle=vec4(0.);
  vec4 wardrobe(int entry){
    return texelFetch(crowdTex,ivec2(entry,wear.x),0);
  }
`
const wardrobePaint=`{
  vec3 cloth=clothColor;
  int garb=wear.y;
  vec3 at=garmentPoint;
  float across=abs(at.x),fine=fwidth(at.x)+.0008,rise=fwidth(at.y)+.0008;
  float front=step(at.z,-.02);
  bool shell=garb==${Fabric.Top}||garb==${Fabric.Drape};
  vec4 style=vec4(0.);
  if(shell||garb==${Fabric.Sleeve}||garb==${Fabric.Trousers}){
    style=wardrobe(${entry(Fabric.Style)});
    // A skirt or dress shares the cloth tube but has no coat opening.
    if(garb==${Fabric.Drape}&&style.w>.5)style.xz=vec2(0.);
    wornStyle=style;
  }
  int cut=int(style.x+.5);
  if(shell||garb==${Fabric.Sleeve}){
    vec4 stripe=wardrobe(${entry(Fabric.Pattern)});
    int weave=int(stripe.a+.5);
    if(weave==${Weave.Band}){
      float edge=abs(at.y-1.325+.006*sin(at.x*23.0+at.z*12.0));
      float band=1.0-smoothstep(.047,.051,edge);
      band+=1.0-smoothstep(.002,.006,abs(edge-.063));
      cloth=mix(cloth,stripe.rgb,.85*band*step(1.,at.y));
    }else if(weave==${Weave.Breton}){
      float t=abs(fract(at.y/.036)-.5)*.036;
      cloth=mix(cloth,stripe.rgb,.8*mix(smoothstep(.0065+rise,.0065-rise,t),.36,smoothstep(.006,.02,rise)));
    }else if(weave==${Weave.Check}){
      float around=atan(at.x,-at.z)*.16;
      if(garb==${Fabric.Sleeve})around=at.z;
      vec2 grid=abs(fract(vec2(around,at.y)/.066)-.5);
      vec2 line=smoothstep(.17,.13,grid)*.42+smoothstep(.03,.012,abs(grid-.36))*.3;
      cloth=mix(cloth,stripe.rgb,mix((line.x+line.y)*.72,.25,smoothstep(.012,.04,rise)));
    }
  }
  if(shell&&front>0.&&cut>0){
    vec3 shirt=wardrobe(${entry(Fabric.Shirt)}).rgb*(.72+.28*smoothstep(.0,.05,across));
    if(cut==${TopStyle.Blazer}){
      float v=(at.y-1.205)*.285-across;
      float inside=smoothstep(-fine,fine,v)*step(1.,at.y);
      vec4 necktie=wardrobe(${entry(Fabric.Tie)});
      if(necktie.a>.5)shirt=mix(shirt,necktie.rgb,smoothstep(fine,-fine,across-.016-.012*smoothstep(1.42,1.2,at.y)));
      cloth=mix(cloth*(1.-.34*smoothstep(.012,.0,abs(v))),shirt,inside);
      // Overlapping front edge and two buttons.
      float seam=smoothstep(.003+fine,.001,abs(at.x-.012))*step(at.y,1.205);
      float dot0=min(length(vec2(at.x+.006,at.y-1.17)),length(vec2(at.x+.006,at.y-1.075)));
      cloth*=1.-.5*seam;
      cloth*=1.-.62*smoothstep(.0085+fine,.0065,dot0);
    }else if(cut==${TopStyle.Open}){
      float gap=.026+.03*smoothstep(1.24,1.47,at.y)+.022*smoothstep(1.12,.9,at.y)-across;
      cloth=mix(cloth*(1.-.45*smoothstep(.014,.0,abs(gap))),shirt*(1.-.45*smoothstep(.02,.0,gap)),smoothstep(-fine,fine,gap));
    }else if(cut==${TopStyle.Buttoned}){
      float edge=smoothstep(.0025+fine,.0008,abs(across-.014));
      float knob=length(vec2(at.x,(fract(at.y/.085)-.5)*.085));
      cloth*=1.-.23*edge;
      cloth=mix(cloth,cloth*.42+.05,smoothstep(.0055+fine,.004,knob));
    }
  }
  if(garb==${Fabric.Trousers}||garb==${Fabric.Sleeve}){
    int kind=int(style.y+.5);
    float outer=smoothstep(.55,.72,sign(at.x)*garmentNormal.x);
    if(kind==${LegStyle.Track}){
      float off=at.z-(garb==${Fabric.Sleeve}?-.02:.006),t=min(abs(off),abs(abs(off)-.015));
      cloth=mix(cloth,vec3(.79,.78,.74),outer*smoothstep(.0044+fwidth(at.z),.0036,t));
    }else if(kind==${LegStyle.Denim}&&garb==${Fabric.Trousers}){
      float leg=across-.085;
      float worn=exp(-pow2(leg/.034))*front*(exp(-pow2((at.y-.72)/.13))+.62*exp(-pow2((at.y-.49)/.05)));
      cloth*=1.+.62*worn;
      cloth*=1.-.32*outer*smoothstep(.0035+fwidth(at.z),.001,abs(at.z-.006));
      cloth*=1.-.3*front*smoothstep(.004+rise,.001,abs(at.y-.885+(across-.06)*.42))*step(.035,across)*step(across,.135);
    }
  }
  diffuseColor.rgb*=cloth;
}`
function skinMaterial(data:T.DataTexture,depth=false,rain={value:0}){
  const m=depth?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):
    new T.MeshStandardMaterial({roughness:.86,metalness:.015})
  m.customProgramCacheKey=()=>depth?'walkDepth':'walk'
  m.userData.noSnow=true
  m.onBeforeCompile=program=>{
    program.uniforms.crowdTex={value:data}
    program.vertexShader=jointCode+(depth?'':wardrobeVaryings('out'))+program.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        int part=int(rig.w);
        vec4 tint=palette(${paletteStart}+part);
        // A garment this person is not wearing collapses to one point. Skip
        // its joints altogether, for this frame and the previous one.
        bool worn=tint.a>0.;
        mat4 pose=mat4(1.);
        vec3 fitted=vec3(0.),draped=vec3(0.);
        bool hung=false;
        float graspWidth=0.;
        if(worn){
          vec4 act=palette(${entry(Fabric.Act)});
          bool hand=position.y<.856&&part==${Fabric.Skin}&&rig.x>=${Bone.LBicep}.;
          if(hand){
            vec4 glove=palette(${entry(Fabric.Glove)});
            graspWidth=glove.a;
            if(graspWidth>0.)tint.rgb=glove.rgb;
          }
          fitted=graspWidth>0.?position:tailor(position,part,act);
          hung=part==${Fabric.Drape};
          if(hung){draped=drape(0,fitted);pose=mat4(hang);}
          else pose=skeleton(0);
          ${depth?'':`
            lights.y=part==${Fabric.Screen}?act.w:rig.x==${Bone.Head}.?-act.w*smoothstep(-.02,-.09,position.z)*smoothstep(1.76,1.6,position.y):0.;
          `}
        }${depth?'':`else lights.y=0.;
        clothColor=swell.w*tint.rgb;
        lights.x=actor.y;
        wearing=vec2(actor.x,rig.w);
        if(worn&&(part==${Fabric.Top}||part==${Fabric.Sleeve}||part==${Fabric.Drape}||part==${Fabric.Collar}||part==${Fabric.Lapel})){
          vec4 style=palette(${entry(Fabric.Style)});
          // A skirt or dress keeps its plain weave. Jackets set the finish.
          if(part!=${Fabric.Drape}||style.w<.5){
            if(style.z==${Finish.Puffer}.)garmentFinish.yzw=vec3(.46,0.,.1);
            if(style.z==${Finish.Leather}.)garmentFinish=vec4(4.,.41,0.,.3);
            if(style.z==${Finish.Wool}.)garmentFinish.yzw=vec3(.93,0.,.42);
          }
        }
        if(part==${Fabric.Hair}&&position.y>1.53&&(position.y>1.67||position.z>-.07)){
          float scalp=palette(${entry(Fabric.Shape)}).w;
          if(scalp>1.5&&position.y>1.66)fitted*=vec3(.93,.994,.9);
          else if(scalp>.5&&scalp<1.5){
            clothColor=palette(${entry(Fabric.Skin)}).rgb*(.55+.45*swell.w);
            garmentFinish=vec4(0.,.44,0.,.15);
            fitted*=vec3(.965,1.,.965);fitted.y-=.004;
          }
        }`}
      `)
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        objectNormal=mat3(pose)*objectNormal;
      `)
      .replace('#include <begin_vertex>',`
        vec3 transformed=vec3(0.);
        ${depth?'':'vec3 motionLocal=vec3(0.);'}
        if(worn){
          transformed=hung?draped:(pose*vec4(fitted,1.)).xyz;
          if(graspWidth>0.)transformed=grasp(pose,transformed,graspWidth);
          ${depth?'':`
            if(hung)motionLocal=drape(${Bone.Count},fitted);
            else{
              mat4 oldPose=skeleton(${Bone.Count});
              motionLocal=(oldPose*vec4(fitted,1.)).xyz;
              if(graspWidth>0.)motionLocal=grasp(oldPose,motionLocal,graspWidth);
            }
          `}
        }
      `)
    if(depth)return
    program.fragmentShader=wardrobeVaryings('in')+wardrobeLookup+program.fragmentShader
      .replace('#include <color_fragment>',wardrobePaint)
      // Stitched channels of a padded jacket catch light in rows.
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        if(wornStyle.z==${Finish.Puffer}.&&(wear.y==${Fabric.Top}||wear.y==${Fabric.Sleeve})){
          float row=(garmentPoint.y+(wear.y==${Fabric.Sleeve}?.02:0.))/.066,puff=fract(row)-.5;
          float detail=1.-smoothstep(.16,.5,fwidth(row));
          normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*puff*1.15*detail);
          diffuseColor.rgb*=1.-.42*detail*smoothstep(.4,.5,abs(puff));
        }
      `)
    // Local ceiling spill for customers in the aisle. A single instance
    // weight avoids adding dynamic point lights to every street material.
    // A phone lights its own screen and, faintly, the face above it.
    program.fragmentShader=program.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float upLight=clamp((normal*mat3(viewMatrix)).y*.51+.48,.12,1.);
      totalEmissiveRadiance+=diffuseColor.rgb*lights.x*upLight*vec3(.81,.74,.64);
      totalEmissiveRadiance+=lights.y>0.?vec3(.34,.44,.58)*lights.y:diffuseColor.rgb*vec3(.055,.075,.105)*-lights.y;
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

const secondary=new Set(['Yugo • rear view','Reflected street','Street environment'])

export class Ensemble {
  root=new T.Group()
  private weather={value:0}
  private data=new Float32Array(width*capacity*4)
  private tex=new T.DataTexture(this.data.subarray(0,width*initialRows*4),width,initialRows,T.RGBAFormat,T.FloatType)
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
      const {geometry,visible,shadow}=crowdMesh(Boolean(sex),lod)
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
      if(!shadow)continue
      const clip=mesh.onBeforeShadow,restore=mesh.onAfterShadow
      mesh.onBeforeShadow=(...args)=>{clip.apply(mesh,args);geometry.setDrawRange(visible,shadow)}
      mesh.onAfterShadow=(...args)=>{restore.apply(mesh,args);geometry.setDrawRange(0,visible)}
      // Mirror glass, wet asphalt and the reflection probe are small or
      // blurred. They get the shadow maps' simpler body too.
      const cull=mesh.onBeforeRender,reset=mesh.onAfterRender
      mesh.onBeforeRender=(...args)=>{
        cull.apply(mesh,args)
        if(secondary.has(args[0].getRenderTarget?.()?.texture.name??''))geometry.setDrawRange(visible,shadow)
      }
      mesh.onAfterRender=(...args)=>{reset.apply(mesh,args);geometry.setDrawRange(0,visible)}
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
  draw(people:Figure[],clock:number,eye:{x:number,z:number,heading?:number},rain=0,deliveries:readonly Figure[]=[],food:readonly Food[]=[]){
    this.weather.value=rain
    this.frame++
    this.groups.forEach((m,i)=>{m.count=0;m.castShadow=i%3<2&&!lowGraphics.on})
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
    const reach=lowGraphics.on?75:210,plain=lowGraphics.on?.2:1
    for(let i=0;i<people.length+deliveries.length&&admitted<capacity;i++){
      const a=i<deliveries.length?deliveries[i]:people[i-deliveries.length]
      const dx=a.x-eye.x,dz=a.z-eye.z
      if(!a.delivery&&dx*dx+dz*dz>reach**2)continue
      const ahead=dx*sn-dz*cs,side=Math.abs(dx*cs+dz*sn)
      this.ordered[side<ahead*.75?0:side<ahead*1.14?1:2].push(a)
      admitted++
    }
    for(const list of this.ordered)for(const a of list){
      const d=(a.x-eye.x)**2+(a.z-eye.z)**2
      const look=a.appearance,mesh=this.groups[(look.female?3:0)+(d<14**2*plain?0:d<43**2*plain?1:2)]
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
      t.rotation.set(a.delivery?.pitch??a.fall?.pitch??0,-a.heading,a.delivery?.roll??0,'YXZ')
      if(a.dodge&&!a.fall){
        t.rotation.x=placed.pitch
        t.position.x+=placed.shift*look.scale*Math.sin(a.heading)
        t.position.y+=placed.rise*look.scale
        t.position.z-=placed.shift*look.scale*Math.cos(a.heading)
      }
      t.scale.set(look.scale*look.width,look.scale,look.scale)
      t.updateMatrix()
      mesh.setMatrixAt(slot,t.matrix)
      if(a.delivery)this.gear!.add(a.delivery,t.matrix,matrices,motion.id,d)
      else if(d<98**2&&!a.fall&&!a.dodge){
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
    this.gear?.spill(food,eye)
    this.gear?.finish()
    for(const batch of this.bounds)batch.update()
    // One row per actor, sampled with texelFetch. Keep the same backing
    // array and shader uniforms when a larger crowd needs the full texture.
    if(n>this.tex.image.height){
      this.tex.dispose()
      this.tex.image={data:this.data,width,height:capacity}
    }
    if(n)this.tex.needsUpdate=true
    for(const mesh of this.groups){
      mesh.visible=!!mesh.count
      if(mesh.count){
        uploadInstances(mesh.instanceMatrix,mesh.count)
        uploadInstances(mesh.geometry.getAttribute('actor') as T.InstancedBufferAttribute,mesh.count)
      }
    }
    uploadInstances(this.contact.instanceMatrix,this.contact.count)
    uploadInstances(this.contact.geometry.getAttribute('contactStrength') as T.InstancedBufferAttribute,this.contact.count)
  }
  dispose(){
    this.gear?.dispose()
    this.root.removeFromParent()
    for(const m of this.groups){m.geometry.dispose();m.dispose()}
    this.solid.dispose();this.depth.dispose();this.tex.dispose()
    this.contact.geometry.dispose();this.contact.material.map?.dispose();this.contact.material.dispose();this.contact.dispose()
  }
}
