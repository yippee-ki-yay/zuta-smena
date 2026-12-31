import polygons from './slavija-aprons.json'
import {airfieldEdge} from './airport/field'

// Extra tarmac at the mouths of Slavija's radial streets, and the airfield. Use the same
// union as the tile compiler for kerb height, surface grip and placement.
const aprons=polygons.map(path=>{
  const xs=path.map(q=>q[0]),zs=path.map(q=>q[1])
  return {path,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)}
})
export function apron(x:number,z:number,pad=0){
  if(airfieldEdge(x,z)<=pad)return true
  if(x<432-pad||x>564+pad||z<768-pad||z>902+pad)return false
  for(const {minX,maxX,minZ,maxZ,path} of aprons){
    if(x<minX-pad||x>maxX+pad||z<minZ-pad||z>maxZ+pad)continue
    let inside=false
    for(let i=0,j=path.length-1;i<path.length;j=i++){
      const a=path[i],c=path[j]
      if((a[1]>z)!==(c[1]>z)&&x<a[0]+(c[0]-a[0])*(z-a[1])/(c[1]-a[1]))inside=!inside
      if(pad){
        const dx=c[0]-a[0],dz=c[1]-a[1]
        const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
        if((x-a[0]-u*dx)**2+(z-a[1]-u*dz)**2<pad*pad)return true
      }
    }
    if(inside)return true
  }
  return false
}
