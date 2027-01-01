import {blokAt,within} from './bloks'
import courts from './courts.json'
import sites from './props-sites.json'
import {LINDEN,BROAD,POPLAR,BIRCH,WILLOW,PINE,SPRUCE,HEDGE,BUSH,type Plant} from './trees-mesh'
import {customGarden,customTrees} from '../landmarks/streets'
import {noviClear} from '../landmarks/novi.sites'
import {noviEastView} from '../landmarks/novi-east.sites'
import {airportView} from '../landmarks/airport.sites'
import {savaHillsView} from '../landmarks/sava-hills.sites'
import {oldTownView} from '../landmarks/old-town.sites'
import {taxiParkingReserved} from '../taxi/stops'
import {isMouth} from '../spans/portals'
import {isWell} from './stairwells'
import {village} from '../gray/village'
import {yards} from '../gray/yards'
import {airside} from '../airport/field'
import {CURB,clamp,d2Seg,mix,onSeg,random,type Roads,type Segment} from '../geo'
import {SPACING,isMotorway,median} from '../motorway/furniture'
import type {Block,City} from '../city'

// Where the trees of Novi Beograd stand. Street rows follow aerial and street
// photographs and the mapped trees along each boulevard; species inside the
// bloks follow the planning survey of Blok 70a, which lists planes, maples,
// birches, Lombardy and white poplars, cedars and pines over privet hedges,
// and car parks shaded by rows of linden, plane and maple.

