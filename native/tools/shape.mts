// Shapes for the people: vectors, distances to soft solids, a skin over them,
// and how to draw a fine mesh with fewer triangles.
export const {sin,cos,abs,min,max,exp,sqrt,PI,hypot,atan2,sign}=Math
export type V=[number,number,number]
export const clamp=(v:number,a=0,b=1)=>min(b,max(a,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const ramp=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
export const add=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const sub=(a:V,b:V):V=>add(a,b,-1),dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=(a:V)=>hypot(...a)
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=(a:V):V=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const turn=(v:V,axis:V,angle:number):V=>{
  const c=cos(angle),s=sin(angle),k=dot(axis,v)*(1-c),x=cross(axis,v)
  return [v[0]*c+x[0]*s+axis[0]*k,v[1]*c+x[1]*s+axis[1]*k,v[2]*c+x[2]*s+axis[2]*k]
}
/** Through every key, smoothly. */
export function spline(keys:number[][],t:number){
  const n=keys.length-1,f=clamp(t)*n,i=min(n-1,Math.floor(f)),u=f-i
  const at=(k:number)=>keys[clamp(k,0,n)]
  return keys[0].map((_,c)=>{
    const [a,b,d,e]=[at(i-1)[c],at(i)[c],at(i+1)[c],at(i+2)[c]]
    return .5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u*u*u)
  })
}
export function dice(seed:number){let s=seed>>>0;return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// ---- distances, in metres, below zero inside --------------------------------
export type Field=(p:V)=>number
export const smin=(a:number,b:number,k:number)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
export const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k)
export const ball=(p:V,c:V,r:V)=>{
  const q:V=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]],k=len(q)
  const g=hypot(q[0]/r[0],q[1]/r[1],q[2]/r[2])
  return g<1e-9?-min(...r):k*(k-1)/g
}
export const rod=(p:V,a:V,b:V,ra:number,rb=ra)=>{
  const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d))
  return len(sub(p,add(a,d,t)))-mix(ra,rb,t)
}
export function slope(f:Field,p:V,e=5e-4):V{
  const d=(k:number)=>{const a=[...p] as V,b=[...p] as V;a[k]+=e;b[k]-=e;return (f(a)-f(b))/(2*e)}
  return [d(0),d(1),d(2)]
}
/** Move a point onto the surface. */
export function settle(f:Field,start:V,steps=5,reach=1):V{
  let p=start
  for(let i=0;i<steps;i++){const g=slope(f,p),q=dot(g,g);if(q<1e-6)break;p=add(p,g,-clamp(f(p)/q,-.006,.006)*reach)}
  return p
}

// ---- the mesh: 52 bytes a corner --------------------------------------------
// Position, normal and kind, rig, swell and shade, bend, mark.
export interface Corner{p:V;n:V;rig:[number,number,number];part:number;kind:number;swell?:V;shade?:number;bend?:number[];mark?:number[]}
export class Mesh{
  corners:Corner[]=[]
  index:number[]=[]
  /** Of a top: the body without holes for the arms, and the edge at the neck. */
  ribs?:Mesh
  rim?:Corner[]
  put(c:Corner){return this.corners.push(c)-1}
  tri(a:number,b:number,c:number,flip=false){if(flip)this.index.push(a,c,b);else this.index.push(a,b,c)}
  /** Rows of corners that run around and close, or not. Faces look away from
   * the axis when a row runs from the front to +x and rows climb. */
  weave(rows:number[][],closed=true,flip=false){
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],n=a.length
      for(let i=0;i<(closed?n:n-1);i++){const k=(i+1)%n;this.tri(a[i],b[i],b[k],flip);this.tri(a[i],b[k],a[k],flip)}
    }
  }
  /** Normals of the faces around each corner, for a range of them. */
  smooth(from=0,to=this.corners.length){
    const sum=new Map<number,V>()
    for(let i=0;i<this.index.length;i+=3){
      const [a,b,c]=[0,1,2].map(k=>this.index[i+k])
      if(a<from||a>=to)continue
      const [p,q,r]=[a,b,c].map(k=>this.corners[k].p),n=cross(sub(q,p),sub(r,p))
      for(const k of [a,b,c])sum.set(k,add(sum.get(k)??[0,0,0],n))
    }
    for(const [k,n] of sum)this.corners[k].n=unit(n)
  }
  bytes(){
    const b=Buffer.alloc(this.corners.length*52)
    const small=(v:number)=>clamp(Math.round(v*127),-127,127),fine=(v:number)=>clamp(Math.round(v*32767),-32767,32767)
    this.corners.forEach((c,i)=>{
      const o=i*52
      c.p.forEach((v,k)=>b.writeFloatLE(v,o+k*4))
      ;[...c.n,c.kind/16].forEach((v,k)=>b.writeInt16LE(fine(v),o+12+k*2))
      ;[c.rig[0],c.rig[1],Math.round(clamp(c.rig[2])*255),c.part].forEach((v,k)=>b.writeUInt8(v,o+20+k))
      ;[...(c.swell??[0,0,0]),c.shade??1].forEach((v,k)=>b.writeInt8(small(v),o+24+k))
      ;(c.bend??[0,0,0,0]).forEach((v,k)=>b.writeFloatLE(v,o+28+k*4))
      ;(c.mark??[0,0,0,0]).forEach((v,k)=>b.writeInt16LE(fine(v),o+44+k*2))
    })
    return b
  }
}

