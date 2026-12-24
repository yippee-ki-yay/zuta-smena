import {site} from './runtime'

export const konakSites:ReturnType<typeof site>[]=[
  site('konak','Konak kneginje Ljubice',-614,-790,300,[38575518])
]
const fence=[[-583.2,-794.4,-595.3,-806.8],[-597.5,-809,-621.4,-833.4]]
export const konakBoxes:number[][]=fence.map(([x,z,u,v])=>
  [(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),.42,2.3])
export function konakClear(x:number,z:number){
  // Keep the front, the path and the line of the fence free of trees.
  const u=(x+607.7)*-.747+(z+796.9)*-.665,v=(x+607.7)*.665-(z+796.9)*.747
  return Math.abs(u)<15.5&&v>-21&&v<4||Math.abs(u)<4&&v>0&&v<20||v>12.4&&v<16.4&&Math.abs(u)<24
}
