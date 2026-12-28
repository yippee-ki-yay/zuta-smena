import {Buckets,type Heights} from '../geo'
import type {Collider} from '../physics'

/** Longest piece of wall, so that each one follows the lie of the street. */
const piece=10
/** Above the bumper of anything the player can drive. */
const height=1.3

/** Walls round the steps, terraces, pedestals and planters that the models of the landmarks draw. They only
 * stop the taxi. Outlines in decimetres, written by scripts/landmarks/solids.mjs. */
export function solids(outlines:readonly (readonly number[])[],land:Heights){
  const grid=new Buckets<Collider>(28)
  outlines.forEach((line,n)=>{
    for(let i=2;i<line.length;i+=2){
      const [x1,z1,x2,z2]=line.slice(i-2,i+2).map(v=>v/10),count=Math.max(1,Math.ceil(Math.hypot(x2-x1,z2-z1)/piece))
      for(let k=0;k<count;k++){
        const at=(t:number)=>[x1+(x2-x1)*t,z1+(z2-z1)*t],[a,b]=at(k/count),[c,d]=at((k+1)/count)
        const p=land.at(a,b),q=land.at(c,d),y=Math.min(p,q)-.5
        grid.insert({kind:'wall',id:'stone:'+n+'_'+i+'_'+k,x1:a,z1:b,x2:c,z2:d,y,height:Math.max(p,q)+height-y,thickness:.16},a,b,c,d,1)
      }
    }
  })
  return grid
}
