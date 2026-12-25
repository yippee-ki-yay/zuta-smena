import {apron} from './apron'
import * as T from 'three'
import {lampHeader} from './lighting'
import {fallenLeaves,grate,groundPlants,shrubs,soil} from './tree-beds'
import {isNovi} from './novi/ground'
import {plantNovi} from './novi/trees'
import {NoviGrove,type Plant} from './novi/trees-mesh'
import {taxiParkingReserved} from './taxi/stops'
import {customGarden,customTrees} from './landmarks/streets'
import {noviClear} from './landmarks/novi.sites'
import {noviEastView} from './landmarks/novi-east.sites'
import {clearGarden} from './gardens'
import {isMouth} from './spans/portals'
import {Builder,add,sub,mul,unit,type P} from './mesh'
import {geometry,type Palette} from './materials'
import {random,clamp,CURB,onSeg,d2Seg, type Roads} from './geo'
import type {Block, City} from './city'

type Bed='round'|'grate'|'grass'|'shrub'|'soil'
type Tree={x:number;y:number;z:number;h:number;w:number;kind:number;tint:number;turn:number;pit?:boolean;bed?:Bed|'none';angle?:number;bedScale?:number}&Partial<Plant>
function branchPlant(kind:number,level:number){
  const branches=new Builder(),leaves=new Builder()
  const rng=random(7198+kind*450)
  const bark=kind===0?0xfff9ee:0xd1baae
  const width=kind===0?1:kind===1?.77:1.04
  const point=(t:number,y:number,d:number):P=>[Math.cos(t)*d*width,y,Math.sin(t)*d*width]
  const bend:P=[rng()*.035-.017,.248,rng()*.024-.012]
  const peak:P=kind===0?[.029,.793,.015]:kind===1?[-.019,.849,.018]:[.032,.731,-.027]
  const limbs=kind===1?9:11
  const canopy=(at:P,w:number,h:number,angle:number,lean:number,shade:number)=>{
    // Tilt several sprays across each branch, so foliage also has a top and underside.
    const u:P=[Math.cos(angle)*w,0,Math.sin(angle)*w]
    const v:P=[Math.sin(angle)*Math.sin(lean)*h,Math.cos(lean)*h,-Math.cos(angle)*Math.sin(lean)*h]
    const q0=sub(sub(at,u),v),q1=add(sub(at,u),v),q2=add(add(at,u),v),q3=sub(add(at,u),v)
    const normal=(p:P)=>unit(sub(p,[0,.55,0]))
    const k=leaves.size
    const t=shade*(.937+.06*Math.sin(angle*21+lean))
    const green=kind===1?0xd0ebd6:kind===2?0xffe1b9:0xf1edcf
    leaves.vert(q0,normal(q0),0,0,green,0,t*.54)
    leaves.vert(q1,normal(q1),0,1,green,0,t)
    leaves.vert(q2,normal(q2),1,1,green,0,t)
    leaves.vert(q3,normal(q3),1,0,green,0,t*.58)
    leaves.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  const rad=kind===1?.014:.017
  if(level)branches.tube([0,-.027,0],bend,rad*1.14,bark,5,rad*.74,0,.44)
  else{
    // Flared base. Buttresses merge into the bark and extend just below
    // the pavement so small changes in street grade don't expose a gap.
    const base=mul(bend,.19)
    branches.tube([0,-.027,0],base,rad*1.58,bark,10,rad*1.03,0,.41)
    branches.tube(base,bend,rad*1.03,bark,10,rad*.74,0,.91)
    for(let i=0;i<6;i++){
      const t=1.047*i+kind
      branches.tube(point(t,-.009,rad*(1.75+.43*Math.sin(4*t))),mul(bend,.21+.08*Math.cos(3*t)),rad*.63,bark,5,rad*.46,0,.49)
    }
  }
  branches.tube(bend,peak,rad*.8,bark,level?4:7,.0031)
  if(level===2){
    for(let j=0;j<3;j++)for(let k=0;k<2;k++)
      canopy([0,.59+k*.185,0],(.36-.068*k)*width,.225,j*Math.PI/3-.29*k,j%2?.1:-.1,.88)
  }else{
    for(let i=0;i<limbs;i++){
      // Retain the same branching structure as the foliage detail changes.
      const rng=random(7198+kind*450+i*21347)
      const theta=i*2.4+.45*rng(),f=i/(limbs-1)
      const start=add(bend,mul(sub(peak,bend),f*.72))
      const elbow=point(theta+(rng()-.5)*.86,start[1]+.076+rng()*.137,.065+rng()*.074)
      const end=point(theta,.454+kind*.019+.366*f+rng()*.094,.173*(1-f*.54)+rng()*.123)
      if(!level||i%2===0){
        const girth=.0098-.0051*f
        branches.tube(start,elbow,girth,bark,level?3:6,girth*.57)
        branches.tube(elbow,end,girth*.61,bark,level?3:5,.0017)
      }
      if(!level&&i%2===0){
        // Secondary forks on the lower silhouette of a pruned avenue tree.
        const t=theta+(i%4?-.76:.94)
        const joint=add(elbow,point(t,.056,.049))
        const tip=add(joint,point(t+.38,.068,.053))
        branches.tube(elbow,joint,.00359,bark,4,.00252)
        branches.tube(joint,tip,.00258,bark,4,.00089)
        branches.tube(joint,add(tip,point(t-.96,-.04,.052)),.00172,bark,3,.00067)
        canopy(tip,.09,.064,t+.35,-.34,.78+.17*f)
      }
      const sprays=level?2:4
      for(let j=0;j<sprays;j++){
        const t=theta+j*1.83+rng()*.36
        const side=add(end,point(t,(rng()-.53)*.112,(j>0?.085:.02)))
        const size=(.108+rng()*.051)*(level?1.43:1)
        if(!level&&j>0){
          const startBranch=add(mul(end,.54),mul(elbow,.46))
          branches.tube(startBranch,side,.00233,bark,4,.00082)
        }
        const light=.74+.26*f
        canopy(side,size,.74*size,t,(rng()-.55)*1.56,light)
        if(!level)canopy(side,size*.99,size*.7,t+1.46,-.5-rng()*.85,light)
      }
    }
    for(let k=0;k<(level?5:10);k++){
      const t=k*2.67,h=.54+.32*rng(),width=.156+rng()*.061
      canopy(point(t,h,.075),width,.128,t+.87,(rng()-.5)*1.6,.81)
    }
  }
  return [geometry(branches.finish()),geometry(leaves.finish())]
}

export function plantBlock(block:Block,roads:Roads,tram?:City['trams']):Tree[]{
  if(isNovi(block.ox))return plantNovi(block,roads,tram)
  const {ox,oz}=block
  const list:Tree[]=[],taken=new Set<number>()
  const rng=random(751+ox*389+oz*37)
  const plant=(x:number,z:number,h:number,street=false)=>{
    if(x<ox||x>=ox+512||z<oz||z>=oz+512)return
    const idx=Math.floor(x/4)*100000+Math.floor(z/4)
    if(taken.has(idx)||apron(x,z,.46)||isMouth(x,z)||clearGarden(x,z)||customGarden(x,z)||taxiParkingReserved(x,z)||noviClear(x,z)||noviEastView(x,z))return
    const u=(x-317)*.73+(z+187)*.68,v=(z+187)*.73-(x-317)*.68
    if(u>-10&&u<190&&v>-42&&v<4.7)return
    const sample=block.sample(x,z)
    if(sample===3||sample===4)return
    const ground=roads.land.at(x,z)
    if(tram?.containsRail(x,z,2.1,ground))return
    if(roads.grid.at(x,z).some(s=>{
      if(!s.elevated)return d2Seg(s,x,z)<(s.road.width*.5+.6)**2
      return !s.road.tunnel&&Math.min(s.ya,s.yb)-ground<h+2.6&&d2Seg(s,x,z)<(s.road.width*.5+Math.min(4.2,h*.38))**2
    }))return
    if(street){
      // The open forecourt and the two crossings on Vase Čarapića.
      // Leave the individually mapped square trees in place.
      if(x<36&&x>-154&&z>-950&&z< -748&&Math.abs(z-1.083*x+774)<15.8)return
      // This side of Studentski trg is a paved university forecourt.
      // The avenue of mature trees across the road belongs to the park.
      if(x< -137&&x> -311&&z-.934*x+795> -11&&z-.934*x+795<24)return
      // The two stone sidewalks of Uzun Mirkova and the apron at the
      // Ethnographic Museum. Existing park trees stay on the far side.
      if(x< -282&&x> -449&&Math.abs(z-.954*x+792.5)<16.5)return
      if(x< -257&&x> -289&&Math.abs(z+x+1358)<16.7&&z-x> -825)return
      // The upper stretch of Kralja Petra is open below the long red
      // overhang. Keep the mapped trees and those at the corner of 50.
      if(x> -356&&x< -283&&Math.abs(z+x+1486)<19.6)return
      if((x-451)**2+(z+173)**2<96**2||Math.hypot(x-498,z-836)<44)return
      if((x+17)**2+(z+692)**2<71**2)return
    }
    for(const body of block.walls.at(x,z)){
      if(body.kind==='wall'){
        const dx=body.x2-body.x1,dz=body.z2-body.z1
        const t=clamp(((x-body.x1)*dx+(z-body.z1)*dz)/(dx*dx+dz*dz||1))
        if((x-body.x1-t*dx)**2+(z-body.z1-t*dz)**2<(street?3.52:1.3))return
      }
    }
    taken.add(idx)
    const y=roads.land.at(x,z)+CURB
    const kind=Math.floor(rng()*3)
    const tree={x,z,y,h,w:(.76+rng()*.46)*h,kind,turn:rng()*6.283,tint:0,pit:sample===1}
    tree.tint=[0xfff4ff,0xffe9d4,0xffe8ee,0xe2eefa,0xd5dec5,0xc5def4,0xffccbd][Math.floor(rng()*7)]
    list.push(tree)
    block.addWall({kind:'pole',id:'tree'+idx,x,y,z,radius:clamp(h*.017,.08,.29),height:h*.53})
  }
  for(const t of block.props.trees)plant(t.x,t.z,t.size)
  // Trees at the corners of the Parliament stairs and the eastern approach to the square.
  for(const [x,z,h] of [[247.06,47.52,10],[253.96,44.75,9],[260.98,41.94,11],[268.03,39.11,10],[275.05,36.3,9],[281.95,33.53,11],[395,-205,12],[403,-184,8],[461,-120,9.5],[483,-101,11],[500,-112,13],[491,-125,9],[379,-230,13],[379,-215,9],[363,-209,14],[350,-241,8],[314,-163,11],[357,-139,14],[375,-124,16],[392,-108,13],[411,-91,15],[424,-76,12],[440,-63,14],[444,-81,11],[454,-61,12]])plant(x,z,h)
  for(const s of roads.grid.within(ox+256,oz+256,285)){
    const r=s.road
    if(s.elevated||r.idx<2||r.idx>=10||s.length<10||r.bits&8)continue
    const rand=random(r.id*29+s.i*73)
    const chance=r.idx>=6?.83:r.idx>=4?.63:.42
    for(const side of [-1,1]){
      if(rand()>chance)continue
      const spacing=11+rand()*5
      for(let d=5+rand()*6;d<s.length-3;d+=spacing){
        const p=onSeg(s,d/s.length,side*(r.width*.5+1.3+rand()*1.22))
        if(Math.abs(p.x-582)<85&&Math.abs(p.z+70)<68)continue
        plant(p.x,p.z,(r.idx>=4?8:6)+rand()*5.7,true)
      }
    }
  }
  for(const [x,z,h,dy] of customTrees){
    if(x>=ox&&x<ox+512&&z>=oz&&z<oz+512){
      const y=roads.land.at(x,z)+CURB+(dy||0)
      const paving=!dy&&block.sample(x,z)===1
      const seed=random(Math.round(x*100)*2179+Math.round(z*100))
      const kind=paving&&seed()>.53?0:1
      const tint=[0xffeed9,0xedf2db,0xeff5eb][Math.floor(seed()*3)]
      list.push({x,z,h,y,w:h*(paving?.61+seed()*.11:.61),kind,turn:x+z,tint,pit:paving,bed:dy?'none':undefined})
      block.addWall({kind:'pole',id:'garden-tree'+x+'-'+z,x,y,z,radius:clamp(h*.017,.08,.29),height:h*.53})
    }
  }
  // A mapped avenue and its procedural extension can meet at the same
  // trunk (notably at Terazije). Keep the assigned trunks and collision
  // shapes, but never put two overlapping iron grates beneath them.
  const paved=list.filter(t=>t.pit).sort((a,b)=>a.x-b.x)
  for(let i=0;i<paved.length;i++){
    const a=paved[i]
    for(let j=i-1;j>=0&&a.x-paved[j].x<1.63;j--){
      const b=paved[j]
      if(b.bed!=='none'&&(a.x-b.x)**2+(a.z-b.z)**2<1.63**2){
        a.bed='none'
        break
      }
    }
  }
  return list
}

// Thin, backlit foliage scatters a fraction of the incident light toward
// the viewer. RE_Direct receives the shadowed irradiance of each light,
// including the sun, street lamps and headlights. There is no unlit glow.
const leafScattering=`
  #include <lights_physical_pars_fragment>
  void leafLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
    const in vec3 v,const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight lit){
    RE_Direct_Physical(light,p,n,v,coat,m,lit);
    float behind=saturate(.16-dot(n,light.direction));
    float forward=pow2(saturate(-dot(v,light.direction)));
    float thin=smoothstep(.002,.057,m.diffuseColor.g);
    vec3 transmitted=m.diffuseColor*vec3(1.26,1.05,.56)*thin;
    lit.directDiffuse+=BRDF_Lambert(transmitted)*light.color*behind*(.19+.43*forward);
  }
  #undef RE_Direct
  #define RE_Direct leafLight
`

function vegetation(mat:Palette,leaf:boolean){
  const m=new T.MeshStandardMaterial({
    map:mat.textures[leaf?'leaves':'bark_platanus_diff'],
    normalMap:mat.textures[leaf?'leaf_surface':'bark_surface'],
    color:leaf?0xffffff:0xfffffd,roughness:1,metalness:0,
    vertexColors:true,alphaTest:leaf?.42:0,side:leaf?T.DoubleSide:T.FrontSide
  })
  m.name=leaf?'Plane tree • thin canopy':'Plane tree • peeling bark'
  m.customProgramCacheKey=()=>leaf?'canopyPBR':'barkPBR'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,mat.lamps.uniforms,{groveRain:mat.rain,night:mat.night})
    shader.vertexShader='varying vec3 grovePoint;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        grovePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      `)
    // Tangent normal XY and roughness share one linear, mipmapped fetch.
    // The normals on a leaf spray follow the crown, not the card winding.
    shader.fragmentShader='varying vec3 grovePoint; uniform float groveRain,night;\n'+lampHeader+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        // Lower canopies and trunks share the pavement's pools of street
        // lighting. The atlas fades out above the lamp heads.
        outgoingLight+=streetPool(grovePoint)*diffuseColor.rgb*${leaf?'1.52':'.82'};
        #include <opaque_fragment>
      `)
      .replace('#include <roughnessmap_fragment>',`
        vec3 detail=texture2D(normalMap,vNormalMapUv).rgb;
        float roughnessFactor=detail.b*(1.-groveRain*${leaf?'.30':'.27'});
        diffuseColor.rgb*=${leaf?'min(1.62,1./max(.42,diffuseColor.a))*1.1':'1.12'}*(1.-groveRain*${leaf?'.10':'.28'});
      `)
      .replace('#include <normal_fragment_maps>',`
        ${leaf?'normal*=faceDirection; nonPerturbedNormal=normal;':''}
        vec2 slope=(2.*detail.rg-1.)*${leaf?'.76':'.88'};
        normal=normalize(normal+tbn[0]*slope.x+tbn[1]*slope.y);
      `)
    if(leaf)shader.fragmentShader=shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>',leafScattering)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor*=mix(.46,.83,groveRain);
      `)
      .replace('#include <aomap_fragment>',`
        #include <aomap_fragment>
        // A spray normal facing behind the view represents the back of
        // the crown. It can transmit light but has no front reflection.
        float horizon=smoothstep(.015,.52,dot(normal,geometryViewDir));
        reflectedLight.indirectSpecular*=horizon;
        reflectedLight.directSpecular*=horizon;
      `)
  }
  return m
}

