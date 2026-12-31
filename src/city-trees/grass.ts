import {CURB,clamp,random,tileAt} from '../geo'
import type {City} from '../city'
import {Builder,UP} from '../mesh'

// One two-metre cell per clump, only inside the nearest 24 m.
// A world-space seed keeps the blades in place as the car moves.
export const grassRadius=24
export const grassCapacity=(grassRadius+1)**2
export function grassClump(){
  const b=new Builder(),rng=random(37280)
  for(let i=0;i<8;i++){
    const a=i*2.4,r=Math.sqrt(rng())*.73,x=r*Math.cos(a),z=r*Math.sin(a)
    const h=.08+.11*rng()
    for(let j=0;j<4;j++){
      const angle=a+j*2.4,c=Math.cos(angle),s=Math.sin(angle),k=b.size
      const w=.012+.017*rng(),bend=.09+.14*rng(),tone=[0x94ab52,0xa9bf60,0xbcc566,0x96aa4b][j]
      b.vert([x-w*c,-.045,z-w*s],UP,0,0,tone,0,.62)
      b.vert([x+w*c,-.045,z+w*s],UP,1,0,tone,0,.69)
      b.vert([x+s*bend,h*(.65+.45*rng()),z-c*bend],UP,.5,1,tone,0)
      b.indices.push(k,k+1,k+2)
    }
  }
  return b.finish()
}

type Plant=(x:number,y:number,z:number,turn:number,height:number)=>void
export function grassNear(city:City,x:number,z:number,put:Plant){
  const left=Math.floor(x/2),top=Math.floor(z/2),n=grassRadius/2
  for(let j=top-n;j<=top+n;j++)for(let i=left-n;i<=left+n;i++){
    const seed=Math.imul(i,73856093)^Math.imul(j,19349663)
    const h=Math.imul(seed^(seed>>>16),0x45d9f3b)
    const u=2*i+.35+(h&255)/196,v=2*j+.35+((h>>>8)&255)/196
    const d=(u-x)**2+(v-z)**2
    if(d>=grassRadius**2)continue
    const block=city.tiles.get(tileAt(u,v))
    if(!block||block.sample(u,v)!==2||block.tarmac(u,v))continue
    // Leave a margin along the path, at tree pits and by the kerb.
    const a=u-block.ox,b=v-block.oz
    if(a<1||b<1||a>=511||b>=511)continue
    if(block.sample(u-1,v)!==2||block.sample(u+1,v)!==2||
       block.sample(u,v-1)!==2||block.sample(u,v+1)!==2)continue
    const fade=clamp((grassRadius**2-d)/320)
    put(u,city.roads.land.at(u,v)+CURB,v,(h>>>24)*.025,(.55+((h>>>16)&255)/360)*fade)
  }
}
