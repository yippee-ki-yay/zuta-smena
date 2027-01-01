// Tests every small thing on the house fronts against the baked city, apart from
// the code that placed it: does it touch what carries it, does any wall run
// through it, is it in another one's way, does it hide a window, door or sign.
//   node --import tsx native/tools/check-fronts.mts
import {readFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {PANE,blank,isFacade,picture} from './facades.mts'

const baked=join(dirname(dirname(fileURLToPath(import.meta.url))),'baked'),index=JSON.parse(readFileSync(join(baked,'city.json'),'utf8'))
type V=number[]
// ---- the city, by squares of 2 m ------------------------------------------------
/** `photo` is the kind of a flat facade, `uv` where its corners are on the picture. */
interface Tri {p:Float64Array;sort:string;photo?:number;uv?:V}
const grid=new Map<number,Tri[]>(),key=(a:number,b:number)=>a*100003+b
function read(file:string,site:boolean){
  const b=readFileSync(join(baked,file)),n=b.readUInt32LE(4),head=JSON.parse(b.toString('utf8',8,8+n)),at=8+n,o=head.origin
  for(const part of head.meshes){
    const look=index.materials[part.material];if(['tree','paint','water'].includes(look.role)||site&&part.lod!==0)continue
    const from=at+part.at,faces=from+part.vertices*28,spots:(V|undefined)[]=part.instances?Array.from({length:part.instances.length/16},(_,k)=>part.instances.slice(k*16,k*16+16)):[undefined]
    for(const m of spots)for(let j=0;j<part.indices;j+=3){
      const p=new Float64Array(9),uv:V=[];let kind=0
      for(let c=0;c<3;c++){const v=from+b.readUInt32LE(faces+(j+c)*4)*28;let x=b.readFloatLE(v),y=b.readFloatLE(v+4),z=b.readFloatLE(v+8);kind=b.readUInt8(v+15);uv.push(b.readFloatLE(v+20),b.readFloatLE(v+24))
        if(m)[x,y,z]=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];p[c*3]=x+o[0];p[c*3+1]=y+o[1];p[c*3+2]=z+o[2]}
      const sort=look.role==='ground'||look.role==='street'?'ground':site?look.role==='finish'&&look.finish===1?'pane':'wall':kind===31?'sign':kind>=56&&kind<=63?'door':kind===102?'old unit':kind===65?'metal':'wall'
      const t:Tri={p,sort};if(sort==='wall'&&!site&&look.role==='building'&&isFacade(kind)&&!blank(kind)){t.photo=kind;t.uv=uv}
      const x0=Math.min(p[0],p[3],p[6]),x1=Math.max(p[0],p[3],p[6]),z0=Math.min(p[2],p[5],p[8]),z1=Math.max(p[2],p[5],p[8])
      if(x1-x0>300||z1-z0>300)continue
      for(let a=Math.floor(x0/2);a<=Math.floor(x1/2);a++)for(let c=Math.floor(z0/2);c<=Math.floor(z1/2);c++){const k=key(a,c),l=grid.get(k);l?l.push(t):grid.set(k,[t])}
    }
  }
}
for(const t of index.tiles)read(`tiles/${t}.zsc`,false)
for(const l of index.landmarks)if(l.near)read(`landmarks/${l.id}.zsc`,true)

