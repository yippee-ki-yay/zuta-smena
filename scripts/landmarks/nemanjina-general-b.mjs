import {opening} from './ground.mjs'
import {scene,palette as p,hull,indexed,iron,sign,pi,sides,coat,level} from './nemanjina-common.mjs'

const red=0xaa6954,light=0xcbbdae,dark=0x4c4c48
// Vertical graphic: separate opaque shapes, with no raster imagery.
function silhouette(m,x,y,z,k,i){
  const c=i%2===0?0x293a36:0x3b463c
  const poly=(tone,q,t)=>{for(let j=1;j<q.length-1;j++)m.tri(tone,...[q[0],q[j],q[j+1]].map(([u,v])=>[x+u*k,y+v*k,z+t]))}
  const pad=(tone,u,v,w,h,t)=>m.wall(tone,x+k*u,y+k*v,z+t,k*w,k*h)
  const b=i%3===0?.21:.066
  for(const s of sides){
    const u=s*.087,r=s*.024
    poly(c,[[u-.041,0],[u+.04,0],[u+r+.073,.49],[u+r-.071,.49]],.022)
    pad(0x1e282b,u,.015,.135,.046,.043)
  }
  poly(c,[[-.171,.408],[.16,.408],[.181,.745],[.061,.821],[-.087,.818],[-.182,.722]],.049)
  pad(0x364639,0,.823,.132,.16,.049)
  pad(0x182924,.011,.878,.127,.056,.069)
  m.archFill(c,x,y+.916*k,z+.071,k*.078,k*.064,7,.046*k)
  if(!m.near)return
  for(const s of sides){
    pad(0x4d5a41,.151*s,.616,.077,.22,.061)
    for(let j=0;j<7;j++)pad(m.shade(0x637051,.23),s*(.03+m.random()*.095),.19+m.random()*.59,.047,.018+m.random()*.033,.091)
    pad(0x242e2a,s*.08,.565,.112,.098,.089)
  }
  poly(0x192729,[[-.185,.543],[.144,.711+b*.15],[.166,.75+b*.15],[-.18,.624]],.111)
  pad(0x858261,.009,.831,.069,.022,.117)
  pad(0x23352b,-.02,.782,.066,.041,.121)
}
function banner(m){
  m.at(58.91,100.47,58.53,pi*.5,()=>{
    const width=73.43,height=28.72
    m.box(0x394048,0,height*.5,0,width,height,.18,'d')
    const bands=[0xede5da,0xdfdac9,0xbfbdb4,0xc6c4b2,0xb9bcb7,0xb4c8ce,0x9cacb7,0x6486ac,0x57759d,0x445488,0x962333,0xb63346]
    for(let i=0;i<bands.length;i++)
      m.wall(bands[i],0,(i+.5)*height/bands.length,.118,width,height/bands.length+.022)
    for(let j=-3;j<=3;j++){
      m.face(0x899391,[-36.52,10.3-j*.78,.152+j*.008],[36.52,10.31-j*.78,.152+j*.008],
        [36.52,10.48-j*.78,.152+j*.008],[-36.52,10.64-j*.78,.152+j*.008])
    }
    coat(m,-8.52,23.221,.19,5.87)
    for(let i=0;i<11;i++){
      const t=i/10,x=2.81+t*30.9
      silhouette(m,x,7.99+t,.26+(1-t)*.23,13.85-6.23*t,i)
    }
    silhouette(m,-2.41,5.01,.563,17.58,8)
    silhouette(m,-10.52,4.61,.689,19.11,3)
    // The dark silhouettes of the display vehicles behind the formation.
    m.wall(0x2f4546,-26.21,12.89,.29,16.78,4.11)
    m.wall(0x394e42,-27.5,15.5,.31,8.73,2.036)
    m.wall(0x45554b,-26,16.66,.36,1.61,2.92)
    for(let j=0;j<6;j++)m.archFill(0x1d2221,-33+j*2.93,10.372,.355,1.34,1.36,7,.78)
    m.wall(0x272b30,-22.43,11.339,.392,15.69,.51)
    sign(m,0x24342e,'СЛУЖИМО СРБИЈИ',12.33,7.88,.87,2.841,.188,.087,1.072)
    sign(m,0xf5f2e8,'СЛУЖИМО СРБИЈИ',12.195,8.127,.891,2.841,.191,.087,1.072)
    m.wall(0xf7f3ed,34.15,9.897,.904,.47,1.94)
    m.wall(0xf7f3ed,34.15,8.36,.91,.47,.458)
    if(!m.near)return
    for(let i=0;i<12;i++){
      const x=-33.38+i*6.015
      m.wall(i%2===0?0x5b6165:0xb9785e,x,1.917,.62,4.57,.14)
      m.wall(0xbcb5ae,x-.17,1.441,.62,3.15,.139)
      for(const s of sides)m.wall(i%3===0?0x7b3744:0x425e79,x+s*.396,2.84,.632,.69,1.14+s*.21)
    }
    sign(m,0x502733,'КРУШИК',-31.71,2.204,.683,.841,.144,.161,1.009)
    sign(m,0x802c39,'ПРВА ПЕТОЛЕТКА',-13.225,2.306,.672,.486,.138,0,.927)
    // Panel joints and the long steel hangers remain legible from the road.
    indexed(15,width,x=>m.wall(0x55606a,x,height*.5,1.041,.056,height))
    for(const s of sides){
      m.box(0x444b4f,width*.5*s,height*.5,0,.168,height,.211,'d')
      m.rod(0x8e827a,[-width*.49,height-.246,.923],[width*.49,height-.246,.923],.054,5)
    }
  })
}
function stack(m){
  const H=3.421,n=10
  m.at(0,100.41,0,0,()=>{
    m.box(0x514b46,68.67,14.503,59.18,16.33,41.29,73.22,'d')
    m.box(0x56524e,89.74,14.88,31.44,57.65,39.96,18.44,'d')
    m.dressed(()=>{
      m.box(red,59.84,15.82,59.11,1.39,38.96,75.07,'d')
      m.box(red,93.41,32.43,30,52.065,5.01,18.28,'d')
      m.box(0xa36954,67.41,34.84,56.8,15.29,3.08,64.19,'d')
    },9)
    for(let i=0;i<=n;i++){
      const y=H*i
      m.box(i<1?dark:light,68.74,y-.082,59.83,17.61,.39,74.61,'d')
      m.box(i<1?dark:light,89.84,y-.068,31.44,58.71,.41,19.85,'d')
    }
    // Continuous ribbon windows and stepped marble spandrels along Nemanjina.
    m.at(89.64,0,21.28,pi,()=>{
      for(let i=0;i<9;i++){
        const h=i*H,d=(i===0?8:i===1?5:i<6?1.63:0)
        const w=56.21-d
        m.dressed(()=>m.box(light,-d/2,h+.938,0,w,1.978,.37,'bd'),3)
        // Step the marble up at the uphill end of the damaged ribbon.
        if(i===0)indexed(Math.round(w/1.83),w,(x,j,pitch)=>{
          const u=x-d*.5
          const [y,size]=opening(m,u,2.61,-.377,pitch,1.691)
          const top=y-size/2
          if(top>1.927)m.box(light,u,(top+1.927)/2,0,pitch,top-1.927,.37,'b')
          if(size>.35)m.wall(0x231f20,u,y,-.377,pitch,size)
        })
        else m.wall(0x231f20,-d/2,h+2.61,-.377,w,1.691)
        if(m.near){
          indexed(Math.round(w/1.83),w,(x,j)=>{
            const k=x-d*.5
            m.wall(j%4===0?0x847c75:0x67615d,k,h+2.61,-.231,.084,1.694)
            if((j*7+i*5)%13<5){
              const [y,size]=opening(m,k+.807,h+2.625,-.211,1.36,1.481)
              if(size>.35)m.reflect(()=>m.wall(m.shade(0x475053,.14),k+.807,y,-.211,1.36,size))
            }
          })
        }
      }
      m.dressed(()=>{
        m.box(0xac6e54,27.98,17.87,0,2.92,29.8,.64,'bd')
        m.box(0xab7256,0,31.996,.11,58.83,2.131,.48,'bd')
      },9)
      for(let j=0;j<5;j++){
        const y=18.32+j*2.353
        const top=23.72+(j%2)*1.44
        m.wall(0x453733,top,y,.366,4.427,.939)
        m.tri(0x4a3930,[22.21,y+.31,.378],[25.69,y+.32,.378],[22.77,y+.98,.378])
      }
      for(let j=0;j<9;j++)m.rod(0x655544,[22.6+j*.52,20.25,.422],[22.18+j*.55,26.381,.675],.038,4)
    })
    m.at(77.86,0,68.89,-pi/2,()=>{
      for(let j=0;j<10;j++){
        const y=j*H
        const [mid,size]=opening(m,0,y+2.601,-.38,53.21,1.63)
        const rise=1.63-size
        m.box(0xbab3a4,0,y+.941+rise/2,-.31,53.65,1.846+rise,.31,'b')
        m.reflect(()=>m.wall(0x444b4a,0,mid,-.38,53.21,size))
      }
    })
    m.at(119.17,0,31.37,-pi/2,()=>{
      m.dressed(()=>m.box(red,0,15.672,-.49,19.981,34.481,1.18,'bd'),9)
      for(let i=1;i<n;i++){
        m.wall(p.black,0,H*i+1.847,.121,15.73,1.391)
        if(m.near)indexed(10,15.7,x=>m.wall(0xc7c0aa,x,H*i+1.849,.151,.126,1.439))
      }
    })
    m.at(59.18,0,58.39,pi*.5,()=>{
      m.wall(0x433f39,0,31.133,.37,65.86,1.841)
      if(m.near)indexed(58,65.84,x=>m.wall(0xd0c8bc,x,31.12,.418,.169,1.87))
    })
    m.dressed(()=>m.box(0xa4624f,89.43,33.81,31.361,59.27,1.58,19.89,'d'),9)
  })
  hull(m,295106069,99,19.67,0xae9f8c)
}
function tower(m){
  const H=3.23,n=19,height=n*H
  m.at(73.84,102.16,104.2,0,()=>{
    m.box(0x6b6d68,0,height*.5-3.11,0,29.09,height+6.2,14.23,'d')
    // Keep one continuous sill around the tower, including its uphill corner.
    const rise=Math.max(0,...sides.flatMap(s=>sides.map(t=>m.pavement(15*s,7.4*t)+.24-.897)))
    for(const s of sides){
      for(const [a,w,d] of [[s*pi/2,14.71,14.951],[s===1?0:pi,29.88,7.36]]){
        m.at(0,0,0,a,()=>{
          m.at(0,0,d,0,()=>{
            const sill=.897+rise
            m.reflect(()=>m.wall(0x67706d,0,(height+sill)/2,-.131,w-.341,height-sill))
            for(let i=0;i<n;i++){
              const h=H*i,lift=i===0?rise:0
              m.box(i%2===0?0xcac5b8:0xbcb9ad,0,h+.43+lift/2,0,w,.934+lift,.211,'b')
              if(m.near){
                m.wall(0x6e675f,0,h+.965+lift,.115,w,.125)
                indexed(Math.round(w/1.881),w,(x,j)=>{
                  const k=(i*13+j*7)%27
                  if(k<7)m.reflect(()=>m.wall(k%2===0?0x535c5b:0x819192,x,h+2.022+lift/2,-.06,1.68,2.091-lift))
                  if(k===10)m.lit(()=>m.wall(0xe0bc7a,x,h+2.021+lift/2,-.045,1.687,2.063-lift))
                })
              }
            }
            indexed(Math.round(w/1.881),w,x=>m.box(0xbbbcb2,x,height*.5,0,.117,height,.287,'bd'))
            for(const a of sides)m.box(0xaaa99e,a*w*.5,height*.5,0,.283,height,.39,'bd')
          })
        })
      }
    }
    m.box(p.concrete,0,height+.427,0,30.2,.921,15.12,'d')
    m.box(0x8c8981,0,height+1.775,0,17.89,2.01,10.113,'d')
    m.box(p.sand,0,height+2.896,0,18.339,.191,10.536,'d')
    if(m.near)for(const x of [-5.1,-4.3,1.194,7.61])m.rod(0x4c4b46,[x,height+2.5,0],[x,height+6.4+.42*x,0],.061,6,.039)
  })
  hull(m,393198779,100.4,29.78,0xbdb6aa)
  m.at(87.5,103.41,133.276,0,()=>{
    for(let j=0;j<9;j++){
      if(j===0)indexed(25,42.837,(x,i,w)=>{
        const [y,h]=opening(m,x,1.84,0,w,1.47)
        if(h>.45)m.reflect(()=>m.wall(0x536364,x,y,0,w,h))
      })
      else m.reflect(()=>m.wall(0x536364,0,j*2.898+1.84,0,42.837,1.47))
      m.wall(p.lime,0,j*2.898+2.61,.042,43.42,.34)
    }
    if(m.near)indexed(25,42.83,x=>m.box(p.concrete,x,12.31,.057,.151,28,.29,'b'))
  })
}
function lawn(m){
  iron(m,[17.92,26.13],[16.93,103.82],1.12,3.64)
  iron(m,[17.92,26.13],[57.21,26.89],1.12,3.32)
  if(!m.near)return
  for(const [u,v] of [[28,38],[33,50],[31,63],[37,73],[41,60],[47,69],[26,88]]){
    const h=level(u,v)
    m.drum(0x3c5630,u,h+2.03,v,1.344,3.91,7,.084)
    m.drum(0x526633,u,h+2.53,v,1.151,2.981,7,.1)
  }
}
export default function build(m){
  scene(m,51,562,()=>{
    stack(m)
    tower(m)
    banner(m)
    lawn(m)
  })
}

