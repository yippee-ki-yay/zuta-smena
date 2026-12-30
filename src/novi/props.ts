import * as T from 'three'
import earcut from 'earcut'
import {apron} from '../apron'
import {type XZ,CURB,Buckets,TILE,d2Line,d2Seg,inRing,mix,onSeg,random,type Roads,type Segment} from '../geo'
import {customGarden} from '../landmarks/streets'
import {noviClear} from '../landmarks/novi.sites'
import {addBatch,type Palette} from '../materials'
import {Builder,UP,type UV} from '../mesh'
import {isMouth} from '../spans/portals'
import {taxiParkingReserved} from '../taxi/stops'
import type {Block,City} from '../city'
import type {Collider} from '../physics'
import {bare,doors,films,murals,noviSheets,pieceFor,sign,useSheet} from './art'
import {blokAt,bloksIn,type Blok} from './bloks'
import courts from './courts.json'
import {families,NOVI} from './families'
import {isNovi} from './ground'
import {inBay,parkCars} from './props-lots'
import * as M from './props-models'
import {garages,spots,walls as barriers} from './props-sites.json'

// Courts, playgrounds and furniture of the bloks, built with the street
// furniture of a tile. Bare solids go into its mesh. The rest adds two draw
// calls: opaque paint, and one film for court floors, wire mesh and tags.
export interface Rect {x:number;z:number;a:number;l:number;w:number;fill:number}
/** Smallest rectangle round a mapped outline. `a` points along its length. */
export function fit(ring:number[]):Rect{
  let best:Rect|undefined,area=0
  const n=ring.length
  for(let i=0;i<n;i+=2){
    const j=(i+2)%n,a=Math.atan2(ring[j+1]-ring[i+1],ring[j]-ring[i]),c=Math.cos(a),s=Math.sin(a)
    area+=(ring[i]*ring[j+1]-ring[j]*ring[i+1])/2
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9
    for(let k=0;k<n;k+=2){
      const u=ring[k]*c+ring[k+1]*s,v=ring[k+1]*c-ring[k]*s
      u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)
    }
    const l=u1-u0,w=v1-v0
    if(best&&l*w>=best.l*best.w)continue
    const u=(u0+u1)/2,v=(v0+v1)/2
    best={x:u*c-v*s,z:u*s+v*c,a:l>=w?a:a+Math.PI/2,l:Math.max(l,w),w:Math.min(l,w),fill:0}
  }
  best!.fill=Math.abs(area)/(best!.l*best!.w)
  return best!
}
/** Distance from a point to the face of a collider. */
export function gapTo(c:Collider,x:number,z:number){
  if(c.kind==='wall')return Math.sqrt(d2Line(x,z,{x:c.x1,z:c.z1},{x:c.x2,z:c.z2}))-(c.thickness??0)/2
  if(c.kind==='pole')return Math.hypot(x-c.x,z-c.z)-c.radius
  const s=Math.sin(c.heading),k=Math.cos(c.heading),dx=x-c.x,dz=z-c.z
  return Math.hypot(Math.max(0,Math.abs(dx*k+dz*s)-c.width/2),Math.max(0,Math.abs(dz*k-dx*s)-c.length/2))
}
/** What the tile offers: its own collision, ground cover and paths. */
export interface Site {
  ox:number;oz:number;roads:Roads
  walls:Buckets<Collider>
  walks:{ax:number;az:number;bx:number;bz:number}[]
  sample:(x:number,z:number)=>number
  rail:(x:number,z:number,r:number,y:number)=>boolean
  add:(c:Collider)=>void
  shops?:readonly XZ[]
  /** Whether a blind gable of brick or panels has a corner here. */
  blind?:(x:number,z:number)=>boolean
}
/** Street furniture which a car can knock down. */
export interface Loose {
  solid:Builder
  begin:()=>void
  box:(x:number,y:number,z:number,a:number,w:number,l:number,h:number,mass:number)=>void
  post:(x:number,y:number,z:number)=>void
  lamp:(x:number,y:number,z:number,reach:number)=>void
}
const woods=[0x3d6b4a,0x3d6b4a,0x7c4a2e,0x8f3a2e,0x2f5c78],rails=[0xa32c27,0x2f5c46,0x8b9290,0x2e5f8a]
const hash=(x:number,z:number,k=0)=>random(Math.round(x*7)*3643+Math.round(z*7)*911+k*77)()

