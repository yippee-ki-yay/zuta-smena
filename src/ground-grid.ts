import type {Heights} from './geo'
import {steep} from './spans/underpass'
import {brankovaSteep} from './spans/brankova'
import {onCut} from './motorway/cut'
import {levelled,nearRailway} from './rail/ground'

/** A 32 m square with a bank that only the finest grid can follow. */
export const sharp=(land:Heights,x:number,z:number)=>
  steep(x,z,32)||brankovaSteep(x,z,32)||!!land.relief?.steep(x,z)
const known=new WeakMap<Heights,Map<number,boolean>>()
/** Whether the railway embankment or its cutting reaches the 32 m square at a
 * point. Kept, since every triangle of a verge asks. */
export function banked(land:Heights,x:number,z:number){
  if(!nearRailway(x,z,32))return false
  let list=known.get(land)
  if(!list)known.set(land,list=new Map())
  const i=Math.floor(x/32),j=Math.floor(z/32),key=i*4096+j
  let found=list.get(key)
  if(found===undefined){
    found=false
    for(let k=0;k<81&&!found;k++){
      const u=i*32+k%9*4,v=j*32+Math.floor(k/9)*4
      found=Math.abs(land.at(u,v,2)-land.at(u,v,1))>.02
    }
    list.set(key,found)
  }
  return found
}
function spacing(land:Heights,x:number,z:number,road:boolean){
  return sharp(land,x,z)?1:land.relief?.uneven(x,z,road)||onCut(x,z,32)||levelled(x,z,32)?2:road||banked(land,x,z)?4:8
}

// Two adjacent 32 m blocks may triangulate a steep bank at different
// resolutions. Refine the coarser road if its edge would leave a visible
// crack. Both the terrain worker and the paint use this same decision.
const steps=new WeakMap<Heights,Map<number,number>>()
export function gridStep(land:Heights,x:number,z:number,road:boolean){
  if(!road)return spacing(land,x,z,false)
  let cache=steps.get(land)
  if(!cache)steps.set(land,cache=new Map())
  const key=x*65536+z,known=cache.get(key)
  if(known)return known
  let step=spacing(land,x,z,true)
  // Check each edge independently of its neighbour. A block might itself
  // need a finer grid because of the bank on its opposite side.
  const edge=(u:number,v:number,dx:number,dz:number)=>{
    const at=(i:number)=>land.at(u+i*dx,v+i*dz)
    let a=at(0)
    for(let i=0;i<32;i+=2){
      const b=at(i+2)
      if(Math.abs(at(i+1)-(a+b)*.5)>.012)return 1
      if(step===4&&i%4===0&&Math.abs(b-(a+at(i+4))*.5)>.012)step=2
      a=b
    }
    return step
  }
  if(step>1)step=edge(x,z,1,0)
  if(step>1)step=edge(x,z+32,1,0)
  if(step>1)step=edge(x,z,0,1)
  if(step>1)step=edge(x+32,z,0,1)
  cache.set(key,step)
  return step
}

// Asphalt is split along the NW–SE diagonal of each grid cell. A bilinear
// height-field lookup can miss the triangles by decimetres on a bank.
// Cache the last cell since the corners of a marking usually share it.
export function asphaltSampler(land:Heights){
  let ox=NaN,oz=NaN,step=4,rail=false
  let x0=NaN,z0=NaN,a=0,b=0,c=0,d=0
  const height=(x:number,z:number)=>rail?Math.min(land.at(x,z),land.at(x,z,1)):land.at(x,z)
  return (x:number,z:number)=>{
    if(!(x>=ox&&x<ox+32&&z>=oz&&z<oz+32)){
      ox=Math.floor(x/32)*32
      oz=Math.floor(z/32)*32
      step=gridStep(land,ox,oz,true)
      rail=banked(land,ox,oz)
      x0=NaN
    }
    if(!(x>=x0&&x<x0+step&&z>=z0&&z<z0+step)){
      x0=Math.floor(x/step)*step
      z0=Math.floor(z/step)*step
      a=height(x0,z0)
      b=height(x0+step,z0)
      c=height(x0+step,z0+step)
      d=height(x0,z0+step)
    }
    const u=(x-x0)/step,v=(z-z0)/step
    return a*(1-Math.max(u,v))+c*Math.min(u,v)+(u>v?b:d)*Math.abs(u-v)
  }
}

const asphalt=new WeakMap<Heights,ReturnType<typeof asphaltSampler>>()
export function asphaltAt(land:Heights,x:number,z:number){
  let sample=asphalt.get(land)
  if(!sample)asphalt.set(land,sample=asphaltSampler(land))
  return sample(x,z)
}
