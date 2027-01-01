import data from './airfield.json'

// The paved ground of Aerodrom Nikola Tesla: runways, taxiways and aprons.
// It is level with the roads that cross it. scripts/airport/airfield.py cuts
// the same outline into the surface tiles. Worker code as well.
type Pt=[number,number]
/** `shift`: metres from either end to a displaced threshold. */
export const runways=data.runways as {ref:string;a:Pt;b:Pt;width:number;shift:number[]}[]
export const taxiways=data.taxiways as {ref:string;line:Pt[]}[]
export const ground=data.ground as Pt[][][]
const CELL=32,PAD=1
interface Cell {inside:boolean;edges:number[]}
const pts=ground.flat(2)
const west=Math.min(...pts.map(p=>p[0]))-PAD,east=Math.max(...pts.map(p=>p[0]))+PAD
const north=Math.min(...pts.map(p=>p[1]))-PAD,south=Math.max(...pts.map(p=>p[1]))+PAD
const cells=new Map<number,Cell>()
const key=(i:number,j:number)=>(i+1024)*2048+j+1024
let ready=false
function survey(){
  ready=true
  for(const part of ground)for(const ring of part)ring.forEach((q,i)=>{
    const p=ring[i?i-1:ring.length-1],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/CELL))
    for(let k=0;k<n;k++){
      const at=(t:number):Pt=>[p[0]+(q[0]-p[0])*t/n,p[1]+(q[1]-p[1])*t/n],a=at(k),b=at(k+1)
      for(let i=Math.floor((Math.min(a[0],b[0])-PAD)/CELL);i<=Math.floor((Math.max(a[0],b[0])+PAD)/CELL);i++)
        for(let j=Math.floor((Math.min(a[1],b[1])-PAD)/CELL);j<=Math.floor((Math.max(a[1],b[1])+PAD)/CELL);j++){
          let cell=cells.get(key(i,j))
          if(!cell)cells.set(key(i,j),cell={inside:within((i+.5)*CELL,(j+.5)*CELL),edges:[]})
          cell.edges.push(a[0],a[1],b[0],b[1])
        }
    }
  })
}
function within(x:number,z:number){
  let c=false
  for(const part of ground)for(const ring of part)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c
  }
  return c
}
const FAR=99
/** Metres to the edge of the paving, negative on it. Exact to a metre, and 99 beyond. */
export function airfieldEdge(x:number,z:number){
  if(x<west||x>east||z<north||z>south)return FAR
  if(!ready)survey()
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL)
  let cell=cells.get(key(i,j))
  if(!cell)cells.set(key(i,j),cell={inside:within((i+.5)*CELL,(j+.5)*CELL),edges:[]})
  const e=cell.edges
  if(!e.length)return cell.inside?-FAR:FAR
  // Every edge between here and the middle of the cell changes the side.
  const u=(i+.5)*CELL,v=(j+.5)*CELL
  let c=cell.inside,best=PAD*PAD,near=false
  for(let k=0;k<e.length;k+=4){
    const ax=e[k],az=e[k+1],dx=e[k+2]-ax,dz=e[k+3]-az
    const p=dx*(z-az)-dz*(x-ax)>0,q=dx*(v-az)-dz*(u-ax)>0
    if(p!==q){
      const s=(u-x)*(az-z)-(v-z)*(ax-x)>0,t=(u-x)*(e[k+3]-z)-(v-z)*(e[k+2]-x)>0
      if(s!==t)c=!c
    }
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
    const d=(x-ax-t*dx)**2+(z-az-t*dz)**2
    if(d<best){best=d;near=true}
  }
  const d=near?Math.sqrt(best):FAR
  return c?-d:d
}
/** Whether the paving, or its edge, can lie in this square. */
export const airfieldNear=(x:number,z:number,size:number)=>x+size>west&&x<east&&z+size>north&&z<south

const fence=data.airside as Pt[]
/** Inside the fence nothing grows but grass. */
export function airside(x:number,z:number){
  if(x<west-900||x>east+900||z<north-900||z>south+900)return false
  let c=false
  for(let i=0,j=fence.length-1;i<fence.length;j=i++){
    const a=fence[i],b=fence[j]
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c
  }
  return c
}
