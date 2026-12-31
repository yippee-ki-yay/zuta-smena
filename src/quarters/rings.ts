import {inRing} from '../geo'
import {inside} from '../area'

// The neighbourhoods east of the Sava and what stands in them. A share is
// the weight of a family among houses of that height, read from street
// photographs of 2022 to 2026 and the mapped floor counts. They are
// estimates, not a survey.
//
// F1 ornate front to 1914, F2 plain rental house of the twenties, F3 smooth
// modern front of the thirties to fifties, F4 rendered infill to 1980, F5
// brick slab, F6 raw concrete, F9 investor block of the nineties, F10 stone
// cladding, F11 luxury block, F12 white render, F13 one-storey street house,
// F14 garden villa, F15 self-built family house. F8, the terraces of
// Dunavski kej, is only given by address.
export type Family='F1'|'F2'|'F3'|'F4'|'F5'|'F6'|'F8'|'F9'|'F10'|'F11'|'F12'|'F13'|'F14'|'F15'
type Shares=Partial<Record<Family,number>>
export interface Quarter {
  name:string
  /** Up to this many floors, these shares. Higher houses are F6. */
  mix:[floors:number,shares:Shares][]
  ring:number[]
  /** 1 is clean, 3 the soot of Karađorđeva. */
  soot:number
  /** Families which take a stronger set of colours here. */
  bright?:boolean
  /** An estate: every apartment house from this many floors comes from one kit of parts. */
  estate?:{from:number;skins:string[];tints:number[];end:string;endTint:number}
}
const F6:Shares={F6:1}
export const quarters:Quarter[]=[
  {name:'profesorska',soot:1,ring:[1230,-860,1800,-830,1960,-700,1900,-420,1560,-380,1250,-560],
    mix:[[3,{F14:90,F13:10}],[5,{F3:45,F9:30,F4:25}],[9,{F4:70,F3:30}]]},
  {name:'donji-dorcol',soot:2,ring:[-700,-2600,1250,-2600,1000,-1560,-420,-1560,-700,-1900],
    mix:[[2,{F13:70,F14:30}],[6,{F4:60,F6:40}],[9,{F6:60,F4:25,F12:15}]]},
  {name:'dorcol',soot:2,ring:[-420,-1560,1000,-1560,900,-1150,640,-1000,-620,-1000,-620,-1400],
    mix:[[2,{F13:50,F1:45,F14:5}],[4,{F1:35,F2:25,F3:25,F9:15}],[6,{F3:45,F4:35,F2:10,F9:10}],[9,{F4:60,F3:20,F6:20}]]},
  {name:'savamala',soot:3,ring:[-900,-1000,-620,-1000,-620,-560,-250,-420,-160,-60,-160,333,-600,520,-1200,700,-1000,0],
    mix:[[2,{F1:68,F13:32}],[4,{F1:60,F2:30,F3:10}],[6,{F2:40,F3:50,F4:10}],[9,{F4:50,F6:30,F11:20}]]},
  {name:'stari-grad',soot:2,ring:[-620,-1000,640,-1000,900,-1150,990,-600,700,-200,-160,-60,-250,-420,-620,-560],
    mix:[[2,{F1:45,F13:45,F2:10}],[4,{F1:45,F2:25,F3:25,F9:5}],[6,{F3:45,F2:15,F1:15,F4:20,F10:5}],[9,{F3:35,F4:45,F6:10,F10:10}]]},
  {name:'hram',soot:1,ring:[500,1300,640,1240,860,1240,1000,1400,980,1640,860,1740,620,1740,500,1620],
    mix:[[2,{F13:55,F1:25,F14:20}],[4,{F2:25,F3:30,F1:15,F9:30}],[9,{F11:45,F4:25,F3:20,F9:10}]]},
  {name:'savski-venac',soot:2,ring:[-160,-60,700,-200,480,100,520,800,475,1700,-600,1700,-950,900,-600,520,-160,333],
    mix:[[2,{F1:45,F13:40,F14:15}],[4,{F1:30,F2:35,F3:30,F9:5}],[6,{F3:45,F2:20,F1:10,F4:20,F10:5}],[9,{F3:35,F4:45,F6:10,F10:10}]]},
  {name:'vracar',soot:1,ring:[480,100,700,-200,1423,400,1900,640,1700,1556,475,1556,520,800],
    mix:[[2,{F13:55,F1:25,F14:20}],[4,{F2:30,F3:35,F1:20,F9:15}],[6,{F3:35,F4:25,F11:20,F9:10,F2:10}],[9,{F4:45,F11:25,F3:15,F6:15}]]},
  {name:'djeram',soot:1,ring:[1900,640,3000,640,3000,2000,1700,1950,1700,1556],
    mix:[[2,{F13:85,F15:15}],[4,{F3:30,F9:70}],[6,{F9:50,F4:30,F3:20}],[9,{F4:50,F9:25,F10:25}]]},
  {name:'neimar',soot:1,ring:[475,1556,1700,1556,1700,1950,2000,2100,1700,2700,1000,2300,475,2250],
    mix:[[3,{F14:65,F13:20,F9:15}],[5,{F3:40,F4:30,F9:30}],[9,{F4:60,F9:15,F10:15,F6:10}]]},
  {name:'autokomanda',soot:2,ring:[475,2250,1000,2300,1266,2450,1266,3001,475,3001],bright:true,
    mix:[[2,{F13:70,F1:15,F14:15}],[4,{F2:30,F9:50,F4:20}],[6,{F9:45,F4:35,F12:20}],[9,{F12:50,F4:35,F10:15}]]},
  {name:'senjak',soot:1,ring:[-2700,1500,-1500,1150,-950,900,-600,1700,-1150,1900,-1400,2500,-1500,3300,-2500,3000],
    mix:[[3,{F14:90,F9:10}],[5,{F9:35,F10:35,F12:30}],[9,{F4:60,F6:40}]]},
  {name:'dedinje',soot:1,ring:[-600,1700,475,1700,475,4300,-2000,4300,-1500,3300,-1400,2500,-1150,1900],
    mix:[[3,{F14:90,F9:10}],[5,{F9:35,F10:35,F12:30}],[9,{F4:60,F6:40}]]},
  {name:'banovo-brdo',soot:1,ring:[-5000,2250,-2700,2250,-2500,3000,-2000,4200,-2000,5700,-5000,5700],bright:true,
    mix:[[2,{F15:45,F14:40,F13:15}],[4,{F9:50,F14:20,F4:30}],[6,{F9:40,F4:40,F5:20}],[9,{F4:60,F5:40}]]},
  {name:'palilula',soot:2,ring:[700,-200,990,-600,900,-1150,1000,-1560,1250,-2600,2300,-2600,2373,-400,2100,300,1900,640,1423,400],
    mix:[[1,{F13:100}],[2,{F13:50,F14:30,F1:20}],[4,{F3:40,F2:25,F9:25,F1:10}],[6,{F3:45,F4:40,F9:15}],[9,{F4:55,F5:35,F10:10}]]},
  {name:'karaburma',soot:1,ring:[2300,-2600,5200,-2600,5200,640,1900,640,2100,300,2373,-400],bright:true,
    mix:[[2,{F15:75,F13:25}],[4,{F9:45,F15:30,F4:25}],[6,{F4:60,F5:40}],[9,{F4:45,F12:30,F6:25}]]},
  // Orange parapets between pale piers, seen in a photograph of May 2021.
  {name:'medakovic-3',soot:1,ring:[3255,3800,3420,3780,4290,4080,4290,4290,3960,4290,3720,4160,3420,4260,3255,4000],bright:true,
    mix:[[2,{F15:75,F13:10,F14:15}],[4,{F9:55,F15:35,F4:10}],[6,{F9:60,F4:40}],[9,{F4:60,F5:40}]],
    estate:{from:7,skins:['brickgrid'],tints:[0xf0e4d2,0xe8dccb,0xf2dfc8],end:'brickend',endTint:0xe9dfd2}},
  // The curved rows between Ustanička and the cemetery. No photograph from the
  // street was found: beige panels with brick ends, as on the blocks beside them.
  {name:'medakovic-1',soot:1,ring:[2420,3450,2760,3420,3110,3660,3110,3960,2990,4170,2830,4100,2760,3850,2420,3560],bright:true,
    mix:[[2,{F15:70,F13:10,F14:20}],[4,{F9:55,F15:35,F4:10}],[6,{F9:55,F4:45}],[9,{F4:60,F5:40}]],
    estate:{from:6,skins:['loggia50'],tints:[0xf0e2c8,0xe9dabf,0xf3e8d4],end:'brickend',endTint:0xd9c4ae}},
  // Beige fronts and brown brick ends, May 2021.
  {name:'brace-jerkovic',soot:1,ring:[1960,4150,2620,4200,2850,4400,2990,4640,2860,4960,2380,4960,2130,4600],bright:true,
    mix:[[2,{F15:70,F13:10,F14:20}],[4,{F9:60,F4:40}],[6,{F4:60,F9:40}],[9,{F4:60,F5:40}]],
    estate:{from:5,skins:['loggia50','tv28'],tints:[0xf0e0c4,0xe9d8bb,0xf0e6d6],end:'brickend',endTint:0xc9ac94}},
  // Long pale slabs with flat roofs on both sides of Ustanička, May 2021.
  {name:'konjarnik',soot:1,ring:[3070,2850,4120,3000,4300,3110,4200,3330,3100,3090],bright:true,
    mix:[[2,{F15:70,F13:15,F14:15}],[4,{F9:55,F15:25,F4:20}],[6,{F4:70,F9:30}],[9,{F4:60,F5:40}]],
    estate:{from:5,skins:['ribbon','panel'],tints:[0xeeeae0,0xe4e1d8,0xf2f0ea],end:'panelend',endTint:0xd6d2c8}},
  {name:'vozdovac',soot:1,ring:[475,3001,1266,3001,1266,2450,1700,2700,2000,2100,1700,1950,3000,2000,5200,1000,5200,5700,475,5700],bright:true,
    mix:[[2,{F15:60,F13:30,F14:10}],[4,{F9:60,F15:25,F4:15}],[6,{F9:45,F12:30,F4:25}],[9,{F4:40,F12:35,F9:25}]]}
]
/** Everything outside the taxi zone: family houses behind fences, and a few blocks in the centres. */
const selo:Quarter={name:'selo',soot:1,ring:[],bright:true,
  mix:[[1,{F15:45,F13:35,F14:20}],[2,{F15:72,F14:18,F13:10}],[4,{F15:50,F9:35,F4:15}],[6,{F9:45,F4:55}],[9,{F4:60,F5:40}]]}
/** The surveyed neighbourhood here, also where it reaches past the taxi zone. */
export const surveyed=(x:number,z:number)=>quarters.find(q=>inRing(x,z,q.ring))
export function quarterAt(x:number,z:number){
  // The towers and quays of Beograd na vodi are a project of their own.
  if(x> -1400&&x< -300&&z>0&&z<1200&&z< -x*1.35-170)return
  return surveyed(x,z)??(inside(x,z)?undefined:selo)
}
export function shares(q:Quarter,floors:number):Shares{
  return q.mix.find(([n])=>floors<=n)?.[1]??F6
}
