// The railway from Novi Beograd station to the tunnel under Bežanijska kosa.
// The height map is flat here, so this raises the embankment, leaves openings
// for the streets below it and digs the cutting in front of the tunnel. Shared
// by the terrain worker, wheels and traffic: no road graph in here. The axis
// follows the two tracks in OpenStreetMap; levels are estimated from the
// headroom of the bridges in street photographs.

type Table=readonly (readonly [number,number])[]
const table=(t:Table,s:number)=>{
  if(s<=t[0][0])return t[0][1]
  for(let i=1;i<t.length;i++)if(s<t[i][0]){
    const [a,u]=t[i-1],[b,v]=t[i]
    return u+(v-u)*(s-a)/(b-a)
  }
  return t[t.length-1][1]
}
const straight=[[-3665,130],[-3918.5,-32],[-4155,-186],[-5005.3,-734.9]]
const bend=[[-4908,-671.9],[-5005.3,-734.9],[-5066.2,-778.7],[-5101.8,-807.3],[-5138,-842.5],[-5161.5,-869.8],[-5178.1,-889.1],[-5211.7,-933.1],[-5238,-969]]
/** Centre between the two running tracks, with the bend at its end rounded. */
const line=straight.slice()
for(let i=1;i<bend.length-2;i++)for(let j=1;j<=4;j++){
  const t=j/4,[a,b,c,d]=[bend[i-1],bend[i],bend[i+1],bend[i+2]]
  line.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)))
}
const N=line.length,along=[0]
const dirs=line.slice(1).map(([x,z],i)=>{
  const dx=x-line[i][0],dz=z-line[i][1],l=Math.hypot(dx,dz)
  along.push(along[i]+l)
  return [dx/l,dz/l,l]
})
/** West face of the station viaduct, and the mouth of the tunnel. */
export const START=-.76,END=along[N-1]
const bent=straight.length-1
let S=0,R=0
/** Leaves the distance along the line in S and to its right, north-east, in R. */
function locate(x:number,z:number){
  let best=Infinity
  const curved=x< -4960
  for(let i=curved?bent-1:0;i<(curved?N-1:bent);i++){
    const [dx,dz,l]=dirs[i],u=x-line[i][0],v=z-line[i][1]
    let t=u*dx+v*dz
    if(t<0&&i)t=0;else if(t>l&&i<N-2)t=l
    const d=(u-dx*t)**2+(v-dz*t)**2
    if(d<best){best=d;S=along[i]+t;R=v*dx-u*dz}
  }
  // On the outside of a bend the nearest point is a corner.
  R=Math.sign(R)*Math.sqrt(best)
}
export function spot(x:number,z:number){locate(x,z);return {s:S,r:R}}
/** The way back: a point beside the line. Bends are mitred. */
export function place(s:number,r=0):[number,number]{
  let i=0
  while(i<N-2&&s>along[i+1])i++
  const [dx,dz,l]=dirs[i],d=s-along[i],t=Math.min(1,Math.max(0,d/l))
  const [ax,az]=dirs[Math.max(0,i-1)],[bx,bz]=dirs[Math.min(N-2,i+1)]
  const mitre=(ux:number,uz:number)=>{const k=1+ux*dx+uz*dz;return [-(uz+dz)/k,(ux+dx)/k]}
  const p=mitre(ax,az),q=mitre(bx,bz)
  return [line[i][0]+dx*d+(p[0]+(q[0]-p[0])*t)*r,line[i][1]+dz*d+(p[1]+(q[1]-p[1])*t)*r]
}
/** Bearing of the line, in the sense of Segment.angle. */
export function bearing(s:number){
  const [ax,az]=place(s-.5),[bx,bz]=place(s+.5)
  return Math.atan2(bx-ax,az-bz)
}

const rails:Table=[[0,83.7],[480,81.85],[957,81.8],[1742,85],[1890,85.55]]
/** Top of the rails. */
export const railTop=(s:number)=>table(rails,s)
/** The formation lies this far below the rails. */
const BED=1.03
export const bed=(s:number)=>railTop(s)-BED
/** Edge of the ballast from the axis: the sidings of the station run out
 * within its first 160 m. */
