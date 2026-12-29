import {survey,opening} from './ground.mjs'
// Beogradska arena. 144 x 114 m oval rectangle under its shallow cable roof.
import {pi,rad,range,sin,cos,tint,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {signs,ground,stripe,doors,railing} from './novi-kit.mjs'

const edge=0xc9cdd2, white=0xf8f7ee, wall=0xa2a3a1
const aluminium=0xbac2c9,blue=0x11418f,deep=0x132138
const at=ground(-3054.4,-458.6,32*rad)

function roof(m){
  // The central suspended barrel and four rounded returns.
  const edgeRadius=32, cols= m.near?38:10
  const y=(x,z)=>36-2.65*(z/61)**2-2.5*Math.max(0,(Math.abs(x)-44)/32)**2
  function ring(x,z,a=0){
    const r=32+a
    return [44*Math.sign(x)+r*x,y(44*Math.sign(x)+r*x,29*Math.sign(z)+r*z),29*Math.sign(z)+r*z]
  }
  const loop=[]
  for(let i=0;i<4;i++)for(let j=0;j<=cols;j++){
    const a=(i+(j+.00001)/(cols+.00002))*pi/2
    loop.push(ring(sin(a),cos(a)))
  }
  const sides=loop.map(p=>[p[0],p[2]])
  m.plan(0xb4b6ba,sides,32.06,32.57,0xb7b9bd)
  m.box(0x6e7278,0,31.74,0,145.15,.81,64)
  const extent=z=>44+Math.sqrt(Math.max(0,edgeRadius**2-Math.max(0,Math.abs(z)-29)**2))
  const n=m.near?54:16
  const strips=m.near?46:14
  function node(i,j){
    const z=61*sin(pi*(j/n-.5))
    const x=extent(z)*(i/strips*2-1)
    return [x,y(x,z),z]
  }
  for(let j=0;j<n;j++)for(let i=0;i<strips;i++){
    m.face(m.shade(0xc5c3c0,.03),node(i,j),node(i,j+1),node(i+1,j+1),node(i+1,j))
    if(m.near&&i%2===0)m.rod(0xb8babb,node(i,j),node(i,j+1),.054,4)
  }
  for(let j=0;j<loop.length;j++){
    const a=loop[j],b=loop[(j+1)%loop.length]
    m.tri(0x737980,[0,32.06,0],[b[0],32.06,b[2]],[a[0],32.06,a[2]])
    m.face(0xc7c7c3,[a[0],32.54,a[2]],[b[0],32.54,b[2]],b,a)
    m.rod(white,a,b,.123,4)
    if(m.near)m.rod(0x616772,[a[0],32.47,a[2]],[b[0],32.47,b[2]],.125,4)
  }
  for(const z of [-47,-21,21,47]){
    range(9,-47,47,(x,i)=>{
      const a=y(x,z)
      m.box(0x42464b,x,a+.2,z,1.7,.46,1.66,'d')
      if(m.near)m.box(edge,x,a+.48,z,1.958,.19,1.944,'d')
    })
  }
  m.box(0xd0ceca,0,35.981,0,84,.154,.54)
  for(let i=0;i<5;i++)m.box(0x8c9b9f,-.2,36.127,(i-2)*.64,10,.156,.59)
}

function corner(m){
  const n=m.near?34:9
  const pt=(i,y,r)=>[r*sin(i/n*pi*.5),y,r*cos(i/n*pi*.5)]
  function band(c,r,y,h,metal=false){
    const draw=()=>{
      for(let i=0;i<n;i++){
        const a=pt(i,y,r),b=pt(i+1,y,r)
        m.face(m.shade(c,metal?.07:.027),a,b,pt(i+1,y+h,r),pt(i,y+h,r))
      }
    }
    if(metal)m.reflect(draw)
    else draw()
  }
  band(0xaaa9a7,27.87,-2.4,9.32)
  band(0xccc9c5,27.95,6.9,15.72)
  band(0x88929a,28.12,22.55,.36)
  band(0x516878,27.85,22.9,2.79,true)
  band(0xb4bbc1,27.88,25.65,6.64)
  band(0x737883,28.12,25.67,.27)
  if(m.near){
    for(let j=0;j<21;j++)band(0x898f96,27.985,7.35+j*.712,.026)
    for(let i=0;i<=n;i+=2)m.rod(0x98a1a8,pt(i,22.8,27.89),pt(i,25.74,27.89),.059,4)
    for(let i of [3,4,5,8,9,10,18,19,24,25]){
      const a=pt(i,0,27.93),b=pt(i+1,0,27.93)
      m.face(0x555e62,a,b,pt(i+1,4.16,27.93),pt(i,4.16,27.93))
      for(let q=1;q<18;q++)m.rod(0x949996,pt(i,q*.23,27.94),pt(i+1,q*.23,27.94),.053,4)
    }
  }
}

function shield(m,x,y,z){
  // Three-towered city gate, river and ship of Belgrade in a blue escutcheon.
  m.at(x,y,z,0,()=>{
    const rim=[[0,1.88],[.72,1.56],[1.18,1.73],[1.68,1.18],[1.49,.84],[1.33,-.35],[1.09,-.99],[0,-1.77],[-1.09,-.99],[-1.33,-.35],[-1.49,.84],[-1.68,1.18],[-1.18,1.73],[-.72,1.56]]
    stripe(m,0x172d67,rim,0)
    for(let i=0;i<rim.length;i++)m.rod(white,[...rim[i],.055],[...rim[(i+1)%rim.length],.055],.046,4)
    stripe(m,0xea3941,[[-1.26,-.131],[1.26,-.131],[1.08,-.98],[0,-1.704],[-1.08,-.98]],.08)
    m.wall(white,0,-.583,.112,2.311,.326)
    stripe(m,0xf2b138,[[-.738,-.322],[.71,-.322],[.468,-.65],[-.488,-.65]],.141)
    for(const a of [-1,0,1]){
      const h=a?.744:1.465
      m.wall(white,.668*a,h/2-.102,.11,a?.397:.696,h)
      for(let i=-1;i<=1;i++)m.wall(white,.668*a+.23*(a?.58:1)*i,h-.08,.111,.107,.158)
    }
    m.wall(white,0,.056,.151,1.43,.326)
    m.archFill(deep,0,.042,.178,.207,.226,7,.226)
  })
}

function crest(m){
  for(const s of signs){
    m.box(blue,20.11*s,14.75,1.45,5.38,16.86,1.9,'bt')
    if(m.near)for(let j=1;j<=6;j++)m.wall(0x193b73,20.11*s,6.49+j*2.27,2.422,5.37,.041)
  }
  m.box(0x123e8a,0,22.053,1.472,45.6,4.824,1.937,'b')
  if(m.near){
    range(19,-20.5,20.5,x=>m.wall(0x183a77,x,22.053,2.47,.025,4.8))
    m.wall(0x1d3e77,0,22.14,2.47,45.57,.023)
    signs.forEach(s=>shield(m,s*20.11,21.94,2.52))
  }
  m.lit(()=>{
    sign(m,white,'БЕОГРАДСКА АРЕНА',-3.07,22.23,2.597,1.625,.137,0,1.064)
    sign(m,white,'BELGRADE ARENA',9.35,20.227,2.594,1.014,.167,0,1.104)
  })
}

function banner(m,x){
  m.box(0xb32131,x,15.87,.838,6.02,20.244,1.426,'b')
  m.box(0x7e858b,x,26.06,.581,6.82,.36,1.98,'b')
  const z=1.58
  const v=[[x,24.3],[x-2.968,19.94],[x-2.968,16.194],[x,20.382]]
  stripe(m,white,v,z)
  stripe(m,white,v.map(([u,y])=>[x*2-u,y]),z)
  sign(m,white,'ALTA',x,14.05,z+.05,1.03,.148,0,1.267)
  sign(m,white,'BANKA',x,13.2,z+.05,.59,.143)
  if(m.near){
    m.rod(white,[x-2.56,12.49,z+.124],[x+2.56,12.49,z+.124],.047,4)
    for(let i=-3;i<4;i++)for(let j=0;j<=5-Math.abs(i);j++){
      const u=x+i*.78,v=6.54+j*.8
      stripe(m,tint(white,.68+.25*m.random()),[[u-.35,v],[u,v+.36],[u+.35,v],[u,v-.36]],z)
    }
  }
}

function portal(m){
  const n=m.near?22:14,layers=m.near?9:5
  // Ribbed quarter ellipsoid above the shallow semicircular bank of doors.
  const pt=(i,j,r=1)=>{
    const a=pi*(i/n-.5),b=pi*j/layers*.5
    return [r*14.39*sin(a)*cos(b),10.304+r*9.12*sin(b),2.521+r*11.27*cos(a)*cos(b)]
  }
  m.reflect(()=>{
    for(let j=0;j<layers;j++)for(let i=0;i<n;i++){
      m.face(m.shade(0x7e97ab,.055),pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))
    }
  })
  for(let i=0;i<n;i++){
    const a=pt(i,0),b=pt(i+1,0)
    const dx=b[0]-a[0],dz=b[2]-a[2]
    const w=Math.hypot(dx,dz)
    m.at((a[0]+b[0])*.5,0,(a[2]+b[2])*.5,Math.atan2(dz,dx),()=>{
      if(m.near)doors(m,2,w,3.115,6.55,-.181,edge,0x39444e)
      else m.reflect(()=>m.wall(0x435462,0,8.14,-.125,w,3.41))
      m.box(0x969da5,0,9.925,.15,w*1.068,.682,2.455)
      m.wall(edge,0,10.129,1.397,w*1.08,.244)
    })
    for(let j=0;j<layers;j++){
      if(m.near||!(j%3))m.rod(edge,pt(i,j,1.004),pt(i+1,j,1.004),.063,4)
      if(m.near||!(i%2))m.rod(aluminium,pt(i,j,1.006),pt(i,j+1,1.006),.068,4)
    }
    if(m.near)m.rod(white,pt(i,0,1.008),pt(i+1,0,1.008),.116,5)
  }
  if(m.near)for(let j=0;j<layers;j++)m.rod(aluminium,pt(n,j,1.006),pt(n,j+1,1.006),.094,4)
}

