import {adaClear} from './landmarks/ada-clear'
import {dedinjeClear} from './landmarks/dedinje-clear'
import {banjicaClear} from './landmarks/banjica-clear'
import {rakovicaClear} from './landmarks/rakovica-clear'
import {brdoClear} from './landmarks/brdo-clear'
import {vozdovacStreetClear} from './landmarks/vozdovac-clear'

export function sivBasin(x:number,z:number){
  const a=x+2651.8,b=z+996.6
  return Math.abs(.853*a+.522*b)<16.8&&Math.abs(.853*b-.522*a)<35.4
}
// Keep mapped ornamental beds, lamps and pools clear of inferred vegetation.
export function flowerGarden(x:number,z:number){
  const a=x-233.7,b=z+36.7,u=.93*a-.367*b,v=.367*a+.93*b
  return u>-28&&u<33&&Math.abs(v)<23
}
export function stationPlaza(x:number,z:number){
  const a=x+331.37,b=z-173.43
  const u=.499*a-.8666*b,v=.8666*a+.499*b
  return v> -8&&v<75&&(u-5.7)**2+(v-7)**2<74**2
}
export function clearGarden(x:number,z:number){
  // Leave the Pionir steps and the paved apron facing the tram tracks open.
  if(x> -3544&&x< -3519&&z>3516&&z<3536&&Math.abs(.54*(x+3529)-.84*(z-3527))<10)return true
  if(dedinjeClear(x,z)||adaClear(x,z)||banjicaClear(x,z)||rakovicaClear(x,z)||brdoClear(x,z)||vozdovacStreetClear(x,z))return true
  if((x-429.67)**2+(z-15.11)**2<9||(x-455.8)**2+(z+11.1)**2<9)return true
  if(sivBasin(x,z)||stationPlaza(x,z)||(x-533.6)**2+(z-13.1)**2<10.5**2||plazaBeds(x,z)||flowerGarden(x,z)||(Math.abs(.928*(x-262.57)-.372*(z-35.7))<23&&Math.abs(.372*(x-262.57)+.928*(z-35.7))<4.3)||(x-384.5)**2+(z+40.6)**2<6**2)return true
  const a=x-292.94,b=z+135.05,u=.89*a-.45*b,v=.45*a+.89*b
  return Math.abs(u)<43&&Math.abs(v)<10
}
export function plazaBeds(x:number,z:number) {
  const a=x-261.13,b=z+263.08,u=.739*a+.674*b,v=.739*b-.674*a
  return Math.max(0,Math.abs(u)-26.45)**2+v*v<4.05**2||(x-230.47)**2+(z+300.28)**2<3.6**2
}
