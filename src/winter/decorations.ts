import * as T from 'three'
import type {City} from '../city'
import {CURB,random,tileAt} from '../geo'
import type {Lamp} from '../lighting'
import {geometry,type Palette} from '../materials'
import {Builder,type P} from '../mesh'
import type {Collider} from '../physics'
import {lowGraphics} from '../render/low'
import {Bulbs,LightField} from './lights'
import {angel,bauble,cool,curtain,flake,gold,greatTree,kiosk,numerals,Spot,star,starArch,warm} from './pieces'
import {Santa} from './santa'
import {comingYear,season} from './season'
import {isInTunnel} from '../spans/profiles'

/** What stands where follows pictures of December 2026, listed in docs/christmas.md.
 * The motifs on the street lamps are this game's own. */
const tree={x:21,z:-689,height:19,reach:12.5}
const arch={x:7,z:-662,yaw:-1.3}
const year={x:-24,z:-585,yaw:-.47}
const fountain={x:-231.9,z:-860.2}
/** Knez Mihailova, from Palata Albanija to Kalemegdan. */
const walk:[number,number][]=[[-56,-646],[-232,-862],[-330,-985]]
/** Trg Nikole Pašića, where the balls hang in the plane trees. */
const pasic={west:345,east:505,north:-245,south:-55}

