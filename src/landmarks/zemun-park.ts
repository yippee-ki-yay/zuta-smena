// Along Nemanjina from the Svetosavska junction. Positive offsets are on
// the park side. Shared by the offline model, the grove and taxi collision.
export const axis=Math.atan2(29.1,18.9)
const c=Math.cos(axis),s=Math.sin(axis)
export const point=(u:number,v:number)=>[-3882.4+c*u-s*v,-3583.6+s*u+c*v] as const
export const trees=[
  [11,-3.91,8.3],[29.6,-3.91,6.9],[42,-3.87,6.4],[55.2,-3.86,7.9],
  [66,-3.87,6.1],[87.8,-3.94,6.3],[103.7,-3.87,8.9],[118.8,-3.85,7.25],
  [9,9.7,12.2],[16.6,23.5,13.7],[39,17,10.6],[44.4,7.9,9.2],
  [97.6,8.8,11.3],[-24,10,10.9],[-33.8,8,9.1],[-44,12.5,11.6]
]
export const hedges=[[57,8.98,11.8],[66.4,9.65,5.8],[84.8,11.1,9.7],[94,11.91,6.9]]
export const posts=[90,91.64,93.28,94.92,96.56]
export const fence={x:-3861.5,z:-3602.7,angle:-.482,length:39.8}
export const parkTrees=trees.map(([u,v,h])=>[...point(u,v),h,0])
export const parkBoxes=[
  [...point(-7,-5.7),axis,.44,.13,7.5],
  ...hedges.map(([u,v,w])=>[...point(u,v),axis+.087,w,.81,.75]),
  ...posts.map(u=>[...point(u,-3.54),axis,.125,.125,.93]),
  [fence.x,fence.z,fence.angle,fence.length,.11,1.29]
]
export function parkClear(x:number,z:number){
  const dx=x+3882.4,dz=z+3583.6
  if(Math.abs(dx)>85||Math.abs(dz)>120)return false
  const u=c*dx+s*dz,v=c*dz-s*dx
  if(u>8&&u<122&&v< -3&&v> -5.6)return true
  if(u>41&&u<102&&v>6&&v<14.9)return true
  if(u> -8&&u<2&&v< -6&&v> -48)return true
  return parkTrees.some(([a,b])=>(a-x)**2+(b-z)**2<3.6)
}