/** Red-leaved plum: a small linden crown in dark purple. */
const PLUM=9
interface Row {
  street:RegExp
  /** Species along the row, repeating. */
  kinds:number[]
  /** Height in metres, spacing, and the least distance from the kerb. */
  h:number;gap:number;off:number
  /** Share of the places that hold a tree. */
  share?:number
  /** Runs bare south of this line. */
  north?:number
  /** The same for the strip between two carriageways; left bare if absent. */
  median?:{kinds:number[];h:number;gap:number;share:number}
}
// Shares and heights are read off dated street pictures of 2023 to 2026, see
// scripts/novi/README.md. Most main streets are open: few trees, or young
// ones, on wide grass, with the slabs in full view behind them.
export const rows:Row[]=[
  {street:/^Jurija Gagarina/,kinds:[BROAD,LINDEN,BROAD],h:8,gap:14,off:7,share:.26},
  // Old planes behind the path, with gaps and staked young trees.
  {street:/^Bulevar Mihajla Pupina/,kinds:[BROAD],h:14,gap:15,off:4.4,share:.55},
  {street:/^Bulevar Zorana Đinđića/,kinds:[BROAD,LINDEN,LINDEN,BROAD,PLUM],h:7,gap:12,off:4,share:.45},
  {street:/^Bulevar umetnosti/,kinds:[LINDEN,BROAD],h:9.5,gap:13,off:8,share:.4},
  {street:/^Milutina Milankovića/,kinds:[LINDEN],h:7,gap:13,off:4,share:.3},
  {street:/^Milentija Popovića/,kinds:[BROAD,LINDEN],h:9,gap:13,off:4,share:.42},
  {street:/^Omladinskih brigada/,kinds:[LINDEN,LINDEN,BROAD],h:8,gap:13,off:4,share:.42},
  {street:/^Narodnih heroja/,kinds:[LINDEN,BROAD],h:13,gap:11,off:4,share:.7},
  {street:/^Pariske komune/,kinds:[BROAD,BROAD,LINDEN],h:13.5,gap:12,off:6,share:.5},
  {street:/^Tošin bunar/,kinds:[LINDEN,BROAD],h:11,gap:13,off:5,share:.4},
  // Planes stand between the carriageways here as well.
  {street:/^Gandijeva/,kinds:[BROAD],h:13.5,gap:13,off:4,share:.6,median:{kinds:[BROAD],h:13,gap:13,share:.75}},
  {street:/^Nehruova/,kinds:[BROAD],h:13.5,gap:12,off:2.6,share:.65,north:1200},
  {street:/^Bulevar maršala Tolbuhina/,kinds:[LINDEN,BROAD],h:12.5,gap:11,off:7,share:.65},
  {street:/^Džona Kenedija/,kinds:[LINDEN,BROAD],h:12.5,gap:11,off:4,share:.7},
  {street:/^Bulevar Nikole Tesle/,kinds:[BROAD,PINE,BROAD],h:13,gap:14,off:8,share:.35},
  {street:/^Bulevar Crvene armije/,kinds:[BROAD,LINDEN],h:11,gap:13,off:5,share:.35},
  // Rows that shade the cars parked beside the carriageway.
  {street:/^(Antifašističke borbe|Dušana Vukasovića)/,kinds:[LINDEN,BROAD],h:9,gap:11,off:4,share:.55},
  {street:/^(Vladimira Popovića|Dr Agostina Neta)/,kinds:[LINDEN,BROAD],h:9,gap:13,off:4,share:.42},
  {street:/^(Đorđa Stanojevića|Marka Čelebonovića)/,kinds:[LINDEN,BROAD],h:9.5,gap:11,off:2.6,share:.65},
  {street:/^(Partizanske avijacije|Španskih boraca|Trešnjinog cveta)/,kinds:[LINDEN],h:7,gap:13,off:2.6,share:.35},
  {street:/^(Dr Ivana Ribara|Evropska|Egipatska)/,kinds:[LINDEN,BROAD],h:9.5,gap:13,off:4,share:.4},
  {street:/^(Japanska|Ljubinke Bobić|Vojvođanska)/,kinds:[LINDEN,BROAD],h:9,gap:14,off:4,share:.3},
  {street:/^(Norveška|Nikole Dobrovića)/,kinds:[BROAD],h:12,gap:11,off:2.6,share:.65},
  // Staked saplings on the grass of the new boulevard, nothing on the banks.
  {street:/^(Bulevar heroja sa Košara|Marka Hristića|Balanička)/,kinds:[LINDEN],h:4.6,gap:13,off:2.6,share:.3},
  // The road to Zagreb runs between woods; in the city its banks are open in places.
  {street:/^Bulevar Arsenija Čarnojevića/,kinds:[POPLAR,PINE,BROAD],h:14,gap:11,off:10,share:.4},
  {street:/^Autoput/,kinds:[POPLAR,POPLAR,PINE,POPLAR,BROAD],h:16,gap:9,off:8,share:.8},
  {street:/^Savski nasip/,kinds:[POPLAR,BROAD],h:15,gap:12,off:3.4,share:.8},
  {street:/^Ušće/,kinds:[BROAD,POPLAR],h:12,gap:13,off:3.4,share:.5}
]
const plainRows:Row[]=[
  {street:/./,kinds:[LINDEN],h:10,gap:12,off:3},{street:/./,kinds:[BROAD],h:11,gap:14,off:3.2},
  {street:/./,kinds:[LINDEN,LINDEN,BIRCH],h:9.5,gap:12,off:3},{street:/./,kinds:[LINDEN,LINDEN,BROAD,LINDEN,PLUM],h:8,gap:11,off:3}
]
/** Zemun keeps its closed rows; in the bloks and villages most places are empty. */
const plainShare=(s:Segment)=>village(s.a.x,s.a.z)?.16:s.a.z<-1700&&!blokAt((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2)?.9:.4

/** Shares of [linden, broad, poplar, birch, willow, pine, spruce, plum]. */
type Mix=number[]
const common:Mix=[34,31,9,9,1,10,6,1.5],planted:Mix=[30,28,12,12,0,11,8,1.5],river:Mix=[14,24,26,5,24,4,1,1],young:Mix=[46,18,4,16,0,6,6,5]
interface Planting {mix:Mix;density:number;h:number}
// West to east the bloks go from forty-year-old canopy to open business land.
const lawns:Record<string,Planting>={}
const set=(ids:string,mix:Mix,density:number,h:number)=>{for(const id of ids.split(' '))lawns[id]={mix,density,h}}
set('1 2 3 4 5 7 7a 8 8a 9 9a 9b 11 11a 11b 11c 33 34 37 38',common,.55,1.05)
set('21 22 23 28 29 30 61 62 63 64 45 70 70a 44 49 50 71 72',planted,.45,.95)
set('19a 24 31 32 65 19 20 25 26 W65 12 10 67 68 69',young,.2,.72)
// Meadows between the business bloks.
set('40 41 42 43 66',planted,.08,.8)
const fallback:Planting={mix:common,density:.36,h:.92},fields:Planting={mix:[10,34,30,8,6,2,2,6],density:.06,h:.85},woods:Planting={mix:[10,34,38,4,8,5,1,0],density:1.5,h:1.2}

/** Groves keep back from the main streets, so the slabs show behind the grass. */
const VERGE=15

/** Smooth noise of about one swell per `size` metres. */
export function swell(x:number,z:number,size:number,salt:number){
  x/=size;z/=size
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,s=u*u*(3-2*u),t=v*v*(3-2*v)
  const at=(a:number,b:number)=>{const n=Math.imul(a*374761393+b*668265263+salt*144269,1274126177);return ((n^n>>>13)>>>0)/4294967296}
  return mix(mix(at(i,j),at(i+1,j),s),mix(at(i,j+1),at(i+1,j+1),s),t)
}
function pick(shares:Mix,at:number){
  let sum=at*shares.reduce((a,b)=>a+b)
  for(let i=0;i<shares.length;i++)if((sum-=shares[i])<0)return i===7?PLUM:i
  return LINDEN
}
const height=[13,14,21,12.5,11,12,14.5,0,0,5]
// Crown width as a share of the height, and the leaf tints of each species.
const breadth=[.6,.84,.25,.44,.92,.54,.44,0,0,.7]
const tints:[number,number,number][][]=[
  [[1,1,1],[.9,.96,.9],[1.1,1.03,.85],[1.2,1,.62]],
  [[1,1,1],[1.07,1,.86],[.86,.94,.88],[1.22,1,.6]],
  [[1,1,1],[1.1,1.06,.8],[.95,1.02,1.05]],
  [[1,1,1],[1.12,1.03,.7]],[[1,1,1],[.94,1,1]],
  [[1,1,1],[1.12,1.08,.95]],[[1,1,1],[1.05,1.12,1.2],[.92,1,.82]],
  [[.8,.86,.78],[.95,1,.9]],[[.92,.98,.86],[1.08,1.02,.78],[.8,.9,.84]],
  [[1.45,.42,1.5],[1.2,.38,1.35],[1.6,.5,1.35]]
]

/** Courts, garages, fences and kiosks, found by the 32 m square they reach. */
const reserved=new Map<number,((x:number,z:number)=>boolean)[]>()
function reserve(points:number[],pad:number,test:(x:number,z:number)=>boolean){
  const xs=points.filter((_,i)=>i%2===0),zs=points.filter((_,i)=>i%2===1)
  const a=Math.floor((Math.min(...xs)-pad)/32),b=Math.floor((Math.max(...xs)+pad)/32)
  const c=Math.floor((Math.min(...zs)-pad)/32),d=Math.floor((Math.max(...zs)+pad)/32)
  for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){
    const key=i*65536+j,list=reserved.get(key)
    if(list)list.push(test);else reserved.set(key,[test])
  }
}
const alongLine=(line:number[],x:number,z:number,pad:number,closed:boolean)=>{
  for(let i=closed?0:2,j=closed?line.length-2:0;i<line.length;j=i,i+=2){
    const dx=line[i]-line[j],dz=line[i+1]-line[j+1],t=clamp(((x-line[j])*dx+(z-line[j+1])*dz)/(dx*dx+dz*dz||1))
    if((x-line[j]-t*dx)**2+(z-line[j+1]-t*dz)**2<pad*pad)return true
  }
  return false
}
for(const [,,...ring] of courts)reserve(ring,1.6,(x,z)=>within(ring,x,z)||alongLine(ring,x,z,1.6,true))
for(const ring of sites.garages)reserve(ring,2.4,(x,z)=>within(ring,x,z)||alongLine(ring,x,z,2.4,true))
for(const [,,...line] of sites.walls)reserve(line,1.2,(x,z)=>alongLine(line,x,z,1.2,false))
for(const [,u,v] of sites.spots)reserve([u,v],4,(x,z)=>(x-u)**2+(z-v)**2<16)
const isReserved=(x:number,z:number)=>!!reserved.get(Math.floor(x/32)*65536+Math.floor(z/32))?.some(test=>test(x,z))

