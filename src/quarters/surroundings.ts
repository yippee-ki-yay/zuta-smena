import {hasTile} from '../area'
import {decode,read,rings,tileKey,TILE,type RawBuilding} from '../geo'
import {Plots} from './plots'
import {quarterAt} from './rings'

// A house at the edge of a tile can lean on one of the next tile. Outlines
// near the seam are read from the neighbours, which the taxi is about to
// need in any case.
const REACH=40
export async function surroundings(tx:number,tz:number,roads:Float32Array,foot:Float32Array,bodies:RawBuilding[],base:string){
  const ox=tx*TILE,oz=tz*TILE,plots=new Plots(roads,ox,oz)
  // No garden closes a footpath or an alley.
  for(let i=0;i<foot.length;i+=8)plots.reserve(foot[i]+ox,foot[i+1]+oz,foot[i+2]+ox,foot[i+3]+oz,Math.max(1,foot[i+4]/2)+.3)
  for(const b of bodies)plots.add(b[0],decode(rings(b[5])[0],ox,oz))
  const corners=[[0,0],[1,0],[0,1],[1,1],[.5,.5]]
  if(!corners.some(([u,v])=>quarterAt(ox+u*TILE,oz+v*TILE)))return plots
  const jobs:Promise<void>[]=[]
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    if(!i&&!j||!hasTile(tx+i,tz+j))continue
    const x=ox+i*TILE,z=oz+j*TILE
    jobs.push(read<RawBuilding[]>(base+'map/b/'+tileKey(tx+i,tz+j)+'.bg').then(list=>{
      for(const b of list){
        const ring=decode(rings(b[5])[0],x,z)
        if(ring.some(p=>p.x>ox-REACH&&p.x<ox+TILE+REACH&&p.z>oz-REACH&&p.z<oz+TILE+REACH))plots.add(b[0],ring)
      }
    }).catch(()=>{}))
  }
  await Promise.all(jobs)
  return plots
}
