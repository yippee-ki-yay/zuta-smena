import * as T from 'three'
import {lampHeader} from '../lighting'
import {Builder,add,mul,sub,unit,cross,type P} from '../mesh'
import {geometry,type Palette} from '../materials'
import {random,clamp,mix} from '../geo'

// The trees of Novi Beograd: seven crowns with their own outline, a clipped
// hedge and a loose bush. Leaves and bark share one sheet and one material,
// so a species costs a single draw per distance band.
export const LINDEN=0,BROAD=1,POPLAR=2,BIRCH=3,WILLOW=4,PINE=5,SPRUCE=6,HEDGE=7,BUSH=8
export const names=['linden','broad crown','poplar','birch','willow','black pine','spruce','hedge','bush']
/** Crown width of each model while it is one unit high. */
const spread=[.62,1,.25,.44,.96,.54,.46,1,1]
export interface Plant {x:number;y:number;z:number;h:number;w:number;novi:number;turn:number;hue:[number,number,number]}

const leafKind=0,barkKind=1
const SHEET_W=2048,SHEET_H=1024
type Cell=[number,number,number,number]
const cell=(i:number):Cell=>[(i%4*512+3)/SHEET_W,1-(Math.floor(i/4)*512+509)/SHEET_H,(i%4*512+509)/SHEET_W,1-(Math.floor(i/4)*512+3)/SHEET_H]
const dense:Cell=[1536.5/SHEET_W,1-765/SHEET_H,2047.5/SHEET_W,1-515/SHEET_H]
const strip=(i:number):Cell=>[(1536+i*128+4)/SHEET_W,1-1020/SHEET_H,(1536+i*128+124)/SHEET_W,1-772/SHEET_H]

class Plantlet extends Builder{
  /** A spray centred on `at`, spanned by the half vectors u and v. */
  spray(at:P,u:P,v:P,[a,b,c,d]:Cell,heart:P,shade:number,low=.7){
    const k=this.size
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const p=add(at,add(mul(u,i),mul(v,j)))
      const n=unit(add(unit(sub(p,heart)),[0,.22,0]))
      this.vert(p,n,i<0?a:c,j<0?b:d,0xffffff,leafKind,shade*(j<0?low:1))
    }
    this.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  /** Tapering limb through `line`, one length of bark per joint. */
  limb(line:P[],radii:number[],bark:number,sides:number,ao=1){
    const [a,b,c,d]=strip(bark)
    let above=0
    line.forEach((p,i)=>{
      const axis=unit(sub(line[Math.min(i+1,line.length-1)],line[Math.max(0,i-1)]))
      const u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u),k=this.size
      for(let j=0;j<=sides;j++){
        const t=j/sides*6.2832,n=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)))
        // Mirrored around the stem, so the bark closes without a seam.
        this.vert(add(p,mul(n,radii[i])),n,mix(a,c,1-Math.abs(1-2*j/sides)),i%2?d:b,0xffffff,barkKind,i?ao:ao*.72)
        if(i&&j<sides)this.indices.push(above+j,k+j,k+j+1,above+j,k+j+1,above+j+1)
      }
      above=k
    })
  }
}
const turn=(a:number,r:number,y:number):P=>[Math.cos(a)*r,y,Math.sin(a)*r]

