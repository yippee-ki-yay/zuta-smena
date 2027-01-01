// Finds room on the baked house fronts for the small real things that the flat
// pictures lack, and writes where each goes to native/baked/fronts.zsc, with
// their models from front-pieces.mts and the printed sheet fronts.png. Run it
// after bake.mts; it leaves all other files as they are.
//   node --import tsx native/tools/bake-fronts.mts [--near x,z,metres]
//
// Every front is drawn head on into a grid of 5 cm with the depth and the kind
// of what stands foremost. A thing only goes where that grid shows bare wall, so
// it cannot hang over a window, a sign, a door, a step back or a neighbour.
import './browser.mts'
import {root} from './browser.mts'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
import {Builder} from '../../src/mesh.ts'
import {Sheet,fill,number,pieces,type Piece} from './front-pieces.mts'

Object.setPrototypeOf((globalThis as any).self,globalThis)
await import('../../src/tile.worker.ts')
const {Roads,TILE}=await import('../../src/geo.ts')
const {landmarks}=await import('../../src/landmarks.ts')
const {wearPaths}=await import('../../src/motorway/edges.ts')
const {verges}=await import('../../src/city-trees/rows.ts')
const {groundPaths}=await import('../../src/city-things/streets.ts')
const {layouts,hasApartmentDetails}=await import('../../src/apartment-details.ts')
const {kits,cellOf}=await import('../../src/quarters/families.ts')
const {families}=await import('../../src/novi/families.ts')
const {NOVI}=await import('../../src/novi/families.ts')
void Builder

const baked=join(root,'native/baked'),began=Date.now()
const say=(...words:any[])=>console.log(((Date.now()-began)/1000).toFixed(1)+' s',...words)
const index=JSON.parse(readFileSync(join(baked,'city.json'),'utf8'))
const roads=await Roads.load()

// ---- every triangle near the streets ------------------------------------------------
/** What the eye meets first at a point of a front. */
const AIR=0,WALL=1,PANE=2,OTHER=3,PRINT=4
const names=['air','wall','pane','other','print'];void names
let size=0,room=1<<20
let P=new Float32Array(room*9),C=new Uint8Array(room),K=new Uint8Array(room),I=new Uint32Array(room),S=new Uint16Array(room),T=new Float32Array(room*6)
function grow(){
  room*=2;const bigger=<A extends Float32Array|Uint8Array|Uint16Array|Uint32Array>(a:A,n:number)=>{const b=new (a.constructor as any)(room*n);b.set(a);return b as A}
  P=bigger(P,9);C=bigger(C,1);K=bigger(K,1);I=bigger(I,1);S=bigger(S,1);T=bigger(T,6)
}
const isFacade=(k:number)=>k>0&&k<13||k>=NOVI&&k<NOVI+kits.length
const cellName=(k:number)=>k>=NOVI?kits[k-NOVI]?.name:''
const blank=(k:number)=>['brick','render','wall'].includes(cellName(k))
type Door={x:number;y:number;z:number;nx:number;nz:number;w:number;h:number;variant:number;/** 1 when the picture runs to the right as seen from the street, -1 when to the left. */side:number}
const doors:Door[]=[],printed:{x:number;y:number;z:number;nx:number;nz:number;w:number;h:number}[]=[]
// Level ground and whatever one can stand on, for the feet of pipes.
const floors=new Map<number,number[]>(),floorKey=(x:number,z:number)=>Math.floor(x/2)*100003+Math.floor(z/2)
interface Site {id:number;name:string;remove:Set<number>}
const sites:Site[]=[{id:0,name:'',remove:new Set()}]
function read(file:string,site:number){
  const bytes=readFileSync(join(baked,file)),n=bytes.readUInt32LE(4),head=JSON.parse(bytes.toString('utf8',8,8+n)),at=8+n,o=head.origin
  for(const part of head.meshes){
    const look=index.materials[part.material],role=look.role,finish=look.finish??0
    if(['tree','paint','water'].includes(role)||site&&part.lod!==0)continue
    const ground=role==='ground'||role==='street',from=at+part.at,faces=from+part.vertices*28
    const spots=part.instances?Array.from({length:part.instances.length/16},(_,k)=>part.instances.slice(k*16,k*16+16)):[undefined]
    for(const m of spots)for(let j=0;j<part.indices;j+=3){
      if(size===room)grow()
      const p=size*9;let n1=0,kind=0
      for(let c=0;c<3;c++){
        const v=from+bytes.readUInt32LE(faces+(j+c)*4)*28
        let x=bytes.readFloatLE(v),y=bytes.readFloatLE(v+4),z=bytes.readFloatLE(v+8)
        if(m)[x,y,z]=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]]
        P[p+c*3]=x+o[0];P[p+c*3+1]=y+o[1];P[p+c*3+2]=z+o[2]
        T[size*6+c*2]=bytes.readFloatLE(v+20);T[size*6+c*2+1]=bytes.readFloatLE(v+24)
        if(!c){kind=bytes.readUInt8(v+15);I[size]=bytes.readUInt8(v+16)<<16|bytes.readUInt8(v+17)<<8|bytes.readUInt8(v+18);n1=bytes.readInt8(v+13)}
      }
      const ax=P[p+3]-P[p],ay=P[p+4]-P[p+1],az=P[p+5]-P[p+2],bx=P[p+6]-P[p],by=P[p+7]-P[p+1],bz=P[p+8]-P[p+2]
      const ny=az*bx-ax*bz,area=Math.hypot(ay*bz-az*by,ny,ax*by-ay*bx)
      if(area<1e-7)continue
      if(Math.abs(ny)>.86*area){
        const x0=Math.min(P[p],P[p+3],P[p+6]),x1=Math.max(P[p],P[p+3],P[p+6]),z0=Math.min(P[p+2],P[p+5],P[p+8]),z1=Math.max(P[p+2],P[p+5],P[p+8])
        if(ground||n1>100&&x1-x0<60&&z1-z0<60)for(let a=Math.floor(x0/2);a<=Math.floor(x1/2);a++)for(let b=Math.floor(z0/2);b<=Math.floor(z1/2);b++){const key=a*100003+b;(floors.get(key)??floors.set(key,[]).get(key)!).push(ground?size:-size-1)}
      }
      if(ground){C[size]=255;size++;continue}
      K[size]=site?finish:role==='building'?kind:255;S[size]=site
      C[size]=site?role==='finish'?finish===1?PANE:[8,15,16,18,19].includes(finish)?OTHER:WALL:OTHER:
        role==='building'&&(isFacade(kind)&&cellName(kind)!=='hedge'||kind===0||kind===15)?WALL:OTHER
      size++
    }
  }
}
for(const t of index.tiles)read(`tiles/${t}.zsc`,0)
for(const l of index.landmarks)if(l.near){
  const own=(landmarks as any[]).find(m=>m.id===l.id)
  sites.push({id:sites.length,name:l.id,remove:new Set(own?.remove??[])});read(`landmarks/${l.id}.zsc`,sites.length-1)
}
say((size/1e6).toFixed(2),'million triangles')

// Doors and painted-on outdoor units are pictures on one quad each.
for(let t=0;t+1<size;t++){
  const k=K[t]
  if(S[t]||C[t]===255||!(k>=56&&k<=63||cellName(k)==='hedge'))continue
  const p=t*9,x=[P[p],P[p+3],P[p+6]],y=[P[p+1],P[p+4],P[p+7]],z=[P[p+2],P[p+5],P[p+8]]
  const y0=Math.min(...y),y1=Math.max(...y),d=Math.hypot(x[2]-x[0],z[2]-z[0])
  // quad() writes a, b, c and a, c, d: the first of the two has the diagonal a to c.
  if(Math.abs(x[0]-x[1])+Math.abs(z[0]-z[1])>.01||d<.3)continue
  const nx=-(z[2]-z[0])/d,nz=(x[2]-x[0])/d,at={x:(x[0]+x[2])/2,y:y0,z:(z[0]+z[2])/2,nx:-nx,nz:-nz,w:d,h:y1-y0}
  if(k<=63)doors.push({...at,variant:k-56,side:Math.sign((T[t*6+4]-T[t*6])*((x[2]-x[0])*at.nz-(z[2]-z[0])*at.nx))||1})
  else if(T[t*6]>.6&&Math.abs(d-.8)<.02&&Math.abs(y1-y0-.58)<.02)printed.push(at)
}
say(doors.length,'doors',printed.length,'plain outdoor units')

// ---- where houses and streets are -----------------------------------------------------
type Wall={id:number;ring:number;x1:number;z1:number;x2:number;z2:number;top:number}
const walls:Wall[]=[],grid=<A,>(cell:number)=>{
  const map=new Map<number,A[]>(),key=(a:number,b:number)=>a*100003+b
  return {add(v:A,x0:number,z0:number,x1:number,z1:number){for(let a=Math.floor(x0/cell);a<=Math.floor(x1/cell);a++)for(let b=Math.floor(z0/cell);b<=Math.floor(z1/cell);b++){const k=key(a,b),l=map.get(k);l?l.push(v):map.set(k,[v])}},
    near(x0:number,z0:number,x1=x0,z1=z0){const out=new Set<A>();for(let a=Math.floor(x0/cell);a<=Math.floor(x1/cell);a++)for(let b=Math.floor(z0/cell);b<=Math.floor(z1/cell);b++)for(const v of map.get(key(a,b))??[])out.add(v);return out}}
}
const wallGrid=grid<Wall>(8),houses=new Map<string,Wall[]>(),houseGrid=grid<string>(8),seen=new Set<string>()
for(const t of index.tiles)for(const w of JSON.parse(readFileSync(join(baked,`tiles/${t}.walls.json`),'utf8'))){
  const name=/^w(-?\d+)_(\d+)_\d+$/.exec(w.id)
  if(w.kind!=='wall'||!name||seen.has(w.id))continue
  seen.add(w.id);const v:Wall={id:+name[1],ring:+name[2],x1:w.x1,z1:w.z1,x2:w.x2,z2:w.z2,top:w.y+w.height-1.3}
  walls.push(v);wallGrid.add(v,Math.min(v.x1,v.x2),Math.min(v.z1,v.z2),Math.max(v.x1,v.x2),Math.max(v.z1,v.z2))
  const key=name[1];houses.has(key)?houses.get(key)!.push(v):houses.set(key,[v])
}
for(const [key,list] of houses){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const w of list){a=Math.min(a,w.x1,w.x2);b=Math.min(b,w.z1,w.z2);c=Math.max(c,w.x1,w.x2);d=Math.max(d,w.z1,w.z2)}houseGrid.add(key,a,b,c,d)}
/** The house that covers this point of the plan, and how high it goes. */
function inside(x:number,z:number,not:Set<number>){
  let top=-1e9
  for(const key of houseGrid.near(x,z)){
    if(not.has(+key))continue
    let odd=false;const list=houses.get(key)!
    for(const w of list)if(w.z1>z!==w.z2>z&&x<(w.x2-w.x1)*(z-w.z1)/(w.z2-w.z1)+w.x1)odd=!odd
    if(odd)top=Math.max(top,list[0].top)
  }
  return top
}
const streets:{x:number;z:number;name:string;width:number}[]=[],streetGrid=grid<(typeof streets)[0]>(16)
for(const r of roads.roads){if(r.tunnel)continue
  for(const s of r.segments)for(let d=1;d<s.length+1.5;d+=3){const q=Math.min(d,s.length),v={x:s.a.x+s.dx*q,z:s.a.z+s.dz*q,name:r.name,width:r.width};streets.push(v);streetGrid.add(v,v.x,v.z,v.x,v.z)}}
