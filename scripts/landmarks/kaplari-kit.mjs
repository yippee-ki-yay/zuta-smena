import {setback} from '../../src/landmarks/setbacks.ts'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {heightAt} from './pupin-kit.mjs'
import {ground} from './ground.mjs'
export * from './pupin-kit.mjs'
export {canopy,hedge,pane} from './blok30-kit.mjs'
export {ink} from './inscriptions.mjs'
export {pi,tint} from './kit.mjs'

const plans=new Map()
for(const j of [-1,-2]){
  const src=new URL(`../../public/map/b/-5_${j}.bg`,import.meta.url)
  for(const [id,floors,height,,,ring,address,shops,,,doors] of JSON.parse(gunzipSync(readFileSync(src)))){
    if(Array.isArray(ring[0]))continue
    const p=Array.from({length:ring.length*.5},(_,i)=>setback(id,-2560+.1*ring[2*i],512*j+.1*ring[2*i+1]))
    plans.set(id,{id,p,address,floors,height:height*.1,shops:shops||[],doors:doors||[]})
  }
}
export function footprint(m,id){
  const b=plans.get(id)
  if(!b)throw Error('Not in Blok 21 tiles '+id)
  const grades=b.p.map(([x,z])=>heightAt(m,x,z))
  const low=Math.min(...grades),high=Math.max(...grades)
  const x=b.p.reduce((a,p)=>a+p[0]*.25,0),z=b.p.reduce((a,p)=>a+p[1]*.25,0)
  // Match profiles across a shared party wall. The six identical towers
  // use a common section above their own entrance grades.
  const level=b.floors>10?(high+low)*.5:ground(-2219.9,-433.1)+.148-m.ref[1]
  return {...b,x,z,low,high,level,h:level+(b.floors>10?54.588:15.986)}
}
export const poured=0xb5b2a7,alabaster=0xe4e2d8,iron=0x40454b,soot=0x505453
export function panes(m,x,y,z,w,h,shade,div=2,join=alabaster){
  m.reflect(()=>m.wall(shade,x,y,z,w,h))
  if(!m.near)return
  for(let i=1;i<div;i++)m.wall(join,x+(i/div-.5)*w,y,z+.031,.061,h)
  m.wall(join,x,y-h*.482,z+.033,w,.075)
}
export function drying(m,x,y,z,seed){
  if(!m.near)return
  for(let j=0;j<3;j++){
    const h=[.53,.729,.612][(j+seed)%3]
    m.wall([0xb7a198,0x77868a,0x8b6556,0xe2d4c7,0x516074][(j+seed)%5],x+(j-1)*.413,y-.5*h,z,.362,h)
  }
  m.wall(poured,x,y+.013,z+.019,1.515,.037)
}
export function blower(m,x,y,z){
  if(!m.near)return
  m.box(0xc1bfb4,x,y,z,.773,.456,.312,'b')
  m.wall(0x58605e,x-.119,y,z+.174,.394,.348)
  for(let j=-1;j<=1;j++)m.wall(0x868a80,x-.117,y+.095*j,z+.189,.372,.035)
  m.wall(0x466378,x+.23,y+.1,z+.19,.147,.073)
}
