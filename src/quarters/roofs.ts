import earcut from 'earcut'
import {dist,type XZ} from '../geo'
import {colorScale,UP,type Builder,type P,type UV} from '../mesh'
import {axisOf,cells,kindOf,kits} from './families'
import {NOVI} from '../novi/families'
import type {Look} from './looks'
import {inset,PARTY,STREET,type Side} from './plots'

export interface Crown {ring:XZ[];sides:Side[];y:number;story:number;look:Look;seed:number;floors?:number}
const TILES=28,CONCRETE=29
const at=(p:XZ,y:number):P=>[p.x,y,p.z]
function cap(m:Builder,ring:XZ[],y:number,col:number,kind:number){
  const idx=earcut(ring.flatMap(p=>[p.x,p.z]))
  for(let j=0;j<idx.length;j+=3)m.tri(at(ring[idx[j]],y),at(ring[idx[j+2]],y),at(ring[idx[j+1]],y),col,kind,UP,3.6)
}
/** Sloping strips between two outlines with the same corners. */
function skirt(m:Builder,low:XZ[],high:XZ[],y:number,top:number,paint:(i:number)=>[number,number]){
  for(let i=0;i<low.length;i++){
    const j=(i+1)%low.length,[col,kind]=paint(i),a=at(low[i],y),b=at(high[i],top),c=at(high[j],top),d=at(low[j],y)
    m.tri(a,b,c,col,kind,undefined,3.4);m.tri(a,c,d,col,kind,undefined,3.4)
  }
}
/** Tiled roof with eaves: a ridge over a plain house, a truncated hip over any other outline. */
function tiled(m:Builder,{ring,sides,y,look,seed}:Crown){
  const over=inset(ring,i=>sides[i]===PARTY?0:-.36)??ring,n=over.length,col=look.tiles
  cap(m,over,y+.02,0x8a7a68,0)
  let edge=0,best=0,area=0
  for(let i=0;i<n;i++){
    const a=over[i],b=over[(i+1)%n],l=dist(a,b)
    if(l>best){best=l;edge=i}
    area+=a.x*b.z-b.x*a.z
  }
  const a=over[edge],b=over[(edge+1)%n],ux=(b.x-a.x)/best,uz=(b.z-a.z)/best
  const uv=over.map(p=>[(p.x-a.x)*ux+(p.z-a.z)*uz,(p.z-a.z)*ux-(p.x-a.x)*uz])
  const low=Math.min(...uv.map(v=>v[0])),high=Math.max(...uv.map(v=>v[0])),w=Math.max(...uv.map(v=>v[1]))
  const pitch=look.family==='F15'?.72:look.family==='F13'?.6:.52
  // Corners which count, leaving out those on a straight side.
  const turns=uv.filter((p,i)=>{const q=uv[(i+1)%n],o=uv[(i+n-1)%n];return Math.abs((p[0]-o[0])*(q[1]-p[1])-(p[1]-o[1])*(q[0]-p[0]))>.12*Math.hypot(p[0]-o[0],p[1]-o[1])*Math.hypot(q[0]-p[0],q[1]-p[1])}).length
  if(w>1&&w<15&&turns<7&&Math.abs(area)*.5>.84*w*(high-low)){
    const gable=look.roof==='gable'&&turns===4,rise=Math.min(w*.5*pitch,4),v0=gable?0:Math.min(w*.42,(high-low)*.45)
    const ridge=(u:number):P=>[a.x+ux*u-uz*w*.5,y+rise,a.z+uz*u+ux*w*.5]
    const p=ridge(low+v0),q=ridge(high-v0),middle=(low+high)/2
    for(let j=0;j<n;j++){
      const k=(j+1)%n,c=at(over[j],y+.02),d=at(over[k],y+.02),r0=uv[j][0]<middle?p:q,r1=uv[k][0]<middle?p:q
      // The end of a gable is wall, not roof.
      const end=gable&&r0===r1&&Math.abs(uv[j][0]-uv[k][0])<.35*Math.abs(uv[j][1]-uv[k][1])
      const bare=sides[j]===PARTY||look.skin>=0&&kits[look.skin].name==='clay'
      m.tri(c,r0,d,end?bare?0x8d6d5a:colorScale(look.tint,.86):col,end?0:TILES,undefined,3.4)
      if(r0!==r1)m.tri(r0,r1,d,col,TILES,undefined,3.4)
      // A village house has a room under the roof, with a window in the gable.
      else if(end&&!bare&&look.deep&&rise>1.9){
        const l=Math.hypot(d[0]-c[0],d[2]-c[2]),ex=(d[0]-c[0])/l,ez=(d[2]-c[2])/l
        const pane=(w:number,h0:number,h1:number,out:number,color:number)=>{
          const g=(s:number,h:number):P=>[(c[0]+d[0])/2+ex*s+ez*out,y+h,(c[2]+d[2])/2+ez*s-ex*out]
          m.quad(g(-w,h0),g(-w,h1),g(w,h1),g(w,h0),color)
        }
        const tall=Math.min(1.15,rise*.42)
        pane(.56,rise*.2-.09,rise*.2+tall+.09,.02,0xe6e2d8);pane(.46,rise*.2,rise*.2+tall,.045,0x39434a)
      }
    }
    if(seed%3){
      // A brick chimney just off the ridge.
      const t=.25+.5*((seed>>3)%16)/16,x=p[0]+(q[0]-p[0])*t-uz*.7,z=p[2]+(q[2]-p[2])*t+ux*.7
      m.box(x,y+rise+.15,z,.62,1.5,.5,0x94705c,Math.atan2(uz,ux),0,false);m.box(x,y+rise+.93,z,.76,.1,.64,0xa8a297,Math.atan2(uz,ux),0,false)
    }
    return
  }
  for(const d of [4.2,3,2,1.2]){
    const top=inset(over,()=>d)
    if(!top)continue
    skirt(m,over,top,y+.02,y+d*pitch,()=>[col,TILES]);cap(m,top,y+d*pitch,col,TILES)
    return
  }
}
/** Window of a sheet as the face of a dormer. */
function dormers(m:Builder,{ring,sides,y,look,seed}:Crown,slope:number,rise:number){
  const name=look.family==='F8'?'terrace':'investor',cell=cells.find(c=>c.name===name)!,half=name==='terrace'?.86:.62,[lo,hi]=name==='terrace'?[.96,2.3]:[.92,2.35]
  const u0=(.5-half/cell.axis)/3,u1=(.5+half/cell.axis)/3,bay=axisOf(kits[look.skin])
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],l=dist(a,b)
    if(sides[i]===PARTY||sides[i]!==STREET&&name!=='terrace'||l<4)continue
    const n=Math.round(l/bay),ux=(b.x-a.x)/l,uz=(b.z-a.z)/l
    const p=(x:number,h:number,out:number):P=>[a.x+ux*x+uz*out,h,a.z+uz*x-ux*out]
    for(let k=n%2?0:.5;k<n;k+=2){
      const c=l*(k+.5)/n,w=half+.14,front=-.2,b0=y+.45,t=Math.min(y+rise-.12,b0+1.62),back=(h:number)=>-slope*(h-y)/rise
      const key=seed%31+Math.round(k)+i,uv:UV=[key+u0,1+lo/cell.storey/2,key+u1,1+hi/cell.storey/2]
      if(c-w<1.3||c+w>l-1.3)continue
      m.quad(p(c-w,b0,front),p(c-w,t,front),p(c+w,t,front),p(c+w,b0,front),0xe6e2d8)
      m.quad(p(c-half,b0+.1,front+.02),p(c-half,t-.1,front+.02),p(c+half,t-.1,front+.02),p(c+half,b0+.1,front+.02),0xf0eee8,kindOf(name),uv)
      for(const s of [-w,w])m.tri(p(c+s,b0,front),p(c+s,t,front),p(c+s,t,back(t)),0xc9c0b2)
      m.quad(p(c-w-.1,t,front+.12),p(c-w-.1,t+.06,back(t)-.1),p(c+w+.1,t+.06,back(t)-.1),p(c+w+.1,t,front+.12),colorScale(look.tiles,.8))
    }
  }
}
/** One slope of a gable which several stairwells share, with flats up to its edge. */
function shared(m:Builder,{ring,sides,y,story,look,seed,floors=8}:Crown){
  const [cx,cz,turn,half,rise]=look.ridge!,ux=Math.cos(turn),uz=Math.sin(turn)
  const along=(p:XZ)=>(p.x-cx)*ux+(p.z-cz)*uz,top=(p:XZ)=>y+Math.max(0,rise*(1-Math.abs(along(p))/half))
  const cut=(a:XZ,b:XZ)=>{const u=along(a),v=along(b),t=u/(u-v);return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}}
  for(const s of [-1,1]){
    const part=ring.flatMap((a,i)=>{const b=ring[(i+1)%ring.length],u=along(a)*s,v=along(b)*s;return [...(u>=0?[a]:[]),...(u*v<0?[cut(a,b)]:[])]})
    if(part.length<3)continue
    const idx=earcut(part.flatMap(p=>[p.x,p.z]))
    for(let j=0;j<idx.length;j+=3)m.tri(at(part[idx[j]],top(part[idx[j]])),at(part[idx[j+2]],top(part[idx[j+2]])),at(part[idx[j+1]],top(part[idx[j+1]])),look.tiles,TILES,undefined,3.4)
  }
  const beam=0xcdc6ba
  for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length],l=dist(p,q)
    if(l<.05)continue
    const open=sides[i]!==PARTY,[col,kind]=open?[look.tint,NOVI+look.skin]:[look.partyTint,NOVI+look.party]
    // The same lattice of windows as the wall below.
    const key=seed+i*337,u0=key%127+key%3/3,n=Math.max(1,Math.round(l/(open?axisOf(kits[look.skin]):3)))/3,v0=32*look.soot+floors*.5
    const steps=along(p)*along(q)<0?[p,cut(p,q),q]:[p,q],ox=(q.z-p.z)/l,oz=-(q.x-p.x)/l
    for(let j=1;j<steps.length;j++){
      const a=steps[j-1],b=steps[j],ha=top(a),hb=top(b),ua=u0+n*dist(p,a)/l,ub=u0+n*dist(p,b)/l
      // Cut along the slope: a rectangle below the lower end and a triangle over it.
      const low=Math.min(ha,hb),v=(h:number)=>v0+(h-y)/story*.5
      if(low>y+.02)m.quad(at(a,y),at(a,low),at(b,low),at(b,y),col,kind,[ua,v0,ub,v(low)])
      if(Math.abs(ha-hb)>.05){
        const peak=ha>hb?a:b,high=Math.max(ha,hb)
        m.wedge(at(a,low),at(peak,high),at(b,low),col,kind,[ua,v(low)],[ha>hb?ua:ub,v(high)],[ub,v(low)])
      }
      if(!open)continue
      const e=(r:XZ,h:number,d:number):P=>[r.x+ox*d,h,r.z+oz*d]
      m.quad(e(a,ha-.75,.34),e(a,ha+.28,.34),e(b,hb+.28,.34),e(b,hb-.75,.34),beam)
      m.quad(e(a,ha+.28,.34),e(a,ha+.28,-.2),e(b,hb+.28,-.2),e(b,hb+.28,.34),colorScale(beam,1.06))
      m.quad(e(a,ha-.75,0),e(a,ha-.75,.34),e(b,hb-.75,.34),e(b,hb-.75,0),colorScale(beam,.6))
      m.quad(e(b,hb-.1,-.2),e(b,hb+.28,-.2),e(a,ha+.28,-.2),e(a,ha-.1,-.2),colorScale(beam,.8))
    }
  }
}
/** The part of a house above its cornice. */
export function crown(m:Builder,c:Crown){
  const {ring,sides,y,story,look,seed}=c,open=(i:number)=>sides[i]!==PARTY
  if(look.roof==='hip'||look.roof==='gable'){tiled(m,c);return}
  if(look.ridge&&look.roof==='ridge'){shared(m,c);return}
  const party=(tint:number):[number,number]=>[tint,NOVI+look.party]
  if(look.roof==='mansard'){
    // Dunavski kej has brown shingles, the investors took clay tiles.
    const cover=look.family==='F8'?CONCRETE:TILES,slope=look.family==='F8'?.95:1.3,rise=story*.98,low=inset(ring,i=>open(i)?-.22:0)??ring,top=inset(low,i=>open(i)?slope+.22:0)
    if(top){
      cap(m,low,y+.02,0x8a7a68,0)
      skirt(m,low,top,y+.02,y+rise,i=>open(i)?[look.tiles,cover]:[0xa58a78,0])
      cap(m,top,y+rise,colorScale(look.tiles,.9),cover);dormers(m,c,slope,rise)
      return
    }
  }
  const setback=look.roof==='setback'?inset(ring,i=>open(i)?1.7:0):undefined
  cap(m,ring,y,[0xb1aba1,0xa9a49b,0x9aa1a5][seed%3],CONCRETE)
  if(!setback)return
  const high=Math.max(2.7,story),kind=kindOf(look.family==='F4'||look.family==='F9'?'banded':'white'),axis=look.family==='F4'||look.family==='F9'?3.6:2.2
  for(let i=0;i<setback.length;i++){
    const a=setback[i],b=setback[(i+1)%setback.length],l=dist(a,b),[col,k]=open(i)?[l<2?look.tint:0xe4e0d6,l<2?0:kind]:party(look.partyTint)
    const n=Math.max(1,Math.round(l/axis))/3,u=(seed+i*7)%97
    m.quad(at(a,y),at(a,y+high),at(b,y+high),at(b,y),col,k,[u,1,u+n,1.5])
  }
  // The slab of the added floor stands proud of its walls.
  const lip=inset(setback,i=>open(i)?-.35:0)??setback
  skirt(m,lip,lip,y+high-.02,y+high+.2,()=>[0xcfcac0,0]);cap(m,lip,y+high+.2,0xa9a49b,CONCRETE);cap(m,lip,y+high-.02,0x9b968c,0)
}
