import {axis,level} from './jgs-rail-kit.mjs'
import {dark,steel,sides,pi,silver,white,rubber} from './jgs-kit.mjs'

// Station coordinates [chainage, north edge, south edge, north toe,
// south toe]. Match the lateral offset of OSM ways 219897209 and
// 144022115 through the turnout fan. End at the existing most approach.
const rows=[
  [110.6,-42.91,14.41,-42.91,14.41],
  [119.7,-39.39,9.25,-41.62,9.25],
  [151,-36.7,9.25,-40.41,9.39],
  [177.4,-33.39,8.95,-38.5,16.33],
  [204.3,-28.11,4.981,-35.71,16.91],
  [245.9,-21.27,.125,-30.91,12.84],
  [274.7,-17.27,-1.82,-28.42,10.88],
  [316,-16.78,-2.42,-28.27,10.72],
  [361,-16.74,-2.42,-26.32,10.75],
  [403.7,-16.73,-2.41,-25.99,10.929],
  [454,-16.63,-2.32,-28.74,10.94],
  [489.7,-16.42,-2.14,-28.75,10.98],
  [534,-16.06,-2.31,-28.45,11.75],
  [560.9,-16.56,-3.34,-29.91,11.31],
  [594.1,-18.47,-5.71,-31.47,8.81],
  [611,-19.74,-7.31,-33.44,6.52],
  [634,-23.01,-10.51,-33.69,.23],
  [646,-24.79,-12.803,-24.84,-12.73],
  [661.4,-27.27,-15.32],
  [674.778,-29.8523,-17.9723]
]
// Almost level: the line passes low over Jurija Gagarina and climbs to the
// bridge only after it, in src/spans/rail.ts.
const top=x=>-1.1*Math.max(0,Math.min(1,(x-117)/(669-117)))
const bank=0x798755,stone=0x969792,rust=0x715447
const mix=(a,b,t)=>a+(b-a)*t

function batter(m,i,a,b,side){
  const n=side<0?1:2
  const isStone=i<3||i===16
  const count=m.near?Math.ceil((b[0]-a[0])/4.15):1
  for(let j=0;j<count;j++){
    const u=j/count,v=(j+1)/count
    const point=(t,q=0)=>{
      const x=mix(a[0],b[0],t),y=top(x)
      return [x,mix(y-.484,-11.5,q),mix(mix(a[n],b[n],t),mix(a[n+2],b[n+2],t),q)]
    }
    const l=point(u),r=point(v),c=point(u,1),d=point(v,1)
    const face=(col,A,B,C,D)=>side>0?m.face(col,A,B,C,D):m.face(col,B,A,D,C)
    const ledge=([x,y,z],amount)=>[x,top(x)+amount,z]
    if(isStone){
      m.dressed(()=>face(m.shade(stone,.071),c,d,r,l),9)
      if(m.near){
        m.rod(steel,l,c,.055,4)
        m.rod(0xb9b8b0,[l[0],l[1],l[2]+side*.108],[c[0],c[1],c[2]+side*.108],.137,4)
      }
    }else{
      const belt=(x,lo,variation)=>lo+variation*Math.sin(x*3.76)*Math.cos(x*5.46)
      const a0=point(u,belt(l[0],.092,.043)),a1=point(v,belt(r[0],.092,.043))
      const b0=point(u,belt(l[0],.502,.158)),b1=point(v,belt(r[0],.502,.158))
      const c0=point(u,belt(l[0],.793,.057)),c1=point(v,belt(r[0],.793,.057))
      face(m.shade(0x777a5a,.086),a0,a1,r,l)
      face(m.shade(bank,.073),b0,b1,a1,a0)
      face(m.shade(0x637840,.12),c0,c1,b1,b0)
      face(m.shade(0x585e3e,.093),c,d,c1,c0)
      // Maintenance strips and streaks down to the ballast toe.
      if(m.near&&j===1){
        m.rod(0x747366,l,c,.124,4)
        m.rod(0x8e9186,[l[0]-.16,l[1],l[2]],[c[0]-.16,c[1],c[2]],.143,4)
        m.rod(0x8e9186,[l[0]+.16,l[1],l[2]],[c[0]+.16,c[1],c[2]],.143,4)
      }
    }
    face(stone,l,r,ledge(r,.188),ledge(l,.188))
    if(m.near){
      const post=ledge(l,1.131)
      m.rod(steel,l,post,.052,4)
      for(const h of [.617,1.126])m.rod(steel,ledge(l,h),ledge(r,h),.03,4)
      if(j%5===0)m.lit(()=>m.rod(0xb8774d,ledge(l,.291),ledge(l,.427),.075,4))
    }
  }
}

