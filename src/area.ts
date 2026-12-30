import area from './area.json'

// The driving perimeter is independent of the rectangular height field.
// Positive distance means metres remaining inside the taxi's service area.
export const boundary=area.ring.map(([x,z])=>({x,z}))
// Everything the game can load: the city and the old, wider map around it.
// The old map is less accurate and has no fares, but the taxi can drive there.
export const grid=area.whole
/** The rectangle compiled for the city itself, with its sharper distant ground. */
export const cityGrid=area.grid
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
/** Inside the taxi zone, where the fares are. */
export const inside=(x:number,z:number,pad=0)=>clearance(x,z)>=pad
// Around Medaković the old map has been brought up to the detail of the city.
// It stays gray and without fares, stops or pumps. The shared edge runs
// from the first point backwards around the ring towards Voždovac.
export const next=area.next.map(([x,z])=>({x,z}))
/** In the taxi zone or in the improved part of the old map beside it. */
export const improved=(x:number,z:number)=>inside(x,z)||next.reduce((c,a,i)=>{
  const b=next[(i+1)%next.length]
  return (a.z>z)!==(b.z>z)&&x<a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z)?!c:c
},false)
/** On the map at all, the old one included. */
export const onMap=(x:number,z:number,pad=0)=>x>=grid.west+pad&&x<grid.east-pad&&z>=grid.north+pad&&z<grid.south-pad
/** How far the taxi keeps from the very edge of the old map. */
export const RIM=12
export function hasTile(tx:number,tz:number){
  const x=tx*512,z=tz*512
  return onMap(x,z)
}
// Shared by the route planner and the dashboard phone.
export function zonePath(){
  const path=new Path2D()
  for(const {x,z} of boundary)path.lineTo(x,z)
  path.closePath()
  return path
}
/** The outer side of the improved part, where it does not touch the zone. */
export function nextPath(){
  const path=new Path2D()
  for(const [i,{x,z}] of next.entries()){
    path.lineTo(x,z)
    if(i&&boundary.some(p=>p.x===x&&p.z===z))break
  }
  return path
}
/** Turn everything drawn so far outside the zone gray. Expects world metres. */
export function grayOutside(c:CanvasRenderingContext2D,zone:Path2D,x:number,z:number,w:number,h:number){
  const outside=new Path2D(zone)
  outside.rect(x,z,w,h)
  c.save()
  c.globalCompositeOperation='saturation'
  c.fillStyle='#808080';c.fill(outside,'evenodd')
  c.globalCompositeOperation='source-over'
  c.fillStyle='rgba(38,42,46,.3)';c.fill(outside,'evenodd')
  c.restore()
}