export type NoviTree=Plant&{pit?:boolean;bed?:'none'|'grass'|'soil';bedScale?:number}
/** The checks every stem in the city has to pass, whoever plants it. */
export function clearing(block:Block,roads:Roads,tram?:City['trams']){
  const {ox,oz}=block,cells=new Map<number,{x:number;z:number}[]>()
  const lawn=(x:number,z:number)=>{
    if(x<ox||x>=ox+512||z<oz||z>=oz+512)return false
    const p=block.sample(x,z)
    return p===2||p===5
  }
  const lawnAround=(x:number,z:number,r:number)=>lawn(x-r,z)&&lawn(x+r,z)&&lawn(x,z-r)&&lawn(x,z+r)&&lawn(x,z)
  /** Nothing may come nearer to a stem than this. */
  const free=(x:number,z:number,h:number,kerb:number,wall:number,gap:number,verge=0)=>{
    if(x<ox||x>=ox+512||z<oz||z>=oz+512)return false
    const p=block.sample(x,z)
    if(p===3||p===4)return false
    const u=Math.floor(x/8),v=Math.floor(z/8)
    for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const t of cells.get((u+i)*65536+v+j)||[])
      if((t.x-x)**2+(t.z-z)**2<gap*gap)return false
    const ground=roads.land.at(x,z)
    for(const s of roads.grid.at(x,z)){
      const d=d2Seg(s,x,z),half=s.road.width*.5
      if(s.elevated){if(d<(half+.8)**2||Math.min(s.ya,s.yb)-ground<h+2.6&&d<(half+Math.min(4.2,h*.38))**2)return false}
      // Boulevards keep a mown verge; groves begin behind the footpath.
      else if(!s.road.tunnel&&d<(half+(s.road.idx>3?Math.max(kerb,verge):kerb))**2)return false
    }
    // The four corners cover every bucket in reach without building a set.
    let seen:readonly unknown[]|undefined
    for(const a of [-wall,wall])for(const b of [-wall,wall]){
      const bucket=block.walls.at(x+a,z+b)
      if(bucket===seen)continue
      seen=bucket
      for(const w of bucket)if(w.kind==='wall'){
        const dx=w.x2-w.x1,dz=w.z2-w.z1,t=clamp(((x-w.x1)*dx+(z-w.z1)*dz)/(dx*dx+dz*dz||1))
        if((x-w.x1-t*dx)**2+(z-w.z1-t*dz)**2<wall*wall)return false
      }else if((x-w.x)**2+(z-w.z)**2<(w.kind==='box'?Math.max(w.width,w.length)*.5+.9:w.radius+1.1)**2)return false
    }
    // The longer lists of special places come last.
    if(airside(x,z)||isReserved(x,z)||isWell(x,z,3.2)||isMouth(x,z)||noviClear(x,z)||noviEastView(x,z)||oldTownView(x,z)||savaHillsView(x,z)||airportView(x,z)||taxiParkingReserved(x,z)||tram?.containsRail(x,z,2.6,ground)||customGarden(x,z))return false
    return true
  }
  const stand=<T extends {x:number;z:number}>(t:T)=>{
    const key=Math.floor(t.x/8)*65536+Math.floor(t.z/8),cell=cells.get(key)
    if(cell)cell.push(t);else cells.set(key,[t])
    return t
  }
  return {lawn,lawnAround,free,stand}
}
export function plantNovi(block:Block,roads:Roads,tram?:City['trams']){
  const {ox,oz}=block,list:NoviTree[]=[],rng=random(9041+ox*389+oz*37)
  const {lawn,lawnAround,free,stand}=clearing(block,roads,tram)
  const add=(x:number,z:number,species:number,h:number,w:number,hueAt=rng(),turn=rng()*6.283,sink=0)=>{
    const tone=tints[species],hue=tone[Math.floor(hueAt*tone.length)],light=.9+rng()*.18
    const t:NoviTree={x,z,y:roads.land.at(x,z)+CURB-sink,h,w,novi:species===PLUM?LINDEN:species,turn,bed:'none',
      hue:[hue[0]*light,hue[1]*light,hue[2]*light]}
    list.push(t)
    if(species===HEDGE||species===BUSH)return
    stand(t)
    if(block.sample(x,z)===1){t.pit=true;t.bed='soil';t.bedScale=1}
    else if(rng()<.28){t.bed='grass';t.bedScale=.7}
    block.addWall({kind:'pole',id:'novi-tree'+list.length,x,y:t.y,z,radius:clamp(h*(species===POPLAR?.014:.018),.08,.34),height:h*.5})
  }
  const tree=(x:number,z:number,species:number,h:number,{kerb=2.4,wall=4,gap=4.4,edge=3,verge=0}={})=>{
    // Walls across a tile seam are not known here, so groves stop short of it.
    if(x<ox+edge||x>ox+512-edge||z<oz+edge||z>oz+512-edge)return false
    const broad=species===POPLAR&&rng()<.35?1.6:1,w=h*breadth[species]*broad*mix(.88,1.14,rng())
    // A willow hangs to the ground, so its whole crown stays off the lanes.
    if(!free(x,z,h,species===WILLOW?w*.5+.6:kerb,Math.max(wall,w*.4),gap,verge))return false
    add(x,z,species,h,w);return true
  }

  // Trees surveyed one by one take their places first.
  for(const [x,z,h,dy] of customTrees)if(x>=ox&&x<ox+512&&z>=oz&&z<oz+512)add(x,z,h<4.5?PLUM:LINDEN,h,h*.7,0,x+z,-(dy||0))

  // A hedge needs at least three lengths in a row to read as one.
  type Piece=[number,number,number,number,number]
  let run:Piece[]=[]
  const endHedge=()=>{
    if(run.length>2)for(const [x,z,h,hue,a] of run)add(x,z,HEDGE,h,2.54,hue,a,.03)
    run=[]
  }

  // Rows along the streets, on the first grass behind the footway.
  const segments=[...roads.grid.within(ox+256,oz+256,285)]
  const twin=(s:Segment,side:number)=>{
    for(const d of [8,14,20,28]){
      const p=onSeg(s,.5,side*(s.road.width*.5+d))
      for(const q of roads.grid.at(p.x,p.z))if(q.road!==s.road&&q.road.one&&q.road.name===s.road.name&&q.dx*s.dx+q.dz*s.dz<-.6)return true
    }
    return false
  }
  for(const s of segments){
    const r=s.road
    if(s.elevated||r.tunnel||r.bits&8||s.length<3)continue
    const service=r.idx<2,style=random(r.id*31+7),named=service?undefined:rows.find(row=>row.street.test(r.name))
    const row=named??plainRows[Math.floor(style()*plainRows.length)]
    for(const side of [-1,1]){
      const roll=style()
      if(service&&roll<.6||named?.north&&s.a.z>named.north)continue
      const between=!!named&&r.one&&twin(s,side)
      if(between&&!named!.median)continue
      const plan=between?{...row,...named!.median!,off:1.5}:row
      const reach=named?plan.off+8:service?9:7,start=between?1.5:plan.off
      // Car park lanes: a hedge on the rim, or a row that shades the cars.
      if(service&&roll>.8){
        for(let d=1.25;d<s.length;d+=2.5)for(let o=1.6;o<8.1;o+=.8){
          const p=onSeg(s,d/s.length,side*(r.width*.5+o))
          if(!lawn(p.x,p.z)){if(o>7.9)endHedge();continue}
          const q=onSeg(s,d/s.length,side*(r.width*.5+o+.7)),a=-Math.atan2(s.dz,s.dx)
          const end=(k:number)=>lawn(q.x+s.dx*k,q.z+s.dz*k)
          if(end(-1.2)&&end(1.2)&&free(q.x,q.z,1,1.2,1.6,1.2))run.push([q.x,q.z,.95+.08*Math.sin(r.id),.4,a])
          else endHedge()
          break
        }
        endHedge()
        continue
      }
      const phase=(style()*.6+.2)*plan.gap
      let index=Math.ceil((s.along-phase)/plan.gap),kept=0
      for(let d=index*plan.gap+phase-s.along;d<s.length;d+=plan.gap,index++){
        const at=(o:number)=>onSeg(s,clamp(d/s.length),side*(r.width*.5+o))
        const grass=(o:number)=>{const p=at(o);return lawnAround(p.x,p.z,.8)}
        let o=kept&&grass(kept)?kept:0
        for(let k=start;!o&&k<reach;k+=.6)if(grass(k))o=k
        const n=plan.kinds.length,species=plan.kinds[(index%n+n)%n],h=(species===PLUM?4.6:plan.h)*mix(.86,1.12,rng())
        // Some stems were lost and never replanted.
        if(rng()>(plan.share??plainShare(s)))continue
        if(o){kept=o;const p=at(o);tree(p.x,p.z,species,h,{kerb:between?1.3:2.5,wall:3.6,gap:Math.min(5,plan.gap*.7),edge:0})}
        // Paved frontages keep every other tree, in a plain square of soil.
        else if(named&&!between&&named.share!>=.55&&index%2===0){const p=at(plan.off-.6);tree(p.x,p.z,species,h*.85,{kerb:2,wall:3.6,gap:6,edge:0})}
      }
    }
  }
  // Hedges grown together between the rails of the motorway.
  for(const s of segments){
    if(!isMotorway(s.road)||s.elevated||s.dx>0)continue
    const half=s.road.width/2,a=-Math.atan2(s.dz,s.dx)
    for(let d=Math.ceil(s.along/2.5)*2.5-s.along;d<s.length;d+=2.5){
      const at=s.along+d,gap=median(roads,s,d)
      // Gaps where shrubs died, and none at the lamps.
      if(gap===undefined||gap<3.4||swell(at,s.road.id%97,46,8)<.36||Math.abs(at/SPACING-Math.round(at/SPACING))*SPACING<1.6)continue
      const p=onSeg(s,d/s.length,-half-gap/2)
      if(p.x<ox||p.x>=ox+512||p.z<oz||p.z>=oz+512||isMouth(p.x,p.z)||!lawn(p.x,p.z))continue
      add(p.x,p.z,HEDGE,.75+.45*swell(at,3,17,9),2.62,swell(at,5,30,10),a,.08)
    }
  }
  for(const t of block.props.trees){
    // Seeded places thin out like the groves; mapped trees all stand.
    const wild=!t.mapped&&block.sample(t.x,t.z)!==5
    const plan=planting(t.x,t.z,block)
    if(wild&&rng()>plan.density)continue
    const at=swell(t.x,t.z,38,3)*.75+rng()*.25
    // The survey gives a place but seldom a height: beside a street it is that of the row.
    let most=19
    if(t.mapped)for(const s of roads.grid.at(t.x,t.z)){
      const row=rows.find(row=>row.street.test(s.road.name))
      if(row&&d2Seg(s,t.x,t.z)<(s.road.width*.5+14)**2)most=Math.min(most,row.h*1.1)
    }
    const species=pick(plan.mix,at),h=species===PLUM?4.8:Math.min(most,clamp(t.size*1.12,5.5,19)*(species===POPLAR?1.35:1))
    tree(t.x,t.z,species,h,{kerb:1.6,wall:2.6,gap:3.6,verge:wild?VERGE:0})
  }
  // Groves. Broad swells open and close the canopy, and a second noise keeps
  // neighbours of one species together as they were once planted.
  for(let u=2.7;u<512;u+=5.4)for(let v=2.7;v<512;v+=5.4){
    const x=ox+u+(rng()-.5)*4.2,z=oz+v+(rng()-.5)*4.2,chance=rng()
    const cover=clamp((.62*swell(x,z,74,1)+.38*swell(x,z,27,2)-.43)*3)*.6
    if(chance>cover*woods.density||!lawnAround(x,z,1.3))continue
    const wood=block.sample(x,z)===5,plan=wood?woods:planting(x,z,block)
    if(chance>cover*plan.density)continue
    const species=pick(plan.mix,clamp((swell(x,z,31,4)-.14)*1.38)*.8+rng()*.2)
    const h=height[species]*(species===PLUM?1:plan.h)*mix(.75,1.2,rng())
    tree(x,z,species,h,{gap:species===POPLAR||species===PINE||species===SPRUCE?3.4:5.4,wall:4.2,verge:wood?8.5:VERGE})
  }
  // Shrubs gather where the trees do, and beds of them front the lawns.
  for(let u=4;u<512;u+=8)for(let v=4;v<512;v+=8){
    const x=ox+u+(rng()-.5)*7,z=oz+v+(rng()-.5)*7
    if(rng()>.12*clamp((swell(x,z,24,6)-.42)*5)||!lawnAround(x,z,1.9)||!free(x,z,1.6,3,2.6,1.5))continue
    for(let i=0,n=1+Math.floor(rng()*3.4);i<n;i++){
      const a=rng()*6.283,p=x+Math.cos(a)*i*1.3,q=z+Math.sin(a)*i*1.3,w=mix(1.7,3.2,rng())
      if(lawnAround(p,q,w*.42))add(p,q,BUSH,w*mix(.42,.7,rng()),w,rng(),rng()*6.283,.05)
    }
  }
  yards(block,{lawnAround,free},(x,z,kind,h)=>{
    if(kind==='bush')add(x,z,BUSH,h,h*1.5)
    else{const s=kind==='spruce'?SPRUCE:BROAD;add(x,z,s,h,h*(kind==='fruit'?.95:breadth[s]))}
  })
  // Clipped hedges run along some of the slabs, clear of doors and walks.
  const done=new Set<unknown>()
  for(const bucket of block.walls.cells.values())for(const w of bucket){
    if(w.kind!=='wall'||done.has(w))continue
    done.add(w)
    const dx=w.x2-w.x1,dz=w.z2-w.z1,l=Math.hypot(dx,dz)
    if(l<9)continue
    const own=random(Math.round(w.x1*7+w.z1*13)),side=own()
    if(side>.42)continue
    const nx=-dz/l,nz=dx/l,cx=(w.x1+w.x2)*.5,cz=(w.z1+w.z2)*.5
    for(const k of [-1,1]){
      if(!lawn(cx+nx*k*3.6,cz+nz*k*3.6))continue
      const out=2.7+own()*1.5
      for(let d=2.4;d<l-1.2;d+=2.5){
        const x=w.x1+dx*d/l+nx*k*out,z=w.z1+dz*d/l+nz*k*out
        if(Math.floor(d/2.5)%7===5||!lawnAround(x,z,1)||!free(x,z,1,1.6,1.5,1))endHedge()
        else run.push([x,z,.7+side*.8,side*2.3,-Math.atan2(dz,dx)])
      }
      endHedge()
      break
    }
  }
  // The two walks of the Avenue of Peace at Ušće frame an open strip.
  // Fill gaps after the surveyed trees, without changing the other groves.
  if(ox===-2048&&oz===-1536)for(let i=0;i<23;i++)for(const side of [-1,1]){
    const x=-1892+i*10.5,z=-1154-(x+1892)*.113+side*11.3
    if(lawnAround(x,z,1.4))tree(x,z,BROAD,13+swell(x,z,28,3)*4,{gap:6})
  }
  return list
}
/** What grows on the lawn here. The first row by the rivers is willow. */
function planting(x:number,z:number,block:Block):Planting{
  const id=blokAt(x,z)?.id,plan=id&&lawns[id]||(village(x,z)?fields:fallback)
  for(const r of [26,54])for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const u=x+i*r,v=z+j*r
    if(u>=block.ox&&u<block.ox+512&&v>=block.oz&&v<block.oz+512&&block.sample(u,v)===3)return {mix:river,density:Math.max(plan.density,.7),h:1.1}
  }
  return plan
}
