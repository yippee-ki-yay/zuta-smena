// The small things on house fronts, modelled once each: sills, shutter boxes,
// pipes, outdoor units, lamps, plates. bake-fronts.mts says where they go.
//
// A piece looks out along +z with the wall at z = 0, x to the right as one
// stands before it, y up. Parts that come in any length are not scaled: every
// corner has an anchor, so a long sill keeps the ends of a short one.
import {random} from '../../src/geo.ts'
import {Builder,rgb} from '../../src/mesh.ts'
import {clothesline,fabric,flowerBox} from '../../src/balcony.ts'

type V=[number,number,number]
/** Finishes, see fittings.wesl. */
export const RENDER=0,PAINTED=65,CLOTH=67,PICTURE=25,LAMP=27,ZINC=30,PLASTIC=26,DARK=14
export interface Shape {data:Buffer;index:Uint32Array;vertices:number}
export interface Piece {
  name:string
  /** Drawn from close by, and further off. Without `far` it is only for those who stand before it. */
  near:Shape;far?:Shape
  /** Corners at no size at all: what each anchor adds is the size itself. */
  lo:V;hi:V
  /** Large enough to throw a shadow worth having. */
  cast:boolean
}
const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],plus=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a:V):V=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}

/** Gathers corners: place, direction, colour, finish, place on the picture, anchor. */
class Model {
  p:number[]=[];n:number[]=[];c:number[]=[];t:number[]=[];a:number[]=[];i:number[]=[]
  /** Colour and finish of what comes next. Tinted parts take the colour of the place. */
  ink=rgb(0xffffff);kind=RENDER;tint=false
  /** How far along x, y and z a corner follows the size of the place. */
  anchor:(p:V)=>V=()=>[0,0,0]
  use(color:number,kind=this.kind,tint=false){this.ink=rgb(color);this.kind=kind;this.tint=tint;return this}
  at(p:V,n:V,u?:[number,number],stick?:V){
    const k=this.p.length/3
    this.p.push(...p);this.n.push(...n);this.c.push(this.ink[0],this.ink[1],this.ink[2],this.tint?1:0,this.kind)
    // Without a picture the finish lies in metres on the side it shows.
    const [x,y,z]=n.map(Math.abs)
    this.t.push(...(u??(y>.7?[p[0],p[2]]:x>z?[p[2],p[1]]:[p[0],p[1]])));this.a.push(...(stick??this.anchor(p)))
    return k
  }
  tri(a:number,b:number,c:number){this.i.push(a,b,c)}
  quad(a:number,b:number,c:number,d:number){this.i.push(a,b,c,a,c,d)}
  flat(...corners:V[]){
    const n=unit(cross(sub(corners[1],corners[0]),sub(corners[2],corners[0]))),k=corners.map(p=>this.at(p,n))
    for(let j=2;j<k.length;j++)this.tri(k[0],k[j-1],k[j])
  }
  /** A box with soft edges: each edge blends between its two sides. Its back may be left out. */
  box(x0:number,y0:number,z0:number,x1:number,y1:number,z1:number,soft=.006,back=false){
    const lo:V=[x0,y0,z0],hi:V=[x1,y1,z1],mid=lo.map((v,k)=>(v+hi[k])/2) as V
    const b=Math.min(soft,...lo.map((v,k)=>(hi[k]-v)*.49))
    // Corner s (three signs) as seen on the side that looks along `axis`.
    const ids=new Map<string,number>()
    const corner=(axis:number,s:V)=>{
      const key=axis+':'+s,known=ids.get(key)
      if(known!==undefined)return known
      const p=[0,1,2].map(k=>(s[k]<0?lo[k]:hi[k])-(k===axis||k===2&&s[2]<0&&!back?0:s[k]*b)) as V,n:V=[0,0,0];n[axis]=s[axis]
      // Ends at the wall stay square: nobody looks behind.
      const id=this.at(p,n,undefined,this.anchor([mid[0]+s[0]*(hi[0]-mid[0]),mid[1]+s[1]*(hi[1]-mid[1]),mid[2]+s[2]*(hi[2]-mid[2])]))
      ids.set(key,id);return id
    }
    const face=(k:number[],out:V)=>{
      // Wind every face so that it looks outward.
      const q=k.map(i=>this.p.slice(i*3,i*3+3) as V),n=cross(sub(q[1],q[0]),sub(q[2],q[0]))
      const turn=n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0
      if(turn)k.reverse()
      if(k.length===3)this.tri(k[0],k[1],k[2]);else this.quad(k[0],k[1],k[2],k[3])
    }
    for(const axis of [0,1,2])for(const s of [-1,1]){
      if(axis===2&&s<0&&!back)continue
      const [u,v]=[(axis+1)%3,(axis+2)%3]
      face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([e,f])=>{const q:V=[0,0,0];q[axis]=s;q[u]=e;q[v]=f;return corner(axis,q)}),[0,1,2].map(k=>k===axis?s:0) as V)
    }
    if(b<.0005)return
    for(const free of [0,1,2]){
      const [u,v]=[(free+1)%3,(free+2)%3]
      for(const e of [-1,1])for(const f of [-1,1]){
        const q:V=[0,0,0];q[u]=e;q[v]=f
        if(!back&&q[2]<0)continue
        const m=q.slice() as V,w=q.slice() as V;m[free]=-1;w[free]=1
        face([corner(u,m),corner(u,w),corner(v,w),corner(v,m)],q)
      }
    }
    for(const x of [-1,1])for(const y of [-1,1])for(const z of back?[-1,1]:[1]){const s:V=[x,y,z];face([corner(0,s),corner(1,s),corner(2,s)],s)}
  }
  /** A pipe through these points, round at the bends of the path. */
  pipe(path:V[],r:number,sides:number,caps=true,radii?:number[]){
    const first=unit(sub(path[1],path[0]))
    let side=unit(cross(first,Math.abs(first[1])>.9?[0,0,1]:[0,1,0])),rows:number[][]=[]
    for(const [j,p] of path.entries()){
      const before=j?unit(sub(p,path[j-1])):first,after=j+1<path.length?unit(sub(path[j+1],p)):before
      const along=unit(plus(before,after)),stretch=1/Math.max(.5,along[0]*after[0]+along[1]*after[1]+along[2]*after[2])
      const d=side[0]*along[0]+side[1]*along[1]+side[2]*along[2];side=unit(plus(side,along,-d))
      const up=cross(along,side),stick=this.anchor(p),row:number[]=[]
      for(let k=0;k<=sides;k++){
        const t=k/sides*Math.PI*2,n=plus([side[0]*Math.cos(t),side[1]*Math.cos(t),side[2]*Math.cos(t)],up,Math.sin(t))
        row.push(this.at(plus(p,n,(radii?.[j]??r)*(k%2?1:1)*Math.min(stretch,1.3)),n,[k/sides*r*6.28,p[0]+p[1]+p[2]],stick))
      }
      if(j)for(let k=0;k<sides;k++)this.quad(rows[j-1][k],rows[j-1][k+1],row[k+1],row[k])
      rows.push(row)
    }
    if(caps)for(const [row,p,n] of [[rows[0],path[0],plus([0,0,0],first,-1)],[rows.at(-1)!,path.at(-1)!,unit(sub(path.at(-1)!,path.at(-2)!))]] as [number[],V,V][]){
      const stick=this.anchor(p),c=this.at(p,n,undefined,stick)
      const ring=row.slice(0,-1).map(i=>this.at(this.p.slice(i*3,i*3+3) as V,n,undefined,stick))
      for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];row===rows[0]?this.tri(c,b,a):this.tri(c,a,b)}
    }
  }
  /** A turned shape: pairs of radius and height along `axis` from `from`. */
  turned(from:V,axis:V,profile:[number,number][],sides:number){
    const w=unit(axis),u=unit(cross(Math.abs(w[1])>.9?[1,0,0]:[0,1,0],w)),v=cross(w,u),stick=this.anchor(from)
    let last:number[]=[]
    for(let j=1;j<profile.length;j++){
      const [[r0,h0],[r1,h1]]=[profile[j-1],profile[j]],slope=Math.hypot(r1-r0,h1-h0)||1,out=(h1-h0)/slope,lift=-(r1-r0)/slope
      const rows=[[r0,h0],[r1,h1]].map(([r,h])=>Array.from({length:sides+1},(_,k)=>{
        const t=k/sides*Math.PI*2,d=plus([u[0]*Math.cos(t),u[1]*Math.cos(t),u[2]*Math.cos(t)],v,Math.sin(t))
        return this.at(plus(plus(from,w,h),d,r),unit(plus([d[0]*out,d[1]*out,d[2]*out],w,lift)),undefined,stick)
      }))
      for(let k=0;k<sides;k++){if(r0>1e-5)this.tri(rows[0][k],rows[0][k+1],rows[1][k+1]);if(r1>1e-5)this.tri(rows[0][k],rows[1][k+1],rows[1][k])}
      last=rows[1]
    }
    return last
  }
  /** A picture from the sheet, filling the slot that the place names. */
  picture(x0:number,y0:number,x1:number,y1:number,z:number,kind=PICTURE,part=[0,0,1,1]){
    const old=this.kind;this.kind=kind
    const [u0,v0,u1,v1]=part,n:V=[0,0,1],k=[this.at([x0,y0,z],n,[u0,v1]),this.at([x1,y0,z],n,[u1,v1]),this.at([x1,y1,z],n,[u1,v0]),this.at([x0,y1,z],n,[u0,v0])]
    this.quad(k[0],k[1],k[2],k[3]);this.kind=old
  }
  /** Something the web game models already, in its own frame along a wall. */
  borrow(make:(m:Builder,s:{x:number;z:number;u:number;v:number;len:number;angle:number})=>void,kind?:number){
    const b=new Builder();make(b,{x:0,z:0,u:-1,v:0,len:9,angle:Math.PI})
    const from=this.p.length/3
    for(let j=0;j<b.size;j++){
      const p=b.pos.slice(j*3,j*3+3) as V
      this.p.push(...p);this.n.push(...unit(b.norm.slice(j*3,j*3+3) as V));this.t.push(b.uv[j*2],b.uv[j*2+1]);this.a.push(...this.anchor(p))
      this.c.push(b.col[j*3]/255,b.col[j*3+1]/255,b.col[j*3+2]/255,0,kind??(b.tag[j]===65?PAINTED:b.tag[j]))
    }
    this.i.push(...b.indices.map(j=>j+from))
  }
  shape():Shape{
    const count=this.p.length/3,data=Buffer.alloc(count*32)
    for(let j=0;j<count;j++){
      const o=j*32
      for(let k=0;k<3;k++){data.writeFloatLE(this.p[j*3+k],o+k*4);data.writeInt8(Math.round(this.n[j*3+k]*127)||0,o+12+k);data.writeUInt8(Math.round(Math.min(1,this.c[j*5+k])*255),o+16+k);data.writeInt8(Math.round(this.a[j*3+k]*2),o+28+k)}
      data.writeUInt8(this.c[j*5+4],o+15);data.writeUInt8(this.c[j*5+3]*255,o+19)
      data.writeFloatLE(this.t[j*2],o+20);data.writeFloatLE(this.t[j*2+1],o+24)
    }
    return {data,index:Uint32Array.from(this.i),vertices:count}
  }
}
/** Every corner goes with the side of the piece it is on. */
const ends=(x:boolean,y:boolean,z=false)=>(p:V):V=>[x?Math.sign(p[0])*.5:0,y?Math.sign(p[1])*.5:0,z&&p[2]>.001?1:0]

