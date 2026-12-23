// The municipal footbridge meets Ada Mall at its northeast corner. Keep
// supports at mapped access points, clear of both roads and the slip lane.
import {edge} from './banovo-kit.mjs'
import {lerp} from './kit.mjs'

const walk=[[-3285.43,2464.24],[-3282.44,2461.75],[-3279.9,2460.55],[-3238.11,2440.70],
  [-3241.33,2437.60],[-3271.27,2408.75],[-3274.83,2405.31],[-3281.03,2408.49]]
const stone=0xb6b0a3,metal=0x717377,gold=0xc29561

function guards(m,w,h,H,d){
  for(const s of [-1,1]){
    const z=s*d
    if(!m.near){
      const strip=[[0,h,z],[w,H,z],[w,H+1.17,z],[0,h+1.17,z]]
      m.face(0x978b7c,...(s>0?strip:strip.reverse()))
      continue
    }
    for(const r of [.212,.838,1.183])m.rod(metal,[0,h+r,z],[w,H+r,z],.045,4)
    const n=Math.max(2,Math.round(w/.544))
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=t*w,y=lerp(h,H,t)
      m.at(x,y+.58,z,s===1?0:Math.PI,()=>{
        m.wall(i%3?gold:0xb98f5f,0,0,.106,.125,1.679)
        m.face(0xa97f55,[.063,-.84,.106],[.063,-.84,-.061],[.063,.839,-.061],[.063,.839,.106])
      })
    }
    m.lit(()=>m.rod(0xc5b58d,[0,h+.118,z],[w,H+.118,z],.025,4))
  }
}
function span(m,w,h){
  m.box(stone,w/2,h-.35,0,w+.12,.663,3.336)
  if(m.near)m.box(metal,w/2,h-.064,0,w+.08,.13,3.473,'d')
  if(w<5)return
  guards(m,w,h,h,1.624)
  if(m.near)for(const z of [-1.018,1.018])m.box(0x8f897e,w/2,h-.765,z,w,.315,.408,'t')
}

export function footbridge(m,map,grade){
  const h=6.73
  // Thin access deck meets the glazed first floor. The 46 and 42 m spans
  // and stair positions follow the mapped bridge centre lines.
  const p=walk.map(map)
  for(let i=1;i<p.length;i++)edge(m,p[i-1],p[i],w=>span(m,w,h))
  for(const i of [1,3,4,5,6]){
    const [x,z]=p[i]
    if(m.near)m.drum(stone,x,h-.408,z,1.812,.66,9)
  }
  const shafts=[[2,[-3277.75,2464.77]],[4,[-3247.59,2440.55]],[6,walk[7]]]
  for(const [i,pt] of shafts){
    const b=map(pt),base=grade(...b)-.404
    edge(m,p[i],b,w=>{
      if(i!==6)span(m,w,h)
      m.at(w,0,0,0,()=>{
        const top=h+3.676
        m.box(0xa5a59e,0,(base+top)/2,0,3.048,top-base,3.419,'td')
        m.box(0xc7c4b8,0,top+.161,0,3.246,.331,3.658)
        for(const s of [-1,1])m.at(0,0,0,s>0?0:Math.PI,()=>{
          m.reflect(()=>m.wall(0x455765,0,(base+top)/2,1.741,1.985,top-base-.228))
          if(!m.near)return
          for(let k=0;k<6;k++)m.wall(0x363a3c,0,lerp(base,top,(k+1)/7),1.789,2.031,.066)
          for(const x of [-.983,.983])m.box(0x484848,x,(base+top)/2,1.797,.11,top-base,.092,'btd')
          m.lit(()=>m.wall(0xacc6d8,0,h+2.955,1.805,1.472,.082))
        })
      })
    })
  }
  for(const [i,pt]of [[1,[-3274,2477.17]],[4,[-3224.17,2429.55]],[5,[-3252.32,2400.09]]]){
    const b=map(pt),base=grade(...b)+.037
    edge(m,p[i],b,w=>{
      const n=Math.round((h-base)/.164),r=(h-base)/n
      if(m.near){
        for(let j=0;j<n;j++)m.box(stone,(j+.5)*w/n,h-j*r-(.315+r)*.5,0,w/n+.006,.315+r,2.381,'lbdf')
      }else m.face(stone,[0,h,1.19],[w,base,1.19],[w,base,-1.19],[0,h,-1.19])
      m.face(0x898780,[0,h-.31,-1.19],[w,base-.31,-1.19],[w,base-.31,1.19],[0,h-.31,1.19])
      for(const s of [-1,1]){
        const z=s*1.193
        const strip=[[0,h-.31,z],[w,base-.31,z],[w,base+.164,z],[0,h+.164,z]]
        m.face(stone,...(s>0?strip:strip.reverse()))
      }
      guards(m,w,h,base,1.172)
      if(m.near){
        const x=w*.587,y=lerp(h,base,.587)
        m.box(0x918b80,x,(y+base-1.81)/2,0,.635,y-base+1.809,2.088,'td')
      }
    })
  }
}
