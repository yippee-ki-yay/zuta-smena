// Writes a world for Need for Speed Underground 2. The layouts were worked out
// by the community and are described in README.md. No game file is used here.
import {Chunks,hash} from './chunks'

/** Metres: x to the east, y to the north, z up. */
export type V3=[number,number,number]
export interface Part {texture:string;index:number[]}
export interface Solid {
  name:string
  pos:number[];uv:number[]
  /** Baked light, three bytes to a vertex. */
  rgb:number[]
  parts:Part[]
}
export interface Texture {name:string;width:number;height:number;data:Uint8Array;levels:number}
/** Bits of a collision polygon. */
export const LAYERED=1,WALL=2,QUAD=0x10,BACKSTOP=0x40
export const SURFACE={road:1,cobbles:11,grass:15,paving:16,wall:20}
export interface Poly {v:V3[];flags:number;surface:number}
export interface Section {number:number;outline:[number,number][];solids:Solid[];polys:Poly[]}
export const sectionName=(n:number)=>String.fromCharCode(64+Math.floor(n/100))+n%100

type Box={lo:V3;hi:V3}
function bounds(pos:ArrayLike<number>,index?:number[]):Box{
  const lo:V3=[Infinity,Infinity,Infinity],hi:V3=[-Infinity,-Infinity,-Infinity]
  const n=index?index.length:pos.length/3
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){
    const v=pos[(index?index[i]:i)*3+k]
    lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v)
  }
  return {lo,hi}
}
function solid(o:Chunks,s:Solid){
  const count=s.pos.length/3,faces=s.parts.reduce((n,p)=>n+p.index.length/3,0)
  if(count>65535)throw new Error(s.name+' has too many vertices')
  const {lo,hi}=bounds(s.pos),slots=[...new Set(s.parts.map(p=>p.texture))]
  if(slots.length>255)throw new Error(s.name+' has too many textures')
  o.chunk(0x80134010,()=>{
    o.chunk(0x134011,()=>{
      o.align(16)
      o.zero(12);o.u8(0x16);o.u8(0);o.u16(0)
      o.u32(hash(s.name));o.u16(faces);o.u16(count)
      o.u8(0);o.u8(slots.length);o.u8(1);o.u8(0);o.u32(0)
      o.floats(lo);o.f32(0);o.floats(hi);o.f32(0)
      o.floats([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1])
      o.zero(0x94-0x80)
      const size=hi.map((v,k)=>Math.max(v-lo[k],.1)),volume=size[0]*size[1]*size[2]
      o.f32(volume);o.f32(faces/volume);o.zero(8)
      o.text(s.name,Math.ceil((s.name.length+1)/4)*4)
    })
    o.chunk(0x134012,()=>{for(const t of slots){o.u32(hash(t));o.u32(0)}})
    o.chunk(0x134013,()=>{o.u32(hash('WORLD'));o.u32(0)})
    o.chunk(0x80134100,()=>{
      o.chunk(0x134900,()=>{
        o.zero(8);o.u32(0x10);o.u32(0);o.u32(s.parts.length)
        o.zero(0x24-0x14);o.u32(faces);o.zero(0x34-0x28);o.u32(count);o.zero(68-0x38)
      })
      o.chunk(0x134b01,()=>{
        o.align(128)
        for(let i=0;i<count;i++){
          o.f32(s.pos[i*3]);o.f32(s.pos[i*3+1]);o.f32(s.pos[i*3+2])
          o.u8(s.rgb[i*3+2]);o.u8(s.rgb[i*3+1]);o.u8(s.rgb[i*3]);o.u8(255)
          o.f32(s.uv[i*2]);o.f32(s.uv[i*2+1])
        }
      })
      o.chunk(0x134b02,()=>{
        o.align(16)
        let start=0
        for(const p of s.parts){
          const b=bounds(s.pos,p.index)
          o.floats(b.lo);o.u32(p.index.length);o.floats(b.hi);o.u32(slots.indexOf(p.texture));o.u32(0)
          o.zero(16);o.u32(start);o.u32(0)
          start+=p.index.length
        }
      })
      o.chunk(0x134b03,()=>{o.align(16);for(const p of s.parts)for(const i of p.index)o.u16(i)})
    })
  })
}
function solids(o:Chunks,name:string,list:Solid[]){
  o.pad(128)
  o.chunk(0x80134000,()=>{
    o.chunk(0x80134001,()=>{
      o.chunk(0x134002,()=>{o.align(16);o.zero(8);o.u32(0x10);o.u32(list.length);o.text(name+'.BIN',56);o.text('WORLD',32);o.zero(40)})
      o.chunk(0x134003,()=>{for(const s of [...list].sort((a,b)=>hash(a.name)-hash(b.name))){o.u32(hash(s.name));o.u32(0)}})
    })
    for(const s of list)solid(o,s)
  })
}
/** Every model stands in its place already, so each is placed once at the origin. */
function scenery(o:Chunks,number:number,list:Solid[]){
  o.pad(128)
  o.chunk(0x80034100,()=>{
    o.chunk(0x34101,()=>{o.zero(12);o.u32(number);o.u32(list.length);o.u32(list.length);o.zero(40)})
    o.chunk(0x34102,()=>{
      o.align(16)
      for(const s of list){
        const {lo,hi}=bounds(s.pos),h=hash(s.name)
        o.text(s.name,32);o.u32(h);o.u32(h);o.u32(h);o.zero(16)
        o.f32(Math.hypot(...hi.map((v,k)=>v-lo[k]))/2);o.u32(0)
      }
    })
    o.chunk(0x34103,()=>{
      o.align(16)
      list.forEach((s,i)=>{
        const {lo,hi}=bounds(s.pos)
        o.floats(lo);o.floats(hi);o.u16(i);o.u16(0);o.u32(0xffffffff)
        o.floats([0,0,0])
        for(let k=0;k<9;k++)o.i16(k%4?0:8192)
        o.u16(0)
      })
    })
  })
}
const CELL=32,SUB=8
/** Corners are kept to 1/8 m from the origin of the map, heights to 1/256 m. */
export const snapped=(v:number)=>Math.round(v*8)/8
function collision(o:Chunks,number:number,all:Poly[]){
  // A search of the ground stops at the first wall of a cell.
  const polys=[...all.filter(p=>!(p.flags&WALL)),...all.filter(p=>p.flags&WALL)]
  if(!polys.length)return
  if(polys.length>65535)throw new Error('Too many collision polygons in '+sectionName(number))
  const {lo,hi}=bounds(polys.flatMap(p=>p.v.flat()))
  const x0=Math.floor(lo[0]/CELL)*CELL,y0=Math.floor(lo[1]/CELL)*CELL
  const W=Math.floor((hi[0]-x0)/CELL)+1,H=Math.floor((hi[1]-y0)/CELL)+1
  const cells=Array.from({length:W*H},()=>[] as [number,number][])
  polys.forEach((p,i)=>{
    const xs=p.v.map(v=>v[0]),ys=p.v.map(v=>v[1])
    const a=Math.min(...xs)-.07,b=Math.max(...xs)+.07,c=Math.min(...ys)-.07,d=Math.max(...ys)+.07
    const at=(v:number,o:number,n:number)=>Math.max(0,Math.min(n-1,Math.floor((v-o)/CELL)))
    for(let y=at(c,y0,H);y<=at(d,y0,H);y++)for(let x=at(a,x0,W);x<=at(b,x0,W);x++){
      const sub=(v:number,o:number)=>Math.max(0,Math.min(3,Math.floor((v-o)/SUB)))
      const ox=x0+x*CELL,oy=y0+y*CELL
      let mask=0
      for(let v=sub(c,oy);v<=sub(d,oy);v++)for(let u=sub(a,ox);u<=sub(b,ox);u++)mask|=1<<u+4*v
      cells[y*W+x].push([i,mask])
    }
  })
  if(cells.reduce((n,c)=>n+c.length,0)>65535)throw new Error('Collision list is full in '+sectionName(number))
  o.pad(16)
  o.chunk(0x80034130,()=>{
    o.chunk(0x34131,()=>{
      o.align(16)
      o.u16(number);o.u16(0);o.u16(W);o.u16(H);o.f32(x0);o.f32(y0)
      o.floats(lo);o.f32(0);o.floats(hi);o.f32(0)
    })
    o.chunk(0x34134,()=>{
      for(const p of polys){
        const v=p.v.length===4?p.v:[...p.v,p.v[2]]
        const X=v.map(q=>Math.round(q[0]*8)),Y=v.map(q=>Math.round(q[1]*8))
        if([...X,...Y].some(n=>Math.abs(n)>32767))throw new Error('Collision is limited to 4096 m from the origin')
        const base=Math.round(v.reduce((n,q)=>n+q[2],0)/4),Z=v.map(q=>Math.round((q[2]-base)*256))
        if(Z.some(n=>Math.abs(n)>32767))throw new Error('Collision wall is too tall')
        const first=(a:number[],s:number)=>a.reduce((m,n,i)=>n*s<a[m]*s?i:m,0)
        o.u8(0);o.u8(first(X,1)|first(Y,1)<<2|first(X,-1)<<4|first(Y,-1)<<6)
        o.u8(p.surface);o.u8(p.flags|(p.v.length===4?QUAD:0));o.i16(base);o.u16(0xffff)
        for(const a of [X,Y,Z])for(const n of a)o.i16(n)
      }
    })
    o.chunk(0x34136,()=>{for(const c of cells)for(const [i,mask] of c){o.u16(i);o.u16(mask)}})
    o.chunk(0x34137,()=>{let start=0;for(const c of cells){o.u16(start);o.u16(c.length);start+=c.length}})
  })
}
function texturePack(o:Chunks,name:string,list:Texture[]){
  o.pad(128)
  const sorted=[...list].sort((a,b)=>hash(a.name)-hash(b.name)),offsets:number[]=[]
  let end=0
  for(const t of sorted){offsets.push(end);end+=Math.ceil(t.data.length/128)*128}
  o.chunk(0xb3300000,()=>{
    o.chunk(0xb3310000,()=>{
      o.chunk(0x33310001,()=>{o.u32(5);o.text(name,28);o.text(name+'.tpk',64);o.u32(hash(name));o.zero(24)})
      o.chunk(0x33310002,()=>{for(const t of sorted){o.u32(hash(t.name));o.u32(0)}})
      o.chunk(0x33310004,()=>{
        sorted.forEach((t,i)=>{
          o.zero(12);o.text(t.name,24)
          o.u32(hash(t.name));o.u32(0x001a93cf);o.u32(0);o.u32(offsets[i]);o.u32(0xffffffff);o.u32(t.data.length);o.u32(0)
          o.u32(t.width*t.height/2);o.u16(t.width);o.u16(t.height)
          o.u8(Math.log2(t.width));o.u8(Math.log2(t.height));o.u8(0x22);o.u8(0)
          o.u16(0);o.u8(t.levels-1);o.u8(0)
          o.u8(0);o.u8(0);o.u8(0);o.u8(0);o.u8(0);o.u8(0);o.u8(0);o.u8(1)
          o.zero(0x7c-12-0x4c)
        })
      })
    })
    o.chunk(0xb3320000,()=>{
      o.chunk(0x33320001,()=>{o.zero(8);o.u32(1);o.u32(hash(name));o.zero(8)})
      o.chunk(0x33320002,()=>{
        o.align(128)
        for(const t of sorted){o.bytes(t.data);o.zero((128-t.data.length%128)%128)}
      })
    })
  })
}
/** Shared models and textures live here and stay loaded. */
export const LIBRARY=2400
export interface Track {stream:Uint8Array;companion:Uint8Array}
export function writeTrack(stem:string,sections:Section[],textures:Texture[],view=1000):Track{
  const o=new Chunks(),table:{number:number;at:number;size:number;x:number;y:number;r:number}[]=[]
  const emit=(number:number,x:number,y:number,r:number,body:()=>void)=>{
    o.pad(2048)
    const at=o.size
    body();o.pad(128)
    table.push({number,at,size:o.size-at,x,y,r})
  }
  emit(LIBRARY,0,0,0,()=>texturePack(o,stem,textures))
  const middle=(s:Section)=>{
    const {lo,hi}=bounds(s.outline.flatMap(p=>[...p,0]))
    return [(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,Math.hypot(hi[0]-lo[0],hi[1]-lo[1])/2]
  }
  for(const s of sections){
    if(s.number%100<1||s.number%100>19)throw new Error('Only sections 1 to 19 of a letter can be driven on')
    const [x,y,r]=middle(s)
    emit(s.number,x,y,r,()=>{solids(o,sectionName(s.number),s.solids);scenery(o,s.number,s.solids);collision(o,s.number,s.polys)})
  }
  const c=new Chunks()
  c.chunk(0x34110,()=>{
    for(const t of table){
      c.text(sectionName(t.number),8);c.u16(t.number);c.zero(6);c.u32(1);c.u32(t.at);c.u32(t.size);c.u32(t.size)
      c.u32(0);c.f32(t.x);c.f32(t.y);c.f32(t.r);c.zero(0x50-0x30)
    }
  })
  c.chunk(0x80034150,()=>{
    c.chunk(0x34151,()=>c.u32(20))
    c.chunk(0x34152,()=>{
      for(const s of sections){
        const {lo,hi}=bounds(s.outline.flatMap(p=>[...p,0]))
        c.zero(8);c.u16(s.number);c.u16(s.outline.length);c.floats([lo[0],lo[1],hi[0],hi[1]]);c.zero(8)
        for(const p of s.outline)c.floats(p)
      }
    })
    c.chunk(0x34153,()=>{
      for(const s of sections){
        const [x,y]=middle(s)
        const seen=sections.map(q=>({n:q.number,d:Math.hypot(middle(q)[0]-x,middle(q)[1]-y)}))
          .filter(q=>q.d<view).sort((a,b)=>a.d-b.d).slice(0,72)
        c.zero(8);c.u16(s.number);c.u16(0);c.u32(0);c.u32(seen.length)
        for(let i=0;i<72;i++)c.u16(seen[i]?.n??0)
      }
    })
  })
  return {stream:o.finish(),companion:c.finish()}
}
