// Cuts a rectangle into trapezoids along the outlines that cross it, so that
// every spot belongs to exactly one piece and to a known set of outlines.
export type Ring=number[]
export interface Region {rings:Ring[]}
interface Edge {x0:number;y0:number;x1:number;y1:number;region:number}
export interface Trapezoid {y0:number;y1:number;a0:number;a1:number;b0:number;b1:number;inside:number[]}
const at=(e:Edge,y:number)=>e.x0+(e.x1-e.x0)*(y-e.y0)/(e.y1-e.y0)
export function trapezoids(x0:number,y0:number,x1:number,y1:number,regions:Region[]):Trapezoid[]{
  const edges:Edge[]=[],stops=new Set([y0,y1])
  regions.forEach((r,region)=>{
    for(const ring of r.rings)for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      let [a,b,c,d]=[ring[j],ring[j+1],ring[i],ring[i+1]]
      if(b>d)[a,b,c,d]=[c,d,a,b]
      if(d<=y0||b>=y1||b===d)continue
      edges.push({x0:a,y0:b,x1:c,y1:d,region})
      for(const y of [b,d])if(y>y0&&y<y1)stops.add(y)
    }
  })
  const add=(y:number)=>{if(y>y0+1e-6&&y<y1-1e-6)stops.add(y)}
  edges.forEach((e,i)=>{
    // Where an outline leaves the rectangle or crosses another.
    for(const x of [x0,x1])if((e.x0-x)*(e.x1-x)<0)add(e.y0+(x-e.x0)*(e.y1-e.y0)/(e.x1-e.x0))
    for(let j=i+1;j<edges.length;j++){
      const f=edges[j],lo=Math.max(e.y0,f.y0),hi=Math.min(e.y1,f.y1)
      if(hi<=lo)continue
      const p=at(e,lo)-at(f,lo),q=at(e,hi)-at(f,hi)
      if(p*q<0)add(lo+(hi-lo)*p/(p-q))
    }
  })
  const ys=[...stops].sort((a,b)=>a-b),out:Trapezoid[]=[]
  let open=new Map<string,Trapezoid>()
  for(let i=1;i<ys.length;i++){
    const lo=ys[i-1],hi=ys[i],mid=(lo+hi)/2
    if(hi-lo<1e-6)continue
    const row=edges.map((e,id)=>({e,id})).filter(({e})=>e.y0<mid&&e.y1>mid).sort((a,b)=>at(a.e,mid)-at(b.e,mid))
    const odd=regions.map(()=>false),next=new Map<string,Trapezoid>()
    let left=-1
    const put=(right:number)=>{
      const x=(id:number,y:number,wall:number)=>id<0?wall:Math.max(x0,Math.min(x1,at(edges[id],y)))
      const a0=x(left,lo,x0),a1=x(left,hi,x0),b0=x(right,lo,x1),b1=x(right,hi,x1)
      if(b0-a0<1e-4&&b1-a1<1e-4)return
      const inside=odd.flatMap((v,k)=>v?[k]:[]),key=left+' '+right+' '+inside,last=open.get(key)
      // The same two sides as in the row before make one longer piece, unless
      // the rectangle cut one of them off there.
      const straight=(p:number,q:number,r:number)=>Math.abs(p+(r-p)*(lo-last!.y0)/(hi-last!.y0)-q)<1e-6
      if(last&&last.y1===lo&&straight(last.a0,a0,a1)&&straight(last.b0,b0,b1)){last.y1=hi;last.a1=a1;last.b1=b1;next.set(key,last);return}
      const t={y0:lo,y1:hi,a0,a1,b0,b1,inside}
      out.push(t);next.set(key,t)
    }
    for(const {e,id} of row){put(id);odd[e.region]=!odd[e.region];left=id}
    put(-1)
    open=next
  }
  return out
}
