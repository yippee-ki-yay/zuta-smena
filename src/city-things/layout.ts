import {CURB,TILE,d2Seg,inRing,mix,onSeg,random,type Buckets,type Road,type Roads,type Segment,type XZ} from '../geo'
import {type P} from '../mesh'
import type {Collider} from '../physics'
import {gapTo} from '../novi/props'
import {centre} from './ground'
import {cobbles,oldCity,trolley} from './lists'
import * as M from './models'
import {containers,ranks} from './sites.json'
import {overrun} from './turns'
import {zoneAt} from './zones'
import routes from '../traffic/bus-routes.json'

// Where the things of today's streets stand east of the Sava. The tile says
// what is free; everything here keeps to paving and off the carriageway.
export interface Site {
  ox:number;oz:number;roads:Roads;kit:M.Kit
  walls:Buckets<Collider>
  sample:(x:number,z:number)=>number
  /** Neither a road, a rail, a monument nor a taxi stop. */
  open:(x:number,z:number,offset:number)=>boolean
  /** Also not taken by anything put here before. */
  clear:(x:number,z:number,offset:number)=>boolean
  /** Everything drawn after begin() belongs to the next collider with a mass. */
  begin:()=>void
  box:(x:number,y:number,z:number,a:number,w:number,l:number,h:number,mass?:number)=>void
  post:(x:number,y:number,z:number,h:number,r:number,mass?:number,shade?:boolean)=>void
  light:(p:P,warm:boolean,reach:number)=>void
}
const hash=(x:number,z:number,k=0)=>random(Math.round(x*7)*3643+Math.round(z*7)*911+k*77)()
const banded=/^(Skadarska|Džordža Vašingtona)$/
const rows=new Set(['Karađorđeva','Starine Novaka','Zeleni venac','Bulevar despota Stefana','Takovska'])
/** Within reach of a mapped group of containers, drawn as containers. */
export const atContainers=(x:number,z:number)=>containers.some(c=>Math.abs(c[0]-x)<9.2&&Math.abs(c[1]-z)<9.2)

