import {site} from './runtime'
import type {Kind} from '../city-trees/species'

// Historic buildings of the old town. Notes and sources are in
// scripts/landmarks/old-town.md.
export const oldTownSites:ReturnType<typeof site>[]=[
  site('old-sabor','Saborna crkva',-633.6,-883.1,320,[37052159]),
  site('old-patrijarsija','Patrijaršija',-650,-862,280,[-16667046]),
  site('old-geozavod','Geozavod',-660,-362,300,[263728587]),
  site('old-pravda','Palata pravde',-455,562,320,[389515225]),
  site('old-nevski','Crkva Svetog Aleksandra Nevskog',478,-1160,300,[288647306,537262572]),
  site('old-vaznesenje','Vaznesenjska crkva',114,233,300,[246109612,951701721,246109694]),
  site('old-bajrakli','Bajrakli džamija',-211,-1341,260,[392368105]),
  site('old-biblioteka','Univerzitetska biblioteka „Svetozar Marković“',1165,430,300,[116808347]),
  site('old-francuska','Ambasada Francuske',-632,-985,320,[38539681]),
  site('old-muzej25','Muzej 25. maj',-622,2462,340,[32809082,146656819]),
  site('old-topcider','Topčider',-1332,3236,320,[288912955,392135058]),
  site('old-stanica','Železnička stanica Topčider',-1841,3677.6,260,[1071091477])
]

