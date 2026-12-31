import {clamp,d2Seg,onSeg,random,type Road,type Roads,type Segment} from '../geo'
import {PIT,VERGE,common,country,streets,type Row} from './streets'
import {rural} from '../gray/village'
import {pick} from './species'
import {KERB_GRASS,kerbGrass} from '../novi/verges'

// Which row belongs to a side of a street, and where it may begin and end.
// Shared by the planting, the mown strips in the ground and the pedestrians.

const river=[[-1200,-1400],[-1010,-1000],[-1010,300],[-1250,650],[-2000,1000],[-3200,1400],[-5700,1800],[-6100,2200],[-6800,2600],[-7100,3000],[-7400,3400],[-7900,3800],[-8200,4200],[-8500,4600]]
/** On which side of the Sava a tile lies. No tile has streets on both. */
export function eastOfSava(ox:number,oz:number){
  const x=ox+256,z=clamp(oz+256,river[0][1],4600),i=Math.max(1,river.findIndex(p=>p[1]>=z)),[a,b]=river[i-1],[c,d]=river[i]
  return x>a+(c-a)*(z-b)/(d-b)
}
const compass:Record<string,[number,number]>={n:[0,-1],ne:[1,-1],e:[1,0],se:[1,1],s:[0,1],sw:[-1,1],w:[-1,0],nw:[-1,-1]}

const hash=(text:string)=>{let n=7;for(let i=0;i<text.length;i++)n=Math.imul(n^text.charCodeAt(i),16777619);return n>>>0}
/** A number between 0 and 1 that is always the same for one place in a row. */
export const chance=(id:number,index:number,salt:number)=>random(id*31+index*7919+salt*104729)()

const drawn=new Map<string,Row[]>()
/** The report's rule for a street nobody has looked at: one species, 7 to 9 m apart, some lost. */
function assumed(road:Road):Row[]{
  const known=drawn.get(road.name)
  if(known)return known
  const rng=random(hash(road.name)),big=road.idx>=4,share=rng()
  const kinds:Row['kinds']=[[pick(common,rng()),1]],row:Row={kinds,h:big?[9,13]:[7,10],gap:7+rng()*2,holes:.15+rng()*.1}
  // Side streets are often too narrow, or have room on one side only.
  const list=big||share<.3?[row]:share<.62?[{...row,side:rng()<.5?'se':'nw'}]:[]
  drawn.set(road.name,list)
  return list
}
const lanes=new Map<number,Row[]>()
/** In a village some streets have a few low trees in the grass by the kerb. */
function sparse(road:Road):Row[]{
  const known=lanes.get(road.id)
  if(known)return known
  const rng=random(hash(road.name)),kind=pick(country,rng()),list:Row[]=
    rng()<(road.idx>=4?.55:.4)?[{kinds:[[kind,1]],h:road.idx>=4?[6,10]:[4,7],gap:9+rng()*5,holes:.35+rng()*.3,grass:true,side:rng()<.45?undefined:rng()<.5?'se':'nw'}]:[]
  lanes.set(road.id,list)
  return list
}
/** Streets that can have rows at all: no lanes, motorways, slip roads, tunnels or circles. */
export const lined=(s:Segment)=>!s.elevated&&!s.road.tunnel&&!(s.road.bits&8)&&s.road.idx>=2&&s.road.idx<10&&s.road.idx!==7&&s.road.idx!==9&&!!s.road.name

const twins=[new WeakMap<Segment,number>(),new WeakMap<Segment,number>()]
/** Width of the strip between the two carriageways of a boulevard, or 0. */
export function twin(roads:Roads,s:Segment,side:number){
  if(!s.road.one)return 0
  const known=twins[side>0?1:0]
  let width=known.get(s)
  if(width===undefined)known.set(s,width=across(roads,s,side))
  return width
}
function across(roads:Roads,s:Segment,side:number,t=.5){
  for(let d=1;d<27;d+=2){
    const p=onSeg(s,t,side*(s.road.width*.5+d))
    for(const q of roads.grid.at(p.x,p.z))if(q.road!==s.road&&q.road.one&&!q.elevated&&q.road.name===s.road.name&&q.dx*s.dx+q.dz*s.dz<-.6&&
      Math.hypot(p.x-q.a.x,p.z-q.a.z)<q.length+30){
      const off=Math.abs((p.x-q.a.x)*-q.dz+(p.z-q.a.z)*q.dx)-q.road.width*.5
      if(off<2)return d+Math.max(0,off)
    }
  }
  return 0
}
/** The rows on one side of a segment. `between` is the width of the strip to the other carriageway. */
export function rowsAt(roads:Roads,s:Segment,side:number):{rows:Row[];between:number}{
  const between=twin(roads,s,side),list=streets[s.road.name]??(rural(s)?sparse(s.road):assumed(s.road))
  if(!list.length)return {rows:list,between}
  const p=onSeg(s,.5),nx=-s.dz*side,nz=s.dx*side
  let front=false
  const rows=list.filter(r=>{
    if(!!r.median!==between>0)return false
    if(r.at&&(p.x<r.at[0]||p.x>r.at[2]||p.z<r.at[1]||p.z>r.at[3]))return false
    if(r.side){const [u,v]=compass[r.side];if(nx*u+nz*v<=0)return false}
    if(r.facing&&nx*(r.facing[0]-p.x)+nz*(r.facing[1]-p.z)<=0)return false
    // The first row that fits is the one at the kerb.
    if(!r.behind){if(front)return false;front=true}
    return true
  })
  return {rows,between}
}
/** The stretch of a segment clear of junctions, crossings and the first metres of a side street. */
export function stretch(s:Segment):[number,number]{
  const margin=(n:Segment['a'])=>{
    let m=n.signal&2?5:0
    for(const q of n.links)if(q!==s&&q.road.idx>=2&&Math.abs(q.dx*s.dx+q.dz*s.dz)<.85)m=Math.max(m,q.road.width*.5+4.5)
    return m
  }
  return [margin(s.a),s.length-margin(s.b)]
}
export const offset=(r:Row)=>r.off??(r.grass?VERGE:PIT)

