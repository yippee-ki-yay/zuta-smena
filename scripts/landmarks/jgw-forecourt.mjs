// Painted bays and fuel station. All layout values are in metres in the
// axes of the corresponding service lane. Regenerate collision and vehicle
// coordinates with node scripts/landmarks/jgw-forecourt.mjs --layout.
import {readFileSync,writeFileSync} from 'node:fs'
import {pi,sin,cos,tint} from './kit.mjs'
import {ground} from './ground.mjs'
import {light,graphite,steel,soot,word,strip,trim} from './jgw-kit.mjs'

function frame(x,z,a){
  const c=cos(a),s=sin(a)
  return {x,z,a,point:(u,v)=>[x+u*c-v*s,z+u*s+v*c]}
}
const omv=frame(-5468.6,733.2,Math.atan2(-5.2,28.4))
const west=frame(-5334.3,729.03,Math.atan2(-10.04,85.8))
const east=frame(-5247.3,718.78,Math.atan2(-9.34,88.6))
const rows=[],signs=[],boxes=[]
const euro=frame(-6921.1,1234.5,Math.atan2(-11.5,18))
export const euroIslands=[[5.887,5.68],[15.509,5.68],[5.887,12.317],[15.509,12.317]]
for(const [u,v] of euroIslands)boxes.push([...euro.point(u,v),euro.a,4.988,1.43,2.2])
function spaces(f,x,z,n,w,d,list){
  rows.push({f,x,z,n,w,d,list})
}
function sign(f,x,z,a,w,d,h,style){
  const point=f.point(x,z)
  signs.push({point,a:f.a+a,w,d,h,style})
  boxes.push([...point,f.a+a,w,d,h])
}
// Paired 90-degree rows along the two bends of the parking aisle.
// Keep the western entrance and pedestrian cross-passages open.
for(const f of [west,east]){
  const p=f===west?0:1
  for(let j=0;j<2;j++){
    const q=(j+p)%2
    const x=4.34+j*40.58
    const n=14,w=2.646,d=4.787
    spaces(f,x,-9.897,n,w,d,q?[-1,3,9,-12]:[-4,7,9])
    spaces(f,x,-5.049,n,w,d,q?[4,-8,13]:[1,-8,11,-14])
    spaces(f,x,5.046,n,w,d,q?[3,-9,12]:[5,-8,10])
    spaces(f,x,10.167,n,w,d,q?[-2,7,-13]:[2,-5,-10,12])
  }
  sign(f,2.184,-10.872,0,.226,.226,3.461,'P')
  sign(f,42.142,7.79,0,.238,.238,6.396,'light')
}
spaces(omv,-15.68,17.781,6,2.766,4.927,[-1,4,-6])
spaces(omv,5.68,39.627,8,2.641,4.849,[1,-3,5])
spaces(omv,30.47,18.614,3,2.684,4.916,[2,-3])
spaces(omv,91.68,15.188,3,2.618,4.725,[-1,3])
sign(omv,-12.616,-15.477,.51,2.95,.788,8.95,'OMV')
sign(omv,51.416,-13.695,-.442,2.996,.799,7.771,'KFC')
sign(omv,37.144,-6.459,0,.241,.241,6.396,'light')

