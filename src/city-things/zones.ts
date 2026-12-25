import {inRing} from '../geo'
import {centre} from './ground'

/** Parking zone as it is printed on the plate under the blue P. */
export interface Zone {name:string;color:string;sms:string}
// The borders are drawn by hand after the change of July 2025: violet in the
// middle, red round it, white by the river and green on Vračar.
const violet:Zone={name:'ЗОНА A',color:'#6e57b1',sms:'SMS 9110'},red:Zone={name:'ЗОНА 1',color:'#c63936',sms:'SMS 9111'}
const yellow:Zone={name:'ЗОНА 2',color:'#e0aa1f',sms:'SMS 9112'},green:Zone={name:'ЗОНА 3',color:'#1f7a4d',sms:'SMS 9113'}
const white:Zone={name:'ЗОНА 2',color:'#f2f2ee',sms:'SMS 9112'}
const core=[-800,-1230,-420,-1420,-40,-1500,300,-1080,430,-640,560,-420,520,-40,120,240,-160,60,-330,-300,-640,-420]
const river=[-420,-1500,-40,-1560,330,-1330,560,-1060,1300,-1300,1200,-2200,-500,-2200]
export function zoneAt(x:number,z:number):Zone{
  if(inRing(x,z,core))return violet
  if(inRing(x,z,river))return white
  if(inRing(x,z,centre))return red
  return z>1000&&x>150&&x<1500?green:yellow
}
