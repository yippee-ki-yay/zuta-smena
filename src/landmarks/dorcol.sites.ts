import {site} from './runtime'

export const dorcolSites:ReturnType<typeof site>[]=[
  site('dorcol-gale','SRPC 25. maj – Milan Gale Muškatirović',-424,-2254,345,[341935498]),
  site('dorcol-bazeni','Otvoreni bazeni 25. maj i Blue Wave',-563,-2221,241,[846939277]),
]

export function dorcolClear(x:number,z:number) {
  if(x< -639||x> -297||z< -2316||z> -2143)return false
  return (x> -555&&x< -421&&z> -2274&&z< -2209) ||
    (x< -483&&z< -2147&&z> -2275&&(x> -590||z< -2181)) ||
    (x> -452&&x< -399&&z> -2291&&z< -2256) ||
    (x> -435&&x< -385&&z> -2251&&z< -2191) ||
    (x> -471&&x< -342&&z> -2187&&z< -2152) ||
    (x> -392&&x< -298&&z< -2254)
}

// One-based slots along the six rows in dorcol-gale.mjs. Negative slots
// face back towards the aisle. Traffic controls occupancy and vehicle type.
function parking(x:number,z:number,yaw:number,slots:number[]):[number,number,number][] {
  return slots.map(k=>{
    const u=2.604*(Math.abs(k)-1)
    return [x-424+u*Math.cos(yaw),z-2254+u*Math.sin(yaw),
      yaw+(k<0?Math.PI:0)+.024*Math.sin(k*11+z)]
  })
}
export const dorcolParking:[number,number,number][]=[
  ...parking(-36.2,73.25,-.013,[1,-4,5,8,-12,14,16]),
  ...parking(18.8,74.01,-.011,[1,-3,4,-7,12,-15,17,-19]),
  ...parking(-42.2,87.78,-.014,[-2,4,-5,-9,13,16,-18]),
  ...parking(18.8,87.12,-.009,[3,6,-8,-13,14,19,-21,22]),
  ...parking(-42.2,97.51,-.012,[2,5,-6,11,16,-17]),
  ...parking(18.8,96.86,-.032,[-1,2,7,-9,15,17,-21,23]),
]

export const dorcolTrees:number[][]=[
  [-430.4,-2214.7,8.6,0],[-424.2,-2204.7,10.7,0],
  [-449.4,-2281.5,8.9,0],[-440.2,-2282.7,7.8,0],
]

function facade(x:number,z:number,yaw:number) {
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return (u:number,v:number,w:number,d:number,h:number)=>[x+c*u-s*v,z+s*u+c*v,yaw,w,d,h]
}
const street=facade(-401.05,-2215.05,-1.081)
const quay=facade(-414.65,-2277.9,2.123)
// The outer deck wall follows 416577880 except for the 2.2 m setback
// from the service lane. Keep the long axis of each collision box on it.
const fence=[[-71,-13.8],[-59.2,4.3],[-67.1,17.4],[-39.3,17.6],[-29.1,34.6],
  [-26.5,38.9],[-23.1,38.9],[-21.7,72.3],[58.6,67.4],[78.5,36.6],[64.4,14.4],
  [41.5,15.3],[17.5,-23.9],[10.4,-23.8],[-27.2,-22.8],[-22.7,-30.9],[-30.8,-45.7],
  [-38.9,-45.8],[-43.9,-39.6],[-55,-39.2]]
export const dorcolBoxes:number[][]=[
  street(2.71,2.26,15.67,4.52,1.19),
  quay(-4.485,2.26,12.22,4.52,1.13),
  ...[0,1,2,3,4].map(i=>street(-12.01+(i-2)*2.17,3.58,.26,.26,8.11)),
  ...[-40,-18,3,21,45,72].map(x=>[x-424,92.63-.019*x-2254,-.012,3.95,1.44,.72]),
  ...[-40,-18,3,21,45,72].map(x=>[x-424,92.63-.019*x-2254.01,0,.237,.237,7.8]),
  ...fence.map(([x,z],i)=>{
    const [u,v]=fence[(i+1)%fence.length]
    return [(x+u)/2-563,(z+v)/2-2221,Math.atan2(v-z,u-x),Math.hypot(x-u,z-v),.46,2.1]
  }),
]
