import {site} from './runtime'

export const dusanSites:ReturnType<typeof site>[]=[
  site('dusan-greenet','Cara Dušana 68–70 · Greenet i Bookastore',276,-1251,182,[393057206,393061422]),
  site('dusan-zitarski','Cara Dušana 72–74 · Žitarski dom, Dobračina 43',318,-1214,205,[393061423,393061424,393061425]),
  site('dusan-galerija','Cara Dušana 51 · Galerija podova',289,-1306,169,[396325064]),
  site('dusan-planet','Cara Dušana 55–59a · Kneginje Ljubice 32',343,-1263,185,
    [396325087,396325091,396325092,396325088,396325089,396325090]),
  site('dusan-banke','Dobračina 50 · Cara Dušana 78–82',365,-1182,176,[393061432,393061433,393061434]),
]

// Same street datum as the granite slabs. Leave the two mapped stop
// shelters and the Dogovor kiosk on the block's original OSM fixtures.
const angle=.645,c=Math.cos(angle),s=Math.sin(angle)
export const dusanTrees:number[][]=[
  [-32,11,8.6],[-20.6,10.9,9.8],[12.3,11.4,8.9],[24.4,11.6,9.7],
  [36.7,11.6,11.9],[54.3,11.9,8.3],[67.3,12.1,11.3],
  [91.2,12.1,10.8],[104.7,12.3,10.3],[119.8,12.6,8.2],[134.8,12.8,9.7],
  [-38.7,-13.5,9.5],[-21.2,-13.3,10.1],[17.3,-12.4,7.3],
  [49.2,-12.4,8.1],[66.7,-12.6,10.1],[76.8,-12.3,8.4],
].map(([u,v,h])=>[291.5+u*c-v*s,-1269.2+u*s+v*c,h,0])

const yaw=Math.atan2(-9.4,7.8)
export const dusanBoxes:number[][]=[-3.91,-1.94,.17,2.27].map(x=>[
  266.7+x*Math.cos(yaw)-1.905*Math.sin(yaw),
  -1259.8+x*Math.sin(yaw)+1.905*Math.cos(yaw),yaw,1.798,.728,.879,
])
