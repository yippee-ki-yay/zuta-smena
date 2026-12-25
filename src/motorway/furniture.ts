import {CURB,closestT,d2Seg,mix,onSeg,type Road,type Roads,type Segment} from '../geo'
import type {Lamp} from '../lighting'
import type {Builder,P} from '../mesh'
import type {Collider} from '../physics'
import {isMouth} from '../spans/portals'
import {FAST,SHOULDER,hasShoulder} from './edges'

// What stands beside the lanes of the motorway: steel rails on both sides of
// each carriageway and tall lamps with two arms in the hedge between them.
// Checked against Panoramax street views of June 2024 and March 2026.

const STEEL=0xc9cdcb,POST=0xa3a8a6
export const isMotorway=(r:Road)=>r.idx===FAST&&!r.tunnel
/** Clear width from the inner edge of the lanes to the oncoming ones. */
export function median(roads:Roads,s:Segment,d:number):number|undefined{
  if(!s.road.one)return
  const half=s.road.width/2,p=onSeg(s,d/s.length,-half)
  let best:number|undefined
  for(const q of roads.grid.within(p.x,p.z,15)){
    if(q.road.idx!==FAST||q.dx*s.dx+q.dz*s.dz>-.7||q.elevated!==s.elevated)continue
    const t=closestT(q,p.x,p.z)
    if(t<=0||t>=1)continue
    // On the left, looking along the lanes.
    const x=mix(q.a.x,q.b.x,t)-p.x,z=mix(q.a.z,q.b.z,t)-p.z
    if(x*s.dz-z*s.dx<0)continue
    const gap=Math.sqrt(d2Seg(q,p.x,p.z,t))-q.road.width/2
    if(best===undefined||gap<best)best=gap
  }
  return best
}
/** Mitred direction to the right at a node, so that rails meet on a curve. */
function right(s:Segment,end:Segment['a']):[number,number]{
  let x=-s.dz,z=s.dx
  for(const q of end.links){
    if(q===s||q.road.idx!==FAST)continue
    const dot=q.dx*s.dx+q.dz*s.dz
    if(dot>.9){x=(-s.dz-q.dz)/(1+dot);z=(s.dx+q.dx)/(1+dot);break}
  }
  return [x,z]
}
type At=(d:number,r:number,h:number)=>P
const place=(s:Segment,roads:Roads):At=>{
  const [ax,az]=right(s,s.a),[bx,bz]=right(s,s.b)
  return (d,r,h)=>{
    const t=d/s.length,x=s.a.x+s.dx*d+mix(ax,bx,t)*r,z=s.a.z+s.dz*d+mix(az,bz,t)*r
    return [x,(s.elevated?mix(s.ya,s.yb,t):roads.land.at(x,z)+CURB)+h,z]
  }
}
// Upper and lower fold of a pressed W section.
const fold=[[.42,0],[.53,.08],[.62,.015],[.71,.08],[.8,0]]
function rail(b:Builder,p:At,s:Segment,k:number,r:number,d:number,e:number,post:number){
  for(let i=1;i<fold.length;i++){
    const [h,u]=fold[i-1],[v,w]=fold[i],a=p(d,r-k*u,h),c=p(d,r-k*w,v),f=p(e,r-k*w,v),g=p(e,r-k*u,h)
    if(k>0)b.quad(a,c,f,g,STEEL,0,undefined,.8);else b.quad(g,f,c,a,STEEL,0,undefined,.8)
  }
  // The back is one flat face.
  const a=p(d,r+k*.012,.42),c=p(d,r+k*.012,.8),f=p(e,r+k*.012,.8),g=p(e,r+k*.012,.42)
  if(k>0)b.quad(g,f,c,a,POST,0,undefined,.75);else b.quad(a,c,f,g,POST,0,undefined,.75)
  for(let t=Math.ceil((s.along+d)/post)*post-s.along;t<e-.01;t+=post)b.box(...p(t,r+k*.1,.27),.1,.86,.12,POST,s.angle,0,false,.6)
}
/** How far the rail stands from the lanes on each side: left, right. */
const OFF=.92
function rails(s:Segment,roads:Roads,b:Builder,collide:(w:Collider)=>void,p:At){
  const half=s.road.width/2,n=Math.max(1,Math.ceil(s.length/8))
  const near=[...roads.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+half+9)].filter(q=>q.road.idx>0||q.elevated)
  for(const k of [-1,1]){
    const gap=k<0?median(roads,s,s.length/2):undefined
    // Two rails need two metres. A narrower median holds one for both sides.
    const single=gap!==undefined&&gap<2.1
    if(single&&s.dx>0)continue
    const outer=k>0&&hasShoulder(s.road.idx,s.road.lanes,s.road.one)
    let start=-1
    const flush=(end:number,r:number)=>{
      if(start<0)return
      const a=p(start,r,0),c=p(end,r,0),y=Math.min(a[1],c[1])-.3
      collide({kind:'wall',id:'rail'+s.road.id+'_'+s.i+'_'+k+'_'+Math.round(start),x1:a[0],z1:a[2],x2:c[0],z2:c[2],y,height:Math.abs(a[1]-c[1])+1.15,thickness:.2})
      start=-1
    }
    const clear=(d:number,r:number)=>{
      const [x,y,z]=p(d,r,0)
      if(isMouth(x,z))return false
      for(const q of near){
        const t=closestT(q,x,z)
        if(q.road===s.road){if(q!==s&&d2Seg(q,x,z,t)<(half+.5)**2)return false;continue}
        const d2=d2Seg(q,x,z,t)
        if(d2>(q.road.width/2+.75)**2)continue
        if(q.elevated&&Math.abs(mix(q.ya,q.yb,t)-y)>2.2)continue
        return false
      }
      return true
    }
    let last=0
    for(let i=0;i<n;i++){
      const d=s.length*i/n,e=s.length*(i+1)/n
      // The shoulder closes where a slip road leaves no room for it.
      const wide=outer&&clear((d+e)/2,half+SHOULDER+.35)
      const r=k*(half+(single?gap!/2:wide?SHOULDER+.35:OFF))
      if(start>=0&&r!==last)flush(d,last)
      if(!clear(d,r)||!clear(e,r)||!clear((d+e)/2,r)){flush(d,last);continue}
      last=r
      if(start<0)start=d
      rail(b,p,s,k,r,d,e,4)
      if(single)rail(b,p,s,-k,r+k*.24,d,e,4)
    }
    flush(s.length,last)
  }
}
/** A 12 m pole with two arms over the lanes, the flags the city hangs on it
 * and a basket of flowers. */
