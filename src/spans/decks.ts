import {closestT,d2Seg,flareAt,mix,type Segment,type Roads} from '../geo'
import {Builder} from '../mesh'
import {cuts} from './profiles'
import {follows} from './levels'
import {bank,banks} from './autokomanda'
import {overpass} from './brankova'
import {extents,family,type Span} from './walkways'
import {pocketAt} from './pockets'
import {overpass as boulevard} from '../motorway/crossings'
import {barrier,beam,flat,frame,run,wall,type AddCollider,type Section} from './sections'
import {tunnel} from './tunnels'

export {extents,family,type Span} from './walkways'
const paint={ada:0xadb3b3,branko:0x53738b,gazela:0xb95231,pancevo:0x587871,pupin:0xc2b7a4,ostruz:0x807d76,local:0xa59f97}
/** A flat box girder, as on most local bridges of the city: thin side slabs
 * reach out over it, and its columns carry it without a crosshead. */
const girder=(half:number)=>half>3?half*.62:half*.8
/** Round columns with posters stand under the ovals at the Arena and under
 * Bulevar heroja sa Košara, rectangular ones under the motorway. */
const round=(s:Segment)=>s.road.idx===8||s.road.name===''&&(s.road.idx===4||s.road.idx===5)&&s.a.x<-2000
const POSTERS=[0xc23b32,0xe6e1d6,0x2f5c9c,0xe8c24a,0xd9d5cb]
function supports(s:Segment,roads:Roads,p:Section,b:Builder,add:AddCollider,half:number){
  const drum=round(s),off=drum?[...half>4?[-2.4,2.4]:[0]]:[0]
  for(const r of off)run(s,drum?18:s.road.idx>=10?28:36,d=>{
    const q=p(d,r,-1.04)
    const base=roads.isWater(q[0],q[2])?68:roads.land.at(q[0],q[2])-.65
    const h=q[1]-base
    if(h<2.8)return
    const w=drum?half>4?1.1:1.3:Math.min(3.1,half*.8),thick=drum?w:1.2
    for(const other of roads.grid.at(q[0],q[2])){
      if(other===s)continue
      const t=closestT(other,q[0],q[2])
      if(d2Seg(other,q[0],q[2],t)>(other.road.width/2+w*.5+1.6)**2)continue
      const y=roads.height(other,t)
      if(y>base-.7&&y<q[1]-.37)return
    }
    const id='pier'+s.road.id+'_'+s.i+'_'+Math.round(d)+'_'+r
    if(drum){
      b.tube([q[0],base,q[2]],[q[0],q[1],q[2]],w/2,0xb0aca2,14,w/2,3,.7)
      // Posters pasted round the column up to a man's reach.
      for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7,c=a+.86,g=w/2+.02,y=base+1.4+(i*37%5)*.09,t=y+1.35
        const x=(a:number)=>q[0]+Math.cos(a)*g,z=(a:number)=>q[2]+Math.sin(a)*g
        const m=(a+c)/2,e=w/2+.055,mx=q[0]+Math.cos(m)*e,mz=q[2]+Math.sin(m)*e,col=POSTERS[Math.abs(i*3+Math.round(q[0]))%5]
        b.quad([x(c),y,z(c)],[x(c),t,z(c)],[mx,t,mz],[mx,y,mz],col);b.quad([mx,y,mz],[mx,t,mz],[x(a),t,z(a)],[x(a),y,z(a)],col)
      }
      add({kind:'pole',id,x:q[0],y:base,z:q[2],radius:w/2,height:h})
      return
    }
    b.box(q[0],q[1]-h/2,q[2],w,h,thick,0xb9b5ad,s.angle,3,true,.67)
    add({kind:'box',id,x:q[0],y:base,z:q[2],width:w,length:thick,height:h,heading:s.angle})
  },drum?9:18)
}
function fence(s:Segment,p:Section,b:Builder,side:number,kind:Span,pickets:Builder){
  const l=s.length
  const color=kind==='branko'?0x7d9fb2:kind==='pancevo'?0x9c9986:0x788181
  beam(b,p,side,.083,1.27,1.336,0,l,color)
  wall(b,p,side,.26,.34,0,l,color)
  run(s,2.48,d=>b.box(...p(d,side,.719),.073,1.18,.086,color,s.angle))
  // Slim pickets, emitted as crossed sheets in the near batch.
  if(['branko','pancevo','pupin','ada'].includes(kind)){
    run(s,.155,d=>{
      wall(pickets,p,side,.33,1.27,d,d+.024,color)
      pickets.quad(p(d,side-.018,.33),p(d,side+.018,.33),p(d,side+.018,1.27),p(d,side-.018,1.27),color)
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
  const col=kind==='branko'?0xd3cab6:0xbbb9b0
  const l=s.length
  b.quad(p(0,side-k*.21,.04),p(0,side-k*.075,h),p(l,side-k*.075,h),p(l,side-k*.21,.04),col,17,[s.along/3,0,(s.along+l)/3,.84],.43)
  flat(b,p,side-.09,side+.09,h,0,l,0xddd9cc,17)
  wall(b,p,side+k*.082,.04,h,0,l,0x8a8986,17)
}
/** The flat steel rail on brackets that Brankov most has on its low walls. */
function topRail(s:Segment,p:Section,b:Builder,side:number){
  beam(b,p,side,.27,.74,.8,0,s.length,0xc9c3b4)
  run(s,1.2,d=>b.box(...p(d,side,.62),.05,.25,.2,0xaaa08f,s.angle))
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
  if(kind==='local'){
    // A flat, upright edge. The girder below stands well back from it.
    wall(m,p,r,-.42,.135,0,l,0xc4bfb3,0,0,.8)
    return
  }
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
  // A lane that widens into the street it leaves can swing over that one.
  const parents=s.flare?[...new Set([...s.a.links,...s.b.links])].filter(q=>q.road!==s.road&&q.elevated&&follows(s,q)):[]
  const local=(d:number)=>{
    // Clear width beyond the edge of the carriageway, and whether another
    // carriageway continues it.
    const base=flareAt(s,d),full=base+w
    const pocket=pocketAt(s,k,d)
    if(pocket)return {clear:base+pocket,open:true}
    let clear=full,open=false,fill=base+.12
    for(let off=base+.12;;off=Math.min(full,off+.3)){
      const [x,y,z]=p(d,k*(half+off),0)
      for(const q of near){
        const t=closestT(q,x,z),gap=Math.sqrt(d2Seg(q,x,z,t))-q.road.width/2-flareAt(q,t*q.length)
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
        else if(off<base+.5&&off-base+gap<contact(s)+contact(q)&&same&&q.elevated&&s.road.one&&q.road.one&&dot>.8){
          // Lanes of one direction that fork or merge: pave the narrow gap.
          open=true;fill=Math.max(fill,Math.min(base+contact(s),(off+base+gap)/2+.2))
        }else if(gap<w&&q.elevated&&same&&Math.abs(dot)>.9){
          // Two shoulders share the reserve between parallel decks.
          clear=Math.min(clear,Math.max(.24,(off+gap)/2))
        }
      }
      if(off>=full||open)break
    }
    if(!open&&parents.length){
      const [x,,z]=p(d,k*(half+base+.41),0)
      if(parents.some(q=>{
        const run=(x-q.a.x)*q.dx+(z-q.a.z)*q.dz
        return run>0&&run<q.length&&d2Seg(q,x,z)<(q.road.width/2-.1)**2
      })){open=true;fill=base+.12}
    }
    return {clear:open?fill:Math.min(full,Math.max(.24,clear)),open}
  }
  let last=local(0)
  for(let i=0;i<n;i++){
    const d=s.length*i/n,e=s.length*(i+1)/n,next=local(e)
    const add=(edge:Edge)=>{
      const prev=list.at(-1)
      // Straight runs stay in one piece.
      if(prev&&prev.open===edge.open&&Math.abs((prev.v-prev.u)/(prev.e-prev.d)-(edge.v-edge.u)/(edge.e-edge.d))<1e-3)Object.assign(prev,{e:edge.e,v:edge.v})
      else list.push(edge)
    }
    if(last.open===next.open)add({d,e,u:last.clear,v:next.clear,open:last.open})
    else{
      // The rail runs right up to where the other lanes begin.
      let a=d,b=e,from=last,to=next
      while(b-a>.1){
        const m=(a+b)/2,mid=local(m)
        if(mid.open===last.open){a=m;from=mid}else{b=m;to=mid}
      }
      const at=last.open?b:a,rest=last.open?to:from
      if(at-d>.02)add({d,e:at,u:last.clear,v:last.open?from.clear:rest.clear,open:last.open})
      if(e-at>.02)add({d:at,e,u:last.open?rest.clear:to.clear,v:next.clear,open:next.open})
    }
    last=next
  }
  // Nothing stands on a sliver between two openings, nor on the last bit of a
  // lane that widens into another.
  const open=(i:number)=>i<0||i>=list.length?!!s.flare:list[i].open
  for(let i=0;i<list.length&&list.length>1;i++)if(!list[i].open&&list[i].e-list[i].d<1.5&&open(i-1)&&open(i+1)){
    // The slab reaches as far as wheels do, over the slit between the decks.
    const q=list[i],reach=flareAt(s,(q.d+q.e)/2)+contact(s)
    q.open=true;q.u=Math.max(q.u,reach);q.v=Math.max(q.v,reach)
  }
  return list
}
export function level(s:Segment,r:Roads,m:Builder,rail:Builder,skin:Builder,light:Builder,add:AddCollider,pickets=rail){
  if(s.road.tunnel||cuts.has(s)){tunnel(s,r,m,rail,skin,light,add);return}
  const familyName=family(s),local=familyName==='local',half=s.road.width/2,l=s.length,p=frame(s)
  if(boulevard.has(s.road.id)){
    // Only the lanes. src/motorway/overpass.ts builds the bridge around them.
    m.quad(p(-.09,half,.013),p(l+.09,half,.013),p(l+.09,-half,.013),p(-.09,-half,.013),0xffffff,4,[half,-.09,-half,l+.09])
    return
  }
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
    if(!local){m.quad(p(d,a+.4,-depth),p(e,c+.4,-depth),p(e,f-.4,-depth),p(d,b-.4,-depth),0x736f69,0,undefined,1,[0,1,0]);continue}
    const g=girder(half)
    m.quad(p(d,a,-.42),p(e,c,-.42),p(e,f,-.42),p(d,b,-.42),0x7d7770)
    m.quad(p(d,-g,-depth),p(e,-g,-depth),p(e,g,-depth),p(d,g,-depth),0x837b72,3)
    for(const k of [-1,1]){
      const u=k*g,v=k*Math.min(half,g+.35)
      if(k>0)m.quad(p(d,u,-depth),p(e,u,-depth),p(e,v,-.42),p(d,v,-.42),0xa7a39a,3,undefined,.75)
      else m.quad(p(d,v,-.42),p(e,v,-.42),p(e,u,-depth),p(d,u,-depth),0xa7a39a,3,undefined,.75)
    }
  }
  if(banks.has(s))bank(s,r,p,m,add,-half-left,half+outer)
  else if(local)supports(s,r,p,m,add,half)
  // A yard lane over a ditch has no rail, unless there is a drop beside it.
  const low=local&&s.road.length<21&&s.road.idx<4&&[0,.5,1].every(t=>[-1,1].every(k=>{
    const [x,y,z]=p(t*l,k*(half+2.4),0)
    return y-r.land.at(x,z)<2
  }))
  const branko=familyName==='branko',gazela=familyName==='gazela',pancevo=familyName==='pancevo'
  // The motorway's viaducts and Bulevar heroja sa Košara have concrete
  // parapets with one steel tube above.
  const solid=local&&s.road.idx>=8&&s.road.idx!==9&&s.road.idx!==11
  const concrete=solid||branko||familyName==='ada'||familyName==='pupin'||pancevo
  for(const k of [-1,1] as const){
    const median=k<0&&s.road.one,w=k>0?outer:left
    const edge=half*k,side=(half+w)*k
    const off=edge+k*(concrete&&!solid?.304:.417)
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
        topRail(s,middle,rail,edge)
        blocks(middle,edge,l,.27,.8)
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
      if(concrete){
        parapet(piece,f,m,off,familyName)
        if(branko&&k>0&&s.dx>0)topRail(piece,f,rail,off)
      }else if(kerbed)parapet(piece,f,m,off,'branko')
      else guardrail(piece,f,rail,off,familyName)
      // A pair of close decks needs one rail on each, not a walkway fence too.
      if(solid){
        const col=s.road.idx===10?s.a.x>-2300?0xc0663b:0xb4b8b8:0x9aa0a2
        rail.tube(f(0,off+k*.05,1.16),f(length,off+k*.05,1.16),.065,col,6)
        run(piece,2,d=>rail.box(...f(d,off+k*.05,1),.07,.36,.07,col,s.angle))
      }else if((!median||local)&&Math.min(q.u,q.v)>.7){
        fence(piece,f,rail,side-k*.08,kerbed?'branko':familyName,pickets)
        // A walkway wide enough for a car needs an outer rail that holds one.
        if(k>0&&s.walk)blocks(f,side-k*.08,length,.12,1.3)
      }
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
