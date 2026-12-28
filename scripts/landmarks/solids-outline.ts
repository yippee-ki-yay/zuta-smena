// One share of the work of solids.mjs: outline what the models of the landmarks
// draw at the height of a bumper, wherever a taxi could drive into it.
// node --import tsx scripts/landmarks/solids-outline.ts FOLDER PART PARTS [--check]
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from 'three'
import {roads} from '../../tests/roads'
import {landmarks} from '../../src/landmarks'
import {finishMaterial} from '../../src/landmarks/runtime'
import {onSeg,TILE} from '../../src/geo'
import {stops} from '../../src/taxi/stops'
import {fuelSites} from '../../src/fuel/sites'

const [folder,a1,a2,mode]=process.argv.slice(2),part=+a1,parts=+a2,check=mode==='--check'
globalThis.fetch=(async(u:string)=>new Response(await readFile('public/'+u))) as unknown as typeof fetch
/** Metres to a cell. */
const C=.25
/** Half a car, and what a wall adds to it. */
const R=.75,half=.08
// Leaves and flowers give way, and so do clipped hedges, which are plain green boxes.
const soft=new Set([15,18].map(k=>(finishMaterial(k) as T.MeshStandardMaterial).map))
const side=new T.Vector3(),over=new T.Vector3()
const V=[0,1,2].map(()=>new T.Vector3())
type Line=[number,number,number,number]
const made:Line[]=check?(JSON.parse(gunzipSync(readFileSync('public/landmarks/solids.bg')).toString()) as number[][]).flatMap(r=>
  Array.from({length:r.length/2-1},(_,i):Line=>[r[i*2]/10,r[i*2+1]/10,r[i*2+2]/10,r[i*2+3]/10])):[]
const lines:number[][]=[],open:object[]=[]
let before=0,after=0

