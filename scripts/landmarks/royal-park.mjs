import {pi,sin,cos,ring} from './kit.mjs'
import {outlines} from './royal-beds.mjs'
import {landscape,bloom,border,pool,foam} from './royal-landscape.mjs'

// The central lawn on the approach from the National Assembly has two
// scalloped rectangles and a raised circular display in the middle.
function rosette(m,y,x,z){
  const n=m.near?45:22
  const crown=r=>.215+.46*(1-r*r)
  const p=(r,t)=>{
    const u=x+6.43*r*cos(t),v=z+6.43*r*sin(t)
    return [u,y(u,v)+crown(r),v]
  }
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){
    const a=i*2*pi/n,b=(i+1)*2*pi/n,r=j*.25
    m.face(m.shade(0x992b27),p(r,a),p(r,b),p(r+.25,b),p(r+.25,a))
  }
  if(!m.near)return
  // The seasonal red and white pattern is an interpretation of the
  // City Hall photographs. An outer clipped boxwood border surrounds it.
  const count=2620
  for(let i=0;i<count;i++){
    const r=.989*Math.sqrt(i/count),t=i*2.399963
    const [u,h,v]=p(r,t)
    const star=r<.13||Math.abs(r-.48-.276*cos(t*8))<.068
    bloom(m,u,h-.01,v,star?0xfff1dc:0xdc3329,.176)
  }
}
const bronze=0x584d41,shadow=0x3c3930,light=0x746552
function pitcher(m){
  // An original simplified bronze silhouette on a rock with a tilted jug.
  m.ball(0x635b50,0,.596,0,.99,.189,.617,m.near?13:7,5)
  m.ball(bronze,.066,.91,-.059,.231,.344,.192,9,5,.161,.212)
  m.ball(bronze,.19,.738,.12,.35,.157,.264,9,4)
  m.ball(shadow,.451,.711,.179,.349,.097,.174,9,4,0,-.125)
  m.ball(shadow,-.067,1.404,.113,.139,.169,.155,8,5,.562,.16)
  if(!m.near)return
  const limb=(a,b,r,s,col=bronze)=>m.rod(col,a,b,r,7,s,true)
  limb([.024,1.134,.01],[-.046,1.336,.104],.107,.087)
  m.ball(light,-.075,1.374,.172,.119,.144,.106,9,5,.532,.228)
  m.ball(shadow,-.104,1.516,.131,.141,.106,.146,9,5,.41,.222)
  m.ball(shadow,-.059,1.428,-.016,.152,.127,.11,8,5)
  for(let i=-2;i<=2;i++)limb([.01+i*.044,1.464,-.008],[.14+i*.035,1.181,-.202],.041,.033,shadow)
  // One arm supports the figure, the other steadies the earthenware jug.
  limb([-.093,1.149,-.081],[-.189,.983,-.168],.074,.057)
  limb([-.189,.983,-.168],[-.311,.723,-.215],.057,.039)
  m.ball(bronze,-.322,.7,-.199,.075,.041,.063,7,4)
  limb([.139,1.139,.069],[.242,1.051,.261],.076,.055)
  limb([.242,1.051,.261],[.132,.968,.43],.059,.044)
  m.ball(bronze,.113,.958,.446,.076,.038,.064,7,4)
  m.ball(0x51483f,.04,.808,.415,.145,.144,.211,10,6,.16)
  limb([.04,.794,.478],[.04,.73,.666],.128,.065)
  limb([.04,.732,.645],[.04,.7,.691],.069,.081,light)
  limb([.04,.704,.687],[.04,.692,.704],.058,.062,shadow)
  for(let i=0;i<6;i++){
    const u=.102+i*.063
    limb([u,.852,.194],[u+.144,.696,.332],.027,.019,light)
  }
  for(let i=0;i<6;i++){
    const p=t=>[.04,.697-.13*t-.58*t*t,.695+.423*t]
    m.rod(0x90bbc1,p(i/6),p((i+1)/6),.017,5,.016)
  }
}
function rockFountain(m,y){
  const x=384.48,z=-40.63,h=pool(m,y,outlines[674384725],true)
  m.at(x,h,z,0,()=>{
    if(m.near)for(const d of [-1,1])foam(m,d*.32,0,d*2.18,.31)
    m.at(.581,0,-.281,1.315,()=>{
      for(let j=0;j<3;j++){
        const shape=ring(11,t=>[(1.547-j*.243)*sin(t)*(.88+.21*m.random()),(.993-j*.17)*cos(t)*(.91+.14*m.random())])
        m.plan(0x958471,shape,j*.159-.04,j*.159+.169,0xc2ad95)
        if(m.near)for(let i=0;i<shape.length;i++){
          const a=shape[i],b=shape[(i+1)%shape.length]
          const inset=q=>q.map(t=>.77*t)
          m.plan(m.shade(0xbaa78c,.131),[a,b,inset(b),inset(a)],j*.159+.09,j*.159+.201)
        }
      }
      pitcher(m)
    })
  })
}
export default function park(m){
  landscape(m,310,-94,y=>{
    for(const [inner,outer] of [[670980766,670980771],[670980769,670980772],[670980770,670980773]]){
      const a=outlines[inner],b=outlines[outer]
      border(m,y,[...a,a[0]],[...b,b[0]],true)
    }
    rosette(m,y,280.34,-129.51)
    rockFountain(m,y)
  })
}