const open=(ax:number,az:number,bx:number,bz:number,not:Set<number>)=>{
  for(const w of wallGrid.near(Math.min(ax,bx),Math.min(az,bz),Math.max(ax,bx),Math.max(az,bz))){
    if(not.has(w.id))continue
    const d=(bx-ax)*(w.z2-w.z1)-(bz-az)*(w.x2-w.x1);if(Math.abs(d)<1e-9)continue
    const s=((w.x1-ax)*(w.z2-w.z1)-(w.z1-az)*(w.x2-w.x1))/d,t=((w.x1-ax)*(bz-az)-(w.z1-az)*(bx-ax))/d
    if(s>0&&s<1&&t>=0&&t<=1)return false
  }
  return true
}
/** Metres to the nearest carriageway that sees this spot, or nothing. */
function street(x:number,z:number,nx:number,nz:number,not:Set<number>){
  const px=x+nx*.45,pz=z+nz*.45,reach=36
  const list=[...streetGrid.near(px-reach,pz-reach,px+reach,pz+reach)].map(s=>({s,d:Math.hypot(s.x-px,s.z-pz)})).filter(({s,d})=>d<reach&&((s.x-px)*nx+(s.z-pz)*nz)/Math.max(d,.01)>.2).sort((a,b)=>a.d-b.d)
  for(const {s,d} of list.slice(0,10))if(open(px,pz,s.x,s.z,not))return {d,name:s.name,x:s.x,z:s.z}
}
const nobody=new Set<number>()

// ---- pictures of facades: where their windows are -----------------------------------------
const art=join(root,'public/textures')
const pixels=async(name:string,flip:boolean)=>{let s=sharp(join(art,name+'.webp')).ensureAlpha();if(flip)s=s.flip();const {data,info}=await s.raw().toBuffer({resolveWithObject:true});return {data,w:info.width}}
const masks:Uint8Array[]=[]
for(const strip of ['novi-surfaces','quarter-surfaces']){const s=await pixels(strip,false),n=512*512*4;for(let at=0;at<s.data.length;at+=2*n)masks.push(Uint8Array.from({length:512*512},(_,j)=>s.data[at+n+j*4]))}
const {facadeNames}=await import('../../src/city-surfaces.ts')
const sheets=await Promise.all(facadeNames.slice(8).map(n=>pixels(n,true)))
const linear=(v:number)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}
/** Bottom left of a kit's picture on its sheet, in halves. */
const cellAt=(family:number)=>{const c=cellOf(kits[family] as any,family);return {bank:c>>2,x:c%2,y:1-Math.floor(c%4*.5)}}
/** Row 0 to 255 up, column 0 to 255: 255 a window, 128 render in the house's colour, 0 a part with its own. */
const mask=(family:number,col:number,row:number)=>{const c=cellAt(family);return masks[c.bank][(c.y*256+Math.min(255,Math.max(0,row)))*512+c.x*256+Math.min(255,Math.max(0,col))]}
function ink(family:number,c0:number,c1:number,r0:number,r1:number){
  const c=cellAt(family),{data,w}=sheets[c.bank],k=w/512,sum=[0,0,0];let n=0
  for(let y=Math.floor((c.y*256+r0)*k);y<(c.y*256+r1)*k;y+=2)for(let x=Math.floor((c.x*256+c0)*k);x<(c.x*256+c1)*k;x+=3){const o=(Math.min(w-1,y)*w+Math.min(w-1,x))*4;for(let j=0;j<3;j++)sum[j]+=linear(data[o+j]);n++}
  return sum.map(v=>v/Math.max(1,n)) as RGB
}
type RGB=[number,number,number]
interface Opening {x0:number;x1:number;y0:number;y1:number;bay:number;sill:number;box:number;side:number;rail:number;sillInk:RGB;boxInk:RGB;sideInk:RGB;railInk:RGB}
interface Cell {openings:Opening[][];units:{x0:number;x1:number;y0:number;y1:number;bay:number}[][]}
const cells=new Map<number,Cell>()
/** Windows of a kit by row of its sheet, in shares of three bays and of a storey. */
function cell(family:number):Cell{
  const known=cells.get(family);if(known)return known
  const out:Cell={openings:[[],[]],units:[[],[]]},name=kits[family].name
  for(const row of [0,1]){
    const at=(c:number,r:number)=>mask(family,c,row*128+r),share=(c0:number,c1:number,r0:number,r1:number,test:(v:number)=>boolean)=>{let n=0,all=0;for(let c=c0;c<=c1;c++)for(let r=r0;r<=r1;r++)if(c>=0&&c<256&&r>=0&&r<128){all++;if(test(at(c,r)))n++}return all?n/all:0}
    const dark=(v:number)=>v<40,group=(test:(v:number)=>boolean)=>{
      const mark=new Uint8Array(256*128),list:[number,number,number,number,number][]=[]
      for(let r=0;r<128;r++)for(let c=0;c<256;c++){
        if(mark[r*256+c]||!test(at(c,r)))continue
        const todo=[r*256+c];mark[todo[0]]=1;let a=c,b=c,d=r,e=r,n=0
        while(todo.length){const j=todo.pop()!,x=j%256,y=j>>8;n++;a=Math.min(a,x);b=Math.max(b,x);d=Math.min(d,y);e=Math.max(e,y)
          for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(u>=0&&u<256&&v>=0&&v<128&&!mark[v*256+u]&&test(at(u,v))){mark[v*256+u]=1;todo.push(v*256+u)}}
        if(n>60)list.push([a,b,d,e,n])
      }
      return list
    }
    if(blank(NOVI+family)||name==='hedge')continue
    for(const [a,b,d,e] of group(v=>v>200)){
      if(b-a<12||e-d<26)continue
      const o:Opening={x0:a/256,x1:(b+1)/256,y0:d/128,y1:(e+1)/128,bay:Math.floor((a+b)/2/256*3),sill:0,box:0,side:0,rail:0,sillInk:[.6,.59,.56],boxInk:[.66,.66,.63],sideInk:[.5,.5,.5],railInk:[.03,.03,.035]}
      // An iron rail across the lower half shows as stripes below the bar.
      let r=d-1,pale=0;while(r>=0&&share(a+2,b-2,r,r,v=>v<90)>.15&&(d-1-r<4||share(a+2,b-2,r,r,v=>v>150)>.15)){r--;pale++}
      if(pale>16){while(r>=0&&share(a+2,b-2,r,r,v=>v<90)>.15&&d-1-r<56)r--;o.rail=(d-1-r)/128;o.railInk=ink(family,a+2,b-2,row*128+d-4,row*128+d);o.y0=(r+1)/128}
      let low=Math.round(o.y0*128),k=0;if(share(a+1,b-1,low-1,low-1,dark)<.85)low--;while(k<15&&share(a+1,b-1,low-1-k,low-1-k,dark)>.85)k++
      if(k&&k<15){o.sill=k/128;o.sillInk=ink(family,a+1,b-1,row*128+low-k,row*128+low)}
      k=0;const up=share(a+1,b-1,e+1,e+1,dark)<.85?e+1:e;while(k<30&&share(a+1,b-1,up+1+k,up+1+k,dark)>.85)k++
      if(k>1&&k<30&&e+1+k<128){o.box=k/128;o.boxInk=ink(family,a+1,b-1,row*128+e+1,row*128+e+1+k)}
      const side=(s:number)=>{let k=0;const at=(j:number)=>share(s<0?a-1-j:b+1+j,s<0?a-1-j:b+1+j,d+4,e-4,dark),soft=at(0)<.85?1:0;while(k<30&&at(k+soft)>.85)k++;return k<30?k:0}
      k=Math.min(side(-1),side(1));if(k>1){o.side=k/256;o.sideInk=ink(family,a-k,a-1,row*128+d+6,row*128+e-6)}
      if(name==='investor'){o.sill=.06;o.box=.055;o.side=0;o.sillInk=o.boxInk=ink(family,a,b,row*128+e+2,row*128+e+7)}
      if(name==='clay'){o.sill=.02;o.box=.07;o.side=0;o.sillInk=[.55,.53,.5];o.boxInk=ink(family,a+2,b-2,row*128+e+3,row*128+e+8)}
      out.openings[row].push(o)
    }
    for(const [a,b,d,e,n] of group(dark)){const w=(b-a+1)/256,h=(e-d+1)/128;if(w>.05&&w<.13&&h>.17&&h<.34&&n>(b-a+1)*(e-d+1)*.6)out.units[row].push({x0:a/256,x1:(b+1)/256,y0:(h>.24?d+(h-.235)*128:d)/128,y1:(e+1)/128,bay:Math.floor((a+b)/2/256*3)})}
  }
  cells.set(family,out);return out
}
const f=Math.fround,fr=(v:number)=>f(v-Math.floor(v))
/** room_seed in common.wesl, in the same 32 bits. */
function seed(x:number,y:number):RGB{
  let a=fr(f(f(x)*f(.1031))),b=fr(f(f(y)*f(.1030))),c=fr(f(f(x)*f(.0973)))
  const d=f(f(f(a*f(b+f(33.33)))+f(b*f(a+f(33.33))))+f(c*f(c+f(33.33))));a=f(a+d);b=f(b+d);c=f(c+d)
  return [fr(f(f(a+b)*c)),fr(f(f(a+c)*b)),fr(f(f(b+c)*a))]
}
const slabs=families.length,rowOf=(family:number,bay:number,storey:number)=>{const fixed=(kits[family] as any).row;return fixed??(seed(bay+family*0+cellOf(kits[family] as any,family)*7,storey+3)[1]>=.5?1:0)}
// Old sheets, measured on a 434 unit square. See apartment-details.ts.
const padX=434*.007,spanX=434-2*padX,spanY=217*(1-2*.009)
/** What the picture shows here. */
function picture(kind:number,u:number,v:number){
  const storey=Math.floor(v*2+.0001),up=v*2-storey
  if(kind>=NOVI){
    const family=kind-NOVI;if(blank(kind))return WALL
    const m=mask(family,Math.floor((u-Math.floor(u))*256),rowOf(family,Math.floor(u*3),storey)*128+Math.floor(Math.min(.999,Math.max(0,up))*128))
    return m>200?PANE:m<40?PRINT:WALL
  }
  const plan=layouts[kind-1];if(!plan)return PRINT
  const x=padX+(u-Math.floor(u))*spanX,upper=((storey%2)+2)%2,y=217+(upper?0:spanY)-up*spanY,[top,base]=plan.rows[upper]
  const old=kind<5,metre=spanX/9
  for(const [a,b] of plan.bays){if(x>a-3&&x<b+3&&y>top-3&&y<base+4)return PANE;if(x>a-metre*.3&&x<b+metre*.3&&y>top-(old?34:8)&&y<base+(old?22:8))return PRINT}
  if((kind===6||kind===7)&&x>140&&x<295)return PRINT
  if(kind===8&&x>78&&x<150&&!upper)return PRINT
  if(kind===6&&(x>68&&x<138&&!upper||x>245&&x<304&&upper))return PRINT
  return old&&(y<top-34||y>base+22)&&(up<.07||up>.93)?PRINT:WALL
}