const navy=0x1a4873,lime=0x91bd3a,red=0xb9292c,white=0xeae6dd
function pylon(m,entry){
  const {h,w,d,style}=entry
  if(style==='light'||style==='P'){
    m.rod(0x657277,[0,.119,0],[0,h,0],.094,6)
    m.box(graphite,0,.52,0,.278,.76,.273,'d')
    if(style==='P')for(const side of [0,pi])m.at(0,h-.595,0,side,()=>{
      m.box(white,0,0,.113,1.138,1.179,.08,'b')
      m.wall(navy,0,0,.161,1.04,1.087)
      word(m,'P',0,0,.187,.786,.788,light,true,.197)
    })
    else for(const s of [-1,1]){
      m.box(steel,s*.612,h-.128,0,1.285,.132,.165)
      m.box(graphite,s*1.248,h-.165,0,.763,.192,.366)
      m.lit(()=>m.box(0xffe4b7,s*1.247,h-.266,0,.691,.057,.321,'t'))
    }
    return
  }
  const fuel=style==='OMV'
  m.box(0x43484a,0,h*.451,0,w*.539,h*.9,d,'d')
  m.box(0x69757a,0,.57,0,w*.687,1.057,d+.123,'d')
  m.box(fuel?navy:red,0,h-1.56,0,w,3.122,d+.128)
  for(const side of [0,pi])m.at(0,0,0,side,()=>{
    const z=d*.5+.084
    if(fuel){
      trim(m,white,0,h-.803,z,w,1.591,.157)
      strip(m,lime,0,h-1.633,z,w,.199)
      word(m,'OMV',0,h-.747,z+.046,w*.843,.812,navy,false,.187)
      word(m,'VIVA',0,h-2.469,z+.055,w*.823,.571,white,true,.17,.111)
      trim(m,navy,0,3.693,z,w*.877,4.247,.165)
      if(m.near)for(let j=0;j<4;j++){
        const y=5.196-.897*j
        m.wall(soot,.325,y,z+.034,1.698,.671)
        m.wall([lime,0x439a78,0xa4b1b6,0x282d32][j],-.819,y,z+.036,.456,.591)
        word(m,['179','194','205','218'][j],.311,y,z+.065,1.38,.436,0xe9eac6)
      }
    }else{
      word(m,'KFC',0,h-1.208,z+.047,w*.886,.982,white,true,.224,.083)
      for(let j=-1;j<=1;j++)strip(m,0xe8d7c6,j*.691,h-.28,z+.024,.354,.555)
      m.wall(0x782224,0,h-2.492,z+.016,w,.938)
      word(m,'DRIVE',0,h-2.482,z+.062,2.473,.394,white)
    }
  })
}

function painter(m,ox,oz,f){
  const datum=ground(ox,oz)
  const pt=(u,v,h)=>{
    const [x,z]=f.point(u,v)
    return [x-ox,ground(x,z)-datum+h,z-oz]
  }
  function slab(col,x,z,w,d,h=.167){
    const a=x-w*.5,b=x+w*.5,c=z-d*.5,e=z+d*.5
    m.face(col,pt(a,c,h),pt(a,e,h),pt(b,e,h),pt(b,c,h))
  }
  function area(col,x,z,w,d){
    const n=Math.ceil(w/5.437),k=Math.ceil(d/5.437)
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      slab(tint(col,1+.018*sin(i*2.21+j*.331)),x+w*(i+.5)/n,z+d*(j+.5)/k,w/n,d/k)
    }
  }
  function arrow(x,z,d){
    const p=(u,v)=>pt(x+d*u,z+d*v,.197)
    slab(0xd4ccb8,x-.467*d,z,2.413,.233,.197)
    m.tri(0xd4ccb8,p(1.936,0),p(.654,-.819),p(.654,.819))
  }
  return {slab,area,arrow}
}
function tarmac(m,ox,oz,petrol){
  const a=0x656a6c,b=0x717371
  if(petrol){
    const {area,slab,arrow}=painter(m,ox,oz,omv)
    // Two islands either side of the existing through lane, drive-in
    // parking at Viva and the loop for the KFC drive-through.
    area(a,-18.3,-17.936,56.974,22.621)
    area(a,-18.3,4.685,48.287,1.883)
    area(a,-18.3,11.412,57.51,11.428)
    area(b,-18.3,22.84,20.467,15.012)
    area(a,26.104,22.84,12.964,15.012)
    area(a,-18.3,37.852,57.368,4.562)
    area(b,2.167,34.501,23.937,3.351)
    area(b,44.71,7.481,11.674,15.158)
    area(b,56.384,7.481,19.499,14.171)
    area(a,90.315,6.48,9.064,14.593)
    area(a,45.026,-15.085,22.016,8.618)
    if(!m.near)return
    for(const v of [-9.46,-2.768,19.257]){
      const x=v>0?14.35:18.91
      arrow(x,v,v< -5?-1:1)
      if(v>0)continue
      for(let j=0;j<9;j++)slab(0xb8b3a4,j*5.571-11,v+3.1,3.362,.113,.19)
    }
    for(const u of [7.746,21.034])for(const v of [5.213,12.679]){
      for(const s of [-1,1]){
        slab(0xd4b248,u,v+s*.964,5.617,.125,.193)
        slab(0xd4b248,u+s*2.743,v,.129,1.994,.193)
      }
    }
    for(let j=0;j<10;j++)slab(0xe8e2d4,32.996,4.15-j*.864,3.188,.42,.197)
    return
  }
  for(const f of [west,east]){
    const {area,slab}=painter(m,ox,oz,f)
    area(0x767878,.188,-26.179,83.414,6.066)
    area(a,.188,-12.143,83.414,9.274)
    area(b,.188,2.882,83.414,10.177)
    if(m.near){
      for(let j=0;j<7;j++)slab(0xd5d1ba,41.72,-4.134-j*1.315,2.691,.592,.209)
      for(let j=0;j<8;j++)slab(0xd5d1ba,41.72,3.332+j*1.28,2.691,.512,.209)
      for(let j=1;j<17;j++){
        slab(0xbab7a8,5.125*j,-23.052,.092,4.689,.197)
        slab(0xbab7a8,5.125*j,-20.723,.799,.092,.197)
      }
    }
  }
}

