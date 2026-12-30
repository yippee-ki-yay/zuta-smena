// Sveti Trifun. The circular OSM part is the drum on the same church.
import {pi,range} from './kit.mjs'
import {archWindow,site} from './zemun-kit.mjs'
import {paving,steps} from './istok-kit.mjs'
import {fence,house,power} from './lug-kit.mjs'

const anchor=[5635,4015],ivory=0xf6efe0,trim=0xdfd5c3,zinc=0x646868,gold=0xf1ba46
function dome(m,x,y,z,r){
  m.lathe(zinc,x,y,z,[[r*1.06,0],[r,.11],[r*.92,r*.29],[r*.68,r*.51],[r*.32,r*.64],[0,r*.67]],m.near?24:12)
  const t=y+r*.66
  m.ball(gold,x,t,z,.18,.21,.18,8,4)
  m.box(gold,x,t+.83,z,.119,1.69,.129)
  m.box(gold,x,t+1.14,z,1.03,.117,.13)
  if(m.near)m.box(gold,x,t+1.14,z,.12,.117,.8)
}
function eye(m,x,y,z,r){
  m.rod(0x433933,[x,y,z],[x,y,z+.092],r,20,r,true)
  if(!m.near)return
  m.rod(0x364454,[x,y,z+.095],[x,y,z+.11],r*.84,20,r*.84,true)
  m.box(0x604537,x,y,z+.142,.056,r*2,.07)
  m.box(0x604537,x,y,z+.142,r*2,.056,.07)
}
function vault(m,w,d,y,door){
  const r=w/2
  m.box(ivory,0,(y-1.86)/2,0,w,y+1.86,d)
  m.box(0xaaa198,0,-.32,0,w+.21,2.78,d+.12)
  m.box(trim,0,y-.15,0,w+.3,.34,d+.23)
  m.arch(zinc,0,y,d/2+.12,r,r-.42,.162,d+.24,20)
  for(const a of [0,pi])m.at(0,0,0,a,()=>{
    const z=d/2
    m.archFill(ivory,0,y,z+.02,r,r-.4,20)
    m.arch(trim,0,y,z+.171,r-.29,r-.7,.235,.21,20)
    m.arch(0xebe3d6,0,y,z+.13,r-.84,r-1.21,.16,.17,20,y-.97)
    eye(m,0,y+.35,z+.06,.691)
    if(door||a===pi){
      m.arch(ivory,0,3.91,z+.32,1.24,1.29,.27,.4,14,2.78)
      m.wall(0x533526,0,2.58,z+.085,2.27,2.97)
      m.archFill(trim,0,4.09,z+.067,1.2,1.16)
      if(m.near)for(const s of [-1,1]){
        m.box(0x7b4934,s*.578,2.55,z+.13,1.046,2.59,.1)
        m.box(gold,s*.178,2.43,z+.2,.044,.34,.076)
      }
      steps(m,anchor,3.76,1.11,3.86,1.08,0,z)
    }else for(const x of [-2.4,0,2.4])archWindow(m,x,2.5,z+.075,.91,3.12)
  })
}
function church(m){
  m.at(.1,0,.22,.069,()=>{
    m.at(0,0,0,pi/2,()=>vault(m,7.91,17.08,7.47,false))
    vault(m,7.72,12.69,8.37,true)
    for(const s of [-1,1])for(const t of [-1,1]){
      m.at(s*6.13,0,t*3.97,t===1?0:pi,()=>{
        for(const x of [-1.04,1.04]){
          archWindow(m,x,2.15,.027,.79,2.84)
          archWindow(m,x,5.32,.027,.67,1.16)
          if(m.near)m.arch(trim,x,6.09,.15,.87,.89,.102,.16,9,4.97)
        }
        if(m.near)range(10,-2,2,x=>m.box(trim,x,6.99,.16,.197,.26,.24))
      })
    }
    m.box(ivory,0,10.07,0,7.24,2.92,7.24)
    m.box(zinc,0,11.58,0,7.53,.19,7.53)
    m.drum(ivory,0,13.57,0,3.54,4.48,24)
    for(let i=0;i<12;i++)m.at(0,0,0,i*pi/6,()=>{
      archWindow(m,0,11.79,3.57,.826,2.76,.413,0x4c3d37,0x38434b)
      m.arch(trim,0,14.1,3.68,.61,.65,.139,.37,9,2.37)
      m.arch(ivory,0,15.39,3.62,.79,.81,.22,.46,10)
      if(m.near)eye(m,0,15.29,3.55,.259)
      m.drum(trim,.9,13.22,3.38,.125,3.36,6)
    })
    dome(m,0,15.79,0,3.57)
    m.box(ivory,-6.42,10.06,0,3.74,8.66,3.74)
    for(const y of [11.19,14.29]){
      m.box(trim,-6.42,y,0,4.07,.32,4.07)
      m.box(zinc,-6.42,y+.18,0,4.13,.077,4.13)
    }
    for(let i=0;i<4;i++)m.at(-6.42,0,0,i*pi/2,()=>{
      m.archFill(0x252323,0,12.98,1.91,.66,.67,12,1.51)
      m.arch(trim,0,12.98,2.03,.68,.68,.14,.18,12,1.53)
      if(m.near)range(8,-1.62,1.62,x=>m.box(trim,x,13.98,1.92,.175,.26,.21))
    })
    dome(m,-6.42,14.52,0,1.96)
  })
}
export default function trifun(m){
  church(m)
  const {pose,local}=site(m,anchor)
  local(5631,4004,0,()=>paving(m,anchor,0,0,20,13,0xbeb7ae))
  pose(5636,3999,.06,()=>{
    m.box(ivory,0,1.27,0,4.41,3.42,4.49)
    m.box(zinc,0,3.06,0,4.85,.24,4.88)
    m.drum(ivory,0,4.07,0,1.83,1.84,12)
    for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
      m.arch(trim,0,1.31,2.37,1.26,1.23,.28,.26,12,1.46)
      eye(m,0,4.1,1.82,.395)
    })
    dome(m,0,4.96,0,1.95)
  })
  pose(5625,3997,pi,()=>{
    for(const x of [-2.14,2.14])m.box(trim,x,1.01,0,.58,2.92,.66)
    m.arch(trim,0,2.42,.27,1.93,1.94,.39,.57,18)
    m.arch(zinc,0,2.42,.36,2.32,2.32,.09,.72,18)
  })
  fence(m,anchor,[5616,3997],[5623,3997],0x66504a,1.24,.98)
  fence(m,anchor,[5627,3997],[5642,3997],0x66504a,1.24,.98)
  fence(m,anchor,[5642,3997],[5650,4022],0x66504a,1.24,.98)
  house(m,anchor,422860655,2,3,0xba694e,'',true)
  house(m,anchor,422871811,1,2,0xe0cab1)
  house(m,anchor,423095093,0,2,0xf0d6ac)
  house(m,anchor,422871808,1,2,0xdba27b)
  fence(m,anchor,[5611,3987],[5629,3987],0x63605c,1.6,1.38)
  power(m,anchor,[[5596,3987],[5621,3987],[5641,3986],[5668,3982]])
}
