import {site} from './runtime'
import plan from '../../scripts/landmarks/tasmajdan-plan.json'

export const tasmajdanSites:ReturnType<typeof site>[]=[
  site('tasmajdan','SRC Tašmajdan',1003.25,74.45,380,[23710165]),
  site('tasmajdan-park','Park Tašmajdan',850,90,300,[])
]
// The pool terraces are laid out along the 50 m basin.
const yaw=.7359,c=Math.cos(yaw),s=Math.sin(yaw)
const local=(x:number,z:number)=>[(x-1003.25)*c+(z-74.45)*s,(z-74.45)*c-(x-1003.25)*s]
const wall=([x,z]:number[],[u,v]:number[])=>{
  const a=(x+u)/2,b=(z+v)/2
  return [1003.25+a*c-b*s,74.45+a*s+b*c,yaw+Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),.7,4.4]
}
const edge=[[29,31],[-26,31],[-26,27.5],[-52,27.5],[-52,-8],[-34,-17],[-36.5,-37],[0,-59],[33.5,-50]]
const [x0,z0,x1,z1]=plan.fountain
export const tasmajdanBoxes:number[][]=[
  ...edge.slice(1).map((p,i)=>wall(edge[i],p)),
  [(x0+x1)/2,(z0+z1)/2,Math.atan2(z1-z0,x1-x0),27.4,6.6,1],
  [847.9,54.5,-.9,3.6,1.9,3]
]
export function tasmajdanClear(x:number,z:number){
  const [u,v]=local(x,z)
  if(u>-55&&u<31&&v>-61&&v<40)return true
  return plan.beds.some(([[a,b],[p,q]])=>{
    const l=Math.hypot(p-a,q-b),d=((x-a)*(p-a)+(z-b)*(q-b))/l,r=((z-b)*(p-a)-(x-a)*(q-b))/l
    return d>-1&&d<l+1&&Math.abs(r)<4.2
  })||Math.hypot(x-847.9,z-54.5)<4||fountain(x,z,9)
}
function fountain(x:number,z:number,r:number){
  const l=Math.hypot(x1-x0,z1-z0),d=((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/l,e=((z-z0)*(x1-x0)-(x-x0)*(z1-z0))/l
  return d>-3&&d<l+3&&Math.abs(e)<r
}
// The generic basin wall would hide the star-shaped pools.
export function tasmajdanBarrier(x:number,z:number){return fountain(x,z,4)}
