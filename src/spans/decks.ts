import {closestT,d2Seg,flareAt,mix,type Segment,type Roads} from '../geo'
import {Builder} from '../mesh'
import {cuts} from './profiles'
import {follows} from './levels'
import {bank,banks} from './autokomanda'
import {overpass} from './brankova'
import {barrier,beam,flat,frame,run,wall,type AddCollider,type Section} from './sections'
import {tunnel} from './tunnels'

export type Span='ada'|'branko'|'gazela'|'pancevo'|'pupin'|'ostruz'|'local'
export function family(s:Segment):Span{
  switch(s.road.name){
    case 'Most na Adi':return 'ada'
    case 'Brankov most':return 'branko'
    case 'Most Gazela':return 'gazela'
    case 'Pančevački most':return 'pancevo'
    case 'Pupinov most':return 'pupin'
  }
  switch(s.road.id){
    case 973137675:case 973137676:case 705363889:return 'branko'
    case 919864847:case 919864848:return 'pancevo'
    case 162252947:case 705814578:return 'ostruz'
  }
  return 'local'
}
/** Width of the slab beside each edge of the carriageway: the walkway on the
 * right, and the reserve on the left of a one-way deck. */
export function extents(s:Segment){
  const kind=family(s)
  const right=kind==='branko'?3.35:kind==='ada'?3.03:kind==='pancevo'?1.89:kind==='pupin'?2.7:1.32
  // The two carriageways of Brankova lie .8 m apart, with a low kerb between.
  const inner=overpass.has(s.road.id)?.4:kind==='local'?1.17:kind==='branko'?.48:kind==='gazela'?1.8:kind==='pancevo'?1.32:1.65
  return {left:s.road.one?inner:right,right}
}
const paint={ada:0xadb3b3,branko:0x53738b,gazela:0xb95231,pancevo:0x587871,pupin:0xc2b7a4,ostruz:0x807d76,local:0xa59f97}
function supports(s:Segment,roads:Roads,p:Section,b:Builder,add:AddCollider,half:number){
  run(s,42,d=>{
    const q=p(d,0,-1.04)
    const base=roads.isWater(q[0],q[2])?68:roads.land.at(q[0],q[2])-.65
    const h=q[1]-base
    if(h<2.8)return
    const w=Math.min(4.45,half*.96)
    for(const other of roads.grid.at(q[0],q[2])){
      if(other===s)continue
      const t=closestT(other,q[0],q[2])
      if(d2Seg(other,q[0],q[2],t)>(other.road.width/2+w*.5+1.6)**2)continue
      const y=roads.height(other,t)
      if(y>base-.7&&y<q[1]-.37)return
    }
    b.box(q[0],q[1]-.51,q[2],1.82*half,1.05,2.42,0xb7b3a9,s.angle,3,true,.47)
    b.box(q[0],q[1]-h/2,q[2],w,h,1.86,0xb9b5ad,s.angle,3,true,.67)
    b.box(q[0],base+.81,q[2],w+.51,1.65,2.34,0x938b83,s.angle,3)
    add({kind:'box',id:'pier'+s.road.id+'_'+s.i+'_'+d,x:q[0],y:base,z:q[2],width:w,length:1.86,height:h,heading:s.angle})
  },21)
}
function fence(s:Segment,p:Section,b:Builder,side:number,kind:Span){
  const l=s.length
  const color=kind==='branko'?0x586e7c:kind==='pancevo'?0x9c9986:0x788181
  beam(b,p,side,.083,1.27,1.336,0,l,color)
  wall(b,p,side,.26,.34,0,l,color)
  run(s,2.48,d=>b.box(...p(d,side,.719),.073,1.18,.086,color,s.angle))
  // Slim pickets, emitted as crossed sheets in the near batch.
  if(['branko','pancevo','pupin','ada'].includes(kind)){
    run(s,.155,d=>{
      wall(b,p,side,.33,1.27,d,d+.024,color)
      b.quad(p(d,side-.018,.33),p(d,side+.018,.33),p(d,side+.018,1.27),p(d,side-.018,1.27),color)
    })
  }else{
    wall(b,p,side,.68,.759,0,l,color)
    wall(b,p,side,.94,1.011,0,l,color)
  }
}
function guardrail(s:Segment,p:Section,b:Builder,side:number,kind:Span){
  const l=s.length,k=Math.sign(side),col=kind==='gazela'?0xc0663b:0x999fa0
  // A pressed W section catches the sky along its upper and lower folds.
  const section=[[.41,0],[.47,.092],[.57,.092],[.64,.024],[.72,.092],[.82,.092],[.87,0]]
  for(let j=1;j<section.length;j++){
    const [a,u]=section[j-1],[c,v]=section[j]
    b.quad(p(0,side-k*u,a),p(0,side-k*v,c),p(l,side-k*v,c),p(l,side-k*u,a),col,kind==='gazela'?0:14,undefined,.62)
  }
  run(s,2.7,d=>b.box(...p(d,side+k*.075,.51),.119,.86,.093,0x818484,s.angle))
  run(s,13.5,d=>b.box(...p(d,side-k*.097,.707),.023,.125,.113,side>0?0xe15937:0xffedcc,s.angle))
}
function parapet(s:Segment,p:Section,b:Builder,side:number,kind:Span){
  const h=kind==='branko'?.51:.84,k=Math.sign(side)
  const col=kind==='branko'?0xb7b1a6:0xbbb9b0
  const l=s.length
  b.quad(p(0,side-k*.21,.04),p(0,side-k*.075,h),p(l,side-k*.075,h),p(l,side-k*.21,.04),col,17,[s.along/3,0,(s.along+l)/3,.84],.43)
  flat(b,p,side-.09,side+.09,h,0,l,0xddd9cc,17)
  wall(b,p,side+k*.082,.04,h,0,l,0x8a8986,17)
}
// Branko's mapped centre lines converge over the river. Centre the only
// median in the measured gap so opposite inner lanes have equal room.
function divider(s:Segment,roads:Roads,p:Section):Section{
  function offset(x:number,z:number){
    let best=11.1**2
    for(const q of roads.grid.within(x,z,12)){
      if(q.dx<0&&family(q)==='branko')best=Math.min(best,d2Seg(q,x,z))
    }
    return s.road.width*.5-Math.sqrt(best)*.5
  }
  const a=offset(s.a.x,s.a.z),b=offset(s.b.x,s.b.z)
  return (d,r,h)=>p(d,r+mix(a,b,d/s.length),h)
}
function skirt(s:Segment,p:Section,m:Builder,r:number,kind:Span,depth:number){
  const l=s.length,k=Math.sign(r)
  const c=paint[kind]
  wall(m,p,r,-.55,.135,0,l,0xb4b0a8,0,0,.52)
  m.quad(p(0,r-k*.56,-depth),p(0,r,-.55),p(l,r,-.55),p(l,r-k*.56,-depth),c,0,undefined,.48)
  wall(m,p,r-k*.39,-depth-.08,-depth+.08,0,l,c)
}
// How far each side of a slab reaches beside its neighbours. Decks that join
// or run side by side at one height share a surface with no kerb, wall or rail
// between them, and a shoulder never reaches into a lane at another height.
interface Edge {d:number;e:number;u:number;v:number;open:boolean}
/** Paving that wheels still find beside a deck. See Roads.ground. */
const contact=(s:Segment)=>s.road.bridge?1.6:1.1
function neighbours(s:Segment,roads:Roads,w:number){
  const list:Segment[]=[],x=(s.a.x+s.b.x)/2,z=(s.a.z+s.b.z)/2,half=s.length/2
  for(const q of roads.grid.within(x,z,half)){
    if(q.road===s.road||q.road.tunnel||cuts.has(q)||follows(s,q))continue
    const reach=(s.road.width+q.road.width)/2+w+4.2
    const dx=(q.a.x+q.b.x)/2-x,dz=(q.a.z+q.b.z)/2-z,along=Math.abs(dx*s.dx+dz*s.dz),across=Math.abs(dz*s.dx-dx*s.dz)
    const c=Math.abs(q.dx*s.dx+q.dz*s.dz)*q.length/2,n=Math.abs(q.dz*s.dx-q.dx*s.dz)*q.length/2
    if(along<half+c+reach&&across<n+reach)list.push(q)
  }
  return list
}
function edges(s:Segment,roads:Roads,p:Section,k:number,w:number):Edge[]{
  const half=s.road.width/2,near=neighbours(s,roads,w)
  if(!near.length&&!s.flare)return [{d:0,e:s.length,u:w,v:w,open:false}]
  const n=Math.max(1,Math.ceil(s.length/1.5)),list:Edge[]=[]
  const [ox,,oz]=p(0,0,0),[kx,,kz]=p(0,k,0),nx=kx-ox,nz=kz-oz
  const local=(d:number)=>{
    // Clear width beyond the edge of the carriageway, and whether another
    // carriageway continues it.
    const base=flareAt(s,d),full=base+w
    let clear=full,open=false,fill=.12
    for(let off=.12;;off=Math.min(full,off+.3)){
      const [x,y,z]=p(d,k*(half+off),0)
      for(const q of near){
        const t=closestT(q,x,z),gap=Math.sqrt(d2Seg(q,x,z,t))-q.road.width/2
        if(gap>4)continue
        // A deck that starts or ends short of this point is not beside it.
        const run=(x-q.a.x)*q.dx+(z-q.a.z)*q.dz
        if(q.elevated&&(run<-.8||run>q.length+.8))continue
        const h=q.elevated?mix(q.ya,q.yb,t):roads.land.at(x,z)
        if(h<y-4.6||h>y+2.4)continue
        const same=Math.abs(h-y)<.42,dot=q.dx*s.dx+q.dz*s.dz
        const outward=(mix(q.a.x,q.b.x,t)-x)*nx+(mix(q.a.z,q.b.z,t)-z)*nz>0
        if(gap<=0){
          // Fill the sliver that is left where two carriageways fork.
          if(same&&off<base+1){open=true;fill=Math.max(fill,off+.15)}
          clear=Math.min(clear,Math.max(0,off-.3))
        }else if(!outward)continue
        else if(off<.5&&off+gap<contact(s)+contact(q)&&same&&q.elevated&&s.road.one&&q.road.one&&dot>.8){
          // Lanes of one direction that fork or merge: pave the narrow gap.
          open=true;fill=Math.max(fill,Math.min(contact(s),(off+gap)/2+.2))
        }else if(gap<w&&q.elevated&&same&&Math.abs(dot)>.9){
          // Two shoulders share the reserve between parallel decks.
          clear=Math.min(clear,Math.max(.24,(off+gap)/2))
        }
      }
      if(off>=full||open)break
    }
    return {clear:open?fill:Math.min(full,Math.max(.24,clear)),open}
  }
  let last=local(0)
  for(let i=0;i<n;i++){
    const d=s.length*i/n,e=s.length*(i+1)/n,next=local(e)
    const edge={d,e,u:last.clear,v:next.clear,open:last.open||next.open}
    const prev=list.at(-1)
    // Straight runs stay in one piece.
    if(prev&&prev.open===edge.open&&Math.abs((prev.v-prev.u)/(prev.e-prev.d)-(edge.v-edge.u)/(e-d))<1e-3)Object.assign(prev,{e,v:edge.v})
    else list.push(edge)
    last=next
  }
  return list
}
export function level(s:Segment,r:Roads,m:Builder,rail:Builder,skin:Builder,light:Builder,add:AddCollider){
  if(s.road.tunnel||cuts.has(s)){tunnel(s,r,m,rail,skin,light,add);return}
  const familyName=family(s),local=familyName==='local',half=s.road.width/2,l=s.length,p=frame(s)
  const depth=local?1.09:1.44
  const {left,right:outer}=extents(s),kerbed=overpass.has(s.road.id)
  const sides={[-1]:edges(s,r,p,-1,left),1:edges(s,r,p,1,outer)}
  // The slab, cut wherever the width of either side changes.
  const reach=(k:-1|1,d:number)=>{
    const q=sides[k].find(q=>d<=q.e+1e-6)??sides[k].at(-1)!
    return k*(half+mix(q.u,q.v,(d-q.d)/(q.e-q.d||1)))
  }
  const stops=[...new Set([0,l,...sides[-1].flatMap(q=>[q.d,q.e]),...sides[1].flatMap(q=>[q.d,q.e])])].sort((a,b)=>a-b)
  for(let i=1;i<stops.length;i++){
    const d=stops[i-1],e=stops[i]
    if(e-d<.01)continue
    const a=reach(-1,d+1e-4),b=reach(1,d+1e-4),c=reach(-1,e-1e-4),f=reach(1,e-1e-4)
    const d0=i===1?d-.09:d,e0=i===stops.length-1?e+.09:e
    m.quad(p(d0,b,.013),p(e0,f,.013),p(e0,c,.013),p(d0,a,.013),0xffffff,4,[b,d0,a,e0])
    m.quad(p(d,a+.4,-depth),p(e,c+.4,-depth),p(e,f-.4,-depth),p(d,b-.4,-depth),0x736f69,0,undefined,1,[0,1,0])
  }
  if(banks.has(s))bank(s,r,p,m,add,-half-left,half+outer)
  else if(local)supports(s,r,p,m,add,half)
  // A yard lane over a ditch has no rail, unless there is a drop beside it.
  const low=local&&s.road.length<21&&s.road.idx<4&&[0,.5,1].every(t=>[-1,1].every(k=>{
    const [x,y,z]=p(t*l,k*(half+2.4),0)
    return y-r.land.at(x,z)<2
  }))
  const branko=familyName==='branko',gazela=familyName==='gazela',pancevo=familyName==='pancevo'
  const concrete=branko||familyName==='ada'||familyName==='pupin'||pancevo
  for(const k of [-1,1] as const){
    const median=k<0&&s.road.one,w=k>0?outer:left
    const edge=half*k,side=(half+w)*k
    const off=edge+k*(concrete?.304:.417)
    let index=0
    const blocks=(section:Section,at:number,length:number,thickness:number,h:number)=>{
      // One flat-bottomed collider hangs below the high end of a rising piece.
      // Short lengths follow the slope and clear a car on a lower road.
      const parts=Math.max(1,Math.ceil(length*Math.abs(s.yb-s.ya)/l/.42))
      for(let i=0;i<parts;i++){
        barrier(add,'deck'+s.road.id+'_'+s.i+'_'+k+(index?'_'+index:''),section,at,length*i/parts,length*(i+1)/parts,thickness,h)
        index++
      }
    }
    if(branko&&median){
      for(const q of sides[k])if(!q.open){
        skirt({...s,length:q.e-q.d,along:s.along+q.d},(d,x,h)=>p(q.d+d,x,h),m,side,familyName,depth)
      }
      if(s.dx>0){
        const middle=divider(s,r,p)
        parapet(s,middle,m,edge,familyName)
        blocks(middle,edge,l,.18,.55)
      }
      continue
    }
    for(const q of sides[k]){
      if(q.open)continue
      // Everything on a narrowed shoulder closes up in proportion, and stands
      // further out where a wider road still tapers in.
      const length=q.e-q.d,piece={...s,length,along:s.along+q.d} as Segment
      const squeeze=(d:number,x:number)=>{
        const over=Math.abs(x)-half
        if(over<0||x*k<0)return x
        const width=mix(q.u,q.v,Math.min(1,Math.max(0,d/length)))
        return k*(half+Math.max(0,width-w)+over*Math.min(1,width/w))
      }
      const f:Section=(d,x,h)=>p(q.d+d,squeeze(d,x),h)
      skirt(piece,f,m,side,familyName,depth)
      if(low)continue
      if(kerbed&&median){
        if(s.dx>0){
          beam(m,f,edge-w,.7,.02,.24,0,length,0xc4beb2,16)
          blocks(f,edge-w,length,.7,.24)
        }
        continue
      }
      flat(m,f,edge,side,.135,0,length,0xb8b6ae,16)
      wall(m,f,edge,.01,.135,0,length,0x908e86)
      if(concrete)parapet(piece,f,m,off,familyName)
      else if(kerbed)parapet(piece,f,m,off,'branko')
      else guardrail(piece,f,rail,off,familyName)
      // A pair of close decks needs one rail on each, not a walkway fence too.
      if((!median||local)&&Math.min(q.u,q.v)>.7)fence(piece,f,rail,side-k*.08,kerbed?'branko':familyName)
      if(!median&&(familyName==='ada'||familyName==='pupin'||pancevo)){
        rail.tube(f(0,off,1.057),f(length,off,1.057),.053,0x888783,6)
        run(piece,2.96,d=>rail.tube(f(d,off,.8),f(d,off,1.063),.035,0x888783,4))
      }
      if(median&&gazela&&s.dx>0){
        run(piece,.57,d=>{
          const x=edge-1.63
          rail.box(...f(d,x,1.19),.11,1.52,.127,0x384c41,s.angle)
        })
        beam(rail,f,edge-1.63,.12,.32,.47,0,length,0x434941)
      }
      blocks(f,off,length,.289,1.12)
    }
  }
}