// ---- fronts --------------------------------------------------------------------------------
interface Face {
  site:number;kind:number;nx:number;nz:number;rx:number;rz:number;d:number
  x0:number;x1:number;y0:number;y1:number;area:number;tri:number[]
  /** u and v of the picture at x along and height y. */
  u0:number;ux:number;v0:number;vy:number
}
const buckets=new Map<string,number[]>(),bins=grid<number>(4),grounds=grid<number>(8)
say('sorting')
{
  for(let t=0;t<size;t++){
    if(C[t]===255){const p=t*9;grounds.add(t,Math.min(P[p],P[p+3],P[p+6]),Math.min(P[p+2],P[p+5],P[p+8]),Math.max(P[p],P[p+3],P[p+6]),Math.max(P[p+2],P[p+5],P[p+8]));continue}
    const p=t*9,ax=P[p+3]-P[p],ay=P[p+4]-P[p+1],az=P[p+5]-P[p+2],bx=P[p+6]-P[p],by=P[p+7]-P[p+1],bz=P[p+8]-P[p+2]
    bins.add(t,Math.min(P[p],P[p+3],P[p+6]),Math.min(P[p+2],P[p+5],P[p+8]),Math.max(P[p],P[p+3],P[p+6]),Math.max(P[p+2],P[p+5],P[p+8]))
    if(C[t]!==WALL||!S[t]&&!(isFacade(K[t])||K[t]===15)||S[t]&&K[t]>9&&K[t]!==12)continue
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)
    if(l<.004||Math.abs(ny)>.02*l)continue
    // Tile quads wind the other way round: a, up, c seen from the street.
    const turn=S[t]?1:1;nx*=turn/l;nz*=turn/l
    const a=Math.atan2(nz,nx),q=Math.round(a*180/Math.PI*2),d=P[p]*nx+P[p+2]*nz
    const key=S[t]+'/'+(S[t]?0:K[t])+'/'+((q+720)%720)+'/'+Math.round(d*25);const list=buckets.get(key);list?list.push(t):buckets.set(key,[t])
  }
}
const faces:Face[]=[]
for(const list of buckets.values()){
  let area=0;const first=list[0]*9
  for(const t of list){const p=t*9;area+=Math.hypot(...crossed(p))/2}
  if(area<5)continue
  const n=crossed(list.reduce((a,b)=>Math.hypot(...crossed(a*9))>Math.hypot(...crossed(b*9))?a:b)*9),l=Math.hypot(n[0],n[2]),nx=n[0]/l,nz=n[2]/l,rx=nz,rz=-nx;void first
  // Join what touches: by extents, over gaps of a shop front or a window bay.
  let parts=list.map(t=>{const p=t*9,x=[0,3,6].map(k=>P[p+k]*rx+P[p+k+2]*rz),y=[P[p+1],P[p+4],P[p+7]],tri=[t]
    const w=x[1]-x[0],W=x[2]-x[0],h=y[1]-y[0],H=y[2]-y[0],det=w*H-W*h,u=[T[t*6],T[t*6+2],T[t*6+4]],v=[T[t*6+1],T[t*6+3],T[t*6+5]]
    const ux=((u[1]-u[0])*H-(u[2]-u[0])*h)/det,vy=((v[2]-v[0])*w-(v[1]-v[0])*W)/det
    return {x0:Math.min(...x),x1:Math.max(...x),y0:Math.min(...y),y1:Math.max(...y),area:Math.abs(det)/2,tri,ux,vy,ua:u[0]-ux*x[0],va:v[0]-vy*y[0],site:S[t],big:Math.abs(det)/2}})
  parts.sort((a,b)=>b.area-a.area)
  const done:typeof parts=[]
  for(const p of parts.slice(0,6000)){
    let home:(typeof parts)[0]|undefined
    for(let j=0;j<done.length;j++){const q=done[j],gap=S[list[0]]?.4:.08
      if(q.x0>p.x1+gap||p.x0>q.x1+gap||q.y0>p.y1+gap||p.y0>q.y1+gap)continue
      const mid=(p.x0+p.x1)/2
      if(!p.site&&K[list[0]]!==15&&Math.abs(q.ua+q.ux*mid-p.ua-p.ux*mid)>.02)continue
      if(!home)home=q
      const other=p===home?q:home===q?p:q
      if(other!==home){home.x0=Math.min(home.x0,other.x0);home.x1=Math.max(home.x1,other.x1);home.y0=Math.min(home.y0,other.y0);home.y1=Math.max(home.y1,other.y1);home.area+=other.area;home.tri.push(...other.tri);if(other!==p)done.splice(j--,1)}
    }
    if(!home)done.push(p)
  }
  for(const p of done){
    if(p.area<4||p.x1-p.x0<1.2||p.y1-p.y0<2.3||p.x1-p.x0>140)continue
    const t=list[0],P0=p.tri[0]*9
    faces.push({site:S[t],kind:S[t]?0:K[t],nx,nz,rx,rz,d:P[P0]*nx+P[P0+2]*nz,x0:p.x0,x1:p.x1,y0:p.y0,y1:p.y1,area:p.area,tri:p.tri,u0:p.ua,ux:p.ux,v0:p.va,vy:p.vy})
  }
}
function crossed(p:number):[number,number,number]{const ax=P[p+3]-P[p],ay=P[p+4]-P[p+1],az=P[p+5]-P[p+2],bx=P[p+6]-P[p],by=P[p+7]-P[p+1],bz=P[p+8]-P[p+2];return [ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx]}
say(faces.length,'fronts',faces.filter(f=>f.site).length,'of landmarks')

