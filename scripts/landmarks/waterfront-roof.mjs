import {tau,pi,cos,sin,lerp,range,rad} from './kit.mjs'
import {along,strip,glassPane,sides,steel,silver,cream,black,stone,brass,lit} from './waterfront-kit.mjs'
import {link,mall} from './waterfront-plan.mjs'

const rib=0x969ca0,linen=0xcbd7df
function rotunda(m){
  // Glass dome 972051365. Centre and 47.4 m diameter from the facade plan.
  m.at(-1075.69,17.84,627.866,0,()=>{
    const n=m.near?48:24
    m.drum(0x60646a,0,.324,0,24.086,.762,n)
    m.drum(steel,0,.797,0,23.86,.381,n)
    m.lit(()=>m.drum(0xedc78c,0,.879,0,23.921,.136,n))
    const p=(a,f,h=0)=>[23.644*f*sin(a),1.014+4.15*(1-f*f)+h,23.644*f*cos(a)]
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=a+tau/n
      const count=m.near?7:3
      const c=m.shade(0xd6d9d4,.073)
      for(let j=0;j<count;j++){
        const f=j/count,t=(j+1)/count
        const A=p(a,f),B=p(a,t),C=p(b,t),D=p(b,f)
        m.reflect(()=>m.face(c,A,B,C,D))
        if(m.near||i%2===0)m.rod(rib,p(a,f,.101),p(a,t,.101),j>4?.133:.092,4)
        if(m.near||j===1)m.rod(j===count-2?black:rib,p(a,t,.076),p(b,t,.076),j===count-2?.16:.066,4)
      }
    }
    m.drum(steel,0,5.226,0,1.106,.299,16)
  })
}
// Translucent roof pillows, barrel-shaped in section, on raised curbs.
function sky(m,a,b,d=13.75,base=18.045){
  along(m,a,b,w=>{
    m.box(0x656566,0,(17.77+base)*.5,0,w,base-17.68,d+.672,'d')
    const n=m.near?8:4,p=(x,i,extra=0)=>[x,base+2.72*sin(pi*i/n)+extra,d*(i/n-.5)]
    for(let j=1;j<=n;j++){
      const A=p(-w/2,j),B=p(w/2,j),C=p(w/2,j-1),D=p(-w/2,j-1)
      m.face(j%2?linen:0xc2ced6,A,B,C,D)
      if(m.near)m.rod(rib,p(-w/2,j,.053),p(w/2,j,.053),.063,4)
      for(const k of sides){
        const x=k*w/2,c=[x,base,0]
        if(k===1)m.tri(0xa9b8bd,c,p(x,j-1),p(x,j))
        else m.tri(0xa9b8bd,c,p(x,j),p(x,j-1))
      }
    }
    if(m.near)range(Math.max(2,Math.round(w/4.9)),-w/2+.06,w/2-.06,x=>{
      for(let j=1;j<=n;j++)m.rod(silver,p(x,j-1,.078),p(x,j,.078),.098,4)
    })
  })
}
function roofBox(m,x,z,w,d,h=2.79,c=0x957760){
  const b=17.773
  m.box(0x8b8580,x,b+h/2,z,w,h,d,'d')
  m.box(c,x,b+h,z,w-.58,.143,d-.58,'d')
  if(!m.near)return
  for(let i=1;i<Math.floor(w/3.21);i++)m.box(0x827262,x-w/2+i*3.21,b+h+.05,z,.043,.107,d-.61)
  const n=Math.min(8,Math.floor(d/4.51))
  range(n,-d*.342,d*.342,v=>{
    const u=x+w*.343
    m.box(0xaaa698,u,b+h+.696,z+v,2.41,1.384,2.918,'d')
    m.drum(0x4e5559,u,b+h+1.421,z+v,.875,.16,8)
    m.drum(steel,u,b+h+1.511,z+v,.252,.083,7)
    for(let j=0;j<4;j++)m.box(silver,u-1.221,b+h+.36+j*.233,z+v,.115,.112,2.813)
  })
}
function aerialLink(m){
  const y=8.473,t=y+5.14
  m.plan(0x7c7d78,link,y,y+.591,0x838379)
  m.plan(0x716a5e,link,t-.39,t,0x91908a)
  for(const [a,b] of [[link[0],link[1]],[link[3],link[4]]]){
    along(m,a,b,w=>{
      m.box(0x263740,0,(y+t)/2,-.281,w,t-y-.38,.51,'b')
      glassPane(m,0,y+.55,t-.39,.02,w-.26,14,0x506c73,black,y+3.49)
      for(const a of [y+.39,t-.31])strip(m,cream,0,a,.15,w,.67,.36)
      if(m.near){
        range(11,-w/2+.429,w/2-.429,x=>strip(m,silver,x,(y+t)/2,.203,.171,t-y-.55,.21))
        m.lit(()=>m.wall(0xffdc98,0,t-.737,.072,w-.78,.112))
      }
    })
  }
}
export function roof(m,north){
  if(north){rotunda(m);aerialLink(m)}
  m.at(mall[0][0],0,mall[0][1],35.4*rad,()=>{
    if(north){
      sky(m,[44.61,-341],[126.857,-257.276],18.62)
      sky(m,[17.6,-332.1],[17.6,-247.56],14.16)
      sky(m,[-11.84,-239.55],[153.73,-239.55],17.16,18.345)
      roofBox(m,40.52,-288.21,19.93,60.29,2.58,0x888568)
      roofBox(m,70.39,-268.87,26.51,31.37,3.65,0xb3774e)
      roofBox(m,8.59,-282.7,3.19,55.08,1.565,0x8e916b)
      roofBox(m,65.53,-356.9,5.05,27.41,1.83)
    }else{
      sky(m,[18.97,-231.71],[18.97,-99.13],14.503)
      sky(m,[126.17,-231.71],[126.17,-100.01],14.572)
      sky(m,[-4.187,-97.377],[149.21,-97.377],14.566,18.25)
      sky(m,[58.44,-173.77],[120.411,-173.77],12.962)
      roofBox(m,69.591,-138.221,80.43,52.62,4.36,0x9c603c)
      roofBox(m,69.523,-197.51,80.66,25.76,4.15,0xa96e43)
      roofBox(m,40.411,-173.33,21.12,23.86,4.43)
      roofBox(m,146.561,-173.29,19.95,91.43,3.27,0xac704a)
      roofBox(m,1.85,-182.717,14.29,57.76,2.78,0x78915b)
      // Top parking deck at Gazela, including exit shelters and lane markings.
      m.box(0x9f9a90,71.58,17.89,-43.62,137.23,.28,80.682)
      for(const x of [25,73,121])roofBox(m,x,-72.58,9.48,16.43,3.17,0x968777)
      if(m.near){
        for(const z of [-9,-27,-33,-51,-57])for(let i=0;i<45;i++)
          m.box(0xede3c8,8+i*2.831,18.055,z,.094,.034,5.218)
        for(const x of [7.43,37,71,104,136.6])for(const z of [-20.58,-49.13]){
          m.drum(steel,x,21.01,z,.071,5.91,6)
          m.box(black,x,23.973,z,1.15,.162,.284)
        }
      }
    }
  })
}

