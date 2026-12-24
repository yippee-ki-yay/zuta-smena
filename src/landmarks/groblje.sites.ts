import {site} from './runtime'

export const grobljeSites:ReturnType<typeof site>[]=[
  site('groblje','Novo groblje · Ruzveltova',1995,20,330,[792613413,187819712,187819690,792613410,1037966926])
]

type Point=[number,number]
const run:Point[]=[[2009.5,5.9],[1950,58.7],[1916.8,88.2],[1903,100.7],[1888.8,113.7],[1866.5,134.2]]
const panel=([x,z]:Point,[u,v]:Point,depth:number,height:number)=>
  [(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),depth,height]
export const grobljeBoxes:number[][]=run.slice(1).map((p,i)=>panel(run[i],p,i?.75:.45,i?3.8:2.8))
// Piers of the main gate leave the carriage arch open to the service road.
const gate=(a:number,b:number,back=.3)=>{
  const c=-.7603,s=.6496,at=(t:number):Point=>[2064.82+c*t+s*back,-25.4+s*t-c*back]
  return panel(at(a),at(b),1.35,4.8)
}
grobljeBoxes.push(gate(.02,3.8),gate(8.1,9.36),panel([2030.4,5.2],[2022.6,7],.8,4.7))

const toWall=(x:number,z:number)=>Math.min(...run.slice(1).map(([u,v],i)=>{
  const [a,b]=run[i],dx=u-a,dz=v-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
  return Math.hypot(x-a-dx*t,z-b-dz*t)
}))
// The mapped wall runs across the gate and along the modelled street front.
export function grobljeBarrier(x:number,z:number){
  if(x<1866||x>2106||z< -71||z>136)return false
  return x>2009&&z<16||toWall(x,z)<3
}
export function grobljeClear(x:number,z:number){
  if(x<1860||x>2112||z< -104||z>140)return false
  if(toWall(x,z)<1.7||Math.hypot(x-2017,z-6.8)<12||Math.hypot(x-2061,z+22.3)<7)return true
  // Paved forecourt of the memorial gate.
  const u=(x-2010.05)*.7515-(z+80.25)*.6597,v=(x-2010.05)*.6597+(z+80.25)*.7515
  return Math.abs(u)<28&&v> -2.4&&v<6
}
// Clipped conifers beside the entrance, from the street photographs.
export const grobljeTrees:number[][]=[
  [2038.6,-14.1,9.4,0],[2071.8,-39.9,7.2,0],[2080.8,-49.2,8.3,0]
]
