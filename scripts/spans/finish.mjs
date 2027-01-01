// Remove residual ripples on the painted asphalt after smooth.mjs.
// node --import tsx scripts/spans/finish.mjs [--dry]
import {clamp,Heights,onMap} from '../../src/geo.ts'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {asphaltSampler} from '../../src/ground-grid.ts'
import {RELIEF_CELL as CELL,RELIEF_STEP,RELIEF_UNIT as UNIT} from '../../src/spans/levels.ts'
import {rampBed} from '../../src/motorway/cut.ts'
import {loadRoads} from '../roads.mjs'
const STEP=1

// Always solve against the coarse relief, even when refreshing an existing pass.
const roads=loadRoads(),{fine,...levels}=roads.land.levels
let land=fine?new Heights(roads.land.data,levels):roads.land
const key=(x,z)=>65536*x+z
const field=new Map(),near=new Set(),refine=new Map()
const offset=(r,j)=>j===0 ? .18-r.width/2 : j===r.lanes*4 ? r.width/2-.18 : r.width*(j/(r.lanes*4)-.5)
function mark(x,z){
  // Include both ends of each chord even where the finer triangulation
  // alone removes the ripple and the solver needs no change in height.
  for(let i=Math.floor((x-2)/CELL);i<=Math.floor((x+2)/CELL);i++)
    for(let j=Math.floor((z-2)/CELL);j<=Math.floor((z+2)/CELL);j++)refine.set(key(i,j),[i,j])
  for(let i=Math.ceil((x-13)/STEP)*STEP;i<=x+13;i+=STEP)for(let j=Math.ceil((z-13)/STEP)*STEP;j<=z+13;j+=STEP){
    const weight=clamp((13-Math.hypot(i-x,j-z))/6)
    if(!weight)continue
    const k=key(i,j)
    if((field.get(k)?.weight??0)<weight)field.set(k,{x:i,z:j,weight,delta:0})
  }
}
// Check again on the newly triangulated asphalt. A finer tile can expose
// another crest away from the one that called for the change in spacing.
function survey(sample,threshold){
  for(const r of roads.roads)for(const s of r.segments)if(!s.elevated){
    const n=Math.ceil(s.length*4)
    const h=new Float64Array(9)
    for(let j=0;j<=r.lanes*4;j++){
      const o=offset(r,j)
      for(let i=0;i<=n;i++){
        const t=s.length*i/n,x=s.a.x+t*s.dx-o*s.dz,z=s.a.z+t*s.dz+o*s.dx
        const y=sample(x,z)
        h[i%9]=y
        if(i>=8&&Math.abs(.5*(h[(i-8)%9]+y)-h[(i-4)%9])>threshold&&onMap(x,z,2))mark(x-s.dx,z-s.dz)
      }
    }
  }
}

// Use the same diagonal as asphaltSampler for paint, and bilinear
// interpolation for the wheels. Only touched cells use the metre grid.
function probe(x,z,paint){
  const terms=new Map()
  let y=0
  function vertex(i,j,w){
    if(!w)return
    y+=w*land.at(i,j)
    const p=field.get(key(i,j))
    if(!p)return
    if(i>-5700&&i< -2260&&j> -1980&&j<340)w*=rampBed(i,j,1)-rampBed(i,j,0)
    terms.set(p,w)
  }
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b
  vertex(a,b,paint?1-Math.max(u,v):(1-u)*(1-v))
  vertex(a+1,b+1,paint?Math.min(u,v):u*v)
  vertex(a+1,b,paint?Math.max(0,u-v):u*(1-v))
  vertex(a,b+1,paint?Math.max(0,v-u):v*(1-u))
  return {y:paint?y:land.at(x,z),terms}
}

