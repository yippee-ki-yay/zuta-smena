import {mix,type Roads} from '../geo'
import {SpanModel,stick,tracks} from './model'

export function oldRail(roads:Roads){
  const m=new SpanModel(roads,-1789.42,780.58,-1548.39,1088.11,[],'Stari železnički most',()=>85.6)
  const b=m.body,f=m.detail,p=m.point
  const gray=0x5a5245,iron=0x544b3c
  m.slab(0,m.length,3.38,1.43,iron)
  // Leave the line closed, with exposed longitudinal steel and works fencing.
  for(const k of [-1,1]){
    const r=k*3.13
    for(let j=0;j<5;j++){
      const d=j*m.length/5,e=(j+1)*m.length/5
      const h=j===0?7.72:8.75
      if(k===1)m.pier(d+1,8.32,4.08,-1.42,0xa2937c,true)
      m.box(b,(d+e)/2,r,h,.53,.59,e-d-.41,gray)
      m.box(b,(d+e)/2,r,.01,.64,.79,e-d-.41,gray)
      for(let i=0;i<11;i++){
        const a=d+.4+i*(e-d-.8)/11,c=d+.4+(i+1)*(e-d-.8)/11
        m.box(b,a,r,h/2,.39,h,.33,iron)
        stick(b,p(a,r,i%2?h:0),p(c,r,i%2?0:h),.32,.348,iron)
        stick(f,p(a,r,i%2?0:h),p(c,r,i%2?h:0),.101,.13,gray)
        if(k===1){
          m.box(b,a,0,h-.33,6.26,.27,.37,iron)
          stick(f,p(a,-r,h-.38),p(c,r,h-.38),.2,.18,gray)
        }
      }
    }
    m.rail(f,0,m.length,k*.72,.16,.097,0x574335)
  }
  m.pier(m.length-1,8.33,4.08,-1.45,0x9e907a,true)
  return m
}
export function newRail(roads:Roads){
  // OSM 41377449 / 41377450, with the long, straight navigation span centred
  // between their tracks rather than on one of the service paths.
  const m=new SpanModel(roads,-2039,973,-1665,1328,[],'Novi železnički most',()=>89.1)
  const b=m.body,f=m.detail,p=m.point
  m.slab(0,m.length,6.42,3.27,0x699398)
  tracks(m,0,m.length,[-2.15,2.15],5.01)
  for(const d of [4,53,110,364,421,478]){
    const tower=d===110||d===364
    m.pier(d,tower?16.52:11.9,tower?6.93:3.21,-3.27,0xa9aaa2,true)
    if(!tower)continue
    for(const k of [-1,1]){
      const r=k*6.71
      m.box(b,d,r,24.21,2.26,55.1,3.73,0xdad8cd,3)
      m.box(f,d,r+k*1.149,25,.17,52,1.16,0x898e88)
      m.box(m.lamps,d,r,52.24,.35,.65,.36,0xff4230)
      for(const side of [-1,1]){
        for(const j of [1,2]){
          const e=d+50.8*j*side
          b.tube(p(d,r,34.6+8.24*j),p(e,r,.15),.201,0x4c5352,8)
          f.tube(p(d,r+k*.39,34.6+8.24*j),p(e,r+k*.39,.15),.125,0x8f9793,6)
          m.box(f,e,r,.54,1.15,1.14,2,0x556465)
        }
      }
    }
    m.box(b,d,0,48.93,14.26,2.87,2.96,0xc8c6ba,3)
    m.box(b,d,0,-.38,15.67,2.91,4.59,0x789599)
  }
  for(let d=0;d<m.length;d+=8.4)for(const k of [-1,1]){
    m.rail(f,d,d+8.4,k*6.2,1.24,.055,0x57605c)
    m.box(f,d,k*6.2,.59,.12,1.28,.12,0x57605c)
  }
  // Follow the actual curving approaches, simplifying only short OSM chords.
  const via=[[[-2783,680],[-2693,710],[-2351,803],[-2243,843],[-2147,893],[-2073,945],[-2039,973]],
    [[-1665,1328],[-1521,1466],[-1480,1500],[-1420,1549],[-1362,1580],[-1294,1602],[-1197,1631]]]
  for(const path of via){
    let from=0
    const total=path===via[0]?path.reduce((n,p,i)=>i?n+Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1]):0,0):0
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],start=from
      from+=Math.hypot(u-x,v-z)
      // From the station the line passes about five metres over Jurija Gagarina
      // and climbs at under one percent to the bridge.
      const q=new SpanModel(roads,x,z,u,v,[],'Approach',d=>total?mix(82.4,89.1,Math.min(1,Math.max(0,(start+d)/total))):89.1)
      q.body=b;q.detail=f
      q.slab(-1,q.length+1,5.94,2.26,0x8b918f)
      // Above Jurija Gagarina, which it crosses at a flat angle, the line stands
      // on pairs of square piers. Those that would stand in a lane are left out.
      if(path===via[0]&&i<3)for(let d=0;d<q.length;d+=25)for(const k of [-3.9,3.9])q.pier(d,1.6,1.6,-2.22,0x8f8a7f,false,k)
      else for(let d=0;d<q.length;d+=58)q.pier(d,7.7,2.86,-2.22)
      for(const k of [-1,1]){
        q.rail(f,0,q.length,k*2.2,.089,.145,0x534b43)
        q.rail(f,0,q.length,k*4.76,6.11,.051,0x516163)
        for(let d=0;d<q.length;d+=38){
          q.box(f,d,k*4.83,3.41,.17,7,.17,0x5d635f)
          q.box(f,d,k*3.72,6.13,2.28,.13,.18,0x656c68)
        }
      }
    }
  }
  return m
}