const strip=(off:number)=>Math.min(1.9,(off-.35)*2)
/** The grass between the carriageways of a road outside the zone. They run on
 * for a kilometre without a node, and the gap grows and shrinks on the way. */
function median(roads:Roads,s:Segment,ox:number,oz:number,out:number[]){
  const n=Math.ceil(s.length/6)
  for(let i=0;i<n;i++){
    const m=onSeg(s,(i+.5)/n)
    if(Math.hypot(m.x-ox-256,m.z-oz-256)>380)continue
    const side=[-1,1].find(side=>across(roads,s,side,(i+.5)/n)>=1.5)
    if(!side)continue
    const wide=across(roads,s,side,(i+.5)/n),at=(t:number)=>onSeg(s,t,side*(s.road.width+wide)*.5)
    const [p,c,q]=[at(i/n),at((i+.5)/n),at((i+1)/n)]
    if([p,c,q].some(p=>roads.grid.at(p.x,p.z).some(q=>q.road!==s.road&&!(q.road.one&&q.road.name===s.road.name)&&!q.elevated&&!q.road.tunnel&&
      d2Seg(q,p.x,p.z)<(q.road.width*.5+3)**2)))continue
    out.push(p.x-ox,p.z-oz,q.x-ox,q.z-oz,Math.min(wide-.5,24),0)
  }
}
/** Mown strips of a tile as [x, z, x, z, width, side of the footpath], in metres from its corner. */
export function verges(roads:Roads,ox:number,oz:number){
  const out:number[]=[]
  const novi=!eastOfSava(ox,oz)
  for(const s of roads.grid.within(ox+256,oz+256,290)){
    if(!lined(s)||s.length<4)continue
    if(novi&&!kerbGrass(s)){
      if(rural(s)&&s.road.one&&s.dx+s.dz*.01>=0)median(roads,s,ox,oz,out)
      continue
    }
    const [a,b]=stretch(s)
    if(b-a<4)continue
    for(const side of [-1,1]){
      const {rows,between}=novi?{rows:[],between:twin(roads,s,side)}:rowsAt(roads,s,side),r=rows.find(r=>r.grass&&!r.behind)
      if(!novi&&!r||between&&(between<2.4||s.dx+s.dz*.01<0))continue
      const off=between?between*.5:r?offset(r):KERB_GRASS*.5+.15
      const wide=between?Math.min(between-(novi?.5:1.2),novi?24:6):r?strip(off):KERB_GRASS
      const at=(d:number,more=0)=>onSeg(s,d/s.length,side*(s.road.width*.5+off+more))
      // Where another carriageway joins or crosses, the strip and its footpath stop short of it.
      const clear=(d:number)=>[0,between?0:wide*.5+1].every(more=>{
        const p=at(d,more)
        return !roads.grid.at(p.x,p.z).some(q=>q!==s&&q.road!==s.road&&!q.elevated&&!q.road.tunnel&&d2Seg(q,p.x,p.z)<(q.road.width*.5+wide*.5+.2)**2)
      })
      const steps=Math.max(1,Math.ceil((b-a)/3)),step=(b-a)/steps
      for(let i=0,from=-1;i<=steps;i++){
        const good=i<steps&&clear(a+i*step)&&clear(a+(i+.5)*step)&&clear(a+(i+1)*step)
        if(good&&from<0)from=i
        if(good||from<0)continue
        const p=at(a+from*step),q=at(a+i*step)
        out.push(p.x-ox,p.z-oz,q.x-ox,q.z-oz,wide,between?0:side)
        from=-1
      }
    }
  }
  return new Float32Array(out)
}
/** How far from the kerb people walk: behind the strip or the beds of the
 * trees, where a street has them. The second choice is for cramped footways. */
export function footway(roads:Roads,s:Segment,side:number){
  if(lined(s)&&kerbGrass(s))return [KERB_GRASS+1.25]
  if(!lined(s)||!eastOfSava(Math.floor(s.a.x/512)*512,Math.floor(s.a.z/512)*512))return [1.35]
  const {rows,between}=rowsAt(roads,s,side),r=rows.find(r=>!r.behind)
  return !r||between?[1.35]:r.grass?[offset(r)+strip(offset(r))*.5+1]:offset(r)<1.5?[offset(r)+1.3,1.35]:[1.35]
}