export const pieces:Piece[]=[]
function piece(name:string,near:(m:Model)=>void,far?:(m:Model)=>void,cast=false){
  const a=new Model();near(a)
  const lo:V=[9,9,9],hi:V=[-9,-9,-9]
  for(let j=0;j<a.p.length;j++){lo[j%3]=Math.min(lo[j%3],a.p[j]);hi[j%3]=Math.max(hi[j%3],a.p[j])}
  let b:Model|undefined
  if(far){b=new Model();far(b)}
  pieces.push({name,near:a.shape(),far:b?.shape(),lo,hi,cast})
}
export const number=(name:string)=>{const k=pieces.findIndex(p=>p.name===name);if(k<0)throw new Error('No piece '+name);return k}

// ---- stone, render and sheet metal ------------------------------------------
const e=1e-4
// A plain block of any size. Its centre stands on the wall.
piece('block',m=>{m.use(0xffffff,RENDER,true).anchor=ends(true,true,true);m.box(-e,-e,0,e,e,2*e,0);soften(m,.007)},
  m=>{m.use(0xffffff,RENDER,true).anchor=ends(true,true,true);m.box(-e,-e,0,e,e,2*e,0)},true)
piece('block-painted',m=>{m.use(0xffffff,PAINTED,true).anchor=ends(true,true,true);m.box(-e,-e,0,e,e,2*e,0);soften(m,.004)},
  m=>{m.use(0xffffff,PAINTED,true).anchor=ends(true,true,true);m.box(-e,-e,0,e,e,2*e,0)},true)
