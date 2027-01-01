import {repeatsLight,secondPhase,signalAxis} from './signals'
import {stopLine} from './crossings'
import {lowGraphics} from './render/low'
import {Sidewalk} from './sidewalk'
import {apron} from './apron'
import * as T from 'three'
import type {Block,City} from './city'
import {type XZ,random,tileAt,clamp,d2Seg,onSeg,CURB,mix} from './geo'
import {Builder,UP,type P} from './mesh'
import {addBatch,geometry} from './materials'
import type {Collider,Impact} from './physics'
import {Signs,signQuad} from './signs'
import {zoneExit} from './zone'
import {taxiParkingReserved} from './taxi/stops'
import {customGarden,customBoxes} from './landmarks/streets'
import {slavijaEastBoxes} from './landmarks/slavija-east.sites'
import {noviClear,noviBoxes} from './landmarks/novi.sites'
import {flowerGarden,plazaBeds,stationPlaza,sivBasin} from './gardens'
import {vozdovacStreetClear} from './landmarks/vozdovac-clear'
import {brankoRoof} from './spans/profiles'
import {isMouth} from './spans/portals'
import {lampPlaces} from './city-trees/lamps'
import {rural} from './gray/village'
import {pole as wirePole,wired,wires} from './gray/poles'
import {Breakables,type Car,type Fixture,type Part} from './breakables'
import {enamel} from './city-surfaces'
import {gapTo,noviProps} from './novi/props'
import {parkWalks} from './city-things/park-walks'
import {hramLamps} from './landmarks/hram.sites'
import {frame,lantern,parkLamp} from './city-things/models'
import {islandBeds,islandLights,prolece,promenade,terrace,vukLights,vukSeats} from './city-things/squares'
import {CityThings,atContainers} from './city-things/layout'
import {cobbles,oldCity,trolley} from './city-things/lists'
const steel=0xa3a7a6,graphite=0x353737,galvanized=0x9d9f99
const right=(a:number,d:number,t=0)=>[Math.cos(a)*d+Math.sin(a)*t,Math.sin(a)*d-Math.cos(a)*t]
type Litter={id:string;motionId:number;x:number;y:number;z:number;vx:number;vz:number;spin:number;a:number;tip:number;fall:number;idle:number}
function signpost(b:Builder,x:number,y:number,z:number,h:number,rad=.037){
  b.tube([x,y-.07,z],[x,y+h,z],rad,galvanized,6,rad*.94,0,.53)
  b.tube([x,y,z],[x,y+.34,z],rad*1.32,graphite,5,rad*1.17)
}
function bench(m:Builder,x:number,y:number,z:number,a:number){
  const pt=(d:number,h:number,t:number):P=>{const [dx,dz]=right(a,d,t);return [x+dx,y+h,z+dz]}
  for(const d of [-.61,.61]){
    m.box(...pt(d,.198,0),.103,.48,.46,graphite,a)
    m.box(...pt(d,.623,.216),.058,.594,.056,graphite,a)
  }
  for(let k=0;k<4;k++)m.box(...pt(0,.47,(k-1.5)*.133),1.79,.054,.115,0x9b6440,a)
  for(let k=0;k<3;k++)m.box(...pt(0,.604+k*.139,.191),1.79,.115,.055,0x965c3d,a)
}
function signal(m:Builder,x:number,y:number,z:number,a:number,large:boolean,phase:number){
  const p=(d:number,h:number,t=0):P=>{const [dx,dz]=right(a,d,t);return[x+dx,y+h,z+dz]}
  const bar=(u:number,v:number,h:number,w:number,h2:number,d:number,c:number)=>m.box(...p(u,h,v),w,h2,d,c,a)
  const axis=secondPhase(phase)?3:0
  const light=(dx:number,hh:number,scale:number)=>{
    bar(dx,0,hh,.45*scale,1.19*scale,.32,0x222829)
    bar(dx,-.168,hh,.398*scale,1.14*scale,.019,0x0e1414)
    for(let i=0;i<3;i++){
      const h=hh+(.373-.373*i)*scale
      const r=scale*.147
      const pos=p(dx,h,-.185)
      const pnt=(j:number):P=>p(dx+Math.sin(j*Math.PI/6)*r,h+Math.cos(j*Math.PI/6)*r,-.19)
      for(let q=0;q<12;q++)m.tri(pos,pnt(q),pnt(q+1),0xffffff,6+i+axis)
      bar(dx,-.239,h+r+.022,.36*scale,.043,.193,0x151b1c)
    }
  }
  m.tube(p(0,-.17),p(0,large?6.29:4.03),.093,steel,7,.065,0,.58)
  m.tube(p(0,0),p(0,.66),.157,0x75797a,7,.119)
  // A tram can obscure a kerb head on a wide approach. Use just
  // the upper head there, still on the near side of the junction.
  if(large){
    m.tube(p(0,6.22),p(-3.6,6.22),.097,steel,7,.065)
    m.tube(p(0,5.37),p(-1.42,6.22),.047,steel,6)
    light(-3.52,5.58,1.14)
  }else light(0,3.27,.96)
}
function lamp(lamps:Block['lamps'],m:Builder,x:number,y:number,z:number,a:number,side:number,h:number){
  const p=(d:number,u:number):P=>[x+Math.cos(a)*d*side,y+u,z+Math.sin(a)*d*side]
  m.tube(p(0,-.11),p(0,h-.58),.105,steel,7,.059,0,.64)
  m.tube(p(0,-.02),p(0,.71),.19,0x7d8283,8,.128)
  m.tube(p(0,.72),p(0,.82),.143,0x868b8c,6,.127)
  m.tube(p(0,h-.63),p(-.49,h-.19),.058,steel,6,.052)
  m.tube(p(-.49,h-.19),p(-2.18,h),.055,steel,6,.041)
  m.box(...p(-2.28,h),.88,.157,.37,0x7b8082,a)
  m.box(...p(-2.36,h-.094),.63,.056,.303,0xfff5d9,a,12)
  const [lx,ly,lz]=p(-2.36,h-.193)
  lamps.push({x:lx,y:ly,z:lz,warm:h<8||Math.cos(.0073*x-.009*z)<.1,reach:h*2.23})
}
function column(m:Builder,x:number,y:number,z:number,a:number){
  m.tube([x,y,z],[x,y+3.55,z],.62,0x46564b,14,.62)
  m.tube([x,y+.55,z],[x,y+3.01,z],.63,0xd6cbc0,14,.63)
  m.tube([x,y+3.48,z],[x,y+3.61,z],.82,0x354337,16,.83)
  m.tube([x,y+3.61,z],[x,y+4.04,z],.83,0x425147,16,.02)
  m.tube([x,y+4,z],[x,y+4.31,z],.103,0x49534a,8,.002)
}
function planter(m:Builder,x:number,y:number,z:number,a:number,rng:()=>number){
  m.tube([x,y,z],[x,y+.71,z],.39,0xb4ada2,10,.55,0,.65)
  m.tube([x,y+.64,z],[x,y+.74,z],.58,0xd9cfc5,10,.58)
  for(let i=0;i<6;i++){
    const d=i*2.4,r=i?.36:0
    const q:P=[x+Math.cos(d)*r,y+.68,z+Math.sin(d)*r]
    const h=.19+rng()*.21
    m.tube(q,[q[0],q[1]+h,q[2]],.24,[0x57662e,0x637a3c,0x718043,0x59772e][i%4],6,.09)
    if(i%2===1)m.box(q[0],q[1]+h-.02,q[2],.14,.11,.1,i>2?0xe2546a:0xf2a6a3,a)
  }
}
type Post=Exclude<Collider,{kind:'wall'}>
/** About 11 km/h. A nudge while parking leaves the sign where it is. */
const snapSpeed=3
function moving(source:T.Material){
  const copy=source.clone()
  copy.onBeforeCompile=source.onBeforeCompile
  copy.customProgramCacheKey=source.customProgramCacheKey
  return copy
}
function shadeTexture(){
  const c=document.createElement('canvas')
  c.width=c.height=128
  const ctx=c.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,0,64,64,62)
  gradient.addColorStop(0,'rgba(10,6,4,.65)');gradient.addColorStop(.33,'rgba(11,9,5,.29)');gradient.addColorStop(1,'rgba(17,13,13,0)')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
