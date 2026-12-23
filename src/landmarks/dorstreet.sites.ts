import {site} from './runtime'

export const dorstreetSites:ReturnType<typeof site>[]=[
  site('dorstreet-kapetan','Kapetan Mišina · Cara Dušana 41 i 43',198,-1377,176,[396325050,396325056]),
  site('dorstreet-dunav','Parno kupatilo Dunav · Cara Dušana 45–45b',237,-1346,208,[396325060,396325061,1223198887]),
  site('dorstreet-pub','Cara Dušana 47–49a · Pub 49',264,-1324,164,
    [396325062,396325063,1226806611,1223198888,1226806613]),
  site('dorstreet-medi','MediGroup Dorćol · Cara Dušana 58–60',184,-1316,199,[393057193,1279739583,393057207]),
  site('dorstreet-union','Univerzitet Union Nikola Tesla · Cara Dušana 62–66',223,-1284,183,
    [473148380,393057209,393057208]),
]

const a=.645,c=Math.cos(a),s=Math.sin(a)
export const dorstreetTrees:number[][]=[
  [-159.7,-13.1,8.3],[-131.4,-13.3,8.4],[-107.6,-12.8,9.6],[-94.1,-12.9,11.9],
  [-82.6,-12.7,12.1],[-70.9,-12.7,10.7],[-58.9,-12.7,10.2],[-48.4,-12.6,9.3],
  [-134.3,9.61,10.7],[-120.8,9.8,8.2],[-99.7,9.9,9.5],[-88.7,10.1,11.1],
  [-68,10.34,9.6],[-54.2,10.63,9.1],
].map(([u,v,h])=>[291.5+c*u-s*v,-1269.2+s*u+c*v,h,0])

export const dorstreetBoxes:number[][]=[
  [214.1,-1349.55,Math.atan2(7.5,9.8),Math.hypot(7.5,9.8),.38,2.56],
  [234.57,-1358.31,a,3.082,3.09,19.45],
]
