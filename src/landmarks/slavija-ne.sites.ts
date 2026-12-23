import {site} from './runtime'

// Keep the generated roadside fixtures out of the surveyed park, its
// two shelters and the kiosk on the Kralja Milana side.
export function slavijaNeClear(x:number,z:number) {
  if(x<486||x>625||z<613||z>766)return false
  const along=x+.872*z
  return along>1113.5&&along<1189.9&&x>216.1+.382*z&&x-z< -18
}

// Planting positions are matched to paths and sight lines in the park views.
// Terrain-relative heights leave the two playgrounds and memorial visible.
export const slavijaNeTrees:number[][]=[
  [492.18,709.3,7.36],[497.48,710.43,7.12],[501.93,713.2,7.75],
  [500.71,722.72,8.24],[504.67,730.17,7.34],[506.21,743.71,6.51],
  [508.63,711.37,7.61],[516.41,699.96,8.52],[523.15,695.81,9.56],
  [528.54,687.41,10.14],[532.22,683.54,8.37],[534.44,678.19,8.36],
  [545.03,667.53,9.41],[548.02,660.36,9.96],[556.59,650.55,9.13],
  [566.67,640.21,12.74],[581.62,628.07,8.84],[599.76,632.43,8.66],
  [609.34,645.16,7.96],[606.78,657.86,8.18],[598.1,670.45,7.46],
  [584.43,683.29,7.24],[566.12,700.45,6.54],[556.11,709.43,6.36],
  [542.21,735.87,5.61],[531.62,742.63,5.88],[515.63,735.37,5.72],
  [543.61,698.04,6.01],[552.57,688.24,6.41],[563.15,676.46,6.19],
  [577.76,654.72,8.11]
].map(([x,z,h])=>[x,z,h,.01])

const street=68.46*Math.PI/180
export const slavijaNeBoxes:number[][]=[
  [497.78,718.16,street,3.77,2.08,2.71],
  [495.16,724.543,street,5.12,1.23,2.51],
  [499.417,735.184,street,5.12,1.23,2.51],
  [490.36,713.094,street,3.26,.84,.73],
  [511.876,747.84,street,.65,.49,1.52],
  [514.741,750.572,-.155,1.05,.76,4.86],
  [542.18,716.67,1.153,1.13,1.12,1.38],
  [519.193,708.302,-.966,4.53,2.26,2.76],
  [538.342,706.758,.713,3.73,.87,2],
  [531.08,721.13,0,.34,.34,3.9],
  [595.627,647.456,.791,4.54,2.32,2.76],
  [591.74,652.32,-1.412,3.62,.87,2],
]
export const slavijaNeSites:ReturnType<typeof site>[] = [
  site('slavija-ne-hilton','Hilton Beograd',481,622,287,[393233957]),
  site('slavija-ne-corner','Kralja Milana 43 i Kralja Milutina 35',496,688,228,[393700783,1358385228,393700785]),
  site('slavija-ne-sojat','Kuća Josifa Šojata i Kralja Milutina',517,666,189,[393700786,393700787,393700788,393700789]),
  site('slavija-ne-lab','Državna hemijska laboratorija',561,619,151,[393700790,425445294]),
  site('slavija-ne-park','Park Dušana Jovanovića',558,684,237,[]),
]