interface Shape {
  bark:number;leaf:number;low:number;high:number;girth:number
  sprays:[number,number,number];size:number;tall?:number
  outline:(t:number)=>number
  /** 0 hangs the sprays like curtains, 1 lays them on the crown. */
  lay:number;roll:number;limbs:number;lean?:number;core?:number
}
const oval=(t:number,widest:number,top:number)=>Math.sqrt(Math.max(.02,1-((t-widest)/(t>widest?top-widest:widest+.13))**2))
const shapes:Shape[]=[
  {bark:0,leaf:0,low:.34,high:.95,girth:.017,sprays:[58,21,8],size:.17,outline:t=>oval(t,.36,1.1),lay:.7,roll:3.6,limbs:5,core:.7},
  {bark:3,leaf:5,low:.42,high:.93,girth:.018,sprays:[62,23,9],size:.21,outline:t=>oval(t,.42,1.12),lay:.75,roll:3.8,limbs:8,core:.68},
  {bark:0,leaf:1,low:.13,high:.96,girth:.013,sprays:[46,18,7],size:.12,tall:1.45,outline:t=>oval(t,.3,1.06)**.8,lay:.25,roll:.5,limbs:0,core:.55},
  {bark:1,leaf:2,low:.33,high:.95,girth:.011,sprays:[44,17,7],size:.15,tall:1.1,outline:t=>oval(t,.26,1.05),lay:.18,roll:.24,limbs:6,core:.6},
  {bark:0,leaf:3,low:.3,high:.9,girth:.022,sprays:[46,18,8],size:.2,tall:1.5,outline:t=>oval(t,.2,1.12),lay:.05,roll:.2,limbs:6,core:.78},
  {bark:2,leaf:4,low:.36,high:.96,girth:.015,sprays:[40,16,7],size:.155,tall:.8,outline:t=>oval(t,.24,1.09)*(.8+.2*Math.sin(t*17)),lay:.95,roll:.8,limbs:7,core:.72},
  {bark:2,leaf:6,low:.05,high:.97,girth:.014,sprays:[46,20,9],size:.2,tall:.62,outline:t=>1.06-t,lay:.35,roll:.24,limbs:0,lean:.55,core:.62}
]
function tree(kind:number,level:number){
  const b=new Plantlet(),s=shapes[kind],D=spread[kind],rng=random(4021+kind*517)
  const sides=[7,4,3][level],top=mix(s.low,s.high,kind===BROAD||kind===WILLOW?.52:.86)
  const bend=(y:number):P=>[Math.sin(y*5+kind)*.012*(1+D),y,Math.cos(y*4.1+kind*2)*.011*(1+D)]
  const base=bend(0),fork=mix(.05,s.low+.12,.8)
  if(level<2)b.limb([[base[0],-.035,base[2]],[base[0],.035,base[2]],bend(fork*.62),bend(fork),bend(mix(fork,top,.5)),bend(top)],
    [s.girth*1.75,s.girth*1.08,s.girth*.92,s.girth*.8,s.girth*.5,.002],s.bark,sides)
  else b.limb([[base[0],-.035,base[2]],bend(fork),bend(top)],[s.girth*1.25,s.girth*.9,.003],s.bark,sides)
  const heart:P=[0,mix(s.low,s.high,.38),0]
  if(level<2)for(let i=0;i<s.limbs;i++){
    if(level&&i%2)continue
    const a=i*2.4+rng()*.4,f=i/s.limbs,from=bend(mix(fork*.86,top,f*.75)),t=mix(.28,.86,f)
    const r=s.outline(t)*D*.38,y=Math.max(from[1]+.05,mix(s.low,s.high,t)-(kind===PINE?.06:.02))
    const end=turn(a,r,kind===PINE?from[1]+.05+f*.05:y)
    const knee=add(mul(add(from,end),.5),[0,kind===WILLOW?.07:-.02,0]),g=s.girth*mix(.55,.3,f)
    b.limb([from,knee,end],[g,g*.68,.0015],s.bark,level?3:4,.85)
  }
  const n=s.sprays[level],size=s.size*(level===0?1:level===1?1.5:2.12)
  for(let i=0;i<n;i++){
    const t=clamp((i+.5)/n+(rng()-.5)*.05),a=i*2.39996+rng()*.5
    // Two layers: an outer shell, and a sparse core which closes the gaps.
    // Boughs push the shell out in some directions and leave bays in others.
    const bough=kind===SPRUCE?0:Math.sin(a*2+t*8+kind)*.55+Math.sin(a*3-t*5+2*kind)*.45
    const inner=i%4===3,r=s.outline(t)*D*.5*(inner?.34:s.core!*mix(.9,1.08,rng())*(1+.24*bough))
    const scale=size*mix(.84,1.16,rng())*(kind===SPRUCE?mix(.42,1.25,1-t):kind===POPLAR?mix(1.05,.72,t):mix(.82,1.06,s.outline(t)))
    const y=mix(s.low,s.high,t)+(s.lay>.6?.035*bough:0),at=turn(a,r,y)
    // Face outwards, tipped towards the sky near the crown's top.
    const pitch=clamp(s.lay*(t*1.1-.2)+(s.lean??0)+(rng()-.5)*.7*s.lay,-.5,.95)
    const yaw=a+(rng()-.5)*(kind===SPRUCE?.3:1.1),roll=(rng()-.5)*s.roll
    const side:P=[-Math.sin(yaw),0,Math.cos(yaw)],up:P=[-Math.cos(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.sin(yaw)*Math.sin(pitch)]
    const u=add(mul(side,Math.cos(roll)),mul(up,Math.sin(roll))),v=add(mul(up,Math.cos(roll)),mul(side,-Math.sin(roll)))
    const light=mix(.8,1.04,clamp(t*.85+.18))*(inner?.78:1)*(.97+.1*bough)
    // Curtains hang from the crown instead of being centred on it.
    if(kind===WILLOW)at[1]-=mix(.02,.2,1-t)
    b.spray(at,mul(u,scale),mul(v,scale*(s.tall??1)),cell(kind===BROAD&&i%5>1?0:s.leaf),heart,light,kind===SPRUCE?1:.8)
  }
  return b
}
/** Two and a half metres of clipped hedge, ready to be set end to end. */
function hedge(level:number){
  const b=new Plantlet(),rng=random(88),[a,c,d,e]=dense
  const rim:[number,number,number][]=[[.5,-.12,.5],[.53,.6,.8],[.36,.98,1],[-.36,1,1],[-.53,.6,.8],[-.5,-.12,.5]]
  for(let i=0;i<5;i++){
    const [z,y,s]=rim[i],[q,w,l]=rim[i+1],k=b.size,ny=i===2?1:i%4===0?.12:.6
    const n=unit([0,ny,i<2?1:i>2?-1:0]),v0=i===2?.2:i%4===0?0:.62,v1=i===2?.9:i%4===0?.62:1
    for(const [x,u] of [[-.5,a],[.5,d]]){
      b.vert([x,y,z],n,u,mix(c,e,i<3?v0:v1),0xffffff,leafKind,s*.95)
      b.vert([x,w,q],n,u,mix(c,e,i<3?v1:v0),0xffffff,leafKind,l*.95)
    }
    b.indices.push(k,k+2,k+3,k,k+3,k+1)
  }
  for(const x of [-.5,.5]){
    const k=b.size
    for(const [z,y,s] of rim)b.vert([x*1.02,y,z],[Math.sign(x),0,0],mix(a,d,(z+.55)*.33),mix(c,e,clamp(y)),0xffffff,leafKind,s*.8)
    for(let i=1;i<5;i++)b.indices.push(k,...(x>0?[k+i+1,k+i]:[k+i,k+i+1]))
  }
  if(!level)for(let i=0;i<9;i++){
    const x=(i+.5)/9-.5,s=i%3-1
    b.spray([x,s?.72:.98,s*.44],[.1,0,(rng()-.5)*.1],[0,.2,s*.12+(rng()-.5)*.1],cell(0),[x,.2,0],.95)
  }
  return b
}
function bush(level:number){
  const b=new Plantlet(),rng=random(93),[a,c,d,e]=dense,n=level?6:9,rows=level?2:3
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const t=i/n*6.2832,f=j/rows*1.45,r=.44*Math.cos(f)*(1+.17*Math.sin(t*3+j)+.1*Math.cos(t*2)),y=Math.sin(f)*.86-.05
    const p=turn(t,r,y)
    b.vert(p,unit([p[0],y*.9+.1,p[2]]),mix(a,d,1-Math.abs(1-2*i/n)),mix(c,e,j/rows),0xffffff,leafKind,mix(.42,.95,j/rows))
    if(j&&i){const k=b.size-1;b.indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}
  }
  const sprays=level?5:15
  for(let i=0;i<sprays;i++){
    const t=i*2.4,f=(i+.5)/sprays,r=.45*Math.cos(f*1.3),s=(level?.3:.2)*mix(.8,1.2,rng()),yaw=t+rng()-.5
    b.spray(turn(t,r,.2+f*.62),[-Math.sin(yaw)*s,(rng()-.5)*.1,Math.cos(yaw)*s],[-Math.cos(yaw)*s*.35,s*1.05,-Math.sin(yaw)*s*.35],cell(i%3?0:5),[0,.1,0],mix(.72,1,f))
  }
  return b
}
export const build=(kind:number,level:number)=>kind===HEDGE?hedge(level):kind===BUSH?bush(level):tree(kind,level)

