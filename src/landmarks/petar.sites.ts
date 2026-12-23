import {site} from './runtime'

export const petarSites:ReturnType<typeof site>[]=[
  site('petar-zmaj','Змаја од Ноћаја 4 и 6',-357,-1284,174,[38575541,38575542]),
  site('petar-hamel','Краља Петра 65–69 · Hamel',-258,-1255,171,[392648760,1225284706,392648758]),
  site('petar-museum','Јеврејски историјски музеј · Smokvica',-223,-1290,196,[392648756,392648754]),
  site('petar-sava','Кућа Михаила Ђурића · Парфимерија Сава',-179,-1341,201,[392837806,392368464]),
  site('petar-royal','Royal Inn · Змаја од Ноћаја',-227,-1231,188,[149265125,149265121,38719253]),
  site('petar-ovca','Црна овца · Краља Петра 58–64',-204,-1268,175,[38719254,149265119,392848434]),
  site('petar-suvo','Сувобор · D59B · Господар Јевремова',-156,-1312,171,[1391396486,392651895]),
]

// Clear only seven procedural tree samples where photographed paved bays
// are open. The real trees down Jevremova and in the courtyard remain.
const paved=[
  [-238.712,-1244.610],[-230.957,-1253.918],[-222.031,-1262.114],
  [-185.689,-1316.297],[-177.522,-1324.616],[-169.571,-1333.140],[-175.734,-1311.618],
]
export function petarClear(x:number,z:number){
  if(x< -239||x> -169||z< -1334||z> -1244)return false
  for(const [u,v] of paved)if(Math.abs(x-u)<.025&&Math.abs(z-v)<.025)return true
  return false
}

const a=-.8114,c=Math.cos(a),s=Math.sin(a)
export const petarTrees:number[][]=[
  [-20.631,-11.483,6.611],[-21.114,-18.372,7.893],
  [12.264,-12.737,9.818],[10.754,-21.018,11.172],
].map(([u,v,h])=>[-194.6+c*u-s*v,-1299.1+s*u+c*v,h,0])

// Narrow planted dining strip on the Kralja Petra side of #15.
export const petarBoxes:number[][]=[
  [-171.502,-1311.809,2.326617,5.031,1.778,1.018],
]
