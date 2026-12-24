import {site} from './runtime'

export const tehnickiSites:ReturnType<typeof site>[]=[
  site('metropol','Hotel Metropol Palace',1080,355,420,[-10572941,743821435]),
  site('tehnicki','Zgrada Tehničkog fakulteta',1278,486,400,[-9491979]),
  site('vuk','Spomenik Vuku Karadžiću',1395,570,300,[])
]
export const tehnickiBoxes:number[][]=[
  // Terrace of the Vuk monument, its plinth, Tesla's plinth and Metropol's flower bed.
  [1396.4,568.6,.863,17.2,7.6,1],[1396.1,568.8,.863,4.7,4.4,7],
  [1247.3,489.2,.309,2.5,2.5,4],[1061,374,.55,3,3,.6]
]
export function tehnickiClear(x:number,z:number){
  if(Math.hypot(x-1394,z-571)<11)return true
  // Metropol's canopy and forecourt, then the steps of the faculty.
  const u=(x-1049.9)*.854+(z-348.1)*.521,v=(z-348.1)*.854-(x-1049.9)*.521
  if(u>0&&u<52&&v>-1&&v<17)return true
  const a=(x-1251.5)*.853+(z-491.9)*.522,b=(z-491.9)*.853-(x-1251.5)*.522
  return a>-10&&a<38&&b>-9&&b<5
}