for(const [turn,l] of landmarks.entries()){
  if(turn%parts!==part)continue
  const near=(await l.build() as T.LOD).levels[0].object,base=roads.land.at(l.x,l.z)+.115
  const bb=new T.Box3().setFromObject(near)
  const x0=l.x+Math.max(-140,bb.min.x)-12,z0=l.z+Math.max(-140,bb.min.z)-12
  const W=Math.ceil((l.x+Math.min(140,bb.max.x)+12-x0)/C),H=Math.ceil((l.z+Math.min(140,bb.max.z)+12-z0)/C),N=W*H
  const bins=new Uint16Array(N),top=new Uint8Array(N)
  near.traverse(o=>{
    const m=o as T.Mesh
    if(!m.isMesh)return
    const map=(m.material as T.MeshStandardMaterial).map
    if(map&&soft.has(map))return
    const pos=m.geometry.getAttribute('position'),paint=m.geometry.getAttribute('color'),ix=m.geometry.index,n=ix?ix.count:pos.count
    for(let i=0;i<n;i+=3){
      for(let k=0;k<3;k++)V[k].fromBufferAttribute(pos,ix?ix.getX(i+k):i+k)
      const lo=Math.min(V[0].y,V[1].y,V[2].y),hi=Math.max(V[0].y,V[1].y,V[2].y),g=roads.land.at(l.x+V[0].x,l.z+V[0].z)-base
      if(hi<g-1.5||lo>g+4)continue
      const long=Math.max(V[0].distanceTo(V[1]),V[1].distanceTo(V[2]),V[2].distanceTo(V[0])),k=Math.min(400,Math.max(1,Math.ceil(long/.12)))
      if(paint){
        const j=ix?ix.getX(i):i,green=paint.getY(j)
        // A lawn is green as well, but wide.
        if(green>paint.getX(j)*1.25&&green>paint.getZ(j)*1.25&&side.subVectors(V[1],V[0]).cross(over.subVectors(V[2],V[0])).length()/long<1.4)continue
      }
      for(let a=0;a<=k;a++)for(let b=0;a+b<=k;b++){
        const c=k-a-b,x=l.x+(V[0].x*a+V[1].x*b+V[2].x*c)/k,z=l.z+(V[0].z*a+V[1].z*b+V[2].z*c)/k
        const u=Math.floor((x-x0)/C),v=Math.floor((z-z0)/C)
        if(u<0||v<0||u>=W||v>=H)continue
        const h=base+(V[0].y*a+V[1].y*b+V[2].y*c)/k-roads.land.at(x,z)-.135
        if(h<.3||h>1.5)continue
        bins[v*W+u]|=1<<Math.floor((h-.3)*10)
        if(hi-lo<.12&&h>.4)top[v*W+u]=1
      }
    }
  })
  // Stone is a face at least 40 cm tall, or the top of something higher than 40 cm.
  const stone=new Uint8Array(N)
  let any=false
  for(let i=0;i<N;i++){let n=0;for(let b=bins[i];b;b&=b-1)n++;if(n>=4||top[i])any=!!(stone[i]=1)}
  if(!any)continue
  const shut=new Uint8Array(N),keep=new Uint8Array(N)
  const stamp=(into:Uint8Array,x:number,z:number,r:number,test:(x:number,z:number)=>boolean)=>{
    for(let v=Math.max(0,Math.floor((z-r-z0)/C));v<=Math.min(H-1,Math.floor((z+r-z0)/C));v++)
      for(let u=Math.max(0,Math.floor((x-r-x0)/C));u<=Math.min(W-1,Math.floor((x+r-x0)/C));u++)
        if(test(x0+(u+.5)*C,z0+(v+.5)*C))into[v*W+u]=1
  }
  const rule=(into:Uint8Array,[p,q,s,t]:Line,r:number)=>{
    if(Math.max(p,s)<x0-r||Math.min(p,s)>x0+W*C+r||Math.max(q,t)<z0-r||Math.min(q,t)>z0+H*C+r)return
    const L=(s-p)**2+(t-q)**2||1e-9
    stamp(into,(p+s)/2,(q+t)/2,Math.sqrt(L)/2+r,(x,z)=>{
      const k=Math.max(0,Math.min(1,((x-p)*(s-p)+(z-q)*(t-q))/L))
      return Math.hypot(x-p-k*(s-p),z-q-k*(t-q))<r
    })
  }
  for(let tx=Math.floor((x0-40)/TILE);tx<=Math.floor((x0+W*C+40)/TILE);tx++)for(let tz=Math.floor((z0-40)/TILE);tz<=Math.floor((z0+H*C+40)/TILE);tz++){
    const file=folder+'/'+tx+'_'+tz+'.json'
    if(!existsSync(file))continue
    for(const [kind,p,q,s,t,y,height,m] of JSON.parse(readFileSync(file,'utf8')) as number[][]){
      const g=roads.land.at(p,q)
      if(y+height<g+.35||y>g+1.3)continue
      if(kind===0)rule(shut,[p,q,s,t],R+m/2)
      else if(kind===1)stamp(shut,p,q,s+R,(x,z)=>Math.hypot(x-p,z-q)<s+R)
      else{
        const c=Math.cos(m),d=Math.sin(m)
        stamp(shut,p,q,Math.hypot(s,t)/2+R,(x,z)=>Math.hypot(Math.max(0,Math.abs((x-p)*c+(z-q)*d)-s/2),Math.max(0,Math.abs((z-q)*c-(x-p)*d)-t/2))<R)
      }
    }
  }
  if(check)for(const line of made)rule(shut,line,R+half)
  // Lanes, the kerbs where riders wait and the bays of the pumps stay open.
  const seeds:number[]=[]
  for(const s of roads.grid.within(l.x,l.z,230)){
    if(s.road.tunnel)continue
    for(let d=0;;d=Math.min(s.length,d+.5)){
      const p=onSeg(s,d/s.length,0)
      if(!s.elevated||Math.abs(roads.height(s,d/s.length)-roads.land.at(p.x,p.z))<1.8){
        const r=s.road.width/2+.9
        stamp(keep,p.x,p.z,r,(x,z)=>Math.hypot(x-p.x,z-p.z)<r)
        const u=Math.floor((p.x-x0)/C),v=Math.floor((p.z-z0)/C)
        if(u>=0&&v>=0&&u<W&&v<H)seeds.push(v*W+u)
      }
      if(d>=s.length)break
    }
  }
  for(const p of stops)stamp(keep,p.x,p.z,3.5,(x,z)=>Math.hypot(x-p.x,z-p.z)<3.5)
  for(const p of fuelSites)stamp(keep,p.x,p.z,5,(x,z)=>Math.hypot(x-p.x,z-p.z)<5)
  const flood=(closed:Uint8Array)=>{
    const seen=new Uint8Array(N),q:number[]=[]
    const visit=(i:number)=>{if(!closed[i]&&!seen[i]){seen[i]=1;q.push(i)}}
    seeds.forEach(visit)
    while(q.length){
      const i=q.pop()!,u=i%W
      if(u)visit(i-1)
      if(u<W-1)visit(i+1)
      if(i>=W)visit(i-W)
      if(i<N-W)visit(i+W)
    }
    return seen
  }
  const reach=flood(shut)
  /** Pieces of stone with enough of it under the middle of a taxi. */
  const pieces=(bad:(i:number)=>boolean)=>{
    const seen=new Uint8Array(N),out:number[][]=[]
    for(let i=0;i<N;i++)if(stone[i]&&!keep[i]&&!seen[i]){
      const cells=[i]
      let n=0
      seen[i]=1
      for(let at=0;at<cells.length;at++){
        const j=cells[at],u=j%W,v=(j-u)/W
        if(bad(j))n++
        for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
          const k=(v+b)*W+u+a
          if(u+a>=0&&v+b>=0&&u+a<W&&v+b<H&&stone[k]&&!keep[k]&&!seen[k]){seen[k]=1;cells.push(k)}
        }
      }
      if(n>=12)out.push(cells)
    }
    return out
  }
  const found=pieces(i=>!!reach[i]),area=(cells:number[],r:Uint8Array)=>cells.reduce((n,i)=>n+r[i],0)*C*C
  if(!found.length)continue
  before+=found.reduce((n,c)=>n+area(c,reach),0)
  if(check){
    for(const c of found)open.push({id:l.id,m2:+area(c,reach).toFixed(1),x:+(x0+c[0]%W*C).toFixed(1),z:+(z0+Math.floor(c[0]/W)*C).toFixed(1)})
    continue
  }
  // Join what is a cell apart, then walk round the edge of the cells.
  const mask=new Uint8Array(N)
  for(const cells of found)for(const i of cells)mask[i]=1
  const grow=(from:Uint8Array,on:number)=>{
    const out=from.slice()
    for(let v=1;v<H-1;v++)for(let u=1;u<W-1;u++){
      const i=v*W+u
      if(from[i]!==on&&(from[i-1]===on||from[i+1]===on||from[i-W]===on||from[i+W]===on))out[i]=on
    }
    return out
  }
  const solid=grow(grow(mask,1),0)
  for(let i=0;i<N;i++)if(mask[i])solid[i]=1
  for(let i=0;i<N;i++)if(keep[i]||i%W<1||i%W>W-2||i<W||i>=N-W)solid[i]=0
  const next=new Map<number,number[]>(),K=W+1
  const edge=(a:number,b:number)=>{const e=next.get(a);if(e)e.push(b);else next.set(a,[b])}
  for(let v=1;v<H-1;v++)for(let u=1;u<W-1;u++)if(solid[v*W+u]){
    const i=v*W+u,p=v*K+u
    if(!solid[i-W])edge(p,p+1)
    if(!solid[i+1])edge(p+1,p+K+1)
    if(!solid[i+W])edge(p+K+1,p+K)
    if(!solid[i-1])edge(p+K,p)
  }
  const at=(p:number):[number,number]=>[x0+p%K*C,z0+Math.floor(p/K)*C]
  const rings:[number,number][][]=[]
  for(const start of [...next.keys()])while(next.get(start)?.length){
    const ring:[number,number][]=[]
    let p=start
    do{
      ring.push(at(p))
      p=next.get(p)!.pop()!
    }while(p!==start)
    const size=ring.reduce((n,[x,z],i)=>{const [s,t]=ring[(i+1)%ring.length];return n+x*t-s*z},0)/2
    // A small hollow in the stone needs no walls of its own.
    if(size<0&&size>-8)continue
    rings.push(ring)
  }
  /** Fewer corners, none of them more than a hand's breadth out. */
  const thin=(p:[number,number][]):[number,number][]=>{
    if(p.length<3)return p
    const [a,b]=[p[0],p[p.length-1]],L=Math.hypot(b[0]-a[0],b[1]-a[1])
    let most=0,k=0
    for(let i=1;i<p.length-1;i++){
      const d=L<1e-6?Math.hypot(p[i][0]-a[0],p[i][1]-a[1]):Math.abs((p[i][0]-a[0])*(b[1]-a[1])-(p[i][1]-a[1])*(b[0]-a[0]))/L
      if(d>most){most=d;k=i}
    }
    return most<.26?[a,b]:[...thin(p.slice(0,k+1)).slice(0,-1),...thin(p.slice(k))]
  }
  const sides:Line[][]=rings.map(ring=>{
    // Half way between the corners of the cells is where the stone is.
    const smooth=ring.map(([x,z],i):[number,number]=>{const [s,t]=ring[(i+1)%ring.length];return [(x+s)/2,(z+t)/2]})
    let far=0
    smooth.forEach((p,i)=>{if(Math.hypot(p[0]-smooth[0][0],p[1]-smooth[0][1])>Math.hypot(smooth[far][0]-smooth[0][0],smooth[far][1]-smooth[0][1]))far=i})
    const loop=[...thin(smooth.slice(0,far+1)).slice(0,-1),...thin([...smooth.slice(far),smooth[0]])]
    return loop.slice(0,-1).map((p,i):Line=>[...p,...loop[i+1]])
  })
  const closed=shut.slice()
  for(const s of sides)for(const line of s)rule(closed,line,R+half)
  const outside=flood(closed)
  // Only the sides a taxi can come up to, and that no wall behind them holds it clear of:
  // the front of a house needs no second wall for its pilasters.
  const met=([p,q,s,t]:Line,all:boolean)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(s-p,t-q)/.5))
    for(let i=0;i<=n;i++){
      const u=Math.floor((p+(s-p)*i/n-x0)/C),v=Math.floor((q+(t-q)*i/n-z0)/C)
      const near=(r:number,seen:Uint8Array)=>{
        for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(u+a>=0&&v+b>=0&&u+a<W&&v+b<H&&seen[(v+b)*W+u+a])return true
        return false
      }
      if((all||near(1,reach))&&near(5,outside))return true
    }
    return false
  }
  const some=shut.slice()
  for(const s of sides)for(const line of s)if(met(line,false))rule(some,line,R+half)
  // Where that leaves a way in, take them all.
  const left=flood(some),all=pieces(i=>!!left[i]).length>0
  for(const s of sides){
    let run:number[]|undefined
    for(const line of s){
      const d=line.map(n=>Math.round(n*10))
      if(!met(line,all)){run=undefined;continue}
      if(!run)lines.push(run=[d[0],d[1]])
      run.push(d[2],d[3])
    }
  }
  after+=found.reduce((n,c)=>n+area(c,all?outside:left),0)
}
writeFileSync(folder+'/part'+part+'.out',JSON.stringify({lines,left:open,before,after}))
