import * as T from 'three'
import {clamp,random} from '../geo'
import {geometry,type Palette} from '../materials'
import {Builder,add,unit,type P} from '../mesh'
import type {Collider} from '../physics'
import {Bulbs,LightField} from './lights'

const coat=0xb0141d,wool=0xf4f1ea,skin=0xd99a78,leather=0x231a16,gilt=0xc9963a,paint=0x8f1620,wood=0x5b3b22
const fur=0x80532f,pale=0xc4a27a,horn=0xb08a5c
/** Larger than life, or nobody would make him out from the street. */
const size=3
/** The first flight starts this far before the middle of its way. */
const lead=110
const pace=34,half=470,rows=4,abreast=.62
/** Where the pairs run in front of the sleigh, and the one with the red nose ahead of them. */
export const team:P[]=[...Array.from({length:rows*2},(_,i):P=>[i%2?abreast:-abreast,0,-3.4-2.3*(i>>1)]),[0,0,-3.4-2.3*rows]]

function blob(b:Builder,c:P,[rx,ry,rz]:P,col:number,n=8){
  const at=(i:number,j:number):P=>{
    const a=i*2*Math.PI/n,t=j*Math.PI/n-Math.PI/2
    return [Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t)]
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const k=b.size
    for(const [u,v] of [[i,j],[i,j+1],[i+1,j+1],[i+1,j]]){
      const d=at(u,v)
      b.vert(add(c,[d[0]*rx,d[1]*ry,d[2]*rz]),unit([d[0]/rx,d[1]/ry,d[2]/rz]),0,0,col,0)
    }
    b.indices.push(k,k+1,k+2,k,k+2,k+3)
  }
}
const run=(b:Builder,line:P[],r:number,col:number,sides=5,end=r)=>{
  for(let i=1;i<line.length;i++)b.tube(line[i-1],line[i],r+(end-r)*(i-1)/(line.length-1),col,sides,r+(end-r)*i/(line.length-1))
}

