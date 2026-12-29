import type {XZ} from '../geo'

// Centre, width and depth in the local survey frame of each model.
// Jambs in the baked façades and walls in the game share these dimensions.
export type Drive=[x:number,z:number,width:number,depth:number]
export const postWest:Drive=[29.43,-22.77,5.8,8.74]
export const postEast:Drive=[-40.06,-22.97,5.8,8.4]
export const ministry:Drive=[284.54,35.88,5.6,14.4]

function corners([x,z,w,d]:Drive,ox:number,oz:number,angle:number){
  const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
  const at=(u:number,v:number)=>({x:ox+c*u-s*v,z:oz+s*u+c*v})
  return [at(x-w/2,z-d/2),at(x-w/2,z+d/2),at(x+w/2,z+d/2),at(x+w/2,z-d/2)]
}

export function courtyardDrives(id:number,rings:XZ[][]){
  if(id===-8889429){
    // Follow the back wall into each light court, returning along
    // the other jamb. Neither courtyard is a closed hole any more.
    const [outer,west,east]=rings
    const [a,b,c,d]=corners(postWest,583.16,-71.66,131.03)
    const [e,f,g,h]=corners(postEast,583.16,-71.66,131.03)
    return [[...outer.slice(0,14),e,f,east[2],east[3],east[0],east[1],g,h,
      a,b,west[2],west[3],west[0],west[1],c,d,...outer.slice(14)]]
  }
  if(id===393218399){
    const [a,b,c,d]=rings[0]
    const [p,q,r,s]=corners(ministry,20.98,473.85,40.45)
    return [[a,b,p,q],[s,c,d,r]]
  }
}
