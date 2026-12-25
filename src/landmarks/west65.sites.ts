import {site,type Landmark} from './runtime'

// West 65 in Blok 65: the tower, the mall at its foot and the avenue of
// apartment buildings behind them. Sources in scripts/landmarks/west65.md.
export const west65Sites:Landmark[]=[
  site('west65-tower','Kula West 65',-4593.914,-312.285,330,[715451454]),
  site('west65-mall','West 65 Mall',-4630.99,-254.684,190,[749158778]),
  site('west65-avenija','West 65 Avenija',-4664.539,-342.814,210,
    [484395172,517434942,517434943,517434944,517434945,517434946,517434947,517434948,532088515,532708572,667301476]),
]

const uc=Math.cos(.564614),us=Math.sin(.564614)
/** The paved forecourt and garden court carry their own planting. The rows
 *  along the three streets outside stay with the city. */
export function west65Clear(x:number,z:number){
  x+=4621.68;z+=313.3
  const u=uc*x+us*z,v=us*x-uc*z
  return u>-119&&u<65.5&&v>-112&&v<33
}
const spot=(u:number,v:number):[number,number]=>[uc*u+us*v-4621.68,us*u-uc*v-313.3]
/** Small trees in the beds of the garden court: x, z, height. */
export const west65Trees:[number,number,number][]=([
  [-29.8,-44.8,5.7],[-24.6,-38.6,6.0],[-14.9,-44.7,5.7],[-14.8,-37.8,6.4],[-21.7,-20.0,5.3],[-28.3,-19.8,6.0],[-37.0,-36.2,5.7],[-37.0,-32.2,6.0],
  [-36.3,-25.6,6.4],[-36.3,-21.6,5.0],[-28.5,-13.3,5.3],[-22.5,-13.3,5.7],[-14.6,-18.9,6.0],[-14.6,-13.4,6.4],[-14.6,-28.0,6.0],[-36.7,-13.5,5.0],
  [-41.1,-43.6,6.4],[-36.4,-43.6,5.0],[-17.2,-0.9,6.4],[-29.4,-0.8,6.0],[-23.9,-0.8,6.4],[-43.5,-0.9,5.0],[-38.0,-0.9,5.3],[-59.9,-0.7,5.7],
  [-54.4,-0.7,6.0]
] as const).map(([u,v,h])=>[...spot(u,v),h+1.2])
/** Posts that stop a car: forecourt lamps and the tower's door canopy. */
export const west65Boxes:number[][]=[...Array.from({length:7},(_,i)=>[55.4,-101+i*13.6]),[48,12.6],[48,24.4]].map(([u,v])=>[...spot(u,v),0,.3,.3,5])