export function furnish(site:Site,out:Loose){
  const {ox,oz,roads}=site,art=new Builder(),film=new Builder(),rng=random(ox*5+oz*11+45)
  const ground=(x:number,z:number)=>roads.land.at(x,z)+CURB
  const kit:M.Kit={solid:out.solid,art,film,ground},count:Record<string,number>={}
  const inside=(x:number,z:number)=>x>=ox&&x<ox+TILE&&z>=oz&&z<oz+TILE
  const at=(x:number,z:number,margin=0)=>x>ox-margin&&x<ox+TILE+margin&&z>oz-margin&&z<oz+TILE+margin
  const taken=new Buckets<{x:number;z:number;r:number}>(16),paths=new Buckets<{a:XZ;b:XZ}>(24)
  for(const w of site.walks)paths.insert({a:{x:w.ax,z:w.az},b:{x:w.bx,z:w.bz}},w.ax,w.az,w.bx,w.bz,3)
  let serial=0
  const id=()=>`nb${ox}_${oz}:${serial++}`
  const log:[string,number,number][]=[]
  const tally=(k:string,n=1,x=0,z=0)=>{count[k]=(count[k]??0)+n;if(x)log.push([k,x,z])}
  const claim=(x:number,z:number,r:number)=>taken.insert({x,z,r},x,z,x,z,r)
  const offPath=(x:number,z:number,r:number)=>{for(const p of paths.at(x,z))if(d2Line(x,z,p.a,p.b)<r*r)return false;return true}
  /** Nothing drives, walks out of or already stands within r of the point. */
  const free=(x:number,z:number,r:number,wall=r)=>{
    if(isMouth(x,z)||apron(x,z,r)||noviClear(x,z)||customGarden(x,z)||taxiParkingReserved(x,z)||inBay(x,z,r))return false
    if(inside(x,z)&&[3,4].includes(site.sample(x,z)))return false
    const y=ground(x,z)
    if(site.rail(x,z,1.9+r,y))return false
    for(const s of roads.grid.at(x,z)){
      if(s.elevated&&(s.road.tunnel||Math.min(s.ya,s.yb)>y+10))continue
      if(d2Seg(s,x,z)<(s.road.width*.5+.35+r)**2)return false
    }
    for(const t of taken.at(x,z))if(Math.hypot(t.x-x,t.z-z)<t.r+r)return false
    for(const c of site.walls.within(x,z,wall+1))if(gapTo(c,x,z)<(c.kind==='wall'?wall:r))return false
    return true
  }
  const boxed=(x:number,z:number,a:number,w:number,l:number,h:number)=>{site.add({kind:'box',id:id(),x,y:ground(x,z)-.1,z,width:w,length:l,height:h+.1,heading:a})}
  const slab=(ax:number,az:number,bx:number,bz:number,h:number,t=.1)=>{site.add({kind:'wall',id:id(),x1:ax,z1:az,x2:bx,z2:bz,y:Math.min(ground(ax,az),ground(bx,bz))-.2,height:h+.4,thickness:t})}
  const shadow=(x:number,z:number,a:number,w:number,l:number)=>M.frame(kit,x,z,a).lay(-w/2,-l/2,w/2,l/2,films.shade,0xffffff,.024)
  const facing=(x:number,z:number)=>{
    const q=roads.snap(x,z,60)
    return q?Math.atan2(q.x-x,-(q.z-z)):0
  }

  // Lines of fence share one set of panels where two courts touch.
  const panels=new Buckets<XZ>(4)
  const enclose=(ax:number,az:number,bx:number,bz:number,H:number,col:number,mesh:number,low=false,margin=.15)=>{
    const l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/2.7))
    let start=-1
    const spot=(t:number):[number,number]=>[mix(ax,bx,t/n),mix(az,bz,t/n)]
    for(let i=0;i<=n;i++){
      const [x,z]=spot(i+.5)
      let ok=i<n&&free(x,z,margin)&&free(...spot(i+.1),margin)&&free(...spot(i+.9),margin)
      if(ok)for(const p of panels.at(x,z))if(Math.hypot(p.x-x,p.z-z)<1.3)ok=false
      if(ok&&start<0)start=i
      if(ok){panels.insert({x,z},x,z,x,z,1.4);continue}
      if(start<0)continue
      const a=spot(start),b=spot(i)
      M.fence(kit,...a,...b,H,col,mesh,low);fences.push([...a,...b,H]);tally('fence panels',i-start)
      start=-1
    }
  }
  // Their colliders wait until all the lines are drawn, or a corner post
  // would keep the next side of the same cage from starting.
  const fences:number[][]=[]

  // ---- Courts ----
  const mine=courts.map(([key,kind,...ring])=>({key,kind,ring,rect:fit(ring)})).filter(c=>inside(c.rect.x,c.rect.z)&&!noviClear(c.rect.x,c.rect.z))
  for(const {key,kind,ring,rect} of mine){
    const {x,z,a,l,w,fill}=rect,f=M.frame(kit,x,z,a),c=Math.cos(a),s=Math.sin(a)
    const world=(r:number,d:number):[number,number]=>[x+c*r-s*d,z+s*r+c*d]
    if(kind===4){playground(key,ring,rect);continue}
    let blocked=false
    for(const u of [-.4,0,.4])for(const v of [-.35,0,.35]){
      const [px,pz]=world(u*l,v*w)
      if(roads.grid.at(px,pz).some(q=>!q.elevated&&d2Seg(q,px,pz)<(q.road.width*.5)**2)||inside(px,pz)&&[3,4].includes(site.sample(px,pz)))blocked=true
    }
    if(blocked)continue
    const color=rails[key%rails.length],mesh=[0x9c3f39,0x4d7a62,0xa9b0ad,0x4a7ba4][key%4],pick=key%5
    const sides=(H:number,which:'all'|'ends',gate=true)=>{
      const u=l/2,v=w/2,g=mix(-u*.6,u*.6,(key%7)/6)
      for(const e of [-1,1]){
        enclose(...world(e*u,-v),...world(e*u,v),H,color,mesh)
        if(which==='ends')continue
        if(gate&&e===(key&1?1:-1)){
          enclose(...world(-u,e*v),...world(g-1,e*v),H,color,mesh);enclose(...world(g+1,e*v),...world(u,e*v),H,color,mesh)
        }else enclose(...world(-u,e*v),...world(u,e*v),H,color,mesh)
      }
    }
    if(kind===0||kind===1&&l*w<300){
      const half=l/w<1.45||l<17
      if(fill>.8)f.lay(-l/2,-w/2,l/2,w/2,half?films.half[key%3?0:1]:films.basket[pick===0?1:pick===1?2:0])
      const old=pick>1,post=[0x2e5f8a,0xb0362c,0x2f5c46][key%3]
      for(const e of half?[-1]:[-1,1]){
        const [px,pz]=world(e*(half?l*.4115-1.05:l*.4485-1.05),0)
        if(!free(px,pz,.2))continue
        M.hoop(M.frame(kit,px,pz,a-e*Math.PI/2),old,post)
        const [qx,qz]=[px+c*e*.95,pz+s*e*.95]
        site.add({kind:'pole',id:id(),x:qx,z:qz,y:ground(qx,qz)-.1,height:3.2,radius:.09});tally('hoops',1,qx,qz)
      }
      if(pick===0||pick===3)sides(3.4,'all');else if(pick!==2)sides(3.4,'ends')
      tally('basketball',1,x,z)
    }else if(kind===1){
      const turf=pick<2
      if(fill>.8)f.lay(-l/2,-w/2,l/2,w/2,films.football[turf?1:0])
      for(const e of [-1,1]){
        const [px,pz]=world(e*(l/2-1.05),0)
        if(!free(px,pz,.6))continue
        M.goal(M.frame(kit,px,pz,a-e*Math.PI/2));tally('goals')
        for(const v of [-1.5,1.5]){const [gx,gz]=[px-s*v,pz+c*v];site.add({kind:'pole',id:id(),x:gx,z:gz,y:ground(gx,gz)-.1,height:2,radius:.06})}
        // The handball goal under a basket, as on every school yard.
        if(pick===3){const [hx,hz]=world(e*(l/2-.9),0);M.hoop(M.frame(kit,hx,hz,a-e*Math.PI/2),true,0x5f6c74);tally('hoops')}
      }
      sides(4,pick===4?'ends':'all');tally('football')
    }else if(kind===2){
      // Clubs mark several courts side by side as one area.
      const n=Math.max(1,Math.round(w/17.5)),across=l/w<1.35&&w<30&&l>30?2:0
      if(l>18&&w>8&&fill>.75){
        for(let i=0;i<n;i++){
          const mid=-w/2+w/n*(i+.5)
          f.lay(-l/2,mid-w/n/2,l/2,mid+w/n/2,films.tennis)
          const [tx,tz]=world(0,mid)
          if(!across&&free(tx,tz,1)){M.tennisNet(M.frame(kit,tx,tz,a));slab(...world(0,mid-6),...world(0,mid+6),1);tally('tennis')}
        }
        sides(3.2,'all')
      }
    }else{
      if(fill>.85&&l<125){
        f.lay(-l/2,-w/2,l/2,w/2,films.pitch)
        for(const e of [-1,1]){
          const [px,pz]=world(e*(l/2*.963),0)
          if(free(px,pz,1)){M.goal(M.frame(kit,px,pz,a-e*Math.PI/2),l>70?7.3:5,l>70?2.44:2);tally('goals')}
        }
      }
      tally('grass pitch')
    }
    // Behind some courts stands the wall that the ball is kicked against.
    if(kind<2&&(key>>2)%4===0){
      const e=key&8?1:-1,h=1.9,W=Math.min(h*8,w-.5),[px,pz]=world(e*(l/2+1.6),0)
      const ends=[-.5,-.25,0,.25,.5].map(t=>[px-s*W*t,pz+c*W*t])
      if(W>9&&ends.every(([u,v])=>free(u,v,.4)&&offPath(u,v,1.6))){
        const uv=crop(pieceFor(blokAt(px,pz)?.id,key),W/(h*8)),q=M.frame(kit,px,pz,a-e*Math.PI/2)
        M.wall(q,W,h,uv,uv);slab(ends[0][0],ends[0][1],ends[4][0],ends[4][1],h,.24)
        for(const [u,v] of ends)claim(u,v,1);tally('painted walls',1,px,pz)
      }
    }
    claim(x,z,Math.min(l,w)/2);for(const e of [-.33,.33])claim(...world(e*l,0),w/2)
  }

  // ---- Playgrounds ----
  /** Lay a surface in squares, so its grain keeps its size on any outline. */
  function floor(ring:number[],a:number,uv:UV,col:number,size=4.5){
    const c=Math.cos(a),s=Math.sin(a),local:number[][]=[]
    for(let i=0;i<ring.length;i+=2)local.push([ring[i]*c+ring[i+1]*s,ring[i+1]*c-ring[i]*s])
    const us=local.map(p=>p[0]),vs=local.map(p=>p[1]),u0=Math.min(...us),v0=Math.min(...vs)
    const cut=(poly:number[][],k:number,edge:number,sign:number)=>poly.flatMap((p,i)=>{
      const q=poly[(i+1)%poly.length],d=(p[k]-edge)*sign,e=(q[k]-edge)*sign,out=d>=0?[p]:[]
      if(d>=0!==e>=0)out.push(p.map((v,j)=>v+(q[j]-v)*d/(d-e)))
      return out
    })
    for(let u=u0,i=0;u<Math.max(...us);u+=size,i++)for(let v=v0,j=0;v<Math.max(...vs);v+=size,j++){
      const poly=cut(cut(cut(cut(local,0,u,1),0,u+size,-1),1,v,1),1,v+size,-1)
      if(poly.length<3)continue
      const base=film.size
      for(const [p,q] of poly){
        const x=p*c-q*s,z=p*s+q*c,t=(p-u)/size,k=(q-v)/size
        film.vert([x,ground(x,z)+.03,z],UP,mix(uv[0],uv[2],i&1?1-t:t),mix(uv[3],uv[1],j&1?1-k:k),col,0)
      }
      const tri=earcut(poly.flat())
      for(let n=0;n<tri.length;n+=3){
        const [a,b,c]=[poly[tri[n]],poly[tri[n+1]],poly[tri[n+2]]],up=(b[1]-a[1])*(c[0]-a[0])>(b[0]-a[0])*(c[1]-a[1])
        film.indices.push(base+tri[n],base+tri[n+(up?1:2)],base+tri[n+(up?2:1)])
      }
    }
  }
  function equip(key:number,places:[number,number][],a:number,area:number,pad?:(x:number,z:number)=>void){
    const seed=random(key%100000+17),set=seed()<.5,order:[(f:M.Frame,col:number)=>void,number,number][]=set?
      [[(f,c)=>M.castle(f,c),3.4,2.7],[(f,c)=>M.swings(f,c,false),2.5,2.3],[M.spring,.6,1.1],[M.seesaw,1.8,1],[M.spring,.6,1.1],[M.ladder,1.9,1.9]]:
      [[(f,c)=>M.swings(f,c,true),2.5,2.3],[M.slide,2,2.4],[M.dome,2,2],[M.seesaw,1.8,1],[M.ladder,1.9,1.9],[M.spring,.6,1.1]]
    let n=0
    for(const [x,z] of places){
      const item=order[n%order.length]
      if(n>=Math.max(3,Math.min(9,area/42)))break
      const [draw,r,h]=item
      if(!free(x,z,r*.8))continue
      const turn=a+(seed()<.3?Math.PI/2:0)+(seed()-.5)*.2
      pad?.(x,z);shadow(x,z,turn,r*2,r*1.7);draw(M.frame(kit,x,z,turn),n+key%4)
      if(draw===M.spring)site.add({kind:'pole',id:id(),x,z,y:ground(x,z),height:h,radius:.3});else boxed(x,z,turn,r*1.5,r*1.1,h)
      claim(x,z,r+.4);n++;tally('play equipment',1,x,z)
    }
  }
  function playground(key:number,ring:number[],{x,z,a,l,w}:Rect){
    const area=l*w,kind=key%5,c=Math.cos(a),s=Math.sin(a)
    if(roads.grid.at(x,z).some(q=>!q.elevated&&d2Seg(q,x,z)<(q.road.width*.5)**2)||area<30)return
    // A big outline is a whole garden with a safe surface only under the bars.
    const surface=[films.gravel,films.rubber][Number(kind!==4)],tint=[0x96483b,0x96483b,0x4c7550,0x41698a,0xb9b0a0][kind],whole=area<480
    if(whole)floor(ring,a,surface,tint)
    const places:[number,number][]=[]
    const nu=Math.max(1,Math.floor((l-1)/6)),nv=Math.max(1,Math.floor((w-1)/5.4))
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const u=((i+.5)/nu-.5)*l,v=((j+.5)/nv-.5)*w,px=x+c*u-s*v,pz=z+s*u+c*v
      if(inRing(px,pz,ring))places.push([px,pz])
    }
    equip(key,places,a,area,whole?undefined:(px,pz)=>{
      const q=[-3.6,-3,3.6,-3,3.6,3,-3.6,3]
      floor(q.map((v,i)=>i&1?pz+s*q[i-1]+c*v:px+c*v-s*q[i+1]),a,surface,tint)
    });tally('playgrounds',1,x,z)
    const low=key%3===0
    for(let i=0,j=ring.length-2;i<ring.length&&whole;j=i,i+=2){
      const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1],L=Math.hypot(bx-ax,bz-az)
      if(L<1.2)continue
      // Kerb painted white, with a low rail on some of them.
      const n=Math.ceil(L/8)
      for(let k=0;k<n;k++){
        const px=mix(ax,bx,(k+.5)/n),pz=mix(az,bz,(k+.5)/n)
        if(free(px,pz,.1))M.frame(kit,px,pz,Math.atan2(bz-az,bx-ax)).box(0,.04,0,L/n,.16,.13,0xdcdad0,0,3)
      }
      if(low&&L>4)enclose(mix(ax,bx,1.3/L),mix(az,bz,1.3/L),bx,bz,.95,rails[(key>>2)%4],rails[(key>>2)%4],true)
    }
    for(let i=0;i<4;i++){
      const side=i&1?1:-1,u=(i<2?-.22:.24)*l,v=side*(w/2+.9),px=x+c*u-s*v,pz=z+s*u+c*v
      if(hash(px,pz)<.75)sit(px,pz,a+(side<0?Math.PI:0),key+i)
    }
    if(key%2)for(const [dx,dz] of [[l/2+4,0],[-l/2-4,0],[0,w/2+3.6]]){
      if(table(x+c*dx-s*dz,z+s*dx+c*dz,a,key&4?0:1))break
    }
  }
  function sit(x:number,z:number,a:number,seed:number,back=true){
    if(!free(x,z,.85))return false
    const y=ground(x,z)
    out.begin();M.bench(M.frame(kit,x,z,a),woods[seed%woods.length],back);out.box(x,y,z,a,1.92,.56,.86,95)
    claim(x,z,1);tally('benches',1,x,z);return true
  }
  function table(x:number,z:number,a:number,kind:number,mapped=false){
    if(!free(x,z,mapped?.8:1.7)||!mapped&&!offPath(x,z,2.4))return false
    if(kind){M.chess(M.frame(kit,x,z,a));boxed(x,z,a,.86,.86,.78);tally('chess tables',1,x,z)}
    else{M.pingpong(M.frame(kit,x,z,a),[0x4d7a63,0x47708f,0xa09c92][Math.abs(Math.round(x))%3]);boxed(x,z,a,2.74,1.52,.8);tally('ping-pong tables',1,x,z)}
    claim(x,z,kind?1.4:2);return true
  }

  // ---- Mapped odds and ends ----
  for(const [kind,x,z] of spots){
    if(!inside(x,z))continue
    const a=facing(x,z)
    if(kind<2)table(x,z,a,kind,true)
    else if(kind===2)bins(x,z,a,true)
    else if(kind===3){
      if(mine.some(c=>c.kind===4&&Math.hypot(c.rect.x-x,c.rect.z-z)<25)||!free(x,z,2))continue
      const c=Math.cos(a),s=Math.sin(a),ring=[-7,-4.6,7,-4.6,7,4.6,-7,4.6].flatMap((v,i,p)=>i%2?[]:[x+c*v-s*p[i+1],z+s*v+c*p[i+1]])
      playground(Math.abs(Math.round(x*7+z*3)),ring,{x,z,a,l:14,w:9.2,fill:1})
    }else if(free(x,z,2.4)){
      M.bars(M.frame(kit,x,z,a));boxed(x,z,a,8,3.4,2.2);claim(x,z,5);tally('exercise bars',1,x,z)
    }
  }
  for(const [i,ring] of garages.entries()){
    const r=fit(ring)
    if(!inside(r.x,r.z)||site.sample(r.x,r.z)!==4)continue
    // The doors are on whichever long side faces the open yard.
    let side=0,best=-1
    for(const e of [-1,1]){
      const nx=-Math.sin(r.a)*e,nz=Math.cos(r.a)*e,px=r.x+nx*(r.w/2+3),pz=r.z+nz*(r.w/2+3),q=roads.snap(px,pz,40)
      const score=(at(px,pz)&&inside(px,pz)?[0,3,1,0,-2,1][site.sample(px,pz)]??0:0)+(q?2/(1+q.distance*.2):0)
      if(score>best){best=score;side=e}
    }
    const n=Math.max(1,Math.round(r.l/2.95)),f=M.frame(kit,r.x,r.z,side<0?r.a:r.a+Math.PI)
    for(let k=0;k<n;k++){
      const u=((k+.5)/n-.5)*(r.l-.3),h=2.12
      f.picture([u+1.17,0,-r.w/2-.07],[u-1.17,0,-r.w/2-.07],h,doors[(i*5+k*7)%16])
    }
    tally('garage doors',n,r.x,r.z)
  }
  for(const [kind,tall,...line] of barriers){
    for(let i=2;i<line.length;i+=2){
      const [ax,az,bx,bz]=[line[i-2],line[i-1],line[i],line[i+1]],l=Math.hypot(bx-ax,bz-az)
      if(l<1||!at((ax+bx)/2,(az+bz)/2)||!inside((ax+bx)/2,(az+bz)/2))continue
      if(kind===2){
        const H=Math.min(3,tall*.1||1.55),seed=Math.abs(Math.round(line[0]))
        enclose(ax,az,bx,bz,H,[0x47604f,0x7d8683,0x3f5a4b][seed%3],[0x5d7a66,0xb4bab7,0x54705f][seed%3]);continue
      }
      const h=Math.min(2.4,Math.max(.35,tall*.1||(kind?1.15:1.75))),n=Math.max(1,Math.round(l/(h*8))),a=Math.atan2(bz-az,bx-ax)
      for(let k=0;k<n;k++){
        const x=mix(ax,bx,(k+.5)/n),z=mix(az,bz,(k+.5)/n),W=l/n
        if(!free(x,z,.12)||!free(mix(ax,bx,(k+.08)/n),mix(az,bz,(k+.08)/n),.12)||!free(mix(ax,bx,(k+.92)/n),mix(az,bz,(k+.92)/n),.12))continue
        // One long piece, then a stretch of bare concrete with another wall's.
        const paint=h>1&&(n<3?hash(x,z)<.7:k%2===(Math.round(ax)&1)),part=Math.min(1,W/(h*8)),uv=paint&&part>.7?crop(pieceFor(i===2&&k<2?blokAt(x,z)?.id:undefined,Math.round(Math.abs(x))),part):undefined
        M.wall(M.frame(kit,x,z,a),W,h,uv,uv)
        const c=Math.cos(a)*W/2,s=Math.sin(a)*W/2
        slab(x-c,z-s,x+c,z+s,h,.24);tally(uv?'painted mapped walls':'walls',1,x,z)
      }
    }
  }

  // ---- Building ends ----
  const edges=new Map<string,Extract<Collider,{kind:'wall'}>[]>()
  for(const w of site.walls.within(ox+256,oz+256,380)){
    if(w.kind!=='wall'||!/^w\d+_0_/.test(String(w.id))||!inside((w.x1+w.x2)/2,(w.z1+w.z2)/2))continue
    const key=String(w.id).split('_')[0]
    edges.get(key)?.push(w)??edges.set(key,[w])
  }
  const painted:XZ[]=[]
  for(const list of edges.values()){
    const long=Math.max(...list.map(w=>Math.hypot(w.x2-w.x1,w.z2-w.z1)))
    for(const w of list){
      const dx=w.x2-w.x1,dz=w.z2-w.z1,l=Math.hypot(dx,dz),x=(w.x1+w.x2)/2,z=(w.z1+w.z2)/2,blok=blokAt(x,z)
      if(l<6||w.height<12||!blok)continue
      let nx=dz/l,nz=-dx/l
      if(site.sample(x+nx*1.4,z+nz*1.4)===4){nx=-nx;nz=-nz}
      const open=(d:number)=>{const px=x+nx*d,pz=z+nz*d;return !inside(px,pz)||site.sample(px,pz)!==4}
      if(!open(1.4))continue
      const chance=hash(x,z),f=M.frame(kit,x+nx*.05,z+nz*.05,Math.atan2(nx,-nz)),y=w.y+.75-ground(x,z),top=w.y+w.height-1.4-ground(x,z)
      if(l<18&&long>l*1.6&&(!site.blind||site.blind(w.x1,w.z1)&&site.blind(w.x2,w.z2))){
        // One end wall in a few faces a street or lawn with a mural on it.
        const street=roads.snap(x+nx*22,z+nz*22,46,undefined,true)
        if(l>8.4&&top>13&&open(8)&&open(16)&&street&&chance<.45&&painted.length<3&&!painted.some(p=>Math.hypot(p.x-x,p.z-z)<120)&&
          // Not where a tree would hide it from everyone.
          ![4,9,14,19].some(d=>[...site.walls.within(x+nx*d,z+nz*d,6)].some(c=>c.kind==='pole'&&/^(novi-|city-)?tree/.test(String(c.id))&&Math.hypot(c.x-x-nx*d,c.z-z-nz*d)<l*.45))){
          const W=Math.min(l-.7,(top-1)/1.6),H=W*1.6,low=Math.min(top-H-.3,5.2)
          f.picture([W/2,low,-.09],[-W/2,low,-.09],H,murals[(Math.abs(Math.round(x))+painted.length)%4])
          painted.push({x,z});tally('murals',1,x,z);continue
        }
        if(chance>.55&&!site.shops?.some(p=>Math.hypot(p.x-x,p.z-z)<l/2+9)){
          const u=(hash(x,z,2)-.5)*(l-4),s=1.5+hash(x,z,3)*.7
          f.wire([u+s,y+.45,-.05],[u-s,y+.45,-.05],s*.8,films.tags[Math.floor(hash(x,z,4)*8)],0xffffff);tally('tags',1,x,z)
        }
        if(hash(x,z,5)<.5){const u=l/2-1;f.picture([u+.6,3.1,-.05],[u-.6,3.1,-.05],.6,sign(blok.id));tally('blok plates',1,x,z)}
      }else if(l>22&&w.height>11&&chance<.42&&!blok.yard){
        // Behind the long sides stand the frames for beating carpets.
        for(const d of [9,11.5,14]){
          const u=(hash(x,z,6)-.5)*l*.6,px=x+nx*d+dx/l*u,pz=z+nz*d+dz/l*u
          if(!inside(px,pz)||site.sample(px,pz)!==2||!free(px,pz,1.3)||!offPath(px,pz,2))continue
          const a=Math.atan2(dz,dx)
          M.klofer(M.frame(kit,px,pz,a),hash(px,pz)<.3?Math.round(Math.abs(px))%3:-1);boxed(px,pz,a,2.3,.7,1.75);claim(px,pz,1.6);tally('carpet frames',1,px,pz);break
        }
      }
    }
  }

  // ---- Containers, signs, posts along the inner streets ----
  function bins(x:number,z:number,a:number,mapped=false){
    const seed=hash(x,z),n=mapped?2+Math.floor(seed*3):3+Math.floor(seed*2),c=Math.cos(a),s=Math.sin(a),w=n*1.72
    for(const u of [-.5,-.17,.17,.5])if(!free(x+c*u*w,z+s*u*w,mapped?.45:.62,1.6))return false
    const f=M.frame(kit,x,z,a),niche=!mapped&&seed*97%1<.4&&free(x-s*1,z+c*1,.4)
    shadow(x,z,a,w+1,2.4)
    for(let i=0;i<n;i++){
      const q=hash(x+i,z,i),r=(i-(n-1)/2)*1.72+(q-.5)*.14,blue=i===n-1&&seed*31%1<.65
      M.container(f,r,blue?0x2a639c:q<.1?0x5e6572:[0x7e8388,0x89878a,0x747a7d][i%3],q>.82)
      if(i===0&&seed*53%1<.16){M.cat(M.frame(kit,x+c*r,z+s*r,a+.8),1.39,[0x2a2826,0xb06a34,0x8b867c][Math.round(Math.abs(x))%3]);tally('cats',1,x+c*r,z+s*r)}
    }
    if(niche){
      const [bx,bz]=[x-s*.98,z+c*.98],W=w+.5
      M.wall(M.frame(kit,bx,bz,a),W,1.45,bare,W>9?crop(pieceFor(undefined,Math.round(Math.abs(x))),W/11.6):undefined)
      slab(bx-c*W/2,bz-s*W/2,bx+c*W/2,bz+s*W/2,1.45,.24)
    }
    boxed(x,z,a,w,1.12,1.3);for(const u of [-.35,0,.35])claim(x+c*u*w,z+s*u*w,1.3)
    tally('containers',n,x,z);return true
  }
  const near=[...roads.grid.within(ox+256,oz+256,256)].filter(s=>!s.elevated&&s.length>3&&inside(s.a.x,s.a.z))
  const homes=bloksIn(ox,oz).filter(b=>!b.yard)
  const residential=(x:number,z:number):Blok|undefined=>{const b=blokAt(x,z);return b&&homes.includes(b)?b:undefined}
  const beside=(s:Segment,d:number,off:number,side:number)=>onSeg(s,d/s.length,side*(s.road.width*.5+off))
  const spaced=(list:XZ[],p:XZ,d:number)=>!list.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<d)&&!!list.push(p)
  const groups:XZ[]=[],signs:XZ[]=[],corners:XZ[]=[],substations:XZ[]=[]
  for(const s of near){
    if(s.road.idx>3||s.road.tunnel||s.road.bridge)continue
    const seed=hash(s.a.x,s.a.z,s.i)
    for(let d=4+seed*5;d<s.length-4;d+=7){
      const q=hash(s.a.x+d,s.a.z),side=q<.5?-1:1,p=beside(s,d,1.05,side)
      if(q*13%1>.45||groups.length>9||groups.some(g=>Math.hypot(g.x-p.x,g.z-p.z)<74)||!residential(p.x,p.z))continue
      if(![...site.walls.within(p.x,p.z,36)].some(w=>w.kind==='wall'&&w.height>8))continue
      if(bins(p.x,p.z,s.angle-Math.PI/2+(side>0?0:Math.PI)))groups.push(p)
    }
    for(const [n,d] of [[s.a,Math.min(9,s.length-1)],[s.b,Math.max(1,s.length-9)]] as const){
      if(s.length<9||!inside(n.x,n.z))continue
      const main=n.links.find(q=>q!==s&&q.road.idx>=Math.max(2,s.road.idx+1)),blok=residential(...Object.values(beside(s,d,1.5,1)) as [number,number])
      if(main&&blok&&hash(n.x,n.z)<.6&&signs.length<7){
        const side=hash(n.x,n.z,1)<.5?1:-1,p=beside(s,d,1.15,side)
        if(free(p.x,p.z,.5)&&spaced(signs,p,70)){
          const a=s.angle
          M.blokSign(M.frame(kit,p.x,p.z,a),blok.id)
          for(const e of [-.42,.42])site.add({kind:'pole',id:id(),x:p.x+Math.cos(a)*e,z:p.z+Math.sin(a)*e,y:ground(p.x,p.z),height:2.8,radius:.04})
          claim(p.x,p.z,.9);tally('blok signs',1,p.x,p.z)
        }
      }
      if(n.links.length<3||s.road.idx<1||s.length<30)continue
      const from=n===s.a?7:s.length-7,step=n===s.a?1.55:-1.55
      for(const side of [-1,1]){
        const p=beside(s,from,.45,side),q=hash(p.x,p.z)
        if(!residential(p.x,p.z)||q>.55||corners.length>11||!spaced(corners,p,26))continue
        if(q<.28)for(let i=0;i<6;i++){
          // Posts against parking on the corner.
          const b=beside(s,from+step*i,.5,side)
          if(!free(b.x,b.z,.02)||site.sample(b.x,b.z)!==1)continue
          out.post(b.x,ground(b.x,b.z),b.z);tally('bollards',1,b.x,b.z)
        }else for(let i=0;i<7;i++){
          // Kerb stones whitewashed by the residents, every other one.
          const b=beside(s,from+step*i*1.3,0,side)
          if(inBay(b.x,b.z)||site.sample(b.x,b.z)===4||roads.grid.at(b.x,b.z).some(o=>o!==s&&d2Seg(o,b.x,b.z)<(o.road.width*.5+.3)**2))continue
          const {p}=M.frame(kit,b.x,b.z,s.angle-Math.PI/2)
          out.solid.quad(p(-.5,.02,.09),p(.5,.02,.09),p(.5,.02,-.09),p(-.5,.02,-.09),0xf6f4ec,0);tally('white kerbs',1,b.x,b.z)
        }
      }
    }
    if(s.road.idx<2&&s.length>16&&seed<.3&&substations.length<2){
      const side=seed<.15?1:-1,p=beside(s,s.length*.5,4.6,side)
      if(residential(p.x,p.z)&&spaced(substations,p,190)){
        if(free(p.x,p.z,2.9,7)&&offPath(p.x,p.z,4)&&site.sample(p.x,p.z)===2){
          const a=s.angle-Math.PI/2+(side>0?0:Math.PI),i=Math.round(Math.abs(p.x))
          M.substation(M.frame(kit,p.x,p.z,a),crop(pieceFor(undefined,i),.29),crop(pieceFor(undefined,i+1),.2));boxed(p.x,p.z,a,4.5,3.2,2.9);claim(p.x,p.z,3.4);tally('substations',1,p.x,p.z)
        }else substations.pop()
      }
    }
  }

  // ---- Along the walks ----
  const lamps:XZ[]=[],seats:XZ[]=[]
  for(const w of site.walks){
    const l=Math.hypot(w.bx-w.ax,w.bz-w.az),ux=(w.bx-w.ax)/l,uz=(w.bz-w.az)/l
    for(let d=3+hash(w.ax,w.az)*4;d<l-2;d+=8){
      const x=w.ax+ux*d,z=w.az+uz*d
      if(!inside(x,z)||!residential(x,z))continue
      const side=hash(x,z)<.5?1:-1,edge=(o:number):[number,number]=>[x-uz*side*o,z+ux*side*o]
      let o=.8
      while(o<4&&inside(...edge(o))&&site.sample(...edge(o))===1)o+=.4
      const lawn=o<4,[px,pz]=edge(o+.55)
      if(!inside(px,pz))continue
      if(lamps.length<26&&free(...edge(o+.35),.2)&&!lamps.some(p=>Math.hypot(p.x-px,p.z-pz)<34)){
        const [lx,lz]=edge(o+.35),y=ground(lx,lz)
        lamps.push({x:lx,z:lz});M.lantern(M.frame(kit,lx,lz,0));out.lamp(lx,y+4.5,lz,11)
        site.add({kind:'pole',id:id(),x:lx,z:lz,y,height:4.4,radius:.07});claim(lx,lz,.4);tally('lanterns',1,lx,lz);continue
      }
      if(seats.length>=34||seats.some(p=>Math.hypot(p.x-px,p.z-pz)<17))continue
      const a=Math.atan2(uz,ux)+(side>0?0:Math.PI),q=hash(px,pz,3)
      if(!lawn&&q<.35&&free(px,pz,1.3)){
        M.planter(M.frame(kit,px,pz,a),rng);boxed(px,pz,a,2.1,.95,.6);claim(px,pz,1.4);seats.push({x:px,z:pz});tally('planters',1,px,pz)
      }else if(q<.8&&sit(px,pz,a,Math.round(q*1000),q<.62)){
        seats.push({x:px,z:pz})
        if(q*37%1<.2){M.pigeons(M.frame(kit,x,z,a),rng);tally('pigeons',7,x,z)}
        if(q*61%1<.12)table(px-uz*side*3.4,pz+ux*side*3.4,a,1)
        else if(q*41%1<.07){
          const [bx,bz]=[px+ux*2.6,pz+uz*2.6]
          if(free(bx,bz,.7)){M.noticeBoard(M.frame(kit,bx,bz,a));boxed(bx,bz,a,1.4,.2,2);claim(bx,bz,.8);tally('notice boards',1,bx,bz)}
        }
      }
    }
  }
  for(const [ax,az,bx,bz,H] of fences)slab(ax,az,bx,bz,H)
  return {art,film,count,log}
}
/** Trim a painting to a shorter wall, about the lettering in its middle. */
export function crop(uv:UV,part:number):UV{
  if(part>=1)return uv
  const m=(uv[0]+uv[2])/2,h=(uv[2]-uv[0])/2*part
  return [m-h,uv[1],m+h,uv[3]]
}

