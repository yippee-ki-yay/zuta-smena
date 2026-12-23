// Street frontages of the Belgrade transport hub. Monotone XZ loops are
// the same in both meshes, the collision generator and the overview map.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ground} from './ground.mjs'
import {pi} from './kit.mjs'
export {ink} from './inscriptions.mjs'
export {pi,tint} from './kit.mjs'

export const silver=0xb1b8b9, cream=0xe0ded3, white=0xfaf3e1, amber=0xffd99e, steel=0x69777d,
  dark=0x303940, blue=0x194578, rubber=0x262931, red=0xc32331
export const sides=[-1,1]
const records=new Map()
for(const tx of [-8,-7,-6,-5])for(const tz of [0,1]){
  const raw=readFileSync(new URL('../../public/map/b/'+tx+'_'+tz+'.bg',import.meta.url))
  for(const [id,levels,dm,,,shape] of JSON.parse(gunzipSync(raw))){
    const loop=Array.isArray(shape[0])?shape[0]:shape
    const p=Array.from({length:loop.length/2},(_,i)=>[tx*512+loop[2*i]/10,tz*512+loop[2*i+1]/10])
    records.set(id,{p,h:dm*.1,levels})
  }
}
export function site(m,x,z){
  const height=ground(x,z)+.115
  return {
    floor:(a,b)=>ground(a,b)-height+.115,
    put:(a,b,t,fn)=>m.at(a-x,0,b-z,t,fn),
    building(id){
      const r=records.get(id)
      if(!r)throw Error('Missing footprint '+id)
      return {...r,p:r.p.map(([a,b])=>[a-x,b-z])}
    },
    atGround(a,b){
      const [dx,h,dz]=m.here([a,0,b])
      return ground(x+dx,z+dz)-height-h+.115
    }
  }
}

export function edge(m,a,b,f){
  const [x,z]=a,[u,v]=b
  const w=Math.hypot(u-x,v-z),yaw=Math.atan2(v-z,u-x)+pi
  m.at((x+u)*.5,0,(z+v)*.5,yaw,()=>f(w))
}
export function edges(m,p,f){
  for(let j=0;j<p.length;j++)edge(m,p[j],p[(j+1)%p.length],w=>f(j,w))
}
export function glass(m,col,x,y,z,w,h){
  m.reflect(()=>m.wall(col,x,y,z,w,h))
}
export function lamp(m,col,x,y,z,w,h){
  m.lit(()=>m.wall(col,x,y,z,w,h))
}

export function door(m,x,z,h=2.65,w=2.22){
  m.box(steel,x,h/2,z,w+.15,h+.08,.19,'bd')
  glass(m,0x304f62,x,h/2,z+.113,w,h-.12)
  if(!m.near)return
  m.box(silver,x,h*.5,z+.124,.062,h,.078,'bdt')
  for(const s of sides){
    m.box(cream,x+.144*s,1.05,z+.222,.04,.71,.062)
    m.wall(silver,x+.25*w*s,1.42,z+.15,w*.47,.063)
    m.wall(steel,x+.25*w*s,.155,z+.15,w*.47,.22)
  }
}

export function planter(m,x,z,width,y=0){
  m.box(0x878381,x,y+.117,z,width,.63,1.38,'d')
  m.box(0xd7d2bc,x,y+.43,z,width+.04,.089,1.42,'d')
  m.box(0x27352b,x,y+.54,z,width-.18,.16,1.28,'d')
  const n=Math.ceil(width/1.02)
  for(let i=0;i<n;i++){
    const h=.21+m.random()*.3
    m.ball(m.shade(0x456233,.35),x+width*((i+.5)/n-.5),y+.52+h*.61,z,.63,h,.6,6,3)
  }
}

export function pole(m,x,z,bottom,h,arms=2){
  m.drum(steel,x,bottom+h/2-.25,z,.095,h+.5,6,.059)
  for(const s of arms===2?sides:[1]){
    m.rod(silver,[x,bottom+h-.64,z],[x+s*.84,bottom+h-.09,z],.037,4)
    m.box(steel,x+s*.83,bottom+h,z,.78,.117,.31)
    m.lit(()=>m.box(0xffebc8,x+s*.85,bottom+h-.076,z,.64,.064,.28,'t'))
  }
}