function mast(b:Builder,lamps:Lamp[],x:number,y:number,z:number,a:number,arms:number[],flags:boolean){
  const p=(r:number,h:number,d=0):P=>[x+Math.cos(a)*r+Math.sin(a)*d,y+h,z+Math.sin(a)*r-Math.cos(a)*d]
  b.tube(p(0,-.15),p(0,11.7),.12,0xb9bcb9,8,.06,0,.7)
  b.tube(p(0,-.1),p(0,.35),.2,0x8c908e,8,.17)
  for(const k of arms){
    b.tube(p(0,11.55),p(k*2.1,12),.045,0xb9bcb9,6,.035)
    b.box(...p(k*2.45,12.02),.82,.12,.3,0x6b7072,a)
    b.box(...p(k*2.45,11.95),.62,.03,.22,0xfff1d0,a,12)
    const [u,v,w]=p(k*2.45,11.85)
    lamps.push({x:u,y:v,z:w,warm:true,reach:27})
  }
  if(!flags)return
  b.box(...p(0,6.3),1.6,.05,.05,0x8f9492,a)
  b.box(...p(0,4.55),1.6,.05,.05,0x8f9492,a)
  // Red, blue and white, hung upright, seen from both directions.
  for(const k of [-1,1])for(let i=0;i<3;i++){
    const c=[0xb8232f,0x1f3f7d,0xe9e6df][i],u=p(k*(.12+i*.22),4.6),v=p(k*(.12+(i+1)*.22),6.27)
    b.quad([u[0],u[1],u[2]],[u[0],v[1],u[2]],v,[v[0],u[1],v[2]],c)
    b.quad([v[0],u[1],v[2]],v,[u[0],v[1],u[2]],[u[0],u[1],u[2]],c)
  }
  for(const k of [-1,1]){
    b.tube(p(k*.42,3.62),p(k*.42,3.95),.16,0x3d4a35,7,.36)
    b.tube(p(k*.42,3.95),p(k*.42,4.12),.36,0x47602f,7,.2)
    for(let i=0;i<4;i++)b.box(...p(k*.42+Math.cos(i*1.7)*.24,4.02,Math.sin(i*1.7)*.24),.13,.1,.13,i%2?0xd8433f:0xe98aa0,a+i)
  }
}
export const SPACING=38
function lamps(s:Segment,roads:Roads,b:Builder,list:Lamp[],collide:(w:Collider)=>void,p:At){
  const half=s.road.width/2
  for(let d=Math.ceil(s.along/SPACING)*SPACING-s.along;d<s.length;d+=SPACING){
    const gap=median(roads,s,d)
    // The pair shares its lamps; the lanes toward the west carry them.
    if(gap!==undefined&&s.dx>0)continue
    const r=gap===undefined?half+(hasShoulder(s.road.idx,s.road.lanes,s.road.one)?SHOULDER+1.2:1.9):-half-gap/2
    const [x,y,z]=p(d,r,0)
    if(isMouth(x,z))continue
    if(roads.grid.at(x,z).some(q=>q.road!==s.road&&(q.elevated?Math.max(q.ya,q.yb)>y-1.5&&d2Seg(q,x,z)<(q.road.width/2+(Math.max(q.ya,q.yb)>y+1.5?3:.35))**2:d2Seg(q,x,z)<(q.road.width/2+.35)**2)))continue
    const index=Math.round((s.along+d)/SPACING)
    mast(b,list,x,y-(s.elevated?0:.05),z,s.angle,gap===undefined?[-1]:[-1,1],gap!==undefined&&index%2===0)
    collide({kind:'pole',id:'mast'+s.road.id+'_'+index,x,y,z,radius:.16,height:11})
  }
}
/** Everything beside the lanes of one segment. */
export function furnish(s:Segment,roads:Roads,b:Builder,list:Lamp[],collide:(w:Collider)=>void){
  if(!isMotorway(s.road)||s.length<.5)return
  const p=place(s,roads)
  if(!s.elevated)rails(s,roads,b,collide,p)
  if(!s.elevated||!s.road.name.startsWith('Most'))lamps(s,roads,b,list,collide,p)
}
