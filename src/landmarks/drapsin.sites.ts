import {site} from './runtime'

export const drapsinSites:ReturnType<typeof site>[]=[
  site('drapsin-san','San Marina · Господар Јованова 20',-150,-1368,174,[392368463,392368462]),
  site('drapsin-student','Дом ученика Петар Драпшин',-121,-1398,188,[392361386]),
  site('drapsin-apoteka','Апотека Београд · Краља Петра 85',-102,-1426,183,[392361385,1285371769]),
  site('drapsin-berba','Нолит и винотека Berba · Господар Јованова 27',-94,-1374,177,[392651919,392651918]),
  site('drapsin-premium','Краља Петра 76 и 78 · Страхињића Бана 31',-55,-1416,181,[392651917,392653661]),
  site('drapsin-gray','Dorian Gray · King Petar · Страхињића Бана',-60,-1462,185,[280058656]),
]

const t=.60374933,c=Math.cos(t),s=Math.sin(t)
const cx=-74.681,cz=-1446.156
const paved=[
  [-119.242,-1385.708],[-109.275,-1396.032],[-99.729,-1406.756],
  [-89.405,-1416.743],[-79.438,-1427.067],[-62.781,-1444.772],
]
export function drapsinClear(x:number,z:number){
  if(x< -120||x> -62||z< -1454||z> -1385)return false
  for(const [u,v] of paved)if(Math.abs(x-u)<.025&&Math.abs(z-v)<.025)return true
  return Math.abs((x-cx)*c+(z-cz)*s)<5.82&&Math.abs((z-cz)*c-(x-cx)*s)<2.67
}

export const drapsinTrees:number[][]=[
  [-80.058,-1446.023,12.432,0],[-72.79,-1440.868,11.818,0],
]
export const drapsinBoxes:number[][]=[
  [cx,cz,t,11.604,5.265,2.946],
]
