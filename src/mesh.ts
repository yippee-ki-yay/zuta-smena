// Small indexed batches, with a material selector per face, shared by street and building workers.
export type P=[number,number,number]
export type UV=[number,number,number,number]
export type RGB=[number,number,number]
export interface Batch {pos:Float32Array; norm:Int8Array; color:Uint8Array; uv:Float32Array; kind:Uint8Array; index:Uint32Array|Uint16Array}
const cache=new Map<number,RGB>()
export function linear(n:number) {n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}
export function rgb(n:number):RGB{
  const val=cache.get(n)
  if(val)return val
  const q:RGB=[linear(n>>16&255),linear(n>>8&255),linear(n&255)]
  cache.set(n,q);return q
}
export const colorScale=(col:number,s:number)=> (Math.min(255,Math.round((col>>16)*s))<<16)+(Math.min(255,Math.round(((col>>8)&255)*s))<<8)+Math.min(255,Math.round((col&255)*s))
export const sub=(a:P,b:P):P=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const add=(a:P,b:P):P=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const mul=(a:P,v:number):P=>[a[0]*v,a[1]*v,a[2]*v]
export const cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const len=(a:P)=>Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])
export const unit=(a:P):P=>mul(a,1/(len(a)||1))
export const normal=(a:P,b:P,c:P)=>unit(cross(sub(b,a),sub(c,a)))
export const UP:P=[0,1,0]
export const UV01:UV=[0,0,1,1]
export class Builder {
  pos:number[]=[]
  norm:number[]=[]
  col:number[]=[]
  uv:number[]=[]
  tag:number[]=[]
  indices:number[]=[]
  get size(){return this.tag.length}
  vert(a:P,n:P,u:number,v:number,col:number,k:number,ao=1) {
    this.pos.push(a[0],a[1],a[2]);this.norm.push(Math.round(n[0]*127),Math.round(n[1]*127),Math.round(n[2]*127))
    this.uv.push(u,v);const c=rgb(col)
    this.col.push(Math.round(c[0]*255*ao),Math.round(c[1]*255*ao),Math.round(c[2]*255*ao))
    this.tag.push(k)
  }
  quad(a:P,b:P,c:P,d:P,col:number,k=0,uv:UV=UV01,ao=1,n?:P){
    const i=this.size
    const m=n||normal(a,b,c)
    this.vert(a,m,uv[0],uv[1],col,k,ao);this.vert(b,m,uv[0],uv[3],col,k)
    this.vert(c,m,uv[2],uv[3],col,k);this.vert(d,m,uv[2],uv[1],col,k,ao)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  tri(a:P,b:P,c:P,col:number,k=0,n?:P,scale=1){
    const i=this.size,m=n||normal(a,b,c)
    this.vert(a,m,a[0]/scale,a[2]/scale,col,k);this.vert(b,m,b[0]/scale,b[2]/scale,col,k);this.vert(c,m,c[0]/scale,c[2]/scale,col,k)
    this.indices.push(i,i+1,i+2)
  }
  /** A triangle of a facade: every corner with its place on the sheet. */
  wedge(a:P,b:P,c:P,col:number,k:number,ua:[number,number],ub:[number,number],uc:[number,number]){
    const i=this.size,m=normal(a,b,c)
    this.vert(a,m,ua[0],ua[1],col,k);this.vert(b,m,ub[0],ub[1],col,k);this.vert(c,m,uc[0],uc[1],col,k)
    this.indices.push(i,i+1,i+2)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,yaw=0,k=0,bottom=true,ao=1) {
    const ux=Math.cos(yaw),uz=Math.sin(yaw),a=w*.5,b=d*.5,t=y+h*.5,l=y-h*.5
    const pt=(r:number,s:number,v:number):P=>[x+r*ux-s*uz,v,z+r*uz+s*ux]
    const A=pt(-a,-b,l),B=pt(a,-b,l),C=pt(a,b,l),D=pt(-a,b,l)
    const E=pt(-a,-b,t),F=pt(a,-b,t),G=pt(a,b,t),H=pt(-a,b,t)
    this.quad(A,E,F,B,col,k,UV01,ao);this.quad(B,F,G,C,col,k,UV01,ao)
    this.quad(C,G,H,D,col,k,UV01,ao);this.quad(D,H,E,A,col,k,UV01,ao)
    this.quad(E,H,G,F,col,k)
    if(bottom)this.quad(A,B,C,D,col,k)
  }
  tube(a:P,b:P,r:number,col:number,sides=6,r2=r,k=0,ao=1){
    const d=sub(b,a),h=len(d)
    if(h<.0001)return
    const axis=unit(d),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:UP)),v=cross(axis,u)
    let prev=0
    for(let j=0;j<=sides;j++){
      const t=j*Math.PI*2/sides,rad=add(mul(u,Math.cos(t)),mul(v,Math.sin(t)))
      const i=this.size
      this.vert(add(a,mul(rad,r)),rad,j/sides,0,col,k,ao)
      this.vert(add(b,mul(rad,r2)),rad,j/sides,h/(Math.PI*2*r),col,k)
      if(j)this.indices.push(prev,i,i+1,prev,i+1,prev+1)
      prev=i
    }
  }
  finish():Batch {
    return {pos:new Float32Array(this.pos),norm:new Int8Array(this.norm),uv:new Float32Array(this.uv),
      color:new Uint8Array(this.col),kind:new Uint8Array(this.tag),
      index:this.size<65536?new Uint16Array(this.indices):new Uint32Array(this.indices)}
  }
}