// ---- one front as a grid ---------------------------------------------------------------------
const CELL=.05,FAR=1.6
interface Grid {f:Face;w:number;h:number;x0:number;y0:number;depth:Float32Array;what:Uint8Array;kind:Uint8Array;used:Uint8Array;seen:Uint8Array;foot:Float32Array;road:number;street?:{name:string;x:number;z:number};house:number}
const spot=(f:Face,x:number,out=0)=>[f.nx*(f.d+out)+f.rx*x,f.nz*(f.d+out)+f.rz*x] as const
/** Height of what one stands on here, looking down from `y`. */
function ground(x:number,z:number,y:number){
  let g=-1e9;const near=floors.get(floorKey(x,z))??[],heights:number[]=[]
  for(const code of near){
    const paved=code>=0,t=paved?code:-code-1,p=t*9
    const ax=P[p],az=P[p+2],bx=P[p+3]-ax,bz=P[p+5]-az,cx=P[p+6]-ax,cz=P[p+8]-az,d=bx*cz-bz*cx
    if(Math.abs(d)<1e-9)continue
    const u=((x-ax)*cz-(z-az)*cx)/d,v=(bx*(z-az)-bz*(x-ax))/d
    if(u<-.01||v<-.01||u+v>1.01)continue
    const q=P[p+1]+u*(P[p+4]-P[p+1])+v*(P[p+7]-P[p+1])
    if(paved){if(q<y&&q>g)g=q}else heights.push(q)
  }
  if(g<-1e8)g=roads.land.at(x,z)+.1
  for(const q of heights)if(q>g&&q<g+1.3&&q<y)g=Math.max(g,q)
  return g
}
function look(f:Face):Grid|undefined{
  const own=f.site?sites[f.site].remove:nobody,wide=f.x1-f.x0,n=Math.max(3,Math.ceil(wide/2)),views=Array.from({length:n},(_,k)=>{const x=f.x0+wide*(k+.5)/n,[a,b]=spot(f,x);return street(a,b,f.nx,f.nz,own)})
  const first=views.filter(v=>v).sort((a,b)=>a!.d-b!.d)[0]
  if(!first)return
  const w=Math.ceil(wide/CELL),foot=new Float32Array(w);let low=f.y0
  for(let c=0;c<w;c++){const x=f.x0+(c+.5)*CELL;if(c%4===0){const [a,b]=spot(f,x,.16);foot[c]=ground(a,b,f.y0+2.5)}else foot[c]=foot[c-1];if(foot[c]>f.y0-5)low=Math.min(low,foot[c])}
  const y0=low-.1,h=Math.ceil((Math.min(f.y1,y0+34)+.5-y0)/CELL),size2=w*h
  const g:Grid={f,w,h,x0:f.x0,y0,depth:new Float32Array(size2).fill(-9),what:new Uint8Array(size2),kind:new Uint8Array(size2),used:new Uint8Array(size2),seen:new Uint8Array(size2),foot,road:first.d,street:first,house:0}
  const [ma,mb]=spot(f,(f.x0+f.x1)/2,-.4)
  g.house=f.site?f.site*7919:houseAt(ma,mb)
  // Columns that a neighbour covers, and those that no street sees.
  for(let c=0;c<w;c+=4){
    const x=f.x0+Math.min(wide-.05,(c+2)*CELL),[a,b]=spot(f,x,.4),top=inside(a,b,own),view=views[Math.min(n-1,Math.floor((c+2)/w*n))]??views[Math.max(0,Math.floor(c/w*n)-1)]
    for(let k=c;k<Math.min(w,c+4);k++)for(let r=0;r<h;r++)if(view&&y0+r*CELL>top)g.seen[r*w+k]=1
  }
  const list=new Set<number>();for(let x=f.x0;x<f.x1+2;x+=2){const [a,b]=spot(f,Math.min(x,f.x1)),[c,d]=spot(f,Math.min(x,f.x1),FAR);for(const t of bins.near(Math.min(a,c)-.5,Math.min(b,d)-.5,Math.max(a,c)+.5,Math.max(b,d)+.5))list.add(t)}
  for(const t of list){
    const p=t*9,X=[0,3,6].map(k=>(P[p+k]*f.rx+P[p+k+2]*f.rz-f.x0)/CELL),Y=[1,4,7].map(k=>(P[p+k]-y0)/CELL),Z=[0,3,6].map(k=>P[p+k]*f.nx+P[p+k+2]*f.nz-f.d)
    const z0=Math.min(...Z),z1=Math.max(...Z);if(z1<-.5||z0>FAR)continue
    const c0=Math.max(0,Math.floor(Math.min(...X)-.5)),c1=Math.min(w-1,Math.ceil(Math.max(...X)-.5)),r0=Math.max(0,Math.floor(Math.min(...Y)-.5)),r1=Math.min(h-1,Math.ceil(Math.max(...Y)-.5))
    if(c0>c1||r0>r1)continue
    const det=(X[1]-X[0])*(Y[2]-Y[0])-(X[2]-X[0])*(Y[1]-Y[0]),flat=Math.abs(det)<.02
    const ea=[Y[1]-Y[2],X[2]-X[1]],eb=[Y[2]-Y[0],X[0]-X[2]],slack=(e:number[])=>(Math.abs(e[0])+Math.abs(e[1]))*.5/Math.max(Math.abs(det),1e-9)
    const sa=slack(ea),sb=slack(eb),sc=slack([ea[0]+eb[0],ea[1]+eb[1]])
    const photo=C[t]===WALL&&!S[t]&&isFacade(K[t])&&!blank(K[t])
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      let z=z1
      if(!flat){const x=c+.5,y=r+.5,a=(ea[0]*(x-X[2])+ea[1]*(y-Y[2]))/det,b=(eb[0]*(x-X[2])+eb[1]*(y-Y[2]))/det,d=1-a-b
        if(a<-sa||b<-sb||d<-sc)continue
        z=Math.min(z1,Math.max(z0,a*Z[0]+b*Z[1]+d*Z[2]))}
      else if(z1-z0>.02&&c1-c0>1&&r1-r0>1)continue
      if(z<-.5||z0>FAR)continue
      z=Math.min(z,FAR)
      const o=r*w+c
      if(z<g.depth[o]-.0015)continue
      // Of two in one plane the picture of a window counts, not the plaster.
      let what=C[t];if(photo){const x=f.x0+(c+.5)*CELL,y=y0+(r+.5)*CELL;if(Math.abs(z)<.02&&f.kind===K[t])what=picture(f.kind,f.u0+f.ux*x,f.v0+f.vy*y);else what=PRINT}
      if(z>g.depth[o]+.0015||what>g.what[o]){g.depth[o]=Math.max(z,g.depth[o]);g.what[o]=what;g.kind[o]=K[t]}
    }
  }
  return g
}
function houseAt(x:number,z:number){
  for(const key of houseGrid.near(x,z)){let odd=false;for(const w of houses.get(key)!)if(w.z1>z!==w.z2>z&&x<(w.x2-w.x1)*(z-w.z1)/(w.z2-w.z1)+w.x1)odd=!odd;if(odd)return +key}
  return Math.round(x/15)*100003+Math.round(z/15)
}
/** Whether all of this rectangle is bare wall: nothing before it, nothing placed, seen from a street. */
function bare(g:Grid,x0:number,x1:number,y0:number,y1:number,{on=1<<WALL,low=-.012,high=.014,unused=true}={}){
  const a=Math.floor((x0-g.x0)/CELL+.01),b=Math.ceil((x1-g.x0)/CELL-.01),c=Math.floor((y0-g.y0)/CELL+.01),d=Math.ceil((y1-g.y0)/CELL-.01)
  if(a<0||b>g.w||c<0||d>g.h)return false
  for(let r=c;r<d;r++)for(let k=a;k<b;k++){const o=r*g.w+k;if(!(on>>g.what[o]&1)||g.depth[o]<low||g.depth[o]>high||unused&&g.used[o]||!g.seen[o])return false}
  return true
}
/** Whether there really is wall at this point, by its triangles and not by the grid. */
function solid(g:Grid,x:number,y:number){
  const f=g.f,[a,b]=spot(f,x)
  for(const t of bins.near(a,b)){
    const o=t*9,l=[0,3,6].map(k=>[P[o+k]*f.rx+P[o+k+2]*f.rz-x,P[o+k+1]-y,P[o+k]*f.nx+P[o+k+2]*f.nz-f.d]),d=(l[1][0]-l[0][0])*(l[2][1]-l[0][1])-(l[2][0]-l[0][0])*(l[1][1]-l[0][1]);if(Math.abs(d)<1e-9)continue
    const u=(-l[0][0]*(l[2][1]-l[0][1])+(l[2][0]-l[0][0])*l[0][1])/d,v=(-(l[1][0]-l[0][0])*l[0][1]+l[0][0]*(l[1][1]-l[0][1]))/d
    if(u>=0&&v>=0&&u+v<=1&&Math.abs(l[0][2]+u*(l[1][2]-l[0][2])+v*(l[2][2]-l[0][2]))<.013)return true
  }
  return false
}
function claim(g:Grid,x0:number,x1:number,y0:number,y1:number){
  for(let r=Math.max(0,Math.floor((y0-g.y0)/CELL));r<Math.min(g.h,Math.ceil((y1-g.y0)/CELL));r++)for(let k=Math.max(0,Math.floor((x0-g.x0)/CELL));k<Math.min(g.w,Math.ceil((x1-g.x0)/CELL));k++)g.used[r*g.w+k]=1
}
const at=(g:Grid,x:number,y:number)=>{const c=Math.floor((x-g.x0)/CELL),r=Math.floor((y-g.y0)/CELL);return c<0||r<0||c>=g.w||r>=g.h?-1:r*g.w+c}
const foot=(g:Grid,x:number)=>g.foot[Math.min(g.w-1,Math.max(0,Math.floor((x-g.x0)/CELL)))]

// ---- what stands where ------------------------------------------------------------------------
interface Place {piece:number;x:number;y:number;z:number;nx:number;nz:number;s:[number,number,number];ink:RGB;slot:number;group:number;floor:number}
const places:Place[]=[],sheet=new Sheet(),print=fill(sheet)
const index2=Object.fromEntries(pieces.map((p,k)=>[p.name,k])),stretches=pieces.map(p=>{for(let j=28;j<p.near.data.length;j+=32)if(p.near.data[j]||p.near.data[j+1]||p.near.data[j+2])return true;return false}),bounds=pieces.map(p=>reach(p))
/** Size at any scale: corner offsets and what the anchors add. */
function reach(p:Piece){const list:number[][]=[],seen=new Set<string>(),d=p.near.data;for(let j=0;j<d.length;j+=32){const v=[d.readFloatLE(j),d.readFloatLE(j+4),d.readFloatLE(j+8),d.readInt8(j+28)/2,d.readInt8(j+29)/2,d.readInt8(j+30)/2],key=v.map(q=>q.toFixed(2)).join();if(!seen.has(key)){seen.add(key);list.push(v)}}return list}
function extent(p:{piece:number;s:number[]}){const lo=[9,9,9],hi=[-9,-9,-9];for(const v of bounds[p.piece])for(let k=0;k<3;k++){const q=stretches[p.piece]?v[k]+v[k+3]*p.s[k]:v[k]*p.s[k];lo[k]=Math.min(lo[k],q);hi[k]=Math.max(hi[k],q)}return {lo,hi}}
interface Box {x:number;z:number;y0:number;y1:number;nx:number;nz:number;a:number;b:number;group:number}
const taken=grid<Box>(3);let groups=0,refused=0
const meet=(p:Box,q:Box)=>{
  if(p.y0>=q.y1||q.y0>=p.y1)return false
  const dx=q.x-p.x,dz=q.z-p.z
  for(const [ax,az] of [[p.nx,p.nz],[p.nz,-p.nx],[q.nx,q.nz],[q.nz,-q.nx]]){
    const r=(b:Box)=>b.a*Math.abs(ax*b.nz-az*b.nx)+b.b*Math.abs(ax*b.nx+az*b.nz)
    if(Math.abs(dx*ax+dz*az)>=r(p)+r(q))return false
  }
  return true
}
let cut=0
/** Whether any triangle of the city passes through this piece, from 3 cm before the wall on. */
function struck(p:Place,lo:number[],hi:number[],f:Face){
  const less=.022,c=lo.map((v,i)=>(Math.max(v+less,i===2?.028:-99)+hi[i]-less)/2),h=lo.map((v,i)=>(hi[i]-less-Math.max(v+less,i===2?.028:-99))/2);if(h.some(v=>v<=0))return false
  const mx=p.x+f.rx*c[0]+f.nx*c[2],mz=p.z+f.rz*c[0]+f.nz*c[2],ex=Math.abs(f.rx)*h[0]+Math.abs(f.nx)*h[2],ez=Math.abs(f.rz)*h[0]+Math.abs(f.nz)*h[2],my=p.y+c[1]
  for(const t of [...bins.near(mx-ex,mz-ez,mx+ex,mz+ez),...grounds.near(mx-ex,mz-ez,mx+ex,mz+ez)]){
    const o=t*9;if(Math.min(P[o+1],P[o+4],P[o+7])>=my+h[1]||Math.max(P[o+1],P[o+4],P[o+7])<=my-h[1])continue
    const v=[0,3,6].map(k=>{const x=P[o+k]-mx,z=P[o+k+2]-mz;return [x*f.rx+z*f.rz,P[o+k+1]-my,x*f.nx+z*f.nz]}),e=[0,1,2].map(k=>v[(k+1)%3].map((q,i)=>q-v[k][i]))
    const axes=[[1,0,0],[0,1,0],[0,0,1],cross(e[0],e[1]),...e.flatMap(q=>[[0,-q[2],q[1]],[q[2],0,-q[0]],[-q[1],q[0],0]])]
    if(!axes.some(a=>{const r=h[0]*Math.abs(a[0])+h[1]*Math.abs(a[1])+h[2]*Math.abs(a[2]),d=v.map(q=>q[0]*a[0]+q[1]*a[1]+q[2]*a[2]);return r>1e-9&&(Math.min(...d)>=r||Math.max(...d)<=-r)}))return true
  }
  return false
}
const cross=(a:number[],b:number[])=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
type Part=[name:string,x:number,y:number,z?:number,s?:[number,number,number],ink?:RGB|number,slot?:number]
const tone=(c:RGB|number|undefined):RGB=>c===undefined?[1,1,1]:typeof c==='number'?[c>>16,c>>8&255,c&255].map(linear) as RGB:c
/** Put up a few pieces that belong together, or none if one of them is in the way of others. */
function put(g:Grid,parts:Part[],inherited=false,some=false){
  const f=g.f,group=++groups,list:Place[]=[],boxes:Box[]=[]
  for(const [name,x,y,z=0,s=[1,1,1],ink,slot=0] of parts){
    const piece=index2[name];if(piece===undefined)throw new Error(name)
    const [px,pz]=spot(f,x,z),p:Place={piece,x:px,y,z:pz,nx:f.nx,nz:f.nz,s,ink:tone(ink),slot,group,floor:foot(g,x)},{lo,hi}=extent(p)
    const mx=(lo[0]+hi[0])/2,mz=(lo[2]+hi[2])/2,b:Box={x:px+f.rx*mx+f.nx*mz,z:pz+f.rz*mx+f.nz*mz,y0:y+lo[1]+.003,y1:y+hi[1]-.003,nx:f.nx,nz:f.nz,a:Math.max(.001,(hi[0]-lo[0])/2-.003),b:Math.max(.001,(hi[2]-lo[2])/2-.003),group}
    const r=Math.hypot(b.a,b.b);for(const q of taken.near(b.x-r,b.z-r,b.x+r,b.z+r))if(q.group!==group&&meet(b,q)){refused++;return false}
    if(!inherited&&name!=='wire-clip'&&struck(p,lo,hi,f)){cut++;if(some)continue;return false}
    list.push(p);boxes.push(b)
  }
  if(!list.length)return false
  places.push(...list);for(const b of boxes){const r=Math.hypot(b.a,b.b);taken.add(b,b.x-r,b.z-r,b.x+r,b.z+r)}
  return true
}
/** The same draw for the same thing on the same house, every time. */
const draw=(...n:number[])=>{let h=0x2545f491;for(const v of n){h=Math.imul(h^(v|0),0x9e3779b1);h^=h>>>15;h=Math.imul(h,0x85ebca6b);h^=h>>>13}return (h>>>0)/4294967296}
const choose=<A,>(list:readonly A[],r:number)=>list[Math.min(list.length-1,Math.floor(r*list.length))]
const spotSeed=(g:Grid,x:number,y:number)=>{const [a,b]=spot(g.f,x);return [Math.round(a*4),Math.round(b*4),Math.round(y*4)]}

