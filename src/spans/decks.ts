import {closestT,d2Seg,mix,type Segment,type Roads} from '../geo'
import {Builder} from '../mesh'
import {cuts} from './profiles'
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
const paint={ada:0xadb3b3,branko:0x53738b,gazela:0xb95231,pancevo:0x587871,pupin:0xc2b7a4,ostruz:0x807d76,local:0xa59f97}
// Reject parapets beside merging lanes, cross streets and surface roads at
// the ends of shallow ramps. A bridge over another road retains its rail.
function interrupted(s:Segment,roads:Roads,p:Section,off:number,near=(h:number,y:number)=>Math.abs(h-y)<2.2){
  for(const d of [0,s.length*.5,s.length]){
    const [x,y,z]=p(d,off,0)
    for(const q of roads.grid.at(x,z)){
      if(q.road===s.road||q.road.tunnel)continue
      const t=closestT(q,x,z)
      if(d2Seg(q,x,z,t)>(q.road.width*.5+.34)**2)continue
      const h=q.elevated?mix(q.ya,q.yb,t):roads.land.at(x,z)
      if(near(h,y))return true
    }
  }
  return false
}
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
export function level(s:Segment,r:Roads,m:Builder,rail:Builder,skin:Builder,light:Builder,add:AddCollider){
  if(s.road.tunnel||cuts.has(s)){tunnel(s,r,m,rail,skin,light,add);return}
  const familyName=family(s),local=familyName==='local',half=s.road.width/2,l=s.length,p=frame(s)
  const depth=local?1.09:1.44
  const outer=familyName==='branko'?3.35:familyName==='ada'?3.03:familyName==='pancevo'?1.89:familyName==='pupin'?2.7:1.32
  // The two carriageways of Brankova lie .8 m apart, with a low kerb between.
  const kerbed=overpass.has(s.road.id)
  const inner=kerbed?.4:local?1.17:familyName==='branko'?.48:familyName==='gazela'?1.8:familyName==='pancevo'?1.32:1.65
  const left=s.road.one?inner:outer
  flat(m,p,-half-left,half+outer,.013,-.09,l+.09,0xffffff,4)
  flat(m,p,-half-left+.46,half+outer-.46,-depth,0,l,0x736f69)
  if(banks.has(s))bank(s,r,p,m,add,-half-left,half+outer)
  else if(local)supports(s,r,p,m,add,half)
  for(const k of [-1,1]){
    const median=k<0&&s.road.one,w=k>0?outer:left
    const edge=half*k,side=(half+w)*k
    skirt(s,p,m,side,familyName,depth)
    const branko=familyName==='branko',gazela=familyName==='gazela',pancevo=familyName==='pancevo'
    const skip=local&&(s.road.length<21&&s.road.idx<4||interrupted(s,r,p,edge+k*.39))
    if(skip)continue
    if(kerbed&&median){
      if(s.dx>0){
        beam(m,p,edge-w,.7,.02,.24,0,l,0xc4beb2,16)
        barrier(add,'deck'+s.road.id+'_'+s.i+'_-1',p,edge-w,0,l,.7,.24)
      }
      continue
    }
    if(!median||!branko){
      flat(m,p,edge,side,.135,0,l,0xb8b6ae,16)
      wall(m,p,edge,.01,.135,0,l,0x908e86)
    }
    const concrete=branko||familyName==='ada'||familyName==='pupin'||pancevo
    const off=edge+k*(concrete?.304:.417)
    if(!median||!branko){
      if(concrete)parapet(s,p,m,off,familyName)
      else if(kerbed)parapet(s,p,m,off,'branko')
      else guardrail(s,p,rail,off,familyName)
      if(!median||local)fence(s,p,rail,side-k*.08,kerbed?'branko':familyName)
      if(!median&&(familyName==='ada'||familyName==='pupin'||pancevo)){
        rail.tube(p(0,off,1.057),p(l,off,1.057),.053,0x888783,6)
        run(s,2.96,d=>rail.tube(p(d,off,.8),p(d,off,1.063),.035,0x888783,4))
      }
    }else{
      if(s.dx>0){
        const middle=divider(s,r,p)
        parapet(s,middle,m,edge,familyName)
        barrier(add,'deck'+s.road.id+'_'+s.i+'_-1',middle,edge,0,l,.18,.55)
      }
      continue
    }
    if(median&&gazela&&s.dx>0){
      run(s,.57,d=>{
        const x=edge-1.63
        rail.box(...p(d,x,1.19),.11,1.52,.127,0x384c41,s.angle)
      })
      beam(rail,p,edge-1.63,.12,.32,.47,0,l,0x434941)
    }
    // One flat-bottomed collider hangs below the high end of a rising piece.
    // Where a road passes under that foot at roof height, two halves follow
    // the slope and clear a car on the lower road.
    const foot=Math.min(s.ya,s.yb)-.16
    const parts=local&&interrupted(s,r,p,edge+k*.39,h=>h<foot&&foot-h<1.75)?2:1
    for(let i=0;i<parts;i++)barrier(add,'deck'+s.road.id+'_'+s.i+'_'+k+(i?'b':''),p,off,l*i/parts,l*(i+1)/parts,.289,1.12)
  }
}