/** Bevel a box of no size: a box made at 20 cm, moved back into its corners. */
function soften(m:Model,b:number){
  const {ink,kind,tint,anchor}=m;Object.assign(m,{p:[],n:[],c:[],t:[],a:[],i:[]});m.ink=ink;m.kind=kind;m.tint=tint;m.anchor=anchor
  m.box(-.1,-.1,0,.1,.1,.2,b)
  for(let j=0;j<m.p.length;j+=3){
    m.p[j]-=Math.sign(m.p[j])*.1;m.p[j+1]-=Math.sign(m.p[j+1])*.1;if(m.p[j+2]>.001)m.p[j+2]-=.2
  }
}
// A window sill: falls to the front, with a lip that lets the rain drip.
piece('sill',m=>{
  m.use(0xffffff,RENDER,true).anchor=p=>[Math.sign(p[0])*.5,0,p[2]>.001?1:0]
  // Side view, from the wall over the top to the underside. z is measured back from the front edge.
  const line:[number,number][]=[[0,.052],[-.012,.03],[-.003,.024],[0,.012],[0,-.014],[-.004,-.02],[-.018,-.02],[-.02,-.008],[-.034,-.008],[0,-.008]]
  const at=(x:number,k:number):V=>[x*e,line[k][1],k===0||k===9?0:.002+line[k][0]+.0]
  for(let k=1;k<line.length;k++){
    const a=line[k-1],b=line[k],dz=(k===9?-.2:b[0])-(k===1?-.2:a[0]),dy=b[1]-a[1],l=Math.hypot(dz,dy),n:V=[0,dz/l,-dy/l]
    const q=[[-1,k-1],[1,k-1],[1,k],[-1,k]].map(([x,j])=>m.at(at(x,j),n,[x*.2,line[j][0]],[x*.5,0,j===0||j===9?0:1]))
    m.quad(q[3],q[2],q[1],q[0])
  }
  for(const x of [-1,1]){const n:V=[x,0,0],q=[0,1,3,4,9].map(j=>m.at(at(x,j),n,[line[j][0],line[j][1]],[x*.5,0,j===0||j===9?0:1]));for(let j=2;j<5;j++)x<0?m.tri(q[0],q[j],q[j-1]):m.tri(q[0],q[j-1],q[j])}
},m=>{m.use(0xffffff,RENDER,true).anchor=p=>[Math.sign(p[0])*.5,0,p[2]>.001?1:0];m.box(-e,-.018,0,e,.04,2*e,0)},true)
// The box a roller shutter winds up in, round at the front, with its slot below.
piece('roller',m=>{
  m.use(0xffffff,PAINTED,true)
  const line:[number,number][]=[[.5,-.5],[1,-.5]];for(let k=1;k<=5;k++){const t=k/5*Math.PI/2;line.push([1-.35*(1-Math.cos(t)),.2+.3*Math.sin(t)])}line.push([0,.5])
  const row=(x:number,n?:V)=>line.map(([z,y])=>m.at([0,0,0],n??[0,0,1],[x*.5,y*.2],[x*.5,y,z]))
  // Anchors carry the whole outline, in halves: round them once, here.
  const shape=[[0,-1,2],[2,-1,2],[2,1,2],[0,1,2]];void shape;void row
  m.anchor=ends(true,true,true);m.box(-.1,-.1,0,.1,.1,.2,.032)
  for(let j=0;j<m.p.length;j+=3){m.p[j]-=Math.sign(m.p[j])*.1;m.p[j+1]-=Math.sign(m.p[j+1])*.1;if(m.p[j+2]>.001)m.p[j+2]-=.2}
  m.use(0x17191a,DARK).anchor=p=>[Math.sign(p[0])*.5,-.5,p[2]>.06?1:0]
  m.flat([-.02,-.0008,.028],[-.02,-.0008,-.02+.1],[.02,-.0008,-.02+.1],[.02,-.0008,.028]);for(let j=m.p.length-12;j<m.p.length;j+=3)if(m.p[j+2]>.06)m.p[j+2]-=.115
},m=>{m.use(0xffffff,PAINTED,true).anchor=ends(true,true,true);m.box(-e,-e,0,e,e,2*e,0)},true)
// One leaf of a louvred shutter, 45 by 140 cm. Places give it a scale.
const leaf=(m:Model,slats:number)=>{
  m.use(0xffffff,PAINTED,true)
  for(const x of [-.225,.175])m.box(x,-.7,0,x+.05,.7,.038,.004)
  for(const y of [-.7,-.03,.64])m.box(-.175,y,.002,.175,y+.06,.035,.003)
  for(let k=0;k<slats;k++){const y=-.63+1.26*(k+.5)/slats;if(Math.abs(y)<.05)continue
    const h=.62/slats
    m.flat([-.176,y-h*.9,.031],[.176,y-h*.9,.031],[.176,y+h*.7,.012],[-.176,y+h*.7,.012]);m.flat([-.176,y-h*.9,.031],[-.176,y-h*.9,.004],[.176,y-h*.9,.004],[.176,y-h*.9,.031])}
}
piece('leaf',m=>leaf(m,22),m=>{m.use(0xffffff,PAINTED,true);m.box(-.225,-.7,0,.225,.7,.036,0)},true)
// ---- iron ---------------------------------------------------------------------
piece('bar',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e,0],[0,e,0]],.007,6,false)},undefined)
piece('rail',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.box(-e,-.016,-.006,e,.016,.006,0,true)},
  m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.box(-e,-.016,-.006,e,.016,.006,0)},false)
piece('handrail',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.box(-.03,-.014,-.022,.03,.014,.022,.006,true);for(let j=0;j<m.p.length;j+=3)m.p[j]-=Math.sign(m.p[j])*.03},
  m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.box(-e,-.014,-.022,e,.014,.022,0)},true)
piece('stay',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[0,0,p[2]>.01?1:0];m.box(-.008,-.008,0,.008,.008,.02,0);for(let j=2;j<m.p.length;j+=3)if(m.p[j]>.01)m.p[j]-=.02
  m.anchor=()=>[0,0,0];m.turned([0,0,0],[0,0,1],[[.02,0],[.02,.004],[.009,.006]],8)})
// ---- rain water ------------------------------------------------------------------
piece('pipe',m=>{m.use(0xffffff,ZINC,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e,0],[0,e,0]],.06,12,false)},
  m=>{m.use(0xffffff,ZINC,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e,0],[0,e,0]],.06,6,false)},true)
