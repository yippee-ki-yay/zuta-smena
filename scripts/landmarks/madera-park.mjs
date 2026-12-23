// Madera's garden behind the low restaurant wing. The tensioned radial
// shades hang beneath a steel ring. The slightly different spans and
// shallow fabric sag leave small slivers of light between canvas panels.
import {pi,tau,cos,sin,tint,range} from './kit.mjs'
import {garden,street,white,iron,sides,chrome} from './madera-kit.mjs'
import {valance} from './bulevar-detail.mjs'
const coal=0x212627,fir=0x174d40,beige=0xe4d4b7,paper=0xf3efe2,linen=0xf4f1e5
const footing=.448
const center=[11.712,-44.465],R=7.562
function strip(m,c,p,q,U,V){
  m.face(c,p,q,V,U)
  m.face(tint(c,.956),V,q,p,U)
}
function shadeRing(m){
  m.lathe(coal,0,0,0,[[R-.14,3.746],[R-.14,3.837],[R+.024,3.877],[R+.024,3.819]],32)
  m.lathe(coal,0,0,0,[[R+.024,4.239],[R+.024,4.413],[R-.116,4.433],[R-.118,4.326]],32)
  m.lathe(coal,0,0,0,[[1.807,4.95],[1.807,5.087],[1.948,5.087],[1.948,4.948]],24)
  const p=(a,r,h)=>[sin(a)*r,h,cos(a)*r]
  const N=m.near?28:14,n=m.near?4:1
  for(let i=0;i<N;i++){
    const a=i*tau/N,b=(i+1)*tau/N
    const fabric=m.shade(0xd8bc89,.079)
    const q=(k,t)=>{
      const u=k/n,r=R-.133-u*(R-2.054)
      const angle=a+(b-a)*(t+(t?-.022:.014)+u*.302)
      return p(angle,r,4.169+.901*u-.197*sin(u*pi)+.041*cos(7*i+t))
    }
    for(let k=0;k<n;k++)strip(m,fabric,q(k,0),q(k,1),q(k+1,0),q(k+1,1))
    if(!m.near)continue
    const half=(a+b)*.5
    // Triangular lattice under the ring and the projecting glazed petals.
    for(const h of [a,b])m.rod(coal,p(h,R,4.283),p(half,R,3.797),.029,4)
    const tip=r=>p(r,R+.656,4.494)
    m.reflect(()=>strip(m,0xada99c,p(a,R+.012,4.431),p(b,R+.012,4.431),tip(a),tip(b)))
    m.rod(coal,p(a,R,4.333),tip(a),.034,4)
    m.rod(coal,p(a,R,4.175),p(a+.303*(b-a),1.829,5.012),.027,4)
    if(!(i%2))m.rod(coal,p(a,1.886,5.04),[0,5.287,0],.031,4)
  }
  m.drum(coal,0,4.986,0,.079,.638,7)
  if(m.near){
    m.drum(coal,0,4.911,0,.312,.178,9)
    m.lit(()=>m.drum(0xffdeac,0,4.801,0,.211,.094,9))
  }
  m.radial(8,R-.114,0,()=>{
    m.drum(coal,0,.117,0,.306,.234,8,.238)
    if(!m.near){
      m.drum(coal,0,2.116,0,.143,4.161,5)
      return
    }
    for(const a of [0,2.094,4.189]){
      const x=sin(a)*.138,z=cos(a)*.138
      m.rod(coal,[x,.204,z],[x,4.331,z],.052,6)
      m.rod(coal,[0,3.017,0],[x*6,4.17,z],.042,4)
    }
    for(const y of [.275,1.077,3.123,4.28])m.drum(coal,0,y,0,.229,.077,8)
    m.box(coal,0,3.699,-.347,.435,.119,.297)
    m.lit(()=>m.box(0xfbd080,0,3.618,-.354,.251,.041,.173,'t'))
  },pi/8)
}
function lamp(m,x,z){
  const N=m.near?7:5
  if(!m.near)return
  m.drum(coal,x,1.252,z,.081,2.513,N,.054)
  m.drum(coal,x,.275,z,.171,.531,N,.119)
  m.drum(coal,x,2.394,z,.173,.279,N,.085)
  m.lit(()=>m.drum(0xffd893,x,2.769,z,.119,.512,6,.201))
  m.drum(iron,x,3.104,z,.249,.212,N,.067)
  m.drum(iron,x,3.223,z,.043,.126,6)
  for(let i=0;i<5;i++){
    const a=i*.4*pi
    m.rod(iron,[x+cos(a)*.116,2.503,z+sin(a)*.116],[x+cos(a)*.208,3.027,z+sin(a)*.208],.016,3)
  }
}
function parasol(m,x,z,folded=false){
  if(!m.near&&folded)return
  m.drum(coal,x,1.519,z,.049,3.068,6)
  if(folded){
    m.lathe(beige,x,0,z,[[.117,.92],[.186,1.963],[.128,2.034],[.212,2.213],[.171,2.637],[.038,3.105]],8)
    m.drum(0xb89762,x,2.04,z,.149,.086,7)
    return
  }
  const r=1.897
  m.lathe(paper,x,0,z,[[r,2.322],[r,2.47],[.237,3.003],[0,3.073]],8,pi/8,false)
  if(m.near)m.radial(8,r,0,()=>m.rod(chrome,[0,2.464,0],[0,2.993,-r],.022,4),pi/8)
}
function chair(m){
  // Woven garden chair with cream vertical upholstery stripes.
  m.box(coal,0,.456,0,.441,.069,.419,'d')
  for(const d of sides){
    for(const s of sides){
      const lower=[d*.199,.006,s*.197]
      const upper=[d*.167,.448,s*.166]
      m.rod(coal,lower,upper,.018,3)
    }
    m.wall(coal,d*.184,.77,-.187,.035,.511)
  }
  for(const d of sides)m.at(0,0,-.193,d>0?0:pi,()=>{
    m.wall(0xd4c6a7,0,.764,0,.413,.502)
    for(let i=-2;i<=2;i++)m.wall(coal,i*.092,.764,.019,.032,.503)
    for(let j=0;j<3;j++)m.wall(coal,0,.57+j*.212,.022,.432,.027)
  })
}
function table(m,x,z,yaw=0,n=4){
  if(!m.near)return
  m.at(x,0,z,yaw,()=>{
    const w=n===4?1.471:.951
    m.box(fir,0,.404,0,w,.679,.928,'d')
    m.box(linen,0,.703,0,w+.041,.163,.953,'d')
    if(!m.near)return
    m.rod(0x647044,[0,.762,0],[0,1.007,0],.038,5,.031)
    m.drum(0xaaa488,.121,.891,-.07,.038,.207,5)
    m.drum(0xcfba96,.21,.86,-.07,.028,.141,5)
    for(const d of sides)for(let j=0;j<n/2;j++){
      const p=n===4?(j-.5)*.714:0
      m.at(p,0,d*(.734+m.random()*.093),(d>0?pi:0)+(m.random()-.5)*.259,()=>chair(m))
      m.drum(0xd7d1ca,p,.801,d*.259,.141,.018,7,.149)
      m.box(chrome,p+.211,.806,d*.259,.023,.025,.196,'bd')
      m.box(0xd9cba2,p-.138,.803,d*.208,.107,.017,.172,'bd')
    }
  })
}
function hedgerow(m,a,b){
  const x=(a[0]+b[0])*.5,z=(a[1]+b[1])*.5,w=Math.hypot(b[0]-a[0],b[1]-a[1])
  m.at(x,0,z,Math.atan2(b[1]-a[1],b[0]-a[0]),()=>{
    m.box(0xc2b5a3,0,-.097,0,w,1.576,.471,'d')
    m.box(0x465b31,0,.763,0,w,.437,.509,'d')
    if(!m.near)return
    const n=Math.ceil(w/1.116)
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(u,i)=>{
      const y=1.012+m.random()*.135
      m.ball(m.shade(i%3?0x567331:0x4c6d2e,.212),u,y,.033,.856,.387+m.random()*.123,.502,6,3,.127,m.random()*.213)
      for(let j=0;j<8;j++){
        const x=u+(m.random()-.5)*1.197,b=y+.073+m.random()*.331
        const z=.176+m.random()*.252,k=.081+.096*m.random()
        const c=m.shade(0x6b8342,.212)
        m.tri(c,[x-k,b-.135,z+.078],[x+k,b-.16,z+.072],[x,b+.142,z])
        m.tri(tint(c,.813),[x-k,b-.135,z+.078],[x,b+.142,z],[x-.091,b+.038,z+.106])
      }
      if(i%3===0)m.box(tint(0xc2b5a3,.716),u,.347,.251,.027,.556,.046,'b')
    })
  })
}
function pavementPosts(m,g){
  const posts=[-3.421,-1.362,6.624,8.423,10.224,12.026,13.828,15.63,17.431,19.233,23.396]
  for(const x of posts){
    const z=4.731+x*.013
    m.at(x,g(x,z),z,0,()=>{
      if(!m.near){m.drum(coal,0,.372,0,.076,.746,5);return}
      m.lathe(iron,0,0,0,[[.119,-.102],[.119,.073],[.087,.126],[.067,.591],[.098,.617],[.079,.711],[0,.763]],7)
      m.drum(chrome,0,.608,0,.092,.032,7)
    })
  }
}
export default function terrace(m){
  street(m,garden,g=>{
    const terrace=[[-3.923,-33.249],[24.079,-33.319],[27.582,-35.944],[27.582,-56.842],[23.531,-58.69],[-1.933,-58.69],[-3.936,-56.846]]
    m.plan(0xaf9e89,terrace,-1.656,footing,0x8f7b69)
    m.at(0,footing,0,0,()=>{
      if(m.near){
        for(let i=0;i<64;i++){
          const x=-1.607+i*.396
          m.face(m.shade(0x917d67,.043),[x,.012,-33.403],[x+.362,.012,-33.403],[x+.362,.012,-58.411],[x,.012,-58.411])
        }
      }
      m.at(center[0],0,center[1],0,()=>shadeRing(m))
      for(let i=0;i<terrace.length;i++)if(i!==0)hedgerow(m,terrace[i],terrace[(i+1)%terrace.length])
      for(const [x,z] of [[-.397,-35.277],[-.968,-42.172],[-.987,-50.763],[3.907,-56.887],[19.739,-56.938],[24.685,-48.717],[23.884,-37.065],[18.021,-56.19]])lamp(m,x,z)
      for(const [x,z,closed] of [[1.267,-38.47,0],[1.062,-47.804,1],[21.544,-41.143,0],[21.177,-49.803,1],[11.97,-54.483,1],[5.706,-53.81,1]])parasol(m,x,z,closed)
      for(let k=0;k<4;k++)for(let j=0;j<3;j++)table(m,7.865+k*2.47,-41.205-j*3.131,.027+(m.random()-.5)*.163)
      for(const [x,z,a,n] of [[1.076,-40.118,0,4],[.644,-44.343,.142,2],[.342,-51.082,.131,4],[3.48,-50.277,.26,2],[2.517,-54.363,.651,4],[8.178,-55.137,.131,4],[15.441,-54.516,.241,4],[18.884,-53.426,.115,4],[22.889,-53.292,.417,4],[22.157,-46.863,.117,4],[22.187,-42.433,.062,4],[21.385,-38.019,.15,4],[16.355,-35.517,.052,4],[10.564,-35.543,-.087,4],[5.363,-36.079,-.349,2]])table(m,x,z,a,n)
      if(m.near){
        m.at(6.713,0,-33.446,pi,()=>valance(m,0,3.818,0,7.779,1.391,beige,.638))
        m.at(16.09,0,-33.446,pi,()=>valance(m,0,3.818,0,7.644,1.391,beige,.638))
      }
    })
    pavementPosts(m,g)
  })
}
