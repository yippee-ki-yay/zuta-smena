// Reads a track back, for the tests and the viewer. It shares only the hash
// with the writer, so that a slip in one of them shows.
import {hash} from './chunks'
export {hash}
interface Leaf {id:number;at:number;end:number}
export class Reader {
  view:DataView
  data:Uint8Array
  constructor(data:Uint8Array){
    // A Buffer of Node would share its memory with every slice.
    this.data=new Uint8Array(data.buffer,data.byteOffset,data.byteLength)
    this.view=new DataView(data.buffer,data.byteOffset,data.byteLength)
  }
  u16=(p:number)=>this.view.getUint16(p,true)
  i16=(p:number)=>this.view.getInt16(p,true)
  u32=(p:number)=>this.view.getUint32(p,true)
  f32=(p:number)=>this.view.getFloat32(p,true)
  children(at=0,end=this.data.length){
    const out:Leaf[]=[]
    while(at+8<=end){
      const id=this.u32(at),size=this.u32(at+4)
      if(at+8+size>end)throw new Error(`Chunk ${id.toString(16)} at ${at} runs past its parent`)
      if(id)out.push({id,at:at+8,end:at+8+size})
      at+=8+size
    }
    if(at!==end)throw new Error('Loose bytes at '+at)
    return out
  }
  skip(l:Leaf){let p=l.at;while(p<l.end&&this.data[p]===0x11)p++;return p-(p-l.at)%4}
  text(p:number){let s='';while(this.data[p])s+=String.fromCharCode(this.data[p++]);return s}
}
export interface ReadSolid {name:string;key:number;pos:Float32Array;uv:Float32Array;rgb:Uint8Array;parts:{texture:number;index:Uint16Array}[]}
export interface ReadPack {number:number;W:number;H:number;x:number;y:number;polys:Uint8Array;list:Uint16Array;cells:Uint16Array}
export interface ReadTexture {name:string;key:number;width:number;height:number;format:number;data:Uint8Array;levels:number}
export interface ReadSection {number:number;name:string;solids:ReadSolid[];placed:number[];pack?:ReadPack}
const copy=<T>(r:Reader,at:number,end:number,make:(b:ArrayBuffer)=>T)=>make(r.data.slice(at,end).buffer as ArrayBuffer)
function readSolid(r:Reader,l:Leaf):ReadSolid{
  const kids=r.children(l.at,l.end),find=(id:number,from=kids)=>{const f=from.find(c=>c.id===id);if(!f)throw new Error('Missing '+id.toString(16));return f}
  const head=r.skip(find(0x134011)),slots=find(0x134012),mesh=find(0x80134100),m=r.children(mesh.at,mesh.end)
  const info=find(0x134900,m).at,v=find(0x134b01,m),at=r.skip(v),n=r.u32(info+0x34)
  if((v.end-at)!==n*24)throw new Error('Vertex buffer has the wrong size')
  const pos=new Float32Array(n*3),uv=new Float32Array(n*2),rgb=new Uint8Array(n*3)
  for(let i=0;i<n;i++){
    const p=at+i*24
    for(let k=0;k<3;k++){pos[i*3+k]=r.f32(p+k*4);rgb[i*3+k]=r.data[p+14-k]}
    uv[i*2]=r.f32(p+16);uv[i*2+1]=r.f32(p+20)
  }
  const g=find(0x134b02,m),ix=find(0x134b03,m),base=r.skip(ix),parts=[]
  for(let p=r.skip(g);p<g.end;p+=60){
    const start=r.u32(p+0x34),count=r.u32(p+12)
    parts.push({texture:r.u32(slots.at+8*r.u32(p+0x1c)),index:copy(r,base+start*2,base+(start+count)*2,b=>new Uint16Array(b))})
  }
  return {name:r.text(head+0xa4),key:r.u32(head+16),pos,uv,rgb,parts}
}
function readPack(r:Reader,l:Leaf):ReadPack{
  const kids=r.children(l.at,l.end),h=r.skip(kids.find(c=>c.id===0x34131)!)
  const part=(id:number)=>kids.find(c=>c.id===id)!
  const p=part(0x34134),q=part(0x34136),c=part(0x34137)
  return {number:r.u16(h),W:r.i16(h+4),H:r.i16(h+6),x:r.f32(h+8),y:r.f32(h+12),
    polys:r.data.slice(p.at,p.end),list:copy(r,q.at,q.end,b=>new Uint16Array(b)),cells:copy(r,c.at,c.end,b=>new Uint16Array(b))}
}
export function readTrack(stream:Uint8Array,companion:Uint8Array){
  const s=new Reader(stream),c=new Reader(companion)
  const top=c.children(),table=top.find(l=>l.id===0x34110)!,zones=top.find(l=>l.id===0x80034150)!
  const sections:ReadSection[]=[],textures:ReadTexture[]=[]
  for(let p=table.at;p<table.end;p+=0x50){
    const number=c.u16(p+8),at=c.u32(p+0x14),end=at+c.u32(p+0x18)
    const out:ReadSection={number,name:c.text(p),solids:[],placed:[]}
    for(const l of s.children(at,end)){
      if(l.id===0x80134000)for(const k of s.children(l.at,l.end)){if(k.id===0x80134010)out.solids.push(readSolid(s,k))}
      else if(l.id===0x80034130)out.pack=readPack(s,l)
      else if(l.id===0x80034100){
        const kids=s.children(l.at,l.end),info=s.skip(kids.find(k=>k.id===0x34102)!),spots=kids.find(k=>k.id===0x34103)!
        for(let q=s.skip(spots);q<spots.end;q+=64)out.placed.push(s.u32(info+s.u16(q+24)*68+32))
      }else if(l.id===0xb3300000){
        const [head,body]=s.children(l.at,l.end),rows=s.children(head.at,head.end).find(k=>k.id===0x33310004)!
        const pixels=s.skip(s.children(body.at,body.end).find(k=>k.id===0x33320002)!)
        for(let q=rows.at+12;q<rows.end;q+=0x7c){
          const a=pixels+s.u32(q+0x24)
          textures.push({name:s.text(q),key:s.u32(q+0x18),width:s.u16(q+0x38),height:s.u16(q+0x3a),format:s.data[q+0x3e],levels:s.data[q+0x42]+1,data:s.data.slice(a,a+s.u32(q+0x2c))})
        }
      }
    }
    sections.push(out)
  }
  const outlines:{number:number;points:[number,number][]}[]=[],visible=new Map<number,number[]>()
  for(const l of c.children(zones.at,zones.end)){
    if(l.id===0x34152)for(let p=l.at;p<l.end;){
      const n=c.u16(p+10),points:[number,number][]=[]
      for(let i=0;i<n;i++)points.push([c.f32(p+0x24+i*8),c.f32(p+0x28+i*8)])
      outlines.push({number:c.u16(p+8),points});p+=0x24+n*8
    }
    if(l.id===0x34153)for(let p=l.at;p<l.end;p+=0xa4)visible.set(c.u16(p+8),Array.from({length:c.u32(p+16)},(_,i)=>c.u16(p+20+i*2)))
  }
  return {sections,textures,outlines,visible}
}
export type ReadTrack=ReturnType<typeof readTrack>
/** The polygons of a pack in metres. */
export function polygon(p:ReadPack,i:number){
  const v=new DataView(p.polys.buffer,p.polys.byteOffset+i*32,32),flags=v.getUint8(3),n=flags&0x10?4:3,z=v.getInt16(4,true)
  return {surface:v.getUint8(2),flags,v:Array.from({length:n},(_,k)=>[v.getInt16(8+k*2,true)/8,v.getInt16(16+k*2,true)/8,z+v.getInt16(24+k*2,true)/256])}
}
/** The height of the road below a point, looked up as the game does. */
export function ground(p:ReadPack,x:number,y:number,z:number){
  const cx=Math.floor((x-p.x)/32),cy=Math.floor((y-p.y)/32)
  if(cx<0||cy<0||cx>=p.W||cy>=p.H)return
  const bit=1<<Math.floor((x-p.x-cx*32)/8)+4*Math.floor((y-p.y-cy*32)/8),c=2*(cy*p.W+cx)
  let best:{z:number;surface:number;backstop:boolean}|undefined
  for(let e=p.cells[c];e<p.cells[c]+p.cells[c+1];e++){
    if(!(p.list[e*2+1]&bit))continue
    const q=polygon(p,p.list[e*2])
    if(q.flags&10)break
    if(!q.v.every((a,i)=>{const b=q.v[(i+1)%q.v.length];return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])>=0}))continue
    const [a,b,d]=q.v,u=b.map((n,k)=>n-a[k]),w=d.map((n,k)=>n-a[k])
    const nx=u[1]*w[2]-u[2]*w[1],ny=u[2]*w[0]-u[0]*w[2],nz=u[0]*w[1]-u[1]*w[0]
    const h=a[2]-((x-a[0])*nx+(y-a[1])*ny)/nz
    if(h>z+1||best&&h<=best.z)continue
    best={z:h,surface:q.surface,backstop:!!(q.flags&0x40)}
    if(!best.backstop&&z+1-h<4)break
  }
  return best
}
