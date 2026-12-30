// Masarikov trg and Veliki trg. The open rows alternate with backed shops
// on the diagonal. The smaller bank below the church has folding green tops.
import {stands,market,pitch,angle,taps} from '../../src/landmarks/zemun-centre.ts'
import {site,iron,sides} from './zemun-kit.mjs'
import {lerp} from './kit.mjs'
import {up} from './monument-kit.mjs'
import {heaps,flowers} from './pijaca-kit.mjs'
const anchor=[-3636,-3881],metal=0x424b47,wood=0xb7915d,green=0x248578
function counter(m,index,type){
  const kiosk=type===2,folding=type===3
  const color=kiosk?0x5d625d:folding?green:[0xb26044,0xac5a38,0xab593d,0x9a5036][index%4]
  const h=folding?2.199:2.458,r=kiosk?1.67:1.482
  m.box(folding?green:wood,0,.345,0,2.72,1.18,1.432,'d')
  m.box(0xaeb4b2,0,.983,0,2.792,.091,1.58)
  if(kiosk)m.box(0xe1d7ba,0,1.168,-.63,2.793,2.823,.159)
  // Slightly pitched metal roofs on black square tube frames.
  m.at(0,h,0,0,()=>{
    for(const s of sides){
      const a=[-1.502,0,s*r],b=[1.502,0,s*r],c=[1.502,.231,0],d=[-1.502,.231,0]
      up(m,color,a,b,c,d)
      if(m.near){
        m.face(0xb3b8ab,...(s<0?[a,b,c,d]:[d,c,b,a]).map(([x,y,z])=>[x,y-.046,z]))
        m.box(color,0,-.037,s*r,3.004,.136,.079)
      }
    }
  })
  if(!m.near)return
  for(const s of sides){
    for(const v of sides)m.box(metal,s*1.356,1.11,v*.687,.062,2.996,.059)
    m.box(iron,0,.219,s*.743,2.76,.067,.063)
    if(!folding)m.finish('boards',()=>m.wall(wood,0,.587,.728*s,2.57,.624))
    m.box(iron,s*1.368,h,-.017,.076,.086,2*r)
  }
  // The mobile stands have wheel rims and curved rails above the wood panels.
  if(type<2)for(const s of sides){
    m.arch(metal,0,1.183,s*.724,1.342,1.165,.045,.052,8)
    for(const t of sides)m.rod(metal,[s*1.071,.225,t*.693],[s*1.071,.225,t*.813],.241,7,.241,true)
  }
  if(kiosk){
    m.finish('shelves',()=>m.wall(0xece4d0,0,1.729,-.528,2.594,1.426))
    m.box(index%2?green:0x814331,0,2.194,1.501,2.864,.489,.089)
  }
  if(index%11===0)return
  if(index%17===0)m.at(-1.231,1.029,-.921,0,()=>flowers(m,2.456,0,.289))
  else{
    heaps(m,index,0,1.055)
    if(index%3===0){
      m.box(0x513c2e,.685,1.328,.357,.057,.523,.033)
      m.box(0xede1a3,.685,1.501,.357,.41,.231,.04)
      for(const x of [.602,.676,.747])m.wall(iron,x,1.51,.39,.035,.116)
    }
    if(index%4===1)m.finish('canvas',()=>m.box(green,0,.792,.814,2.727,.399,.052))
  }
}
export default function marketSquare(m){
  const {pose,vertex}=site(m,anchor)
  // Use a regular paving grid with dark bands. Subdivide to follow the
  // same terrain as the market tables rather than bridging the whole slope.
  const tile=(x,z)=>vertex(...market(x,z),.057)
  const slab=(a,b,lo,hi,endLo,endHi)=>{
    const n=Math.ceil((b-a)/3.17),k=Math.ceil((hi-lo+endHi-endLo)/6.32)
    const p=(i,j)=>tile(lerp(a,b,i/n),lerp(lerp(lo,endLo,i/n),lerp(hi,endHi,i/n),j/k))
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const col=m.shade((j%4===2&&a<0)?0x998f83:0xc0b6a6,.052)
      up(m,col,p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j))
    }
  }
  slab(-40,4,-8,33,-11.66,35.8)
  slab(4,118,-11.66,1.364,-40.1,1.83)
  slab(118,161,-40.1,1.83,-40.1,1.83)
  slab(129,154,-61,-40.1,-62,-40.1)
  pose(...taps,angle,()=>{
    const marble=0x9c9b94
    m.drum(marble,0,.067,0,4.91,.129,10)
    m.box(0x766b61,0,.834,-.441,5.678,1.714,.414)
    m.drum(0xc0b9aa,0,.359,.316,2.227,.713,24)
    m.drum(0x537c78,0,.721,.316,1.913,.062,24)
    for(const x of [-1.42,-.71,0,.71,1.42]){
      m.rod(0xac8348,[x,1.232,-.319],[x,1.232,.232],.074,6)
      m.rod(0xa2ccdf,[x,1.232,.212],[x,.764,.353],.022,4)
    }
  })
  for(const [k,[u,v,n,a,type]] of stands.entries()){
    for(let j=0;j<n;j++){
      const pt=market(u+j*pitch*Math.cos(a),v+j*pitch*Math.sin(a))
      pose(...pt,angle+a,()=>counter(m,k*13+j,type))
    }
  }
}
