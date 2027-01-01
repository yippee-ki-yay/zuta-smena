import earcut from 'earcut'
import {hasApartmentDetails,type ApartmentFace} from './apartment-details'
import {lobby,moulding,streetWindows} from './frontage-trim'
import type {Market} from './market-interior'
import {automaticEntrance,canopy,cutFront,displayDepth,insetDepth,shopSteps,signProjection,type Opening,recess,shopFrame,shopInterior,shopLight,shopPoint as pt,type ShopLight,type ShopFace as Face,type Bay} from './shop-display'
import {frontagePlan} from './entrances'
import {foundation,threshold} from './foundation'
import {paintBoard,frontage,postal} from './shopfronts'
import {type Builder, TileBuilder, colorScale, UP, type P, type UV} from './mesh'
import {Heights, random, decode, rings, clamp, CURB, type RawBuilding, type XZ} from './geo'
import {addresses, livery} from './addresses'
import {streetLevel} from './landmarks/ground-plans'
import {recessDriveway} from './landmarks/setbacks'
import type {Collider} from './physics'
import {span} from './passages'
import {cladding,NOVI} from './novi/families'
import {noviDetails} from './novi/facade-details'
import {lookOf} from './quarters/looks'
import {kits} from './quarters/families'
import {quarterAt} from './quarters/rings'
import {PARTY,Plots,rounded,STREET} from './quarters/plots'
import {baysOf,cornerBalconies,quarterDetails} from './quarters/details'
import {crown} from './quarters/roofs'
import {garden} from './quarters/fences'
import {power} from './gray/power'
import {scenery,stationTile} from './waterfront/scenery'
import {raise,streetLevel as podium} from './waterfront/towers'