type P=[x:number,z:number]
const inside=(p:P[],x:number,z:number)=>{
  let hit=false
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const [a,b]=p[i],[c,d]=p[j]
    if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
// Yards that carry their own planting: no random trees, bins or walkers.
const yards:P[][]=[
  [[-656.8,-897],[-618.3,-859],[-577.8,-898.2],[-606,-921]],
  // Planted recesses beside the entrance of the Patriarchate.
  [[-642.4,-849.5],[-638.6,-853.1],[-646.2,-861.1],[-649.9,-857.5]],[[-656.0,-863.9],[-652.2,-867.5],[-659.6,-875.3],[-663.3,-871.7]],
  // Stairs of the 25 May Museum and the fountain in its basin.
  [[-608.6,2441.3],[-633.2,2422.6],[-610.5,2392.6],[-588,2409.6]],[[-594,2383],[-586,2383],[-586,2393],[-594,2393]]
]
export const oldTownClear=(x:number,z:number)=>x>-1900&&x<1230&&yards.some(p=>inside(p,x,z))

// Pavements without street trees, so that the fronts show as in photographs.
const views:P[][]=[
  [[-662,-890],[-618,-843],[-568,-893],[-581,-906],[-618,-868],[-652,-900]],
  // Both street fronts of the Patriarchate.
  [[-631,-838],[-625,-846],[-670,-893],[-677,-886]],[[-631,-847],[-624,-841],[-656,-811],[-662,-818]],
  // The great arch of the Geozavod and its long side.
  [[-666,-331],[-648,-318],[-610,-358],[-624,-392],[-650,-388]],
  // Before the front of Saint Alexander Nevsky.
  [[466,-1170],[467,-1148],[452,-1132],[430,-1158],[448,-1176]],
  // Front and bell tower of the Vaznesenjska church.
  [[95,216],[126,244],[111,264],[85.5,242],[82,236]],
  // Bajrakli mosque from Gospodar Jevremova.
  [[-228,-1347],[-210,-1326],[-206,-1314],[-246,-1343],[-244,-1351]],
  // The portico of the University Library.
  [[1148,440],[1168,452],[1160,470],[1138,458]],
  // The French Embassy above Pariska.
  [[-616,-1015],[-661,-973],[-668,-980],[-622,-1024]],
  // The slope between the 25 May Museum and its basin.
  [[-598,2451],[-646,2415],[-603,2359],[-556,2396]],
  // The court of the Topčider residence, the church front and the station.
  [[-1392.4,3290],[-1408.1,3279.3],[-1416,3288],[-1399,3301]],[[-1289,3194],[-1288,3208],[-1304,3209],[-1305,3194]],
  [[-1835.3,3687.2],[-1836.4,3669.2],[-1829,3661.5],[-1808.5,3661.5],[-1808,3679],[-1815.8,3687]]
]
export const oldTownView=(x:number,z:number)=>x>-1900&&x<1230&&views.some(p=>inside(p,x,z))

/** Trees that photographs show, in the models' yards: x, z, height. */
export const oldTownTrees:[number,number,number][]=[
  [-619.6,-872.1,9.5],[-609.9,-878.6,8.5],[-606.6,-888.6,9],[-598,-892.6,8.5],[-590.8,-893.8,9.5],[-592.6,-901.6,8.5]
]
/** Conifers and shaped trees of the same yards: x, z, species, height. */
export const oldTownPlants:[x:number,z:number,kind:Kind,h:number][]=[
  // Thujas left of the Nevsky church front, shrubs on its lawn.
  [460.4,-1168.6,'cone',4.2],[459.2,-1170.6,'cone',3.6],
  // Conifers by the bell tower of the Vaznesenjska church.
  [105.6,226.4,'spruce',9],[109.4,222.6,'upright',12],
  // The two yews beside the cathedral door.
  [-640.7,-884.3,'cone',7],[-631.8,-874.9,'cone',7],
  [-642.5,-853.4,'cone',5],[-646.1,-856.6,'cone',4],[-656.4,-867.6,'cone',4],[-659.3,-871.2,'cone',5],
  // Spruce at the corner of Topčider station.
  [-1833.8,3693.4,'spruce',12]
]
/** Shrubs beside the stairs of the 25 May Museum: x, z, width, height, dark red or not. */
export const oldTownBushes:[x:number,z:number,w:number,h:number,red:number][]=[
  [-588.1,2425.1,3.6,1.1,0],[-583.1,2425.2,3.6,1.1,0],[-588.8,2419.5,3.6,1.1,0],[-582.3,2430.8,3.6,1.1,0],[-576.7,2430.0,3.6,1.1,0],
  [-584.6,2419.0,3.6,1.1,0],[-623.0,2398.4,3.6,1.1,0],[-624.4,2393.6,3.6,1.1,0],[-617.4,2397.6,3.6,1.1,0],[-630.8,2393.7,3.6,1.1,0],
  [-630.7,2388.7,3.6,1.1,0],[-618.0,2393.4,3.6,1.1,0],[-601.3,2427.6,2.1,1.7,1],[-596.3,2427.6,2.1,1.7,1],[-592.0,2433.5,2.1,1.7,1],
  [-622.0,2411.8,2.1,1.7,1],[-623.9,2407.8,2.1,1.7,1],[-629.9,2405.7,2.1,1.7,1],[-632.0,2400.3,2.1,1.7,1]
]

// Walls and railings that stop a car: x, z, heading, length, depth, height.
const wall=(...p:P[])=>p.slice(1).map(([x,z],i)=>{
  const [u,v]=p[i]
  return [(x+u)/2,(z+v)/2,Math.atan2(z-v,x-u),Math.hypot(x-u,z-v),.6,2.3]
})
/** Solid thing placed in the frame of a front: x along it, z out of it. */
const front=([ox,oz]:P,[px,pz]:P)=>{
  const l=Math.hypot(px-ox,pz-oz),c=(px-ox)/l,s=(pz-oz)/l
  return (x:number,z:number,length:number,depth:number,height=1.1)=>[ox+c*x-s*z,oz+s*x+c*z,Math.atan2(s,c),length,depth,height]
}
const zadruga=front([-656.59,-335.95],[-636.43,-363.66]),gate=front([-636.43,-363.66],[-642.16,-379.52])
const library=front([1153.36,439.82],[1165.04,446.79])
const court=front([-428.11,503.03],[-456.98,551.07])
export const oldTownBoxes:number[][]=[
  // Planters of the Geozavod; hedge, name slab and flagpoles of the Palace of Justice.
  ...[3,8,13,18,23,28].map(x=>zadruga(x,3.1,1.35,1.35)),gate(4.2,1.7,1.1,1.1),gate(12.7,1.7,1.1,1.1),
  [-590.3,2387.9,0,6.4,6.4,2],
  library(-10.6,3.4,26,.5,1.6),library(24.2,3.4,26,.5,1.6),library(2.2,3.4,1.5,1.5,3.4),library(11.4,3.4,1.5,1.5,3.4),
  court(42.5,11.5,17,2.2,1.6),court(31.6,11,1.9,.4,4),court(57.2,5.6,4.4,.3,8),court(56.2,16,9,9,.9),
  ...wall([-647.5,-886],[-655.7,-896.3]),...wall([-636.8,-874.6],[-630.2,-867.5],[-622.7,-859.97],[-618.2,-859.8],[-604.2,-873.9]),
  ...wall([-600.4,-877.7],[-578.7,-898.1]),
  ...wall([94.1,238.01],[106.4,247.6]),...wall([110.1,250.7],[119.26,258.79],[154.55,289.05]),
  ...wall([486.9,-1204.6],[456.68,-1175.73],[454.79,-1172.15],[454.14,-1169.17],[454.11,-1162.3]),
  ...wall([454.86,-1155.9],[454.9,-1152.54],[458.79,-1146.58],[477.34,-1116.86],[482.41,-1115.82],[532.21,-1159.26])
]
