import earcut from 'earcut'
import plan from './plan.json'
import {designs,type Design,type Rail,type Strip} from './designs'
import {face} from './facades'
import {chimney} from './scenery'
import {shopPoint,type ShopFace} from '../frontage-trim'
import {inRing,random,type RawBuilding} from '../geo'
import {UP,colorScale,type Builder,type P} from '../mesh'

// The new quarter by the Sava and K-District, built from the surveyed parts
// with their own numbers of floors. The street level stays with the common
// builder, which knows the shops and doors, and the storeys above it come from
// here. Everything joins the shell of the map tile: no mesh of its own.
export const GROUND=5
const PLANT=624079750
interface Mass {floors:number;ring:number[]}
const masses=new Map(Object.entries(plan.masses as unknown as Record<string,[number,number[]][]>)
  .map(([id,list])=>[+id,list.map(([floors,ring]):Mass=>({floors,ring}))] as const))
/** Low links and shop pavilions round the towers, which the map gives tiled roofs. */
const halls=new Map([[-8473298,6.4],[1030679142,5.6],[585508423,5],[609544182,6.4],[954723109,4.6],[1236345072,5.2],[1236345070,4.6],[1238949161,4.6],[1238949162,4.6],
  [1236342546,6],[1507560694,6.8],[1507560696,4.2],[1507560697,4.2]])
export const isTower=(id:number)=>masses.has(id)
const design=(id:number,i:number):Design=>{const d=designs[id];return Array.isArray(d)?d[i]:d}
export const heightOf=(d:Design,floors:number)=>GROUND+(floors-1)*d.story

/** The street level of a tower or hall for the common builder. */
export function streetLevel(b:RawBuilding):RawBuilding{
  const hall=halls.get(b[0])
  if(!hall&&!isTower(b[0]))return b
  const copy=[...b] as RawBuilding
  copy[1]=1;copy[2]=(hall??GROUND)*10;copy[3]=hall?8:design(b[0],0).street??8;copy[4]=b[4]&~5;copy[8]=copy[3]===8?'#aab4bb':'#b3aea4'
  return copy
}
/** Heights in metres and outlines for the distant skyline. */
export function silhouette(id:number):[number,number[]][]|undefined{
  const list=masses.get(id)?.map((m,i):[number,number[]]=>[heightOf(design(id,i),m.floors),m.ring])
  if(id===PLANT)list?.push([chimney.h,Array.from({length:6},(_,i)=>[chimney.x+Math.cos(i*Math.PI/3)*chimney.r*.8,chimney.z+Math.sin(i*Math.PI/3)*chimney.r*.8]).flat()])
  return list
}

type Pt=[number,number]
const points=(ring:number[]):Pt[]=>ring.flatMap((v,i)=>i%2?[]:[[v,ring[i+1]] as Pt])
/** Moves every side of an outline by d, outwards when positive. */
export function offset(ring:number[],d:number):number[]{
  const p=points(ring),out:number[]=[]
  p.forEach((b,i)=>{
    const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length]
    const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,m=Math.hypot(c[0]-b[0],c[1]-b[1])||1
    const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l,mx=(c[1]-b[1])/m,mz=-(c[0]-b[0])/m
    const k=d/Math.max(.35,1+nx*mx+nz*mz)
    out.push(b[0]+(nx+mx)*k,b[1]+(nz+mz)*k)
  })
  return out
}
const area=(ring:number[])=>points(ring).reduce((s,[x,z],i,p)=>{const [u,v]=p[(i+1)%p.length];return s+(x*v-u*z)/2},0)
function edges(ring:number[]):ShopFace[]{
  const p=points(ring)
  return p.map(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length],len=Math.hypot(u-x,v-z)||1e-6
    return {x,z,u:(u-x)/len,v:(v-z)/len,len,angle:Math.atan2(v-z,u-x)}
  })
}
function lid(m:Builder,ring:number[],y:number,color:number,kind=0,scale=1){
  const t=earcut(ring),p=(i:number):P=>[ring[i*2],y,ring[i*2+1]]
  for(let i=0;i<t.length;i+=3)m.tri(p(t[i]),p(t[i+2]),p(t[i+1]),color,kind,UP,scale)
}
/** An edge of slab along a front: its face, and the two sides seen past it. */
function strip(m:Builder,s:ShopFace,a:number,b:number,y:number,h:number,out:number,color:number,back=0,fine=m){
  const p=(x:number,v:number,d:number)=>shopPoint(s,x,v,d)
  m.quad(p(a,y,out),p(a,y+h,out),p(b,y+h,out),p(b,y,out),color)
  fine.quad(p(a,y,back),p(a,y,out),p(b,y,out),p(b,y,back),colorScale(color,.62))
  fine.quad(p(a,y+h,out),p(a,y+h,back),p(b,y+h,back),p(b,y+h,out),color)
}
const rails:Record<Rail,[color:number,kind:number]>={glass:[0x7f949d,65],bars:[0x3a3836,0],solid:[0x494541,0]}
/** One balcony: slab edge, soffit and railing on three sides. Far away only
 * the slab edge and a dark railing count, so the rest joins the details. */
