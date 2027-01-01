// Level the street across its width where it runs onto a bridge.
//
//   node --import tsx scripts/spans/joints.mjs [--dry]
//
// The slab of a bridge is level from side to side. On the old map the ground at
// its end still leans with the hill, up to 20 %, so one kerb stood above the
// slab and the other below it. This turns the street level at the join and lets
// it lean again over the next metres. The height along the middle stays, and so
// does the grade. Joins that are level already are left alone, so a second run
// changes nothing. Run it after levels.mjs --outer and before finish.mjs.
import {writeChanges} from './relief.mjs'
import {loadRoads} from '../roads.mjs'
import {closestT,d2Seg} from '../../src/geo.ts'
import {cuts} from '../../src/spans/profiles.ts'
import {asphaltAt} from '../../src/ground-grid.ts'
import {RELIEF_STEP as STEP} from '../../src/spans/levels.ts'
/** Ground above and below the slab that is left alone, and the metres to ease over. */
const SMALL=.06,STEPUP=.15,EASE=26
/** Metres beside the kerb that turn with the lanes, and the bank after them. */
const FULL=2.6,BANK=5
const roads=loadRoads(),{land}=roads
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const deck=s=>s.elevated&&!s.road.tunnel&&!cuts.has(s)
const change=new Map() // grid point to metres, and the way to the kerb
let joins=0,most=0
for(const r of roads.roads)for(const s of r.segments){
  if(!deck(s))continue
  for(const [n,y,k] of [[s.a,s.ya,-1],[s.b,s.yb,1]]){
    const on=n.links.filter(q=>!q.elevated&&!q.road.tunnel)
    if(!on.length)continue
    // Away from the bridge.
    const ux=s.dx*k,uz=s.dz*k,half=r.width/2
    const lip=[-1,-.5,0,.5,1].map(o=>asphaltAt(land,n.x-uz*o*half*.98,n.z+ux*o*half*.98)-y)
    if(Math.max(...lip)<SMALL&&Math.min(...lip)>-STEPUP)continue
    joins++
    // The street that carries on, as far as the slope is eased.
    const chain=new Set(),todo=on.map(q=>[q,n,0])
    while(todo.length){
      const [q,from,d]=todo.pop()
      if(chain.has(q)||d>EASE||q.elevated||q.road.tunnel)continue
      const sign=q.a===from?1:-1
      if((q.dx*ux+q.dz*uz)*sign<.5)continue
      chain.add(q)
      const to=q.a===from?q.b:q.a
      for(const e of to.links)todo.push([e,to,d+q.length])
    }
    const ways=new Set([...chain].map(q=>q.road)),reach=EASE+2
    // A street that branches off right there only keeps its own lanes.
    const met=new Set([...chain].flatMap(q=>[...q.a.links,...q.b.links]).map(q=>q.road))
    for(let i=Math.floor((n.x-reach)/STEP);i<=(n.x+reach)/STEP;i++)for(let j=Math.floor((n.z-reach)/STEP);j<=(n.z+reach)/STEP;j++){
      const x=i*STEP,z=j*STEP,u=(x-n.x)*ux+(z-n.z)*uz,v=Math.abs((z-n.z)*ux-(x-n.x)*uz)
      if(u<-3||u>EASE)continue
      let best,off=1e9
      if(u<0)off=v-half
      else for(const q of chain){const d=Math.sqrt(d2Seg(q,x,z))-q.road.width/2;if(d<off){off=d;best=q}}
      if(off>FULL+BANK||u>=0&&!best)continue
      // Other streets beside it, and the ground below other bridges, stay.
      if([...roads.grid.within(x,z,9)].some(q=>q.road!==r&&!ways.has(q.road)&&!q.road.tunnel&&off>-.2&&Math.sqrt(d2Seg(q,x,z))<q.road.width/2+(met.has(q.road)?0:1.5)))continue
      // The lanes turn level. The bank moves as far as the kerb beside it.
      let lift
      if(u<0){
        // Behind the join the ground hides under the slab.
        const w=Math.max(-half,Math.min(half,(z-n.z)*ux-(x-n.x)*uz)),d=Math.min(-u,s.length)
        const slab=y+(k>0?s.ya-s.yb:s.yb-s.ya)*d/s.length-.03
        lift=slab-land.at(n.x+ux*u-uz*w,n.z+uz*u+ux*w)
        if(u<-2.1)lift=Math.min(0,lift)
        if(Math.abs(lift)>1)continue
      }else{
        const t=closestT(best,x,z),mx=best.a.x+(best.b.x-best.a.x)*t,mz=best.a.z+(best.b.z-best.a.z)*t
        const o=Math.hypot(x-mx,z-mz),f=o?Math.min(1,best.road.width/2/o):0
        lift=(land.at(mx,mz)-land.at(mx+(x-mx)*f,mz+(z-mz)*f))*(1-smooth(Math.hypot(mx-n.x,mz-n.z)/EASE))
      }
      const d=lift*(1-smooth((off-FULL)/BANK)),key=i+','+j,old=change.get(key)
      // Between two carriageways the nearer one decides.
      if(!old||off<old[1]){change.set(key,[d,off]);most=Math.max(most,Math.abs(d))}
    }
  }
}
console.log(joins,'joins levelled, ground moved by up to',most.toFixed(2),'m')
writeChanges(change)
