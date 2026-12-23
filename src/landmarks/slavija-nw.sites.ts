import {site} from './runtime'

// The elevated terrace and flower bed use the built plaza's Kralja Milutina axis.
const yaw=-48.5*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw)
export function slavijaNwClear(x:number,z:number) {
  const u=(x-418.11)*c+(z-787.48)*s, v=(z-787.48)*c-(x-418.11)*s
  if(u< -1.1||u>80)return false
  if(u>33.7&&v<0)return v> -10.4
  return v>=-.48&&v<(u<1.2?23.8:u<3.4?34.7:u<59?41.78:1.2+(79.5-u)*2.06)
}

// Surveyed saplings stand on the stone terrace. The height offset is the
// same graded wedge used by the .lm mesh above the local pavement datum.
export const slavijaNwTrees=[
  [17.67,23.76],[17.52,14.98],[11.49,31],[23.85,25.9],[25.95,11.74],[34.63,1.22],[59.44,5.32],[48.23,11.41]
].map(([u,v],i)=>[418.11+c*u-s*v,787.48+s*u+c*v,6.16+(i*7%11)*.16,.059+2.56*Math.max(0,1-u/77-v/35.28)])
export const slavijaNwBoxes:number[][]=[]
function box(u:number,v:number,w:number,d:number,h:number,a=0){
  slavijaNwBoxes.push([418.11+c*u-s*v,787.48+s*u+c*v,yaw+a,w,d,h])
}
// Shallow, overlapping bands follow the terrace's triangular edges. Clear the
// entrance road underneath as it approaches the parking ramp from the west.
box(16.8,11.97,33.2,23.33,2.22)
box(25.7,27.13,44.7,8.33,1.13)
box(37.87,35.23,37.4,7.95,.58)
box(48.1,12.08,29.05,21.81,1.14)
box(65.33,7.95,7.23,12.9,.88)
box(65.08,18.95,7.15,36.7,.71,.44)
box(40.31,-5.42,8.36,6.57,.56)
box(23.82,32.01,1.6,1.69,2.99)
box(41,43.61,13.03,1.42,1.98)
export const slavijaNwSites:ReturnType<typeof site>[] =[
  site("slavija-nw-plaza", "Plato Dimitrija Tucovića",451,772,188,[907660540]),
  site('slavija-nw-bank','Narodna banka Srbije',375,718,251,[393651889]),
  site('slavija-nw-kings','King’s Circle Residences',429,656,249,[1416945536]),
  site('slavija-nw-court','Rezidencije uz Manjež',390,649,181,[1487668008]),
]