const finishes=new WeakMap<Palette,{art:T.MeshStandardMaterial;film:T.MeshStandardMaterial}>()
function finish(palette:Palette){
  let m=finishes.get(palette)
  if(!m){
    const sheets=noviSheets()
    const art=new T.MeshStandardMaterial({name:'Blok paint',map:sheets.art,vertexColors:true,roughness:.87})
    const film=new T.MeshStandardMaterial({name:'Blok courts and mesh',map:sheets.ground,vertexColors:true,roughness:.92,
      transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
    film.forceSinglePass=true;film.userData.lampSpill=true
    m={art,film};finishes.set(palette,m)
  }
  return m
}
const gables=families.flatMap((f,i)=>f.head?[]:[NOVI+i])
/** Corners of the blind gables, read back from the walls of the tile. */
function corners(block:Block){
  const found=new Set<string>(),shell=block.shell[0]?.geometry,kind=shell?.getAttribute('kind'),at=shell?.getAttribute('position')
  if(kind)for(let i=0;i<kind.count;i++)if(gables.includes(kind.getX(i)))found.add(Math.round(at!.getX(i)*2)+'_'+Math.round(at!.getZ(i)*2))
  return (x:number,z:number)=>{
    const i=Math.round(x*2),j=Math.round(z*2)
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(found.has(i+a+'_'+(j+b)))return true
    return false
  }
}
/** Called while the street furniture of a tile is laid out. */
export function noviProps(block:Block,city:City,root:T.Group,out:Loose){
  if(!isNovi(block.ox))return
  const {roads}=city
  const {art,film,log}=furnish({
    ox:block.ox,oz:block.oz,roads,walls:block.walls,walks:block.props.walks,shops:block.shopLights,blind:corners(block),
    sample:(x,z)=>block.sample(x,z),add:c=>block.addWall(c),
    rail:(x,z,r,y)=>!!city.trams?.containsRail(x,z,r,y),
  },out)
  root.userData.props=log
  const m=finish(city.palette)
  const paint=addBatch(root,art.finish(),m.art),courts=addBatch(root,film.finish(),m.film)
  if(paint)useSheet(m.art.map!,paint.geometry)
  if(courts)useSheet(m.film.map!,courts.geometry)
  parkCars(block,roads.land,b=>!taxiParkingReserved(b.x,b.z)&&!noviClear(b.x,b.z)&&!customGarden(b.x,b.z)&&![3,4].includes(block.sample(b.x,b.z))&&
    ![...block.walls.within(b.x,b.z,3)].some(c=>gapTo(c,b.x,b.z)<(String(c.id).startsWith('lot')?-1:1)))
}
