import ring from './taxi/service-ring.json'
import area from './area.json'

// Keep the released fare zone independent of new scenery and free-drive routes.
export const serviceBoundary=ring.map(([x,z])=>({x,z}))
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
function distanceToBoundary(points:typeof boundary){
  const edges=points.map(({x,z},i)=>{
    const b=points[(i+1)%points.length],dx=b.x-x,dz=b.z-z
    return {x,z,dx,dz,end:b.z,inv:1/(dx*dx+dz*dz)}
  })
  return function distance(x:number,z:number,nearest?:{x:number,z:number}){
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
}
export const clearance=distanceToBoundary(boundary)
export const serviceClearance=distanceToBoundary(serviceBoundary)
export const inService=(x:number,z:number,pad=0)=>serviceClearance(x,z)>=pad
/** Inside the detailed map, including free-drive districts. */
export const inside=(x:number,z:number,pad=0)=>clearance(x,z)>=pad
/** Streets surveyed for kerbs and building clearance around central Belgrade.
 * Includes the near bank approaches beyond the fare boundary. */
export const innerRoads=(x:number,z:number)=>x*x+z*z<=6500**2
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
  for(const {x,z} of serviceBoundary)path.lineTo(x,z)
  path.closePath()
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
