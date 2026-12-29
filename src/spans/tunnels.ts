import {d2Seg,type Roads,type Segment} from '../geo'
import {Builder,type P} from '../mesh'
import {barrier,beam,flat,frame,run,wall,type AddCollider,type Section} from './sections'
import {cuts} from './profiles'

/** From the inner face of a retaining wall to the railing on its outer edge. */
const COPING=.56
/** Where a ramp has all but reached the street, its wall ends at the lanes of
 * that street instead of running on across them. */
const LEVEL=.75
function walled(s:Segment,r:Roads,p:Section,off:number){
  const n=Math.ceil(s.length*2),spans:[number,number][]=[]
  const near=[...r.grid.within((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,s.length/2+Math.abs(off))].filter(q=>!q.elevated&&!q.road.tunnel)
  let last=-1
  for(let i=0;i<n;i++){
    const [x,y,z]=p((i+.5)*s.length/n,off,0)
    if(r.land.at(x,z)-y<LEVEL&&near.some(q=>d2Seg(q,x,z)<(q.road.width/2)**2))continue
    if(last===i-1&&spans.length)spans[spans.length-1][1]=(i+1)*s.length/n
    else spans.push([i*s.length/n,(i+1)*s.length/n])
    last=i
  }
  // A stub between two streets holds nothing back.
  return spans.filter(([d,e])=>e-d>1.5||e-d>s.length-.01)
}

function entrance(s:Segment,p:Section,b:Builder,light:Builder,half:number,h:number,end:boolean,d:number){
  const f=end?1:-1
  const q=(r:number,y:number,t=0):P=>p(d+f*t,r,y)
  const box=(r:number,y:number,t:number,w:number,a:number,l:number,col:number,tex=0)=>b.box(...q(r,y,t),w,a,l,col,s.angle,tex)
  // Cast headwall, coping, reveals and expansion line around the portal.
  box(0,h+.46,.01,half*2+2.1,.94,1.05,0xb8b3a6,3)
  box(0,h+.96,.08,half*2+2.3,.14,1.25,0xebe8dd)
  box(0,h+.05,.09,half*2+.17,.16,1.16,0x5d5144)
  for(const side of [-1,1]){
    box(side*(half+.47),h/2,.03,.99,h,1.06,0xa59f94,3)
    box(side*(half+.15),1,.61,.19,1.96,.11,0xfff4dc)
    for(let i=0;i<4;i++)box(side*(half+.15),.27+i*.49,.68,.20,.22,.05,0x983e34)
  }
  if(s.road.id===23672605){
    // Concrete parapet and galvanised pedestrian rail at Terazije.
    box(0,h+1.18,.12,half*2+2,.34,.4,0xb6b4ae,3)
    for(const y of [1.45,2.16])box(0,h+y,.12,half*2+2,.055,.072,0x48535a)
    for(let r=-half-.85;r<half+.96;r+=.26)box(r,h+1.8,.12,.031,.77,.037,0x48535a)
  }
  for(let i=0;i<s.road.lanes;i++){
    const off=(i+.5-s.road.lanes/2)*s.road.width/s.road.lanes
    const ok=s.road.one? !end:(end?off<0:off>0)
    const y=h+.4
    box(off,y,.58,.58,.55,.16,0x211f21)
    if(ok){
      light.tube(q(off,y+.17,.68),q(off,y-.13,.68),.042,0x7bee97,5)
      for(const k of [-1,1])light.tube(q(off,y-.15,.68),q(off+.14*k,y,.68),.044,0x7bee97,5)
    }else for(const k of [-1,1])light.tube(q(off-.13*k,y-.13,.68),q(off+.13*k,y+.13,.68),.042,0xf23617,5)
  }
}
export function tunnel(s:Segment,r:Roads,b:Builder,rail:Builder,skin:Builder,light:Builder,add:AddCollider){
  const p=frame(s),l=s.length,w=s.road.width/2,outer=w+.935
  const a=s.along,open=cuts.has(s),ter=s.road.id===23672605
  const h=ter?5.23:s.road.idx>=10?5.47:4.41
  // Both YUBC passages start directly at a cross street. Set the
  // headwall and its collision rails behind the kerb, while keeping
  // the driving surface connected all the way to the junction.
  const yubc=s.road.id===1110818371||s.road.id===1110818372
  const start=yubc&&!s.i?4.15:0,end=yubc&&s===s.road.segments.at(-1)?l-4.15:l
  flat(open?b:skin,p,-outer-.33,outer+.33,.01,-.13,l+.13,0xffffff,open?4:1,a)
  for(const k of [-1,1]){
    const right=outer*k,inner=k*w
    // The outbound bypass bore approaches converge onto a shared central
    // reserve. A wide retaining wall here would occupy the opposing lane.
    const shared=open&&k<0&&[166474856,943918350].includes(s.road.id)
    if(shared)continue
    const spans=open?walled(s,r,p,right+k*COPING/2):[[start,end]]
    for(const [d,e] of spans){
      flat(open?b:skin,p,inner,right,.135,d,e,0xada4a1,open?2:5,a)
      wall(open?b:skin,p,inner,.01,.135,d,e,0x80786b,open?0:5,a)
    }
    if(open){
      // Retaining walls follow the surface above the descending trench, even
      // when the original OSM segment is much longer than the DEM spacing.
      for(const [from,to] of spans)for(let j=0,count=Math.ceil((to-from)/6);j<count;j++){
        const d=from+j*(to-from)/count,e=from+(j+1)*(to-from)/count
        const top=(x:number,off:number,v:number):P=>{
          const q=p(x,off,0)
          q[1]=r.land.at(q[0],q[2])+v
          return q
        }
        const u=right+k*COPING
        b.quad(p(d,right,-.45),top(d,right,.29),top(e,right,.29),p(e,right,-.45),0xc8c2b2,3,[d*.3,0,e*.3,1.23],.36)
        b.quad(top(d,right,.29),top(d,u,.29),top(e,u,.29),top(e,right,.29),0xdedbd3)
        b.quad(top(d,u,-.21),top(d,u,.29),top(e,u,.29),top(e,u,-.21),0xaaa59d)
        // The end of a wall that stops short of a street.
        for(const [x,f] of [[d,j===0&&from>0?-1:0],[e,j===count-1&&to<l?1:0]])if(f){
          const face=[p(x,right,-.45),top(x,right,.29),top(x,u,.29),p(x,u,-.45)] as const
          const [a,c,g,h]=f*k>0?face:[face[3],face[2],face[1],face[0]]
          b.quad(a,c,g,h,0xc8c2b2,3)
        }
        if(Math.max(top(d,u,0)[1]-p(d,u,0)[1],top(e,u,0)[1]-p(e,u,0)[1])>.8){
          rail.tube(top(d,u,1.21),top(e,u,1.21),.043,0x67747a,5)
          rail.tube(top(d,u,.7),top(e,u,.7),.034,0x67747a,5)
          for(const t of [d,(d+e)/2])rail.tube(top(t,u,.26),top(t,u,1.21),.047,0x647776,5)
        }
      }
    }else{
      wall(skin,p,right,.12,h,start,end,0xe5cbb3,2,a)
      wall(skin,p,right-k*.027,.12,1.26,start,end,0x6a5140,2,a)
      wall(skin,p,right-k*.046,1.22,1.29,start,end,0x3c3830,5,a)
      wall(skin,p,right-k*.026,3.89,4.015,start,end,0x8b6044,5,a)
      beam(skin,p,right-k*.15,.24,h-.32,h,start,end,0x493e33,5)
      const lights=k*w*.55
      beam(skin,p,lights,.38,h-.118,h,start,end,0x4e3e34,5)
      flat(skin,p,lights-.137,lights+.137,h-.122,start,end,0xffffee,4,a)
      run(s,3.9,d=>d>=start&&d<=end&&skin.box(...p(d,right-k*.082,.55),.08,.11,.225,0xffe7a6,s.angle,5))
      run(s,24.2,d=>{
        if(d<start||d>end)return
        skin.box(...p(d,right-k*.063,2.35),.105,4.38,.088,0x856b5c,s.angle,5)
        skin.box(...p(d,right-k*.104,1.28),.14,.97,.54,0xa03223,s.angle,5)
        skin.box(...p(d,right-k*.19,1.49),.06,.32,.28,0xeff1df,s.angle,5)
      },7.2)
    }
    // Beside a ramp the wall is solid out to its railing, so that a car on the
    // street above stops there too, not half a metre into the bars.
    const coping=open?COPING:0
    let id=0
    for(const [from,to] of spans)for(let j=0,n=Math.ceil((to-from)/6);j<n;j++){
      const d=from+j*(to-from)/n,e=from+(j+1)*(to-from)/n,mid=p((d+e)/2,right,0)
      // Don't let a subterranean wall become an obstacle on the road above.
      const cap=r.land.at(mid[0],mid[2])-.25
      barrier(add,'bore'+s.road.id+'_'+s.i+'_'+k+'_'+id++,p,right+k*coping/2,d,e,.23+coping,open?6:h,open||cap-mid[1]<1.5?undefined:cap)
    }
  }
  if(open)return
  flat(skin,p,-outer,outer,h,start,end,0x746e64,3,a)
  flat(b,p,-outer-.8,outer+.8,h+.23,start,end,0x9e988e,3,a)
  for(const k of [-1,1])wall(b,p,k*(outer+.08),-.24,h+.23,start,end,0xacaa9f,3,a,.62)
  if(!s.i&&!s.a.links.some(q=>q!==s&&q.road.tunnel))entrance(s,p,b,light,outer,h,false,start)
  if(s===s.road.segments.at(-1)&&!s.b.links.some(q=>q!==s&&q.road.tunnel))entrance(s,p,b,light,outer,h,true,end)
}
