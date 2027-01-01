import {random} from '../geo'
import {swell} from '../novi/trees'
import type {Block} from '../city'
import {village} from './village'

export type YardTree='fruit'|'walnut'|'spruce'|'bush'
interface Site {lawnAround(x:number,z:number,r:number):boolean;free(x:number,z:number,h:number,kerb:number,wall:number,gap:number):boolean}
/** Plums, apples and a walnut in the gardens round the houses, a spruce here and there, and shrubs. */
export function yards(block:Block,{lawnAround,free}:Site,add:(x:number,z:number,kind:YardTree,h:number,seed:number)=>void){
  const {ox,oz}=block,rng=random(5077+ox*389+oz*37)
  for(let u=4;u<512;u+=8)for(let v=4;v<512;v+=8){
    const x=ox+u+(rng()-.5)*6,z=oz+v+(rng()-.5)*6,roll=rng(),kind=rng(),size=rng()
    // Neighbours who love their garden live side by side.
    if(roll>.16+.4*swell(x,z,70,21)||!village(x,z)||!lawnAround(x,z,1))continue
    if(![...block.walls.within(x,z,17)].some(w=>w.kind==='wall'&&w.height>2.5&&!/^[gh]\d/.test(String(w.id))))continue
    const [what,h]:[YardTree,number]=kind<.6?['fruit',3.2+size*2.2]:kind<.7?['walnut',7+size*3]:kind<.8?['spruce',5+size*6]:['bush',1.1+size*.9]
    const [kerb,wall,gap]=what==='walnut'?[2.6,4.2,6]:what==='bush'?[1.5,1.3,2]:[2,2.6,3.8]
    if(free(x,z,h,kerb,wall,gap))add(x,z,what,h,Math.round(x*10)*8191+Math.round(z*10))
  }
}