// ---- a skin over a solid ------------------------------------------------------
/** One corner in every small cube that the surface passes through, slid onto it. */
export function wrap(f:Field,lo:V,hi:V,cell:number){
  const n=[0,1,2].map(k=>Math.ceil((hi[k]-lo[k])/cell)+1),[X,Y,Z]=n,id=(x:number,y:number,z:number)=>x+X*(y+Y*z)
  const d=new Float32Array(X*Y*Z).fill(NaN),at=(x:number,y:number,z:number):V=>[lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell]
  // Look closely only where a coarse look finds the surface near.
  const c=4
  for(let z=0;z<Z;z+=c)for(let y=0;y<Y;y+=c)for(let x=0;x<X;x+=c){
    const m=f(at(x+c/2,y+c/2,z+c/2)),far=abs(m)>cell*c*1.6
    for(let k=z;k<min(Z,z+c);k++)for(let j=y;j<min(Y,y+c);j++)for(let i=x;i<min(X,x+c);i++)d[id(i,j,k)]=far?sign(m):f(at(i,j,k))
  }
  const points:V[]=[],index:number[]=[],own=new Int32Array(X*Y*Z).fill(-1)
  for(let z=0;z<Z-1;z++)for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++){
    const v=[0,1,2,3,4,5,6,7].map(k=>d[id(x+(k&1),y+(k>>1&1),z+(k>>2))]),inside=v.filter(a=>a<0).length
    if(!inside||inside===8)continue
    let p:V=[0,0,0],m=0
    for(let a=0;a<8;a++)for(const b of [1,2,4]){
      if(a&b||(v[a]<0)===(v[a|b]<0))continue
      const t=v[a]/(v[a]-v[a|b]),q:V=[x+(a&1),y+(a>>1&1),z+(a>>2)];q[b>>1]+=t;p=add(p,q);m++
    }
    own[id(x,y,z)]=points.length
    points.push(settle(f,at(p[0]/m,p[1]/m,p[2]/m),2))
  }
  for(let z=1;z<Z-1;z++)for(let y=1;y<Y-1;y++)for(let x=1;x<X-1;x++)for(let k=0;k<3;k++){
    const a=d[id(x,y,z)],e=[x,y,z];e[k]++
    const b=d[id(e[0],e[1],e[2])];if((a<0)===(b<0))continue
    const u=(k+1)%3,w=(k+2)%3,q=[[0,0],[1,0],[1,1],[0,1]].map(([i,j])=>{const g=[x,y,z];g[u]-=i;g[w]-=j;return own[id(g[0],g[1],g[2])]})
    if(min(...q)<0)continue
    if(a>0)q.reverse()
    // Split along the shorter diagonal.
    const s=(i:number,j:number)=>len(sub(points[q[i]],points[q[j]]))
    if(s(0,2)<s(1,3))index.push(q[0],q[1],q[2],q[0],q[2],q[3]);else index.push(q[1],q[2],q[3],q[1],q[3],q[0])
  }
  return {points,index}
}
/** How deep a place lies in folds and hollows: 1 in the open. */
export function open(f:Field,p:V,n:V,least=.35){
  let s=0
  for(const d of [.002,.005,.01,.018,.03])s+=max(0,d-f(add(p,n,d)))*.016/d/d**.15
  return clamp(1-s*9.5,least)
}

// ---- fewer triangles ------------------------------------------------------------
/** Draw a mesh with about `want` triangles, always giving up the edge that is
 * missed the least. Corners stay where they were, so whatever they carry stays
 * right. `care` says how much more than usual a place matters, `soft` blends in
 * the normals of those who left. */