/** Everything faces -z, as the cars do. The feet of the team and the runners stand at height 0. */
function sleigh(){
  const b=new Builder(),wide=.62
  // The side of the tub: its rim, and its foot under that.
  const rim:[number,number][]=[[1.4,1.62],[1.2,1.42],[.9,1.2],[.5,1.02],[0,.94],[-.5,.98],[-.9,1.14],[-1.2,1.38],[-1.42,1.44]]
  const foot:[number,number][]=[[1.22,1.1],[1.08,.72],[.82,.5],[.5,.42],[0,.4],[-.5,.42],[-.84,.54],[-1.12,.86],[-1.36,1.3]]
  for(let i=1;i<rim.length;i++){
    const [a,c,d,e]=[rim[i-1],rim[i],foot[i],foot[i-1]]
    for(const s of [-1,1])b.quad([s*wide,a[1],a[0]],[s*wide,c[1],c[0]],[s*wide*.9,d[1],d[0]],[s*wide*.9,e[1],e[0]],paint)
    b.quad([-wide*.9,e[1],e[0]],[wide*.9,e[1],e[0]],[wide*.9,d[1],d[0]],[-wide*.9,d[1],d[0]],paint)
  }
  for(const s of [-1,1]){
    run(b,rim.map(([z,y]):P=>[s*wide,y,z]),.035,gilt)
    run(b,foot.map(([z,y]):P=>[s*wide*.92,y,z]),.02,gilt,4)
    // A runner with its curl, on three struts.
    run(b,[[s*.52,.1,1.7],[s*.52,.02,1.4],[s*.52,.02,-1.2],[s*.52,.1,-1.6],[s*.52,.32,-1.86],[s*.52,.58,-1.88],[s*.52,.7,-1.68],[s*.52,.6,-1.52]],.032,gilt)
    for(const z of [-.8,0,.8])b.tube([s*.52,.02,z],[s*.5,.5,z*.9],.024,gilt,4)
  }
  b.tube([-wide,1.62,1.4],[wide,1.62,1.4],.035,gilt,5);b.tube([-wide,1.44,-1.42],[wide,1.44,-1.42],.035,gilt,5)
  b.box(0,.85,.34,1.1,.12,.5,wood);b.box(0,1.08,.62,1.1,.5,.1,wood)
  // The sack, tied at the neck, with parcels around it.
  blob(b,[.02,1.42,1],[.5,.56,.36],0x6b4a2a,10);b.tube([.02,1.88,1],[.05,2.12,1.02],.12,0x6b4a2a,8,.2);b.tube([.02,1.86,1],[.02,1.94,1],.14,gilt,8)
  for(const [x,y,z,w,h,c,r] of [[-.42,1.42,.86,.3,.3,0x1f6b3a,wool],[.44,1.36,.9,.28,.24,0x2450a0,gilt],[-.2,1.86,.86,.26,.22,0xd8a530,coat],[.3,1.82,1.1,.24,.26,coat,wool]] as [number,number,number,number,number,number,number][]){
    b.box(x,y,z,w,h,w,c,x);b.box(x,y,z,w+.01,h+.01,.05,r,x);b.box(x,y,z,.05,h+.01,w+.01,r,x)
  }
  // Santa on the bench, the reins in his left hand.
  blob(b,[0,1.24,.24],[.35,.42,.31],coat,10);blob(b,[0,1.03,.2],[.37,.13,.33],wool,8)
  b.tube([0,1.18,.24],[0,1.26,.24],.36,leather,12);b.box(0,1.22,-.115,.12,.1,.03,gilt)
  for(const s of [-1,1])run(b,[[s*.16,.98,.1],[s*.18,.98,-.34],[s*.18,.62,-.5]],.12,coat,6,.09)
  run(b,[[-.3,1.5,.2],[-.42,1.26,-.02],[-.24,1.22,-.32]],.11,coat,6,.085)
  b.tube([-.27,1.225,-.28],[-.22,1.22,-.36],.1,wool,7);blob(b,[-.19,1.22,-.42],[.075,.075,.09],leather,6)
  blob(b,[0,1.78,.17],[.17,.19,.17],skin,9);blob(b,[0,1.77,-.01],[.035,.035,.04],0xd9775a,5)
  blob(b,[0,1.6,.05],[.17,.21,.13],wool,8);blob(b,[0,1.72,.0],[.11,.04,.05],wool,6);blob(b,[0,1.75,.26],[.19,.17,.13],wool,7)
  b.tube([0,1.87,.17],[0,1.95,.18],.19,wool,10)
  run(b,[[0,1.94,.18],[.02,2.1,.22],[.08,2.19,.32],[.16,2.14,.42]],.165,coat,8,.03);blob(b,[.17,2.1,.44],[.06,.06,.06],wool,6)
  // Reins and traces from the tub along the collars to the leader.
  const collars=(s:number):P[]=>[...Array.from({length:rows},(_,i):P=>[s*(abreast+.2),1.26,-3.95-2.3*i]),[s*.2,1.26,-3.95-2.3*rows]]
  for(const s of [-1,1]){
    run(b,[[s*.5,1,-1.2],...collars(s)],.014,leather,3)
    run(b,[[-.19,1.24,-.44],[s*.3,1.4,-1.5],...collars(s).map(([x,y,z]):P=>[x*.8,y+.22,z])],.01,leather,3)
  }
  const [nx,,nz]=team[team.length-1]
  blob(b,[nx,1.68,nz-1.31],[.065,.065,.065],0xe01a12,7)
  return b
}
/** The other arm, held up from the shoulder, so that he can wave. */
function arm(){
  const b=new Builder()
  run(b,[[0,0,0],[.2,.2,-.06],[.22,.52,-.12]],.11,coat,6,.085)
  b.tube([.22,.48,-.115],[.22,.57,-.13],.1,wool,7);blob(b,[.22,.66,-.14],[.075,.11,.06],leather,6)
  return b
}
function deer(){
  const b=new Builder()
  blob(b,[0,1.12,-.36],[.23,.29,.42],fur,9);blob(b,[0,1.12,.2],[.215,.25,.52],fur,9);blob(b,[0,1.14,.52],[.2,.24,.24],fur,8)
  blob(b,[0,1.02,-.1],[.17,.2,.5],pale,8);blob(b,[0,1.3,.74],[.05,.08,.1],wool,5)
  run(b,[[0,1.2,-.6],[0,1.48,-.8],[0,1.72,-.92]],.17,fur,8,.1);blob(b,[0,1.24,-.74],[.12,.22,.12],pale,7)
  blob(b,[0,1.76,-.98],[.095,.105,.15],fur,8);b.tube([0,1.75,-1.06],[0,1.69,-1.25],.08,fur,7,.055);blob(b,[0,1.685,-1.25],[.058,.05,.05],0x2a1d16,6)
  // A red collar with a bell, and a strap round the chest.
  b.tube([0,1.3,-.67],[0,1.36,-.71],.185,coat,9);blob(b,[0,1.17,-.87],[.05,.05,.05],gilt,5);b.tube([0,1.12,-.16],[0,1.12,-.1],.27,coat,9)
  for(const s of [-1,1]){
    b.tube([s*.07,1.83,-.92],[s*.2,1.88,-.88],.035,fur,5,.01)
    run(b,[[s*.05,1.84,-.95],[s*.13,2.06,-.86],[s*.3,2.24,-.76],[s*.32,2.46,-.84],[s*.24,2.62,-.94]],.024,horn,5,.01)
    b.tube([s*.12,2.03,-.87],[s*.13,2.14,-1.08],.017,horn,4,.007)
    b.tube([s*.3,2.24,-.76],[s*.44,2.36,-.7],.016,horn,4,.007);b.tube([s*.32,2.44,-.83],[s*.42,2.58,-.82],.014,horn,4,.006)
  }
  return b
}
function leg(){
  const b=new Builder()
  run(b,[[0,.05,0],[0,-.4,-.04],[0,-.84,.06]],.085,fur,6,.034);b.tube([0,-.82,.055],[0,-.95,.03],.036,0x2a1d16,6,.05)
  return b
}
/** Hips, two in front and two behind. The hind legs push while the front ones reach. */
const hips:[number,number,number,number][]=[[-.13,.95,-.46,0],[.13,.95,-.46,.5],[-.12,.95,.52,2.7],[.12,.95,.52,3.2]]