const STONE=[0xfff8eb,0xf9e0b3,0xe7bfb5,0xe6decd,0xe0d0b4,0xc4c0b8,0xc4846e,0xe5e0d1,0x8babc0,0xdedbce,0xf6f3ea,0xe8d8bd]
const dim=(c:RGB,k:number)=>c.map(v=>v*k) as RGB
interface Window {x0:number;x1:number;y0:number;y1:number;level:number;o?:Opening;bar?:number;family:number;upper?:boolean;bay:number;storey:number;/** Top of its sill, and how far a box of flowers stands out on it. */ledge?:[number,number]}
/** The sill a landmark has below this window. */
function sillOf(g:Grid,w:Window):[number,number]|undefined{
  const f=g.f,o=at(g,(w.x0+w.x1)/2,w.y0-.08);if(o<0||g.depth[o]<.06||g.depth[o]>.3)return
  const tops=[.3,.5,.7].map(k=>{const [x,z]=spot(f,w.x0+(w.x1-w.x0)*k,g.depth[o]-.03);let best=-1e9
    for(const code of floors.get(floorKey(x,z))??[]){if(code>=0)continue;const p=(-code-1)*9,ax=P[p],az=P[p+2],bx=P[p+3]-ax,bz=P[p+5]-az,cx=P[p+6]-ax,cz=P[p+8]-az,d=bx*cz-bz*cx;if(Math.abs(d)<1e-9)continue
      const u=((x-ax)*cz-(z-az)*cx)/d,v=(bx*(z-az)-bz*(x-ax))/d;if(u<-.01||v<-.01||u+v>1.01)continue
      const y=P[p+1]+u*(P[p+4]-P[p+1])+v*(P[p+7]-P[p+1]);if(y<w.y0+.06&&y>w.y0-.3)best=Math.max(best,y)}
    return best})
  if(Math.max(...tops)-Math.min(...tops)<.01&&tops[0]>-1e8)return [tops[0]+.002,Math.max(.1,g.depth[o]+.02)]
}
function windows(g:Grid):Window[]{
  const f=g.f,out:Window[]=[]
  if(f.site){
    // Panes of a modelled house, joined over their glazing bars.
    const mark=new Uint8Array(g.w*g.h)
    for(let o=0;o<mark.length;o++){if(mark[o]||g.what[o]!==PANE||!g.seen[o])continue
      const todo=[o];mark[o]=1;let a=g.w,b=0,c=g.h,d=0
      while(todo.length){const q=todo.pop()!,x=q%g.w,y=(q-x)/g.w;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);for(const [u,v] of [[1,0],[2,0],[3,0],[-1,0],[-2,0],[-3,0],[0,1],[0,2],[0,-1],[0,-2]]){const X=x+u,Y=y+v;if(X>=0&&Y>=0&&X<g.w&&Y<g.h&&!mark[Y*g.w+X]&&g.what[Y*g.w+X]===PANE){mark[Y*g.w+X]=1;todo.push(Y*g.w+X)}}}
      const w={x0:g.x0+a*CELL,x1:g.x0+(b+1)*CELL,y0:g.y0+c*CELL,y1:g.y0+(d+1)*CELL}
      if(w.x1-w.x0<.5||w.y1-w.y0<.7||w.x1-w.x0>3.4||w.y1-w.y0>3)continue
      const floor=foot(g,(w.x0+w.x1)/2);out.push({...w,level:Math.floor((w.y0-floor+.4)/3.3),family:-1,bay:a,storey:c})}
    return out
  }
  if(!isFacade(f.kind)||blank(f.kind))return out
  const U=[f.u0+f.ux*f.x0,f.u0+f.ux*f.x1].sort((a,b)=>a-b),base=Math.round((f.v0+f.vy*f.y1)*2)-Math.round((f.y1-f.y0)*f.vy*2),V0=Math.floor((f.v0+f.vy*f.y0)*2+.02),V1=Math.ceil((f.v0+f.vy*f.y1)*2-.02);void base
  const X=(u:number)=>(u-f.u0)/f.ux,Y=(v:number)=>(v/2-f.v0)/f.vy
  const family=f.kind-NOVI
  if(family>=0){
    const plan=cell(family)
    for(let storey=V0;storey<V1;storey++)for(let bay=Math.floor(U[0]*3+.001);bay<U[1]*3-.001;bay++){
      const row=rowOf(family,bay,storey),third=((bay%3)+3)%3,turn=Math.floor(bay/3)
      for(const o of plan.openings[row])if(o.bay===third){const a=X(turn+o.x0),b=X(turn+o.x1);out.push({x0:Math.min(a,b),x1:Math.max(a,b),y0:Y(storey+o.y0),y1:Y(storey+o.y1),level:storey-V0,o,family,bay,storey})}
    }
    return out
  }
  const style=f.kind-1,plan=layouts[style],story=.5/f.vy,tile=1/Math.abs(f.ux)
  if(!plan||!hasApartmentDetails(style,story,tile))return out
  for(let storey=V0;storey<V1;storey++)for(let turn=Math.floor(U[0]);turn<U[1];turn++){
    const upper=((storey%2)+2)%2,[top,base,bar]=plan.rows[upper],up=(v:number)=>(217+(upper?0:spanY)-v)/spanY
    for(const [j,[l,r]] of plan.bays.entries()){const a=X(turn+(l-padX)/spanX),b=X(turn+(r-padX)/spanX);out.push({x0:Math.min(a,b),x1:Math.max(a,b),y0:Y(storey+up(base)),y1:Y(storey+up(top)),bar:bar?Y(storey+up(bar)):undefined,level:storey-V0,family:-1,upper:!!upper,bay:turn*3+j,storey})}
  }
  return out
}
const roofed=(g:Grid)=>{const f=g.f;for(const k of [.3,.5,.7]){const [x,z]=spot(f,f.x0+(f.x1-f.x0)*k,-.5);for(const t of bins.near(x,z))if(!S[t]&&K[t]===28){const p=t*9,y=Math.min(P[p+1],P[p+4],P[p+7]);if(Math.abs(y-f.y1)<.9)return true}}return false}
const BARS=new Set(['infill','slab','investor','house'])
const COAT=[0x3c403f,0x4b4136,0x5d625f,0x2f3b36]

