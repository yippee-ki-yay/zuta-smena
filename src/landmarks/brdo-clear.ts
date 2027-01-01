// Sports grounds and gardens on Banovo brdo that stay free of planted trees.
type Ring=[number,number][]
const inside=(x:number,z:number,p:Ring)=>{
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
// Pitches, stands and the training ground of FK Čukarički.
const stadium:Ring=[[-3140,4003],[-3046,3950],[-3003,4006],[-3020,4036],[-3001,4071],[-2956,4182],[-3057,4225],[-3077,4192],[-3101,4184],[-3112,4150],[-3092,4142],[-3104,4110],[-3090,4067],[-3108,4062]]
// The gallop track, its infield and the lawn below the grandstand.
const racecourse:Ring=[[-2405,2659],[-2402,2740],[-2420,2783],[-2462,2816],[-2503,2829],[-2553,2820],[-2700,2752],[-2756,2734],[-2812,2752],[-2869,2716],[-2866,2664],[-2880,2600],[-2869,2548],[-2846,2517],[-2684,2376],[-2646,2348],[-2590,2331],[-2527,2337],[-2475,2366],[-2437,2412],[-2420,2462]]
// The garden behind Restoran Golf.
const garden:Ring=[[-2551,4353],[-2541,4358],[-2527,4351],[-2508,4362],[-2531,4374],[-2540,4378]]
export function brdoClear(x:number,z:number){
  if(x< -3141||x> -2401||z<2330||z>4400||(z>2830&&z<3949))return false
  return z<2830?inside(x,z,racecourse):x< -2900?inside(x,z,stadium):inside(x,z,garden)
}
