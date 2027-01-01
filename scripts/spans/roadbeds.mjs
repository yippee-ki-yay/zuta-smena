// Cut a level roadbed through hillsides, and take short ridges out of the
// outer lanes beside bridges. Run once after landings.mjs.
// node --import tsx scripts/spans/roadbeds.mjs [--dry]
import {Buckets,clamp,onMap} from '../../src/geo.ts'
import {loadRoads} from '../roads.mjs'
import {settled,writeChanges} from './relief.mjs'
import {inside as improved} from '../../src/area.ts'
import {RELIEF_STEP as STEP,RELIEF_CELL as CELL,RELIEF_UNIT as UNIT} from '../../src/spans/levels.ts'

const fade=t=>{t=clamp(t);return t*t*(3-2*t)}
const key=(x,z)=>x*65536+z

const slipRoad=236292414
function roadbeds(roads){
  const change=new Map()
  const {land}=roads,spots=new Buckets(CELL),cells=new Map()
  // Only fit the stretches that need it. Sample both tyre paths separately
  // so a dip on one side doesn't disappear into a mild average crossfall.
  for(const r of roads.roads)for(const s of r.segments){
    if(s.elevated)continue
    const half=r.width/2,w=Math.max(.8,half-.6),n=Math.ceil(s.length/2)
    for(let i=0;i<=n;i++){
      const d=i*s.length/n,x=s.a.x+s.dx*d,z=s.a.z+s.dz*d
      if(!onMap(x,z,2))continue
      const h=(off,t=0)=>land.at(x-s.dz*off+s.dx*t,z+s.dx*off+s.dz*t)
      const y=h(0)
      let lean=0,kink=0
      for(const off of [-w,w]){
        const a=h(off)
        lean=Math.max(lean,Math.abs(a-y)/w)
        kink=Math.max(kink,Math.abs(h(off,-1)+h(off,1)-2*a)/2)
      }
      if(lean<.075&&kink<.065&&r.id!==slipRoad)continue
      const start=improved(x,z) ? .075 : .145
      const ramp=r.id===slipRoad&&s.along+d>20&&s.along+d<112
      const weight=ramp?1:fade(Math.max((lean-start)/.04,(kink-.065)/.065))
      if(!weight)continue
      const radius=half+15
      spots.insert({x,z,half,weight},x,z,x,z,radius)
      for(let a=Math.floor((x-radius)/CELL);a<=Math.floor((x+radius)/CELL);a++)
        for(let b=Math.floor((z-radius)/CELL);b<=Math.floor((z+radius)/CELL);b++)cells.set(key(a,b),[a,b])
    }
  }
  // Blend the local road planes at bends and junctions. Extend the grade
  // past each endpoint instead of flattening the ends of short segments.
  const grid=new Buckets(16)
  for(const r of roads.roads)for(const s of r.segments)grid.insert(s,s.a.x,s.a.z,s.b.x,s.b.z,r.width/2+9)
  const field=new Map()
  for(const [a,b] of cells.values())for(let x=a*CELL;x<a*CELL+CELL;x+=STEP)for(let z=b*CELL;z<b*CELL+CELL;z+=STEP){
    let active=0
    for(const p of spots.at(x,z)){
      const d=Math.hypot(x-p.x,z-p.z)-p.half
      active=Math.max(active,p.weight*fade((15-d)/12))
    }
    if(!active||settled(x,z))continue
    let sum=0,weight=0,reach=0,cap=Infinity,anchor=1
    const base=land.at(x,z)
    for(const s of grid.at(x,z)){
      const along=(x-s.a.x)*s.dx+(z-s.a.z)*s.dz,t=clamp(along,0,s.length)
      const past=along-t,dx=s.a.x+s.dx*t,dz=s.a.z+s.dz*t
      const off=Math.hypot(x-dx,z-dz)-s.road.width/2
      if(off>=9)continue
      if(s.elevated){
        if(off<2.85&&!s.road.tunnel)cap=Math.min(cap,Math.max(0,off)*1.1)
        if(s.a.links.some(q=>!q.elevated))anchor=Math.min(anchor,fade((Math.hypot(x-s.a.x,z-s.a.z)-2)/5))
        if(s.b.links.some(q=>!q.elevated))anchor=Math.min(anchor,fade((Math.hypot(x-s.b.x,z-s.b.z)-2)/5))
        continue
      }
      const f=fade((9-off)/7),w=f*f/(1+Math.max(0,off)**2+past*past)
      // At the retaining wall on Vojvode Mišića the two roads are only
      // a metre apart. Lower the crest of the slip road so its left edge
      // can meet the bank without pushing up through the adjacent deck.
      const d=s.along+along
      const lower=s.road.id===slipRoad ? 1.18*fade((d-22)/34)*fade((110-d)/42) : 0
      const h=u=>land.at(dx+s.dx*u,dz+s.dz*u)-lower
      sum+=w*((h(-3)+2*h(0)+h(3))/4+past*(h(3)-h(-3))/6-base)
      weight+=w
      reach=Math.max(reach,f)
    }
    if(weight){
      const blend=active*anchor*reach
      const delta=Math.min(cap,clamp(sum/weight,-2,2)*blend)
      field.set(key(x,z),{x,z,delta,keep:1})
    }
  }
  // A cut that helps one street can steepen another at an intersection.
  // Test the proposed grid under the tyres. Ease out the cut over several
  // car lengths wherever it would cause a new steep approach or a bump.
  function correction(x,z){
    const a=Math.floor(x/STEP)*STEP,b=Math.floor(z/STEP)*STEP
    const d=(i,j)=>field.get(key(i,j))?.delta??0
    const s=(x-a)/STEP,t=(z-b)/STEP
    return (1-t)*((1-s)*d(a,b)+s*d(a+STEP,b))+t*((1-s)*d(a,b+STEP)+s*d(a+STEP,b+STEP))
  }
  for(let pass=0;pass<2;pass++){
    const limits=new Map()
    for(const r of roads.roads)for(const s of r.segments){
      if(s.elevated||r.id===slipRoad)continue
      const w=Math.max(.8,r.width/2-.6),n=Math.ceil(s.length)
      for(let i=0;i<=n;i++){
        const d=i*s.length/n,x=s.a.x+s.dx*d,z=s.a.z+s.dz*d
        if(!cells.has(key(Math.floor(x/CELL),Math.floor(z/CELL))))continue
        const a=Math.round(x/STEP)*STEP,b=Math.round(z/STEP)*STEP
        if(!field.has(key(a,b)))continue
        let strength=1,guard=1
        for(const o of [-w,0,w]){
          const u=x-s.dz*o,v=z+s.dx*o
          const h=t=>land.at(u+s.dx*t,v+s.dz*t),c=t=>correction(u+s.dx*t,v+s.dz*t)
          const l=h(-1),m=h(0),right=h(1),L=c(-1),M=c(0),R=c(1)
          const limit=(before,extra,max)=>{
            if(Math.abs(before+extra)>Math.max(max,Math.abs(before))+.005)
              strength=Math.min(strength,clamp((max-Math.sign(extra)*before)/Math.abs(extra)))
          }
          // Protect the inside lane of paired carriageways. The median
          // may be too narrow to fit two independent cross sections.
          if(o&&w>=4){
            const old=m-land.at(x,z),next=old+M-correction(x,z)
            if(Math.abs(next)>Math.max(.145*w,Math.abs(old)+.01*w))guard=0
          }
          // On short, steep approaches the grade often peaks at an end.
          // Avoid sampling beyond it into a different street or a bank.
          const lo=Math.max(-1,-d),hi=Math.min(1,s.length-d)
          const rise=h(hi)-h(lo),proposed=rise+c(hi)-c(lo)
          if(Math.abs(proposed)>Math.max(.195*(hi-lo),Math.abs(rise)+.0125*(hi-lo)))
            guard=Math.min(guard,Math.abs(rise)>.19*(hi-lo)?0:.36)
          limit(right-l,R-L,.27)
          limit(l+right-2*m,L+R-2*M,.095)
        }
        if(strength<1&&improved(x,z))strength=Math.max(.56,strength)
        strength=Math.min(strength,guard)
        if(strength<1)limits.set(key(a,b),{a,b,strength:Math.min(strength,limits.get(key(a,b))?.strength??1)})
      }
    }
    for(const {a,b,strength} of limits.values())for(let i=-20;i<=20;i+=STEP)for(let j=-20;j<=20;j+=STEP){
      const p=field.get(key(a+i,b+j))
      if(p)p.keep=Math.min(p.keep,1-(1-strength)*fade((20-Math.hypot(i,j))/14))
    }
    for(const p of field.values()){p.delta*=p.keep;p.keep=1}
  }
  for(const p of field.values()){
    const id=p.x/STEP+','+p.z/STEP
    if(Math.abs(p.delta)>=UNIT)change.set(id,[p.delta,0])
  }
  return change
}
writeChanges(roadbeds(loadRoads()))
