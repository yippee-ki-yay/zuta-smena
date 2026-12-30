import {site} from './runtime'

export const vozdovacSites:ReturnType<typeof site>[]=[
  site('vozdovac-sumice','Voždovački centar Šumice',2419.7,2847.05,230,[134579246]),
  site('vozdovac-ustanicka','Ustanička 112–126',2354,2933,226,[
    282127839,282127840,282127841,282127842,282127843,282127844,282127845,282127846
  ]),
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
  [2399.4,2856.2,10.6,0],[2409.1,2851.3,8.2,0],[2430.7,2853.4,9.2,0],[2438.1,2858,10.1,0],
  [...at(-8.33,2.46),10.25,0],[...at(8.65,2.76),9.79,0],
  [...at(21.5,-11.13),9.95,0],[...at(31.42,-13.46),12.64,0]
]
export function vozdovacClear(x:number,z:number){
  if(x>2396&&x<2444&&z>2844&&z<2863)return true
  return x>2790&&x<2820&&z>2860&&z<2868.5
}
