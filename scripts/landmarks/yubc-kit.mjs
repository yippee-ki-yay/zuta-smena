import {setback} from '../../src/landmarks/setbacks.ts'
// Local survey rings include two blocks with open courts and a T-shaped
// municipal building with three inner windows. Keep all rings intact.
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {heightAt,edges,glass,white,shell,frame,doors,interior} from './pupin-kit.mjs'
import {pane,canopy,hedge,flag} from './blok30-kit.mjs'
import {ink} from './inscriptions.mjs'
export * from './pupin-kit.mjs'
export {pane,canopy,hedge,flag,ink}
const tiles=[[-8,-3],[-7,-4],[-7,-3],[-6,-3]]
const plans=new Map()
for(const [i,j] of tiles){
  const src=new URL(`../../public/map/b/${i}_${j}.bg`,import.meta.url)
  for(const [id,floors,height,,,r,address,shops,,,doors] of JSON.parse(gunzipSync(readFileSync(src)))){
    const rings=Array.isArray(r[0])?r:[r]
    const [p,...holes]=rings.map(loop=>Array.from({length:loop.length*.5},(_,k)=>setback(id,512*i+.1*loop[2*k],512*j+.1*loop[2*k+1])))
    plans.set(id,{id,p,holes,floors,height:height*.1,address,shops:shops||[],doors:doors||[]})
  }
}
export function footprint(m,id){
  const b=plans.get(id)
  if(!b)throw Error('Missing plan '+id)
  const y=b.p.map(([x,z])=>heightAt(m,x,z))
  const low=Math.min(...y),high=Math.max(...y),level=(low+high)*.5
  return {...b,level,low,high,h:level+b.height}
}
export function cap(m,b,h=b.h,col=0x898a87,skin=0xb6b1aa,brick=false){
  m.plan(col,b.p,h-.072,h,col,b.holes)
  for(const p of b.holes){
    edges(m,{p,doors:[]},(i,w)=>{
      m.dressed(()=>m.wall(skin,0,(h+b.low-.85)*.5,0,w,h-b.low+.84),9)
      if(!m.near)return
      const count=brick?7:Math.max(1,b.floors-1)
      const step=(h-b.level-3.778)/count
      for(let j=0;j<count;j++){
        const y=b.level+3.661+(j+.513)*step
        pane(m,0,y,.088,w-.474,step*.553,0x50616a,1.768)
        m.box(brick?0x994849:shell,0,y-.338*step,.158,w,.163,.364,'b')
      }
      if(brick)for(let j=0;j<Math.round(w/4.793);j++){
        const x=-w*.5+2.149+4.721*j
        m.box(0x963941,x,(h+b.level)*.5,.107,.129,h-b.level,.242,'btd')
      }
    })
  }
}
// Tint and louvers vary over the office curtain instead of one enormous pane.
export function curtain(m,w,y,h,n,col=0x507482,pitch=1.67,div=frame){
  const d=(h-y)/n,bays=Math.max(1,Math.round(w/pitch)),width=w/bays
  pane(m,0,(y+h)*.5,.089,w-.091,h-y,col,pitch,div)
  if(!m.near)return
  for(let j=0;j<n;j++){
    const a=y+j*d
    m.wall(div,0,a+.044,.164,w-.049,.087)
    m.wall(div,0,a+.318*d,.158,w-.068,.061)
    for(let i=0;i<bays;i++){
      const u=width*(i+.5-.5*bays),r=m.random()
      if(r<.088){
        const drop=.536+d*m.random()*.575
        m.wall(m.shade(0x809199,.132),u,a+d-.148-drop*.5,.117,width-.148,drop)
      }else if(r>.845)glass(m,u,a+d*.628,.133,width-.13,d*.481,0x638892)
    }
  }
}
export function localBlock(m,u,v,yaw,draw){
  const a=Math.atan2(.533,.846),c=Math.cos(a),s=Math.sin(a)
  m.at(-3500+c*u-s*v,0,-1180+s*u+c*v,a+yaw,draw)
}
export function address(m,b,x){
  const y=heightAt(m,x)
  m.at(x,y,0,0,()=>{
    doors(m,0,.062,.332,3.254,2.936)
    canopy(m,0,3.148,.244,4.817,1.265)
    ink(m,b.address,1.298,2.337,.524,.528,.247,white)
  })
}
export function count(m,w,y,col=0x605950,mode='office'){
  const n=Math.ceil((w-.099)/3.957)
  pane(m,0,y+1.755,.071,w-.218,3.378,0x36474f,1.978)
  if(!m.near)return
  const seed=Math.abs(Math.round(m.pos[0]*3.67+m.pos[2]*7.12))
  for(let i=0;i<n;i++){
    const x=(i+.5-.5*n)*(w-.24)/n
    interior(m,x,y,.112,(w-.24)/n-.356,seed+i*7,mode)
    if((i+seed)%3)m.wall(0x849093,x,y+2.377,.198,(w-.24)/n-.331,.052)
    m.box(col,x-.5*(w-.24)/n,y+1.781,.13,.225,3.861,.359,'btd')
    m.lit(()=>m.wall(0xffdda9,x,y+2.781,.136,1.874,.053))
  }
}
