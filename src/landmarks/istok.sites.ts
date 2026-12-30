import {gardenTrees} from './rudo'
import {site} from './runtime'

export const istokSites:ReturnType<typeof site>[]=[
  site('istok-cvetko','Cvetkova pijaca · Bulevar kralja Aleksandra 297–299',3598,1852,223,[1247685514,401626211,1374867707]),
  site('istok-rudo','Istočna kapija Beograda · Rudo',4150,2842,482,[
    263734205,-2637342050,-2637342051,263734207,-2637342070,-2637342071,263734204,-2637342040,-2637342041
  ]),
  site('istok-pionir','Hala Aleksandar Nikolić',1980.7,-614.7,264,[146348530]),
  site('istok-ledena','Ledena dvorana Pionir',1882.5,-628.6,244,[395577680]),
  site('istok-kula','Stambena kula Karaburma i Tripod',2459.4,-617.3,311,[385632008,1279179787]),
  site('istok-bogoslovija','Bogoslovija Svetog Save i Pravoslavni bogoslovski fakultet',
    2522,-665,249,[1395677721,1395677722,691087693]),
]

export function istokClear(x:number,z:number) {
  if(x>3626&&x<3696&&z>1837&&z<1906){
    const u=(x-3628.1)*.878+(z-1873.1)*.479,v=(z-1873.1)*.878-(x-3628.1)*.479
    return u> -1&&u<59&&v<1&&v> -36
  }
  if(z< -685||z> -556||x<1810||x>2570)return false
  if(x>2510&&z< -607){
    const u=.634*(x-2541.1)-.774*(z+648.3),v=.774*(x-2541.1)+.634*(z+648.3)
    if(u> -35&&u<33&&v> -1&&v<10.75)return true
  }
  return (x>1957&&x<2002&&z< -561&&z> -671) ||
    (x>1938&&x<2025&&z< -577&&z> -655) ||
    (x>1827&&x<1860&&z< -597&&z> -651) ||
    (x-2459.4)**2+(z+617.3)**2<18**2 ||
    (x>2475&&x<2499&&z> -645&&z< -621) ||
    (x-2504)**2+(z+576)**2<13**2
}

export const istokTrees:number[][]=[
  ...gardenTrees,
  [4130,2825,13.6,0],[4136,2813,12.5,0],[4148,2809,14.4,0],[4158,2817,9.2,0],
  [4127,2860,11.6,0],[4136,2872,9.9,0],[4146,2884,14,0],[4163,2871,11.9,0],
  [4210,2823,10.3,0],[4210,2861,10.8,0],[4228,2830,11.7,0],[4232,2849,9.7,0],
  [3521,1839,9.5,0],[3541,1850,8.1,0],[3563,1862,8.9,0],[3586,1873,9.2,0],
  [3607,1885,8.2,0],[3625,1894,9.7,0],[3668,1903,7.6,0],
  [1959.3,-565.3,8.1,0],[1999.6,-565.8,6.4,0],
  [1940.2,-584.6,8.9,0],[2024,-646,10.1,0],[2022,-635,6.9,0],
  [1833.7,-645.1,9.8,0],[1832.5,-631.1,5.1,0],
  [1834.3,-607.1,5.4,0],[1844.4,-601.3,8.2,0],
  [2442.3,-617.2,10.4,0],[2444.3,-609.7,8.9,0],
  [2466.7,-601.4,6.8,0],[2475.6,-611.1,7.4,0],
  [2527.58,-620.91,9.7,0],[2541.27,-637.62,12.1,0],
  [2549.79,-648.02,9.6,0],[2563.48,-664.72,10.7,0],
]

// Build the collision proxy in the same local frame as each entrance.
function facade(x:number,z:number,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u:number,v:number,w:number,d:number,h:number)=>[x+c*u-s*v,z+s*u+c*v,yaw,w,d,h]
}
const arena=facade(1979.7,-575.45,Math.atan2(.9,35.2))
const rear=facade(1978.45,-654.3,Math.atan2(.4,-36.9))
const ice=facade(1845.3,-616.75,Math.atan2(17.7,-.2))
const bar=facade(2484.7,-630.25,-.888)
const tower=facade(2469,-610.25,-.9401)
const portals=[facade(2529.09,-633.64,-.8845),facade(2551.3,-660.74,-.8842)]
export const istokBoxes:number[][]=[
  ...[-12.4,12.4].flatMap(x=>[arena(x,5.05,7,10.1,4.6),rear(x,5.05,7,10.1,4.8)]),
  ...[1.25,4.7,8.15].map(x=>arena(x,5.65,.29,.29,8)),
  arena(-1.2,1.33,10.7,2.66,.51),
  [1943.39,-615.65,Math.PI/2+.0015,62.7,2.51,4.7],
  [2017.83,-614.15,-Math.PI/2+.0063,59.9,2.51,4.7],
  ice(0,3,16.25,6,1.37),
  ...[-16.49,-13.04,-9.59].map(x=>ice(x,8.1,.29,.29,8)),
  ice(-6.25,8.09,2.09,.57,.87),ice(6.15,7.56,2.09,.57,.87),
  [1854.65,-604.25,Math.PI/2,5.8,2.25,2.95],
  tower(-1.3,.79,4.52,1.58,.57),
  bar(2.67,1.76,17.34,3.52,1.34),
  ...portals.flatMap(gate=>[gate(0,2.19,7.65,4.38,.82),
    gate(-2.51,7.18,1.07,5.92,.86),gate(2.51,7.18,1.07,5.92,.86)]),
  // One proxy per steel foot on the roundabout island.
  ...[0,1,2].map(i=>{
    const a=i*2*Math.PI/3-.14
    return [2504+2.93*Math.sin(a),-576+2.93*Math.cos(a),-a,.64,1.12,3]
  }),
]
