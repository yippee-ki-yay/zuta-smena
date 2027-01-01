// Fine corrections to the 16 m height map around bridges, on a 2 m grid.
// Streets follow their solved heights with a level cross-section, and the
// ground under a deck stays below its lanes.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {closestT,d2Seg,mix,clamp,Buckets} from '../../src/geo.ts'
import {extents} from '../../src/spans/decks.ts'
import {across} from '../../src/spans/underpass.ts'
import {across as offAxis,along as onAxis} from '../../src/motorway/cut.ts'
import {underDeck} from '../../src/motorway/crossings.ts'
import {RELIEF_STEP as STEP,RELIEF_CELL as CELL,RELIEF_UNIT as UNIT} from '../../src/spans/levels.ts'

const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Shaped by hand together with its retaining wall in src/spans/brankova.ts.
export const settled=(x,z)=>x>-672&&x<-505&&z>-618&&z<-476
// The junction and the motorway cut at Autokomanda are already at their real
// level (src/spans/underpass.ts). The decks between them may move, and so may
// the slip road along the far side, which the map leaves too high to pass.
const junction=(x,z)=>x>400&&x<710&&z>1890&&z<2205&&across(x,z)>-19
export const grounded=(x,z)=>junction(x,z)&&across(x,z)<9
// Streets on the level ground north of the cut rise a little to meet the decks.
export const plateau=(x,z)=>junction(x,z)&&across(x,z)>=9
const along=(x,z,p)=>{
  const dx=p.bx-p.ax,dz=p.bz-p.az
  return clamp(((x-p.ax)*dx+(z-p.az)*dz)/(dx*dx+dz*dz||1))
}
export function carve(roads,decks,streets){
  const land=roads.land,near=new Buckets(32),grid=new Buckets(32)
  for(const s of decks)near.insert(s,s.a.x,s.a.z,s.b.x,s.b.z,46)
  const flat=(x,z)=>{
    let d=1e9
    for(const s of near.at(x,z))d=Math.min(d,Math.sqrt(d2Seg(s,x,z))-s.road.width/2)
    return 1-fade((d-14)/26)
  }
  const cells=new Set()
  streets=streets.filter(p=>!settled((p.ax+p.bx)/2,(p.az+p.bz)/2))
  decks=decks.filter(s=>!settled((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2))
  const mark=(x0,z0,x1,z1,m)=>{
    for(let i=Math.floor((Math.min(x0,x1)-m)/CELL);i<=Math.floor((Math.max(x0,x1)+m)/CELL);i++)
      for(let j=Math.floor((Math.min(z0,z1)-m)/CELL);j<=Math.floor((Math.max(z0,z1)+m)/CELL);j++)cells.add(i+','+j)
  }
  for(const p of streets){
    const held=p.held=grounded(p.ax,p.az)&&grounded(p.bx,p.bz)
    p.fa=held?0:flat(p.ax,p.az);p.fb=held?0:flat(p.bx,p.bz)
    p.la=land.at(p.ax,p.az);p.lb=land.at(p.bx,p.bz)
    if(Math.max(Math.abs(p.da),Math.abs(p.db))<.012&&Math.max(p.fa,p.fb)<.02)continue
    p.reach=p.hw+4+2.6*Math.max(Math.abs(p.da),Math.abs(p.db))
    grid.insert(p,p.ax,p.az,p.bx,p.bz,p.reach+1)
    mark(p.ax,p.az,p.bx,p.bz,p.reach+1)
  }
  const slabs=new Buckets(32)
  for(const s of decks){slabs.insert(s,s.a.x,s.a.z,s.b.x,s.b.z,s.road.width/2+4);mark(s.a.x,s.a.z,s.b.x,s.b.z,s.road.width/2+4)}
  const anchored=n=>n.links.some(q=>!q.elevated)
  function delta(x,z){
    if(settled(x,z))return 0
    const base=land.at(x,z)
    let sum=0,weight=0,top=0
    const beside=[]
    const level=[]
    for(const p of grid.at(x,z)){
      const t=along(x,z,p),d=Math.hypot(x-mix(p.ax,p.bx,t),z-mix(p.az,p.bz,t))-p.hw
      // The retaining bank keeps its shape below a street that was raised.
      if(!p.held&&grounded(x,z)&&across(x,z)>0&&(d>.4||land.at(mix(p.ax,p.bx,t),mix(p.az,p.bz,t))-base>1))continue
      const own=mix(p.da,p.db,t),f=mix(p.fa,p.fb,t)
      const cx=mix(p.ax,p.bx,t),cz=mix(p.az,p.bz,t)
      const want=own+f*(land.at(cx,cz)-base)
      const w=1-fade((d-.9)/(3.4+2.6*Math.abs(own)))
      const street=land.at(cx,cz)+own
      if(w<=0)continue
      // Inside a carriageway its own height rules over any neighbour's slope.
      // Past its end the next piece of the street knows the grade better.
      const dx=p.bx-p.ax,dz=p.bz-p.az,l=Math.hypot(dx,dz)||1,run=((x-p.ax)*dx+(z-p.az)*dz)/l
      const past=Math.max(0,-run,run-l),off=Math.abs((x-p.ax)*dz-(z-p.az)*dx)/l-p.hw
      const gap=off<=0&&past<=0?off:Math.hypot(Math.max(0,off),past)
      if(Math.min(d,gap)<.35)level.push(street)
      if(gap<2.9)beside.push([gap,street])
      const k=w**3/(.05+Math.max(0,d-.2))**2/(1+4*past*past);sum+=k*want;weight+=k;top=Math.max(top,w)
    }
    let y=base+(weight?sum/weight*top:0)
    // Ground within one sample of a carriageway is level with it, so that the
    // bank up to a higher street starts beside the lane and not inside it.
    // Where two are closer than that, each keeps its own side.
    beside.sort((a,b)=>a[0]-b[0])
    if(beside.length&&(Math.abs(y-beside[0][1])>.6||beside[0][0]>.35&&beside.some(b=>Math.abs(b[1]-beside[0][1])>.9)))y=beside[0][1]
    for(const s of slabs.at(x,z)){
      const t=closestT(s,x,z),{left,right}=extents(s)
      const side=(x-s.a.x)*-s.dz+(z-s.a.z)*s.dx,run=(x-s.a.x)*s.dx+(z-s.a.z)*s.dz
      if(side<-s.road.width/2-left-.6||side>s.road.width/2+right+.6)continue
      if(run<0&&anchored(s.a)||run>s.length&&anchored(s.b)||run<-1||run>s.length+1)continue
      const deck=roads.height(s,t)
      // A street that joins the deck keeps its own surface.
      if(level.some(v=>Math.abs(v-deck)<.8))continue
      // Nor does a shoulder dig into a street that runs higher beside it.
      if(beside.some(b=>b[1]>deck-.5&&Math.abs(side)>s.road.width/2+(b[0]<.3?.3:1.5)))continue
      const end=Math.min(anchored(s.a)?run:9,anchored(s.b)?s.length-run:9)
      y=Math.min(y,deck-.02-.32*Math.min(1,Math.max(0,(end-.4)/3.6)))
    }
    // The bank below a boulevard over the motorway ends at its abutment.
    if(underDeck(x,z,4)&&Math.abs(offAxis(x,z))<(onAxis(x,z)>3800?19:onAxis(x,z)>2700?22.5:24.5))y=Math.min(y,base)
    return y-base
  }
  const n=CELL/STEP+1,memo=new Map()
  // The ground meets the end of a deck exactly. Between samples it bends with
  // the map, so where a bank starts right there, shift the four around it.
  const ends=new Map(decks.flatMap(s=>[[s.a,s.ya],[s.b,s.yb]]).filter(([n])=>anchored(n)&&!grounded(n.x,n.z)))
  for(const [p,y] of ends){
    const i=Math.floor(p.x/STEP),j=Math.floor(p.z/STEP),u=p.x/STEP-i,v=p.z/STEP-j
    const at=[[i,j,(1-u)*(1-v)],[i+1,j,u*(1-v)],[i,j+1,(1-u)*v],[i+1,j+1,u*v]]
    const d=at.map(([gx,gz])=>delta(gx*STEP,gz*STEP))
    const off=y-land.at(p.x,p.z)-d.reduce((n,e,k)=>n+e*at[k][2],0)
    if(Math.abs(off)<.03||Math.abs(off)>.6)continue
    const share=at.reduce((n,q)=>n+q[2]**2,0)
    at.forEach(([gx,gz,w],k)=>memo.set(gx+'_'+gz,Math.round((d[k]+off*w/share)/UNIT)))
  }
  const out={cells:[],data:[]}
  let low=0,high=0
  for(const key of [...cells].sort()){
    const [i,j]=key.split(',').map(Number),data=[]
    let any=false,last=0
    for(let b=0;b<n;b++)for(let a=0;a<n;a++){
      const gx=i*(n-1)+a,gz=j*(n-1)+b,k=gx+'_'+gz
      let v=memo.get(k)
      if(v===undefined){v=Math.round(delta(gx*STEP,gz*STEP)/UNIT);memo.set(k,v);low=Math.min(low,v*UNIT);high=Math.max(high,v*UNIT)}
      if(v)any=true
      data.push(v-last);last=v
    }
    if(any){out.cells.push([i,j]);out.data.push(data)}
  }
  console.log('ground moves',low.toFixed(2),'to',high.toFixed(2),'m')
  return out
}

// Both post-processing passes update this same sparse grid.
export function writeChanges(change){
  const N=CELL/STEP+1
  const source=JSON.parse(gunzipSync(readFileSync('public/map/levels.bg')))
  const cells=new Map(source.cells.map(([i,j],k)=>{let last=0;return [i+','+j,{i,j,v:source.data[k].map(d=>last+=d)}]}))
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
}
