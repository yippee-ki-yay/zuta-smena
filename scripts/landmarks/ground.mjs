// Offline landmark baking uses the bilinear height samples of the terrain.
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const root=new URL('../../public/map/',import.meta.url)
const bounds=new URL('coverage.json',root)
const data=gunzipSync(readFileSync(new URL('terrain.bin',root)))
const {west,north,columns,rows}=existsSync(bounds)
  ?JSON.parse(readFileSync(bounds,'utf8')).grid
  :{west:-12288,north:-8192,columns:1409,rows:1281}
if(data.length!==2*columns*rows)throw new Error('Mismatched map grid')
const lerp=(a,b,t)=>a+(b-a)*t
const value=i=>data.readUInt16LE(i*2)
// The streets below are graded in levels.bg (scripts/spans/roadbeds.mjs), by up
// to a metre. Models around [x, z, radius] stand on that ground, as the taxi
// does. Elsewhere the models were fitted to the plain grid.
const graded=[
  [-3540,3560,330], // Požeška
  [-3935,-4255,330], // Gardoš
  [-630,-825,120], // Konak kneginje Ljubice
  [-480,1845,210], // Prokop
  [371,2982,210], // Marakana
  [7462,5103,130],[5635,4015,110], // Mali Mokri Lug
  [-3872,4120,150], // Banovo brdo
  [-1480,7183,110], // Rakovica
]
const CELL=32,STEP=2,UNIT=.005,N=CELL/STEP+1
let relief
function load(){
  const {cells,data,fine=[]}=JSON.parse(gunzipSync(readFileSync(new URL('levels.bg',root))))
  const extra=new Map(fine)
  relief=new Map()
  cells.forEach(([i,j],k)=>{
    const x=(i+.5)*CELL,z=(j+.5)*CELL
    if(!graded.some(([u,v,r])=>Math.hypot(x-u,z-v)<r+CELL))return
    let last=0
    const metres=new Float64Array((CELL+1)**2),pairs=extra.get(k)??[]
    for(let n=0;n<pairs.length;n+=2)metres[pairs[n]]=pairs[n+1]
    relief.set(i+','+j,{base:data[k].map(v=>last+=v),metres})
  })
}
function grid(d,n,u,v){
  const a=Math.min(n-2,Math.floor(u)),b=Math.min(n-2,Math.floor(v)),k=b*n+a
  return lerp(lerp(d[k],d[k+1],u-a),lerp(d[k+n],d[k+n+1],u-a),v-b)
}
function correction(x,z){
  if(!graded.some(([u,v,r])=>Math.hypot(x-u,z-v)<r))return 0
  if(!relief)load()
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),c=relief.get(i+','+j)
  if(!c)return 0
  const u=x-i*CELL,v=z-j*CELL
  return UNIT*(grid(c.base,N,u/STEP,v/STEP)+grid(c.metres,CELL+1,u,v))
}
export function ground(x,z){
  const u=Math.max(0,Math.min(columns-1.0001,(x-west)/16))
  const v=Math.max(0,Math.min(rows-1.0001,(z-north)/16))
  const i=Math.floor(u),j=Math.floor(v),k=i+j*columns,t=u-i
  return 60+.01*lerp(lerp(value(k),value(k+1),t),lerp(value(k+columns),value(k+columns+1),t),v-j)+correction(x,z)
}
export const relative=(x,z,cx,cz)=>ground(x,z)-ground(cx,cz)

// Local pavement under a façade, including all nested translations and
// rotations in the mesh book. The site is placed at terrain + .115 m.
export function survey(m,x,z){
  const datum=ground(x,z)-.02
  m.pavement=(u,v)=>{
    const [a,b,c]=m.here([u,0,v])
    return ground(x+a,z+c)-datum-b
  }
}

// Keep the lintel on the common floor line. Raise the whole sill above
// the uphill jamb, or leave solid masonry where no usable opening fits.
export function opening(m,x,y,z,w,h,clearance=.24){
  if(!m.pavement)return [y,h]
  const top=y+h/2,half=w/2+.12
  const sill=Math.max(y-h/2,clearance+Math.max(m.pavement(x-half,z),
    m.pavement(x,z),m.pavement(x+half,z)))
  return [(top+sill)/2,top-sill]
}
