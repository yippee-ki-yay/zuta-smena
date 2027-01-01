import boulevards from './median-beds.json'
import {roadHardware} from './road-hardware'
import {fortGround} from './landmarks/fort.sites'
import {kaplariGround} from './landmarks/kaplari.sites'
import {hramGround} from './landmarks/hram.sites'
import {mappedWalls,streetRows} from './mapped-walls'
import {assemblyPad} from './spans/assembly-pad'
import {portals,isMouth} from './spans/portals'
import {onBank} from './spans/underpass'
import {onBrankovaBank} from './spans/brankova'
import {banked,gridStep} from './ground-grid'
import {carve,nearRailway,sideOf} from './rail/ground'
import {bankGround,bankSamples,onBank as onRailway} from './rail/surface'
import {ASPHALT,LAWN,aprons,hasBloks,isNovi,lawns,ovalGround,playgrounds,trenches} from './novi/ground'
import {WILD,inTown,streetGround} from './city-things/ground'
import {mow} from './city-trees/ground'
import {mowNovi} from './novi/verges'
import {stopBeside,wellHoles,wellPaving} from './novi/stairwells'
import {plots,tended,worn} from './waterfront/ground'
import earcut from 'earcut'
import {shore,bankCurbs} from './shore'
import { type Builder, TileBuilder, UP, type P } from './mesh'
import {onFoot} from './motorway/cut'
import {airfieldRim} from './airport/edges'
import {airside} from './airport/field'
import {village,works} from './gray/village'
import {ROW,edgeStrip,fastEdges,shoulders,type FastEdge} from './motorway/edges'
import { CURB,TILE, SEA, type RawSurface,type RawBuilding, type Shape, rings, Heights, clamp, mix, decode, random, type XZ } from './geo'

// Clipped in 32 m cells for elevation, with continuous kerbs across the
// cell seams. Coordinates are decimetres relative to the streamed tile.
const medians=boulevards as Record<string,number[][][]>
export interface SeedProp {kind:number; x:number; z:number; label:string|number}
/** `mapped` marks a tree the survey has at this very place. */
export interface ParkSeed extends XZ {size:number;mapped?:boolean}
export interface Walk {ax:number;az:number;bx:number;bz:number}
export interface TerrainProps { trees:ParkSeed[]; street:SeedProp[]; walks:Walk[] }
function path(ctx:OffscreenCanvasRenderingContext2D,shape:Shape,closed=true) {
  ctx.beginPath()
  for(const r of rings(shape)){
    if(r.length<4) continue
    ctx.moveTo(r[0]*.1,r[1]*.1)
    for(let i=2;i<r.length;i+=2)ctx.lineTo(r[i]*.1,r[i+1]*.1)
    if(closed)ctx.closePath()
  }
}

const pavedShops=new Set([393244051,192616479,192616478,192616480,192616481,295686327,393169169,393169170,393169148,393169146,393169144,
  393207676,393207677,393207678,393207693,394372378,394372377,394372376])
// Place two polished wheel paths in each lane. The lower blue range is
// unused on pavement. Max blending keeps crossing tracks below the .48
// water threshold without an additional mask texture or geometry.
function roadWear(ctx:OffscreenCanvasRenderingContext2D,paths:Float32Array){
  ctx.save()
  ctx.globalCompositeOperation='lighten'
  if(ctx.globalCompositeOperation!=='lighten'){ctx.restore();return}
  ctx.lineCap='round'
  ctx.beginPath()
  for(let i=0;i<paths.length;i+=ROW){
    const x=paths[i],z=paths[i+1],u=paths[i+2],v=paths[i+3]
    const width=paths[i+4],lanes=paths[i+5],lane=width/lanes
    const distance=Math.hypot(u-x,v-z),half=Math.min(.76,lane*.29)
    for(let j=0;j<lanes;j++)for(const track of [-half,half]){
      const offset=((j+.5)*lane-width*.5+track)/distance
      const dx=(z-v)*offset,dz=(u-x)*offset
      ctx.moveTo(x+dx,z+dz);ctx.lineTo(u+dx,v+dz)
    }
  }
  ctx.strokeStyle='#000020';ctx.lineWidth=1.02;ctx.stroke()
  ctx.strokeStyle='#000070';ctx.lineWidth=.41;ctx.stroke()
  ctx.restore()
}