function rootContact(){
  const n=48,pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/n*2-1,z=(Math.floor(i/n)+.5)/n*2-1
    const r2=x*x+z*z
    pixels[i*4+3]=Math.round(255*(.49*Math.exp(-11*r2)+.23*clamp(1-r2)**2))
  }
  const tex=new T.DataTexture(pixels,n,n)
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
  const material=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),material,1020)
  mesh.name='Tree root occlusion'
  mesh.frustumCulled=false
  return mesh
}

// Some narrow planted medians are smaller than the road cut-out. Extend
// the rim down to street level so the same detail works on both a raised
// pavement and a small island. Share the city's stone and metal finishes.
function treePits(mat:Palette){
  const b=new Builder(),n=24,step=2*Math.PI/n
  const at=(a:number,r:number,h:number):P=>[Math.cos(a)*r,h,Math.sin(a)*r]
  for(let i=0;i<n;i++){
    const a=i*step,e=(i+1)*step
    const band=(r:number,y:number,v:number,z:number,color:number,kind:number,inset=0)=>{
      b.quad(at(a+inset,r,y),at(a+inset,v,z),at(e-inset,v,z),at(e-inset,r,y),color,kind,
        [i*.25,0,(i+1)*.25,Math.hypot(r-v,y-z)],y<0?.58:1)
    }
    band(.555,-.184,.555,.027,0xa79d8f,2)
    band(.555,.027,.543,.039,0xcabeb1,2)
    band(.543,.039,.481,.038,0xb7b0a4,2)
    band(.481,.038,.471,.015,0x5d5b57,2)
    b.tri([0,.013,0],at(e,.472,.013),at(a,.472,.013),0x48372a,3)
    band(.472,.029,.443,.029,0x484842,14)
    band(.445,.026,.339,.026,0x41423b,14,.048)
    band(.34,.025,.321,.025,0x383b35,14)
  }
  fallenLeaves(b,false)
  const mesh=new T.InstancedMesh(geometry(b.finish()),mat.streets,1020)
  mesh.name='Stone tree pits and cast-iron grilles'
  mesh.receiveShadow=true;mesh.frustumCulled=false
  return mesh
}