function dressWindow(g:Grid,w:Window){
  const f=g.f,{x0,x1,y0,y1}=w,wide=x1-x0,mid=(x0+x1)/2,name=w.family>=0?kits[w.family].name:'',any=1<<WALL|1<<PRINT|1<<PANE
  if(wide<.35||!bare(g,x0+.06,x1-.06,y0+.06,y1-.06,{on:any}))return
  const r=draw(...spotSeed(g,mid,y0),5),house=draw(g.house,77)
  if(w.family<0){
    // The old sheets: casing, sash bars and a stone sill, as apartment-details.ts has them.
    const style=f.kind-1,modern=style>=5,inks=modern?[0xc3c4c0,0x909994,0xd8d6c7,0x9ea8ab]:style>=3?[0x504038,0x483a31,0x624c3c]:[0xdad5c8,0xbeb8a7]
    if(!bare(g,x0-.1,x1+.1,y0-.1,y1+.1,{on:any}))return
    const frame=choose(inks,house),stone=dim(tone(STONE[style]),.62),deep=modern?.05:.075,n=layouts[style].divisions??2,parts:Part[]=[
      ['sill',mid,y0-.05,0,[wide+.18,1,.17],stone],
      ['block',x0-.03,(y0+y1)/2,0,[.085,y1-y0+.12,deep],frame],['block',x1+.03,(y0+y1)/2,0,[.085,y1-y0+.12,deep],frame],['block',mid,y1+.03,0,[wide-.02,.085,deep],frame],['block',mid,y0+.028,0,[wide-.02,.055,deep],frame]]
    for(let k=1;k<n;k++)parts.push(['block',x0+wide*k/n,(y0+y1)/2,0,[.06,y1-y0-.06,.035],frame])
    if(w.bar)parts.push(['block',mid,w.bar,0,[wide-.06,.065,.045],frame])
    if(!modern)parts.push(['block',mid,y1+.115,0,[wide+.26,.07,.13],dim(tone(STONE[style]),.7)])
    if(modern&&r<.5)parts.push(['roller',mid,y1-.1,.0,[wide-.07,.2,.115],choose([0xf0eee5,0xc3c8cb,0xa39c8d,0x78928c],house)])
    if(put(g,parts,false,true)){claim(g,x0-.15,x1+.15,y0-.12,y1+.18);if(places.at(-1)!.group===groups&&places.slice(-parts.length).some(p=>p.group===groups&&pieces[p.piece].name==='sill'))w.ledge=[y0+.014,.125]}
    return
  }
  const o=w.o!,storey=.5/f.vy,sides=name==='investor'?.12:.05,parts:Part[]=[],low=o.sill?o.sill*storey:0
  // A sill where the picture paints one, and where a plain hole has none.
  w.ledge=undefined
  const sills=!['grid','travertine'].includes(name)&&y0-storeyBase(f,w)>.35
  if(sills&&bare(g,x0-.04,x1+.04,y0-.1,y0-.02,{on:any})){
    if(o.sill*storey>.09&&name!=='cottage')parts.push(['block',mid,y0-low/2,0,[wide+sides*2,low+.02,.085],dim(o.sillInk,.95)])
    else parts.push(['sill',mid,y0-.045,0,[wide+.12,1,.115],o.sill?o.sillInk:[.42,.41,.38]])
  }
  const flat_=seed(Math.floor((w.bay/3+.0001+(o.x0+o.x1)/2-Math.floor((o.x0+o.x1)/2*3)/3)*kits[w.family].windows)+11,w.storey+cellOf(kits[w.family] as any,w.family)),rolls=(kits[w.family] as any).rolls??1
  void flat_
  if(o.box*storey>.05&&bare(g,x0-.03,x1+.03,y1+.03,y1+o.box*storey-.03,{on:any})){
    const tall=o.box*storey
    if(tall>.11&&tall<.5&&name!=='cottage')parts.push([name==='investor'?'block':'roller',mid,y1+tall/2,0,[wide+(name==='investor'?.24:.05),tall+.025,name==='investor'?.075:.1],dim(o.boxInk,.95)])
    else if(tall<=.24)parts.push(['block',mid,y1+tall/2,0,[wide+.3,tall+.01,.13],dim(o.boxInk,.95)])
    if(rolls&&tall>.11&&name!=='investor'&&name!=='cottage')for(const x of [x0+.012,x1-.012])parts.push(['block-painted',x,(y0+y1)/2,0,[.03,y1-y0-.02,.03],dim(o.boxInk,.8)])
  }
  if(o.side){
    const s=o.side*3*(1/Math.abs(f.ux))/3
    if(s>.25&&bare(g,x0-s+.03,x1+s-.03,y0+.05,y1-.05,{on:any}))for(const k of [-1,1])parts.push(['leaf',k<0?x0-s/2:x1+s/2,(y0+y1)/2,.006,[s/.45,(y1-y0+.04)/1.4,1],dim(o.sideInk,1.15)])
    else if(s>.05&&bare(g,x0-.03,x1+.03,y0,y1,{on:any}))for(const k of [-1,1])parts.push(['block',k<0?x0-s/2:x1+s/2,(y0+y1)/2,0,[s+.01,y1-y0+.04,.05],o.sideInk])
  }
  const iron=(from:number,to:number,out:number,bars:number[],ink:RGB|number)=>{
    for(const y of [from,to])parts.push(['rail',mid,y,out,[wide+.06,1,1],ink])
    for(const x of bars)parts.push(['bar',x,(from+to)/2,out,[1,to-from,1],ink])
    for(const y of [from,to])for(const x of [x0-.02,x1+.02])parts.push(['stay',x,y,0,[1,1,out],ink])
  }
  if(o.rail*storey>.5){
    const top=y0+o.rail*storey,n=Math.round(wide/.11);iron(y0+.06,top-.05,.07,Array.from({length:n-1},(_,k)=>x0+wide*(k+1)/n),o.railInk);parts.push(['handrail',mid,top,.075,[wide+.08,1,1],o.railInk])
  }else if(w.level===0&&BARS.has(name)&&f.vy>.1&&y0-foot(g,mid)<2.4){
    // Where the shader paints its bars: every 13 cm of the bay.
    const axis=1/Math.abs(f.ux)/3,bars:number[]=[],X=(m:number)=>((w.bay+m/axis)/3-f.u0)/f.ux
    for(let m=.13;m<axis;m+=.13){const x=X(m);if(x>x0+.03&&x<x1-.03)bars.push(x)}
    iron(y0+.05,Math.min(y1,storeyBase(f,w)+.9*storey)-.04,.055,bars,choose([0x8f918b,0x3a3d3a,0xc9c8bf],house))
  }
  const shelf=parts[0]?.[0]==='sill'?.125:sills&&parts[0]?.[2]<y0?.1:0
  if(parts.length&&put(g,parts,false,true)){claim(g,x0-.1,x1+.1,y0-.1,y1+(o.box?o.box*storey:0)+.05);if(shelf&&places.slice(-parts.length).some(p=>p.group===groups&&Math.abs(p.y-parts[0][2])<.001)&&!o.rail&&!parts.some(p=>p[0]==='bar'))w.ledge=[y0+.014,shelf]}
}
const storeyBase=(f:Face,w:Window)=>(w.storey/2-f.v0)/f.vy

const counts:Record<string,number>={}
const did=(what:string,ok:boolean)=>{if(ok)counts[what]=(counts[what]??0)+1;return ok}
const grand=/parliament|royal|posta|marko|terazije$|nemanjina|albanija|moskva|balkan$|old-|tasmajdan|beogradjanka|slavija-ne-hilton|slavija-nw|sindikat|bulevar-tld|bulevar-ceska|bulevar-pelivan|stankovic|metropol|waterfront|biblioteka|court|railway/

