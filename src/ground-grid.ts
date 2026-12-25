import type {Heights} from './geo'
import {steep} from './spans/underpass'
import {brankovaSteep} from './spans/brankova'

/** A 32 m square with a bank that only the finest grid can follow. */
export const sharp=(land:Heights,x:number,z:number)=>
  steep(x,z,32)||brankovaSteep(x,z,32)||!!land.relief?.steep(x,z)
/** Spacing of the ground mesh in the 32 m square at x, z. The terrain worker
 * and everything laid flat on the road have to agree on it. */
export function gridStep(land:Heights,x:number,z:number,road:boolean){
  return sharp(land,x,z)?1:land.relief?.uneven(x,z,road)?2:road?4:8
}