const pageSize=8192
export function vertexArrays(size:number){
  return {pos:new Float32Array(size*3),norm:new Int8Array(size*3),uv:new Float32Array(size*2),
    color:new Uint8Array(size*3),kind:new Uint8Array(size)}
}
/** Streamed tiles can have hundreds of thousands of vertices. Pack a
 * page at a time so the workers don't each grow six full JS number arrays.
 * Indices stay absolute, even if a quad or tube crosses a page boundary. */
export class TileBuilder extends Builder {
  private pages:Batch[]=[]
  private count=0
  private page?:ReturnType<typeof vertexArrays>
  override get size(){return this.count}
  override vert(a:P,n:P,u:number,v:number,col:number,k:number,ao=1){
    const s=this.count%pageSize
    if(!s){
      if(this.page){
        this.pages.push({...this.page,index:this.count<65536?new Uint16Array(this.indices):new Uint32Array(this.indices)})
        this.indices.length=0
      }
      this.page=vertexArrays(pageSize)
    }
    const {pos,norm,uv,color,kind}=this.page!,i=s*3,j=s*2,c=rgb(col)
    pos[i]=a[0];pos[i+1]=a[1];pos[i+2]=a[2]
    norm[i]=Math.round(n[0]*127);norm[i+1]=Math.round(n[1]*127);norm[i+2]=Math.round(n[2]*127)
    uv[j]=u;uv[j+1]=v
    color[i]=Math.round(c[0]*255*ao);color[i+1]=Math.round(c[1]*255*ao);color[i+2]=Math.round(c[2]*255*ao)
    kind[s]=k
    this.count++
  }
  override finish():Batch{
    const size=this.size,faces=this.pages.reduce((n,page)=>n+page.index.length,this.indices.length)
    const out=vertexArrays(size)
    const index=size<65536?new Uint16Array(faces):new Uint32Array(faces)
    const pages=this.page?[...this.pages,{...this.page,index:this.indices}]:this.pages
    let v=0,f=0
    for(const page of pages){
      const n=Math.min(pageSize,size-v)
      out.pos.set(page.pos.subarray(0,3*n),3*v)
      out.norm.set(page.norm.subarray(0,3*n),3*v)
      out.color.set(page.color.subarray(0,3*n),3*v)
      out.uv.set(page.uv.subarray(0,2*n),2*v)
      out.kind.set(page.kind.subarray(0,n),v)
      index.set(page.index,f)
      v+=n;f+=page.index.length
    }
    return {...out,index}
  }
}

export function transferBatch(b:Batch):ArrayBuffer[]{return Object.values(b).map(a=>a.buffer as ArrayBuffer)}
