import {site} from './runtime'

export const vozdovacSites:ReturnType<typeof site>[]=[
  site('vozdovac-srbija','Hotel Srbija · Ustanička 127c',2803.52,2861.76,265,[268511231,1073116693,1073116694])
]

// Landing, two runners and the planters either side of the portico.
const a=-.04475
const at=(x:number,z:number)=>[2803.52+x*Math.cos(a)-z*Math.sin(a),2861.76+z*Math.cos(a)+x*Math.sin(a)]
export const vozdovacBoxes=[
  [...at(0,2.01),a,7.28,4.12,1.55],
  ...[-1,1].map(s=>[...at(s*4.361,4.015),a,.93,.879,.7])
]
export const vozdovacTrees=[
  [...at(-8.33,2.46),10.25,0],[...at(8.65,2.76),9.79,0],
  [...at(21.5,-11.13),9.95,0],[...at(31.42,-13.46),12.64,0]
]
export function vozdovacClear(x:number,z:number){
  return x>2790&&x<2820&&z>2860&&z<2868.5
}
