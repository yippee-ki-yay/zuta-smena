import type * as T from 'three'
import {CanvasTexture,SRGBColorSpace} from 'three'
import {CURB,closestT,d2Seg,mix,type RoadNode,type Roads,type Segment} from '../geo'
import {Builder,type P} from '../mesh'
import {addBatch,type Palette} from '../materials'
import {enamel} from '../city-surfaces'
import type {AddCollider} from '../spans/sections'
import {crossings,pipes} from './crossings'
import {place} from './cut'
import {fit} from '../device'

// Direction signs of the motorway through Novi Beograd. Texts and places were
// read from Panoramax street views: westbound in March 2026, eastbound in 2024.
// All boards share one sheet and one mesh; their steel goes into the tiles.

type Colour='green'|'white'|'blue'|'yellow'|'brown'
interface Face {w:number;h:number;c:Colour;lines:string[];foot?:string;exit?:string;km?:string;round?:string}
const GREEN='#17734a',INK='#16181b'
const nis:Face={w:4,h:2.7,c:'green',lines:['Ниш','Niš'],foot:'↓ A1 ↓'}
const north:Face={w:4.2,h:2.9,c:'green',lines:['Нови Сад','Novi Sad','Ср. Митровица','Sr. Mitrovica'],foot:'↓ A1  A3 ✈ ↓'}
const west:Face={w:3.4,h:2,c:'white',lines:['Нови Београд','Novi Beograd'],foot:'↘'}
const sava:Face={w:4.4,h:2.7,c:'white',lines:['Нови Београд-Сава','Novi Beograd-Sava','Сава Центар','Sava Centar'],foot:'↘'}
const arena:Face={w:2.6,h:2.3,c:'white',lines:['Арена','Arena'],foot:'↘'}
const zemun:Face={w:2.4,h:3,c:'white',lines:['Сурчин','Surčin','Земун','Zemun'],foot:'↘'}
const kosa:Face={w:3.6,h:2,c:'white',lines:['Бежанијска коса','Bežanijska kosa'],foot:'↘'}
const usce:Face={w:4.4,h:2.9,c:'white',lines:['Н. Београд-Ушће','N. Beograd-Ušće','Сава Центар','Sava Centar'],foot:'↘'}
const centre:Face={w:3,h:3,c:'yellow',lines:['Центар','Centar','Главна станица','Main Station'],foot:'↓'}
const exit=(n:string,a:string,b:string,km:string):Face=>({w:3,h:3.4,c:'blue',lines:[a,b],exit:n,km})
const gore:Face={w:1.5,h:2.7,c:'blue',lines:[],foot:'↗'}
const speed=(v:string):Face=>({w:.9,h:.9,c:'white',lines:[],round:v})
const limit:Face={w:1.1,h:1.1,c:'white',lines:[],round:'4,3m'}