// Joint and clip. z of the place is how far the pipe stands off.
piece('clip',m=>{
  m.use(0xffffff,ZINC,true).anchor=()=>[0,0,1]
  m.turned([0,-.03,0],[0,1,0],[[.06,0],[.0665,.001],[.0665,.018],[.06,.019]],12);m.turned([0,.02,0],[0,1,0],[[.06,0],[.064,.004],[.064,.05],[.06,.054]],12)
  for(const x of [-1,1])m.box(Math.min(x*.06,x*.09),-.03,-.006,Math.max(x*.06,x*.09),-.011,.006,.002,true)
  m.anchor=p=>[0,0,p[2]>.005?1:0];m.box(-.007,-.028,0,.007,-.013,.02,0);for(let j=m.p.length-72;j<m.p.length;j+=3)if(m.p[j+2]>.01)m.p[j+2]-=.07
})
piece('shoe',m=>{
  m.use(0xffffff,ZINC,true).anchor=()=>[0,0,1]
  m.pipe([[0,.34,0],[0,.19,0],[0,.13,.02],[0,.075,.07],[0,.045,.15]],.06,12,false)
  m.turned([0,.3,0],[0,1,0],[[.06,0],[.068,.004],[.068,.05],[.06,.054]],12)
  m.use(0x141516,DARK);m.turned([0,.0462,.148],unit([0,-.35,1]),[[.056,0],[.0,.001]],12)
},m=>{m.use(0xffffff,ZINC,true).anchor=()=>[0,0,1];m.pipe([[0,.34,0],[0,.13,.02],[0,.045,.15]],.06,6,true)},true)
// From the gutter back to the wall: y of the place is the drop, z how far out the gutter is.
piece('swan',m=>{
  m.use(0xffffff,ZINC,true);const path:V[]=[[0,0,0],[0,.1,0],[0,.17,.03],[0,-.13,-.03],[0,-.06,0],[0,0,0]]
  const stick:V[]=[[0,0,0],[0,0,0],[0,0,0],[0,1,1],[0,1,1],[0,1,1]];let j=0;m.anchor=()=>stick[j>=path.length?path.length-1:j]
  const old=m.at.bind(m);let count=0;m.at=(p,n,u,s)=>{void s;j=Math.floor(count/13);const k=old(p,n,u,stick[Math.min(j,5)]);count++;return k}
  m.pipe(path,.06,12,false)
})
const trough=(m:Model,n:number)=>{
  m.use(0xffffff,ZINC,true).anchor=p=>[Math.sign(p[0])*.5,0,0]
  const r=.065,arc=Array.from({length:n+1},(_,k)=>{const t=Math.PI*(1+k/n);return [Math.cos(t)*r,Math.sin(t)*r] as [number,number]})
  for(let k=0;k<n;k++)for(const s of [1,-1]){
    const q=[[-1,k],[1,k],[1,k+1],[-1,k+1]].map(([x,j])=>m.at([x*e,arc[j][1]*(s<0?.97:1)+r,arc[j][0]*(s<0?.97:1)+r],[0,s*arc[j][1]/r,s*arc[j][0]/r],[x*.2,j*.03]))
    s>0?m.quad(q[0],q[1],q[2],q[3]):m.quad(q[3],q[2],q[1],q[0])
  }
  for(const x of [-1,1]){const c=m.at([x*e,r,r],[x,0,0]),row=arc.map(([z,y])=>m.at([x*e,y+r,z+r],[x,0,0]));for(let k=0;k<n;k++)for(const turn of [0,1])turn?m.tri(c,row[k],row[k+1]):m.tri(c,row[k+1],row[k])}
}
piece('gutter',m=>{trough(m,8);m.anchor=p=>[Math.sign(p[0])*.5,0,0];m.pipe([[-e,.066,.132],[e,.066,.132]],.009,6,false)},m=>trough(m,3),true)
piece('gutter-strap',m=>{
  m.use(0xffffff,ZINC,true);const r=.068
  for(let k=0;k<6;k++){const a=Math.PI*(1+k/6),b=Math.PI*(1+(k+1)/6);m.flat([-.012,Math.sin(a)*r+.065,Math.cos(a)*r+.065],[.012,Math.sin(a)*r+.065,Math.cos(a)*r+.065],[.012,Math.sin(b)*r+.065,Math.cos(b)*r+.065],[-.012,Math.sin(b)*r+.065,Math.cos(b)*r+.065])}
})
// ---- outdoor units ---------------------------------------------------------------
// 80 by 56 cm, on two steel brackets, in three makes. Low over the ground it has
// short feet instead.
function unitOutside(m:Model,make:number,low=false){
  const w=.4,h=.28,z0=.075,z1=.345,body=[0xd9d8d0,0xcfd0ca,0xddd6c4][make]
  m.use(body,PLASTIC);m.box(-w,-h,z0,w,h,z1,.012,true)
  m.use(body,PLASTIC);m.box(-w-.004,h-.018,z0-.004,w+.004,h+.006,z1+.005,.006,true)
  // Brackets, feet and rubber.
  for(const x of [-.27,.27]){
    if(low){m.use(0x6f716d,ZINC);m.box(x-.018,-h-.045,0,x+.018,-h+.001,.36,.003,true);continue}
    m.use(0x8d8f8b,ZINC);m.box(x-.018,-h-.3,0,x+.018,-h+.06,.006,.001);m.box(x-.017,-h-.052,.004,x+.017,-h-.02,.37,.002,true)
    m.flat([x-.014,-h-.05,.3],[x-.014,-h-.05,.34],[x-.014,-h-.285,.006],[x-.014,-h-.3,.006]);m.flat([x+.014,-h-.3,.006],[x+.014,-h-.285,.006],[x+.014,-h-.05,.34],[x+.014,-h-.05,.3])
    m.flat([x-.014,-h-.3,.006],[x+.014,-h-.3,.006],[x+.014,-h-.05,.34],[x-.014,-h-.05,.34])
    for(const y of [-h-.26,-h+.02])m.turned([x,y,.005],[0,0,1],[[.011,0],[.011,.007],[0,.008]],6)
    for(const z of [.11,.305]){m.use(0x26282a,PAINTED);m.box(x-.024,-h-.021,z-.022,x+.024,-h+.001,z+.022,.003,true);m.use(0x8d8f8b,ZINC)}
  }
  const cx=-.105,r=.222,f=z1
  if(make<2){
    // Fan behind a guard of rings and spokes.
    m.use(0x0d1012,DARK);m.turned([cx,0,f+.0006],[0,0,1],[[r,0],[0,.0002]],28)
    m.use(0x4b5152,PAINTED);for(let k=0;k<3;k++){const t=k*2.094+.4,c=(a:number,q:number,z:number):V=>[cx+Math.cos(t+a)*q,Math.sin(t+a)*q,f+z];m.flat(c(0,.04,.002),c(.95,.06,.002),c(.75,.19,.004),c(-.1,.2,.001))}
    m.use(body,PLASTIC);m.turned([cx,0,f],[0,0,1],[[r+.018,0],[r+.014,.011],[r-.002,.012],[r-.005,.001]],28)
    m.use(make?0x6b6f6e:0xaeb0ab,PAINTED)
    for(const q of [.05,.084,.118,.152,.186])m.turned([cx,0,f+.008],[0,0,1],[[q+.0028,0],[q,.004],[q-.0028,0]],22)
    for(let k=0;k<8;k++){const t=k*Math.PI/4,a=.02,b=r,s=.003,d:V=[Math.cos(t),Math.sin(t),0],o:V=[-Math.sin(t)*s,Math.cos(t)*s,0],z=f+.0125
      m.flat([cx+d[0]*a-o[0],d[1]*a-o[1],z],[cx+d[0]*b-o[0],d[1]*b-o[1],z],[cx+d[0]*b+o[0],d[1]*b+o[1],z],[cx+d[0]*a+o[0],d[1]*a+o[1],z])}
    m.use(body,PLASTIC);m.turned([cx,0,f+.008],[0,0,1],[[.032,0],[.03,.008],[0,.01]],14)
  }else{
    // A square guard of slats.
    m.use(0x0d1012,DARK);m.flat([cx-r,-r,f+.0008],[cx+r,-r,f+.0008],[cx+r,r,f+.0008],[cx-r,r,f+.0008])
    m.use(body,PLASTIC);for(let k=0;k<13;k++){const y=-r+2*r*(k+.5)/13;m.box(cx-r,y-.005,f,cx+r,y+.005,f+.011,.002)}
    for(const x of [-r,0,r])m.box(cx+x-.007,-r-.006,f,cx+x+.007,r+.006,f+.014,.002)
    for(const y of [-r,r])m.box(cx-r-.007,y-.007,f,cx+r+.007,y+.007,f+.014,.002)
  }
  // The flap over the valves, its handle and the maker's badge.
  m.use(body,PLASTIC);m.box(.235,-.17,f-.001,.375,.2,f+.006,.003);m.use(0x3a3f41,DARK);m.flat([.27,.14,f+.0066],[.34,.14,f+.0066],[.34,.158,f+.0066],[.27,.158,f+.0066])
  m.use([0x294f72,0x8f2f2b,0x3c4448][make],PAINTED);m.flat([.255,.222,f+.0008],[.35,.222,f+.0008],[.35,.243,f+.0008],[.255,.243,f+.0008])
  m.use(0xd9b62e,PAINTED);m.flat([.27,-.215,f+.0008],[.3,-.215,f+.0008],[.3,-.19,f+.0008],[.27,-.19,f+.0008])
  // Cold lines in white foam, back into the wall, and the cable beside them.
  m.use(0xd7d2c3,PLASTIC);m.pipe([[.4,-.16,.2],[.44,-.165,.2],[.462,-.185,.19],[.468,-.22,.15],[.468,-.225,.06],[.468,-.225,-.004]],.02,8,false)
  m.use(0xcac5b6,PLASTIC);m.pipe([[.4,-.205,.17],[.432,-.21,.17],[.446,-.235,.15],[.446,-.25,.05],[.446,-.25,-.004]],.013,6,false)
  m.use(0xb9b3a2,RENDER);m.turned([.46,-.237,.0],[0,0,1],[[.046,0],[.04,.008],[.02,.012]],10)
}
const unitAfar=(m:Model,make:number)=>{
  const f=.345;m.use([0xd9d8d0,0xcfd0ca,0xddd6c4][make],PLASTIC);m.box(-.404,-.28,.071,.404,.286,f,0,true)
  m.use(0x24282a,DARK);m.turned([-.105,0,f+.003],[0,0,1],[[.222,0],[0,.0005]],10)
  m.use(0x8d8f8b,ZINC);for(const x of [-.27,.27])m.box(x-.018,-.33,0,x+.018,-.3,.37,0,true)
}
piece('unit-low',m=>unitOutside(m,0,true),m=>unitAfar(m,0),true)
for(const k of [0,1,2])piece('unit-'+k,m=>unitOutside(m,k),m=>unitAfar(m,k),true)
// Where the water drips: a thin ribbed hose down the wall. y of the place is its length.
piece('hose',m=>{m.use(0xcfcabb,PLASTIC);const n=7;const stick:V[]=[],path:V[]=[]
  path.push([0,0,.17],[0,-.05,.15],[.004,-.09,.07]);stick.push([0,0,0],[0,0,0],[0,0,0])
  for(let k=0;k<=n;k++){path.push([Math.sin(k*1.9)*.006,k===n?0:-.13*(k===0?1:0),.018+(k===n?.03:0)]);stick.push([0,k===0?0:-k/n,0])}
  let count=0;const old=m.at.bind(m);m.at=(p,q,u)=>{const j=Math.min(path.length-1,Math.floor(count++/7));return old(p,q,u,stick[j])};m.pipe(path,.009,6,false)})