export function thin(from:Mesh,want:number,care:(c:Corner)=>number=()=>1,soft=0):Mesh{
  const corners=from.corners.map(c=>({...c,n:[...c.n] as V})),faces:number[][]=[]
  for(let i=0;i<from.index.length;i+=3)faces.push([from.index[i],from.index[i+1],from.index[i+2]])
  // Corners in one place move as one.
  const places=new Map<string,number>(),home=new Int32Array(corners.length),where:V[]=[],members:number[][]=[]
  corners.forEach((c,i)=>{
    const key=c.p.map(v=>Math.round(v*2e5)).join()
    let k=places.get(key);if(k===undefined){places.set(key,k=where.length);where.push(c.p);members.push([])}
    home[i]=k;members[k].push(i)
  })
  // Of corners alike in one place, one is enough.
  const same=Int32Array.from(corners,(_,i)=>i)
  for(const m of members)for(let i=1;i<m.length;i++)for(let j=0;j<i;j++){
    const a=corners[m[i]],b=corners[m[j]]
    if(same[m[j]]===m[j]&&a.part===b.part&&dot(a.n,b.n)>.5&&(a.mark??[0,0,0,0]).every((v,k)=>abs(v-(b.mark?.[k]??0))<.02)){same[m[i]]=m[j];break}
  }
  let alive=0
  const live=faces.map(f=>{for(let k=0;k<3;k++)f[k]=same[f[k]];const [a,b,c]=f.map(k=>home[k]),ok=a!==b&&b!==c&&a!==c;if(ok)alive++;return ok})
  const around:Set<number>[]=where.map(()=>new Set())
  faces.forEach((f,i)=>{if(live[i])for(const k of f)around[home[k]].add(i)})
  const kinds=(k:number)=>{const s=new Set<number>();for(const i of around[k])for(const c of faces[i])if(home[c]===k)s.add(c);return s.size}
  // Of a seam between two garments both sides have to stay together.
  const sewn=(k:number)=>{const s=new Set<number>();for(const i of around[k])for(const c of faces[i])if(home[c]===k)s.add(corners[c].part);return s.size}
  const fits=(u:number,v:number)=>{const a=soft?sewn:kinds,n=a(u);return n<2||a(v)>=n}
  const Q=where.map(()=>new Float64Array(10)),care_=where.map((_,k)=>max(...members[k].map(i=>care(corners[i])))),weight=where.map(()=>0)
  const plane=(k:number,n:V,p:V,w:number)=>{const d=-dot(n,p),v=[...n,d];let i=0;for(let a=0;a<4;a++)for(let b=a;b<4;b++)Q[k][i++]+=w*v[a]*v[b]}
  const miss=(q:Float64Array,[x,y,z]:V)=>q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]
  const edges=new Map<string,number>(),name=(a:number,b:number)=>a<b?a+','+b:b+','+a
  faces.forEach((f,i)=>{if(!live[i])return
    const h=f.map(k=>home[k]),n=cross(sub(where[h[1]],where[h[0]]),sub(where[h[2]],where[h[0]])),area=len(n)/2,u=unit(n)
    for(const k of h){plane(k,u,where[k],area/3);weight[k]+=area/3}
    for(let k=0;k<3;k++){const e=name(h[k],h[(k+1)%3]);edges.set(e,(edges.get(e)??0)+1)}
  })
  const rim=new Uint8Array(where.length)
  faces.forEach((f,i)=>{if(!live[i])return
    const h=f.map(k=>home[k])
    for(let k=0;k<3;k++){const a=h[k],b=h[(k+1)%3];if(edges.get(name(a,b))!==1)continue
      rim[a]=rim[b]=1
      const n=cross(sub(where[h[1]],where[h[0]]),sub(where[h[2]],where[h[0]])),e=sub(where[b],where[a]),out=unit(cross(e,n)),w=3*dot(e,e)
      plane(a,out,where[a],w);plane(b,out,where[b],w)}
  })
  // What bends with other bones, or carries another mark, is worth keeping.
  const limb=(k:number)=>{const c=corners[members[k][0]];return c.rig[0]===c.rig[1]?[c.rig[0],0]:[max(c.rig[0],c.rig[1]),c.rig[0]>c.rig[1]?1-c.rig[2]:c.rig[2]]}
  // Of hair, how far inside its edge: the line has to stay where it is.
  const edging=(k:number)=>{const c=corners[members[k][0]];return c.kind===9?c.mark![0]:0}
  const cost=(u:number,v:number)=>{
    const q=new Float64Array(10);for(let i=0;i<10;i++)q[i]=Q[u][i]+Q[v][i]
    const [a,s]=limb(u),[b,t]=limb(v),d=a===b?s-t:s+t,l=len(sub(where[u],where[v]))
    const edge=edging(u)-edging(v)
    return (max(0,miss(q,where[v]))+weight[u]*((d*.02)**2+(l*.045)**2+(edge*.012)**2))*care_[u]
  }
  // ---- a heap of what to give up, cheapest on top ----
  const heap:[number,number,number,number][]=[],age=new Int32Array(where.length)
  const push=(e:[number,number,number,number])=>{let i=heap.push(e)-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}}
  const pop=()=>{const top=heap[0],last=heap.pop()!;if(heap.length){heap[0]=last;let i=0;for(;;){let m=i;for(const c of [2*i+1,2*i+2])if(c<heap.length&&heap[c][0]<heap[m][0])m=c;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top}
  const beside=(k:number)=>{const s=new Set<number>();for(const i of around[k])for(const c of faces[i])if(home[c]!==k)s.add(home[c]);return s}
  const offer=(u:number)=>{let best:[number,number]|undefined
    for(const v of beside(u)){
      if(rim[u]&&(!rim[v]||edges.get(name(u,v))!==1))continue
      if(!fits(u,v))continue
      const c=cost(u,v);if(!best||c<best[0])best=[c,v]
    }
    if(best)push([best[0],u,best[1],age[u]])
  }
  for(let k=0;k<where.length;k++)if(around[k].size)offer(k)
  const lit=(f:number[])=>f.reduce((s,c)=>add(s,corners[c].n),[0,0,0] as V)
  while(alive>want&&heap.length){
    const [paid,u,v,t]=pop()
    if(t!==age[u]||!around[u].size||!around[v].size)continue
    const shared=[...around[u]].filter(i=>faces[i].some(c=>home[c]===v)),rest=[...around[u]].filter(i=>!shared.includes(i))
    const bu=beside(u),both=[...beside(v)].filter(k=>bu.has(k)).length
    let fine=shared.length>0&&both===shared.length
    for(const i of fine?rest:[]){
      const h=faces[i].map(c=>where[home[c]]),g=faces[i].map(c=>where[home[c]===u?v:home[c]])
      const a=cross(sub(h[1],h[0]),sub(h[2],h[0])),b=cross(sub(g[1],g[0]),sub(g[2],g[0]))
      if(dot(unit(a),unit(b))<.35||len(b)<1e-9){fine=false;break}
      // Nor may it come to lie against the normals of its corners, step by step.
      const was=dot(a,lit(faces[i])),is=dot(b,lit(faces[i]))
      if(was>0&&is<=0){fine=false;break}
    }
    if(!fine){age[u]++;const s=[...bu].filter(k=>k!==v);let best:[number,number]|undefined
      for(const k of s){if(rim[u]&&(!rim[k]||edges.get(name(u,k))!==1)||!fits(u,k))continue;const c=cost(u,k);if((c>paid||c===paid&&k>v)&&(!best||c<best[0]||c===best[0]&&k<best[1]))best=[c,k]}
      if(best)push([best[0],u,best[1],age[u]])
      continue}
    // Each corner of u becomes its neighbour on the same sheet.
    const to=new Map<number,number>()
    for(const i of shared){const a=faces[i].find(c=>home[c]===u)!,b=faces[i].find(c=>home[c]===v)!;if(!to.has(a))to.set(a,b)}
    const sheets=new Set<number>();for(const i of around[v])for(const c of faces[i])if(home[c]===v)sheets.add(c)
    for(const i of rest)for(let k=0;k<3;k++){
      const c=faces[i][k];if(home[c]!==u)continue
      if(!to.has(c)){let b=-1,s=-9;for(const q of sheets){const d=dot(corners[q].n,corners[c].n)+(corners[q].part===corners[c].part?3:0);if(d>s)[s,b]=[d,q]}to.set(c,b)}
      faces[i][k]=to.get(c)!
    }
    if(soft)for(const [a,b] of to){const w=soft*min(1,weight[u]/max(1e-12,weight[v]));corners[b].n=unit(add(corners[b].n,corners[a].n,w));corners[b].shade=mix(corners[b].shade??1,corners[a].shade??1,w/(1+w))}
    for(const i of shared){live[i]=false;alive--;for(const c of faces[i])around[home[c]].delete(i)}
    // Rims run on.
    if(rim[u])for(const k of bu)if(k!==v&&edges.get(name(u,k))===1)edges.set(name(v,k),1)
    for(const k of bu)if(k!==v&&!edges.has(name(v,k)))edges.set(name(v,k),2)
    for(const i of rest)around[v].add(i)
    around[u].clear();for(let i=0;i<10;i++)Q[v][i]+=Q[u][i];weight[v]+=weight[u];care_[v]=max(care_[v],care_[u]*.9)
    for(const k of [v,...beside(v)]){age[k]++;offer(k)}
  }
  const out=new Mesh(),renamed=new Map<number,number>()
  faces.forEach((f,i)=>{if(live[i])for(const c of f){let k=renamed.get(c);if(k===undefined)renamed.set(c,k=out.put(corners[c]));out.index.push(k)}})
  return out
}
