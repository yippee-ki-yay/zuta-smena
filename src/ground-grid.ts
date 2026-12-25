import type {Heights} from './geo'
import {steep} from './spans/underpass'
import {brankovaSteep} from './spans/brankova'
import {onCut} from './motorway/cut'
import {levelled,nearRailway} from './rail/ground'

/** A 32 m square with a bank that only the finest grid can follow. */
export const sharp=(land:Heights,x:number,z:number)=>
  steep(x,z,32)||brankovaSteep(x,z,32)||!!land.relief?.steep(x,z)
/** A square that the railway embankment or its cutting reaches. */
export function banked(land:Heights,x:number,z:number,size=32){
  if(!nearRailway(x,z,size))return false
  for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){
    const u=x+i*size/8,v=z+j*size/8
    if(Math.abs(land.at(u,v,2)-land.at(u,v,1))>.02)return true
  }
  return false
}
/** Spacing of the ground mesh in the 32 m square at x, z. The terrain worker
 * and everything laid flat on the road have to agree on it. */
export function gridStep(land:Heights,x:number,z:number,road:boolean){
  return sharp(land,x,z)?1:land.relief?.uneven(x,z,road)||onCut(x,z,32)||levelled(x,z,32)?2:road||banked(land,x,z)?4:8
}
