// Old Zemun. Keep the street wall and collision ring
// on the same surveyed footprint, including the school courtyard.
import {setback} from '../../src/landmarks/setbacks.ts'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {range,tint,pi} from './kit.mjs'
import {site,sides,iron,archWindow} from './zemun-kit.mjs'
const plots=new Map()
for(const i of [-8,-7])for(const j of [-7,-8,-9]){
  const path=new URL(`../../public/map/b/${i}_${j}.bg`,import.meta.url)
  for(const [id,,,,,r] of JSON.parse(gunzipSync(readFileSync(path)))){
    plots.set(id,(Array.isArray(r[0])?r:[r]).map(loop=>Array.from({length:loop.length/2},(_,k)=>
      setback(id,loop[2*k]/10+512*i,loop[2*k+1]/10+512*j))))
  }
}
export function plot(m,anchor,id){
  const [ring,...inside]=plots.get(id),place=site(m,anchor)
  const local=loop=>loop.map(([x,z])=>[x-anchor[0],z-anchor[1]])
  // The indexed edge runs from left to right as seen from the street.
  function face(i,j,fn,loop=ring){
    const [x,z]=loop[i],[u,v]=loop[j],a=Math.atan2(v-z,u-x)
    const cx=(x+u)/2,cz=(z+v)/2,y=place.height(cx,cz)
    const grade=t=>place.height(cx+t*Math.cos(a),cz+t*Math.sin(a))-y
    place.pose(cx,cz,a,()=>fn(Math.hypot(u-x,v-z),grade))
  }
  function shell(c,h){
    const y=place.height(...ring[0])
    m.plan(c,local(ring),y-1.45,y+h,0x8b6855,inside.map(local))
  }
  function courtyard(fn){
    for(const loop of inside)for(let i=0;i<loop.length;i++)face((i+1)%loop.length,i,fn,loop)
  }
  return {face,shell,place,courtyard,ring}
}
export const ivory=0xfff6e7,shadow=0x807567,oak=0x49362a
export function pane(m,x,y,w,h,{arch=0,frame=ivory,trim=ivory,bays=3,blind=false}={}){
  const glass=m.shade(0x495b68,.185)
  if(arch)archWindow(m,x,y,.036,w,h,arch,frame,glass,bays)
  else m.wall(0x303739,x,y+h/2,.038,w+.12,h+.12)
  if(!m.near)return
  const a=h-arch
  if(!arch){
    m.reflect(()=>m.wall(glass,x,y+h/2,.065,w,h))
    for(const s of sides)m.box(tint(trim,.89),x+s*(w/2+.084),y+h/2,.062,.14,h+.21,.155,'bd')
    m.box(trim,x,y+h+.08,.057,w+.31,.123,.163,'b')
  }else m.arch(trim,x,y+a,.144,w*.5,arch,.114,.133,12,a)
  if(blind)m.wall(0x999992,x,y+a*.85,.104,w-.09,a*.26)
  range(bays+1,x-w/2+.045,x+w/2-.045,u=>m.wall(frame,u,y+a/2,.137,.074,a))
  for(const t of [.014,.72,.984])m.wall(frame,x,y+t*a,.14,w,.077)
  m.box(tint(trim,.93),x,y-.08,.116,w+.45,.136,.314,'b')
  m.wall(shadow,x,y-.169,.035,w+.29,.046)
}
export function portal(m,x,w,h,trim=ivory){
  m.wall(0x221e1e,x,h/2-.1,.062,w+.24,h+.29)
  if(!m.near)return
  for(const s of sides){
    m.box(trim,x+s*(w/2+.16),h/2,.11,.205,h+.27,.245,'bd')
    const u=x+s*w*.249
    m.wall(oak,u,h/2,.081,w*.48,h)
    for(const f of [.18,.53])m.box(0x624535,u,h*f,.114,w*.38,h*.29,.047,'b')
    m.wall(0x26343b,u,h*.845,.123,w*.39,h*.217)
    m.box(0xd8b363,x+s*.109,1.06,.179,.055,.313,.069)
  }
  m.box(trim,x,h+.2,.115,w+.79,.243,.338,'b')
  m.box(shadow,x,.039,.232,w+.39,.093,.48,'bd')
}
export function balcony(m,x,y,w,stone=false){
  const trim=stone?0xd2baa0:iron
  m.box(0xb6a089,x,y,.54,w,.224,1.14,'b')
  if(!m.near)return
  m.box(trim,x,y+1.05,1.05,w,.104,.13)
  range(Math.floor(w/(stone?.32:.135)),x-w/2+.08,x+w/2-.08,u=>{
    if(stone)m.lathe(trim,u,y,1.04,[[.12,.11],[.06,.32],[.129,.61],[.071,.84],[.096,1.01]],6)
    else m.wall(iron,u,y+.565,1.058,.03,.91)
  })
  for(const s of sides){
    m.box(trim,x+s*(w/2-.07),y+1.05,.54,.116,.104,1.06)
    m.box(trim,x+s*(w/2-.09),y+.57,1.04,stone?.26:.081,1.03,stone?.24:.083)
    m.rod(0xb39b82,[x+s*w*.38,y-.72,.04],[x+s*w*.38,y-.12,.92],.125,6)
  }
}
export function roundel(m,x,y,r,col=iron){
  m.arch(col,x,y,.171,r,r,.064,.055,16,0,0,pi*2)
}

// Simple service windows for the less visible yards. Keep the glass inset
// from the ends of each mapped wall, including narrow rear extensions.
export function yard(m,w,levels){
  if(!m.near||w<2.85)return
  const n=Math.max(1,Math.floor(w/3.13)),end=w*.5*(1-1/n)
  range(n,-end,end,x=>{
    for(const y of levels){
      m.wall(0xd5c7b9,x,y,.036,1.72,2.16)
      m.reflect(()=>m.wall(0x53626c,x,y,.067,1.46,1.92))
      m.wall(ivory,x,y,.096,.069,1.92)
      m.wall(ivory,x,y+.39,.097,1.46,.068)
      m.box(0xbba999,x,y-1.03,.078,1.82,.111,.24,'b')
    }
  })
}
