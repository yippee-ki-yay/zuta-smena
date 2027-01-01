// Smooth short waves under painted lines after roadbeds.mjs.
// node --import tsx scripts/spans/smooth.mjs [--dry]
import {inside as improved} from '../../src/area.ts'
import {clamp,closestT,d2Seg,onMap} from '../../src/geo.ts'
import {asphaltSampler} from '../../src/ground-grid.ts'
import {RELIEF_STEP as STEP,RELIEF_UNIT as UNIT} from '../../src/spans/levels.ts'
import {loadRoads} from '../roads.mjs'
import {grounded,plateau,settled,writeChanges} from './relief.mjs'

const roads=loadRoads(),{land}=roads,asphalt=asphaltSampler(land)
const fade=t=>{t=clamp(t);return t*t*(3-2*t)}
const key=(x,z)=>65536*x+z
const field=new Map()
// Measure the departure of the middle of a two-metre chord from the
// triangles used by the paint. Check both edges and every lane divider.
for(const r of roads.roads)for(const s of r.segments){
  if(s.elevated)continue
  const n=Math.ceil(s.length),w=r.width/2-.18
  for(let j=0;j<=r.lanes;j++){
    const off=j===0?-w:j===r.lanes?w:r.width*(j/r.lanes-.5)
    let a,b
    for(let i=0;i<=n;i++){
      const d=i*s.length/n,x=s.a.x+s.dx*d-s.dz*off,z=s.a.z+s.dz*d+s.dx*off
      const h=asphalt(x,z),wave=Math.abs((h+a)*.5-b)
      a=b;b=h
      if(i<2||!onMap(x,z,2))continue
      const cross=j===0||j===r.lanes?Math.abs(h-asphalt(x+s.dz*off,z-s.dx*off))/w:0
      const strength=Math.max(fade((wave-.014)/.022),cross>.125&&(r.lanes>1||improved(x,z))?fade((cross-.125)/.06):0)
      if(!strength)continue
      for(let u=Math.ceil((x-20)/STEP)*STEP;u<=x+20;u+=STEP)for(let v=Math.ceil((z-20)/STEP)*STEP;v<=z+20;v+=STEP){
        const weight=strength*fade((19-Math.hypot(x-u-s.dx,z-v-s.dz))/13)
        const k=key(u,v)
        if(weight>(field.get(k)?.weight??0))field.set(k,{x:u,z:v,weight})
      }
    }
  }
}
// Fit a local plane through the pavement rather than averaging in the
// banks beside it. Adjacent lanes share the fit even in the median.
const samples=new Map()
function sample(x,z){
  const k=key(x,z)
  if(samples.has(k))return samples.get(k)
  let w=0,reach=0,anchor=1,cap=Infinity,reference=0,wide=false
  const y=land.at(x,z)
  for(const s of roads.grid.at(x,z)){
    const t=closestT(s,x,z),d=Math.sqrt(d2Seg(s,x,z,t)),off=d-s.road.width/2
    if(s.elevated){
      if(off<2.85&&!s.road.tunnel)cap=Math.min(cap,Math.max(0,roads.height(s,t)-y-3.6))
      for(const n of [s.a,s.b])if(n.links.some(q=>!q.elevated))anchor=Math.min(anchor,fade((Math.hypot(x-n.x,z-n.z)-2)/6))
    }else{
      if(off<4&&s.road.lanes>=3)wide=true
      const confidence=fade((1-off)/3)
      if(confidence>w){reference=roads.height(s,t);w=confidence}
      reach=Math.max(reach,fade((4-off)/2.7))
    }
  }
  const p={y,w,wide,bias:!wide&&improved(x,z) ? .42 : 0,reference:reference||y,blend:reach*anchor,cap}
  samples.set(k,p)
  return p
}
const kernel=[]
for(let i=-12;i<=12;i+=STEP)for(let j=-12;j<=12;j+=STEP)
  kernel.push([i,j,Math.exp(-(i*i+j*j)/32)])
const change=new Map()
for(const {x,z,weight} of field.values()){
  const p=sample(x,z)
  if(!p.blend||settled(x,z)||grounded(x,z)||plateau(x,z))continue
  let n=0,u=0,v=0,h=0,uu=0,vv=0,uv=0,uh=0,vh=0
  for(const [i,j,k] of kernel){
    const q=sample(x+i,z+j)
    const w=k*q.w*fade((3-Math.abs(q.reference-p.reference))/1.6)
    const y=q.y-p.y+q.bias*clamp(q.reference-q.y,-.55,.55)
    n+=w;u+=w*i;v+=w*j;h+=w*y
    uu+=w*i*i;vv+=w*j*j;uv+=w*i*j;uh+=w*i*y;vh+=w*j*y
  }
  if(n<1)continue
  uu-=u*u/n;vv-=v*v/n;uv-=u*v/n;uh-=u*h/n;vh-=v*h/n
  const det=uu*vv-uv*uv
  if(det<=0)continue
  const dx=(uh*vv-vh*uv)/det,dz=(vh*uu-uh*uv)/det
  // A steep fitted plane can join two separate levels at a retaining wall.
  const level=p.wide||!improved(x,z)?1:fade((.19-Math.hypot(dx,dz))/.075)
  const delta=clamp((h-u*dx-v*dz)/n,-1.2,Math.min(p.cap,1.2))*weight*p.blend*level
  if(Math.abs(delta)>=UNIT)change.set(x/STEP+','+z/STEP,[delta,0])
}
// Both halves of Radnička share one crossfall through the Kirovljeva
// crossing. Independent road profiles used to leave a one-metre step
// between two white lines. Ease both ends into the adjoining streets.
const axis=roads.byId.get(245452568).segments[2]
for(let x=-3530;x<=-3300;x+=STEP)for(let z=2420;z<=2590;z+=STEP){
  const u=x-axis.a.x,v=z-axis.a.z
  const d=u*axis.dx+v*axis.dz,o=v*axis.dx-u*axis.dz
  const shift=Math.max(0,d-55)*.064
  const room=fade((d-76)/27)
  const w=fade((d+58)/42)*fade((152-d)/54)*fade((o-shift+27)/7)*fade((11.8+shift*.35+room*(3.2+.65*shift)-o)/(4.8+3.2*room))
  if(!w)continue
  const id=x/STEP+','+z/STEP,original=land.at(x,z),current=change.get(id)?.[0]??0
  const plane=77.10+.032*(o+6)-.00004*(d-24)**2
  change.set(id,[current+w*(plane-original-current),0])
}
writeChanges(change)