// Resolve only the trees close to the driver, once per streamed block.
// Respect planted islands, raised terraces and existing paved paths.
function locateBed(t:Tree,b:Block,roads:Roads){
  const {x,z}=t
  t.bed='none'
  let clearance=Infinity,angle=0,street=0
  for(const s of roads.grid.at(x,z)){
    if(s.elevated)continue
    const gap=Math.sqrt(d2Seg(s,x,z))-s.road.width*.5
    if(gap<clearance){clearance=gap;angle=-Math.atan2(s.dz,s.dx);street=s.road.id}
  }
  if(t.pit){
    if(clearance<.57)return
    t.bed=clearance>.94&&(street%3!==0||x>758&&x<799&&z>159&&z<202)?'grate':'round'
    t.angle=t.bed==='grate'?angle+(Math.floor(t.turn*2)%4)*Math.PI/2:t.turn
    return
  }
  if(t.h<4)return
  if(clearance<1.72){
    // Compact low planting under boulevard trees. Keep each tuft behind
    // both kerbs, even where the central reservation narrows.
    if(clearance>=.74&&b.sample(x,z)===2){
      t.bedScale=clamp((clearance-.26)/1.5,.28,.83)
      t.bed=t.turn<2.23&&clearance>1.1?'shrub':'grass'
    }
    return
  }
  for(const u of [-1,0,1])for(const v of [-1,0,1]){
    const value=b.sample(x+u,z+v)
    if(value!==2&&value!==5)return
  }
  const r=random(811*Math.round(x*19)+Math.round(z*17))()
  t.bed=r<.17?'none':r>.76&&clearance>3?'shrub':'grass'
}

