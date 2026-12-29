import {CURB,type Heights,type XZ} from './geo'
import type {ShopFace} from './frontage-trim'

type Ground=Pick<Heights,'at'>

// A long wall can cross a crest or hollow between mapped corners. Include
// courtyard walls too, since all window rows share one level and one roof.
export function foundation(land:Ground,loops:XZ[][],grounded=true){
  if(!grounded){
    const corners=loops[0].map(p=>land.at(p.x,p.z))
    return {min:Math.min(...corners),max:Math.max(...corners)}
  }
  let min=Infinity,max=-Infinity
  for(const ring of loops)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dz=b.z-a.z
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2))
    for(let j=0;j<n;j++){
      const y=land.at(a.x+dx*j/n,a.z+dz*j/n)
      min=Math.min(min,y)
      max=Math.max(max,y)
    }
  }
  return {min,max}
}

// Keep each entrance local to its stretch of pavement. Check both jambs
// and the back of the recess so a rising sidewalk cannot cut the glazing.
export function threshold(land:Ground,s:ShopFace,left:number,right:number,depth:number){
  const n=Math.max(1,Math.ceil(right-left))
  let high=-Infinity
  for(let i=0;i<=n;i++){
    const at=left+(right-left)*i/n,x=s.x+s.u*at,z=s.z+s.v*at
    high=Math.max(high,land.at(x+s.v*.22,z-s.u*.22),land.at(x-s.v*depth,z+s.u*depth))
  }
  return high+CURB
}