function curtain(m,side){
  const w=side?58:88,c=side?21.2:30.45
  m.box(0x979999,0,14,-1.17,w+.6,36,1.683,'b')
  m.reflect(()=>{
    const cols=side?29:42
    for(let i=0;i<cols;i++){
      const x=w*((i+.5)/cols-.5)
      m.wall(m.shade(0x27323e,.187),x,15.843,0,w/cols,15.706)
      m.wall(m.shade(0x3e4853,.1),x,6.404,0,w/cols,3.18)
      const [y,h]=opening(m,x,2.005,0,w/cols,5.72,.19)
      m.wall(0x57677a,x,y,0,w/cols,h)
      if(h<5.72)m.dressed(()=>m.wall(edge,x,y-h/2-(5.72-h)/2,0,w/cols,5.72-h),0)
    }
  })
  range(side?30:43,-w/2,w/2,x=>{
    if(m.near){
      m.box(0x999fa6,x,14.135,.086,.122,19.297,.142,'brl')
      m.wall(edge,x,2.13,.056,.116,5.21)
    }else m.wall(0x979fa6,x,14.135,.096,.125,19.3)
  })
  for(let i=0;i<=17;i++){
    const y=4.451+i*1.14
    m.wall(i%4===0?0xb7b6b1:0x9fa7ad,0,y,.191,w,i%4===0?.115:.069)
  }
  for(let j=0;j<10;j++)m.wall(0x777a7d,0,24.032+j*.257,.042,w,.084)
  m.box(0x767c84,0,29.128,.15,w,6.49,1.452,'tb')
  m.box(edge,0,26.681,.98,w,.333,.97,'b')
  range(4,-c,c,x=>{
    for(const i of signs)m.box(0xb7bcc1,x+1.384*i,28.15,1.03,.594,8.91,2.52)
    m.box(0x383f47,x,30.113,1.36,2.254,.71,2.32)
  })
  for(const a of signs){
    m.box(0x51565d,a*c,12.73,.045,7.14,29.8,1.6)
    banner(m,a*c)
    if(m.near){
      for(const b of signs)m.box(0x828889,a*c+b*3.235,12.4,.85,.282,29,.612)
      m.at(a*(side?11.31:37.48),0,.028,0,()=>doors(m,8,9.22,3.588,6.58,.38))
    }
  }
  if(!side){crest(m);portal(m)}
}

