// Detect a visible truss, foundation or structural cap intruding into a lane.
// Physics alone would miss this because the asphalt and supports are separate.
import {Scene} from 'three'
import {Palette} from '../../src/materials.ts'
import {addSpans} from '../../src/spans.ts'
import {onSeg,Buckets} from '../../src/geo.ts'
import {family} from '../../src/spans/decks.ts'
import {roads} from './network.mjs'
const scene=new Scene(),triangles=new Buckets(12)
addSpans(scene,roads,new Palette())
scene.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,a=g.attributes.position.array,t=g.index.array
  for(let i=0;i<t.length;i+=3){
    const j=t[i]*3,k=t[i+1]*3,l=t[i+2]*3
    const x=a[j],y=a[j+1],z=a[j+2]
    const u=a[k]-x,v=a[k+2]-z,p=a[l]-x,q=a[l+2]-z,det=u*q-v*p
    if(Math.abs(det)<1e-7)continue
    const tri={x,y,z,u,v,p,q,det,dy:a[k+1]-y,dz:a[l+1]-y}
    triangles.insert(tri,x+Math.min(0,u,p),z+Math.min(0,v,q),x+Math.max(0,u,p),z+Math.max(0,v,q))
  }
})
let checks=0
const errors=new Map()
for(const r of roads.roads){
  if(!r.segments.length||family(r.segments[0])==='local')continue
  for(const s of r.segments){
    const n=Math.ceil(s.length/2)
    for(let i=0;i<=n;i++)for(let j=0;j<r.lanes;j++){
      const {x,z}=onSeg(s,i/n,((j+.5)/r.lanes-.5)*r.width),h=roads.height(s,i/n)
      checks++
      for(const a of triangles.at(x,z)){
        const u=((x-a.x)*a.q-(z-a.z)*a.p)/a.det,v=((z-a.z)*a.u-(x-a.x)*a.v)/a.det
        if(u<0||v<0||u+v>1)continue
        const dh=a.y+a.dy*u+a.dz*v-h
        if(dh>.03&&dh<1.51&&!errors.has(r.id))errors.set(r.id,[x.toFixed(),z.toFixed(),dh.toFixed(2)])
      }
    }
  }
}
console.log('Static bridge mesh clearance',checks,'lane samples',errors)
if(errors.size)process.exitCode=1