const turn=new T.Euler(),one=new T.Vector3(1,1,1),spin=new T.Quaternion(),at=new T.Vector3(),body=new T.Matrix4(),limb=new T.Matrix4()
interface Taxi{x:number;y:number;z:number;heading:number}
interface Trip{x:number;z:number;y:number;heading:number;t:number;start:number}
/** Santa crosses the sky in front of the driver as soon as New Year mode is on, and every couple of minutes from then on. */
export class Santa{
  readonly root=new T.Group()
  private herd!:T.InstancedMesh
  private legs!:T.InstancedMesh
  private wave!:T.Mesh
  private lights:LightField
  private trip?:Trip
  private wait=0
  /** The first flight after the mode was switched on begins in view. */
  private debut=true
  private clock=0
  /** `walls` gives the houses around a place, so that he keeps clear of towers and in sight. */
  constructor(private palette:Palette,private land:(x:number,z:number)=>number,private walls:(x:number,z:number,reach:number)=>Collider[],private random=Math.random){
    this.lights=new LightField({seconds:palette.time,night:palette.night})
    this.root.name='Santa';this.root.visible=false
    this.root.rotation.order='YXZ'
    this.root.userData.motionRoot=this.root.userData.omitFromProbe=true
  }
  get flying(){return !!this.trip}
  /** Nothing is made until he first sets out. */
  private build(){
    const cloth=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.7})
    cloth.name='Santa';cloth.userData.noSnow=true
    cloth.customProgramCacheKey=()=>'santa'
    cloth.onBeforeCompile=p=>{
      p.uniforms.santaNight=this.palette.night
      // The lamps on the sleigh are points that light nothing, so the paint gets their light here.
      p.fragmentShader='uniform float santaNight;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.55)*santaNight*1.3;')
    }
    const mesh=(b:Builder)=>new T.Mesh(geometry(b.finish()),cloth)
    const many=(b:Builder,n:number)=>{
      const m=new T.InstancedMesh(geometry(b.finish()),cloth,n)
      m.userData.motionIds=Int32Array.from({length:n},(_,i)=>i)
      return m
    }
    const tub=mesh(sleigh())
    this.wave=mesh(arm());this.wave.position.set(.27,1.5,.2)
    this.herd=many(deer(),team.length);this.legs=many(leg(),team.length*4)
    const l=new Bulbs(),[nx,,nz]=team[team.length-1]
    l.put(nx,1.68,nz-1.36,0xff2a14,.42)
    const lamps=[0xff3324,0x2bd04a,0xffb52e,0x4f90ff]
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const z=1.35-i*.25
        l.put(s*.66,.98+.3*z*z,z,lamps[i%4],.17)
      }
      l.put(s*.5,1.1,-1.5,0xffe2a8,.34)
    }
    // Stardust hangs behind the runners and spreads out as it falls.
    const dust=random(24)
    for(let i=0;i<420;i++){
      const t=dust()**1.5,a=dust()*6.283,r=Math.sqrt(dust())*(.3+1.5*t)
      l.put(Math.cos(a)*r,.45+Math.sin(a)*r*.7-1.5*t*t,1.5+20*t,[0xffe2a0,0xffffff,0xffc860][i%3],(.05+.11*dust())*(1.15-t))
    }
    this.lights.show(l)
    this.root.add(tub,this.wave,this.herd,this.legs,this.lights.points)
    for(const m of [tub,this.wave,this.herd,this.legs])m.frustumCulled=false
  }
  /** Set out on the way across the view that the houses hide least. Not at all when towers
   * stand in every one, and for the first flight not until there is open sky to see him in. */
  launch(from:Taxi){
    let best:Omit<Trip,'t'|'start'>|undefined,most=-1
    const {debut}=this,ahead=(d:number,right:number)=>[from.x+Math.sin(from.heading)*d+Math.cos(from.heading)*right,from.z-Math.cos(from.heading)*d+Math.sin(from.heading)*right] as const
    for(let i=0;i<8&&most<5;i++){
      // The first flight begins to the right of the middle, clear of the meters, and leads away to the left.
      const [x,z]=ahead(300+90*this.random(),debut?30:0)
      const heading=from.heading+(debut?-.7-.2*this.random():(this.random()<.5?-1:1)*(.75+.65*this.random())+(this.random()<.5?Math.PI:0))
      // Each new try goes a little higher, over the houses that hid the last one.
      const y=Math.max(from.y,this.land(x,z))+48+12*this.random()+2.5*i
      const at=(d:number)=>[x+Math.sin(heading)*d,z-Math.cos(heading)*d] as const
      let free=true
      for(let d=-half;d<=half&&free;d+=24)free=this.walls(...at(d),14).every(w=>w.y+w.height<=y-6)
      if(!free)continue
      const seen=[-lead,-50,0,60,130].filter(d=>this.sees(from,...at(d),y+6)).length
      if(seen>most){most=seen;best={x,y,z,heading}}
    }
    if(!best||debut&&most<3)return false
    if(!this.herd)this.build()
    const start=debut?(half-lead)/pace:0
    this.trip={...best,t:start,start}
    this.root.visible=true
    this.place(0)
    return true
  }
  /** Whether no house stands between the taxi and a place in the sky. */
  sees(from:{x:number;y:number;z:number},x:number,z:number,y:number){
    const eye=from.y+1.6,dx=x-from.x,dz=z-from.z,run=Math.hypot(dx,dz)
    for(let d=0;d<run;d+=12)for(const w of this.walls(from.x+dx*d/run,from.z+dz*d/run,12)){
      if(w.kind!=='wall')continue
      const ex=w.x2-w.x1,ez=w.z2-w.z1,det=dx*ez-dz*ex
      if(Math.abs(det)<1e-5)continue
      const ox=w.x1-from.x,oz=w.z1-from.z,t=(ox*ez-oz*ex)/det,u=(ox*dz-oz*dx)/det
      if(t>0&&t<1&&u>=0&&u<=1&&w.y+w.height>eye+(y-eye)*t)return false
    }
    return true
  }
  stop(){this.trip=undefined;this.root.visible=false;this.wait=0;this.debut=true}
  /** `open` is false where there is no sky, in a tunnel. */
  update(dt:number,from:Taxi,open:boolean){
    if(!this.trip){
      if((this.wait-=dt)>0||!open)return
      // Another way is tried soon when this one is blocked.
      if(!this.launch(from))this.wait=this.debut?.4:2
      return
    }
    this.trip.t+=dt
    if(this.trip.t*pace>half*2){this.stop();this.debut=false;this.wait=75+75*this.random();return}
    this.place(dt)
  }
  private place(dt:number){
    const p=this.trip!,d=p.t*pace-half,{root}=this
    this.clock+=dt
    const c=this.clock,edge=clamp(Math.min(p.t-p.start,(half*2-p.t*pace)/pace)/1.6),grown=size*edge*edge*(3-2*edge)
    root.position.set(p.x+Math.sin(p.heading)*d,p.y+1.6*Math.sin(c*.9)+7*(1-(d/half)**2),p.z-Math.cos(p.heading)*d)
    root.rotation.set(-.05*d/half+.03*Math.cos(c*.9),-p.heading,.05*Math.sin(c*.7))
    root.scale.setScalar(Math.max(.001,grown))
    this.wave.rotation.z=-.15+.38*Math.sin(c*5.2)
    team.forEach(([x,y,z],i)=>{
      // The leader keeps his head still: his nose is part of the harness.
      const phase=c*9.5-(i>>1)*.8,first=i===team.length-1,rock=first?0:.05
      spin.setFromEuler(turn.set(rock*Math.sin(phase+.6),0,0))
      body.compose(at.set(x,y+(first?0:.05*Math.sin(phase)),z),spin,one)
      this.herd.setMatrixAt(i,body)
      hips.forEach(([hx,hy,hz,lag],k)=>{
        spin.setFromEuler(turn.set((k<2?.25:-.2)+.72*Math.sin(phase+lag),0,0))
        limb.compose(at.set(hx,hy,hz),spin,one).premultiply(body)
        this.legs.setMatrixAt(i*4+k,limb)
      })
    })
    this.herd.instanceMatrix.needsUpdate=this.legs.instanceMatrix.needsUpdate=true
  }
}