function balcony(m:Builder,fine:Builder,s:ShopFace,a:number,b:number,y:number,depth:number,color:number,rail:Rail,round=false,t=.17){
  const [tone,kind]=rails[rail],n=round?5:3,back=.02,far=rail==='glass'?fine:m,H=1.02
  const plan=(i:number):[number,number]=>{
    if(!round)return ([[a,back],[a,depth],[b,depth],[b,back]] as const)[i] as [number,number]
    const w=i*Math.PI/n
    return [(a+b)/2-(b-a)/2*Math.cos(w),back+depth*1.15*Math.sin(w)]
  }
  for(let i=0;i<n;i++){
    const [u,d]=plan(i),[v,e]=plan(i+1),p=(x:number,h:number,o:number)=>shopPoint(s,x,h,o)
    const front=round||i===1
    ;(front?m:fine).quad(p(u,y-t,d),p(u,y,d),p(v,y,e),p(v,y-t,e),color)
    ;(front?far:fine).quad(p(u,y+.04,d),p(u,y+H,d),p(v,y+H,e),p(v,y+.04,e),tone,kind)
    if(round&&i)fine.tri(p(a,y-t,back),p(u,y-t,d),p(v,y-t,e),colorScale(color,.7),0,UP)
  }
  if(!round)fine.quad(shopPoint(s,a,y-t,back),shopPoint(s,a,y-t,depth),shopPoint(s,b,y-t,depth),shopPoint(s,b,y-t,back),colorScale(color,.7))
}
/** Upright member with four faces. */
function post(m:Builder,x:number,z:number,y:number,h:number,size:number,color:number,angle:number){
  m.box(x,y+h/2,z,size,h,size,color,angle,0,false)
}
interface Placed extends Strip {a:number;b:number}
/** Repeats a row of strips until it fills a front of length l. */
export function row(strips:Strip[],l:number):Placed[]{
  const width=(q:Strip)=>q.bays*q.width,total=strips.reduce((t,q)=>t+width(q),0),out:Placed[]=[]
  const reps=Math.round(l/total)
  if(!reps){
    // Too short for the whole row: take strips from its start.
    let used=0
    const some:Strip[]=[]
    for(const q of strips){
      const left=l-used
      if(left<q.width*.6)break
      const bays=Math.min(q.bays,Math.max(1,Math.round(left/q.width)))
      some.push({...q,bays});used+=bays*q.width
    }
    if(!some.length)some.push({...strips[0],face:'wall',bays:1,balcony:undefined})
    strips=some
  }
  const list=Array.from({length:Math.max(1,reps)},()=>strips).flat(),scale=l/list.reduce((t,q)=>t+width(q),0)
  let at=0
  for(const q of list){const b=at+width(q)*scale;out.push({...q,a:at,b});at=b}
  return out
}

