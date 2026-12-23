import {site} from './runtime'

export const kalenicSites:ReturnType<typeof site>[]=[
  site('kalenic','Kalenić pijaca · Vračar',1225,1095,248,Array.from({length:24},(_,i)=>723905613+i))
]

// Align the market grid with way 39700723. The two shop rows on each
// pavement retain their existing footprint collisions. Add boxes for the
// stalls in the previously bare market yard and leave all aisles clear.
const a=Math.atan2(-70.12,92.71),c=Math.cos(a),s=Math.sin(a)
function aisle(left:number,right:number,v:number,d:number,h:number){
  const u=(left+right)*.5
  return [1225+c*u-s*v,1095+s*u+c*v,a,right-left,d,h]
}
function posts(x:number,z:number,yaw:number,r:number,size:number,h:number){
  return [-1,1].map(side=>[x+Math.cos(yaw)*side*r,z+Math.sin(yaw)*side*r,yaw,size,size,h])
}
export const kalenicBoxes:number[][]=[
  ...Array.from({length:10},(_,i)=>{
    const v=-46.5+i*6.64
    return [aisle(-30.5+.211*(v+51),-.75,v,2.55,1.18),aisle(2.75,52-.432*(v+51),v,2.55,1.18)]
  }).flat(),
  aisle(-31.2,-.75,-53.62,2.86,2.56),aisle(2.75,47.93,-53.62,2.86,2.56),
  ...posts(1265.41,1089.09,-1.808,1.613,.638,4.26),
  ...posts(1209.48,1128.65,.714,2.089,.674,4.26),
  ...posts(1252.57,1037.96,-1.808,1.218,.195,3.46),
  ...posts(1258.57,1063.23,-1.808,1.237,.195,3.46),
  // Low flower racks and the street-facing fish counter flank the rank.
  [1248.06,1017.52,-1.808,4.86,.72,1.12],
  [1251.77,1033.05,-1.808,3.59,.68,1.12]
]
export const kalenicTrees:number[][]=[]
export function kalenicClear(x:number,z:number){
  if(x<1148||x>1291||z<1005||z>1184)return false
  const u=(x-1225)*c+(z-1095)*s,v=(z-1095)*c-(x-1225)*s
  return v> -57.4&&v<97.8&&u> -50+.197*(v+55)&&u<72.4-.425*(v+55)
}
