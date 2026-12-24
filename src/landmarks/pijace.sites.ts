import {site} from './runtime'
import plan from '../../scripts/landmarks/pijace.json'

const djeram=Array.from({length:29},(_,i)=>762869542+i).filter(id=>id!==762869569)
export const pijaceSites:ReturnType<typeof site>[]=[
  site('bajloni','Pijaca Skadarlija',580,-985,330,[303549953,168089366]),
  site('djeram','Pijaca Smederevski đeram',2142,975,330,djeram)
]
// The models use the same rows, so the counters stop a car where they are drawn.
const row=([x,z,length,yaw]:number[])=>[x,z,yaw,length,3.4,2.4]
const shops=([x,z,u,v,depth]:number[])=>{
  const l=Math.hypot(u-x,v-z)
  return [(x+u)/2+(v-z)/l*depth/2,(z+v)/2-(u-x)/l*depth/2,Math.atan2(v-z,u-x),l,depth,3.6]
}
export const pijaceBoxes:number[][]=[
  ...plan.bajloni.shops.map(shops),...plan.bajloni.stands.map(row),...plan.djeram.stands.map(row),
  [506.5,-984.5,.39,3.4,3.4,4.6]
]
const inside=(ring:number[][],x:number,z:number)=>{
  let hit=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j]
    if(b>z!==d>z&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
const yards=[
  [[532,-1004],[549,-964.5],[567,-945.5],[599.8,-907],[640,-922],[638,-985],[634,-996],[617.2,-1059.2]],
  [[2094,1002],[2153,1035],[2190,971],[2136,940]]
]
export function pijaceClear(x:number,z:number){
  return yards.some(ring=>inside(ring,x,z))||(x-506.5)**2+(z+984.5)**2<4.2**2
}