// ---- the things -----------------------------------------------------------------------
const raw=readFileSync(join(baked,'fronts.zsc')),top=8+raw.readUInt32LE(4),head=JSON.parse(raw.toString('utf8',8,top)),data=raw.subarray(top)
const shapes=head.pieces.map((p:any)=>Array.from({length:p.near.vertices},(_,j)=>{const o=p.near.at+j*32;return [data.readFloatLE(o),data.readFloatLE(o+4),data.readFloatLE(o+8),data.readInt8(o+28)/100,data.readInt8(o+29)/100,data.readInt8(o+30)/100]}).filter((v,k,all)=>all.findIndex(w=>w.every((q,i)=>Math.abs(q-v[i])<.004))===k))
/** Things that belong together and may touch. */
const family=(n:string)=>/^(sill|block|roller|leaf|bar|rail|handrail|stay)/.test(n)?'window':/^(pipe|clip|shoe|swan|gutter)/.test(n)?'pipe':/^(unit|hose)/.test(n)?'unit':/^(wire|junction|cabinet)/.test(n)?'wire':/^gas/.test(n)?'gas':/^(pull|lever)/.test(n)?'handle':n.replace(/-\d$/,'')
/** Pieces carried by others of their family rather than by the wall. */
const hung=/^(pipe$|shoe|hose|bar|rail|handrail|gutter$|swan|gas-pipe|gas-bend|wash|flowers)/
interface Thing {name:string;family:string;at:V;r:V;n:V;lo:V;hi:V;c:V;block:number}
const things:Thing[]=[]
for(const [block,b] of head.blocks.entries())for(let k=0;k<b.count;k++){
  const o=b.at+k*36,f=(j:number)=>data.readFloatLE(o+j*4),piece=data.readUInt16LE(o+32),q=head.pieces[piece],yaw=f(3),s=[f(4),f(5),f(6)],lo=[9,9,9],hi=[-9,-9,-9]
  for(const v of shapes[piece])for(let i=0;i<3;i++){const w=q.stretch?v[i]+v[i+3]*s[i]:v[i]*s[i];lo[i]=Math.min(lo[i],w);hi[i]=Math.max(hi[i],w)}
  const n=[Math.sin(yaw),0,Math.cos(yaw)],r=[n[2],0,-n[0]],at=[f(0),f(1),f(2)],m=lo.map((v,i)=>(v+hi[i])/2)
  things.push({name:q.name,family:family(q.name),at,r,n,lo,hi,c:[at[0]+r[0]*m[0]+n[0]*m[2],at[1]+m[1],at[2]+r[2]*m[0]+n[2]*m[2]],block})
}
const near=new Map<number,Thing[]>()
for(const t of things){const r=Math.hypot(t.hi[0]-t.lo[0],t.hi[2]-t.lo[2])/2;for(let a=Math.floor((t.c[0]-r)/2);a<=Math.floor((t.c[0]+r)/2);a++)for(let c=Math.floor((t.c[2]-r)/2);c<=Math.floor((t.c[2]+r)/2);c++){const k=key(a,c),l=near.get(k);l?l.push(t):near.set(k,[t])}}
/** Two turned boxes, each smaller by `less` on all sides. */
function touch(p:Thing,q:Thing,less:number){
  const half=(t:Thing,i:number)=>Math.max(.0005,(t.hi[i]-t.lo[i])/2-less),dx=q.c[0]-p.c[0],dz=q.c[2]-p.c[2]
  if(Math.abs(p.c[1]-q.c[1])>=half(p,1)+half(q,1))return false
  for(const [x,z] of [[p.r[0],p.r[2]],[p.n[0],p.n[2]],[q.r[0],q.r[2]],[q.n[0],q.n[2]]]){
    const reach=(t:Thing)=>half(t,0)*Math.abs(x*t.r[0]+z*t.r[2])+half(t,2)*Math.abs(x*t.n[0]+z*t.n[2])
    if(Math.abs(dx*x+dz*z)>=reach(p)+reach(q))return false
  }
  return true
}
const around=(t:Thing)=>{const out=new Set<Tri>(),r=Math.hypot(t.hi[0]-t.lo[0],t.hi[2]-t.lo[2])/2+.1;for(let a=Math.floor((t.c[0]-r)/2);a<=Math.floor((t.c[0]+r)/2);a++)for(let c=Math.floor((t.c[2]-r)/2);c<=Math.floor((t.c[2]+r)/2);c++)for(const q of grid.get(key(a,c))??[])out.add(q);return out}
/** Distances along the thing's own way out at which a line through (x, y) meets the city. */
function pierce(t:Thing,list:Tri[],x:number,y:number){
  const hits:{z:number;sort:string}[]=[]
  for(const {sort,l,photo,uv} of list as any as {sort:string;l:V;photo?:number;uv?:V}[]){
    const d=(l[3]-l[0])*(l[7]-l[1])-(l[6]-l[0])*(l[4]-l[1]);if(Math.abs(d)<1e-9)continue
    const u=((x-l[0])*(l[7]-l[1])-(l[6]-l[0])*(y-l[1]))/d,v=((l[3]-l[0])*(y-l[1])-(x-l[0])*(l[4]-l[1]))/d
    if(u<-1e-4||v<-1e-4||u+v>1.0001)continue
    // On a flat facade the picture says what is there.
    const q=(i:number)=>uv![i]+u*(uv![i+2]-uv![i])+v*(uv![i+4]-uv![i])
    hits.push({z:l[2]+u*(l[5]-l[2])+v*(l[8]-l[2]),sort:photo&&picture(photo,q(0),q(1))===PANE?'painted pane':sort})
  }
  return hits
}
/** Does a flat triangle, in the thing's own frame, pass through a box? */
function through(l:V,lo:V,hi:V){
  const c=lo.map((v,i)=>(v+hi[i])/2),h=lo.map((v,i)=>(hi[i]-v)/2);if(h.some(v=>v<=0))return false
  const v=[0,1,2].map(k=>[0,1,2].map(i=>l[k*3+i]-c[i]));for(let i=0;i<3;i++){const a=v.map(p=>p[i]);if(Math.min(...a)>=h[i]||Math.max(...a)<=-h[i])return false}
  const e=[0,1,2].map(k=>v[(k+1)%3].map((q,i)=>q-v[k][i])),cross=(a:V,b:V)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  for(const a of [cross(e[0],e[1]),...e.flatMap(q=>[[1,0,0],[0,1,0],[0,0,1]].map(w=>cross(q,w)))]){
    const r=h.reduce((s,q,i)=>s+q*Math.abs(a[i]),0),d=v.map(p=>p[0]*a[0]+p[1]*a[1]+p[2]*a[2]);if(r>1e-9&&(Math.min(...d)>=r||Math.max(...d)<=-r))return false}
  return true
}
const faults:Record<string,{n:number;by:Record<string,number>;some:string[]}>={}
const fault=(what:string,t:Thing,why='')=>{const f=faults[what]??={n:0,by:{},some:[]};f.n++;f.by[t.name]=(f.by[t.name]??0)+1;if(f.by[t.name]<4)f.some.push(`${t.name} at ${t.at.map(v=>v.toFixed(2))} ${why}`)}
const step=+(process.argv[2]??1)
for(let k=0;k<things.length;k+=step){
  const t=things[k],list=[...around(t)].map(q=>({...q,l:[0,3,6].flatMap(i=>{const x=q.p[i]-t.at[0],z=q.p[i+2]-t.at[2];return [x*t.r[0]+z*t.r[2],q.p[i+1]-t.at[1],x*t.n[0]+z*t.n[2]]})})).filter(({l})=>Math.min(l[0],l[3],l[6])<=t.hi[0]+.02&&Math.max(l[0],l[3],l[6])>=t.lo[0]-.02&&Math.min(l[1],l[4],l[7])<=t.hi[1]+.02&&Math.max(l[1],l[4],l[7])>=t.lo[1]-.02)
  const others=new Set<Thing>();for(let a=Math.floor((t.c[0]-.2)/2);a<=Math.floor((t.c[0]+.2)/2);a++)for(let c=Math.floor((t.c[2]-.2)/2);c<=Math.floor((t.c[2]+.2)/2);c++)for(const q of near.get(key(a,c))??[])if(q!==t)others.add(q)
  // Carried: by the wall at no more than 15 mm, or by another piece of its own.
  if(hung.test(t.name)){
    const held=[...others].some(q=>(q.family===t.family||t.family==='flowers'&&q.family==='window')&&touch(t,q,-.012))||list.some(({l})=>through(l,t.lo.map(v=>v-.02),t.hi.map(v=>v+.02)))
    if(!held)fault('floating',t,'carried by nothing')
  }else{
    let ok=0,many=0,worst=0
    for(const u of [.15,.5,.85])for(const v of [.15,.5,.85]){
      const back=t.lo[2],hits=pierce(t,list as any,t.lo[0]+(t.hi[0]-t.lo[0])*u,t.lo[1]+(t.hi[1]-t.lo[1])*v).filter(h=>h.z<back+.3).sort((a,b)=>b.z-a.z);many++
      const gap=hits.length?back-hits[0].z:9;if(gap<.015)ok++;worst=Math.max(worst,gap)
    }
    if(ok<many*(t.family==='window'||t.name==='dish'?.3:.6))fault('floating',t,`${ok} of ${many} points on the wall, ${worst.toFixed(3)} m off`)
  }
  // Run through by the city, from 3 cm in front of its back on. Old units and tubes
  // are inside the new ones, which then cross what those crossed already.
  const lo=t.lo.map(v=>v+.025),hi=t.hi.map(v=>v-.025)
  if(t.family==='unit'){lo[1]=-.25;lo[2]=.11}else if(!hung.test(t.name))lo[2]=Math.max(lo[2],.03)
  const old=t.family==='pipe'&&list.some(({sort,l})=>sort==='metal'&&Math.max(...[0,3,6].map(k=>Math.abs(l[k])))<.07)
  const inOld=(l:V)=>t.family==='unit'&&l.every((v,i)=>i%3===0?Math.abs(v)<.43:i%3===1?Math.abs(v)<.34:v>.03&&v<.36)
  for(const {sort,l} of list)if(!inOld(l)&&!(sort==='old unit'&&t.family==='unit')&&!(sort==='metal'&&t.family==='pipe')&&through(l,lo,hi)){fault(old?'run through as the old tube inside was':'run through',t,'by '+sort);break}
  // In the way of another.
  for(const q of others)if((q.family!==t.family||t.name.startsWith('unit')&&q.name.startsWith('unit'))&&touch(t,q,.006)){fault('in each other',t,'and '+q.name);break}
  // Hiding something, at 5 by 5 points from edge to edge. What belongs on a
  // window or door is meant to be there, and a pane that lies deep behind a
  // thing with air between is only behind it.
  if(!['window','handle','flowers'].includes(t.family)){
    const over:Record<string,number>={}
    for(const u of [.03,.25,.5,.75,.97])for(const v of [.03,.25,.5,.75,.97]){
      const hit=pierce(t,list as any,t.lo[0]+(t.hi[0]-t.lo[0])*u,t.lo[1]+(t.hi[1]-t.lo[1])*v).filter(h=>h.z<t.hi[2]+.01&&h.z>-.3).sort((a,b)=>b.z-a.z)[0]
      if(hit&&['pane','painted pane','door','sign'].includes(hit.sort))over[hit.sort]=(over[hit.sort]??0)+1
    }
    for(const [sort,n] of Object.entries(over))fault(n>5?'hides':'hides an edge of',t,`${sort} at ${n} of 25 points`)
  }
}
console.log(Math.ceil(things.length/step),'things tested')
for(const [what,f] of Object.entries(faults))console.log(`${what}: ${f.n}`,JSON.stringify(f.by),'\n  '+f.some.slice(0,24).join('\n  '))