function contact(m:Builder,x:number,y:number,z:number,w:number,d:number){
  const h=y+.035
  m.quad([x-w,h,z-d],[x-w,h,z+d],[x+w,h,z+d],[x+w,h,z-d],0xffffff,0,undefined,1,UP)
}
function binShape(){
  const b=new Builder()
  for(const [base,top,radius,c] of [[0,.18,.217,0x393d3b],[.17,.78,.27,0x4c594b],[.79,.88,.285,0x333a3b],[.88,.89,.224,0x151514]]){
    b.tube([0,base,0],[0,top,0],radius,c,10,radius)
  }
  b.tube([0,.89,0],[0,.884,0],.273,0x171614,10,.001)
  for(let i=0;i<10;i++){
    const a=i*.6283
    b.box(Math.sin(a)*.27,.486,Math.cos(a)*.27,.021,.615,.019,0x2a332f,a)
  }
  return geometry(b.finish())
}
interface Furnished {root:T.Group;bins:Litter[];fixtures:Breakables}
/** Milliseconds a frame may spend on the furniture of tiles ahead. */
const slice=3
export class StreetLife {
  private shade=new T.MeshBasicMaterial({map:shadeTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,toneMapped:false})
  private populated=new WeakMap<Block,Furnished>()
  private started=new WeakMap<Block,Generator<void,Furnished>>()
  private bins=new Map<string,Litter>()
  private nextBin=0
  private binBatch:T.InstancedMesh
  private temp=new T.Object3D()
  /** Broken pieces tumble, so like the bins they need their own material. */
  private loose:T.Material
  constructor(private city:City){
    // Only the collision-enabled bins move. Keep their velocity attribute
    // out of the material shared by the otherwise stationary street mesh.
    const street=city.palette.streets,finish=moving(street)
    this.binBatch=new T.InstancedMesh(binShape(),finish,205)
    this.binBatch.userData.motionIds=new Int32Array(this.binBatch.instanceMatrix.count)
    this.binBatch.count=0;this.binBatch.frustumCulled=false
    this.binBatch.castShadow=true;this.binBatch.receiveShadow=true
    city.scene.add(this.binBatch)
    this.loose=moving(street)
    // Compile the shaders of the pieces with the rest of the street. The
    // first sign to be knocked down would otherwise hold up a frame.
    const blank=new T.CanvasTexture(document.createElement('canvas'))
    for(const material of [this.loose,enamel(city.palette,blank)]){
      const b=new Builder()
      b.tri([0,0,0],[0,0,0],[0,0,0],0xffffff,0,UP)
      const warm=addBatch(city.scene,b.finish(),material,true)!
      warm.frustumCulled=false;warm.userData.motionRoot=true
    }
  }
  /** Furnishes a tile. It may pause at every yield, so that a street ahead
   * never holds up the frame. */
  private *decorate(block:Block):Generator<void,Furnished>{
    const {ox,oz}=block,roads=this.city.roads,signs=new Signs(this.city.palette)
    const m=new Builder(),labels=new Builder(),dark=new Builder()
    const bins:Litter[]=[],slots=new Set<string>()
    const fixtures:Fixture[]=[]
    // Handed over in one go. The light field is redrawn whenever their number changes.
    const lamps:Block['lamps']=[]
    let from=[0,0,0]
    const rng=random(2945+ox*17+oz)
    const inside=(x:number,z:number)=>x>=ox&&x<ox+512&&z>=oz&&z<oz+512
    const own=(x:number,z:number)=>Math.floor(x/2.25)+'|'+Math.floor(z/2.25)
    const yAt=(x:number,z:number)=>roads.land.at(x,z)+CURB
    const prefix='f'+ox+'_'+oz+':'
    let counter=0
    const pole=(x:number,y:number,z:number,h:number,r:number)=>{
      const wall:Post={kind:'pole',id:prefix+counter++,x,y,z,height:h,radius:r}
      block.addWall(wall)
      slots.add(own(x,z));if(r<3)contact(dark,x,y,z,.56+r*2,.56+r*2)
      return wall
    }
    const post=(x:number,y:number,z:number,h:number,r:number):Post=>{
      const wall:Post={kind:'pole',id:prefix+counter+++':bollard',x,y,z,height:h,radius:r}
      block.addWall(wall)
      return wall
    }
    const box=(x:number,y:number,z:number,a:number,w:number,l:number,h:number)=>{
      const wall:Post={kind:'box',id:prefix+counter++,x,y,z,width:w,length:l,height:h,heading:a}
      block.addWall(wall)
      slots.add(own(x,z));contact(dark,x,y,z,w,l)
      return wall
    }
    // Everything drawn between begin() and breaks() comes away in one piece.
    const begin=()=>{from=[m,labels,dark].map(b=>b.indices.length)}
    const breaks=(wall:Post,mass:number)=>{
      wall.mass=mass;wall.snap=snapSpeed
      const parts=[m,labels,dark].map((b,i):Part=>[from[i],b.indices.length-from[i]])
      fixtures.push({wall,parts})
    }
    const open=(x:number,z:number,offset:number)=>{
      if(!inside(x,z)||apron(x,z,.22)||isMouth(x,z)||flowerGarden(x,z)||plazaBeds(x,z)||stationPlaza(x,z)||sivBasin(x,z)||customGarden(x,z)||taxiParkingReserved(x,z)||noviClear(x,z)||this.city.trams?.containsRail(x,z,1.87,yAt(x,z))||[3,4].includes(block.sample(x,z))||block.tarmac(x,z))return false
      for(const s of roads.grid.at(x,z))if((!s.elevated||!s.road.tunnel&&Math.min(s.ya,s.yb)<yAt(x,z)+10.3)&&d2Seg(s,x,z)<(s.road.width*.5+offset)**2)return false
      return true
    }
    const clear=(x:number,z:number,offset:number)=>{
      if(slots.has(own(x,z))||!open(x,z,offset))return false
      for(const w of block.walls.at(x,z))if(w.kind!=='wall'&&Math.hypot(w.x-x,w.z-z)<1.2)return false
      return true
    }
    const things=new CityThings({ox,oz,roads,kit:{solid:m,labels,signs},walls:block.walls,sample:(x,z)=>block.sample(x,z),open,clear,begin,
      box:(x,y,z,a,w,l,h,mass)=>{const wall=box(x,y,z,a,w,l,h);if(mass)breaks(wall,mass)},
      post:(x,y,z,h,r,mass,shade=true)=>{const wall=shade?pole(x,y,z,h,r):post(x,y,z,h,r);if(mass)breaks(wall,mass)},
      light:([x,y,z],warm,reach)=>lamps.push({x,y,z,warm,reach})})
    const addBin=(x:number,z:number)=>{
      if(!clear(x,z,.29))return
      const y=yAt(x,z)
      bins.push({id:'bin'+prefix+counter++,motionId:++this.nextBin,x,z,y,spin:0,a:0,tip:0,fall:0,vx:0,vz:0,idle:0})
      slots.add(own(x,z))
    }
    for(const w of block.walls.within(ox+256,oz+256,256)){
      if(w.kind==='pole'&&String(w.id).startsWith('city-tree'))contact(dark,w.x,w.y,w.z,1.7,1.7)
    }
    for(const [x,z,a,w,d,h] of [[262.57,35.7,-.381,43.15,6.53,.66],[220.63,-31.51,-.359,6.7,10.2,.57]]){
      if(inside(x,z))block.addWall({kind:'box',id:'royal:'+x,x,y:yAt(x,z),z,heading:a,width:w,length:d,height:h})
    }
    for(const [x,z,a,w,d,h] of customBoxes){
      if(inside(x,z))block.addWall({kind:'box',id:'landmark:'+x+':'+z,x,y:yAt(x,z),z,heading:a,width:w,length:d,height:h})
    }
    for(const [x,z,a,w,d,h] of slavijaEastBoxes){
      if(inside(x,z))block.addWall({kind:'box',id:'slavija-east:'+x+':'+z,x,y:yAt(x,z),z,heading:a,width:w,length:d,height:h})
    }
    for(const [x,z,a,w,d,h] of noviBoxes){
      if(inside(x,z))block.addWall({kind:'box',id:'novi:'+x+':'+z,x,y:yAt(x,z),z,heading:a,width:w,length:d,height:h})
    }
    if(inside(-384.14,247.68))box(-384.14,yAt(-384.14,247.68),247.68,-60.08*Math.PI/180,21.1,3.4,4.25)
    if(inside(-294.51,186.71))pole(-294.51,yAt(-294.51,186.71),186.71,22,3.5)
    if(inside(384.48,-40.63))pole(384.48,yAt(384.48,-40.63),-40.63,.56,3.8)
    if(inside(261.13,-263.08)){
      block.addWall({kind:'box',id:'pašić:basin',x:261.13,z:-263.08,y:yAt(261.13,-263.08),width:59.7,length:7.1,height:.72,heading:.74})
      pole(230.47,yAt(230.47,-300.28),-300.28,4,2.3)
    }
    if(inside(6.26,-716.73)){
      const x=6.26,z=-716.73,y=yAt(x,z)
      pole(x,y,z,4.8,3.54)
      for(const sx of [-5,5])for(const sz of [-5.7,5.7]){
        pole(x+sx*.742+sz*.67,y,z-sx*.67+sz*.742,4,.193)
      }
    }
    for(const [x,z] of [[559.87,894.25],[563.43,903.25]])if(inside(x,z))pole(x,yAt(x,z),z,4,.22)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3-134.5*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
      const x=498.74+s*18.9,z=835.63+c*18.9
      if(!inside(x,z))continue
      const y=yAt(x,z)
      pole(x,y,z,11.8,.16)
      lamps.push({x:x+s*4,z:z+c*4,y:y+11.69,warm:false,reach:24.8})
    }
    if(inside(499,836))pole(498.74,yAt(499,836)-.1,835.63,1.21,16.42)
    // Stone central planters and ornamental advertising columns by Pionirski park.
    if(inside(388,-128)){
      for(let j=0;j<33;j++){
        const t=j/32,x=mix(364,455,t),z=mix(-164,-79.8,t)
        const y=roads.land.at(x,z)
        planter(m,x,y,z,.75,rng);pole(x,y,z,1,.43)
      }
      for(const [x,z] of [[381,-124],[362,-139]]){
        const y=yAt(x,z)
        column(m,x,y,z,.74);pole(x,y,z,3.62,.61)
        const [u,v]=right(2.35,0,-.64)
        signQuad(labels,x+u,y+1.84,z+v,1.02,2.37,2.35,signs.poster(3))
      }
    }
    yield
    things.fountain();things.fences()
    const vuk=(ox===1024||ox===1536)&&(oz===0||oz===512)
    const seats=vuk?vukSeats:terrace
    if(vuk||inside(-100,-330))for(const [x,z,a] of seats){
      if(!clear(x,z,1.2)||block.walls.at(x,z).some(w=>gapTo(w,x,z)<1.2))continue
      if(vuk&&block.sample(x,z)!==2)continue
      const y=yAt(x,z)
      begin();bench(m,x,y,z,a);breaks(box(x,y,z,a,1.81,.58,.86),60)
    }
    const lanterns=vuk?vukLights:inside(-379,-800)?promenade.concat(prolece):promenade
    for(const [x,z,a] of lanterns){
      if(!clear(x,z,.8)||block.walls.at(x,z).some(w=>gapTo(w,x,z)<1.25))continue
      if(vuk&&block.sample(x,z)!==2)continue
      const y=yAt(x,z)
      lantern(frame({solid:m,labels,signs},x,y,z,a))
      pole(x,y,z,4,.2);lamps.push({x,y:y+3.55,z,warm:true,reach:19})
    }
    if(oz===1024&&(ox===0||ox===512))for(const [x,z] of hramLamps){
      if(inside(x,z))lamps.push({x,y:yAt(x,z)+4.6,z,warm:true,reach:21})
    }
    // Only inspect this tile's walks, once when the street batch is built.
    // Reserve room for mapped benches and posts that are added below.
    for(const {x,z,yaw,kind} of parkWalks.get(tileAt(ox,oz))??[]){
      const seat=kind==='seat',cover=block.sample(x,z)
      if((cover!==2&&cover!==5)||!clear(x,z,seat?1.3:.8))continue
      if(block.walls.at(x,z).some(w=>gapTo(w,x,z)<(seat?1.35:1.15)))continue
      if(block.props.street.some(p=>(p.x-x)**2+(p.z-z)**2<(p.kind===(seat?4:2)?8:2.8)**2))continue
      const y=yAt(x,z)
      if(seat){
        begin();bench(m,x,y,z,yaw);breaks(box(x,y,z,yaw,1.81,.58,.86),60)
      }else{
        const h=parkLamp(frame({solid:m,labels,signs},x,y,z,yaw),kind)
        pole(x,y,z,h+.2,.15);lamps.push({x,y:y+h,z,warm:kind!=='slim',reach:21})
      }
    }
    if(inside(461,2488)){
      islandBeds(m,roads.land)
      for(const [x,z,a] of islandLights)if(clear(x,z,1.5)){
        const y=yAt(x,z)
        lamp(lamps,m,x,y,z,a,-1,7.6);pole(x,y,z,7.6,.12)
      }
    }
    // Park Bristol. Face the seats in toward the circular meeting place,
    // keeping the four approaches clear for walkers.
    if(inside(-535,-174)){
      const flowers=random(23680923)
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2+.64,c=Math.cos(a),s=Math.sin(a)
        const x=-535+c*8,z=-174+s*8,y=yAt(x,z),yaw=a+Math.PI/2
        begin();bench(m,x,y,z,yaw);breaks(box(x,y,z,yaw,1.81,.58,.86),60)
        for(const side of [-1,1]){
          const u=x-s*1.65*side,v=z+c*1.65*side,h=yAt(u,v)
          planter(m,u,h,v,a,flowers);pole(u,h,v,1,.43)
        }
      }
    }
    if(oz===-512&&(ox===-1024||ox===-512)){
      for(const [x,z,a] of [[-539,-227,3],[-541,-207,-.13],[-534,-191,3],[-536,-158,-.18],
        [-525,-136,3],[-579,-173,1.48],[-558,-169,-1.66],[-513,-183,1.32],[-491,-161,2.52],[-496,-124,-1.9]]){
        if(!clear(x,z,1))continue
        const y=yAt(x,z)
        lamp(lamps,m,x,y,z,a,-1,5.4);pole(x,y,z,5.4,.11)
      }
    }
    yield
    things.containers()
    // Mapped individual fixtures.
    for(const prop of block.props.street){
      yield
      const {x,z,kind,label}=prop
      if((x-263.04)**2+(z-38.25)**2<2.25)continue
      const q=roads.snap(x,z,52)
      if(!q||q.seg.elevated&&kind!==3||q.seg.road.idx===10||!clear(x,z,.16))continue
      const a=q.angle+((x-q.x)*(-q.seg.dz)+(z-q.z)*q.seg.dx<0?Math.PI:0)
      const y=yAt(x,z)
      switch(kind){
        case 2:if(oldCity(x))things.lamp(x,y,z,a,1,8.5,q.seg.road,1);else lamp(lamps,m,x,y,z,a,1,8.5);pole(x,y,z,8,.106);break
        case 3:things.stop(x,z,String(label||'Beograd'));break
        case 4:
          begin();bench(m,x,y,z,a+Math.PI*.5);breaks(box(x,y,z,a+Math.PI*.5,1.81,.58,.86),60);break
        case 5:if(!oldCity(x)||!atContainers(x,z))addBin(x,z);break
        case 6:begin();signpost(m,x,y,z,.84,.069);breaks(pole(x,y,z,.84,.08),38);break
        case 8:things.kiosk(x,z);break
      }
    }
    const segments=roads.grid.within(ox+256,oz+256,270)
    for(const s of segments){
      yield
      const exit=zoneExit(s)
      if(!exit||s.elevated)continue
      const a=exit.heading,side=exit.rev?-1:1
      for(const margin of [1.35,1.94,2.56]){
        const {x,z}=onSeg(s,exit.t,side*(s.road.width*.5+margin))
        if(!clear(x,z,1.08))continue
        const y=yAt(x,z)
        begin()
        signpost(m,x,y,z,3.06,.061)
        const post=pole(x,y,z,3.06,.067)
        const [u,v]=right(a,0,-.08)
        signQuad(labels,x+u,y+2.74,z+v,2.48,.62,a,signs.taxiZone())
        breaks(post,36)
        break
      }
    }
    const nearbySignals:XZ[]=[]
    for(const s of segments){
      yield
      const r=s.road
      if(r.idx===0||s.elevated)continue
      for(const n of [s.a,s.b]){
        if(!inside(n.x,n.z)||!n.signal||isMouth(n.x,n.z))continue
        const primary=n.links.reduce((a,b)=>a.road.idx>b.road.idx||a.road.idx===b.road.idx&&a.length>b.length?a:b)
        if(s!==primary)continue
        for(const t of [1,-1]){
          if(r.one&&t<0||n.direction&&n.direction!==t)continue
          if(n.signal&1&&repeatsLight(n,s,t))continue
          const a=s.angle+(t<0?Math.PI:0)
          const lit=(n.signal&1)!==0
          // A light mapped to the centre would land in the cross street
          // and be discarded. Put it beside the stop bar on the near kerb.
          const back=lit&&n.links.length>=3?stopLine(n,s)+.25:n.signal&2?3.1:1.1
          const [dx,dz]=right(a,r.width*.5+(lit?1.1:.74),-back)
          // At a wide mouth the kerb lies further out than the lanes end. Where a
          // house stands at the kerb, the post keeps to the edge of the footway.
          let out=0
          if(lit){
            const at=(d:number):[number,number]=>[n.x+dx+Math.cos(a)*d,n.z+dz+Math.sin(a)*d]
            const walled=(d:number)=>[...block.walls.within(...at(d),1)].some(w=>w.kind==='wall'&&gapTo(w,...at(d))<.2)||block.sample(...at(d))===4
            while(out<3&&inside(...at(out))&&block.tarmac(...at(out)))out+=.5
            if(out>=3||walled(out))out=walled(0)?-.75:0
          }
          const x=n.x+dx+Math.cos(a)*out,z=n.z+dz+Math.sin(a)*out,y=yAt(x,z)
          if(!lit&&!clear(x,z,.09))continue
          if(lit&&nearbySignals.some(q=>Math.hypot(q.x-x,q.z-z)<3.8))continue
          if(lit){
            if(roads.grid.at(x,z).some(q=>d2Seg(q,x,z)<(q.road.width*.5-.47)**2))continue
            nearbySignals.push({x,z})
            signal(m,x,y,z,a,r.idx>=4&&r.lanes>=(r.one?2:4),signalAxis(n,s,a))
            pole(x,y,z,4.2,.124)
            if(r.name&&r.idx>=4){
              if(oldCity(x))things.blade(x,y,z,2.5,a-Math.PI/2,r.name)
              else{const q=right(a,.76,-.1);signQuad(labels,x+q[0],y+2.44,z+q[1],1.32,.27,a,signs.board(r.name))}
            }
          }else if(n.signal&6){
            begin()
            signpost(m,x,y,z,3.01)
            const post=pole(x,y,z,3,.042)
            signQuad(labels,x,y+2.72,z,.72,.72,a,signs.icon(n.signal&4?'stop':'cross'))
            breaks(post,28)
          }
        }
      }
    }
    things.taxis()
    if(oldCity(ox+512))for(const s of segments){things.wires([s],lampPlaces);yield}
    for(const s of segments){
      yield
      const r=s.road,east=oldCity(s.a.x)
      things.parking(s)
      if(s.elevated||r.idx<2||r.idx===10||s.length<7)continue
      const major=r.idx>=4
      const rand=random(s.road.id*17+s.i*881)
      if(!trolley.has(r.id)&&!cobbles.has(r.id))for(const [d,side] of lampPlaces(s)){
        const p=onSeg(s,d/s.length,side*(r.width*.5+1.08))
        if(!clear(p.x,p.z,.32))continue
        const {x,z}=p,y=yAt(x,z),h=major?9.1:7.3
        // Short fixtures mounted to the girders light these lanes.
        if(brankoRoof({x,y,z},2))continue
        const u=rand()
        if(rural(s)&&wired(s)){
          wirePole(m,x,y,z,s.angle,side,r.id,([x,y,z],warm,reach)=>lamps.push({x,y,z,warm,reach}))
          wires(m,roads,s,d,side,[x,y,z],(x,z)=>inside(x,z)?open(x,z,.32):![...roads.grid.at(x,z)].some(q=>d2Seg(q,x,z)<(q.road.width*.5+.32)**2))
        }
        else if(east)things.lamp(x,y,z,s.angle,side,h,r,u)
        else lamp(lamps,m,x,y,z,s.angle,side,h)
        pole(x,y,z,h,.128)
        const heading=side===-1?s.angle+Math.PI:s.angle
        if(u<(!east?.19:r.idx>=4?.12:.05)||r.name==='Trg Nikole Pašića'){
          const q=right(heading,0,-.14)
          signQuad(labels,x+q[0],y+2.56,z+q[1],.655,.655,heading,signs.icon(u<.05?String(Math.min(r.limit,90)):r.idx>=4?'none':'park'))
        }
        if(rand()<.29&&r.idx>=4&&!east){
          const q=right(heading,.54,0)
          signQuad(labels,x+q[0],y+4.94,z+q[1],.91,1.94,heading,signs.poster(r.id%4))
        }
        if(major&&rand()<.35)addBin(x-s.dx*3.6,z-s.dz*3.6)
      }
      if(r.name&&s.a.links.length>=3&&r.idx>=2&&r.idx<7&&s.length>10){
        if(east){things.corner(s);continue}
        const p=onSeg(s,Math.min(7.7,s.length*.5)/s.length,r.width*.5+1)
        if(clear(p.x,p.z,.28)){
          const y=yAt(p.x,p.z)
          begin()
          signpost(m,p.x,y,p.z,2.84)
          const post=pole(p.x,y,p.z,2.88,.04)
          const q=right(s.angle,.7,0)
          signQuad(labels,p.x+q[0],y+2.7,p.z+q[1],1.32,.27,s.angle,signs.board(r.name))
          breaks(post,28)
        }
      }
    }
    // Hoardings on one post beside the wide roads, seen square on by the traffic.
    for(const s of segments){
      yield
      const r=s.road
      if(s.elevated||r.idx<5||r.width<6||r.bits&14||s.length<24||brankoRoof({x:s.a.x,y:yAt(s.a.x,s.a.z),z:s.a.z},2))continue
      const go=random(r.id*31+s.i*577)
      for(let d=9+go()*95;d<s.length-9;d+=130+go()*120){
        const spot=onSeg(s,d/s.length,r.width*.5+2.95),{x,z}=spot,c=Math.cos(s.angle),t=Math.sin(s.angle)
        const taken=[...block.walls.within(x,z,5)].some(w=>gapTo(w,x,z)<(w.kind==='pole'?2.4:3))
        if(taken||vozdovacStreetClear(x,z)||!clear(x,z,1)||[-2.1,2.1].some(u=>!open(x+c*u,z+t*u,.35)))continue
        const y=yAt(x,z),k=Math.floor(go()*6)
        m.tube([x,y-.3,z],[x,y+3.1,z],.17,0x5d6365,8,.15)
        m.box(x,y+4.55,z,4.16,3.12,.2,0x4a5053,s.angle)
        for(const [face,n] of [[-1,k],[1,k+2]]){
          const f=face*.125,bx=x-t*f,bz=z+c*f
          signQuad(labels,bx,y+4.55,bz,4,2.96,s.angle,signs.hoarding(n))
        }
        pole(x,y,z,3.1,.17)
      }
    }
    const detail=new Sidewalk(m,labels,signs,dark,{
      begin,add:(x,y,z,a,w,d,h,mass)=>breaks(box(x,y,z,a,w,d,h),mass),inside,clear,ground:yAt,paving:(x,z)=>inside(x,z)&&block.sample(x,z)===1
    })
    for(const s of segments){
      yield
      const road=s.road
      if(s.elevated||road.idx<2||road.idx>=8||s.length<12||road.bits&14)continue
      const seed=road.id*67+s.i*3229,sideRng=random(seed)
      for(const side of [-1,1]){
        for(let d=6+sideRng()*28;d<s.length-5;d+=29+sideRng()*41){
          const parking=!!(road.bits&(side>0?32:64))
          const p=onSeg(s,d/s.length,side*(road.width*.5+(parking?2.78:1.46)+sideRng()*.51))
          detail.offer(p.x,p.z,s.angle+(side<0?Math.PI:0),Math.floor(sideRng()*0xfffffff),parking)
        }
      }
    }
    if(oldCity(ox+512))for(const s of segments){things.bollards([s]);yield}
    const root=new T.Group()
    root.name='Streetscape'
    noviProps(block,this.city,root,{solid:m,begin,box:(x,y,z,a,w,l,h,mass)=>breaks(box(x,y,z,a,w,l,h),mass),
      post:(x,y,z)=>{begin();signpost(m,x,y,z,.84,.069);breaks(pole(x,y,z,.84,.08),38)},
      lamp:(x,y,z,reach)=>lamps.push({x,y,z,warm:true,reach})})
    yield
    const solid=addBatch(root,m.finish(),this.city.palette.streets,true)
    yield
    let print:T.Mesh|undefined,loosePrint:T.Material|undefined
    if(labels.size){
      // Copied before the sheet is cropped and handed to the block to free.
      loosePrint=moving(signs.material)
      block.materials.push(signs.finish(),loosePrint)
      print=addBatch(root,labels.finish(),signs.material,true)
    }
    yield
    const shadow=addBatch(root,dark.finish(),this.shade,false,false)
    block.lamps.push(...lamps)
    block.root.add(root)
    return {root,bins,fixtures:new Breakables(root,block,fixtures,[
      {mesh:solid,material:this.loose},{mesh:print,material:loosePrint},{mesh:shadow}])}
  }
  collide(x:number,z:number,r:number,out:Collider[]){
    for(const b of this.bins.values())if(Math.abs(b.x-x)<r+1&&Math.abs(b.z-z)<r+1){
      out.push({kind:'pole',id:b.id,x:b.x,y:b.y,z:b.z,mass:26,height:b.tip>.95?.53:.91,radius:b.tip>.95?.41:.263,vx:b.vx,vz:b.vz})
    }
  }
  impacts(events:Impact[]){
    for(const e of events){
      if(typeof e.id!=='string')continue
      if(e.vx||e.vz)for(const block of this.city.tiles.values())if(this.populated.get(block)?.fixtures.hit(e))break
      const b=this.bins.get(e.id)
      if(!b)continue
      b.vx=clamp(e.vx,-19,19);b.vz=clamp(e.vz,-19,19)
      if(e.speed>1.6&&b.tip<.2){b.a=Math.atan2(b.vz,b.vx);b.fall=clamp(e.speed*.6,2.3,11)}
      b.spin=clamp(e.spin+e.speed*.15,-5,5)
    }
  }
  update(dt:number,p:Car){
    const pool=this.binBatch,until=dt?performance.now()+slice:Infinity
    this.bins.clear();pool.count=0
    for(const b of this.city.tiles.values()){
      let detail=this.populated.get(b)
      if(!detail){
        if(b.distance>285||performance.now()>until)continue
        let steps=this.started.get(b)
        if(!steps)this.started.set(b,steps=this.decorate(b))
        let step=steps.next()
        while(!step.done&&performance.now()<until)step=steps.next()
        if(!step.done)continue
        detail=step.value;this.populated.set(b,detail);this.started.delete(b)
      }
      detail.root.visible=b.distance<(lowGraphics.on?120:265)
      detail.fixtures.update(dt,p,this.city.roads.ground)
      for(const bin of detail.bins){
        if((p.x-bin.x)**2+(p.z-bin.z)**2>160**2)continue
        if(pool.count>=pool.instanceMatrix.count)break
        this.bins.set(bin.id,bin)
        if(bin.vx||bin.vz||bin.fall){
          const damp=Math.exp(-dt*(bin.tip>.9?1.24:2.1))
          bin.x+=bin.vx*dt;bin.z+=bin.vz*dt
          bin.vx*=damp;bin.vz*=damp;bin.spin*=damp
          if(bin.fall)bin.fall+=dt*9.8
          bin.tip+=bin.fall*dt
          if(bin.tip>Math.PI/2){bin.tip=Math.PI/2;bin.fall=bin.fall>2?-bin.fall*.26:0}
          bin.a+=bin.spin*dt;bin.y=this.city.roads.ground(bin.x,bin.z,bin.y).y
        }
        this.temp.position.set(bin.x,bin.y+Math.sin(bin.tip)*.255,bin.z)
        this.temp.rotation.set(0,-bin.a,-bin.tip,'YXZ')
        this.temp.updateMatrix()
        pool.userData.motionIds[pool.count]=bin.motionId
        pool.setMatrixAt(pool.count++,this.temp.matrix)
      }
    }
    pool.instanceMatrix.needsUpdate=true
  }
}