// ---- aerials, lamps, eyes ------------------------------------------------------------
piece('dish',m=>{
  m.use(0x8b8e8c,ZINC);m.box(-.05,-.07,0,.05,.07,.006,.001);for(const x of [-.035,.035])for(const y of [-.05,.05])m.turned([x,y,.005],[0,0,1],[[.009,0],[.009,.006],[0,.007]],6)
  m.pipe([[0,0,.004],[0,0,.24],[0,.03,.27],[0,.3,.27]],.019,10)
  m.box(-.045,.1,.25,.045,.2,.31,.004,true)
  const c:V=[0,.24,.35],ax=unit([.35,.5,1]),u=unit(cross([0,1,0],ax)),v=cross(ax,u),R=.36,rows:number[][][]=[[],[]]
  for(const [s,ink] of [[0,0xcfcfc9],[1,0xa9aaa5]] as const){m.use(ink,PAINTED)
    for(let j=0;j<=5;j++){const r=R*j/5,row:number[]=[];for(let k=0;k<=24;k++){const t=k/24*6.2832,d=plus([u[0]*Math.cos(t),u[1]*Math.cos(t),u[2]*Math.cos(t)],v,Math.sin(t)*1.08)
      const h=r*r*.55-(s?.006:0),n=unit(plus(ax,d,-2*r*.55));row.push(m.at(plus(plus(c,d,r),ax,h),s?[-n[0],-n[1],-n[2]]:n))}rows[s].push(row)
      if(j)for(let k=0;k<24;k++)s?m.quad(rows[1][j-1][k+1],rows[1][j-1][k],row[k],row[k+1]):m.quad(rows[0][j-1][k],rows[0][j-1][k+1],row[k+1],row[k])}}
  const foot=plus(plus(c,v,-R*1.05),ax,.07),lens=plus(plus(c,ax,.46),v,-.16);m.use(0x8b8e8c,ZINC);m.pipe([foot,plus(lens,v,-.02)],.011,6)
  m.use(0xd6d5cd,PLASTIC);m.turned(lens,plus([0,0,0],unit(sub(c,lens)),1),[[0,-.06],[.022,-.06],[.022,0],[.032,.004],[.03,.03],[0,.034]],10)
  m.use(0x1b1d1f,PAINTED);m.pipe([plus(lens,ax,.03),plus(foot,[0,-.03,.02]),[.02,.02,.1],[.05,-.06,.012]],.0045,5,false)
},m=>{m.use(0x8b8e8c,ZINC);m.pipe([[0,0,0],[0,0,.27],[0,.24,.3]],.02,4)
  m.use(0xcfcfc9,PAINTED);const c:V=[0,.24,.35],ax=unit([.35,.5,1]);for(const s of [1,-1])m.turned(plus(c,ax,s>0?0:.001),ax,s>0?[[.37,.07],[0,0]]:[[0,-.005],[.37,.065]],12)},true)
piece('camera',m=>{
  m.use(0xd8d8d2,PLASTIC);m.turned([0,0,0],[0,0,1],[[.045,0],[.045,.018],[.03,.026],[.0,.027]],14);m.pipe([[0,0,.02],[0,-.005,.07],[0,-.03,.09]],.013,8)
  const d=unit([.25,-.34,1]);m.turned([0,-.05,.05],d,[[0,-.01],[.03,-.006],[.034,.01],[.034,.14],[.037,.145],[.037,.155],[.031,.156]],14);m.use(0x0b0d0f,DARK);m.turned([0,-.05,.05],d,[[.031,.152],[0,.1521]],14)
  m.use(0xd8d8d2,PLASTIC);m.pipe([[.02,.01,.006],[.06,.05,.008],[.07,.13,.006]],.005,5,false)
})
piece('camera-dome',m=>{m.use(0xdcdcd6,PLASTIC);m.box(-.03,-.05,0,.03,.05,.012,.003);m.pipe([[0,.01,.01],[0,.01,.09],[0,-.01,.1]],.014,8);m.turned([0,-.005,.1],[0,-1,0],[[0,-.006],[.035,-.004],[.056,.008],[.056,.03]],16);m.use(0x0c0e11,DARK);m.turned([0,-.035,.1],[0,-1,0],[[.05,0],[.045,.022],[.027,.04],[0,.046]],16)})
// Cast iron bulkhead lamp, a tall glass for a newer door and a lantern for an old one.
piece('lamp-round',m=>{
  m.use(0x3a3d3c,PAINTED);m.turned([0,0,0],[0,0,1],[[.11,0],[.11,.018],[.098,.03]],20);m.use(0xfff0d2,LAMP);m.turned([0,0,.026],[0,0,1],[[.095,0],[.088,.035],[.06,.064],[0,.078]],20)
  m.use(0x3a3d3c,PAINTED);for(const t of [0,Math.PI/2]){const c=(a:number):V=>[Math.cos(t)*Math.cos(a)*.1,Math.sin(t)*Math.cos(a)*.1,.026+Math.sin(a)*.086];m.pipe([0,.5,1.05,1.57,2.09,2.64,3.14].map(c),.006,6,false)}
  m.turned([0,0,.108],[0,0,1],[[.014,0],[0,.008]],8)
})
piece('lamp-tube',m=>{m.use(0x2d3031,PAINTED);m.box(-.045,-.09,0,.045,.09,.02,.004);m.box(-.014,-.015,.015,.014,.015,.06,.002);m.turned([0,-.13,.1],[0,1,0],[[0,-.004],[.045,0],[.047,.02],[.047,.24],[.045,.26],[0,.264]],16)
  m.use(0xffeccb,LAMP);for(const s of [1,-1])m.turned([0,s>0?.1342:-.1342,.1],[0,s,0],[[.036,0],[0,.0005]],16)})
piece('lamp-lantern',m=>{
  m.use(0x1f2322,PAINTED);m.box(-.03,-.12,0,.03,.1,.012,.003);m.pipe([[0,-.08,.01],[0,-.1,.08],[0,-.06,.15],[0,.02,.17]],.01,8);m.pipe([[0,.07,.01],[0,.04,.06],[0,-.02,.07],[0,-.05,.05]],.006,6,false)
  m.use(0xffecc6,LAMP);m.turned([0,.045,.17],[0,1,0],[[.045,0],[.07,.19]],6);m.use(0x1f2322,PAINTED);m.turned([0,.02,.17],[0,1,0],[[0,0],[.03,0],[.05,.02],[.048,.028]],6)
  m.turned([0,.235,.17],[0,1,0],[[.072,-.004],[.088,0],[.08,.02],[.03,.075],[.014,.08],[.016,.1],[0,.115]],12)
  for(let k=0;k<6;k++){const t=k/6*6.2832,f=(r:number,y:number):V=>{const u=unit(cross([1,0,0],[0,1,0]));void u;return [Math.cos(t)*r,y,.17+Math.sin(t)*r]};m.pipe([f(.046,.045),f(.071,.235)],.0045,4,false)}
})
// ---- wires, boxes, gas ------------------------------------------------------------------
piece('wire',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.pipe([[-e,0,.011],[e,0,.011]],.0095,6,false)})
piece('wire-up',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e,.011],[0,e,.011]],.0095,6,false)})
piece('wire-clip',m=>{m.use(0x8e908c,ZINC);m.box(-.008,-.026,0,.008,.026,.0225,.004)})
piece('wire-clip-up',m=>{m.use(0x8e908c,ZINC);m.box(-.026,-.008,0,.026,.008,.0225,.004)})
piece('junction',m=>{m.use(0xffffff,PLASTIC,true);m.box(-.075,-.055,0,.075,.055,.062,.007);m.box(-.079,-.059,.044,.079,.059,.05,.002);for(const x of [-.062,.062])for(const y of [-.042,.042]){m.use(0x6d6f6b,ZINC);m.turned([x,y,.061],[0,0,1],[[.006,0],[.005,.003],[0,.0035]],8)}
  m.use(0x3a3c3c,PAINTED);for(const x of [-.03,.03])m.turned([x,-.053,.03],[0,-1,0],[[.013,0],[.013,.014],[.0,.016]],8)})