// RGB control map (paving, contact occlusion, water/wear), generated once per block.
function makeMask(ox:number,oz:number,data:RawSurface,edges:number[][],buildings:RawBuilding[],props:TerrainProps,res:number,heights:Heights,wear?:Float32Array,fast:FastEdge[]=[],streets?:Float32Array,verges?:Float32Array,drives:number[][]=[]){
  const q=new OffscreenCanvas(res,res),ctx=q.getContext('2d',{willReadFrequently:true})!
  const scale=res/TILE
  ctx.scale(scale,scale)
  ctx.fillStyle='#0dfe00'
  ctx.fillRect(0,0,TILE,TILE)
  const areas=data[2]
  // Surveyed shopping frontages have continuous paving all the way to the
  // storefront. Parks, ornamental planting and private gardens override it.
  for(const b of buildings){
    if(b[4]&8||(!b[7]&&b[1]<3))continue
    path(ctx,b[5])
    ctx.strokeStyle='#f8f300'
    ctx.lineWidth=b[7]?16.6:8.9
    ctx.stroke()
  }
  // In the inner city the footway reaches from the kerb to the houses.
  if(inTown(ctx,ox,oz)){
    ctx.strokeStyle='#fff300';ctx.lineWidth=11
    for(const edge of edges){path(ctx,edge,false);ctx.stroke()}
    ctx.restore()
  }
  // Trg Nikole Pašića, Terazije and Bulevar have broad stone footways.
  // Fill gaps between kerb and shop aprons before restoring the mapped planting.
  if(ox>=-TILE&&ox<=TILE&&oz>=-TILE&&oz<=0){
    ctx.fillStyle='#fff500'
    const paved=(v:number[])=>{
      path(ctx,v.map((a,i)=>(a-(i%2?oz:ox))*10));ctx.fill()
    }
    paved([148,-382,284,-307,374,-190,341,-158,238,-243,168,-276])
    paved([-15,-554,43,-500,145,-280,80,-237,6,-434])
    paved([387,-120,616,65,602,86,385,-106])
  }
  if((ox===0||ox===TILE)&&oz===TILE){
    ctx.fillStyle='#fff500'
    const plaza=[388,773,448,714,474,693,513,775,493,804,465,821,432,819]
    path(ctx,plaza.map((a,i)=>(a-(i%2?oz:ox))*10));ctx.fill()
  }
  const novi=isNovi(ox),between=novi&&hasBloks(ox,oz)
  for(const k of [5,2,3,1,9,4,7,6,8]){
    // Gravel is open ground. Paint it before the water and paths so the
    // margins retain the same shoreline and the cycle route stays clear.
    ctx.fillStyle=k===9?'#c8fc65':novi&&k>5&&k<8?ASPHALT:k===5?between?LAWN:WILD:k===4||k===8?'#00fcff':k===1?'#00ff00':k===2?'#00ec00':k===3?'#00c700':k===7?'#fcba00':'#fff700'
    for(const [type,s] of areas){
      if(type!==k)continue
      if(type===8)continue // fountains have their own raised pool geometry
      path(ctx,s);ctx.fill('evenodd')
    }
    // Before the parks, car parks and squares surveyed on top of them.
    // The survey tags whole quarters as residential or industrial. Only the
    // yards round the houses are paved there, and the rest is rough ground.
    if(k===5&&!between){
      ctx.save();ctx.lineJoin='round';ctx.strokeStyle=novi?ASPHALT:'#fff700'
      const garden=(b:RawBuilding)=>{const r=rings(b[5])[0];return b[1]<4&&!b[7]&&!works(b[3])&&village(ox+r[0]*.1,oz+r[1]*.1)}
      // A mown garden round the houses of a village, before any paving.
      const green=buildings.map(garden)
      ctx.strokeStyle=LAWN;ctx.lineWidth=30
      buildings.forEach((b,i)=>{if(green[i]){path(ctx,b[5]);ctx.stroke()}})
      ctx.strokeStyle=novi?ASPHALT:'#fff700'
      buildings.forEach((b,i)=>{
        if(b[4]&8)return
        path(ctx,b[5]);ctx.lineWidth=green[i]?2.6:novi?14:19;ctx.stroke()
      })
      // A footway wide enough for a kiosk or a shelter, and more at the stops.
      for(const edge of edges){ctx.lineWidth=village(ox+edge[0]*.1,oz+edge[1]*.1)?4.4:13;path(ctx,edge,false);ctx.stroke()}
      ctx.fillStyle=ctx.strokeStyle
      for(const [type,u,v] of data[4])if(type===3){ctx.beginPath();ctx.arc(u*.1,v*.1,9,0,7);ctx.fill()}
      ctx.restore()
      if(inTown(ctx,ox,oz)){
        ctx.fillStyle='#fff700'
        for(const [type,s] of areas)if(type===5){path(ctx,s);ctx.fill('evenodd')}
        ctx.restore()
      }
    }
    if(k===5){lawns(ctx,ox,oz);plots(ctx,ox,oz,buildings,shape=>path(ctx,shape),props.walks)}
  }
  ovalGround(ctx,ox,oz)
  aprons(ctx,ox,oz,buildings,shape=>path(ctx,shape))
  if((ox===0||ox===TILE)&&oz===TILE){
    ctx.fillStyle='#fff500'
    const milutina=[476,676,539,602,552,610,486,685]
    const stop=[481,700,502,695,521,762,505,768]
    for(const pathData of [milutina,stop]){
      path(ctx,pathData.map((a,i)=>(a-(i%2?oz:ox))*10));ctx.fill()
    }
    const shops=[499,885,518,883,516,946,500,946,492,941]
    path(ctx,shops.map((a,i)=>(a-(i%2?oz:ox))*10));ctx.fill()
    const east=[520,779,541,770,598,843,588,855,550,831,531,821,520,805]
    path(ctx,east.map((a,i)=>(a-(i%2?oz:ox))*10));ctx.fill()
  }
  kaplariGround(ctx,ox,oz)
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(const [type,width,line] of data[3]){
    if(type>3)continue
    ctx.lineWidth=width*.1
    ctx.strokeStyle=type===1?'#ffab00':type===3?'#c0e100':novi&&type===0?ASPHALT:'#fff900'
    path(ctx,line,false);ctx.stroke()
  }
  if(novi)trenches(ctx,ox,oz)
  bankGround(ctx,ox,oz,heights)
  playgrounds(ctx,ox,oz)
  hramGround(ctx,ox,oz)
  fortGround(ctx,ox,oz)
  worn(ctx,ox,oz)
  shoulders(ctx,fast,ASPHALT)
  wellPaving(ctx,ox,oz)
  ctx.strokeStyle='#fff900'
  for(const [ax,az,bx,bz,w] of drives){ctx.beginPath();ctx.moveTo(ax-ox,az-oz);ctx.lineTo(bx-ox,bz-oz);ctx.lineWidth=w;ctx.stroke()}
  // Restore pavements next to the kerb; footpaths are independent of the carriageway cut-outs.
  for(const edge of edges){
    path(ctx,edge,false)
    // The bloks have a narrow asphalt walk behind the kerb instead of slabs.
    ctx.lineWidth=novi?3.7:4.4;ctx.strokeStyle=novi?ASPHALT:'#fff300';ctx.stroke()
    ctx.lineWidth=1.3;ctx.strokeStyle=novi?'#ffd25c':'#ffdc00';ctx.stroke()
    ctx.lineWidth=.48;ctx.strokeStyle=novi?'#ff815c':'#ff8100';ctx.stroke()
  }
  if(ox===0&&oz===-TILE){
    ctx.fillStyle='#fff600'
    path(ctx,[3780,3260,4400,3840,4860,3380,4200,2750]);ctx.fill()
  }
  if(verges){
    const stops=data[4].filter(p=>p[0]===3).map(p=>[p[1]*.1,p[2]*.1])
    if(novi)mowNovi(ctx,verges,data[3].filter(l=>l[0]<=2).map(l=>l[2].map(v=>v*.1)),stops)
    else mow(ctx,verges,stops)
  }
  for(const b of buildings){
    if(b[4]&8)continue
    if(pavedShops.has(b[0])){path(ctx,b[5]);ctx.strokeStyle='#fff400';ctx.lineWidth=19.2;ctx.stroke()}
    path(ctx,b[5])
    ctx.strokeStyle='#75600036';ctx.lineWidth=8;ctx.stroke()
    ctx.strokeStyle='#88550050';ctx.lineWidth=3.6;ctx.stroke()
    ctx.strokeStyle='#501a008e';ctx.lineWidth=1.25;ctx.stroke()
    ctx.fillStyle='#ff3500';ctx.fill('evenodd')
  }
  portals(ox,oz,ctx)
  const bytes=ctx.getImageData(0,0,res,res).data
  // Keep a low-resolution classification for tyre friction and pedestrian placement.
  const samples=new Uint8Array(512*512)
  for(let i=0;i<TILE;i++)for(let j=0;j<TILE;j++){
    const h=((((i+.5)*scale)|0)*res+(((j+.5)*scale)|0))*4
    samples[i*TILE+j]=bytes[h+2]>205?3:bytes[h+1]<90?4:bytes[h]>143?1:bytes[h+1]<208?5:2
  }
  wellHoles(ctx,ox,oz,samples)
  bankSamples(samples,ox,oz)
  const occupied=new Set<number>()
  const addTree=(x:number,z:number,size:number,forced=false)=>{
    const u=Math.floor(x-ox),v=Math.floor(z-oz)
    if(u<0||v<0||u>=512||v>=512)return
    const p=samples[v*512+u]
    if(p===3||p===4||isMouth(x,z))return
    const key=Math.floor(u/5)*1024+Math.floor(v/5)
    if(occupied.has(key)&&!forced)return
    if(!forced && (p===1 || ((x-460)**2+(z+172)**2<94**2) || ((x-498)**2+(z-836)**2<52**2)))return
    occupied.add(key)
    props.trees.push(forced?{x,z,size,mapped:true}:{x,z,size})
  }
  const rng=random(ox*13521+oz+1282)
  for(const [type,u,v,extra] of data[4]){
    const [x,z]=stopBeside(ox+u*.1,oz+v*.1)
    if(isMouth(x,z))continue
    if(type===1)addTree(x,z,clamp(+extra||7+rng()*6.5,4.2,34),true)
    else props.street.push({kind:type,x,z,label:extra})
  }
  for(const [type,w,pts] of data[3]){
    if((type<=2&&w>=12)||type===11){
      const p=decode(pts,ox,oz)
      for(let i=1;i<p.length;i++){
        const a=p[i-1],b=p[i],l=Math.hypot(b.x-a.x,b.z-a.z)
        if(type===11){
          for(let d=3;d<l;d+=7.8+rng()*1.5)addTree(mix(a.x,b.x,d/l),mix(a.z,b.z,d/l),7+rng()*6,true)
        }else if(l>7&&!isMouth((a.x+b.x)*.5,(a.z+b.z)*.5)&&!onRailway(heights,(a.x+b.x)*.5,(a.z+b.z)*.5))props.walks.push({ax:a.x,az:a.z,bx:b.x,bz:b.z})
      }
    }
  }
  if(areas.some(([typ])=>typ>=1&&typ<=3)){
    for(let u=1;u<TILE;u+=8)for(let v=1;v<TILE;v+=8){
      const x=u+rng()*8,z=v+rng()*8
      const offset=(z|0)*TILE+(x|0)
      const p=samples[offset]
      if(p!==5&&p!==2)continue
      if(rng()>(p===5?.65:.16))continue
      if(samples[offset+1]===4||samples[offset-1]===4||samples[offset+512]===4||samples[offset-512]===4)continue
      if(tended(ox+x,oz+z)||airside(ox+x,oz+z))continue
      addTree(ox+x,oz+z,p===5?9+rng()*9:5+rng()*8)
    }
  }
  const islands=medians[ox/TILE+'_'+oz/TILE]
  if(islands){
    // Paint after seeding the existing mapped trees. Keep the original
    // random stream for the rest of the district.
    ctx.fillStyle='#0cec00'
    for(const shape of islands[0]){
      path(ctx,shape);ctx.fill()
      let x0=TILE,x1=0,z0=TILE,z1=0
      for(let k=0;k<shape.length;k+=2){
        const x=shape[k]*.1,z=shape[k+1]*.1
        x0=Math.min(x0,x);x1=Math.max(x1,x)
        z0=Math.min(z0,z);z1=Math.max(z1,z)
      }
      for(let z=Math.floor(z0);z<z1;z++)for(let x=Math.floor(x0);x<x1;x++){
        if(ctx.isPointInPath((x+.5)*scale,(z+.5)*scale))samples[z*TILE+x]=2
      }
    }
  }
  // Apply visual wear only after extracting gameplay/placement data.
  // Residue, soil and contact shade collect where asphalt meets the curb.
  // Multiply the occlusion channel only after reading the physical surface.
  ctx.save()
  ctx.globalCompositeOperation='multiply'
  if(ctx.globalCompositeOperation==='multiply'){
    for(const edge of (islands?edges.concat(islands[1]):edges)){
      path(ctx,edge,false)
      ctx.lineWidth=1.74;ctx.strokeStyle='#ffe7ff';ctx.stroke()
      ctx.lineWidth=.72;ctx.strokeStyle='#ffcaff';ctx.stroke()
    }
  }
  ctx.restore()
  if(streets?.length){
    streetGround(ctx,streets,ox,oz)
    // The lanes have just wiped the texels they share with the shoulder.
    shoulders(ctx,fast,ASPHALT,.4)
  }
  if(wear?.length)roadWear(ctx,wear)
  assemblyPad(ctx,areas,ox,oz,path)
  // The footways of the lanes beside a ramp reach across it and have just
  // filled in the opening. Nothing may be painted after this.
  portals(ox,oz,ctx)
  return {mask:q.transferToImageBitmap(),samples}
}
function addWater(ox:number,oz:number,heights:Heights,water:Shape[],street:Builder,beaches:Shape[]){
  const batch=new TileBuilder()
  for(const shape of water){
    const flat:number[]=[],holes:number[]=[],points:P[]=[]
    for(const line of rings(shape)){
      if(line.length<6)continue
      if(flat.length)holes.push(points.length)
      const first=points.length
      flat.push(...line)
      for(let j=0;j<line.length;j+=2){
        const x=ox+line[j]*.1,z=oz+line[j+1]*.1
        points.push([x,Math.max(SEA,heights.at(x,z)-2.12),z])
      }
      shore(line,shape,water,points,first,heights,street,beaches)
    }
    const triangles=earcut(flat,holes)
    for(let i=0;i<triangles.length;i+=3)batch.tri(points[triangles[i]],points[triangles[i+1]],points[triangles[i+2]],0xffffff,0,UP)
  }
  return batch.finish()
}
// Cells of 4 m that the concrete edge of the motorway lies in or touches. Wide
// triangles of ground on a bank would come up through it there.
const verge=new Uint8Array(128*128)
function markVerge(fast:FastEdge[]){
  verge.fill(0)
  for(const e of fast){
    const n=Math.ceil(Math.hypot(e.bx-e.ax,e.bz-e.az)/2)||1
    for(let i=0;i<=n;i++)for(const o of [-.4,.9]){
      const x=e.ax+(e.bx-e.ax)*i/n+e.nx*o,z=e.az+(e.bz-e.az)*i/n+e.nz*o
      if(x>=0&&z>=0&&x<TILE&&z<TILE)verge[(z>>2)*128+(x>>2)]=1
    }
  }
}
function onVerge(a:P,b:P){
  const cell=(v:number)=>(((v%TILE)+TILE)%TILE)>>2,x=cell(Math.min(a[0],b[0])+.01),z=cell(Math.min(a[2],b[2])+.01)
  const u=Math.max(x,cell(Math.max(a[0],b[0])-.01)),v=Math.max(z,cell(Math.max(a[2],b[2])-.01))
  for(let j=z;j<=v;j++)for(let i=x;i<=u;i++)if(verge[j*128+i])return true
  return false
}
function upper(a:P,b:P,c:P,heights:Heights,batch:Builder,depth=0){
  // Subdivide long edges so islands follow the same smooth surface as the wheel probes.
  let d=(a[0]-b[0])**2+(a[2]-b[2])**2,e=(b[0]-c[0])**2+(b[2]-c[2])**2,f=(c[0]-a[0])**2+(c[2]-a[2])**2
  const cx=(a[0]+b[0]+c[0])/3,cz=(a[2]+b[2]+c[2])/3,edge=onBrankovaBank(cx,cz),bank=edge||onBank(cx,cz)||!!heights.relief?.steep(cx-1,cz-1),rail=!bank&&nearRailway(cx,cz,0)&&banked(heights,cx,cz),fine=!bank&&(rail||onFoot(cx,cz)||!!heights.relief?.uneven(cx-1,cz-1,true))
  if(!bank&&!fine&&Math.max(d,e,f)<=121){
    // Judged for each side by itself, so that the triangle across it splits it
    // as well and no crack opens between them.
    if(d>12&&!onVerge(a,b))d=0
    if(e>12&&!onVerge(b,c))e=0
    if(f>12&&!onVerge(c,a))f=0
  }
  const near=!bank&&!fine&&Math.max(d,e,f)<=121
  if(depth<(bank?18:fine||near?14:10)&&Math.max(d,e,f)>(edge?2:bank?3:fine||near?12:121)){
    if(e>d&&e>f){const v=a;a=b;b=c;c=v}
    else if(f>d){const v=c;c=b;b=a;a=v}
    const x=(a[0]+b[0])/2,z=(a[2]+b[2])/2,m:P=[x,heights.at(x,z)+CURB,z]
    upper(c,a,m,heights,batch,depth+1);upper(b,c,m,heights,batch,depth+1)
  }else if(rail)carved(a,b,c,1,heights,batch)
  else batch.tri(a,b,c,0xffffff,1,UP)
}
/** One triangle of ground, parted at the walls and edges of the railway bank. */
function carved(a:P,b:P,c:P,type:number,heights:Heights,m:Builder){
  const lift=([x,y,z]:P):P=>[x,y+CURB,z]
  carve([a,b,c],(x,z,side)=>heights.at(x,z,side),(p,q,r,side)=>{
    const k=m.size
    m.tri(lift(p),lift(q),lift(r),0xffffff,type,UP)
    for(let i=0;i<3;i++)sides.set(k+i,side)
  })
}
/** Which level of the ground each vertex beside a wall belongs to. */
const sides=new Map<number,number>()
function addLot(shape:Shape,ox:number,oz:number,heights:Heights,m:Builder){
  const flat:number[]=[],holes:number[]=[],p:P[]=[]
  for(const a of rings(shape)){
    if(a.length<6)continue
    if(flat.length)holes.push(flat.length/2)
    flat.push(...a)
    for(let j=0;j<a.length;j+=2){
      const x=ox+.1*a[j],z=oz+.1*a[j+1]
      p.push([x,heights.at(x,z)+CURB,z])
    }
  }
  const idx=earcut(flat,holes)
  for(let i=0;i<idx.length;i+=3)upper(p[idx[i]],p[idx[i+2]],p[idx[i+1]],heights,m)
}
/** A square that climbs enough for its two meshes to part. */
function hilly(heights:Heights,x:number,z:number){
  let low=1e9,high=-1e9
  for(let i=0;i<9;i++){
    const h=heights.at(x+i%3*16,z+Math.floor(i/3)*16)
    low=Math.min(low,h);high=Math.max(high,h)
  }
  return high-low>2.5
}
// On a bank the asphalt below a verge would show through it, since the two
// are cut into different triangles. Sink it wherever the verge covers it.
export function covered(ox:number,oz:number,step:number,parts:Shape[],tx:number,tz:number){
  const n=33,inside=new Uint8Array(n*n),row=new Uint8Array(n+1),x0=(ox-tx)*10,z0=(oz-tz)*10
  for(const part of parts){
    const lines=rings(part)
    for(let j=0;j<n;j++){
      // The outlines end with the square. Its far sides count as within.
      const z=z0+Math.min(j*10,319)
      // Every line of the outline that this row meets turns the points before it.
      let any=false
      row.fill(0)
      for(const a of lines)for(let k=0,q=a.length-2;k<a.length;q=k,k+=2){
        if(a[k+1]>z===a[q+1]>z)continue
        const u=(a[q]-a[k])*(z-a[k+1])/(a[q+1]-a[k+1])+a[k]-x0
        row[u>=319?n:Math.max(0,Math.ceil(u/10))]^=1;any=true
      }
      if(!any)continue
      for(let i=n-1,odd=row[n];i>=0;i--){
        if(odd)inside[j*n+i]=1
        odd^=row[i]
      }
    }
  }
  return (i:number,j:number)=>{
    // Every metre of the six triangles that meet here, in this square.
    for(let a=-step;a<=step;a++)for(let b=-step;b<=step;b++){
      const u=i*step+a,v=j*step+b
      if(Math.abs(a-b)<=step&&u>=0&&v>=0&&u<n&&v<n&&!inside[v*n+u])return false
    }
    return true
  }
}
/** Asphalt within the kerbs, four half-metre cells to a metre. The mask of the
 * ground paints whole squares and cannot tell a carriageway from a footway. */