/** A real unit over a painted or boxy one, with its drip. */
function unit(g:Grid,x:number,y:number,sx:number,sy:number,hose=true,low=false){
  const r=draw(...spotSeed(g,x,y),11),parts:Part[]=[[low?'unit-low':'unit-'+Math.floor(r*2.99),x,y,0,[sx,sy,1]]]
  const px=x-.33*sx,top=y-.28*sy
  let length=0;while(length<2.4&&bare(g,px-.05,px+.05,top-.25-length,top-.05-length,{on:1<<WALL|1<<PRINT}))length+=.2
  if(hose&&!low&&r>.4&&length>.5)parts.push(['hose',px,top-.02,0,[1,length,1]])
  return parts
}
const greys=[0x77766f,0x8b8579,0x5c5b56,0x9a9b95]
function dress(g:Grid){
  const f=g.f,wide=f.x1-f.x0,mark=f.site?sites[f.site].name:'',proud=grand.test(mark),wall=1<<WALL,plain=f.site>0||f.kind>12||f.kind>4||blank(f.kind),hist=!f.site&&f.kind<5
  const house=(k:number)=>draw(g.house,k),paint=toneOf(f),list=windows(g)
  for(const w of f.site?[]:list)dressWindow(g,w)
  // Outdoor units: the painted ones and the plain boxes become real.
  if(!f.site&&f.kind>=NOVI&&!blank(f.kind)){
    const family=f.kind-NOVI,storeyH=.5/f.vy,tile=1/Math.abs(f.ux)
    for(const w of new Set(list.map(w=>w.storey*4096+w.bay))){
      const bay=((w%4096)+4096)%4096,storey=(w-bay)/4096,third=bay%3,turn=Math.floor(bay/3)
      for(const u of cell(family).units[rowOf(family,bay,storey)])if(u.bay===third){
        const x=((turn+(u.x0+u.x1)/2)-f.u0)/f.ux,y=((storey+(u.y0+u.y1)/2)/2-f.v0)/f.vy,sx=Math.max(.9,Math.min(1.25,((u.x1-u.x0)*tile+.04)/.8)),sy=Math.max(.9,Math.min(1.3,((u.y1-u.y0)*storeyH+.05)/.56))
        if(bare(g,x-.36*sx,x+.36*sx,y-.25*sy,y+.25*sy,{on:wall|1<<PRINT})&&bare(g,x-.42*sx,x+.5*sx,y-.25*sy,y+.25*sy,{on:wall|1<<PRINT|1<<PANE,unused:false})&&(did('unit',put(g,unit(g,x,y,sx,sy)))||did('unit low',put(g,unit(g,x,y,sx,sy,false,true)))))claim(g,x-.55,x+.6,y-.65,y+.35)
      }
    }
  }
  for(const p of boxes(g)){
    if(at(g,p.x,p.y)<0||!g.seen[at(g,p.x,p.y)])continue
    // Encloses the old one, which shows again further off.
    if(did('unit over box',put(g,unit(g,p.x,p.y+.29,1.045,1.07),true)))claim(g,p.x-.5,p.x+.6,p.y-.4,p.y+.65)
  }
  for(const d of doorsOf(g))door(g,d,proud,house)
  pipes(g,house,proud,hist)
  if(!proud)for(const w of list){
    // Flowers on a sill, a line under a window, a unit beside one that has none.
    const r=(k:number)=>draw(...spotSeed(g,(w.x0+w.x1)/2,w.y0),k),mid=(w.x0+w.x1)/2,span=w.x1-w.x0
    if(w.level<1)continue
    if(r(1)<(hist?.1:.07)&&span>.95){
      const sill=f.site?sillOf(g,w):w.ledge
      if(sill&&bare(g,mid-.5,mid+.5,w.y0-.3,w.y0-.1,{on:wall|1<<PRINT|1<<PANE|1<<OTHER,low:-.02,high:.3,unused:false})&&bare(g,mid-.45,mid+.45,w.y0+.1,w.y0+.4,{on:1<<PANE|wall|1<<PRINT,low:-.5,high:.1,unused:false}))
        did('flowers',put(g,[['flowers-'+Math.floor(r(2)*4),mid,sill[0],0,[1,1,sill[1]]]]))
    }else if(r(3)<.05&&w.level<5&&plain&&bare(g,mid-1.04,mid+1.04,w.y0-1.02,w.y0-.16)){
      if(did('wash',put(g,[['wash-'+Math.floor(r(4)*4),mid,w.y0-.3]])))claim(g,mid-1.1,mid+1.1,w.y0-1.15,w.y0-.1)
    }else if(f.site&&r(5)<.16){
      const s=r(6)<.5?-1:1;for(const side of [s,-s]){const x=side<0?w.x0-.72:w.x1+.72,y=w.y0+.1;if(bare(g,x-.5,x+.55,y-.68,y+.36)){if(did('unit beside',put(g,unit(g,x,y,1,1))))claim(g,x-.6,x+.65,y-.75,y+.45);break}}
    }
    if(r(7)<.035&&w.level>1&&plain)for(const side of r(8)<.5?[-1,1]:[1,-1]){
      const x=side<0?w.x0-.42:w.x1+.42,y=w.y0+.55
      if(bare(g,x-.36,x+.4,y-.14,y+.66)){if(did('dish',put(g,[['dish',x,y]])))claim(g,x-.4,x+.45,y-.2,y+.7);break}
    }
    if(r(9)<.05&&plain)for(const side of [-1,1]){const x=side<0?w.x0-.22:w.x1+.22,y=w.y1-.05;if(bare(g,x-.12,x+.12,y-.12,y+.12)){if(did('flue',put(g,[[r(10)<.45?'flue':'vent',x,y,0,[1,1,1],0xd6d4ca]])))claim(g,x-.15,x+.15,y-.15,y+.15);break}}
  }
  wires(g,house,proud,hist,paint)
  low(g,house,proud,hist,paint)
}
const shades=new Map<Face,RGB>()
function toneOf(f:Face):RGB{
  const known=shades.get(f);if(known)return known
  let sum=[0,0,0],n=0;for(const t of f.tri.slice(0,60)){const c=I[t];sum=[sum[0]+(c>>16)/255,sum[1]+(c>>8&255)/255,sum[2]+(c&255)/255];n++}
  const v=sum.map(v=>v/n) as RGB;shades.set(f,v);return v
}
const unitGrid=grid<(typeof printed)[0]>(4);for(const p of printed)unitGrid.add(p,p.x,p.z,p.x,p.z)
function boxes(g:Grid){
  const f=g.f,out:{x:number;y:number}[]=[];if(f.site)return out
  const [a,b]=spot(f,f.x0),[c,d]=spot(f,f.x1)
  for(const p of unitGrid.near(Math.min(a,c)-.5,Math.min(b,d)-.5,Math.max(a,c)+.5,Math.max(b,d)+.5)){
    if(p.nx*f.nx+p.nz*f.nz<.999||Math.abs(p.x*f.nx+p.z*f.nz-f.d-.34)>.02)continue
    const x=p.x*f.rx+p.z*f.rz;if(x>f.x0&&x<f.x1)out.push({x,y:p.y})
  }
  return out
}
const doorGrid=grid<Door>(4);for(const p of doors)doorGrid.add(p,p.x,p.z,p.x,p.z)
function doorsOf(g:Grid){
  const f=g.f,out:{x:number;y:number;z:number;w:number;h:number;variant:number;side:number}[]=[];if(f.site)return out
  const [a,b]=spot(f,f.x0),[c,d]=spot(f,f.x1)
  for(const p of doorGrid.near(Math.min(a,c)-1,Math.min(b,d)-1,Math.max(a,c)+1,Math.max(b,d)+1)){
    const z=p.x*f.nx+p.z*f.nz-f.d,x=p.x*f.rx+p.z*f.rz
    if(p.nx*f.nx+p.nz*f.nz<.999||z>.1||z<-1.2||x<f.x0+.3||x>f.x1-.3)continue
    out.push({x,y:p.y,z,w:p.w,h:p.h,variant:p.variant,side:p.side})
  }
  return out
}
/** Where each door's picture has its handle, in shares of its width and height, and how long a pull is. */
const grips:([number,number,number,number]|undefined)[]=[[.56,.447,0,0xa98a50],[.555,.435,0,0xa98a50],,[.145,.455,0,0xb4b5b0],[.645,.49,.2,0xa98a50],[.35,.47,.21,0xc4c5c1],[.09,.5,0,0xe8e8e4],[.175,.53,.47,0xc4c5c1]]
function door(g:Grid,d:ReturnType<typeof doorsOf>[0],proud:boolean,house:(k:number)=>number){
  const o=at(g,d.x,d.y+d.h*.5);if(o<0||!g.seen[o])return
  const r=(k:number)=>draw(...spotSeed(g,d.x,d.y),k),old=d.variant<4,grip=grips[d.variant]
  if(grip){const x=d.x+d.w*(grip[0]-.5)*d.side,y=d.y+d.h*grip[1];did('handle',put(g,[grip[2]?['pull',x,y,d.z+.001,[1,d.h*grip[2]*.8,1],grip[3]]:['lever',x,y,d.z+.001,[-d.side,1,1],grip[3]]]))}
  const wall=1<<WALL|1<<PRINT
  // First free stretch of wall beside the frame, on either side.
  const beside=(w:number,y0:number,y1:number,from=.2,to=1.5)=>{for(let k=from;k<to;k+=.06)for(const s of r(2)<.5?[-1,1]:[1,-1]){const x=d.x+s*(d.w/2+k+w/2);if(bare(g,x-w/2-.03,x+w/2+.03,y0,y1,{on:wall}))return x}}
  if(r(3)<.7){const y=d.y+1.42,x=beside(.14,y-.2,y+.2);if(x!==undefined&&did('bells',put(g,[['intercom',x,y,0,[1,1,1],choose([0xb9bbb8,0x8f6f45,0x6e7072],house(3)),print.bells]])))claim(g,x-.1,x+.1,y-.22,y+.22)}
  if(r(4)<.5){const y=d.y+2.05,x=beside(.24,y-.2,y+.32);const kind=old?'lamp-lantern':r(5)<.5?'lamp-round':'lamp-tube';if(x!==undefined&&did('lamp',put(g,[[kind,x,y]])))claim(g,x-.15,x+.15,y-.22,y+.35)}
  if(!old&&!proud&&r(6)<.3){const y=d.y+1.3,x=beside(.74,y-.33,y+.33,.35,2.6);if(x!==undefined&&did('letters',put(g,[['letters',x,y,0,[1,1,1],choose([0x6b7275,0xa9a89f,0x3f5647,0x7a4a38],house(6)),print.names]])))claim(g,x-.4,x+.4,y-.35,y+.35)}
  if(!proud&&r(7)<.25){const y=d.y+1.55,x=beside(.24,y-.18,y+.18);if(x!==undefined&&did('notice',put(g,[['notice',x,y,0,[1,1,1],undefined,choose(print.papers,r(8))]])))claim(g,x-.14,x+.14,y-.2,y+.2)}
}
function pipes(g:Grid,house:(k:number)=>number,proud:boolean,hist:boolean){
  const f=g.f,metal=choose(greys,house(21)),H=f.y1-f.y0
  let had=false
  // The web game's bare tubes get a round skin, joints and clips.
  for(let c=1;c<g.w-1;c++){
    let n=0,lo=1e9,hi=-1e9;for(let r=0;r<g.h;r++){const o=r*g.w+c;if(g.kind[o]===65&&g.depth[o]>.13&&g.depth[o]<.175&&g.seen[o]){n++;lo=Math.min(lo,r);hi=Math.max(hi,r)}}
    if(n<50||n<(hi-lo)*.8)continue
    had=true
    // The middle of the tube to the centimetre, from its own corners.
    let sum=0,many=0;const [px,pz]=spot(f,g.x0+(c+.5)*CELL)
    for(const t of bins.near(px-.3,pz-.3,px+.3,pz+.3))if(!S[t]&&K[t]===65)for(let k=0;k<9;k+=3){const x=P[t*9+k]*f.rx+P[t*9+k+2]*f.rz,z=P[t*9+k]*f.nx+P[t*9+k+2]*f.nz-f.d;if(Math.abs(x-g.x0-(c+.5)*CELL)<.12&&z>.04&&z<.18){sum+=x;many++}}
    void sum;void many
    let a=1e9,b=-1e9;for(const t of bins.near(px-.3,pz-.3,px+.3,pz+.3))if(!S[t]&&K[t]===65)for(let k=0;k<9;k+=3){const x=P[t*9+k]*f.rx+P[t*9+k+2]*f.rz,z=P[t*9+k]*f.nx+P[t*9+k+2]*f.nz-f.d;if(Math.abs(x-g.x0-(c+.5)*CELL)<.12&&z>.04&&z<.18){a=Math.min(a,x);b=Math.max(b,x)}}
    const x=(a+b)/2,clear=(y:number)=>[-.1,.1].every(d=>{const o=at(g,x+d,y);return o>=0&&Math.abs(g.depth[o])<.016&&g.what[o]!==OTHER}),y0=Math.max(g.y0+lo*CELL,foot(g,x)+.06),y1=g.y0+(hi+1)*CELL,parts:Part[]=[['pipe',x,(y0+y1)/2,.11,[1,y1-y0,1],metal]]
    for(let y=y0+.9;y<y1-.3;y+=2.1)if(clear(y))parts.push(['clip',x,y,0,[1,1,.11],metal])
    if(did('pipe dressed',put(g,parts,true)))claim(g,x-.12,x+.12,y0-.1,y1)
    c+=4
  }
  // Towards the end of a front that has none, clear of every band that stands out less than 13 cm.
  if(had||proud||H<5||f.x1-f.x0<5||house(22)<.25||!f.site&&f.kind===15)return
  const on=1<<WALL|1<<PRINT
  const pitched=!f.site&&roofed(g)
  search:for(const side of house(23)<.5?[-1,1]:[1,-1])for(let k=.16;k<1.3;k+=.05){
    const x=side<0?f.x0+k:f.x1-k,base=foot(g,x);if(base<f.y0-3.5||base>f.y0+1.5)continue
    // Up from the pavement as far as the wall goes.
    let y=base+.02,out=0;const c0=Math.floor((x-.09-g.x0)/CELL),c1=Math.floor((x+.09-g.x0)/CELL);if(c0<0||c1>=g.w)continue
    let top=y
    up:for(;y<f.y1-.02;y+=CELL){const r=Math.floor((y-g.y0)/CELL);for(let c=c0;c<=c1;c++){const o=r*g.w+c;if(o>=g.depth.length||!(on>>g.what[o]&1)||g.depth[o]<-.02||g.depth[o]>.14||g.used[o]||!g.seen[o])break up;out=Math.max(out,g.depth[o])}top=y}
    if(f.y1-top>1.1||top-base<4.5)continue
    const z=Math.max(.085,out+.072),parts:Part[]=[['shoe',x,base+.02,0,[1,1,z],metal]]
    let end=top-.02
    // A gutter along the front of the eaves, and the bend back under them.
    const o=at(g,x,f.y1-.08),ledge=o<0?0:Math.max(0,g.depth[o])
    if(pitched&&ledge<.5&&f.x1-f.x0<45){
      let clear=true;for(let c=2;c<g.w-2;c++){const q=at(g,g.x0+(c+.5)*CELL,f.y1-.08);if(q<0||Math.abs(g.depth[q]-ledge)>.03||!g.seen[q])clear=false}
      if(clear){
        const lip=f.y1-.02;parts.push(['gutter',(f.x0+f.x1)/2,lip-.065,ledge+.004,[f.x1-f.x0-.03,1,1],metal])
        for(let q=f.x0+.4;q<f.x1-.2;q+=.9)parts.push(['gutter-strap',q,lip-.067,ledge+.002,[1,1,1],metal])
        if(ledge+.07>z+.03&&f.y1-top>.05){end=top-.52;parts.push(['swan',x,end,z,[1,.46,ledge+.07-z],metal],['pipe',x,(end+.46+lip-.05)/2,ledge+.07,[1,lip-.05-end-.46,1],metal])}
      }
    }
    parts.push(['pipe',x,(base+.36+end)/2,z,[1,end-base-.36,1],metal]);for(let y=base+.95;y<end-.3;y+=2.15)if([-.1,.1].every(d=>{const o=at(g,x+d,y);return o>=0&&Math.abs(g.depth[o])<.016&&g.what[o]!==OTHER}))parts.push(['clip',x,y,0,[1,1,z],metal])
    if(did(pitched?'pipe and gutter':'pipe',put(g,parts))){claim(g,x-.14,x+.14,base,f.y1);break search}
  }
}
function wires(g:Grid,house:(k:number)=>number,proud:boolean,hist:boolean,paint:RGB){
  const f=g.f,wall=1<<WALL|(hist?1<<PRINT:0);if(proud||f.x1-f.x0<4||f.y1-f.y0<4)return
  const ink=house(31)<.6?0x2a2c2c:0xbdbab0
  if(house(32)<.55){
    // The longest free line at the height of the first floor.
    let best=[0,0,0];const base=foot(g,(f.x0+f.x1)/2)
    for(let y=base+2.7;y<Math.min(f.y1-.3,base+5.4);y+=.1){
      const r=Math.floor((y-g.y0)/CELL);if(r<2||r>=g.h-2)continue
      let from=-1;for(let c=0;c<=g.w;c++){let ok=c<g.w;if(ok)for(const q of [r-2,r-1,r,r+1,r+2]){const o=q*g.w+c;if(!(wall>>g.what[o]&1)||Math.abs(g.depth[o])>.012||g.used[o]||!g.seen[o])ok=false}
        if(ok){if(from<0)from=c}else if(from>=0){if(c-from>best[0]+6)best=[c-from,from,y];from=-1}}
    }
    if(best[0]*CELL>2.2){
      const x0=g.x0+best[1]*CELL+.14,x1=Math.min(x0+14,g.x0+(best[1]+best[0])*CELL-.14),y=best[2],parts:Part[]=[['wire',(x0+x1)/2,y,0,[x1-x0,1,1],ink]]
      if(house(33)<.5)parts.push(['wire',(x0+x1)/2,y-.026,0,[x1-x0,1,1],0xbdbab0])
      for(let x=x0+.3;x<x1-.1;x+=.75)parts.push(['wire-clip',x,y-.01])
      if(Array.from({length:Math.ceil((x1-x0)*2)+1},(_,k)=>Math.min(x1,x0+k*.5)).every(x=>solid(g,x,y))&&did('wire',put(g,parts))){
        claim(g,x0-.05,x1+.05,y-.06,y+.06)
        const end=house(34)<.5?x0-.02:x1+.02;if(bare(g,end-.1,end+.1,y-.14,y-.08,{on:wall}))void 0
        const jx=house(34)<.5?x0+.25:x1-.25;if(bare(g,jx-.1,jx+.1,y-.22,y-.07,{on:wall})&&did('junction',put(g,[['junction',jx,y-.145,0,[1,1,1],0xc9c8c0]]))){claim(g,jx-.1,jx+.1,y-.22,y-.05)
          // Down to the cabinet, if the wall is free all the way.
          const floor=foot(g,jx),to=floor+1.72;if(bare(g,jx-.34,jx+.34,floor+.72,floor+1.64,{on:wall})&&bare(g,jx-.05,jx+.05,to-.1,y-.22,{on:wall})&&did('cabinet',put(g,[['cabinet',jx,floor+1.18,0,[1,1,1],choose([0xa7aaa6,0x8d918e,0xbcb9ab],house(36)),print.volts],['wire-up',jx,(to-.1+y-.22)/2,0,[1,y-.22-to+.12,1],ink]])))claim(g,jx-.36,jx+.36,floor+.7,y)}
      }
    }
  }
  if(!hist&&house(37)<.07&&f.y1-f.y0<16){
    // Gas comes up beside a low house: box, riser, and along under the windows.
    for(let x=f.x0+.5;x<f.x1-.5;x+=.3){const floor=foot(g,x),y=floor+2.75
      if(!bare(g,x-.24,x+.24,floor+.32,floor+.95,{on:wall})||!bare(g,x-.07,x+.07,floor+.9,y+.1,{on:wall}))continue
      let end=x;while(end<f.x1-.2&&bare(g,end,end+.1,y-.06,y+.06,{on:wall}))end+=.1
      if(end-x<1.5)continue
      const gas=0xc9a32f,length=end-x-.2,parts:Part[]=[['gas-box',x,floor+.63,0,[1,1,1],0xbfc1ba,print.gas],['gas-pipe-up',x,(floor+.86+y-.08)/2,0,[1,y-.08-floor-.86,1],gas],['gas-bend',x,y,0,[1,-1,1],gas],['gas-pipe',x+.08+length/2,y,0,[length,1,1],gas]]
      for(let q=x+.5;q<end-.25;q+=1.3)parts.push(['gas-hold',q,y]);if(did('gas',put(g,parts)))claim(g,x-.25,end,floor+.3,y+.1)
      break}
  }
}
function low(g:Grid,house:(k:number)=>number,proud:boolean,hist:boolean,paint:RGB){
  const f=g.f,wall=1<<WALL|(hist||f.kind===15?1<<PRINT:0),n=Math.floor((f.x1-f.x0)/.6),lum=paint[0]*.3+paint[1]*.6+paint[2]*.1
  if(f.site&&(lum<.12||proud&&f.y1-f.y0<3))return
  for(let k=0;k<n;k++){
    const x=f.x0+.3+(f.x1-f.x0-.6)*(k+.5)/n,floor=foot(g,x),r=(j:number)=>draw(...spotSeed(g,x,floor),j);if(floor<f.y0-4||floor>f.y1)continue
    if(!proud&&r(41)<.05&&bare(g,x-.4,x+.4,floor+.08,floor+.5,{on:wall})&&bare(g,x-.4,x+.4,floor+.1,floor+1.5,{on:wall|1<<PRINT|1<<PANE,high:.2,unused:false})){if(did('cellar',put(g,[['cellar',x,floor+.28,0,[1,1,1],dim(paint,.62)]])))claim(g,x-.4,x+.4,floor,floor+.55)}
    else if(!proud&&r(42)<.035&&bare(g,x-.6,x+.6,floor+.7,floor+2,{on:wall})){
      // A few sheets side by side, never quite level and never twice the same.
      const many=r(43)<.45?2:1,start=Math.floor(r(44)*6),parts:Part[]=[];for(let j=0;j<many;j++)parts.push(['poster',x+(j-(many-1)/2)*.54,floor+1.42+(r(45+j)-.5)*.1,j*.0006,[1,1,1],undefined,print.posters[(start+j)%6]])
      if(did('posters',put(g,parts)))claim(g,x-.65,x+.65,floor+.7,floor+2)}
    else if(r(48)<.014&&bare(g,x-.12,x+.12,floor+2.9,floor+3.25,{on:wall})){if(did('camera',put(g,[[r(49)<.5?'camera':'camera-dome',x,floor+3.08]])))claim(g,x-.15,x+.15,floor+2.85,floor+3.3)}
    else if(f.site&&!proud&&r(50)<.008&&bare(g,x-.14,x+.14,floor+2.7,floor+3.1,{on:wall})){if(did('flags',put(g,[['flags',x,floor+2.9,0,[1,1,1],0x3b3e3d]])))claim(g,x-.15,x+.15,floor+2.65,floor+3.15)}
  }
  // The name of the street at the corner nearest to another one.
  if(g.street?.name&&f.y1-f.y0>3&&f.x1-f.x0>4&&g.road<16&&f.kind!==15)for(const side of [-1,1]){
    const end=side<0?f.x0:f.x1,[ex,ez]=spot(f,end,1),other=[...streetGrid.near(ex-16,ez-16,ex+16,ez+16)].some(s=>s.name&&s.name!==g.street!.name&&Math.hypot(s.x-ex,s.z-ez)<17&&(s.x-ex)*f.rx*side+(s.z-ez)*f.rz*side>4)
    const key=Math.round(ex/9)+':'+Math.round(ez/9)+g.street.name;if(!other||corners.has(key))continue
    for(let k=.62;k<2.4;k+=.1){const x=end-side*k,y=foot(g,x)+3.05;if(bare(g,x-.5,x+.5,y-.2,y+.2,{on:wall})){const slot=sheet.street(g.street.name);if(slot>=0&&did('street plate',put(g,[['street-plate',x,y,0,[1,1,1],undefined,slot]]))){claim(g,x-.5,x+.5,y-.2,y+.2);corners.add(key)}break}}
  }
}
const corners=new Set<string>()
let fronts=0
// Large fronts first: what is on a narrow strip gives way.
const only=process.argv.indexOf('--near'),spotlight=only>0?process.argv[only+1].split(',').map(Number):undefined
faces.sort((a,b)=>b.area-a.area)
for(const f of faces){
  if(spotlight){const [x,z]=spot(f,(f.x0+f.x1)/2);if(Math.hypot(x-spotlight[0],z-spotlight[1])>spotlight[2])continue}
  const g=look(f);if(!g)continue;fronts++;dress(g)}