// The cabinet with the meters: a grey door with a lock, and its picture.
piece('cabinet',m=>{m.use(0xffffff,PLASTIC,true);m.box(-.3,-.42,0,.3,.42,.13,.01);m.box(-.275,-.395,.125,.275,.395,.14,.005)
  m.use(0x5a5d5b,PAINTED);m.turned([.235,0,.139],[0,0,1],[[.018,0],[.016,.006],[0,.007]],12);for(const y of [-.3,.3])m.box(-.29,y-.035,.13,-.272,y+.035,.146,.003)
  m.use(0x6c6f6d,DARK);for(let k=0;k<5;k++)m.flat([-.12,-.34+k*.018,.1405],[.12,-.34+k*.018,.1405],[.12,-.332+k*.018,.1405],[-.12,-.332+k*.018,.1405])
  m.use(0xffffff,PICTURE);m.picture(-.07,.1,.07,.24,.1408)},m=>{m.use(0xffffff,PLASTIC,true);m.box(-.3,-.42,0,.3,.42,.14,0)},true)
piece('gas-pipe',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[Math.sign(p[0])*.5,0,0];m.pipe([[-e,0,.06],[e,0,.06]],.021,8,false)})
piece('gas-pipe-up',m=>{m.use(0xffffff,PAINTED,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e,.06],[0,e,.06]],.021,8,false)})
piece('gas-bend',m=>{m.use(0xffffff,PAINTED,true);m.pipe([[.08,0,.06],[.035,0,.06],[.01,.01,.06],[0,.035,.06],[0,.08,.06]],.0235,8,false);for(const [p,d] of [[[.07,0,.06],[1,0,0]],[[0,.07,.06],[0,1,0]]] as [V,V][])m.turned(p,d,[[.023,0],[.029,.003],[.029,.02],[.022,.023]],10)})
piece('gas-hold',m=>{m.use(0x8e908c,ZINC);m.turned([-.009,0,.06],[1,0,0],[[.021,0],[.026,.001],[.026,.017],[.021,.018]],10);m.box(-.006,-.006,0,.006,.006,.04,0);m.turned([0,0,0],[0,0,1],[[.022,0],[.02,.004],[0,.005]],8)})
piece('gas-box',m=>{m.use(0xffffff,PAINTED,true);m.box(-.19,-.23,0,.19,.23,.2,.008);m.box(-.17,-.21,.195,.17,.21,.208,.004);m.use(0x4f5254,PAINTED);m.turned([.13,0,.207],[0,0,1],[[.014,0],[.012,.006],[0,.007]],10);m.use(0x2a2c2d,DARK);for(let k=0;k<4;k++)m.flat([-.1,.13+k*.016,.2085],[.1,.13+k*.016,.2085],[.1,.138+k*.016,.2085],[-.1,.138+k*.016,.2085])
  m.picture(-.06,-.1,.06,.02,.2085)},m=>{m.use(0xffffff,PAINTED,true);m.box(-.19,-.23,0,.19,.23,.208,0)},true)
// ---- at the door --------------------------------------------------------------------------
piece('pull',m=>{m.use(0xffffff,ZINC,true).anchor=p=>[0,Math.sign(p[1])*.5,0];m.pipe([[0,-e-.06,.062],[0,e+.06,.062]],.0135,12);for(const y of [-.001,.001])m.pipe([[0,y,0],[0,y,.06]],.009,8,false)
  for(const y of [-.001,.001])m.turned([0,y,0],[0,0,1],[[.02,0],[.02,.004],[.009,.006]],12)})
piece('lever',m=>{m.use(0xffffff,ZINC,true);m.box(-.022,-.11,0,.022,.11,.007,.003);m.turned([0,.045,.006],[0,0,1],[[.013,0],[.011,.04]],10);m.pipe([[0,.045,.045],[-.02,.045,.05],[-.115,.045,.05]],.0085,8)
  m.use(0x17181a,DARK);m.turned([0,-.045,.0072],[0,0,1],[[.009,0],[0,.0004]],10)})
piece('intercom',m=>{m.use(0xffffff,ZINC,true);m.box(-.06,-.15,0,.06,.15,.016,.004);m.box(-.064,.143,.0,.064,.151,.034,.002);m.picture(-.054,-.142,.054,.14,.0166)
  for(let k=0;k<6;k++)for(const x of [-.02,.041]){m.use(0xb9bbb8,ZINC);m.turned([x,-.118+k*.026,.0164],[0,0,1],[[.0072,0],[.0062,.0035],[0,.004]],8)}})
piece('letters',m=>{m.use(0xffffff,PAINTED,true);m.box(-.36,-.3,0,.36,.3,.018,.004)
  for(let a=0;a<3;a++)for(let b=0;b<3;b++){const x=-.235+a*.235,y=-.195+b*.195;m.use(0xffffff,PAINTED,true);m.box(x-.111,y-.091,.016,x+.111,y+.091,.112,.005)
    m.use(0x141617,DARK);m.flat([x-.085,y+.045,.1124],[x+.085,y+.045,.1124],[x+.085,y+.062,.1124],[x-.085,y+.062,.1124]);m.use(0x9a9c98,ZINC);m.turned([x+.085,y-.03,.112],[0,0,1],[[.008,0],[.007,.003],[0,.0032]],8)
    m.use(0xffffff,PICTURE);m.picture(x-.06,y-.02,x+.04,y+.022,.1126,PICTURE,[a/3,b/3,(a+1)/3,(b+1)/3])}},undefined,true)
piece('plate',m=>{m.use(0xffffff,PICTURE);const w=.16,h=.11;m.use(0x0f2c5a,PAINTED);m.box(-w,-h,0,w,h,.007,.002);m.picture(-w+.003,-h+.003,w-.003,h-.003,.0074,PLASTIC-1);m.use(0x9b9d9a,ZINC);for(const x of [-w+.014,w-.014])for(const y of [-h+.014,h-.014])m.turned([x,y,.0074],[0,0,1],[[.005,0],[.004,.002],[0,.0025]],6)})
piece('street-plate',m=>{const w=.45,h=.15;m.use(0x0f2c5a,PAINTED);m.box(-w,-h,0,w,h,.009,.003);m.use(0xffffff,PICTURE);m.picture(-w+.004,-h+.004,w-.004,h-.004,.0094);m.use(0x9b9d9a,ZINC);for(const x of [-w+.02,w-.02])for(const y of [-h+.02,h-.02])m.turned([x,y,.0094],[0,0,1],[[.006,0],[.005,.002],[0,.0026]],6)},
  m=>{const w=.45,h=.15;m.use(0x0f2c5a,PAINTED);m.box(-w,-h,0,w,h,.009,0);m.use(0xffffff,PICTURE);m.picture(-w,-h,w,h,.0094)})
