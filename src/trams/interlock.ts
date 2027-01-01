import type {Circuit} from './network'

/** A stretch of one line where a tram would touch a tram on another track, and
 * the matching stretch over there. Only one of the two may be in use. */
export interface Stretch {line:Circuit;from:number;to:number;other:Stretch}

// Half the widest tram, and how far its ends swing out and its middle cuts in
// per unit of curvature. The articulation in service.ts sets both.
const half=1.15,out=27,inside=19
// Metres between samples.
const margin=.16,cell=4,step=2

interface Track {x:Float32Array;z:Float32Array;y:Float32Array;h:Float32Array;bend:Float32Array;n:number}

const turn=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
// Points along the line, with the sharpest bend under either end of a section.
function sample({line,length}:Circuit):Track{
  const n=Math.floor(length/step),x=new Float32Array(n),z=new Float32Array(n),y=new Float32Array(n)
  for(let d=0,i=1;d<n;d++){
    while(line[i].d<d*step&&i<line.length-1)i++
    const a=line[i-1],b=line[i],t=(d*step-a.d)/(b.d-a.d||1)
    x[d]=a.x+(b.x-a.x)*t;z[d]=a.z+(b.z-a.z)*t;y[d]=a.y+(b.y-a.y)*t
  }
  const h=new Float32Array(n),k=new Float32Array(n),bend=new Float32Array(n)
  for(let d=0;d<n;d++){const a=(d+n-1)%n,b=(d+1)%n;h[d]=Math.atan2(x[b]-x[a],z[a]-z[b])}
  for(let d=0;d<n;d++)k[d]=turn(h[(d+2)%n]-h[(d+n-2)%n])/(4*step)
  for(let d=0;d<n;d++)for(let i=-3;i<=3;i++){const v=k[(d+i+n)%n];if(Math.abs(v)>Math.abs(bend[d]))bend[d]=v}
  return {x,z,y,h,bend,n}
}

/** Find where trams on different tracks can't pass each other: at crossings and
 * junctions, on single track and on bends that are laid too close together. */
export function interlock(loops:Circuit[]){
  const tracks=loops.map(sample),cells=new Map<number,number[]>()
  const key=(x:number,z:number)=>Math.floor(x/cell)*131072+Math.floor(z/cell)
  tracks.forEach(({x,z,n},i)=>{
    for(let d=0;d<n;d++){
      const k=key(x[d],z[d]),list=cells.get(k)
      if(list)list.push(i,d)
      else cells.set(k,[i,d])
    }
  })
  const open:{i:number;j:number;a:Stretch;b:Stretch}[]=[]
  tracks.forEach((t,i)=>{
    for(let d=0;d<t.n;d++){
      const px=t.x[d],pz=t.z[d],c=Math.cos(t.h[d]),s=Math.sin(t.h[d]),hits:number[]=[],shared:number[]=[]
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const list=cells.get(key(px+u*cell,pz+v*cell))
        if(list)for(let q=0;q<list.length;q+=2){
          const j=list[q],e=list[q+1],o=tracks[j]
          if(j<i||j===i&&(e<=d||Math.min(e-d,t.n-e+d)*step<40))continue
          const dx=o.x[e]-px,dz=o.z[e]-pz,r=dx*dx+dz*dz
          if(r>16||Math.abs(o.y[e]-t.y[d])>2.5)continue
          const lat=dx*c+dz*s,along=dx*s-dz*c,same=Math.cos(o.h[e]-t.h[d])
          if(same>.98&&Math.abs(lat)<.15&&Math.abs(along)<1.1){shared.push(j,e);continue}
          // Bends to the right have their outside on the left.
          const own=t.bend[d],its=o.bend[e],back=dx*Math.cos(o.h[e])+dz*Math.sin(o.h[e])
          const need=half*2+margin+Math.abs(own)*(own*lat<0?out:inside)+Math.abs(its)*(its*back>0?out:inside)
          if(r<need*need)hits.push(j,e)
        }
      }
      for(let q=0;q<hits.length;q+=2){
        const j=hits[q],e=hits[q+1]
        if(shared.some((v,k)=>k%2===0&&v===j&&Math.abs(shared[k+1]-e)*step<12))continue
        const zone=open.find(z=>z.i===i&&z.j===j&&d-z.a.to<4&&e>z.b.from-5&&e<z.b.to+5)
        if(zone){
          zone.a.to=d;zone.b.from=Math.min(zone.b.from,e);zone.b.to=Math.max(zone.b.to,e)
        }else{
          const a={line:loops[i],from:d,to:d} as Stretch,b={line:loops[j],from:e,to:e,other:a}
          a.other=b
          open.push({i,j,a,b})
        }
      }
    }
  })
  for(const {a,b} of open)for(const e of [a,b]){
    e.from=(e.from-1)*step;e.to=(e.to+1)*step
    e.line.shared.push(e)
  }
  for(const c of loops)c.shared.sort((a,b)=>a.from-b.from)
}
