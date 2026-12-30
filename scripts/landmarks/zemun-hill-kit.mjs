// Installed plot indices count clockwise. The street elevation runs from
// each selected corner back to its predecessor. Fit the ridge to the
// longest wall, keeping the narrow attic gable on the short end.
import {plot} from './zemun-park-kit.mjs'
import {row} from './zemun-row.mjs'
import {iron,site} from './zemun-kit.mjs'

export function houses(m,anchor,list){
  const plans=list.map(([id,c,n,no,tenant,front])=>{
    const {ring}=plot(m,anchor,id)
    let a=0,longest=0
    for(let j=0;j<ring.length;j++){
      const [x,z]=ring[j],[u,v]=ring.at(j-1),d=Math.hypot(u-x,v-z)
      if(d>longest){a=Math.atan2(v-z,u-x);longest=d}
    }
    return [id,c,n,no,tenant,a,front.map(j=>ring.length-1-j),ring.toReversed()]
  })
  row(m,anchor,plans,true)
  if(!m.near)return
  for(const [id,,,,,[j]] of list){
    if(id%3!==0)continue
    const p=plot(m,anchor,id)
    p.face(j,j?j-1:p.ring.length-1,w=>{
      const x=w*.5-.58
      m.rod(iron,[x,3.23,0],[x,3.23,.99],.033,6)
      m.rod(iron,[x,2.81,0],[x,3.23,.64],.032,5)
      m.drum(iron,x,3.11,.84,.246,.207,6,.073)
      m.lit(()=>m.drum(0xffdfb2,x,2.83,.84,.104,.345,6,.17))
      m.drum(iron,x,2.61,.84,.047,.137,6,.141)
    })
  }
}

// Span the road only above headroom. Heights at both poles follow grade.
export function lines(m,anchor,pairs){
  if(!m.near)return
  const {vertex}=site(m,anchor)
  for(const [x,z,u,v] of pairs){
    const a=vertex(x,z,5.57),b=vertex(u,v,5.37)
    for(const p of [a,b])m.rod(0x574133,[p[0],p[1]-5.97,p[2]],p,.073,6)
    for(const k of [0,.216]){
      let prev=a
      for(let i=1;i<=9;i++){
        const t=i/9,next=a.map((q,j)=>q+(b[j]-q)*t-(j===1?t*(1-t)*(2.11+k*5):0))
        m.rod(iron,prev,next,.019,4)
        prev=next
      }
    }
  }
}
