import type {FastEdge} from '../motorway/edges'
import {airfieldEdge,airfieldNear} from './field'

/** The rim of the airfield has no kerb. Like the motorway, it runs out into a
 * strip of concrete at the height of the grass. Tile coordinates. */
export function airfieldRim(edges:number[][],fast:FastEdge[],ox:number,oz:number){
  if(!airfieldNear(ox,oz,512))return edges
  const rest:number[][]=[]
  for(const edge of edges){
    let line=[edge[0],edge[1]]
    for(let j=2;j<edge.length;j+=2){
      const ax=edge[j-2]*.1,az=edge[j-1]*.1,bx=edge[j]*.1,bz=edge[j+1]*.1
      const x=ox+(ax+bx)/2,z=oz+(az+bz)/2,l=Math.hypot(bx-ax,bz-az)||1
      let nx=(bz-az)/l,nz=-(bx-ax)/l
      if(Math.abs(airfieldEdge(x,z))>.3){line.push(edge[j],edge[j+1]);continue}
      if(airfieldEdge(x+nx*.5,z+nz*.5)<0){nx=-nx;nz=-nz}
      if(line.length>2)rest.push(line)
      line=[edge[j],edge[j+1]]
      fast.push({ax,az,bx,bz,nx,nz,shoulder:false})
    }
    if(line.length>2)rest.push(line)
  }
  return rest
}