function bridge(m,a,b){
  const edge=(point,idx,d)=>[point[0],top(point[0])+d,point[idx]]
  for(const [u,v] of [[1,2],[2,1]]){
    const A=edge(a,u,0),B=edge(b,u,0),C=edge(b,u,-2.26),D=edge(a,u,-2.26)
    if(u===1)m.face(stone,A,B,C,D)
    else m.face(stone,B,A,D,C)
    if(u===1)m.face(0x777a77,D,C,edge(b,v,-2.26),edge(a,v,-2.26))
    m.rod(dark,edge(a,u,-1.48),edge(b,u,-1.48),.163,4)
    m.rod(steel,edge(a,u,.977),edge(b,u,.977),.062,4)
    if(m.near)for(let i=0;i<4;i++){
      const p=a.map((v,j)=>mix(v,b[j],i/4))
      m.rod(steel,edge(p,u,-.05),edge(p,u,.983),.049,4)
    }
  }
}

function sleepers(m,x,z,u,v){
  const a=top(x),b=top(u)
  const belt=(offset,w,h,color)=>{
    m.face(color,[x,a+h,z+offset+w],[u,b+h,v+offset+w],[u,b+h,v+offset-w],[x,a+h,z+offset-w])
  }
  belt(0,1.551,.044,0x585755)
  if(!m.near)return
  belt(0,1.16,.068,0x726a61)
  for(const d of sides){
    m.rod(rust,[x,a+.131,z+d*.718],[u,b+.131,v+d*.718],.087,4)
  }
  m.rod(dark,[x,a+6.064,z],[u,b+6.064,v],.033,4)
}
function portal(m,a){
  const [x,z,v]=a,w=v-z,y=top(x),mid=(z+v)*.5
  for(const side of sides){
    const offset=side*(w/2-.292)
    m.box(steel,x,y+3.629,mid+offset,.224,7.64,.246)
    if(m.near){
      m.box(stone,x,y+.431,mid+offset,.48,.887,.56)
      m.rod(steel,[x,y+5.582,mid+offset],[x,y+7.179,mid+offset-2.516*side],.083,4)
      m.drum(0x533b36,x,y+6.662,mid+offset-3.14*side,.143,.72,5)
      m.box(steel,x,y+6.214,mid+offset-3.14*side,.133,.094,2.856)
    }
  }
  m.box(steel,x,y+7.321,mid,.162,.225,w)
}
function signal(m,x,z,side){
  m.at(x,top(x),z,side===1?-pi/2:pi/2,()=>{
    m.box(silver,0,1.977,0,.163,4.164,.172)
    m.box(dark,0,4.168,0,.793,1.527,.338)
    for(const k of sides){
      m.rod(rubber,[0,4.16+.364*k,.178],[0,4.16+.364*k,.294],.274,8,.274,true)
      m.lit(()=>m.rod(k===side?k===1?0x2aff81:0xff4c3d:0x291f1b,[0,4.16+.364*k,.297],[0,4.16+.364*k,.336],.179,8,.179,true))
      m.box(dark,0,4.397+.364*k,.331,.495,.074,.486)
    }
    m.box(white,0,1.995,.11,.219,.756,.05)
  })
}
export function approach(m,x,z,west){
  m.at(-3364-x,level(x,z),336-z,axis,()=>{
    const start=west?0:9,stop=west?9:rows.length-1
    for(let i=start;i<stop;i++){
      const a=rows[i],b=rows[i+1],A=top(a[0]),B=top(b[0])
      m.face(0x69676a,[a[0],A,a[2]],[b[0],B,b[2]],[b[0],B,b[1]],[a[0],A,a[1]])
      if(i<17){
        for(const d of sides)batter(m,i,a,b,d)
      }else bridge(m,a,b)
      const onRail=(p,n)=>p[0]<274?(n===1?-6.37:-13.708):
        (p[1]+p[2])*.5+n*(3.347-1.146*Math.min(1,(p[0]-274)/372))
      for(const d of sides)sleepers(m,a[0],onRail(a,d),b[0],onRail(b,d))
      if([2,3,4,5,6,7,8,9,10,11,12,13,14,16].includes(i))portal(m,a)
    }
    if(west){
      // Tapered sidings coalesce into the two through tracks.
      if(m.near)for(const path of [
        [[110.6,-33.9],[132.2,-34.3],[155.5,-32.8],[178.4,-29.8],[205.2,-24.1],[241.8,-16.9],[274.7,-12.5]],
        [[110.6,-26.9],[145.3,-26.1],[172.3,-24],[209.9,-19.5],[241.8,-16.9]],
        [[110.6,7.2],[140.5,7],[168.8,5.4],[211.8,.6],[272.9,-6.2]]
      ]){
        for(let j=1;j<path.length;j++)sleepers(m,...path[j-1],...path[j])
      }
      m.box(stone,111.563,-5.387,-14.285,2,11.479,56.961,'d')
      signal(m,154,2.54,1)
      signal(m,237,-18.307,-1)
    }else{
      // The final short span clears the first pier of the game’s
      // existing Novi železnički most model and its elevated footings.
      m.box(stone,645.6,-6.49,-18.817,2.273,10.46,12.173,'d')
      m.box(0x9a9f99,647.11,-4.04,-18.817,2.8,1.809,10.622)
      signal(m,620,-10.262,-1)
    }
  })
}
