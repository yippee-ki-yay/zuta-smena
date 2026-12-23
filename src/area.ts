import area from './area.json'

// The driving perimeter is independent of the rectangular height field.
// Positive distance means metres remaining inside the taxi's service area.
export const boundary=area.ring.map(([x,z])=>({x,z}))
export const grid=area.grid
export const extent={
  west:Math.min(...boundary.map(p=>p.x)), east:Math.max(...boundary.map(p=>p.x)),
  north:Math.min(...boundary.map(p=>p.z)), south:Math.max(...boundary.map(p=>p.z))
}
const edges=boundary.map(({x,z},i)=>{
  const b=boundary[(i+1)%boundary.length],dx=b.x-x,dz=b.z-z
  return {x,z,dx,dz,end:b.z,inv:1/(dx*dx+dz*dz)}
})
export function clearance(x:number,z:number,nearest?:{x:number,z:number}){
  let inZone=false,d2=Infinity
  for(const e of edges){
    const u=x-e.x,v=z-e.z
    if((e.z>z)!==(e.end>z)&&u<v*e.dx/e.dz)inZone=!inZone
    const t=Math.max(0,Math.min(1,(u*e.dx+v*e.dz)*e.inv))
    const a=u-e.dx*t,b=v-e.dz*t
    const distance=a*a+b*b
    if(distance<d2){
      d2=distance
      if(nearest){nearest.x=x-a;nearest.z=z-b}
    }
  }
  return (inZone?1:-1)*Math.sqrt(d2)
}
// Keep part of the playable city visible while dragging into the long
// cutouts beside Banovo brdo or Karaburma on a zoomed-in map.
export function mapFocus(x:number,z:number,margin:number){
  const edge={x,z}
  const outside=-clearance(x,z,edge)
  if(outside<=margin)return {x,z}
  const t=margin/outside
  return {x:edge.x+(x-edge.x)*t,z:edge.z+(z-edge.z)*t}
}
export const inside=(x:number,z:number,pad=0)=>clearance(x,z)>=pad
export function hasTile(tx:number,tz:number){
  const x=tx*512,z=tz*512
  return x>=grid.west&&x<grid.east&&z>=grid.north&&z<grid.south&&inside(x+256,z+256,-975)
}
// Shared by the route planner and the dashboard phone. Leave the street
// network visible past the perimeter only in the 3D view.
export function zonePath(){
  const path=new Path2D()
  for(const {x,z} of boundary)path.lineTo(x,z)
  path.closePath()
  return path
}
