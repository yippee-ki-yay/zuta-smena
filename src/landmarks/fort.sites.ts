import {site} from './runtime'

export function fortBarrier(x:number,z:number){
  return x> -1173&&x< -500&&z> -2025&&z< -1209
}

// Dedicated landscaping around the gates and scenic overlooks.
export function fortClear(x:number,z:number){
  if(x< -1001||x> -695||z< -1611||z> -1360)return false
  if(x> -992&&x< -808&&z> -1550&&z< -1374){
    if(z> -1444-1.46*(x+992)&&z< -1441+.34*(x+992)+Math.max(0,x+925))return true
  }
  return Math.hypot(x+972.43,z+1447.77)<16.32||Math.hypot(x+737.05,z+1460.39)<13.1||
    Math.hypot(x+715.6,z+1415.8)<10.4
}
export function fortGround(ctx:OffscreenCanvasRenderingContext2D,ox:number,oz:number){
  if(ox!==-1024||oz!==-1536)return
  ctx.save()
  ctx.translate(-ox,-oz)
  ctx.strokeStyle='#fff500'
  ctx.lineCap='round'
  ctx.lineJoin='round'
  // The route through Sahat and the Inner Stambol gates follows the bend
  // in the OSM footpaths instead of the default narrow park path.
  function walk(width:number,xy:number[]){
    ctx.lineWidth=width
    ctx.beginPath()
    for(let i=0;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1])
    ctx.stroke()
  }
  walk(5.95,[-766,-1486,-754,-1481,-744,-1470,-728.3,-1452.1,-725,-1437,-722,-1425,-711,-1409,-708,-1405,-674,-1364])
  walk(3.15,[-708,-1450,-722,-1450,-727,-1448,-744,-1432,-745,-1422,-766,-1407,-785,-1395,-787,-1384])
  walk(3.37,[-741,-1417,-724,-1432,-704,-1448,-669,-1475,-662,-1479,-656,-1480,-652,-1478])
  ctx.restore()
}
// Tree height and individual root lift from the 16 m DEM to the terrace.
export const fortTrees:number[][]=[
  [-924,-1460,9.7,11.54],[-924,-1515,10.2,14.19],[-910,-1517,12.8,11.88],
  [-898,-1519,9.4,10.08],[-884,-1490,8.2,6.13],[-867,-1498,7.3,4.5],
  [-847,-1480,10.5,2.03],[-873,-1434,12.7,4.3],[-869,-1418,9.7,4.26],
  [-882,-1442,9.4,5.16],[-949,-1494,9.3,17.53],[-935,-1504,6.8,15.36],
]
export const fortBoxes:number[][]=[]
// Prevent a car going off-road from passing underneath the lifted scarp.
const scarp=[[-867,-1570],[-889,-1546],[-916,-1537],[-958,-1508],[-966,-1493],
  [-968,-1478],[-967,-1469],[-978,-1462],[-986,-1444],[-999,-1436],[-987,-1420],
  [-970,-1432],[-960,-1426],[-944,-1422],[-931,-1423],[-924,-1411],[-890,-1361]]
for(let i=1;i<scarp.length;i++){
  const [x,z]=scarp[i-1],[u,v]=scarp[i]
  fortBoxes.push([(x+u)*.5,(z+v)*.5,Math.atan2(v-z,u-x),Math.hypot(u-x,v-z)+.3,1.25,23])
}
export const fortSites:ReturnType<typeof site>[]=[
  site('fort-victor','Pobednik, Zavod i Kralj kapija',-914,-1456,275,[1294683903,40719002,589975927,972579832,-10566842,966459842]),
  site('fort-wall-a','Bastion Svetog Jakova',-1060,-1880,229,[]),
  site('fort-wall-b','Dunavski bedem',-789,-1880,237,[709316511,709316512,968406478,1158276771]),
  site('fort-wall-c','Vidinski bedem',-600,-1880,218,[967856613,967856614]),
  site('fort-wall-d','Zapadno podgrađe',-1046,-1560,236,[51070077]),
  site('fort-wall-e','Bedem Gornjeg grada',-789,-1560,247,[51070078,51070079,-15698537,967666685]),
  site('fort-wall-f','Istočni bedem',-600,-1560,245,[967545134,967611514]),
  site('fort-wall-g','Savski bedem',-998,-1300,225,[]),
  site('fort-wall-h','Južni bedem',-789,-1300,246,[967666683,1289329956]),
  site('fort-wall-i','Karađorđev bedem',-600,-1300,219,[967400260]),
]