interface Kerb {road:Road;seg:Segment;a:number;x:number;z:number;off:number}
export class CityThings {
  /** What was put where, for the tests. */
  readonly log:[string,number,number][]=[]
  /** Stretches of kerb without posts, where people get on and off. */
  private busy:{x:number;z:number;r:number}[]=[]
  private corners:XZ[]=[]
  private posts=new Set<number>()
  constructor(private site:Site){}
  private tally(k:string,x:number,z:number){this.log.push([k,x,z])}
  private inside(x:number,z:number){const {ox,oz}=this.site;return x>=ox&&x<ox+TILE&&z>=oz&&z<oz+TILE}
  private y(x:number,z:number){return this.site.roads.land.at(x,z)+CURB}
  /** The kerb nearest to a point, seen so that the point lies to the right. */
  private kerb(x:number,z:number,reach:number):Kerb|undefined{
    const q=this.site.roads.snap(x,z,reach,undefined,true)
    if(!q||q.seg.road.tunnel)return
    const {seg}=q,off=(z-q.z)*seg.dx-(x-q.x)*seg.dz,a=seg.angle+(off<0?Math.PI:0),w=seg.road.width/2
    return {road:seg.road,seg,a,x:q.x+Math.cos(a)*w,z:q.z+Math.sin(a)*w,off:Math.abs(off)-w}
  }
  /** Whether a level footprint of w by d fits on free paving. Facades keep
   * room for people to come out and pass. */
  private room(x:number,z:number,yaw:number,w:number,d:number,offset:number,facade=1.1){
    const {site}=this,c=Math.cos(yaw),s=Math.sin(yaw),y=this.y(x,z),n=Math.ceil(w/.8),m=Math.ceil(d/.8)
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const r=w*(i/n-.5),t=d*(j/m-.5),px=x+c*r-s*t,pz=z+s*r+c*t
      if(!this.inside(px,pz)||site.sample(px,pz)!==1||Math.abs(this.y(px,pz)-y)>.16+.03*w)return false
      for(const q of site.walls.within(px,pz,2))if(gapTo(q,px,pz)<(q.kind==='wall'?facade:.25))return false
      if(!site.clear(px,pz,offset))return false
    }
    return true
  }
  kiosk(x:number,z:number){
    const k=this.kerb(x,z,60)
    if(!k)return
    const yaw=k.a-Math.PI/2,c=Math.cos(yaw),s=Math.sin(yaw)
    // The counter and the fridges take .8 m in front of the body.
    for(const [w,d] of [[4,2.4],[3.3,1.9],[2.7,1.5]])for(const u of [0,.7,-.7,1.6,-1.6,2.8,-2.8])for(const v of [0,.6,-.6,1.3]){
      const px=x+c*u-s*v,pz=z+s*u+c*v
      if(!this.room(px+s*.4,pz-c*.4,yaw,w+.1,d+.9,.45,.9))continue
      M.kiosk(M.frame(this.site.kit,px,this.y(px,pz),pz,yaw),w,d,Math.floor(hash(x,z)*97))
      this.site.box(px,this.y(px,pz)-.2,pz,yaw,w,d,3.1);this.site.box(px+s*(d/2+.4)-c*(w/2-.7),this.y(px,pz)-.2,pz-c*(d/2+.4)-s*(w/2-.7),yaw,1.4,.7,2.1)
      this.busy.push({x:px,z:pz,r:4});this.tally('kiosk',px,pz);return
    }
  }
  stop(x:number,z:number,name:string){
    const k=this.kerb(x,z,52)
    if(!k||this.busy.some(b=>Math.hypot(b.x-k.x,b.z-k.z)<11))return
    const yaw=k.a-Math.PI/2,c=Math.cos(yaw),s=Math.sin(yaw),kit=this.site.kit
    const at=(r:number,d:number):[number,number]=>[k.x+c*r-s*d,k.z+s*r+c*d]
    const flat=(r:number,d:number)=>{const [px,pz]=at(r,d);return M.frame(kit,px,this.y(px,pz),pz,yaw)}
    let end=0,placed=false
    const deck=k.seg.elevated
    search:for(const n of k.road.name==='Zeleni venac'?[3,2,1]:[1])for(const d of [1.25,1.7,Math.max(1.25,k.off)])for(const u of [0,2,-2,4,-4,6,-6,8,-8]){
      const [px,pz]=at(u,d),L=n*4.2
      if(deck||!this.room(px,pz,yaw,L+.3,1.5,.2,.8))continue
      M.shelter(flat(u,d),name,n,Math.floor(hash(x,z)*7))
      const [bx,bz]=at(u,d+.53);this.site.box(bx,this.y(px,pz)-.2,bz,yaw,L,.14,2.7)
      end=u+L/2;placed=true;this.tally('shelter',px,pz)
      const t=u-L/2-2.1,[tx,tz]=at(t,.95)
      if(this.room(tx,tz,yaw,1.4,.2,.4)){
        this.site.begin();M.timetable(flat(t,.95),name);this.site.box(tx,this.y(tx,tz),tz,yaw,1.32,.1,2.7,60)
      }
      break search
    }
    for(const r of [end+(placed?1.3:0),end+2.4,end+4])for(const d of [.5,.9]){
      const [px,pz]=at(r,d)
      if(!this.site.clear(px,pz,.38)||this.site.sample(px,pz)===4)continue
      this.site.begin();M.stopSign(M.frame(kit,px,this.y(px,pz),pz,k.a+Math.PI));this.site.post(px,this.y(px,pz),pz,3.1,.045,30)
      this.tally('stop sign',px,pz);this.busy.push({x:k.x,z:k.z,r:15});return
    }
    this.busy.push({x:k.x,z:k.z,r:15})
  }
  taxis(){
    for(const [x,z] of ranks){
      if(!this.inside(x,z))continue
      const k=this.kerb(x,z,16)
      if(!k)continue
      for(const u of [7,8.5,5.5,4]){
        const [px,pz]=[k.x+Math.sin(k.a)*u+Math.cos(k.a)*.5,k.z-Math.cos(k.a)*u+Math.sin(k.a)*.5]
        if(!this.inside(px,pz)||!this.site.clear(px,pz,.38))continue
        const y=this.y(px,pz),f=M.frame(this.site.kit,px,y,pz,k.a+Math.PI),icon=f.signs.icon('taxi')
        this.site.begin();f.tube([0,-.06,0],[0,2.9,0],.034,M.galvanized,6);f.box(0,2.55,-.03,.58,.58,.02,0x9b9f9e)
        f.print([.3,2.25,-.045],[-.3,2.25,-.045],.6,icon);f.print([-.3,2.25,-.018],[.3,2.25,-.018],.6,icon)
        this.site.post(px,y,pz,2.9,.045,30);this.tally('taxi sign',px,pz);break
      }
      this.busy.push({x:k.x,z:k.z,r:10})
    }
  }
  containers(){
    const paints=[0x74767a,0x74767a,0x84878a,0x4c5058,0xc3c2bf]
    for(const [x,z,n] of containers){
      if(!this.inside(x,z)||!oldCity(x))continue
      const k=this.kerb(x,z,34)
      if(!k||k.seg.elevated)continue
      const yaw=k.a-Math.PI/2,c=Math.cos(yaw),s=Math.sin(yaw),pale=Math.floor(hash(x,z)*5)
      row:for(let m=Math.min(7,Math.max(2,n));m>0;m--)for(const d of k.off>3?[k.off,.78]:[.78,1.2])for(const u of [0,2,-2,4,-4,7,-7]){
        const px=k.x+c*u-s*d,pz=k.z+s*u+c*d,w=m*1.5
        if(!this.room(px,pz,yaw,w,1.2,.14,1.2))continue
        for(let i=0;i<m;i++){
          const r=(i-(m-1)/2)*1.5,seed=hash(x+i*3,z,5),qx=px+c*r,qz=pz+s*r,y=this.y(qx,qz),turn=yaw+(seed-.5)*.09
          this.site.begin()
          M.container(M.frame(this.site.kit,qx,y,qz,turn),paints[(pale+(seed<.2?1:0))%5],seed>.86?1:0,seed<.3?Math.floor(seed*26):-1)
          this.site.box(qx,y,qz,turn,1.38,1.07,1.4,150);this.tally('container',qx,qz)
        }
        this.busy.push({x:px,z:pz,r:w/2+1.2});break row
      }
    }
  }
  /** Posts, wires and street lamps of the trolleybus streets, and the black
   * lanterns of the cobbled ones. Other streets take `lamp` as they come. */
  wires(segments:Iterable<Segment>,places:(s:Segment)=>[number,number][]){
    const {site}=this,{roads,kit}=site,b=kit.solid
    for(const s of segments){
      if(!s.elevated&&!s.road.tunnel&&cobbles.has(s.road.id)){
        for(let d=(20-s.along%20)%20;d<s.length;d+=20){
          const side=Math.floor((s.along+d)/20)%2?1:-1
          for(const off of [.6,.95]){
            const p=onSeg(s,d/s.length,side*(s.road.width/2+off))
            if(!site.clear(p.x,p.z,.4)||site.sample(p.x,p.z)!==1)continue
            const y=this.y(p.x,p.z)
            M.lantern(M.frame(kit,p.x,y,p.z,s.angle));site.post(p.x,y,p.z,4,.2);site.light([p.x,y+3.4,p.z],true,15);this.tally('lantern',p.x,p.z);break
          }
        }
        continue
      }
      if(!trolley.has(s.road.id))continue
      const road=s.road,lines=wireLines(roads,s)
      if(this.inside(...middle(s)))for(const line of lines)for(let i=0,n=s.elevated?1:spans(line);i<n;i++)b.tube(wireAt(roads,line,i/n,s),wireAt(roads,line,(i+1)/n,s),.013,0x343638,3)
      if(s.elevated||s.road.tunnel)continue
      for(const [d,side] of places(s)){
        const u=d/s.length,mid=onSeg(s,u)
        if(!this.inside(mid.x,mid.z))continue
        const posts:P[]=[]
        for(const e of [side,-side])for(const off of [.95,1.4]){
          const p=onSeg(s,u,e*(road.width/2+off))
          if(!site.clear(p.x,p.z,.34))continue
          const y=this.y(p.x,p.z),f=M.frame(kit,p.x,y,p.z,s.angle)
          if(e===side)this.head(f,9.1,e,hash(p.x,p.z)<.3?road.id%4:-1)
          else f.tube([0,-.1,0],[0,7.4,0],.095,M.pole,7,.07)
          site.post(p.x,y,p.z,8,.12);posts.push([p.x,y+7,p.z]);this.tally('wire post',p.x,p.z);break
        }
        if(!posts.length||!lines.length)continue
        // From post to post, or a bracket as far as the outer pair.
        const on=lines.map(line=>wireAt(roads,line,u))
        const far=posts[1]??[...on].sort((a,c)=>dist(c,posts[0])-dist(a,posts[0]))[0],from=posts[0],L=dist(from,far)
        const sag=(t:number)=>posts[1]?mix(from[1],far[1],t)-.55*4*t*(1-t):mix(from[1]-.5,far[1]+.3,t)
        for(let i=0;i<4;i++)b.tube([mix(from[0],far[0],i/4),sag(i/4),mix(from[2],far[2],i/4)],[mix(from[0],far[0],(i+1)/4),sag((i+1)/4),mix(from[2],far[2],(i+1)/4)],posts[1]?.011:.028,posts[1]?0x343638:M.pole,posts[1]?3:4)
        for(const p of on)b.tube([p[0],sag(dist(from,p)/L),p[2]],p,.012,0x2a2c2e,3)
      }
    }
  }
  private head(f:M.Frame,h:number,side:number,panels:number){
    this.site.light(M.lampPost(f,h,side,panels),h<8,h*2.23)
  }
  lamp(x:number,y:number,z:number,a:number,side:number,h:number,road:Road,u:number){
    const f=M.frame(this.site.kit,x,y,z,a),main=road.idx>=4
    this.head(f,h,side,main&&u>.7?road.id%4:-1)
    if(!main&&road.bits&(side>0?32:64)&&u>.05&&u<.6)M.parkingPlates(M.frame(this.site.kit,x,y,z,side<0?a+Math.PI:a),f.signs.zone(zoneAt(x,z)))
  }
  /** A pair of plates every 33 m along marked parking. */
  parking(s:Segment){
    if(s.elevated||!oldCity(s.a.x)||s.road.idx<1||s.road.idx>7)return
    for(const side of [-1,1]){
      if(!(s.road.bits&(side>0?32:64)))continue
      for(let d=(33-(s.along+s.road.id%20)%33)%33;d<s.length;d+=33)for(const off of [2.75,2.45,.5]){
        const p=onSeg(s,d/s.length,side*(s.road.width/2+off))
        if(this.site.sample(p.x,p.z)!==1||!this.site.clear(p.x,p.z,.4)||[...this.site.walls.within(p.x,p.z,1)].some(w=>gapTo(w,p.x,p.z)<.3))continue
        const y=this.y(p.x,p.z),f=M.frame(this.site.kit,p.x,y,p.z,s.angle+(side<0?Math.PI:0))
        this.site.begin();f.tube([0,-.06,0],[0,3.66,0],.036,M.galvanized,6);M.parkingPlates(f,f.signs.zone(zoneAt(p.x,p.z)))
        this.site.post(p.x,y,p.z,3.6,.045,34);this.tally('parking plate',p.x,p.z);break
      }
    }
  }
  /** Two blades at right angles on top of one post, one for each street. */
  corner(s:Segment){
    const r=s.road,{site}=this
    const cross=s.a.links.find(q=>q!==s&&q.road.name&&q.road.name!==r.name&&q.road.idx>=1&&Math.abs(q.dx*s.dz-q.dz*s.dx)>.5)
    for(const d of [1.6,3.4,5.4,7.7]){
      const p=onSeg(s,Math.min(d+(cross?.road.width??0)/2,s.length*.6)/s.length,r.width/2+1)
      if(this.corners.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<11))return
      if(!site.clear(p.x,p.z,.5)||site.sample(p.x,p.z)!==1)continue
      const y=this.y(p.x,p.z)
      this.corners.push(p);site.begin();M.frame(site.kit,p.x,y,p.z,0).tube([0,-.06,0],[0,2.95,0],.03,M.galvanized,6)
      this.blade(p.x,y,p.z,2.8,s.angle-Math.PI/2,r.name)
      if(cross)this.blade(p.x,y,p.z,2.53,s.angle,cross.road.name)
      site.post(p.x,y,p.z,2.9,.04,28);this.tally('blades',p.x,p.z);return
    }
  }
  blade(x:number,y:number,z:number,h:number,yaw:number,name:string){
    M.blade(M.frame(this.site.kit,x,y,z,yaw),h,Math.min(1.45,.62+name.length*.045),this.site.kit.signs.blade(name))
  }
  bollards(segments:Iterable<Segment>){
    const {site}=this,used=this.posts
    for(const s of segments){
      const r=s.road,full=rows.has(r.name)
      if(s.elevated||r.tunnel||r.bits&14||r.idx<2||r.idx>7||cobbles.has(r.id)||s.length<4||!oldCity(s.a.x))continue
      if(!full&&(r.idx<4||!inRing(s.a.x,s.a.z,centre)))continue
      const pale=r.name==='Zeleni venac',step=pale?2.7:1.5
      const node=(n:Segment['a'])=>n.signal&2||n.links.length>2
      for(const side of [-1,1]){
        if(r.bits&(side>0?32:64))continue
        // Short rows either side of a corner, not on every one of them.
        if(!full&&hash(s.a.x,s.a.z,side)<.35)continue
        for(let d=(step-s.along%step)%step;d<s.length;d+=step){
          const near=Math.min(node(s.a)?d:99,node(s.b)?s.length-d:99),zebra=Math.min(s.a.signal&2?d:99,s.b.signal&2?s.length-d:99)
          if(zebra<3.1||!full&&near>15)continue
          const p=onSeg(s,d/s.length,side*(r.width/2+.35)),{x,z}=p
          if(!this.inside(x,z)||site.sample(x,z)!==1||overrun(x,z))continue
          const cell=Math.round(x)*4096+Math.round(z)
          if(used.has(cell)||this.busy.some(b=>Math.hypot(b.x-x,b.z-z)<b.r))continue
          let free=true
          for(const w of site.walls.within(x,z,1))if(gapTo(w,x,z)<(w.kind==='wall'?1.3:String(w.id).endsWith('bollard')?1:.45))free=false
          if(!free||!site.open(x,z,.27))continue
          used.add(cell)
          const y=this.y(x,z),kind=pale?'pale':near<9&&(full||banded.test(r.name))&&hash(s.a.x,s.b.z)<.5?'banded':'steel'
          site.begin();M.bollard(site.kit.solid,x,y,z,s.angle,kind);site.post(x,y,z,.95,.05,38,false);this.tally('bollard',x,z)
        }
      }
    }
  }
  /** A building site and a closed path, where photographs show them. */
  fences(){
    const [x,z,n]=[501,1495,14],k=this.inside(x,z)&&this.kerb(x,z,40)
    if(k){
      const yaw=k.a-Math.PI/2,c=Math.cos(yaw),s=Math.sin(yaw)
      for(const back of [Math.max(3.2,k.off),4,5,6.5]){
        const spots=Array.from({length:n},(_,i)=>{const u=(i-(n-1)/2)*2.5;return [k.x+c*u-s*back,k.z+s*u+c*back]}).filter(([a,b])=>this.room(a,b,yaw,2.4,.4,1.6,1.3))
        if(spots.length<n*.6)continue
        spots.forEach(([a,b],i)=>{const y=this.y(a,b);M.hoarding(M.frame(this.site.kit,a,y,b,yaw),i);this.site.box(a,y-.2,b,yaw,2.5,.12,2.4);this.tally('hoarding',a,b)})
        break
      }
    }
    for(let i=0;i<9;i++){
      // Along the edge of Pionirski park.
      const k=this.inside(408,0)&&this.kerb(408,0,60)
      if(!k)return
      const yaw=k.a-Math.PI/2,u=(i-4)*2.25,back=Math.max(2.6,k.off),x=k.x+Math.cos(yaw)*u-Math.sin(yaw)*back,z=k.z+Math.sin(yaw)*u+Math.cos(yaw)*back
      if(!this.room(x,z,yaw,2.1,.3,1.6))continue
      const y=this.y(x,z);this.site.begin();M.barrier(M.frame(this.site.kit,x,y,z,yaw));this.site.box(x,y,z,yaw,2.14,.3,1.1,24);this.tally('barrier',x,z)
    }
  }
  fountain(){
    const [x,z]=[-231.9,-860.2]
    if(!this.inside(x,z))return
    const y=this.y(x,z);M.delijska(M.frame(this.site.kit,x,y,z,-.6));this.site.post(x,y-.1,z,4,3.62);this.tally('fountain',x,z)
  }
}
const dist=(a:P,b:P)=>Math.hypot(a[0]-b[0],a[2]-b[2])
const middle=(s:Segment):[number,number]=>[(s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2]
/** Direction and width of the trolleybus line through a node of a segment. */
function through(s:Segment,atStart:boolean){
  const n=atStart?s.a:s.b
  let best:Segment|undefined,fit=.35,turn=1
  for(const q of n.links){
    if(q===s||!trolley.has(q.road.id)||q.road.one!==s.road.one)continue
    const same=(atStart?q.b:q.a)===n,k=(q.dx*s.dx+q.dz*s.dz)*(same?1:-1)
    if(k>fit){fit=k;best=q;turn=same?1:-1}
  }
  if(!best)return {dx:s.dx,dz:s.dz,width:s.road.width,stretch:1}
  const x=s.dx+best.dx*turn,z=s.dz+best.dz*turn,l=Math.hypot(x,z)
  return {dx:x/l,dz:z/l,width:(s.road.width+best.road.width)/2,stretch:1/Math.max(.6,(x*s.dx+z*s.dz)/l)}
}
const spans=([p,q]:[P,P])=>Math.max(1,Math.ceil(dist(p,q)/24))
/** A point of a wire, which follows the slope of the street from span to span. */
export function wireAt(roads:Roads,line:[P,P],u:number,s?:Segment):P{
  if(s?.elevated)return [mix(line[0][0],line[1][0],u),mix(line[0][1],line[1][1],u),mix(line[0][2],line[1][2],u)]
  const [p,q]=line,n=spans(line),i=Math.min(n-1,Math.floor(u*n)),y=(k:number)=>k===0?p[1]:k===n?q[1]:roads.land.at(mix(p[0],q[0],k/n),mix(p[2],q[2],k/n))+5.75
  return [mix(p[0],q[0],u),mix(y(i),y(i+1),u*n-i),mix(p[2],q[2],u)]
}
type Span=[P,P][]
const trolleyRoutes=routes.filter(r=>r.trolley)
const liveWays=new Set(trolleyRoutes.flatMap(r=>r.ways.map(Math.abs)))
const spansByRoads=new WeakMap<Roads,Map<Segment,Span>>()

/** Use the actual route to join the correct pair through turns and lane
 * changes. The moving shoes and the tile on either side share the joint. */
export function wireLines(roads:Roads,s:Segment):Span{
  if(!liveWays.has(s.road.id))return wiresOver(roads,s)
  let map=spansByRoads.get(roads)
  if(!map){
    map=new Map()
    spansByRoads.set(roads,map)
    for(const route of trolleyRoutes){
      let previous:P[]|undefined
      for(const id of route.ways){
        const segments=roads.byId.get(Math.abs(id))?.segments
        if(!segments){previous=undefined;continue}
        const rev=id<0
        for(const seg of rev?[...segments].reverse():segments){
          const lines=map.get(seg)??wiresOver(roads,seg)
          map.set(seg,lines)
          if(!lines.length){previous=undefined;continue}
          const pair=rev?lines.slice(-2).reverse():lines.slice(0,2)
          if(previous&&dist(previous[0],pair[0][rev?1:0])<6){
            const [left,right]=previous
            const a=pair[0][rev?1:0],b=pair[1][rev?1:0]
            // Averaging the ends separately pinches the two wires together
            // on a sharp corner. Keep their 60 cm spacing on the bisector.
            const dx=right[0]-left[0]+b[0]-a[0],dz=right[2]-left[2]+b[2]-a[2]
            const scale=.3/Math.max(.001,Math.hypot(dx,dz))
            for(const [k,offset] of [dx*scale,0,dz*scale].entries()){
              const mid=(left[k]+right[k]+a[k]+b[k])*.25
              left[k]=a[k]=mid-offset
              right[k]=b[k]=mid+offset
            }
          }
          previous=pair.map(l=>l[rev?0:1])
        }
      }
    }
  }
  return map.get(s)??[]
}

function wiresOver(roads:Roads,s:Segment):Span{
  // The approaches to the Ruzveltova underpass descend below the terrain.
  // Lower both pairs to the tunnel ceiling height before the portals.
  const cut=s.elevated&&liveWays.has(s.road.id)
  if(!cut&&(s.elevated||s.road.tunnel)||s.length<.1)return []
  // Wires stop short of a bridge that is too low for them.
  const [mx,mz]=middle(s),low=roads.land.at(mx,mz)
  if(!cut)for(const q of roads.grid.at(mx,mz))if(q.elevated&&!q.road.tunnel&&d2Seg(q,mx,mz)<(q.road.width/2+3)**2&&Math.min(q.ya,q.yb)<low+7.2)return []
  const ends=[through(s,true),through(s,false)].map((t,i)=>{
    const n=i?s.b:s.a,lanes=s.road.one&&s.road.forward===s.road.lanes?[Math.max(0,t.width/2-2.1)]:[t.width/4,-t.width/4]
    const y=roads.height(s,i)+(cut&&n.links.some(q=>q.road.tunnel)?4.12:5.75)
    return lanes.flatMap(o=>[o-.3,o+.3]).map((o):P=>[n.x-t.dz*o*t.stretch,y,n.z+t.dx*o*t.stretch])
  })
  return ends[0].map((p,i)=>[p,ends[1][i]])
}