interface Post{x:number;z:number;r:number;h:number}
export class Decorations{
  readonly root=new T.Group()
  readonly santa:Santa
  private posts:Post[]=[]
  private stalls:Post[]=[]
  private fixed:LightField
  private near:LightField
  private standing?:T.Mesh
  private hanging?:T.Mesh
  private lamps:Lamp[]=[]
  private stamp=''
  private facing=new WeakMap<Lamp,number>()
  constructor(scene:T.Scene,private city:City,private palette:Palette){
    const shared={seconds:palette.time,night:palette.night}
    this.fixed=new LightField(shared);this.near=new LightField(shared)
    this.root.name='Christmas decorations';this.root.visible=false
    this.root.add(this.fixed.points,this.near.points)
    const land=(x:number,z:number)=>city.roads.land.at(x,z)
    this.santa=new Santa(palette,land,(x,z,reach)=>city.obstacles(x,z,reach))
    scene.add(this.root,this.santa.root)
    this.show(season.on)
  }
  show(on:boolean){
    this.root.visible=on
    if(!on)this.santa.stop()
    if(on&&!this.standing)this.build()
    const {fixed}=this.palette.lamps
    if(on)for(const l of this.lamps){if(!fixed.includes(l))fixed.push(l)}
    else for(const l of this.lamps)fixed.splice(fixed.indexOf(l)>>>0,1)
    this.stamp=''
  }
  private spot(x:number,z:number,yaw:number){return new Spot(x,this.city.roads.land.at(x,z)+CURB,z,yaw)}
  private mesh(b:Builder){
    const m=new T.Mesh(geometry(b.finish()),this.palette.solid)
    m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false
    this.root.add(m)
    return m
  }
  /** The pieces that stand on the squares. */
  private build(){
    const b=new Builder(),l=new Bulbs(),post=(x:number,z:number,r:number,h:number)=>this.posts.push({x,z,r,h})
    const s=this.spot(tree.x,tree.z,0),fir=greatTree(b,l,s,tree.height,tree.reach,14,(x,z)=>!this.onRoad(x,z,1))
    post(tree.x,tree.z,fir.radius,tree.height)
    for(const [x,z] of fir.feet)post(x,z,.12,4)
    for(const [x,z] of starArch(b,l,this.spot(arch.x,arch.z,arch.yaw)))post(x,z,.16,3)
    for(const [x,z] of numerals(b,l,this.spot(year.x,year.z,year.yaw),comingYear()))post(x,z,.4,2.7)
    for(let i=0;i<6;i++){
      const a=(i+.5)*Math.PI/3,x=fountain.x+Math.cos(a)*6.4,z=fountain.z+Math.sin(a)*6.4
      // Facing outwards, away from the water.
      angel(b,l,this.spot(x,z,a-Math.PI/2));post(x,z,.62,2.5)
    }
    this.standing=this.mesh(b);this.fixed.show(l)
    const lamp=(x:number,z:number,up:number,reach:number)=>this.lamps.push({x,z,y:this.city.roads.land.at(x,z)+up,warm:true,reach})
    lamp(tree.x,tree.z,6,17);lamp(arch.x,arch.z,5,13);lamp(year.x,year.z,4,11);lamp(fountain.x,fountain.z,6,15)
  }
  private onRoad(x:number,z:number,margin:number){
    const q=this.city.roads.snap(x,z,30)
    return !!q&&Math.hypot(q.x-x,q.z-z)<q.seg.road.width/2+margin
  }
  /** Distance to the houses to one side, or nothing within reach. */
  private wall(x:number,z:number,dx:number,dz:number,reach:number){
    let best=Infinity
    const block=this.city.tiles.get(tileAt(x,z))
    if(!block)return
    for(const w of this.city.obstacles(x,z,reach)){
      if(w.kind!=='wall')continue
      const ex=w.x2-w.x1,ez=w.z2-w.z1,det=dx*ez-dz*ex
      if(Math.abs(det)<1e-5)continue
      const ox=w.x1-x,oz=w.z1-z,t=(ox*ez-oz*ex)/det,u=(ox*dz-oz*dx)/det
      if(t>.5&&u>=0&&u<=1&&t<best)best=t
    }
    return best<reach?best:undefined
  }
  /** The pieces tied to houses, trees and street lamps, once those are loaded. */
  private dress(px:number,pz:number){
    const b=new Builder(),l=new Bulbs(),{city}=this,plain=lowGraphics.on
    const land=(x:number,z:number)=>city.roads.land.at(x,z)+CURB
    const close=(x:number,z:number,r:number)=>Math.hypot(x-px,z-pz)<r
    this.stalls.length=0
    let n=0
    for(let i=1;i<walk.length;i++){
      const [x1,z1]=walk[i-1],[x2,z2]=walk[i],run=Math.hypot(x2-x1,z2-z1),dx=(x2-x1)/run,dz=(z2-z1)/run
      for(let d=12;d<run-6;d+=24,n++){
        const x=x1+dx*d,z=z1+dz*d
        if(!close(x,z,470))continue
        const left=this.wall(x,z,dz,-dx,17),right=this.wall(x,z,-dz,dx,17)
        if(!left||!right||left+right<6||left+right>26)continue
        const y=land(x,z)+7.4
        curtain(b,l,[x+dz*(left-.1),y,z-dx*(left-.1)],[x-dz*(right-.1),y,z+dx*(right-.1)],plain)
        if(n%3!==1)continue
        // A stall against the houses, facing the street.
        const sx=x+dx*9-dz*(right-1.9),sz=z+dz*9+dx*(right-1.9)
        if(city.tiles.get(tileAt(sx,sz))?.sample(sx,sz)!==1||city.obstacles(sx,sz,1.6).some(w=>w.kind==='pole'||w.kind==='box'))continue
        const yaw=Math.atan2(-dz,-dx)
        kiosk(b,l,new Spot(sx,land(sx,sz),sz,yaw),yaw);this.stalls.push({x:sx,z:sz,r:1.45,h:2.6})
      }
    }
    if(close((pasic.west+pasic.east)/2,(pasic.north+pasic.south)/2,460))for(const w of city.obstacles((pasic.west+pasic.east)/2,(pasic.north+pasic.south)/2,130)){
      if(w.kind!=='pole'||!String(w.id).startsWith('city-tree')||w.x<pasic.west||w.x>pasic.east||w.z<pasic.north||w.z>pasic.south)continue
      const rng=random(Math.round(w.x*13+w.z*71)>>>0),count=plain?3:5
      for(let i=0;i<count;i++){
        const a=i*2.4+rng(),r=.9+rng()*1.7,size=.2+rng()*.2,up=3.3+rng()*2.2
        bauble(b,l,[w.x+Math.cos(a)*r,w.y+up,w.z+Math.sin(a)*r],size,[0xb3161d,0xc99a35,0xb9bcc0][i%3],.5+rng()*.6)
      }
      if(rng()<.3){
        const a=rng()*6.283,x=w.x+Math.cos(a)*1.5,z=w.z+Math.sin(a)*1.5
        bauble(b,l,[x,land(x,z)+.5,z],.52,rng()<.5?0xb3161d:0xc99a35,0)
      }
    }
    // A star or a snowflake under every street lamp.
    for(const block of city.tiles.values())for(const lamp of block.lamps){
      const up=lamp.y-city.roads.land.at(lamp.x,lamp.z)
      if(up<5.6||up>13||!close(lamp.x,lamp.z,plain?170:320))continue
      let yaw=this.facing.get(lamp)
      if(yaw===undefined){
        const q=city.roads.snap(lamp.x,lamp.z,24)
        yaw=q?q.seg.angle:NaN;this.facing.set(lamp,yaw)
      }
      if(yaw!==yaw)continue
      const s=new Spot(lamp.x,lamp.y,lamp.z,yaw),to=(u:number,v:number):P=>s.at(u,v),detail=close(lamp.x,lamp.z,130)?b:undefined
      b.tube(to(0,-.05),to(0,-.55),.012,0x303336,3)
      const gap=detail&&!plain?.12:.24,size=gap*.62
      if(Math.floor(lamp.x+lamp.z)&1){
        star(detail,l,to,0,-1.3,.72,gold,gap,.016,size)
        for(const k of [-1,0,1])l.string(to(k*.13,-1.95),to(k*.34,-2.75+Math.abs(k)*.22),0,gap,k?warm:cool,size)
      }else flake(detail,l,to,0,-1.3,.72,gap,size)
    }
    if(this.hanging){this.hanging.removeFromParent();this.hanging.geometry.dispose()}
    this.hanging=b.indices.length?this.mesh(b):undefined
    this.near.show(l)
  }
  update(dt:number,at:{x:number;y:number;z:number;heading:number}){
    if(!season.on)return
    this.santa.update(dt,at,!isInTunnel(this.city.roads,at))
    this.refresh(at)
  }
  /** Hang up what belongs around a place. */
  refresh(at:{x:number;z:number}){
    if(!season.on)return
    // Again after a longer way, and when a tile of the city has come or gone.
    const stamp=[Math.round(at.x/70),Math.round(at.z/70),lowGraphics.on,...this.city.tiles.keys()].join()
    if(stamp!==this.stamp){this.stamp=stamp;this.dress(at.x,at.z)}
    const d=Math.min(...[tree,arch,year,fountain].map(p=>Math.hypot(p.x-at.x,p.z-at.z)))
    this.standing!.visible=this.fixed.points.visible=d<620
  }
  /** Pedestrians keep out of these, and so does the crowd's choice of ways. */
  taken(x:number,z:number,r:number){
    if(!season.on)return false
    for(const list of [this.posts,this.stalls])for(const p of list)if((p.x-x)**2+(p.z-z)**2<(p.r+r)**2)return true
    return false
  }
  collide(x:number,z:number,r:number,out:Collider[]){
    if(!season.on)return
    for(const list of [this.posts,this.stalls])for(const p of list){
      if(Math.hypot(p.x-x,p.z-z)>p.r+r)continue
      out.push({kind:'pole',id:'christmas:'+p.x+':'+p.z,x:p.x,y:this.city.roads.land.at(p.x,p.z),z:p.z,radius:p.r,height:p.h})
    }
  }
}