function stairs(m,w,depth,start,end,n=28){
  const stone=0xb1b0ae
  if(!m.near)n=8
  const riser=(end-start)/n,step=depth/n
  for(let i=0;i<n;i++){
    const y=end-i*riser
    m.box(m.shade(stone,.076),0,y-riser*.598,(i+.5)*step,w,riser*1.2,step+.022,'bdlr')
  }
  for(let s of signs){
    m.face(0x8f8d89,[w*.5*s,start,0],[w*.5*s,end,0],[w*.5*s,start,depth],[w*.5*s,start,0])
    m.face(0x8f8d89,[w*.5*s,start,depth],[w*.5*s,end,0],[w*.5*s,start,0],[w*.5*s,start,depth])
  }
  const rails=Math.max(1,Math.round(w/3.786))
  range(rails+1,-w*.5+.15,w*.5-.15,x=>{
    m.rod(0x983343,[x,end+1.1,0],[x,start+1.1,depth],.08,5)
    if(m.near)range(8,0,1,f=>m.box(0xad4e5c,x,lerp(end,start,f)+.56,f*depth,.075,1.132,.079))
  })
}

function plaza(m,north){
  // Across Bulevar Zorana Đinđića the forecourt runs between the two
  // mapped triangular lawns. Use short strips to follow local grade.
  const x0=north?-20.6:-31.8,x1=north?19.2:31.8
  const v0=north?94:108.3,v1=north?157.1:134.6
  const h=(x,z)=>(north?at(-x,-z):at(x,z))+.046
  const pt=(x,z,t=0)=>[x,h(x,z)+t,z]
  const w=x1-x0,l=v1-v0,n=m.near?14:4,r=m.near?17:6
  for(let i=0;i<n;i++){
    for(let j=0;j<r;j++){
      const a=x0+i*w/n,b=x0+(i+1)*w/n,z=v0+j*l/r,v=v0+(j+1)*l/r
      m.face(m.shade(0xb7b3ac,.044),pt(a,v),pt(b,v),pt(b,z),pt(a,z))
      if(!m.near)continue
      const d=i%4===0?.248:.073
      m.face(0x96938e,pt(a,v,.014),pt(a+d,v,.014),pt(a+d,z,.014),pt(a,z,.014))
      m.face(0x928f8b,pt(a,z+.092,.012),pt(b,z+.092,.012),pt(b,z,.012),pt(a,z,.012))
    }
  }
}

