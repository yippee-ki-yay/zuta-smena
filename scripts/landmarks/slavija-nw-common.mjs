import {ground as worldHeight} from './ground.mjs'

export const sides=[-1,1]
export const ground=worldHeight
export function edge(m,a,b,fn) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const theta=Math.atan2(b[1]-a[1],b[0]-a[0])
  m.at((a[0]+b[0])*.5,0,(a[1]+b[1])*.5,theta,()=>fn(length,theta))
}
export function straight(m,e,p1,p2,y,width,height) {
  edge(m,p1,p2,d=>m.box(e,0,y,0,d,height,width,'d'))
}