// Where the Terazije cut-and-cover tunnel crosses a building outline, keep
// both street-level wings and leave an opening the full width of the bore.
// The deck over the service lane of Dvadeset sedmog marta rests on the
// wings either side, so nothing of it reaches the ground.
const bridgeBases=new Map([[393068153,6.2],[393169132,5.8],[1271095461,5.8],[38539628,4.1],[1219373106,3.8],[span,4.05]])
function opening(a:XZ,b:XZ,id:number){
  if(id===span)return []
  const lateral=(p:XZ)=>p.x>0?(p.z+488.1+(p.x-160)*.192)*.982:(p.z+462.8+(p.x+34)*.079)*.997
  const start=lateral(a),end=lateral(b),d=end-start
  if(Math.abs(d)<.0001)return Math.abs(start)>8.3?[[0,1]]:[]
  const u=clamp((-8.3-start)/d),v=clamp((8.3-start)/d)
  return [[0,Math.min(u,v)],[Math.max(u,v),1]].filter(([a,b])=>b-a>.001)
}
const names:Record<string,number>={gray:0xc7cbd0,grey:0xc7cbd0,beige:0xfce7cc,red:0xdd9a88,white:0xffffff,yellow:0xffe7aa,brown:0xdcb592,green:0xb5d5bd,orange:0xe9aa78,blue:0xb4cde7,pink:0xefcaca}
const baseColors=[0xfff8eb,0xf9e0b3,0xe7bfb5,0xe6decd,0xe0d0b4,0xc4c0b8,0xc4846e,0xe5e0d1,0x8babc0,0xdedbce,0xf6f3ea,0xe8d8bd,0xbcbeb9,0xdfd9c9,0xffefdb]
const tints=[0xfaf8f2,0xf3f2f1,0xffead8,0xffe7c7,0xfff1eb,0xebeef0,0xeee4db,0xe6eee9,0xf8f5eb,0xdce3e7,0xf0eeee,0xfffcfb,0xefdbcd]
const concrete=[0xb1aba1,0xbfb5af,0x9aa1a5,0x91969a,0xc2bab0,0xc7c5ba]
const tiled=[0xc9734c,0xa65034,0x99523e,0xde9564,0xce7047]
class SignSheet {
  canvas:OffscreenCanvas
  ctx:OffscreenCanvasRenderingContext2D
  used=0
  private plates=new Map<string,UV>()
  private slot=0
  plate(label:string):UV{
    const seen=this.plates.get(label)
    if(seen)return seen
    const index=this.plates.size%4
    if(!index)this.slot=this.used++
    const x=this.slot%4*256+index*64,y=(this.slot>>2)*56,h=this.canvas.height
    const c=this.ctx
    c.save()
    c.fillStyle='#12366b'
    c.fillRect(x,y,64,56)
    c.fillStyle='#ecf5fb'
    c.fillRect(x+4,y+4,56,48)
    c.fillStyle='#113d78'
    c.fillRect(x+6,y+6,52,44)
    c.fillStyle='#f5f9ff'
    c.font='bold '+(label.length>3?27:label.length>2?29:36)+'px Arial,sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillText(label,x+32,y+30,45)
    for(const dx of [9,53])for(const dy of [9,45])c.fillRect(x+dx,y+dy,2,2)
    c.restore()
    const uv:UV=[(x+2)/1024,1-(y+54)/h,(x+62)/1024,1-(y+2)/h]
    this.plates.set(label,uv)
    return uv
  }
  constructor(public rows:number){
    this.canvas=new OffscreenCanvas(1024,rows*56)
    this.ctx=this.canvas.getContext('2d')!
  }
  /** The finished sheet, at half the size for a phone. */
  picture(compact:boolean){
    const {canvas}=this
    if(!compact)return canvas.transferToImageBitmap()
    const small=new OffscreenCanvas(canvas.width/2,canvas.height/2),c=small.getContext('2d')!
    c.imageSmoothingQuality='high'
    c.drawImage(canvas,0,0,small.width,small.height)
    canvas.width=canvas.height=1
    return small.transferToImageBitmap()
  }
  write(label:string,cat:number,aspect=5):UV{
    const [bg,fg,txt]=livery(label,cat)
    const id=this.used++,x=id%4*256,y=(id>>2)*56
    paintBoard(this.ctx,x,y,txt,cat,bg,fg,aspect)
    const h=this.canvas.height
    return [(x+3)/1024,1-(y+53)/h,(x+253)/1024,1-(y+3)/h]
  }
}
function colorFrom(s:string|undefined,fallback:number){
  if(!s)return fallback
  if(s.startsWith('#')&&s.length===7)return Number.parseInt(s.slice(1),16)||fallback
  return names[s.toLowerCase()]||fallback
}
function trim(m:Builder,s:Face,from:number,to:number,y:number,h:number,ext:number,col:number,deep=.05){
  const c=pt(s,(from+to)/2,y,ext*.5-deep*.5)
  m.box(c[0],y,c[2],to-from,h,ext+deep,col,s.angle)
}
// The uphill end of Gvožđara 1870 exposes the basement of the pub. Step
// the masonry along the grade so the window sills stay clear of the paving.
function gvozdara(m:Builder,s:Face,l:number,floor:number,land:Heights){
  const n=Math.max(1,Math.round(l/3.62)),bay=l/n
  const lip=0xae9c82
  trim(m,s,0,l,floor-.07,.2,.183,lip)
  for(let j=0;j<n;j++){
    const x=bay*j,mid=x+bay/2
    const sample=(u:number)=>{const [a,,z]=pt(s,u,0,.25);return land.at(a,z)+CURB}
    const h=Math.max(sample(x),sample(x+bay))
    if(h>floor-.21)continue
    for(let y=floor-.29;y>h-.25;y-=.51)trim(m,s,x,x+bay-.036,y,.452,.068,0x9c8f7f)
    if(h>floor-1.39)continue
    trim(m,s,mid-1.06,mid+1.06,floor-.97,1.14,.113,0x544f49)
    trim(m,s,mid-.92,mid+.92,floor-1,.88,.13,0x273137)
    for(let i=-3;i<=3;i++)trim(m,s,mid+i*.25-.023,mid+i*.25+.023,floor-1,.93,.172,0x525657)
    trim(m,s,mid-1.15,mid+1.15,floor-.39,.15,.205,lip)
    trim(m,s,mid-1.15,mid+1.15,floor-1.49,.134,.209,lip)
  }
}
function balcony(m:Builder,s:Face,at:number,y:number,w:number,col:number,style:number){
  const from=at-w/2,to=at+w/2
  trim(m,s,from,to,y,.165,1.01,col)
  const frame=style===10?0x445b65:0x484540
  if(style===5||style===6||style===10){
    m.quad(pt(s,from,y,1),pt(s,from,y+.76,1),pt(s,to,y+.76,1),pt(s,to,y,1),style===10?0x65828d:colorScale(col,.83),0,undefined,.65)
  }else{
    for(let i=from;i<to;i+=.28)m.tube(pt(s,i,y,1),pt(s,i,y+.85,1),.021,frame,3)
  }
  m.tube(pt(s,from,y+.88,1),pt(s,to,y+.88,1),.039,frame,4)
  for(const v of [from,to])m.quad(pt(s,v,y,.02),pt(s,v,y+.8,.02),pt(s,v,y+.8,1),pt(s,v,y,1),colorScale(col,.76))
}
type StreetFace={shell:Builder;m:Builder;s:Face;loops:XZ[][];openings:Opening[];retail:boolean;sheet:SignSheet;
  land:Heights;seed:number;style:number;floors:number;stone:number;ceiling:number}