export function court(m,ox,oz,petrol){
  tarmac(m,ox,oz,petrol)
  for(const {f,x,z,n,w,d} of rows){
    if((f===omv)!==petrol)continue
    const {slab}=painter(m,ox,oz,f)
    for(let i=0;i<n;i++){
      const u=x+i*w
      slab(m.shade(0x63676a,.041),u,z,w,d,.181)
      if(!m.near)continue
      const paint=m.shade(0xd9d5c7,.052)
      for(const s of [-1,1]){
        slab(paint,u,z+s*(d/2-.064),w-.176,.096,.209)
        if(i%4===2)slab(0x515556,u+s*.714,z-.481,.144,1.395,.201)
      }
      slab(paint,u-w/2,z,.103,d,.209)
      if(i===n-1)slab(paint,u+w/2,z,.103,d,.21)
    }
  }
  for(const entry of signs){
    const [x,z]=entry.point
    if((x< -5356)!==petrol)continue
    m.at(x-ox,ground(x,z)-ground(ox,oz),z-oz,entry.a,()=>pylon(m,entry))
  }
}

export function euroCourt(m,ox,oz){
  const {area,slab,arrow}=painter(m,ox,oz,euro)
  area(0x716f6c,-6.367,-5.242,33.671,19.329)
  area(0x6e6f6d,-6.367,19.431,34.168,5.21)
  if(!m.near)return
  for(const [u,v] of euroIslands)for(const s of [-1,1]){
    slab(0xe3c74d,u,v+s*.959,5.577,.121,.19)
    slab(0xe3c74d,u+s*2.73,v,.131,1.995,.19)
  }
  arrow(10.18,8.927,-1)
  arrow(22.671,2.234,-1)
}

function updateLayout(){
  const cars=[]
  for(const {f,x,z,w,list} of rows)for(const k of list){
    const [tx,tz]=f.point(x+(Math.abs(k)-1)*w,z)
    cars.push([tx,tz,f.a+(k<0?pi:0)])
  }
  const file=new URL('../../src/landmarks/jgw.sites.ts',import.meta.url)
  const rounded=a=>'  '+JSON.stringify(a.map(n=>Number(n.toFixed(4))))+','
  const layout=[
    '// BEGIN jgw-forecourt layout',
    'jgwBoxes.push(',...boxes.map(rounded),')',
    'export const jgwParking:[number,number,number][]=[',
    ...cars.map(rounded),']',
    '// END jgw-forecourt layout',
  ].join('\n')
  const src=readFileSync(file,'utf8')
  const output=src.replace(/\/\/ BEGIN jgw-forecourt layout[\s\S]+?\/\/ END jgw-forecourt layout/,layout)
  if(!output.includes(layout))throw Error('Missing jgw-forecourt layout markers')
  writeFileSync(file,output)
}
if(process.argv[1]?.endsWith('jgw-forecourt.mjs')&&process.argv.includes('--layout'))updateLayout()
