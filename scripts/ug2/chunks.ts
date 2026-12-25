// The nested chunk container of Need for Speed Underground 2 (.BUN): an id, a
// size and a payload. An id whose top digit is 8 or B holds further chunks.
export class Chunks {
  private data=new Uint8Array(1<<20)
  private view=new DataView(this.data.buffer)
  size=0
  private room(n:number){
    if(this.size+n<=this.data.length)return
    let cap=this.data.length
    while(cap<this.size+n)cap*=2
    const next=new Uint8Array(cap)
    next.set(this.data.subarray(0,this.size))
    this.data=next;this.view=new DataView(next.buffer)
  }
  u8(v:number){this.room(1);this.data[this.size++]=v}
  u16(v:number){this.room(2);this.view.setUint16(this.size,v,true);this.size+=2}
  i16(v:number){this.room(2);this.view.setInt16(this.size,v,true);this.size+=2}
  u32(v:number){this.room(4);this.view.setUint32(this.size,v>>>0,true);this.size+=4}
  f32(v:number){this.room(4);this.view.setFloat32(this.size,v,true);this.size+=4}
  floats(v:ArrayLike<number>){for(let i=0;i<v.length;i++)this.f32(v[i])}
  bytes(v:Uint8Array){this.room(v.length);this.data.set(v,this.size);this.size+=v.length}
  zero(n:number){this.room(n);this.data.fill(0,this.size,this.size+n);this.size+=n}
  /** A name in a field of n bytes, always closed by a zero. */
  text(s:string,n:number){
    if(s.length>=n||/[^\x20-\x7e]/.test(s))throw new Error('Bad name '+s)
    this.bytes(new TextEncoder().encode(s));this.zero(n-s.length)
  }
  /** Filler of 0x11 bytes up to a multiple of n, which readers skip. */
  align(n:number){while(this.size%n)this.u8(0x11)}
  chunk(id:number,body:()=>void){
    this.u32(id);const at=this.size;this.u32(0)
    body()
    while(this.size&3)this.u8(0)
    this.view.setUint32(at,this.size-at-4,true)
  }
  /** An empty chunk that puts the next one at a multiple of n. */
  pad(n:number){
    let gap=(n-this.size%n)%n
    if(!gap)return
    if(gap<8)gap+=n
    this.u32(0);this.u32(gap-8);this.zero(gap-8)
  }
  set32(at:number,v:number){this.view.setUint32(at,v>>>0,true)}
  finish(){return this.data.slice(0,this.size)}
}
/** Names are looked up everywhere by this hash. */
export function hash(s:string){
  let h=0xffffffff
  for(let i=0;i<s.length;i++)h=Math.imul(h,33)+s.charCodeAt(i)>>>0
  return h
}