say(fronts,'fronts seen from a street',places.length,'pieces',groups,'groups',refused,'in each other\'s way',cut,'cut by the city')
console.log(counts)
const used=new Map<string,number>();let near=0,far=0
for(const p of places){const q=pieces[p.piece];used.set(q.name,(used.get(q.name)??0)+1);near+=q.near.index.length/3;far+=(q.far?.index.length??0)/3}
console.log([...used].sort((a,b)=>b[1]-a[1]).map(([n,k])=>n+' '+k).join(', '));console.log('triangles all near',near,'all far',far)

// ---- file ------------------------------------------------------------------------------------------
// The head, then the models, then the places by block of 16 m each way: 36 bytes each.
const BLOCK=16,blocks=new Map<string,Place[]>();for(const p of places){const key=[p.x,p.y,p.z].map(v=>Math.floor(v/BLOCK)).join(' ');blocks.has(key)?blocks.get(key)!.push(p):blocks.set(key,[p])}
const chunks:Buffer[]=[];let length=0;const store=(b:Buffer)=>{const at=length;chunks.push(b);length+=b.length;return at}
const shape=(s:(typeof pieces)[0]['near']|undefined)=>s&&{vertices:s.vertices,indices:s.index.length,at:store(Buffer.concat([s.data,Buffer.from(s.index.buffer)]))}
const models=pieces.map((p,k)=>({name:p.name,cast:p.cast,stretch:stretches[k],near:shape(p.near),far:shape(p.far)}))
const cellsOut=[...blocks].map(([key,list])=>{
  const b=Buffer.alloc(list.length*36)
  list.forEach((p,k)=>{const o=k*36;b.writeFloatLE(p.x,o);b.writeFloatLE(p.y,o+4);b.writeFloatLE(p.z,o+8);b.writeFloatLE(Math.atan2(p.nx,p.nz),o+12);p.s.forEach((v,j)=>b.writeFloatLE(v,o+16+j*4));p.ink.forEach((v,j)=>b.writeUInt8(Math.round(Math.min(1,Math.max(0,v))*255),o+28+j));b.writeUInt8(Math.min(255,Math.max(0,Math.round((p.y-p.floor)*8))),o+31);b.writeUInt16LE(p.piece,o+32);b.writeUInt16LE(Math.max(0,p.slot),o+34)})
  const [x,y,z]=key.split(' ').map(v=>(+v+.5)*BLOCK);return {x,y,z,count:list.length,at:store(b)}
})
const head=Buffer.from(JSON.stringify({pieces:models,blocks:cellsOut,slots:sheet.slots.map(s=>[s.x/1024,s.y/1024,s.w/1024,s.h/1024])})),pad=(4-head.length%4)%4,top=Buffer.alloc(8)
top.writeUInt32LE(0x3143535a,0);top.writeUInt32LE(head.length+pad,4);const all=Buffer.concat([top,head,Buffer.alloc(pad,32),...chunks])
writeFileSync(join(baked,'fronts.zsc'),all);writeFileSync(join(baked,'fronts.png'),sheet.canvas.toBuffer('image/png'))
say((all.length/1e6).toFixed(2),'MB',cellsOut.length,'blocks')
process.exit(0)