const rows=[],fixed=[],waves=[]
function bound(list,limit,group=rows,relative=false){
  const terms=new Map()
  let value=0
  for(const [q,w] of list){
    value+=q.y*w
    for(const [p,t] of q.terms)terms.set(p,(terms.get(p)??0)+w*t)
  }
  let norm=0
  const points=[]
  for(const [p,c] of terms)if(Math.abs(c)>1e-7){
    points.push({p,c});norm+=p.weight*c*c
  }
  if(norm<1e-6)return
  // Negative limits preserve existing steeper slopes, allowing for rounding
  // the height difference between two vertices to relief units.
  if(limit<0)limit=Math.max(-limit,Math.abs(value)-UNIT)
  group.push({points,value:relative?0:value,limit,norm:Math.max(.025,norm)})
}
function solve(polish){
  for(const {x,z} of field.values())for(const s of roads.grid.at(x,z))near.add(s)
  for(const s of near){
    if(s.elevated){
      for(const n of [s.a,s.b])if(n.links.some(q=>!q.elevated)){
        const q=probe(n.x,n.z,false)
        bound([[q,1]],.003,fixed,true)
      }
      continue
    }
    const r=s.road,w=Math.max(.8,r.width/2-.6)
    const n=Math.ceil(s.length)
    for(let j=0;j<=r.lanes*4;j++){
      const o=offset(r,j)
      const at=d=>probe(s.a.x+d*s.dx-o*s.dz,s.a.z+d*s.dz+o*s.dx,true)
      if(j%4===0)for(let i=1;i<n;i++){
        const t=s.length*i/n,l=s.length/n
        bound([[at(t-l),.5],[at(t),-1],[at(t+l),.5]],.013,waves)
      }
      const steps=Math.ceil(4*s.length),step=s.length/steps
      for(let k=4;k<=steps-4;k++){
        const t=k*step
        bound([[at(t-4*step),.5],[at(t),-1],[at(t+4*step),.5]],polish?.012:.016,waves)
      }
    }
    // The lower approach curves between two floors at Zeleni venac.
    // Keep its rise over a wheelbase within the approach grade.
    if(r.id===23649742)for(const o of [-.3,0,.3])for(let d=0;d+2<=s.length;d+=.5){
      const at=t=>probe(s.a.x+s.dx*t-s.dz*r.width*o,s.a.z+s.dz*t+s.dx*r.width*o,false)
      bound([[at(d),-1],[at(d+2),1]],.227,fixed)
    }
    for(let i=0;i<=n;i++){
      const t=s.length*i/n,x=s.a.x+t*s.dx,z=s.a.z+t*s.dz
      const at=(o,d=0)=>probe(x+s.dx*d-s.dz*o,z+s.dz*d+s.dx*o,false)
      const c=at(0)
      for(const o of [-w,-r.width*.3,0,r.width*.3,w]){
        const a=Math.max(-t,-1),b=Math.min(s.length-t,1)
        if(o)bound([[at(o),1],[c,-1]],-.105*Math.abs(o))
        bound([[at(o,b),1],[at(o,a),-1]],-.108*(b-a))
      }
    }
  }
  function project(group,rate){
    for(const {points,value,limit,norm} of group){
      let v=value
      for(const {p,c} of points)v+=p.delta*c
      if(Math.abs(v)<=limit)continue
      const correction=rate*(v-clamp(v,-limit,limit))/norm
      for(const {p,c} of points)p.delta=clamp(p.delta-correction*c*p.weight,-1.35*p.weight,1.35*p.weight)
    }
  }
  console.log('constraints',rows.length,waves.length,fixed.length)
  for(let i=0;i<100;i++){
    project(rows,i<75?.6:polish?0:.04)
    project(waves,.8)
    project(fixed,1)
  }
}
const file='public/map/levels.bg'
function encode(source){
  const cells=new Map(source.cells.map(([i,j],k)=>[key(i,j),k]))
  const tiles=new Map()
  function tile(i,j){
    const id=key(i,j)
    if(!cells.has(id)){
      cells.set(id,source.cells.length)
      source.cells.push([i,j]);source.data.push(Array((CELL/RELIEF_STEP+1)**2).fill(0))
    }
    const k=cells.get(id)
    if(!tiles.has(k))tiles.set(k,new Map())
    return tiles.get(k)
  }
  for(const [k,pairs] of source.fine??[]){
    const values=tile(...source.cells[k])
    for(let n=0;n<pairs.length;n+=2)values.set(pairs[n],pairs[n+1])
  }
  for(const [i,j] of refine.values())tile(i,j)
  for(const {x,z,delta} of field.values()){
    const value=Math.round(delta/UNIT)
    if(!value)continue
    // Store all copies of a shared edge or corner.
    for(let i=Math.floor((x-1)/CELL);i<=Math.floor(x/CELL);i++)for(let j=Math.floor((z-1)/CELL);j<=Math.floor(z/CELL);j++)
    {
      const data=tile(i,j),idx=(z-j*CELL)*(CELL+1)+x-i*CELL
      data.set(idx,(data.get(idx)??0)+value)
    }
  }
  source.fine=[...tiles].map(([k,data])=>[k,[...data].filter(([,v])=>v).flat()])
  console.log(tiles.size,'refined tiles')
}
const source=JSON.parse(gunzipSync(readFileSync(file)))
delete source.fine
// Newly refined cells near the airport interchange expose one last crest.
for(const [pass,threshold] of [.022,.019,...Array(10).fill(.0198)].entries()){
  survey(asphaltSampler(land),threshold)
  if(!field.size)break
  solve(pass>=2)
  encode(source)
  land=new Heights(land.data,source)
  rows.length=waves.length=fixed.length=0
  field.clear();near.clear();refine.clear()
}
if(!process.argv.includes('--dry'))writeFileSync(file,gzipSync(JSON.stringify(source),{level:9}))