function doorway(front:StreetFace,door:ReturnType<typeof frontagePlan>['doors'][number]){
  const {shell,m,s,loops,openings,retail,sheet,land,seed,style,floors,stone,ceiling}=front
  const {at,evidence,label,plateOnly}=door
  // Face orientation is reversed when the observer looks in from the street.
  const panel=(l:number,r:number,b:number,t:number,out:number,col:number,k=0,uv?:UV,ao=1)=>
    m.quad(pt(s,l,b,out),pt(s,l,t,out),pt(s,r,t,out),pt(s,r,b,out),col,k,uv,ao)
  const plate=(x:number,y:number,ext:number)=>{
    const uv=sheet.plate(label)
    const wide=label.length>3?.169:.139
    panel(x-wide,x+wide,y-.115,y+.115,ext,0xffffff,31,[uv[2],uv[1],uv[0],uv[3]])
  }
  if(plateOnly){
    if(label)plate(at,threshold(land,s,at,at,0)+1.71,.155)
    return
  }
  const roll=seed%11
  const variant=style<4?[0,0,1,2,1,0,2,0,1,0,3][roll]:
    style===8||style===10?(roll===3?5:7):
    floors<3?[6,2,6,3,5,4,6,1,3,6,2][roll]:[4,5,7,5,4,6,5,4,5,4,7][roll]
  const old=variant<2,multi=floors>=3
  const inset=retail||evidence===2
  const bottom=threshold(land,s,at-.7,at+.7,inset?.67:0)
  const h=Math.min(ceiling-bottom-.135,old?2.78:multi?2.43:2.19)
  if(h<1.86)return
  const half=Math.min(h*(old?.249:multi?.238:.218),Math.min(at,s.len-at)-.14)
  const l=at-half,r=at+half,t=bottom+h
  const edge=colorScale(stone,.79),shadow=colorScale(stone,.43)
  const outer=Math.min(.83,at-.05,s.len-at-.05),out=old?.143:.104
  const depth=inset?insetDepth(s,l,r,loops,.67):0
  if(depth){
    openings.push({left:l,right:r,bottom,lintel:t,depth})
    lobby(shell,m,s,l,r,bottom+.04,t,depth,variant,stone,ceiling)
    const x=at+(at>s.len*.5?-1:1)*(half+.281)
    if(x>.185&&x<s.len-.185){
      if(label){
        moulding(m,s,x-.18,x+.18,bottom+1.764,bottom+2.016,0,.086,0x383d42)
        plate(x,bottom+1.89,.09)
      }
      moulding(m,s,x-.087,x+.087,bottom+1.128,bottom+1.506,0,.074,0x252827)
      panel(x-.069,x+.069,bottom+1.15,bottom+1.469,.077,0xaea99c,65)
      panel(x-.054,x+.054,bottom+1.361,bottom+1.435,.08,0x182831)
      for(let i=0;i<3;i++)panel(x-.044,x+.044,bottom+1.19+i*.052,bottom+1.21+i*.052,.081,0x444747)
    }else if(label)plate(at,t-.19,-depth+.024)
    return
  }
  // Recess the texture between real, shadowed jambs. All trim stays in a
  // single batch, including the threshold, return, lintel and number.
  panel(at-outer,at+outer,bottom-.095,t+.133,.026,edge,0,undefined,.62)
  panel(l,r,bottom+.06,t,.044,0xffffff,56+variant,[.991,.008,.009,.993],.78)
  for(const [x,sign] of [[l,-1],[r,1]]){
    m.quad(pt(s,x,bottom+.04,.044),pt(s,x,t,.044),pt(s,x,t,out),pt(s,x,bottom+.04,out),shadow)
    panel(x+Math.min(0,sign)*.098,x+Math.max(sign,0)*.098,bottom,t,out,stone,0,undefined,.62)
  }
  panel(l-.099,r+.099,t,t+.117,out,stone)
  panel(l-.101,r+.101,bottom-.095,bottom+.071,.247,edge,0,undefined,.46)
  m.quad(pt(s,l-.101,bottom+.071,.247),pt(s,l-.101,bottom+.071,.034),pt(s,r+.101,bottom+.071,.034),pt(s,r+.101,bottom+.071,.247),stone)
  const plateX=at+(at>s.len*.5?-1:1)*(half+.291)
  if(label){
    if(plateX<.205||plateX>s.len-.205||s.len<2.25)plate(at,t-.2,.064)
    else plate(plateX,bottom+1.92,.065)
  }
  if(evidence===2||multi&&seed%4===2){
    const x=plateX
    if(x>.23&&x<s.len-.23){
      panel(x-.081,x+.081,bottom+1.18,bottom+1.55,.071,0x343534)
      panel(x-.053,x+.053,bottom+1.23,bottom+1.39,.08,0xa3a3a0)
      panel(x-.06,x+.06,bottom+1.43,bottom+1.46,.08,0x56585a)
    }
    const width=Math.min(outer,.808)
    if(multi){
      const depth=old?.24:seed%3?.65:.39
      trim(m,s,at-width,at+width,t+.115,.1,depth,stone)
      panel(at-width,at+width,t+.103,t+.146,depth+.013,old?edge:0x343c40)
    }
  }
}
function display(shell:Builder,m:Builder,s:Face,b:Bay,sheet:SignSheet,market?:Market){
  const {left:l,right:r,bottom,top,category:k,name:nm,code,seed,lintel}=b
  const wide=r-l,signH=top-lintel,base=bottom+.04
  const name=sheet.write(nm,k,wide/signH)
  const [bg]=livery(nm,k)
  const col=Number.parseInt(bg.slice(1),16)
  const metal=code===43||code===38?0x9a7950:k===1||k===8?0xbbc2c1:0x3e4140
  if(b.depth)shopInterior(shell,m,s,b,metal,b.postal?{board:name,number:i=>sheet.plate(i)}:undefined,market)
  else{
    const unit=seed%113
    m.quad(pt(s,l,base,.046),pt(s,l,lintel,.046),pt(s,r,lintel,.046),pt(s,r,base,.046),0xffffff,code,[unit+.992,.019,unit+.008,code>=32?.985:.735],.83)
  }
  m.quad(pt(s,l,lintel,signProjection),pt(s,l,top,signProjection),pt(s,r,top,signProjection),pt(s,r,lintel,signProjection),0xffffff,31,[name[2],name[1],name[0],name[3]])
  shopFrame(m,s,b,col,metal)
  const cross=k===1&&/apoteka|benu|pharmacy/i.test(nm)
  if(!cross&&seed%4===0&&wide>3.4&&code!==46&&(b.postal||code!==32)&&code!==38){
    // Suspended, two-sided shop blade facing approaching traffic.
    const depth=1.19,dy=Math.min(signH-.097,clamp(wide/9,.36,.51)),v=seed%8?l+.145:r-.145
    const b=top-.05-dy
    const a=pt(s,v,b+dy*.5,.78)
    m.box(...a,.12,dy+.064,depth+.063,metal,s.angle)
    m.tube(pt(s,v,b+dy*.72,.025),pt(s,v,b+dy*.72,.55),.045,metal,5)
    for(const side of [-1,1]){
      const x=v+side*.062,z=.78-side*depth/2,w=.78+side*depth/2
      m.quad(pt(s,x,b,z),pt(s,x,b+dy,z),pt(s,x,b+dy,w),pt(s,x,b,w),0xffffff,31,name)
    }
  }
  if((k===2||k===5||k===7||k===0)&&wide>3){
    const c=seed%3===0?(k===5||k===0?0x883229:0x1a3a36):col
    canopy(m,s,b,c)
  }
  if(cross){
    // A narrow dark casing seen head-on. Only its two traffic-facing
    // surfaces light up, leaving the lettering on the fascia readable.
    const y=Math.max(top-.45,bottom+2.37),x=l+.033
    m.tube(pt(s,x,y,.07),pt(s,x,y,.58),.032,0x474a48,5)
    const arm=(off:number,h:number,w:number)=>{
      const center=.643+off
      m.box(...pt(s,x,y,center),.078,h,w,0x173a32,s.angle)
      for(const u of [x-.041,x+.041]){
        const a=center-w/2+.008,b=center+w/2-.008,lo=y-h/2+.009,hi=y+h/2-.009
        m.quad(pt(s,u,lo,a),pt(s,u,hi,a),pt(s,u,hi,b),pt(s,u,lo,b),0x04a344,66)
      }
    }
    arm(0,.639,.203)
    for(const offset of [-.21,.21])arm(offset,.204,.217)
  }
}
function addRoof(m:Builder,points:P[],holes:number[],y:number,pitched:boolean,col:number,flatCol:number,seed:number){
  const h=holes[0]||points.length
  if(h<3)return
  const plane=points.flatMap(p=>[p[0],p[2]])
  const idx=earcut(plane,holes)
  for(let j=0;j<idx.length;j+=3)m.tri(points[idx[j]],points[idx[j+2]],points[idx[j+1]],pitched?0xf4e1cd:flatCol,pitched?28:29,UP,3.6)
  if(h>26||holes.length||!pitched)return
  let edge=0,best=0,area=0
  for(let i=0;i<h;i++){
    const a=points[i],b=points[(i+1)%h],l=Math.hypot(b[0]-a[0],b[2]-a[2])
    if(l>best){best=l;edge=i}
    area+=a[0]*b[2]-b[0]*a[2]
  }
  if(best<.3)return
  const a=points[edge],b=points[(edge+1)%h],ux=(b[0]-a[0])/best,uz=(b[2]-a[2])/best
  const uv=points.map(p=>[(p[0]-a[0])*ux+(p[2]-a[2])*uz,(p[2]-a[2])*ux-(p[0]-a[0])*uz])
  const low=Math.min(...uv.map(v=>v[0])), high=Math.max(...uv.map(v=>v[0])),w=Math.max(...uv.map(v=>v[1]))
  if(w<1||Math.abs(area)*.5<.66*w*(high-low))return
  const v=w*.5,rise=clamp(w*.28,1.25,3.3),v0=Math.min(w*.38,(high-low)*.45)
  const ridge=(u:number):P=>[a[0]+ux*u-uz*v,y+rise,a[2]+uz*u+ux*v]
  const p=ridge(low+v0),q=ridge(high-v0)
  for(let j=0;j<h;j++){
    const k=(j+1)%h,c=points[j],d=points[k]
    const u=uv[j][0],v=uv[k][0],t=(low+high)*.5
    const r0=u<t?p:q,r1=v<t?p:q
    m.tri(c,r0,d,col,28,undefined,3.4)
    if(r0!==r1)m.tri(r0,r1,d,col,28,undefined,3.4)
  }
  if(seed%5===0)m.box(p[0],p[1],p[2],.55,1.48,.67,0x987456)
}
// Heights which the map compiler derived from the number of floors.
const derived=(floors:number,style:number,ht:number)=>{
  const h=floors*(style<4||style===8||style===9?3.55:2.96)+(floors===1?.2:.85)
  return [0,.12,.24].some(d=>Math.abs(ht-h-d)<.06)
}
export function architecture(ox:number,oz:number,land:Heights,blocks:RawBuilding[],omit:Set<number>,low=false,plots=new Plots(),compact=false){
  const shell=new TileBuilder(),trimBatch=new TileBuilder()
  const walls:Collider[]=[]
  const apartments:ApartmentFace[]=[]
  const shopLights:ShopLight[]=[],markets:Market[]=[]
  const plates=new Set<string>()
  if(!low)for(const b of blocks)for(const e of b[10]??[])if(e[3])plates.add(e[3])
  // Counter numbers can share the compact address-plate slots.
  if(!low&&blocks.some(b=>b[7]&&b[7].some(t=>postal(t[3],t[4])))){
    for(const label of ['01','02','03'])plates.add(label)
  }
  const count=Math.ceil(plates.size/4)+blocks.reduce((n,b)=>n+(b[7]?b[7].length:0)+(addresses[b[0]]?.board?1:0),0)
  const station=!low&&stationTile(ox,oz)
  const sheet=new SignSheet(low?1:Math.max(1,Math.ceil((count+Number(station))/4)))
  for(const b of blocks){
    const body=podium(b),[id,levels,h,st,flags,poly,,,paint]=body,actual=addresses[id]
    let shops=body[7],doorsteps=body[10]
    const ignore=omit.has(id)
    const outlines=rings(poly).map(r=>decode(r,ox,oz))
    if(!ignore)recessDriveway(id,outlines[0])
    const loops=ignore?streetLevel(id,outlines):outlines
    let outer=loops[0]
    if(!outer||outer.length<3)continue
    // East of the Sava the neighbourhood, the plot and the age decide.
    let sides=body!==b||actual||ignore||b[9]||bridgeBases.has(id)||!quarterAt(outer[0].x,outer[0].z)?undefined:plots.sides(id,outer)
    const look=sides&&lookOf({id,x:outer[0].x,z:outer[0].z,floors:levels,style:st,street:sides.includes(STREET),
      corner:sides.some((v,i,a)=>v===STREET&&a[(i+1)%a.length]===STREET),area:Math.abs(outer.reduce((n,p,i)=>{const q=outer[(i+1)%outer.length];return n+p.x*q.z-q.x*p.z},0))/2})
    const round=look?.corner?rounded(outer,sides!,look.corner):undefined
    if(round){
      outer=loops[0]=round.ring;sides=round.sides
      if(shops)shops=shops.map(([e,at,...rest])=>[...round.move(e,at),...rest])
      doorsteps=doorsteps?.map(([e,at,...rest])=>[...round.move(e,at),...rest])
    }
    const style=look?.style??actual?.section??st
    const full=look&&derived(levels,st,h*.1)?levels*look.storey+.4:actual?.height??h*.1
    // The top floor of a mansard is part of the roof.
    const floors=levels-+(look?.roof==='mansard'),ht=full*floors/Math.max(1,levels)
    const cut=bridgeBases.get(id)
    // Mihajla Pupina 3 is tagged for the slab above the street. The
    // landmark includes the shops below it, right down to pavement level.
    const shopPodium=ignore&&id===497699393
    const base=shopPodium?0:cut??(b[9]?b[9]*.1:flags&4?ht-.48:0)
    // Keep the original datum of suspended parts, passages and custom models.
    const grounded=!base&&!ignore&&!(flags&8)
    const {min,max}=foundation(land,loops,grounded)
    const floor=(flags&8)?71.6:(grounded?max:(max+min)*.5)+CURB
    const y=floor+ht
    const seed=Math.abs(id)%2147483647,rng=random(seed)
    const pitched=!look&&(actual?.roof??!!(flags&1))
    const trimCol=look?colorScale(look.tint,.97):colorScale(baseColors[style]||0xcccccc,style<4?.98:.94)
    const stripe=style===8?0x405467:style===9?0x9f9a91:trimCol
    const tint=actual?.tint??colorFrom(paint,look?.tint??tints[seed%tints.length])
    if(look)look.tint=tint
    const holes:number[]=[],top:P[]=[],story=ht/Math.max(1,floors)
    let maxL=0,preferred:Face|undefined
    const doors:XZ[]=[]
    const clad=look||actual||paint||b[9]||ignore?undefined:cladding(outer[0].x,outer[0].z,floors,ht,style,seed)
    const lengths=clad?outer.map((p,i)=>{const q=outer[(i+1)%outer.length];return Math.hypot(q.x-p.x,q.z-p.z)}):[]
    const longest=Math.max(0,...lengths),main=outer[lengths.indexOf(longest)],mainEnd=outer[(lengths.indexOf(longest)+1)%outer.length]
    // The square towers of bloks 45 and 70 have two faces of windows and two
    // of brick with a white line at every floor.
    const tower=!!clad&&kits[clad.family].name==='band45'&&kits[clad.end].name==='brickend'&&floors>7
    for(let r=0;r<loops.length;r++){
      const ring=loops[r]
      if(r>0)holes.push(top.length)
      for(let i=0;i<ring.length;i++){
        const a=ring[i],v=ring[(i+1)%ring.length],dx=v.x-a.x,dz=v.z-a.z,l=Math.sqrt(dx*dx+dz*dz)
        top.push([a.x,y,a.z])
        if(l<.04)continue
        if(cut){
          for(const [u,w] of opening(a,v,id)){
            const left=a.x+dx*u,near=a.z+dz*u,right=a.x+dx*w,far=a.z+dz*w
            if(!low)walls.push({kind:'wall',id:'wb'+id+'_'+r+'_'+i+'_'+u,x1:left,z1:near,x2:right,z2:far,y:min-.75,height:cut+2+max-min,thickness:.16})
            if(!ignore)shell.quad([left,land.at(left,near)-.4,near],[left,floor+cut,near],[right,floor+cut,far],[right,land.at(right,far)-.4,far],colorScale(trimCol,.92),15,[0,0,l*(w-u)/7,cut/6],.68)
          }
        }
        // At 25. maj, the tip of the restaurant is suspended over the
        // service road. Its two inclined edges meet way 982300898.
        const suspended=id===341935498&&Math.min(a.x,v.x)>-343&&Math.max(a.z,v.z)<-2291
        // These shelters and the filling stations on Jurija Gagarina are drive-through.
        // The Blok 42 ticket hall sits under the elevated carriageway.
        const open=ignore&&(id===-20501339||id===203161878||id===203161795||id===203161799||
          id===907660540||id===1263886804||id===1093119444||id===381195220||id===1363426552||id===914393304||id===914393303)
        if(!low&&!suspended&&base<1.6&&!(flags&8)&&!open){
          walls.push({kind:'wall',id:'w'+id+'_'+r+'_'+i,x1:a.x,z1:a.z,x2:v.x,z2:v.z,y:min-.75,height:ignore&&id===973255130?4.75:ht+2+max-min,thickness:.16})
        }
        if(ignore)continue
        const s={x:a.x,z:a.z,u:dx/l,v:dz/l,len:l,angle:Math.atan2(dz,dx)}
        if(l>maxL&&r===0){preferred=s;maxL=l}
        const bottom1=base?floor+base:grounded?min-.4:land.at(a.x,a.z)-.4
        const bottom2=base?floor+base:grounded?min-.4:land.at(v.x,v.z)-.4
        const bands=style===8||style===9||style===10
        // A wall against a neighbour is blind, whatever the front is like.
        const blind=!!look&&r===0&&sides![i]===PARTY,own=!!look&&(blind||look.skin>=0)
        const bend=round&&r===0&&i>=round.arc&&i<round.arc+round.steps?i-round.arc:-1
        const usable=blind||bend>=0||l>=(style===8?1.15:1.95)&&floors>0&&style<12
        const bays=actual?.bay??(style===11?6.4:style===10?7.9:style===8?8.5:style===9?7.8:9.1)
        // The gables of a slab are blind walls of brick or bare panels.
        const across=tower&&Math.abs((dx*(mainEnd.x-main.x)+dz*(mainEnd.z-main.z))/(l*longest))<.5
        const gable=!!clad&&r===0&&(across&&l<27||l>4&&l<17&&longest>l*2.4&&lengths[(i+1)%ring.length]+lengths[(i+ring.length-1)%ring.length]>longest)
        const family=own?blind?look.party:look.skin:clad?gable?clad.end:clad.family:-1
        const repeats=own?bend>=0?baysOf(round!.length,look)/3/round!.steps:blind?Math.max(1,Math.round(l/3))/3:baysOf(l,look)/3:clad?Math.max(1,Math.round(l/3))/3:style===8?Math.max(.2,Math.round(l/bays*5)/5):style===11?Math.max(.5,Math.round(l/bays*2)/2):Math.max(.3333,Math.round(l/bays*3)/3)
        const color=own?blind?look.partyTint:tint:clad&&usable?clad.tint:usable?tint:style===8?0x7791a0:trimCol
        const tags=!usable?15:clad||own?NOVI+family:1+style
        // Whole-tile offsets keep the same atlas sampling, while giving each
        // street face a stable room grid for the window lights at every LOD.
        const key=usable?seed+(bend>=0?round!.arc:i)*337+r*8179:0
        const start=key%127+((clad||own)&&usable?key%3/3:0)+Math.max(0,bend)*repeats
        const phase=own?32*look.soot:(key%71)+(!clad&&style>=4&&style!==10&&rng()<.5?.5:0)
        const tx=tags===15?l/6:repeats
        // Keep window rows level on sloping streets. Extra plinth is sunk into terrain.
        const baseY=Math.min(y-.01,floor+base)
        const active=!low&&r===0&&l>=1.1&&!base
        const historic=style<4&&!own||actual?.cornice,shade=own?1:bands?.67:.74
        const front=active&&!blind&&shops?shops.filter(t=>t[0]===i).sort((a,b)=>a[1]-b[1]):undefined
        const entries=active&&usable&&!blind?doorsteps?.filter(t=>t[0]===i):undefined
        const units=usable&&(front?.length||entries?.length)?frontagePlan(l,front??[],entries??[]):undefined
        const displays=units?.shops.map(({left,right,shop:[,,k,nm,trade]},j)=>{
          const bottom=threshold(land,s,left,right,displayDepth(right-left))
          const top=Math.max(bottom+2.6,Math.min(bottom+4.2,floor+story-.045,y-.1))
          const lintel=top-clamp((right-left)/5,.46,Math.min(.93,(top-bottom)*.27,top-bottom-2.14))
          const key=seed+j*2141+i*947
          const bay:Bay={left,right,bottom,top,lintel,depth:0,code:frontage(k,nm,trade,key),seed:key,name:nm,category:k,postal:postal(nm,trade)}
          bay.depth=recess(s,bay,loops,y)
          return bay
        })
        const uv:UV=[start,phase,start+tx,phase+(tags===15?ht/6:(floors-base/story)*.5)]
        const openings:Opening[]=displays?.slice()??[]
        if(units?.doors.length){
          const facade={shell,m:trimBatch,s,loops,openings,retail:!!displays?.length,sheet,land,
            seed:seed+i*73,style,floors,stone:trimCol,ceiling:Math.min(y,floor+story-.13)}
          for(const door of units.doors){
            doorway(facade,door)
            const step=pt(s,door.at,0)
            doors.push({x:step[0],z:step[2]})
          }
        }
        if(openings.some(t=>t.depth)){
          openings.sort((a,b)=>a.left-b.left)
          cutFront(shell,s,openings,{base:baseY,top:y,bottom1,bottom2,color,trim:colorScale(trimCol,.78),tags,uv,ao:shade})
        }else{
          shell.quad(pt(s,0,baseY),pt(s,0,y),pt(s,l,y),pt(s,l,baseY),color,tags,uv,shade)
          // Uphill the plinth ends at the wall, or the two would lie in one plane.
          if(!base)shell.quad(pt(s,0,Math.min(bottom1,baseY-.01)),pt(s,0,baseY),pt(s,l,baseY),pt(s,l,Math.min(bottom2,baseY-.01)),own?0x6d6860:colorScale(trimCol,.78),15,[0,0,l/6,Math.max(.32,(baseY-bottom1)/6)],.46)
        }
        if(!active)continue
        if(id===295105653&&i===9&&r===0)gvozdara(trimBatch,s,l,floor,land)
        const special=!!actual||!!front?.length
        if(l>3.6&&!own&&(floors>=3||pitched||look)) {
          // Eaves, string courses, roof flashing and projecting bays contribute to the silhouette.
          trim(trimBatch,s,-.055,l+.055,y,.19,historic?.27:.15,stripe)
          if(historic&&l>5.5){
            trim(trimBatch,s,-.025,l+.025,y-.31,.14,.16,colorScale(trimCol,.84))
            trim(trimBatch,s,0,l,floor+story,.21,.24,trimCol)
          }
        }
        if(!usable)continue
        const residential=!actual&&!clad&&!own&&hasApartmentDetails(style,story,l/tx)
        let apartment:ApartmentFace|undefined
        if(residential){
          const gaps:[number,number][]=(displays??[]).map(b=>[b.left-.12,b.right+.12])
          for(const door of units?.doors??[])gaps.push([door.at-1.02,door.at+1.02])
          apartment={...s,style,story,floor,floors,tint,stone:trimCol,start,phase,repeats:tx,gaps}
          apartments.push(apartment)
        }
        if(clad&&!gable){
          noviDetails(trimBatch,s,kits[family],NOVI+family,{land,plots,floor,story,floors,bays:Math.round(tx*3),start,phase,tint:clad.tint,
            shops:!!displays?.length,doors:units?.doors.map(d=>d.at)??[]},random(key))
        }
        if(own&&!blind)quarterDetails(trimBatch,s,look,{land,plots,floor,story,floors,bays:Math.round(tx*3),start,phase,base:land.at(a.x,a.z),
          shops:!!displays?.length,doors:units?.doors.map(d=>d.at)??[],street:sides![i]===STREET},random(key))
        if(units&&displays){
          for(const bay of displays){
            const market=automaticEntrance(s,bay,loops)
            if(market)markets.push(market)
            display(shell,trimBatch,s,bay,sheet,market)
            shopSteps(trimBatch,s,bay,land,plots)
            shopLights.push(shopLight(s,bay))
          }
          if(!residential&&!clad&&!own&&displays.length)streetWindows(trimBatch,s,style,tx,floor,story,floors,openings,trimCol)
        }
        if(bands&&l>2.5&&special){
          for(let f=1;f<floors;f++)trim(trimBatch,s,0,l,floor+f*story,.095,.068,stripe)
        }
        if(actual?.ribs&&l>3.6){
          const n=Math.max(1,Math.round(l/(style===8?1.64:3.7)))
          for(let j=0;j<=n;j++){
            const pos=l*j/n
            trim(trimBatch,s,pos-.058,pos+.058,(y+floor+story)/2,ht-story,style===8?.067:.18,stripe)
          }
        }
        if(clad||own)continue
        if(l>6.7&&l<55&&floors>2&&((style===5||style===10||style===6)||(!bands&&style>=3&&rng()<.17))){
          const at=l*(rng()<.5?.5:.34),w=Math.min(l*.35,style===10?4.7:2.86)
          // The concrete and brick sheets already specify their loggias.
          if(!residential||style!==5&&style!==6){
            if(apartment)apartment.balcony={at,width:w}
            for(let j=1;j<Math.min(floors,9);j++)balcony(trimBatch,s,at,floor+story*j+.06,w,trimCol,style)
          }
        }else if(l>6&&floors>1&&style>=3&&style<8&&rng()<.33){
          const at=l*(.23+.54*rng())
          const y=floor+story*(1+Math.floor(rng()*(floors-1)))+.14
          if(!residential){
            trim(trimBatch,s,at-.44,at+.44,y,.58,.38,0xe1ded7)
            trim(trimBatch,s,at-.34,at+.05,y,.39,.389,0x64605a)
          }
        }
        if((historic||special)&&l>6&&floors>1){
          for(const x of [.19,l-.19]){
            trim(trimBatch,s,x-.095,x+.095,floor+ht*.5,ht,.097,colorScale(trimCol,.88))
          }
        }
      }
    }
    if(ignore)continue
    // Below a house on legs, or the storeys over a street from scripts/setbacks.py.
    const under=cut??(id<0&&b[9]?base:0)
    if(under){
      const bottom=top.map(([x,_,z]):P=>[x,floor+under,z])
      const tris=earcut(bottom.flatMap(p=>[p[0],p[2]]),holes)
      for(let i=0;i<tris.length;i+=3)shell.tri(bottom[tris[i]],bottom[tris[i+1]],bottom[tris[i+2]],0x817969,15,[0,-1,0],5)
    }
    if(!low&&actual?.board&&preferred){
      const s=preferred,w=clamp(s.len*.7,4,18),h=w*.19
      const u=(s.len-w)/2,name=sheet.write(actual.board,8)
      trimBatch.quad(pt(s,u,y,.08),pt(s,u,y+h,.08),pt(s,u+w,y+h,.08),pt(s,u+w,y,.08),0xffffff,31,[name[2],name[1],name[0],name[3]])
    }
    raise(shell,trimBatch,id,floor,outer.flatMap(p=>[p.x,p.z]))
    if(round&&floors>2){
      const arc=round.ring.slice(round.arc,round.arc+round.steps+1)
      cornerBalconies(trimBatch,arc.map(({x,z}):P=>[x,0,z]),arc.map(p=>[(p.x-round.centre.x)/look!.corner,0,(p.z-round.centre.z)/look!.corner]),{floor,story,floors,tint})
    }
    if(look?.garden&&!shops)walls.push(...garden(trimBatch,plots,land,{id,ring:outer,sides:sides!,look,doors,seed}))
    if(look&&!holes.length)crown(shell,{ring:outer,sides:sides!,y,story,look,seed,floors})
    else addRoof(shell,top,holes,y,pitched&&!low,colorScale(tiled[seed%tiled.length],1.04),concrete[seed%concrete.length],seed)
    if(!low&&!pitched&&(!look||look.roof==='flat')&&maxL>10&&ht>7&&seed%3>0){
      const x=outer.reduce((n,p)=>n+p.x,0)/outer.length,z=outer.reduce((n,p)=>n+p.z,0)/outer.length
      trimBatch.box(x,y+.61,z,3.2,1.36,2.9,0xbcb9b0,preferred?.angle||0)
      if(seed%5<2)trimBatch.tube([x,y,z],[x,y+4.8,z],.066,0x535153,4)
    }
  }
  if(!low){
    scenery(shell,trimBatch,walls,ox,oz,land,station?sheet.write('Beograd na vodi',6):undefined)
    power(shell,walls,ox,oz,land)
  }
  return {shell:shell.finish(),details:trimBatch.finish(),walls,shopLights,markets,apartments,signs:sheet.picture(compact)}
}