piece('poster',m=>{m.use(0xffffff,PICTURE);m.picture(-.25,-.35,.25,.35,.0035)},m=>{m.use(0xffffff,PICTURE);m.picture(-.25,-.35,.25,.35,.0035)})
piece('notice',m=>{m.use(0xffffff,PICTURE);m.picture(-.105,-.15,.105,.15,.003);m.use(0xd8cf9a,PLASTIC);for(const [x,y] of [[-.09,.14],[.09,.143],[-.08,-.145]])m.flat([x-.03,y-.008,.0036],[x+.03,y-.012,.0036],[x+.03,y+.006,.0036],[x-.03,y+.01,.0036])})
// Three sockets on a cast shield, empty for most of the year.
piece('flags',m=>{m.use(0xffffff,PAINTED,true);m.turned([0,0,0],[0,0,1],[[.085,0],[.085,.012],[.07,.02],[0,.021]],16);for(const t of [-.5,0,.5]){const d=unit([Math.sin(t),.95,.8]);m.turned([Math.sin(t)*.03,-.02,.02],d,[[.02,0],[.02,.13],[.023,.131],[.023,.145],[.0175,.146],[.0175,.06]],10)}})
// A window of the cellar behind an iron grating.
piece('cellar',m=>{m.use(0x0b0c0d,DARK);m.flat([-.3,-.14,.003],[.3,-.14,.003],[.3,.14,.003],[-.3,.14,.003]);m.use(0xffffff,RENDER,true);for(const y of [-.19,.14])m.box(-.35,y,0,.35,y+.05,.03,.005);for(const x of [-.35,.3])m.box(x,-.14,0,x+.05,.14,.03,.005)
  m.use(0x3b3632,PAINTED);for(let k=0;k<7;k++){const x=-.255+k*.085;m.pipe([[x,-.14,.018],[x,.14,.018]],.007,6,false)}m.box(-.3,-.008,.008,.3,.008,.014,.001)},
  m=>{m.use(0x2a2826,DARK);m.box(-.3,-.14,0,.3,.14,.012,0);m.use(0xffffff,RENDER,true);for(const y of [-.19,.14])m.box(-.35,y,0,.35,y+.05,.03,0);for(const x of [-.35,.3])m.box(x,-.14,0,x+.05,.14,.03,0)})
piece('vent',m=>{m.use(0xffffff,PLASTIC,true);m.box(-.08,-.08,0,.08,.08,.009,.003);for(let k=0;k<6;k++)m.flat([-.066,-.062+k*.021,.0155],[.066,-.062+k*.021,.0155],[.066,-.046+k*.021,.0092],[-.066,-.046+k*.021,.0092])})
// The mouth of a bathroom fan or a boiler, and its streak of soot is the wall's own.
piece('flue',m=>{m.use(0xd0d1cb,ZINC);m.turned([0,0,0],[0,0,1],[[.075,0],[.072,.006],[.052,.007],[.052,.19],[.055,.191],[.055,.2],[.046,.2],[.046,.05]],16);m.use(0x0b0c0d,DARK);m.turned([0,0,.15],[0,0,1],[[.046,0],[0,.001]],12)})
// ---- lived-in -------------------------------------------------------------------------------
for(let k=0;k<4;k++)piece('flowers-'+k,m=>{m.anchor=()=>[0,0,1];m.borrow((b,s)=>flowerBox(b,s,0,.012,0,[.72,.86,1,.8][k],random(4001+k*977)),RENDER)
  m.use(0x3a3a37,PAINTED);for(const x of [-.25,.25]){m.box(x-.008,0,-.085,x+.008,.008,.1,0,true);m.box(x-.008,.0,.096,x+.008,.1,.102,0,true)}},
  m=>{m.anchor=()=>[0,0,1];m.use([0xb2603d,0x823f29,0xbaa482,0x594238][k],RENDER);m.box(-.38,.01,-.09,.38,.17,.09,0,true);m.use(0x4c6a33,RENDER);m.box(-.4,.17,-.1,.4,.27,.12,.05,true)},true)
// Lines on two arms, 2 m wide, with the wash of four homes.
for(let k=0;k<4;k++)piece('wash-'+k,m=>m.borrow((b,s)=>clothesline(b,s,-1,1,-.84,.62,random(7103+k*389))),m=>m.borrow((b,s)=>clothesline(b,s,-1,1,-.84,.62,random(7103+k*389))),true)
for(let k=0;k<3;k++)piece('rug-'+k,m=>{m.anchor=()=>[0,0,1];const c=[0x9c4a3f,0xabc8da,0x6f7f5a][k];m.use(c,CLOTH);m.box(-.36,0,-.13,.36,.012,.004,.004,true);m.borrow((b,s)=>fabric(b,s,0,()=>.008,.016,.72,.62+.12*k,c,'towel',random(911+k*77)))},undefined,true)