function tarmac(cut:Map<number,Shape[]>,islands:Shape[]){
  const q=new OffscreenCanvas(TILE*2,TILE*2),ctx=q.getContext('2d',{willReadFrequently:true})!,out=new Uint8Array(TILE*TILE)
  ctx.scale(2,2)
  for(const i of cut.keys())ctx.fillRect(i%16*32,(i>>4)*32,32,32)
  ctx.globalCompositeOperation='destination-out'
  for(const shape of [...[...cut.values()].flat(),...islands]){path(ctx,shape);ctx.fill('evenodd')}
  const bytes=ctx.getImageData(0,0,TILE*2,TILE*2).data
  for(const i of cut.keys())for(let v=(i>>4)*64,z=v+64;v<z;v++)for(let u=i%16*64,x=u+64;u<x;u++)
    if(bytes[(v*TILE*2+u)*4+3]>127)out[(v>>1)*TILE+(u>>1)]|=1<<(v&1)*2+(u&1)
  return out
}
function square(ox:number,oz:number,step:number,type:number,heights:Heights,m:Builder,sunk?:(i:number,j:number)=>boolean){
  const n=32/step,rail=banked(heights,ox,oz)
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=ox+i*step,z=oz+j*step,k=m.size
    // Streets pass under the railway at their own level.
    const y=rail&&!type?Math.min(heights.at(x,z),heights.at(x,z,1)):heights.at(x,z)
    m.vert([x,y+(type?CURB:sunk?.(i,j)?-.8:0),z],UP,x,z,0xffffff,type)
    if(i>0&&j>0&&!(rail&&type))m.indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
  // Two squares cut a bank differently and part a little along their border.
  // Ground just below the verge, not sky, shows in the crack.
  if(sunk&&step<4)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(i&&j&&i<n-1&&j<n-1||!sunk(i,j)||!sunk(i+1,j)||!sunk(i,j+1)||!sunk(i+1,j+1))continue
    const k=m.size
    for(const [u,v] of [[i,j],[i+1,j],[i,j+1],[i+1,j+1]]){
      const x=ox+u*step,z=oz+v*step
      m.vert([x,heights.at(x,z)+CURB-.03,z],UP,x,z,0xffffff,1)
    }
    m.indices.push(k,k+2,k+3,k,k+3,k+1)
  }
  if(!rail||!type)return
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=ox+i*step,z=oz+j*step,a:P=[x,0,z],b:P=[x+step,0,z],c:P=[x+step,0,z+step],d:P=[x,0,z+step]
    carved(a,d,c,type,heights,m);carved(a,c,b,type,heights,m)
  }
}
function curbs(a:number[],ox:number,oz:number,heights:Heights,street:Builder) {
  let distance=0
  for(let j=2;j<a.length;j+=2){
    const x0=ox+a[j-2]/10,z0=oz+a[j-1]/10,x1=ox+a[j]/10,z1=oz+a[j+1]/10
    const l=Math.hypot(x1-x0,z1-z0)
    if(l<.02)continue
    const segs=Math.ceil(l/(heights.relief?.uneven(x0-1,z0-1,true)?2:4)),ux=-(z1-z0)/l*.102,uz=(x1-x0)/l*.102
    for(let s=0;s<segs;s++){
      const x=mix(x0,x1,s/segs),z=mix(z0,z1,s/segs),u=mix(x0,x1,(s+1)/segs),v=mix(z0,z1,(s+1)/segs)
      if(isMouth((x+u)*.5,(z+v)*.5))continue
      const ya=heights.at(x,z)+CURB+.017,yb=heights.at(u,v)+CURB+.017
      street.quad([x-ux,ya-.25,z-uz],[x-ux,ya,z-uz],[u-ux,yb,v-uz],[u-ux,yb-.25,v-uz],0xc4beb2,2,[distance,0,distance+l/segs,.22],.37)
      street.quad([u+ux,yb-.25,v+uz],[u+ux,yb,v+uz],[x+ux,ya,z+uz],[x+ux,ya-.25,z+uz],0xbcb8b0,2,[distance,0,distance+l/segs,.22],.37)
      street.quad([x-ux,ya,z-uz],[x+ux,ya,z+uz],[u+ux,yb,v+uz],[u-ux,yb,v-uz],0xeee9dc,2,[distance,0,distance+l/segs,.23])
      distance+=l/segs
    }
  }
}
export function terrain(ox:number,oz:number,heights:Heights,data:RawSurface,buildings:RawBuilding[],wear?:Float32Array,streets?:Float32Array,verges?:Float32Array,foot?:Float32Array,drives:number[][]=[]){
  const props:TerrainProps={trees:[],street:[],walks:[]}
  const lakes=data[2].filter(([type])=>type===4).map(([,shape])=>shape)
  const {edges:kerbs,fast}=fastEdges(bankCurbs(data[1],lakes),wear),edges=airfieldRim(kerbs,fast,ox,oz)
  markVerge(fast)
  const {mask,samples}=makeMask(ox,oz,data,edges,buildings,props,1024,heights,wear,fast,streets,verges,drives)
  sides.clear()
  const m=new TileBuilder(),street=new TileBuilder()
  const cut=new Map<number,Shape[]>()
  for(const [idx,...s] of data[0])cut.set(idx,s)
  for(let i=0;i<256;i++){
    const x=ox+(i%16)*32,z=oz+(i>>4)*32
    const parts=cut.get(i),step=gridStep(heights,x,z,!!parts)
    if(parts){
      square(x,z,step,0,heights,m,step<4||banked(heights,x,z)||hilly(heights,x,z)?covered(x,z,step,parts,ox,oz):undefined)
      for(const s of parts)addLot(s,ox,oz,heights,m)
    }else square(x,z,step,1,heights,m)
  }
  const islands=medians[ox/TILE+'_'+oz/TILE]
  if(islands){
    for(const ground of islands[0])addLot(ground,ox,oz,heights,m)
    for(const edge of islands[1])curbs(edge,ox,oz,heights,street)
  }
  roadHardware(street,heights,ox,oz,edges,cut,wear)
  for(const edge of edges)curbs(edge,ox,oz,heights,street)
  edgeStrip(fast,ox,oz,heights,street)
  const water=addWater(ox,oz,heights,lakes,street,data[2].filter(([k])=>k===9).map(([,s])=>s))
  const walls=mappedWalls(data[3],ox,oz,heights,streetRows(wear,foot),street)
  const floor=m.finish()
  // Use the same height samples on both sides of tile boundaries and every
  // duplicated vertex. The road grade now affects wet reflections as well as
  // driving. Normals are prepared in this worker, once per streamed tile.
  for(let i=0;i<floor.pos.length;i+=3){
    const x=floor.pos[i],z=floor.pos[i+2],side=nearRailway(x,z,0)?sides.get(i/3)??sideOf(x,z):0
    const dx=heights.at(x-6,z,side)-heights.at(x+6,z,side),dz=heights.at(x,z-6,side)-heights.at(x,z+6,side)
    const k=127/Math.sqrt(dx*dx+144+dz*dz)
    floor.norm[i]=Math.round(dx*k)
    floor.norm[i+1]=Math.round(12*k)
    floor.norm[i+2]=Math.round(dz*k)
  }
  return {floor,edge:street.finish(),water,mask,samples,tarmac:tarmac(cut,islands?.[0]??[]),props,walls}
}