const northBallast:Table=[[0,26.3],[35,25.3],[79,19.8],[132,9.4],[161,5.8],[300,5],[390,4.3]]
const southBallast:Table=[[0,20.2],[42,19],[75,15.2],[101,12.2],[161,5.9],[219,5.6],[300,4.9],[390,4.3]]
export const ballast=(s:number,north:boolean)=>table(north?northBallast:southBallast,s)
// Half width of the top. It reaches the parapets of the station viaduct, the
// faces of the structure at Bulevar umetnosti and the platforms of the halt.
const crest:Table=[[518,0],[540,13.6],[588,13.6],[610,0],[1468,0],[1482,8.7],[1592,8.7],[1606,0]]
const northEnd:Table=[[0,33],[8,33],[24,0]],southEnd:Table=[[0,26.6],[8,26.6],[24,0]]
export const halfWidth=(s:number,north:boolean)=>Math.max(ballast(s,north)+1.5,table(crest,s),s<24?table(north?northEnd:southEnd,s):0)
// Metres of slope to each metre of height: steeper beside the car parks at the
// station and the houses at the halt.
const northSlope:Table=[[130,1.3],[170,1.6],[1530,1.6],[1556,1.2],[1614,1.2],[1640,1.6]]
const southSlope:Table=[[60,1.2],[110,1.6],[1530,1.6],[1556,1.2],[1614,1.2],[1640,1.6]]
const CUT=1.25,HEAD=14
/** Half width of the concrete channel in front of the tunnel. */
export const CHANNEL=6.2
/** Lowest and highest the ground may lie at this spot beside the line. */
let low=0,high=0,edge=0
function limits(s:number,r:number){
  const north=r>0,h=bed(s)
  edge=Math.abs(r)-halfWidth(s,north)
  const e=Math.max(0,edge)
  low=h-e/table(north?northSlope:southSlope,s)
  high=h+e/CUT
  // The hillside comes down on both sides of the portal.
  if(s>END-HEAD)high=Math.max(high,h+(s-END+HEAD)*.9)
}

// ---- Openings through the bank ------------------------------------------
type Ring=[number,number][]
export interface Opening {
  /** Convex pieces in world coordinates. */
  pieces:Ring[]
  /** The channel of the tunnel is level with the track; streets keep theirs. */
  channel?:boolean
  box:[number,number,number,number]
}
/** Two faces across the line, and where the wing walls beyond them end:
 * [s at the axis, s for each metre of r, s of the ends on the south and north] */
export interface Gap {a:Face;b:Face;half:number;reach:number}
export type Face=[at:number,skew:number,south:number,north:number]
export const gaps={
  omladinskih:{a:[937.2,0,931.2,931.2],b:[975.4,0,981.4,981.4],half:5,reach:17.5},
  tosin:{a:[1720.8,.55,1705.5,1725],b:[1769.8,.62,1764.5,1784],half:5,reach:17},
  umetnosti:{a:[544,0,539,536],b:[584,0,593,592],half:13,reach:26}
} satisfies Record<string,Gap>
export const faceAt=(f:Face,r:number)=>f[0]+f[1]*r
/** Corners of a wing wall: at the bridge and at the foot of the bank. */
export function wing(g:Gap,f:Face,k:number):[[number,number],[number,number]]{
  return [[faceAt(f,k*g.half),k*g.half],[k<0?f[2]:f[3],k*g.reach]]
}
/** Both mouths of the foot tunnel at the halt. */
export const passage={south:1547.5,north:1551.6,half:2,face:13,reach:25}
const openings:Opening[]=[]
function open(pieces:[number,number][][],channel=false){
  const world=pieces.map(p=>p.map(([s,r])=>place(s,r))),all=world.flat()
  const xs=all.map(p=>p[0]),zs=all.map(p=>p[1])
  openings.push({pieces:world,channel,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]})
}
open([[[-40,-60],[START,-60],[START,60],[-40,60]]])
for(const g of Object.values(gaps) as Gap[]){
  const ends=(k:number)=>[wing(g,g.a,k),wing(g,g.b,k)]
  const [[a,A],[b,B]]=ends(-1),[[c,C],[d,D]]=ends(1)
  open([[a,b,d,c],[A,B,b,a],[c,d,D,C]])
}
for(const k of [-1,1]){
  const {half,face,reach}=passage,s=k<0?passage.south:passage.north
  open([[[s-half,k*face],[s+half,k*face],[s+half,k*reach],[s-half,k*reach]]])
}
open([[[END-HEAD,-CHANNEL],[END,-CHANNEL],[END,CHANNEL],[END-HEAD,CHANNEL]]],true)
const inRing=(x:number,z:number,ring:Ring)=>{
  let sign=0
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[j],[bx,bz]=ring[i],c=(bx-ax)*(z-az)-(bz-az)*(x-ax)
    if(sign&&c*sign<0)return false
    if(c)sign=c
  }
  return true
}
const openAt=(x:number,z:number)=>openings.find(({box,pieces})=>x>=box[0]&&x<=box[2]&&z>=box[1]&&z<=box[3]&&pieces.some(p=>inRing(x,z,p)))

