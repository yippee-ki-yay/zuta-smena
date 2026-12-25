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
/** Spacing of the ground mesh in the 32 m square at x, z. The terrain worker
 * and everything laid flat on the road have to agree on it. */
export function gridStep(land:Heights,x:number,z:number,road:boolean){
  return sharp(land,x,z)?1:land.relief?.uneven(x,z,road)||onCut(x,z,32)||levelled(x,z,32)?2:road||banked(land,x,z)?4:8
}