interface Sign {x:number;z:number;west:boolean;kind:'gantry'|'arm'|'post'|'pole';faces:Face[];left?:boolean}
/** Chainage of the report: metres from the west end of the Gazela bridge. */
const at=(s:number)=>({x:-1700-.843*s,z:674-.538*s})
const signs:Sign[]=[
  {x:-1689,z:681,west:true,kind:'gantry',faces:[north,usce]},{x:-1689,z:681,west:false,kind:'gantry',faces:[nis,centre]},
  {...at(1011),west:false,kind:'gantry',faces:[nis,sava]},{...at(2395),west:true,kind:'gantry',faces:[north,west]},
  {...at(2983),west:false,kind:'gantry',faces:[nis,west]},
  {...at(395),west:true,kind:'arm',faces:[sava]},{...at(1125),west:true,kind:'arm',faces:[arena]},
  {...at(3271),west:true,kind:'arm',faces:[zemun]},{...at(4370),west:true,kind:'arm',faces:[kosa]},
  {...at(2255),west:false,kind:'arm',faces:[arena]},{...at(4148),west:false,kind:'arm',faces:[zemun]},
  {...at(2196),west:true,kind:'post',faces:[exit('5','Генекс','Geneks','300 m')]},
  {...at(3096),west:true,kind:'post',faces:[exit('4','Тошин бунар','Tošin bunar','200 m')]},
  {...at(4185),west:true,kind:'post',faces:[exit('3','Национал','Nacional','200 m')]},
  {...at(4200),west:false,kind:'post',faces:[exit('4','Тошин бунар','Tošin bunar','200 m')]},
  {...at(3345),west:false,kind:'post',faces:[exit('5','Генекс','Geneks','300 m')]},
  {...at(2440),west:false,kind:'post',faces:[exit('6','Арена','Arena','200 m')]},
  {...at(1225),west:false,kind:'post',faces:[exit('7','Сава Центар','Sava Centar','300 m')]},
  {...at(1035),west:false,kind:'post',faces:[{w:4.4,h:1.5,c:'brown',lines:['Београд на води','Belgrade Waterfront'],foot:'4 km'}]},
  ...[[1,865,'80'],[0,865,'80'],[1,1165,'60'],[1,2340,'60'],[1,2960,'80'],[0,2965,'80'],[0,4270,'100']]
    .map(([w,s,v]):Sign=>({...at(+s),west:!!w,kind:'pole',faces:[speed(''+v)]}))
]
interface Spot {sign:Sign;s:Segment;d:number}
const lanes=(s:Segment,west:boolean)=>s.road.idx===10&&s.road.one&&(s.dx<0)===west
const known=new WeakMap<Roads,Spot[]>()
function spots(roads:Roads){
  const old=known.get(roads)
  if(old)return old
  const list:Spot[]=[]
  known.set(roads,list)
  const add=(sign:Sign)=>{
    let best:Spot|undefined,near=45
    for(const s of roads.grid.within(sign.x,sign.z,45)){
      if(!lanes(s,sign.west))continue
      const t=closestT(s,sign.x,sign.z),d=Math.sqrt(d2Seg(s,sign.x,sign.z,t))
      if(d<near){near=d;best={sign,s,d:t*s.length}}
    }
    if(best)list.push(best)
  }
  for(const s of signs)add(s)
  // A narrow board with an arrow at the nose of every way out.
  const seen=new Set<RoadNode>()
  for(const r of roads.roads){
    if(r.idx!==10||!r.one||r.tunnel)continue
    for(const s of r.segments){
      const n=s.b
      if(seen.has(n)||n.x>-2100||n.x<-6200)continue
      seen.add(n)
      const out=n.links.find(q=>q.a===n&&q.road.idx===11),on=n.links.find(q=>q.a===n&&q.road.idx===10)
      if(!out||!on||out.elevated)continue
      let q=out,left=70
      for(let d=8;left>0;d+=2,left-=2){
        if(d>q.length){
          const next=q.b.links.find(e=>e.a===q.b&&e.road.idx===11)
          if(!next)break
          d-=q.length;q=next
        }
        const x=q.a.x+q.dx*d+q.dz*(q.road.width/2+1.1),z=q.a.z+q.dz*d-q.dx*(q.road.width/2+1.1)
        const clear=Math.min(...[...roads.grid.within(x,z,12)].filter(e=>e.road.idx===10).map(e=>Math.sqrt(d2Seg(e,x,z))-e.road.width/2))
        if(clear>1.5&&clear<9){list.push({sign:{x,z,west:q.dx<0,kind:'post',faces:[gore],left:true},s:q,d});break}
      }
    }
  }
  return list
}
/** Point beside the lanes: d along, r to the right, height above the road. */
function frame({s,d}:Spot,roads:Roads){
  return (r:number,h:number,back=0):P=>{
    const x=s.a.x+s.dx*(d+back)-s.dz*r,z=s.a.z+s.dz*(d+back)+s.dx*r
    return [x,(s.elevated?mix(s.ya,s.yb,d/s.length):roads.land.at(x,z)+CURB)+h,z]
  }
}
interface Board {face:Face;r:number;h:number}
/** Where each board of a sign hangs, and its steel. */
function layout(spot:Spot,roads:Roads):{boards:Board[];legs:number[];beam?:[number,number]}|undefined{
  const {sign,s}=spot,half=s.road.width/2,p=frame(spot,roads)
  const free=(r:number)=>{
    const [x,,z]=p(r,0)
    return ![...roads.grid.at(x,z)].some(q=>q.road!==s.road&&d2Seg(q,x,z)<(q.road.width/2+1.1)**2)
  }
  // Behind the rail, or past the slip road that joins just there.
  let edge=half+1.75
  while(!sign.left&&!free(edge)&&edge<half+22)edge+=.5
  if(edge>=half+22)return
  if(sign.kind==='gantry'){
    const [a,b]=sign.faces
    return {boards:[{face:a,r:-half+a.w/2+.6,h:6.1+a.h/2},{face:b,r:half-b.w/2+.5,h:6.1+b.h/2}],legs:[-half-1.5,edge],beam:[-half-1.5,edge]}
  }
  const f=sign.faces[0]
  if(sign.kind==='arm')return {boards:[{face:f,r:half-f.w/2-.1,h:5.5+f.h/2}],legs:[edge],beam:[half-f.w,edge]}
  if(sign.kind==='pole')return {boards:[{face:f,r:edge,h:2.6}],legs:[edge]}
  const r=sign.left?-half-1.1:edge+f.w/2-.3
  return {boards:[{face:f,r,h:1.15+f.h/2}],legs:f.w<2?[r]:[r-f.w*.32,r+f.w*.32]}
}
/** The steel of the signs that stand in this tile. */
export function signSteel(roads:Roads,ox:number,oz:number,b:Builder,add:AddCollider){
  spots(roads).forEach((spot,i)=>{
    const p=frame(spot,roads),o=p(0,0)
    if(o[0]<ox||o[2]<oz||o[0]>=ox+512||o[2]>=oz+512)return
    const l=layout(spot,roads)
    if(!l)return
    const {sign,s}=spot,big=sign.kind==='gantry'||sign.kind==='arm',top=big?7.6:Math.max(...l.boards.map(q=>q.h+q.face.h*.45))
    const col=sign.x>-1750&&sign.kind==='gantry'?0x4f6b52:0xa4a9aa
    l.legs.forEach((r,j)=>{
      const w=big?.32:sign.kind==='pole'?.07:.12,[x,y,z]=p(r,0,.12)
      // Legs beside a cut stand on the ground, not at the level of the lanes.
      b.box(x,y+top/2-.3,z,w,top+.6,w,col,s.angle)
      add({kind:'pole',id:'sign'+i+'_'+j,x,y,z,radius:w*.7,height:top})
    })
    if(l.beam){
      const [r0,r1]=l.beam,m=(r0+r1)/2,level=p(0,0)[1]
      for(const h of [6.2,7.5]){const [x,,z]=p(m,0,.12);b.box(x,level+h,z,Math.abs(r1-r0)+.3,.18,.18,col,s.angle)}
      for(let r=r0+.4,k=0;r<r1-1.4;r+=1.5,k++){
        const u=p(r,0,.12),v=p(r+1.5,0,.12)
        b.tube([u[0],level+(k%2?7.5:6.2),u[2]],[v[0],level+(k%2?6.2:7.5),v[2]],.045,col,5)
      }
    }
    for(const q of l.boards){const [x,,z]=p(q.r,0,.05),y=p(l.beam?0:q.r,q.h)[1];b.box(x,y,z,q.face.round?.5:q.face.w,q.face.round?.5:q.face.h,.05,0x73797a,s.angle)}
  })
}
const SHEET=2048
function draw(ctx:CanvasRenderingContext2D,f:Face,x:number,y:number,w:number,h:number){
  ctx.save();ctx.translate(x,y);ctx.textAlign='center';ctx.textBaseline='middle'
  if(f.round){
    // A red ring, cut out by the corners of the sheet's clear ground.
    const r=w/2-1
    ctx.beginPath();ctx.arc(w/2,h/2,r,0,7);ctx.fillStyle='#c8202c';ctx.fill()
    ctx.beginPath();ctx.arc(w/2,h/2,r*.78,0,7);ctx.fillStyle='#fbfaf5';ctx.fill()
    ctx.fillStyle=INK;ctx.font=`bold ${Math.round(r*(f.round.length>2?.58:.86))}px Arial`;ctx.fillText(f.round,w/2,h/2+r*.05,r*1.4)
    ctx.restore();return
  }
  const back={green:GREEN,white:'#f4f3ec',blue:'#1f4fa0',yellow:'#e9b61f',brown:'#5b4030'}[f.c]
  const ink=f.c==='white'||f.c==='yellow'?INK:'#fbfaf5'
  ctx.fillStyle=back;ctx.fillRect(0,0,w,h)
  ctx.strokeStyle=ink;ctx.lineWidth=Math.max(2,h*.018);ctx.beginPath();ctx.roundRect(h*.03,h*.03,w-h*.06,h*.94,h*.05);ctx.stroke()
  let top=h*.07,bottom=h*.93
  ctx.fillStyle=ink
  if(f.exit||f===gore){
    // The forked road of a way out, with the number of the junction.
    const u=h*(f===gore?.16:.13),cx=f===gore?w*.5:w*.32
    ctx.lineWidth=u*.34;ctx.beginPath();ctx.moveTo(cx-u*.3,top+u*1.9);ctx.lineTo(cx-u*.3,top+u*.2);ctx.moveTo(cx-u*.3,top+u*1.3);ctx.lineTo(cx+u*.6,top+u*.35);ctx.stroke()
    if(f.exit){ctx.lineWidth=u*.13;ctx.beginPath();ctx.arc(w*.66,top+u*1.05,u*.78,0,7);ctx.stroke();ctx.font=`bold ${u*1.1}px Arial`;ctx.fillText(f.exit,w*.66,top+u*1.12)}
    top+=u*2.2
  }
  if(f.km){ctx.fillRect(w*.08,h*.77,w*.84,h*.012);ctx.font=`bold ${h*.12}px Arial`;ctx.fillText(f.km,w/2,h*.86);bottom=h*.76}
  if(f.foot){
    const size=f===gore?h*.46:f.lines.length?h*.2:h*.5
    if(f.foot==='↘'){ctx.font=`bold ${h*.34}px Arial`;ctx.fillText('↘',w-h*.2,h*.76)}
    else{ctx.font=`bold ${size*(f.lines.length?.82:1)}px Arial`;ctx.fillText(f.foot,w/2,f.lines.length?h*.84:h*.68,w*.84);if(f.lines.length)bottom=h*.75}
  }
  const step=(bottom-top)/Math.max(1,f.lines.length)
  f.lines.forEach((t,i)=>{
    ctx.font=`bold ${Math.min(step*.8,h*.24)}px Arial`
    ctx.fillText(t,f.foot==='↘'?w*.46:w/2,top+step*(i+.54),w*(f.foot==='↘'?.8:.88))
  })
  ctx.restore()
}
/** One mesh with every board of the motorway. */
export function motorwaySigns(scene:T.Scene,roads:Roads,palette:Palette){
  const sheet=document.createElement('canvas');sheet.width=SHEET;sheet.height=SHEET/2
  const ctx=sheet.getContext('2d')!,b=new Builder(),cells=new Map<Face|string,[number,number,number,number]>()
  let x=0,y=0,row=0
  const cell=(f:Face)=>{
    const key=f.round??JSON.stringify(f),old=cells.get(key)
    if(old)return old
    const k=f.round?100:80,w=Math.round(f.w*k),h=Math.round(f.h*k)
    if(x+w+4>SHEET){x=0;y+=row+4;row=0}
    draw(ctx,f,x+2,y+2,w,h)
    const uv:[number,number,number,number]=[(x+2)/SHEET,1-(y+2+h)/sheet.height,(x+2+w)/SHEET,1-(y+2)/sheet.height]
    cells.set(key,uv);x+=w+4;row=Math.max(row,h);return uv
  }
  const board=(f:Face,p:(r:number,h:number)=>P)=>{
    const uv=cell(f),w=f.w/2,h=f.h/2
    b.quad(p(w,-h),p(w,h),p(-w,h),p(-w,-h),0xffffff,0,[uv[2],uv[1],uv[0],uv[3]])
  }
  for(const spot of spots(roads)){
    const l=layout(spot,roads),p=frame(spot,roads)
    if(!l)continue
    for(const q of l.boards){const y=p(l.beam?0:q.r,q.h)[1];board(q.face,(r,h)=>{const o=p(q.r+r,0,-.045);return [o[0],y+h,o[2]]})}
  }
  // Headroom on the face of each bridge, over the middle of the lanes.
  for(const c of crossings){
    const s=roads.byId.get(c.roads[0])?.segments
    if(!s)continue
    const top=Math.max(...s.map(q=>q.ya))-.35
    for(const k of [-1,1]){
      const edge=c.edge[k>0?1:0],hung=pipes.find(p=>p.panels&&Math.abs(p.u-edge)<12)
      const u=hung?hung.u+k*2.05:edge+k*.12
      board(limit,(r,h)=>{const o=place(u,-k*(8+r));return [o.x,top+h,o.z]})
    }
  }
  const map=fit(new CanvasTexture(sheet),1024);map.colorSpace=SRGBColorSpace;map.anisotropy=8
  const material=enamel(palette,map,true);material.alphaTest=.4
  const mesh=addBatch(scene,b.finish(),material)
  if(mesh)mesh.name='Putokazi autoputa'
}