export class Grove{
  private meshes:T.InstancedMesh[]=[]
  private cache=new WeakMap<Block,Tree[]>()
  private x=Infinity
  private z=Infinity
  private n=-1
  private body=new T.Object3D()
  private color=new T.Color()
  private shade=rootContact()
  private beds:Record<Bed,T.InstancedMesh>
  private up=new T.Vector3(0,1,0)
  private slope=new T.Vector3()
  private novi:NoviGrove
  root=new T.Group()
  constructor(mat:Palette){
    this.novi=new NoviGrove(mat)
    const bark=vegetation(mat,false),frond=vegetation(mat,true)
    for(let kind=0;kind<3;kind++)for(let level=0;level<3;level++){
      branchPlant(kind,level).forEach((geometry,i)=>{
        const mesh=new T.InstancedMesh(geometry,i?frond:bark,[340,1250,4100][level])
        mesh.castShadow=level===0;mesh.receiveShadow=level<2
        mesh.frustumCulled=false;mesh.count=0
        mesh.name='Canopy '+kind+' / '+level+' / '+i
        this.root.add(mesh);this.meshes.push(mesh)
      })
    }
    this.beds={round:treePits(mat),grate:grate(mat),grass:groundPlants(mat),shrub:shrubs(frond),soil:soil(mat)}
    this.shade.count=this.beds.round.count=0
    this.root.add(this.shade,...Object.values(this.beds),this.novi.root)
  }
  update(city:City,x:number,z:number){
    if(Math.abs(this.x-x)+Math.abs(this.z-z)<6&&this.n===city.tiles.size)return
    this.x=x;this.z=z;this.n=city.tiles.size
    for(const m of this.meshes)m.count=0
    this.novi.clear()
    this.shade.count=0
    for(const bed of Object.values(this.beds))bed.count=0
    for(const b of city.tiles.values()){
      let trees=this.cache.get(b)
      if(!trees){
        trees=plantBlock(b,city.roads,city.trams)
        this.cache.set(b,trees)
      }
      for(const t of trees){
        const d=(x-t.x)**2+(z-t.z)**2
        if(d>510*510)continue
        const s=this.body
        let lod=d<76*76?0:d<178*178?1:2
        if(t.novi!==undefined)lod=this.novi.put(t as Plant,d)?0:1
        const index=(t.kind*3+lod)*2
        s.position.set(t.x,t.y,t.z)
        s.scale.set(t.w,t.h,t.w)
        s.rotation.set(0,t.turn,0);s.updateMatrix()
        if(t.novi===undefined)for(let j=0;j<2;j++){
          const mesh=this.meshes[index+j]
          if(mesh.count>=mesh.instanceMatrix.count)continue
          mesh.setMatrixAt(mesh.count,s.matrix)
          if(j)mesh.setColorAt(mesh.count,this.color.setHex(t.tint))
          mesh.count++
        }
        if(lod===0&&this.shade.count<this.shade.instanceMatrix.count){
          const h=city.roads.land
          this.slope.set(h.at(t.x-.5,t.z)-h.at(t.x+.5,t.z),1,h.at(t.x,t.z-.5)-h.at(t.x,t.z+.5)).normalize()
          s.quaternion.setFromUnitVectors(this.up,this.slope)
          if(!t.bed)locateBed(t,b,city.roads)
          if(t.bed&&t.bed!=='none'){
            s.rotateY(t.angle??t.turn)
            s.scale.setScalar(t.bedScale??1)
            s.updateMatrix()
            const bed=this.beds[t.bed]
            bed.setMatrixAt(bed.count++,s.matrix)
            if(t.bed==='shrub')this.beds.grass.setMatrixAt(this.beds.grass.count++,s.matrix)
          }
          s.position.y+=t.pit?.051:.022
          s.scale.setScalar(t.pit?2.35:clamp(t.w*.263,1.91,3.54))
          s.updateMatrix()
          this.shade.setMatrixAt(this.shade.count++,s.matrix)
        }
      }
    }
    for(const m of [...this.meshes,...this.novi.meshes.flat(),this.shade,...Object.values(this.beds)]){
      m.visible=m.count>0
      const local=m.count
      m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,local*16)
      m.instanceMatrix.needsUpdate=true
      if(m.instanceColor){m.instanceColor.clearUpdateRanges();m.instanceColor.addUpdateRange(0,local*3);m.instanceColor.needsUpdate=true}
    }
  }
}