function front(m:Builder,fine:Builder,s:ShopFace,strips:Placed[],y:number,story:number,count:number,from:number,key:number,dark?:{at:[number,number][];color:number}){
  const height=count*story
  let bay=key%89
  for(const q of strips){
    const out=q.out??0,p=(x:number,v:number,d=out)=>shopPoint(s,x,v,d)
    const wall=(a:number,b:number,color:number)=>{
      const lo=y+a*story,hi=y+b*story
      if(q.face==='wall')m.quad(p(q.a,lo),p(q.a,hi),p(q.b,hi),p(q.b,lo),color,15,[q.a/6,lo/6,q.b/6,hi/6])
      else m.quad(p(q.a,lo),p(q.a,hi),p(q.b,hi),p(q.b,lo),color,face(q.face),[bay,(from+a)/2,bay+q.bays,(from+b)/2])
    }
    if(dark&&q.face==='punch'){
      let at=0
      for(const [f,t] of dark.at){
        const a=Math.max(at,f<0?count+f:f-from),b=Math.min(count,t<=0?count+t:t-from)
        if(b<=a)continue
        if(a>at)wall(at,a,q.color)
        wall(a,b,dark.color);at=b
      }
      if(at<count)wall(at,count,q.color)
    }else wall(0,count,q.color)
    if(out){
      const side=colorScale(q.face==='wall'||q.face==='punch'?q.color:0x6a7278,.86)
      for(const x of [q.a,q.b])m.quad(p(x,y,0),p(x,y+height,0),p(x,y+height),p(x,y),side,0)
      m.quad(p(q.a,y+height,out),p(q.a,y+height,0),p(q.b,y+height,0),p(q.b,y+height,out),side)
    }
    if(q.balcony){
      const w=q.b-q.a,margin=q.round?0:Math.min(.16,w*.05)
      for(let i=0;i<count;i++)balcony(m,fine,s,q.a+margin,q.b-margin,y+i*story+.02,1.5,q.color,q.balcony,q.round)
    }
    bay+=q.bays
  }
}
/** Terraces of the white towers. No two neighbouring floors line up. */
function decks(m:Builder,fine:Builder,s:ShopFace,d:NonNullable<Design['decks']>,y:number,story:number,count:number,key:number,skip:Placed[]){
  if(s.len<12)return
  for(let i=1;i<count;i++){
    const rng=random(key*31+(i%6)*977)
    for(let at=rng()*d.gap-1.2;at<s.len-3;){
      const l=d.length[0]+rng()*(d.length[1]-d.length[0]),a=Math.max(-.6,at),b=Math.min(s.len+.6,at+l)
      at+=l+d.gap*(.55+.9*rng())
      if(b-a<2.4||skip.some(q=>q.out&&a<q.b+.3&&b>q.a-.3))continue
      balcony(m,fine,s,a,b,y+i*story+.03,d.depth[0]+rng()*(d.depth[1]-d.depth[0]),d.color,d.rail,false,.34)
    }
  }
}
function tower(m:Builder,fine:Builder,{floors,ring}:Mass,d:Design,ground:number,key:number){
  const all=floors-1,upper=d.top&&all>4?d.top.floors:0,count=all-upper,y=ground+GROUND,roof=y+count*d.story,end=y+all*d.story
  const base=d.base&&count>d.base.floors+1?d.base.floors:0,sides=edges(ring)
  for(const [i,s] of sides.entries()){
    if(s.len<.35)continue
    const strips=(list:Strip[])=>s.len<1.9?[{...list[0],face:'wall' as const,balcony:undefined,out:0,a:0,b:s.len}]:row(list,s.len)
    const seed=key+i*337,main=strips(s.len<13&&d.side?d.side:d.main)
    if(base)front(m,fine,s,strips(d.base!.main),y,d.story,base,1,seed)
    front(m,fine,s,main,y+base*d.story,d.story,count-base,base,seed,d.dark)
    if(d.decks)decks(m,fine,s,d.decks,y,d.story,count+(upper?1:0),seed,main)
    if(d.ribs&&s.len>3)for(const q of main)if(q.face!=='door')for(let j=0;j<=q.bays;j++){
      const x=q.a+(q.b-q.a)*j/q.bays,a=Math.max(0,x-d.ribs.width/2),b=Math.min(s.len,x+d.ribs.width/2),o=d.ribs.out
      const p=(u:number,v:number,w:number)=>shopPoint(s,u,v,w)
      m.quad(p(a,y,o),p(a,roof,o),p(b,roof,o),p(b,y,o),d.ribs.color)
      for(const u of [a,b])m.quad(p(u,y,0),p(u,roof,0),p(u,roof,o),p(u,y,o),colorScale(d.ribs.color,.8))
    }
  }
  if(base){
    const out=offset(ring,1.15)
    for(const s of edges(out))strip(m,s,0,s.len,y+base*d.story-.45,.9,0,d.base!.cornice,-1.3)
  }
  if(d.plates){
    const {out,height,every,color}=d.plates,edge=offset(ring,out)
    for(let i=every;i<=count;i+=every)for(const s of edges(edge))if(s.len>.3)strip(m,s,0,s.len,y+i*d.story-height*.5,height,0,color,-out-.05,fine)
  }
  // Terrace or roof, with its upstand.
  lid(m,ring,roof,upper?0x9a958c:0x8f8d88,29,3.6)
  const color=d.crown?.color??d.plates?.color??(d.main.find(q=>q.face==='wall')??d.main[0]).color,lip=.95
  for(const s of sides)if(s.len>.3){
    const p=(x:number,v:number)=>shopPoint(s,x,v,.03)
    if(d.top)m.quad(p(0,roof),p(0,roof+lip),p(s.len,roof+lip),p(s.len,roof),rails.glass[0],65)
    else m.quad(p(0,roof-.1),p(0,roof+lip),p(s.len,roof+lip),p(s.len,roof-.1),color)
  }
  let cap=ring
  if(upper&&d.top){
    const back=offset(ring,-d.top.inset)
    // A narrow or notched outline can turn inside out. Keep the walls then.
    cap=area(back)>area(ring)*.35?back:ring
    for(const [i,s] of edges(cap).entries())if(s.len>.3)
      front(m,fine,s,[{face:s.len<1.2?'wall':d.top.face,bays:Math.max(1,Math.round(s.len/3)),width:3,color:d.top.color,a:0,b:s.len}],roof,d.story,upper,all-upper,key+i*51)
    const lip=offset(cap,.7)
    for(const s of edges(lip))if(s.len>.3)strip(m,s,0,s.len,end,.28,0,d.top.plate,-.8)
    lid(m,lip,end+.28,0x85837e,29,3.6)
  }
  if(d.crown){
    const {height,every,size,color}=d.crown,line=offset(ring,-size/2+.05),h=height+(upper?0:.2)
    for(const s of edges(line)){
      if(s.len<2.5)continue
      const n=Math.max(1,Math.round(s.len/every))
      for(let j=0;j<n;j++)post(m,s.x+s.u*s.len*j/n,s.z+s.v*s.len*j/n,roof,h-size*.5,size*.8,color,s.angle)
      const p=shopPoint(s,s.len/2,roof+h-size/2,0)
      m.box(...p,s.len+size,size,size,color,s.angle,0)
    }
  }
  plant(m,cap,end+(upper?.28:0),key)
}
/** Lift housing and air handling on the roof. */
function plant(m:Builder,ring:number[],y:number,key:number){
  const p=points(ring),x=p.reduce((n,q)=>n+q[0],0)/p.length,z=p.reduce((n,q)=>n+q[1],0)/p.length
  const long=edges(ring).reduce((a,b)=>b.len>a.len?b:a),rng=random(key)
  for(const [at,w,h,l] of [[-5.5,4.2,2.7,6],[3.5,3,1.5,4.4],[8,2.2,1.2,2.6]]){
    const u=x+long.u*at,v=z+long.v*at,t=rng()*2-1,a=u-long.v*t,b=v+long.u*t
    const corners=[[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2]].every(([r,o])=>inRing(a+long.u*r-long.v*o,b+long.v*r+long.u*o,ring))
    if(corners)m.box(a,y+h/2-.05,b,l,h,w,h>2?0xb5b2ab:0x90959a,long.angle,0,false)
  }
}
/** The storeys above the street, and the white portal line over the shops. */
export function raise(m:Builder,fine:Builder,id:number,ground:number,outline:number[]){
  const list=masses.get(id),hall=halls.get(id)
  if(!list&&!hall)return
  const line=list?design(id,0).fascia:0xe4e3df,y=ground+(hall??GROUND)
  if(line)for(const s of edges(outline))if(s.len>2.2)strip(m,s,-.02,s.len+.02,y-.62,.95,.36,line)
  list?.forEach((mass,i)=>tower(m,fine,mass,design(id,i),ground,Math.abs(id)%9973+i*613))
}