// ---- Tošin bunar --------------------------------------------------------
// The height map smears the hill across the street. Its two carriageways are
// level with each other, with the slope of the hill behind the footway.
const lane=[[-5099.6,-972.4],[-5107.6,-925.8],[-5122.2,-838.6],[-5126.2,-817.6],[-5131.9,-787.3],[-5135.8,-768.6]]
/** Level of the street, and how far along its western lanes the bridge is. */
const STREET=77.75,CROSS=146
const fade=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t)
function level(x:number,z:number,y:number){
  let best=Infinity,q=0,t=0,run=0
  for(let i=1;i<lane.length;i++){
    const [ax,az]=lane[i-1],dx=lane[i][0]-ax,dz=lane[i][1]-az,l=Math.hypot(dx,dz)
    let d=((x-ax)*dx+(z-az)*dz)/l
    if(d<0&&i>1)d=0;else if(d>l&&i<lane.length-1)d=l
    const u=x-ax-dx*d/l,v=z-az-dz*d/l,e=u*u+v*v
    if(e<best){best=e;q=Math.sign(v*dx-u*dz)*Math.sqrt(e);t=run+d}
    run+=l
  }
  const far=Math.abs(t-CROSS),flat=19-11*fade((far-14)/30)
  const spare=Math.max(0,q-flat)/2.2+Math.max(0,-19-q)/6+Math.max(0,far-45)/26
  return Math.min(STREET+spare,Math.max(STREET-spare,y))
}
/** Ground with the railway. `side` picks one of the two levels at a wall: 1
 * is the street or channel below, 2 the bank as if nothing cut through it. */
export function railway(x:number,z:number,source:number,side=0){
  // Distance from the long straight; the bend turns away to the north.
  const off=(x+4155)*.5424-(z+186)*.8401
  if(off>110||off< -62||x> -4960&&off>62)return source
  const y=x< -5040&&z> -950&&z< -740?level(x,z,source):source
  locate(x,z)
  if(R>62||R< -62)return y
  // Edges of the openings are tested with a little slack: the ground mesh asks
  // for corners that lie exactly on them.
  if(side===1)return Math.abs(R)<CHANNEL+.2&&S>END-HEAD-.2&&S<END+.02?bed(S):y
  const gap=side?undefined:openAt(x,z)
  if(gap)return gap.channel?bed(S):y
  // The bank runs on a little below the station viaduct, for the mesh only.
  if(S<START-(side?9:0)||S>END-.02)return y
  limits(S,R)
  return y<low?low:y>high?high:y
}
export const nearRailway=(x:number,z:number,size:number)=>x+size> -5270&&x< -3630&&z+size> -1000&&z<200
/** Which side of the walls a spot is on, for normals of the ground mesh. */
export const sideOf=(x:number,z:number)=>openAt(x,z)?1:2
/** Squares round Tošin bunar and the cutting, where the ground bends most. */
export const levelled=(x:number,z:number,size:number)=>x+size> -5230&&x< -5045&&z+size> -960&&z< -750