// Same light on a thin leaf as in the rest of the city: a leaf passes some of
// the sun behind it. Bark, marked in the vertices, stays opaque.
const scattering=`
  #include <lights_physical_pars_fragment>
  void groveLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
    const in vec3 v,const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight lit){
    RE_Direct_Physical(light,p,n,v,coat,m,lit);
    float behind=saturate(.16-dot(n,light.direction))*(1.-groveBark);
    float forward=pow2(saturate(-dot(v,light.direction)));
    vec3 transmitted=m.diffuseColor*vec3(1.24,1.06,.58);
    lit.directDiffuse+=BRDF_Lambert(transmitted)*light.color*behind*(.3+.5*forward);
  }
  #undef RE_Direct
  #define RE_Direct groveLight
`
function foliage(mat:Palette){
  const m=new T.MeshStandardMaterial({map:mat.textures['novi-leaves'],roughness:.8,metalness:0,vertexColors:true,alphaTest:.45,side:T.DoubleSide})
  m.name='Novi Beograd • leaves and bark'
  m.customProgramCacheKey=()=>'noviGrove'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,mat.lamps.uniforms,{groveRain:mat.rain,night:mat.night})
    shader.vertexShader='attribute float kind; varying float groveBark; varying vec3 grovePoint;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        // The tint of a tree colours its leaves only.
        if(kind>.5)vColor.rgb=color.rgb;
        groveBark=kind;
      `)
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        grovePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      `)
    shader.fragmentShader='varying float groveBark; varying vec3 grovePoint; uniform float groveRain,night;\n'+lampHeader+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // Mipmaps average a spray towards half clear. Without this gain a
        // distant crown would dissolve.
        vec2 texel=vMapUv*vec2(2048.,1024.);
        float blur=max(dot(dFdx(texel),dFdx(texel)),dot(dFdy(texel),dFdy(texel)));
        diffuseColor.a*=1.+max(0.,.5*log2(blur))*.27;
        // A spray seen from its edge would smear into long streaks.
        vec3 plane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
        diffuseColor.a*=mix(smoothstep(.1,.34,abs(dot(plane,normalize(vViewPosition)))),1.,groveBark);
      `)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=roughness*(1.-groveRain*.3);
        diffuseColor.rgb*=1.-groveRain*mix(.1,.28,groveBark);
      `)
      .replace('#include <normal_fragment_maps>','normal*=faceDirection; nonPerturbedNormal=normal;')
      .replace('#include <lights_physical_pars_fragment>',scattering)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor*=mix(.42,.8,groveRain);
      `)
      .replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        float horizon=smoothstep(.015,.52,dot(normal,geometryViewDir));
        // Light scattered from leaf to leaf keeps a shaded crown green.
        reflectedLight.indirectDiffuse*=mix(1.85,1.,groveBark);
        reflectedLight.indirectSpecular*=horizon;
        reflectedLight.directSpecular*=horizon;
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=streetPool(grovePoint)*diffuseColor.rgb*1.3;
        #include <opaque_fragment>
      `)
  }
  return m
}