function platform(m,north){
  plaza(m,north)
  const d=north?31:50.18,w=north?61.97:60.81
  const f=d/2+57,a=d+57
  const y=6.59
  m.box(0x969b9c,0,y-.76,f,w,1.4,d)
  m.box(0xddd7ce,0,y-.07,f,w+.196,.126,d+.25,'d')
  for(let k of signs){
    const off=k*(w*.5-.277)
    m.box(0x9d9fa2,off,6.52,f,.57,.66,d+.14)
    if(m.near)m.at(off,6.85,f,pi*.5,()=>railing(m,0,0,0,d))
    for(let z=79;z<a;z+=11)for(const x of [off-2*k,k*4.93])
      m.box(wall,x,2.26,z,.911,5.92,.911)
    if(m.near){
      const x=off*.66
      for(const z of [79,99]){
        if(z>a-3)continue
        m.rod(0x9e9a8c,[x,y,z],[x,18.45,z],.157,6,.091)
        for(let j=0;j<5;j++){
          const p=pi*2*j/5
          const pt=[x+1.112*cos(p),16.412,z+1.112*sin(p)]
          m.rod(0x85817b,[x,15.625,z],pt,.049,4)
          m.lit(()=>m.ball(0xffe9b9,...pt,.213,.143,.224,6,4))
        }
      }
    }
  }
  if(m.near){
    // Service road below the stands. The ribbed soffit and recessed lobby
    // fronts face the driver for most of this short enclosed section.
    range(14,2.392-w*.5,w*.5-2.392,x=>{
      m.box(0x919595,x,4.903,66.441,.47,.534,18.703,'t')
      for(const z of [61.615,69.753]){
        m.box(0x5b6669,x+.714,5.064,z,.397,.143,2.069,'t')
        m.lit(()=>m.box(0xeef2ed,x+.714,4.956,z,.253,.077,1.78,'t'))
      }
    })
    for(const z of [59.18,73.751]){
      m.rod(0x5b4843,[-w*.5,4.575,z],[w*.5,4.575,z],.121,7)
      m.rod(0x556065,[-w*.5,4.563,z+.419],[w*.5,4.563,z+.419],.081,6)
    }
    const grade=north?-.021:.179
    const loading=(x,z,w,angle)=>m.at(x,grade,z,angle,()=>{
      m.box(0x333c42,0,1.984,.124,w,4.189,.329,'b')
      m.wall(0x737978,0,1.881,.314,w-.33,3.789)
      range(16,.189,3.613,v=>m.wall(0x50575c,0,v,.349,w-.349,.036))
      m.box(0x8b8e8c,0,3.956,.424,w+.234,.31,.439,'b')
      for(const s of signs){
        m.drum(0x524a47,s*w*.473,.476,.789,.089,.97,7)
        m.drum(0xe1af48,s*w*.473,.737,.789,.093,.167,7)
      }
    })
    for(const s of signs){
      loading(s*20.453,57.103,7.455,0)
      const x=s*10.614
      m.at(x,grade,57.18,0,()=>{
        doors(m,6,7.971,3.76,0,.164,0xa1a8a4,0x293841)
        m.box(blue,0,4.036,.327,8.004,.474,.236,'b')
        m.lit(()=>sign(m,white,north?'SEVER':'JUG',0,3.916,.472,.222,.144,0,1.347))
      })
      if(!north){
        loading(s*18.643,75.894,8.994,pi)
        m.at(s*5.646,grade,75.905,pi,()=>doors(m,6,7.977,3.716,0,.151))
      }
    }
    if(!north)m.at(0,grade,75.911,pi,()=>{
      m.box(0x23374d,0,4.109,.281,22.39,.617,.16,'b')
      m.lit(()=>sign(m,white,'BEOGRADSKA ARENA',0,3.935,.409,.336,.134,0,1.259))
    })
    for(const h of [3.55,10.941]){
      range(Math.floor(d/h)+1,57,a,z=>m.box(0x838a91,0,y+.014,z,w,.029,h<4?.098:.37,'bd'))
      range(Math.floor(w/h)+1,-w/2,w/2,x=>m.box(0x81868b,x,y+.028,f,h<4?.089:.31,.027,d,'bd'))
    }
  }
  if(north){
    for(let k of signs)m.at(k*12.8,0,a,0,()=>stairs(m,14.566,10.462,.156,y,36))
    m.box(0x323639,0,2.679,a-2.4,11.06,5.93,4.83)
    m.lit(()=>sign(m,white,'AHILEJ GYM',0,4.644,a+.096,.673,.18,0,1.26))
    m.at(0,0,a+.111,0,()=>doors(m,4,4.82,2.892,.137,.175))
    if(m.near){
      for(let k of signs)for(let j=0;j<11;j++){
        const z=99+j*4.768,x=k*19.81
        const v=at(-x,-z)
        m.rod(0xd4d6d2,[x,v,z],[x,v+8.54,z],.093,6,.047)
        m.ball(0xb5b4ad,x,v+8.54,z,.129,.129,.129,6,3)
      }
      for(let k of signs){
        const col=k<0?0x343237:0x9f2730
        m.box(col,k*15.427,1.802,117.62,3.146,3.348,7.578)
        m.box(0xb3b5b4,k*15.427,3.47,117.62,3.355,.124,7.897)
        m.at(k*15.427,0,121.444,0,()=>{
          sign(m,white,'KARTE',0,2.816,.032,.31)
          m.reflect(()=>m.wall(0x283239,0,1.843,.041,2.412,1.28))
          m.wall(aluminium,0,1.828,.086,.093,1.30)
          m.box(0x949797,0,1.163,.217,2.587,.137,.529,'b')
        })
        m.at(k*15.427,0,117.62,k*pi*.5,()=>{
          m.reflect(()=>m.wall(0x384a52,0,1.784,1.612,6.541,1.459))
          m.box(aluminium,0,1.113,1.766,6.723,.116,.441,'b')
          range(5,-3.274,3.274,u=>m.box(aluminium,u,1.754,1.673,.091,1.511,.198,'b'))
        })
      }
    }
  }else{
    m.box(0x747980,0,2.16,91.59,w-.217,6.892,31.247)
    m.at(0,0,a,0,()=>stairs(m,w,7.31,.407,y,36))
    if(m.near){
      range(13,-27,27,x=>m.rod(0x787a7a,[x,6.61,74],[x,6.61,106],.063,4))
    }
  }
}

