import {site} from './runtime'
import plan from '../../scripts/landmarks/tasmajdan-plan.json'

export const tasmajdanSites:ReturnType<typeof site>[]=[
  site('tasmajdan','SRC Tašmajdan',1003.25,74.45,380,[23710165]),
  site('tasmajdan-park','Park Tašmajdan',850,90,300,[])
]
// The pool terraces are laid out along the 50 m basin.
const yaw=.7359,c=Math.cos(yaw),s=Math.sin(yaw)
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
const beds=plan.beds.map(([[a,b],[p,q]])=>({a,b,dx:p-a,dz:q-b,length:Math.hypot(p-a,q-b)}))
const fountainLength=Math.hypot(x1-x0,z1-z0)
export function tasmajdanClear(x:number,z:number){
  // The rotated pool terraces, planting beds and fountain all sit inside this block.
  if(x<720||x>1100||z< -20||z>210)return false
  const u=(x-1003.25)*c+(z-74.45)*s,v=(z-74.45)*c-(x-1003.25)*s
  if(u>-55&&u<31&&v>-61&&v<40)return true
  for(const {a,b,dx,dz,length} of beds){
    const d=((x-a)*dx+(z-b)*dz)/length,r=((z-b)*dx-(x-a)*dz)/length
    if(d>-1&&d<length+1&&Math.abs(r)<4.2)return true
  }
  return Math.hypot(x-847.9,z-54.5)<4||fountain(x,z,9)
}
function fountain(x:number,z:number,r:number){
  const l=fountainLength,d=((x-x0)*(x1-x0)+(z-z0)*(z1-z0))/l,e=((z-z0)*(x1-x0)-(x-x0)*(z1-z0))/l
  return d>-3&&d<l+3&&Math.abs(e)<r
}
// The generic basin wall would hide the star-shaped pools.
export function tasmajdanBarrier(x:number,z:number){return fountain(x,z,4)}