/** Squared distances where a plant changes to the next model. */
const near=60*60,middle=158*158,far=510*510,low=190*190
export class NoviGrove{
  readonly root=new T.Group()
  readonly meshes:T.InstancedMesh[][]=[]
  private body=new T.Object3D()
  constructor(mat:Palette){
    const material=foliage(mat)
    for(let kind=0;kind<names.length;kind++){
      const small=kind>=HEDGE
      this.meshes.push((small?[900,1500]:[240,700,1700]).map((room,level)=>{
        const mesh=new T.InstancedMesh(geometry(build(kind,level).finish()),material,room)
        mesh.setColorAt(0,new T.Color(1,1,1))
        mesh.name='Novi '+names[kind]+' / '+level
        mesh.castShadow=level===0;mesh.receiveShadow=level<2
        mesh.frustumCulled=false;mesh.count=0
        this.root.add(mesh)
        return mesh
      }))
    }
    this.root.name='Novi Beograd greenery'
  }
  clear(){for(const set of this.meshes)for(const mesh of set)mesh.count=0}
  /** Returns true for a plant close enough to deserve its contact shade. */
  put(t:Plant,d:number){
    const small=t.novi>=HEDGE
    if(d>(small?low:far))return false
    const level=d<near?0:small||d<middle?1:2,mesh=this.meshes[t.novi][level]
    if(mesh.count<mesh.instanceMatrix.count){
      const s=this.body,w=t.w/spread[t.novi]
      s.position.set(t.x,t.y,t.z);s.rotation.set(0,t.turn,0)
      s.scale.set(w,t.h,t.novi===HEDGE?.95:w);s.updateMatrix()
      mesh.setMatrixAt(mesh.count,s.matrix)
      mesh.instanceColor!.setXYZ(mesh.count++,...t.hue)
    }
    return level===0&&!small
  }
}