// ---- pictures ----------------------------------------------------------------------------------
export interface Slot {x:number;y:number;w:number;h:number}
/** Everything printed: plates, posters, notices. A place names its slot by number. */
export class Sheet {
  side=1024;canvas:any=new (globalThis as any).OffscreenCanvas(1024,1024);c=this.canvas.getContext('2d');slots:Slot[]=[]
  private x=0;private y=0;private row=0;private known=new Map<string,number>()
  slot(key:string,w:number,h:number,draw:(c:any,w:number,h:number)=>void){
    const seen=this.known.get(key)
    if(seen!==undefined)return seen
    if(this.x+w+4>this.side){this.x=0;this.y+=this.row;this.row=0}
    if(this.y+h+4>this.side)return -1
    const at={x:this.x+2,y:this.y+2,w,h};this.x+=w+4;this.row=Math.max(this.row,h+4)
    const c=this.c;c.save();c.translate(at.x,at.y);c.beginPath();c.rect(-2,-2,w+4,h+4);c.clip();draw(c,w,h);c.restore()
    this.slots.push(at);this.known.set(key,this.slots.length-1);return this.slots.length-1
  }
  plate(label:string){return this.slot('n'+label,96,66,(c,w,h)=>{enamel(c,w,h);c.font=`bold ${label.length>3?34:44}px Arial,sans-serif`;c.fillText(label,w/2,h/2+3,w-18)})}
  street(name:string){return this.slot('s'+name,240,80,(c,w,h)=>{enamel(c,w,h)
    const words=cyrillic(name).toUpperCase().split(' '),two=name.length>17
    const cut=two?words.reduce((best,_,k)=>{const d=(j:number)=>Math.abs(words.slice(0,j).join(' ').length-words.slice(j).join(' ').length);return k&&d(k)<d(best)?k:best},1):words.length
    const lines=two?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[words.join(' ')]
    c.font=`bold ${two?25:30}px Arial,sans-serif`;lines.forEach((l,k)=>c.fillText(l,w/2,h/2+2+(two?(k?15:-14):0),w-26))})}
}
function enamel(c:any,w:number,h:number){
  c.fillStyle='#123a78';c.fillRect(-2,-2,w+4,h+4);c.strokeStyle='#eef3f6';c.lineWidth=2.5;c.strokeRect(5,5,w-10,h-10)
  c.fillStyle='#f4f7f8';c.textAlign='center';c.textBaseline='middle'
}
const pairs:Record<string,string>={lj:'љ',nj:'њ',dž:'џ',Lj:'Љ',Nj:'Њ',Dž:'Џ'}
const letters:Record<string,string>=Object.fromEntries([...'abvgdđežzijklmnoprstćufhcčš'].map((l,k)=>[l,[...'абвгдђежзијклмнопрстћуфхцчш'][k]]))
export const cyrillic=(s:string)=>s.replace(/lj|nj|dž|Lj|Nj|Dž/g,p=>pairs[p]).replace(/[a-zđžćčš]/gi,l=>{const low=letters[l.toLowerCase()];return low?(l===l.toLowerCase()?low:low.toUpperCase()):l})
/** Posters with no real show, band or person on them. */
export const posters:((c:any,w:number,h:number)=>void)[]=[
  (c,w,h)=>{c.fillStyle='#d9462f';c.fillRect(0,0,w,h);c.fillStyle='#f1e3c4';c.beginPath();c.arc(w*.5,h*.42,w*.33,0,7);c.fill();c.fillStyle='#1c1a1c';for(let k=0;k<5;k++)c.fillRect(w*(.25+k*.11),h*.25,w*.045,h*.34);big(c,'ЛЕТЊИ БИОСКОП',w,h*.79,17,'#f1e3c4');big(c,'СВАКЕ СУБОТЕ У 21',w,h*.89,11,'#f1e3c4')},
  (c,w,h)=>{c.fillStyle='#1d2b4f';c.fillRect(0,0,w,h);for(let k=0;k<7;k++){c.fillStyle=['#e7b93c','#d95f3b','#4b9a8f'][k%3];c.beginPath();c.moveTo(w*.5,h*.62);c.lineTo(w*(k/7),h*.08);c.lineTo(w*((k+.55)/7),h*.08);c.fill()}big(c,'ДЖЕЗ НОЋ',w,h*.74,23,'#f3ead2');big(c,'УЛАЗ СЛОБОДАН',w,h*.87,12,'#e7b93c')},
  (c,w,h)=>{c.fillStyle='#efe7d2';c.fillRect(0,0,w,h);c.fillStyle='#2f6b56';c.fillRect(0,0,w,h*.2);big(c,'ПИЈАЦА',w,h*.1,24,'#efe7d2');for(const [x,y,r,q] of [[.34,.45,.16,'#c8372d'],[.6,.42,.18,'#e0962e'],[.47,.6,.17,'#7d9a3c']] as const){c.fillStyle=q;c.beginPath();c.arc(w*x,h*y,w*r,0,7);c.fill()}big(c,'ДОМАЋЕ ВОЋЕ',w,h*.84,15,'#2f6b56')},
  (c,w,h)=>{c.fillStyle='#e9c23a';c.fillRect(0,0,w,h);c.fillStyle='#1a1a1a';c.fillRect(w*.12,h*.3,w*.76,h*.22);c.fillStyle='#e9c23a';c.fillRect(w*.2,h*.34,w*.24,h*.1);c.fillRect(w*.52,h*.34,w*.26,h*.1);c.fillStyle='#1a1a1a';for(const x of [.28,.72]){c.beginPath();c.arc(w*x,h*.54,w*.085,0,7);c.fill()}big(c,'АУТО-ШКОЛА',w,h*.15,18,'#1a1a1a');big(c,'НОВА ГРУПА',w,h*.74,16,'#1a1a1a');big(c,'ОД ПОНЕДЕЉКА',w,h*.86,12,'#1a1a1a')},
  (c,w,h)=>{c.fillStyle='#f4f1ea';c.fillRect(0,0,w,h);c.strokeStyle='#b93a55';c.lineWidth=5;for(let k=0;k<6;k++){c.beginPath();c.arc(w*.5,h*.4,w*(.07+k*.065),0,7);c.stroke()}big(c,'ИЗЛОЖБА',w,h*.78,21,'#1f2430');big(c,'КРУГОВИ',w,h*.89,13,'#b93a55')},
  (c,w,h)=>{c.fillStyle='#37584e';c.fillRect(0,0,w,h);c.fillStyle='#e8dfc4';c.beginPath();c.moveTo(w*.1,h*.62);c.lineTo(w*.38,h*.2);c.lineTo(w*.56,h*.45);c.lineTo(w*.7,h*.3);c.lineTo(w*.92,h*.62);c.fill();big(c,'ШЕТЊА ПО',w,h*.74,15,'#e8dfc4');big(c,'КОШУТЊАКУ',w,h*.86,17,'#e8dfc4')}]
function big(c:any,text:string,w:number,y:number,size:number,ink:string){c.fillStyle=ink;c.font=`bold ${size*w/110}px Arial,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,y,w*.92)}
export const papers:((c:any,w:number,h:number)=>void)[]=[
  (c,w,h)=>{paper(c,w,h,'#eceae0');big(c,'ИЗДАЈЕ СЕ',w,h*.16,16,'#b3261e');big(c,'СТАН',w,h*.32,24,'#1c1c1c');lines(c,w,h,.48,.72);c.fillStyle='#777';for(let k=1;k<8;k++)c.fillRect(w*k/8,h*.8,1,h*.2)},
  (c,w,h)=>{paper(c,w,h,'#f0ede2');big(c,'ОБАВЕШТЕЊЕ',w,h*.14,13,'#1c1c1c');lines(c,w,h,.28,.86)},
  (c,w,h)=>{paper(c,w,h,'#e9e2a8');big(c,'МАЈСТОР',w,h*.2,17,'#1c1c1c');big(c,'ВОДА • СТРУЈА',w,h*.38,11,'#1c1c1c');lines(c,w,h,.54,.8)}]
const paper=(c:any,w:number,h:number,ink:string)=>{c.fillStyle=ink;c.fillRect(-2,-2,w+4,h+4)}
function lines(c:any,w:number,h:number,from:number,to:number){c.fillStyle='#55554f';for(let y=from,k=0;y<to;y+=.075,k++)c.fillRect(w*.12,h*y,w*(k%3===2?.44:.76),Math.max(1.5,h*.018))}
export function fill(sheet:Sheet){
  return {
    posters:posters.map((draw,k)=>sheet.slot('p'+k,110,154,draw)),papers:papers.map((draw,k)=>sheet.slot('q'+k,84,120,draw)),
    bells:sheet.slot('bells',72,188,(c,w,h)=>{c.fillStyle='#a8aaa6';c.fillRect(-2,-2,w+4,h+4);c.fillStyle='#22262a';c.fillRect(w*.18,h*.04,w*.64,h*.1);c.fillStyle='#39a06b';c.fillRect(w*.24,h*.065,w*.3,h*.04);c.fillStyle='#3a3d3f';for(let k=0;k<5;k++)c.fillRect(w*.25,h*(.19+k*.022),w*.5,2);for(let k=0;k<6;k++)for(const x of [.04,.6]){c.fillStyle='#f1efe6';c.fillRect(w*x,h*(.375+k*.092),w*.2,h*.05);c.fillStyle='#4a4a48';c.fillRect(w*(x+.03),h*(.393+k*.092),w*.13,2)}}),
    names:sheet.slot('names',96,48,(c,w,h)=>{for(let a=0;a<3;a++)for(let b=0;b<3;b++){c.fillStyle=(a+b)%4?'#eeebdf':'#d6d3c6';c.fillRect(w*a/3,h*b/3,w/3,h/3);c.fillStyle='#44464a';c.fillRect(w*(a/3+.04),h*(b/3+.12),w*(.14+.05*((a*2+b)%3)),2)}}),
    volts:sheet.slot('volts',64,64,(c,w,h)=>{c.fillStyle='#e6c02c';c.fillRect(-2,-2,w+4,h+4);c.strokeStyle='#191919';c.lineWidth=4;c.beginPath();c.moveTo(w*.5,h*.1);c.lineTo(w*.92,h*.86);c.lineTo(w*.08,h*.86);c.closePath();c.stroke();c.fillStyle='#191919';c.beginPath();c.moveTo(w*.56,h*.3);c.lineTo(w*.38,h*.58);c.lineTo(w*.5,h*.58);c.lineTo(w*.44,h*.8);c.lineTo(w*.63,h*.5);c.lineTo(w*.51,h*.5);c.fill()}),
    gas:sheet.slot('gas',64,64,(c,w,h)=>{c.fillStyle='#e6c02c';c.fillRect(-2,-2,w+4,h+4);big(c,'ГАС',w,h*.5,34,'#191919')}),
  }
}
