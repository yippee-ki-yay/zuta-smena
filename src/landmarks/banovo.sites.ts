import {adaClear} from './ada-clear'
import {site} from './runtime'

export const banovoSites:ReturnType<typeof site>[]=[
  site('poz-sumarski','Požeška · Sveti Ćirilo i Metod',-3100,3034,252,[727119007,1214032063,404312589,404312590,404312591,404312592]),
  site('poz-pijaca','Požeška · Pijaca i Škola Josif Pančić',-3339,3188,245,[1108402440,1272685319,1108402441,1272461765,1272461764,1272461763,1272461762,404314490,404278887,404278888]),
  site('poz-park','Požeška · Park Banovo brdo',-3472,3340,230,[404523588,404524766,404524767,989682653,404524768]),
  site('poz-dom','Dom zdravlja Dr Simo Milošević · Požeška',-3545,3463,264,[404525521,1292416143,404525523,404202011,38966851]),
  site('poz-pionir','Pionir · Požeška 65b',-3509,3497,226,[404201492,404569370]),
  site('poz-jugo','Jugoplastika · Požeška 67–73',-3597,3639,250,[38966797,330354380,404201489,404201490,330354780,38966799]),
  site('poz-lokali','Požeška 98–118a',-3646,3658,255,[404528449,404528450,404528454,404528455,330355268,330355271]),
  site('poz-kijevska','Požeška · Kijevska',-3643,3834,246,[330354832,330354831,330355058,330355057,330355059,330355060,330355274,330355272]),
  site('poz-jug','Požeška · Trebevićka',-3630,4150,232,[208733691,404569368]),
  site('ada-ulaz','Ada Ciganlija',-3465,2406,338,[]),
  site('ada-jezero','Savsko jezero',-3710,2430,490,[]),
  site('ada-plaza','Plaža Ada',-4375,2420,322,[465975614,465975615,466079328]),
  site('ada-makis','Sunset 1999 · Makiška obala',-5552,3060,254,[466141570,466141571]),
  site('ada-kultura','Kulturni centar Čukarica',-3366,2951,225,[38966490]),
  site('ada-opstina','Opština Čukarica',-3505,3023,246,[404277665,404277667,404277668]),
  site('banovo-ada','Ada Mall, Radnička 9',-3284,2545,343,[485874154]),
  site('banovo-beteks','Beteks, Požeška 42a',-3352,3075,206,[404293032]),
  site('banovo-maxi','Maxi i Woby Haus, Požeška 41',-3191,3093,193,[38966481]),
  site('banovo-roda','Galerija ’73 i bioskop Roda',-3600,3996,226,[208733613,403369698]),
  site('brdo-petka','Crkva Svete Petke · Čukarička padina',-4206.8,3837.6,300,[182032525,307692694]),
  site('brdo-stankom','TC Stankom',-3872,4120,330,[403457782,403457783,403457784,403457785,403457786,403457787,1261408369,1261408371,1261408372,1261408373]),
  site('brdo-cuk','Stadion Čukarički',-3043,4112,420,[675733320,1264304271]),
  site('brdo-hipodrom','Hipodrom Beograd',-2756,2700,520,[412743357,412743358,412743359,412743360,412768195]),
  site('brdo-hipodrom-stale','Hipodrom · Štale',-2526,2710,460,[674384757,674384758]),
  site('brdo-hipodrom-sever','Hipodrom · Severna krivina',-2526,2460,420,[]),
  site('brdo-hipodrom-kas','Hipodrom · Kasačka staza',-2756,2460,420,[]),
  site('brdo-bmw','Delta Motors · Radnička 8',-3816,2905,330,[404255274]),
  site('brdo-mega','Mega Maxi · Obrenovački drum',-4072,2918,360,[51072220]),
  site('brdo-citroen','Radnička 22 i pešački most',-3949,3030,320,[168043327]),
  site('brdo-jysk','JYSK i Pešački most Stankom',-3795,4635,340,[39258384,404579867,990146845]),
  site('brdo-golf','Restoran Golf',-2548,4372,300,[403481007,466752713,829710623])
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
