import {adaClear} from './ada-clear'
import {site} from './runtime'

export const banovoSites:ReturnType<typeof site>[]=[
  site('ada-ulaz','Ada Ciganlija',-3465,2406,338,[]),
  site('ada-jezero','Savsko jezero',-3710,2430,490,[]),
  site('ada-plaza','Plaža Ada',-4375,2420,322,[465975614,465975615,466079328]),
  site('ada-makis','Sunset 1999 · Makiška obala',-5552,3060,254,[466141570,466141571]),
  site('ada-kultura','Kulturni centar Čukarica',-3366,2951,225,[38966490]),
  site('ada-opstina','Opština Čukarica',-3505,3023,246,[404277665,404277667,404277668]),
  site('banovo-ada','Ada Mall, Radnička 9',-3284,2545,343,[485874154]),
  site('banovo-beteks','Beteks, Požeška 42a',-3352,3075,206,[404293032]),
  site('banovo-maxi','Maxi i Woby Haus, Požeška 41',-3191,3093,193,[38966481]),
  site('banovo-roda','Galerija ’73 i bioskop Roda',-3600,3996,226,[208733613,403369698])
]

function along(ax:number,az:number,bx:number,bz:number){
  const a=Math.atan2(bz-az,bx-ax),c=Math.cos(a),s=Math.sin(a)
  return (u:number,v:number,w:number,d:number,h:number)=>
    [ax+u*c-v*s,az+v*c+u*s,a,w,d,h]
}
const shops=along(-3175.85,3068.38,-3216.97,3087.47)
const west=along(-3618.71,3959.43,-3610.70,4005.54)
const cinema=along(-3586.51,4010.55,-3579.55,4009.04)
const lifts=[
  [-3279.9,2460.55,-3277.75,2464.77],
  [-3241.33,2437.6,-3247.59,2440.55],
  [-3274.83,2405.31,-3281.03,2408.49]
]
const ramps=[
  [-3282.44,2461.75,-3274,2477.17],
  [-3241.33,2437.6,-3224.17,2429.55],
  [-3271.27,2408.75,-3252.32,2400.09]
]

export const banovoBoxes:number[][]=[
  shops(38.59,3.216,19.86,2.188,2.28),
  shops(47.23,1.052,2.99,2.05,2.67),
  west(46.5,1.234,3.75,2.47,19.9),
  ...[3.17,18.318,49.683,57.611].map(u=>west(u,1.557,2.377,.76,.817)),
  cinema(3.56,1.302,7.092,2.724,1.089),
  ...lifts.map(([ax,az,x,z])=>[x,z,Math.atan2(z-az,x-ax),3.05,3.42,10.6]),
  ...ramps.map(([ax,az,x,z])=>{
    const w=Math.hypot(x-ax,z-az)
    return along(ax,az,x,z)(w*.771,0,w*.458,2.38,3.6)
  })
]

const clearances=banovoBoxes.map(([x,z,a,w,d])=>
  [x,z,Math.cos(a),Math.sin(a),w*.5+1.15,d*.5+1.15])
// Keep the view of the entrance on Radnička open without suppressing people
// or vehicle spawns across the whole pavement. The last three pits would hide
// the stair landing on Požeška and the Beteks corner.
const openPaving=[
  [-3307.05,2464.3],[-3309.61,2466.64],[-3317.67,2469.11],[-3327.97,2474.57],
  [-3345.19,2482.88],[-3354.9,2488.3],[-3210.87,3075.56],[-3199.11,3068.86],[-3329.78,3091.89]
]
export function banovoClear(x:number,z:number){
  if(adaClear(x,z))return true
  if(x< -3630||x> -3170||z<2394||z>4031||(z>2650&&z<3050)||(z>3103&&z<3951))return false
  if(z>2510&&z<2650){
    // Upper service court lies within the mall's footprint.
    const u=-.903883*(x+3288.16)+.42778*(z-2463.36)
    const v=-.42778*(x+3288.16)-.903883*(z-2463.36)
    return u>7&&u<75&&v< -122&&v> -166
  }
  if(openPaving.some(([u,v])=>Math.abs(x-u)<.61&&Math.abs(z-v)<.61))return true
  return clearances.some(([cx,cz,c,s,w,d])=>
    Math.abs((x-cx)*c+(z-cz)*s)<w&&Math.abs((z-cz)*c-(x-cx)*s)<d)
}
