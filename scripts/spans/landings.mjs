// Ease the ground where a bridge comes down to a street.
//
//   node --import tsx scripts/spans/landings.mjs [--dry]
//
// levels.mjs meets every deck at its centre line. At the ends listed here the
// street still climbed two metres within the last eight. This corrects the 2 m
// grid of public/map/levels.bg on the street's side of the join, and keeps the
// ground below the deck out of sight. Run it once after each levels.mjs: it
// starts from the ground as it is.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {loadRoads} from '../roads.mjs'
import {closestT,d2Seg} from '../../src/geo.ts'
import {RELIEF_CELL as CELL,RELIEF_STEP as STEP,RELIEF_UNIT as UNIT} from '../../src/spans/levels.ts'
/** Deck, the streets that carry on from it, and the metres to ease over. */
const landings=[
  [135266848,[208996964],64],[676383156,[1191365009,135266847],64]
]
const N=CELL/STEP+1,roads=loadRoads(),{land}=roads
const source=JSON.parse(gunzipSync(readFileSync('public/map/levels.bg')))
const cells=new Map(source.cells.map(([i,j],k)=>{let last=0;return [i+','+j,{i,j,v:source.data[k].map(d=>last+=d)}]}))
/** Metres beside the kerb that move along with the lanes. */
const FULL=3
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
const change=new Map() // grid point to metres, and the way to the kerb
const eased=new Set(landings.flatMap(l=>l[1]))
for(const [id,streets,length] of landings){
  const deck=roads.byId.get(id)
  // The end of this deck where the first of the streets begins.
  let join
  for(const s of deck.segments)if(s.elevated)for(const [n,y,sign] of [[s.a,s.ya,-1],[s.b,s.yb,1]])
    if(streets.every(q=>n.links.some(l=>!l.elevated&&l.road.id===q))||n.links.some(l=>!l.elevated&&l.road.id===streets[0]))
      join={n,y,ux:s.dx*sign,uz:s.dz*sign,grade:(s.yb-s.ya)/s.length*sign}
  if(!join){console.log('no join',id,streets);continue}
  const {n,y}=join
  const chain=streets.flatMap(q=>roads.byId.get(q).segments.filter(s=>!s.elevated&&Math.min(Math.hypot(s.a.x-n.x,s.a.z-n.z),Math.hypot(s.b.x-n.x,s.b.z-n.z))<length))
  // Height along the middle: leaves with the grade of the deck, ends on the street.
  const mid=d=>{let best,m=1e9;for(const s of chain)for(const [a,b] of [[s.a,s.b],[s.b,s.a]]){const da=Math.hypot(a.x-n.x,a.z-n.z),db=Math.hypot(b.x-n.x,b.z-n.z);if(da<=d&&db>=d&&da<m){m=da;const t=(d-da)/(db-da||1);best=land.at(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)}}return best}
  let far=mid(length),L=length
  while(far===undefined&&L>6)far=mid(--L)
  const g1=(far-(mid(L-3)??far))/3
  const h=u=>{const t=Math.min(1,u/L),a=2*t**3-3*t**2+1,b=t**3-2*t**2+t,c=-2*t**3+3*t**2,d=t**3-t**2;return a*y+b*L*join.grade+c*far+d*L*g1}
  let most=0
  const r=L+4
  for(let i=Math.floor((n.x-r)/STEP);i<=(n.x+r)/STEP;i++)for(let j=Math.floor((n.z-r)/STEP);j<=(n.z+r)/STEP;j++){
    const x=i*STEP,z=j*STEP,u=(x-n.x)*join.ux+(z-n.z)*join.uz
    if(u<-4.8||u>L)continue
    let s,off=1e9
    for(const q of chain){const d=Math.sqrt(d2Seg(q,x,z))-q.road.width/2;if(d<off){off=d;s=q}}
    if(u<0)off=Math.abs((x-n.x)*-join.uz+(z-n.z)*join.ux)-deck.width/2
    if(off>8)continue
    // Leave other streets and decks alone.
    if(u>=0&&[...roads.grid.within(x,z,8)].some(q=>q.road!==deck&&!eased.has(q.road.id)&&Math.sqrt(d2Seg(q,x,z))<q.road.width/2+(q.elevated?.5:1.5)&&off>-.5))continue
    const t=u<0?0:closestT(s,x,z),here=land.at(x,z)
    const cx=u<0?0:s.a.x+(s.b.x-s.a.x)*t,cz=u<0?0:s.a.z+(s.b.z-s.a.z)*t
    const lean=u<0?0:(here-land.at(cx,cz))*smooth(u/L)
    const want=u<0?y+join.grade*u-(u<-.5?off>-1.9?.4:.13:.03):h(u)-.03*(1-u/L)+lean
    const d=(want-here)*(1-smooth((off-FULL)/6.6))
    // Between two carriageways the nearer one decides.
    const k=i+','+j,old=change.get(k)
    if(!old||off<old[1])change.set(k,[d,off])
    most=Math.max(most,Math.abs(d))
  }
  console.log(id,'→',streets.join(),'over',L,'m, ground moved by up to',most.toFixed(2),'m')
}
// Each cell holds its own copy of the points on its rim.
let touched=0
for(const [key,[d]] of change){
  if(Math.abs(d)<UNIT)continue
  const [i,j]=key.split(',').map(Number),n=N-1
  for(const a of i%n===0?[i/n-1,i/n]:[Math.floor(i/n)])for(const b of j%n===0?[j/n-1,j/n]:[Math.floor(j/n)]){
    const c=a+','+b
    if(!cells.has(c))cells.set(c,{i:a,j:b,v:Array(N*N).fill(0)})
    cells.get(c).v[(j-b*n)*N+i-a*n]+=Math.round(d/UNIT);touched++
  }
}
const all=[...cells.values()]
source.cells=all.map(c=>[c.i,c.j]);source.data=all.map(c=>{let last=0;return c.v.map(v=>{const d=v-last;last=v;return d})})
console.log(touched,'grid points,',all.length,'cells')
if(!process.argv.includes('--dry')){const out=gzipSync(JSON.stringify(source),{level:9});out.fill(0,4,8);writeFileSync('public/map/levels.bg',out)}