/** Outline of the ground the bank covers, in pieces along the line. */
export function footprint(land:(x:number,z:number,side:number)=>number){
  const toe=(s:number,k:number)=>{
    for(let r=45;r>5;r-=.75){const [x,z]=place(s,k*r);if(Math.abs(land(x,z,2)-land(x,z,1))>.35)return k*r}
    return k*5.7
  }
  const rows:[number,number,number][]=[]
  for(let s=START;s<END;s+=6)rows.push([s,toe(s,-1),toe(s,1)])
  rows.push([END,-CHANNEL,CHANNEL])
  return rows
}
export const openingsIn=(ox:number,oz:number,size:number)=>openings.filter(({box})=>box[0]<ox+size&&box[2]>ox&&box[1]<oz+size&&box[3]>oz)

// ---- Exact edges in the ground mesh -------------------------------------
type Point=[number,number,number]
/** Splits a triangle of the ground at the edges of the bank and at the walls,
 * so that a coarse mesh follows both. Each part knows its side. `land` gives
 * the height of one side. */
export function carve(tri:Point[],land:(x:number,z:number,side:number)=>number,emit:(a:Point,b:Point,c:Point,side:number)=>void){
  const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2])
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
  const fan=(p:Point[],side:number)=>{for(let i=2;i<p.length;i++)emit(p[0],p[i-1],p[i],side)}
  const lift=(x:number,z:number,side:number):Point=>[x,land(x,z,side),z]
  let bank:Point[][]=[tri.map(([x,,z])=>lift(x,z,2))]
  for(const measure of [()=>S-END+HEAD,()=>edge,(y:number)=>y-low,(y:number)=>y-high]){
    const next:Point[][]=[]
    for(const part of bank)for(const piece of split(part,part.map(([x,,z])=>{locate(x,z);limits(S,R);return measure(land(x,z,1))})))
      if(piece.length)next.push(piece.map(p=>part.includes(p)?p:lift(p[0],p[2],2)))
    bank=next
  }
  // The walls come last and leave the surface as it is. A neighbour that no
  // wall touches then still shares its whole edge, without a crack.
  for(const {box,pieces} of openings){
    if(box[0]>x1||box[2]<x0||box[1]>z1||box[3]<z0)continue
    for(const ring of pieces){
      const rest:Point[][]=[],turn=Math.sign(ring.reduce((n,[x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return n+x*v-u*z},0))
      for(let part of bank){
        for(let i=0;i<ring.length&&part.length;i++){
          const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length],l=Math.hypot(bx-ax,bz-az)*turn
          const [inside,outside]=split(part,part.map(([x,,z])=>((bx-ax)*(z-az)-(bz-az)*(x-ax))/l))
          if(outside.length)rest.push(outside)
          part=inside
        }
        if(part.length)fan(part.map(([x,,z])=>lift(x,z,1)),1)
      }
      bank=rest
    }
  }
  for(const part of bank)fan(part,2)
}
/** Parts of a convex shape where a value is positive and where it is not. */
function split(p:Point[],value:number[]):[Point[],Point[]]{
  const up:Point[]=[],down:Point[]=[],v=value.map(n=>Math.abs(n)<1e-4?0:n)
  if(v.every(n=>n>=0))return [p,down]
  if(v.every(n=>n<=0))return [up,p]
  for(let i=0;i<p.length;i++){
    const j=(i+1)%p.length
    if(v[i]>=0)up.push(p[i])
    if(v[i]<=0)down.push(p[i])
    if(v[i]*v[j]<0){
      const t=v[i]/(v[i]-v[j]),m=p[i].map((n,k)=>n+(p[j][k]-n)*t) as Point
      up.push(m);down.push(m)
    }
  }
  return [up,down]
}