function sideDeck(m,east){
  for(const k of signs){
    const d=east?22.45:22.14
    m.at(k*10.43,0,72,0,()=>{
      m.box(0x969a9c,0,6.06,d/2,9.16,1.052,d)
      m.box(0xd1d2d2,0,6.608,d/2,9.28,.093,d)
      for(const a of signs){
        m.box(0xa7abad,4.32*a,6.614,d/2,.441,.416,d)
        if(m.near)m.at(a*4.417,6.826,d/2,pi/2,()=>railing(m,0,0,0,d))
      }
      m.at(0,0,d,0,()=>stairs(m,9.22,11.34,east?.103:.895,6.614,31))
    })
  }
}

export default function arena(m){
  survey(m,-3054.4,-458.6)
  m.at(0,0,0,32*rad,()=>{
    for(const s of signs){
      // Each corner uses the positive quadrant in its own local frame.
      m.at(s*44,0,s*29,s>0?0:pi,()=>corner(m))
      m.at(s*44,0,-s*29,-s*pi/2,()=>corner(m))
      m.at(0,0,s*57,s>0?0:pi,()=>curtain(m,false))
      m.at(s*72,0,0,-s*pi/2,()=>curtain(m,true))
      m.at(0,0,0,s>0?0:pi,()=>platform(m,s<0))
      m.at(0,0,0,-s*pi*.5,()=>sideDeck(m,s>0))
    }
    roof(m)
  })
}
