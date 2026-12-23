import {site} from './runtime'

export const marakanaSites:ReturnType<typeof site>[]=[
  site('marakana','Stadion Rajko Mitić',371,2982,425,[-138185,1374269169])
]

const wall=[[231.85,2919.1],[232.92,2924.27],[236.94,2943.83],[239.21,2956.61],
  [241.18,2966.58],[241.66,2973.12],[241.56,2980.64],[240.05,2990.52]]
export const marakanaTrees:number[][]=[]
export const marakanaBoxes:number[][]=wall.slice(1).map(([x,z],i)=>{
  const [u,v]=wall[i]
  return [(u+x)/2,(v+z)/2,Math.atan2(z-v,x-u),Math.hypot(x-u,z-v),.28,2.01]
})
marakanaBoxes.push([237.21,2935.85,1.487,4.37,2.531,3.296])
export function marakanaClear(x:number,z:number){
  if(x<225||x>500||z<2830||z>3130)return false
  const u=(x-387.17)*.951009-(z-2980.94)*.309164
  const v=(x-387.17)*.309164+(z-2980.94)*.951009
  return u*u/10369+v*v/18496<1||(u< -106&&u> -128.7&&v> -99&&v<87)||
    (u> -146&&u< -119&&v> -108&&v< -36)||(x>240&&x<255&&z>3016&&z<3028)
}
