import {survey} from './ground.mjs'
// Sava Centar, congress building, post-renovation. The long central block
// is flanked by banks of white horizontal brise-soleil on inclined glass.
import {pi,rad,range,sin,cos,lerp} from './kit.mjs'
import {curtain,doors,ground,railing,savaLogo,signs} from './novi-kit.mjs'
const cream=0xe4e0d5,white=0xf9f5eb,stone=0xb7b3aa,shade=0x8b857b,
 frame=0x5c6e72,glass=0x2a526a,teal=0x3c6f84,roof=0xc8c2b5,black=0x323d43

function lantern(m,x,z,w,d,b,t){
  m.at(x,0,z,0,()=>{
    const s=(t-b)*.363
    m.box(cream,0,t-.026,0,w-2*s,.253,d-2*s,'d')
    for(const k of signs){
      m.at(0,0,k*d*.5,k<0?pi:0,()=>curtain(m,w,b,t,s,w-2*s,teal,frame,2.38,1.721))
      m.at(k*w*.5,0,0,-k*pi*.5,()=>curtain(m,d,b,t,s,d-2*s,teal,frame,2.38,1.721))
    }
  })
}

function core(m){
  m.box(cream,-1.037,10.043,-22.126,43.744,23.273,184.477,'d')
  m.box(roof,-1.033,21.767,-22.13,44.181,.254,184.956,'d')
  m.box(cream,-2.47,7.988,91.166,41.321,18.749,42.011,'d')
  m.box(roof,-2.46,17.414,91.186,41.734,.264,42.227,'d')
  lantern(m,-2.054,-58.73,18.584,47.517,21.83,25.185)
  for(const [u,z,yaw,w,b,h,d] of [
    [-31.761,-22.134,pi/2,185.257,-1.39,21.679,8.65],
    [29.601,-22.148,-pi/2,184.73,-1.4,21.68,8.62],
    [-30.075,91.13,pi/2,42.175,-.74,17.361,6.78],
    [24.916,91.13,-pi/2,42.251,-.84,17.355,6.58],
  ])m.at(u,0,z,yaw,()=>{
    curtain(m,w,b,h,d,w,glass,frame,1.716,2.671)
    for(const s of signs){
      const x=s*w*.5
      m.tri(0x365466,[x,b,0],[x,h,-d],[x,b,-d])
      m.tri(0x365466,[x,b,-d],[x,h,-d],[x,b,0])
    }
    range(1+Math.round(w/17.74),-w*.5,w*.5,x=>{
      m.rod(0x91a1a3,[x,b,.296],[x,h+.08,.296-d],.184,5)
      if(m.near)m.rod(0x354a52,[x+.174,b,.316],[x+.174,h+.08,.316-d],.092,5)
    })
  })
  // End screens connecting the sloping long walls.
  m.at(-1.085,0,-114.47,pi,()=>curtain(m,61.147,-1.591,21.675,.215,43.954,teal,frame,1.956))
  m.at(-2.578,0,112.338,0,()=>curtain(m,54.985,-.67,17.351,.178,41.071,glass,frame,1.913))
  for(const u of [-17.392,12.646]){
    m.box(cream,u,7.231,-121.19,7.738,17.671,13.57,'d')
    if(m.near)for(const s of signs)m.box(shade,u+s*3.497,7.462,-128, .147,16.721,.173,'b')
    m.box(black,u,16.151,-121.187,6.958,.298,12.537,'d')
  }
  m.box(roof,41.736,2.031,-121.38,25.713,7.032,13.919,'d')
  m.at(41.76,0,-128.376,pi,()=>{
    curtain(m,25.697,-1.329,5.364,.284,25.697,glass)
    if(m.near)for(const x of [-8,0,8])m.at(x,0,0,0,()=>doors(m,4,5.711,4.287,-1.267,.191))
  })
  m.box(white,-1.944,4.047,120.016,24.126,10.41,15.986,'d')
  m.at(-1.961,0,128.023,0,()=>curtain(m,24.237,-.483,9.229,.046,24.237,teal))
  if(m.near){
    m.box(stone,-2.15,17.781,96.62,17.461,.512,29.683,'d')
    for(const v of [-103.498,-12.341,24.609,56.226]){
      for(const u of [-18.831,16.702]){
        m.box(0x777267,u,22.419,v,3.615,1.179,5.781,'d')
        m.box(0xaaa697,u,23.061,v,3.739,.149,5.921,'d')
      }
    }
    for(let i=0;i<18;i++){
      const v=-109.182+9.891*i
      m.box(0x90918c,-1.014,21.959,v,42.858,.162,.084,'d')
    }
  }
}

function bars(m,u,a,b,east,t,w=22){
  const angle=east?-pi/2:pi/2
  m.at(u,0,(a+b)/2,angle,()=>{
    const span=b-a,depth=t*.437,base=-1.51
    m.box(cream,0,(base+t)*.5,-(w+depth)/2,span,t-base,w-depth,'d')
    m.box(roof,0,t+.054,-(w+depth)/2,span,.239,w-depth,'d')
    curtain(m,span,base,t,depth,span,0x365669,frame,1.739,2.17)
    // Folded screens punctuated by concrete triangular fins.
    const n=Math.max(2,Math.round(span/13.08))
    range(n+1,.189-span/2,span/2-.189,x=>{
      for(const side of signs){
        const dx=x+side*.145
        const a=[dx,base,.754],b=[dx,t+.217,-depth+.771],c=[dx,t+.214,-depth-1],d=[dx,base,-depth-1]
        if(side<0)m.face(cream,a,b,c,d)
        else m.face(cream,d,c,b,a)
      }
      m.rod(white,[x,base,.778],[x,t+.265,-depth+.759],.178,5)
    })
    const s=t>13?4:3
    for(let i=0;i<s;i++){
      const z=(i+.58)/s,y=lerp(base,t,z)
      m.box(white,0,y,-z*depth+.411,span+.271,.889,1.427,'b')
      m.box(stone,0,y-.488,-z*depth+.456,span,.121,1.308,'b')
      if(m.near){
        m.box(white,0,y-.964,-z*depth+.689,span+.116,.133,.786,'b')
        m.box(white,0,y-1.367,-z*depth+.891,span,.154,.789,'b')
      }
    }
    m.box(white,0,t-.039,-depth+.216,span+.326,.615,1.467,'b')
    for(const side of signs){
      const x=side*span/2
      m.tri(cream,[x,base,0],[x,t,-depth],[x,base,-depth-.511])
      m.tri(cream,[x,base,0],[x,base,-depth-.511],[x,t,-depth])
    }
    if(m.near)range(n,7.222-span/2,span/2-7.222,x=>{
      m.box(stone,x,t+.371,-depth-4.223,2.816,.568,3.754,'d')
      m.box(0x747471,x,t+.727,-depth-4.243,2.391,.267,3.125,'d')
    })
  })
}

function connectors(m){
  // High enclosed walkway over the access road to Crowne Plaza.
  m.box(cream,79.746,5.588,-88.412,58.362,.752,14.634,'t')
  m.box(roof,79.743,11.789,-88.396,58.512,.653,14.778,'d')
  for(const s of signs){
    m.at(79.739,0,-88.372+s*7.268,s<0?pi:0,()=>{
      curtain(m,58.243,5.951,11.591,.31,58.243,0x3a6d78,0x4c6164,1.49)
      for(const x of [-17.122,12.671])m.box(0x949187,x,2.136,-.922,.852,6.82,.991,'td')
    })
  }
  if(m.near)range(11,53.82,104.789,x=>{
    m.box(stone,x,5.076,-88.374,.408,.332,13.847,'t')
    for(const z of [-91.039,-85.624])m.lit(()=>m.box(0xffebc4,x+.539,5.183,z,.539,.057,1.171))
  })
  m.box(cream,60.716,4.221,47.441,23.184,10.105,45.641,'d')
  m.box(roof,60.723,9.331,47.433,23.466,.391,45.887,'d')
  for(const s of signs)m.at(60.718,0,47.441+22.851*s,s<0?pi:0,()=>{
    curtain(m,23.124,.179,8.997,.05,23.124)
    if(m.near)doors(m,8,13.189,3.779,.127,.287)
  })
}


function portico(m){
  const silver=0xb8b8b3,panels=0xc9c8c2
  m.at(-40.395,0,44.821,pi/2,()=>{
    // View from Milentija Popovića. The two lower drives pass underneath.
    m.box(stone,0,2.026,-.557,23.569,5.578,21.349,'td')
    m.at(0,0,10.155,0,()=>{
      doors(m,10,18.871,4.28,-.187,.064,silver,0x1f3036)
      for(const s of signs)m.box(cream,s*10.388,1.883,.299,.651,5.153,.643,'td')
    })
    m.box(cream,0,4.313,9.253,44.183,.708,37.278)
    m.box(shade,0,4.719,9.273,43.783,.147,37.171,'d')
    m.box(0x373b3f,0,4.824,11.881,42.97,.083,6.561,'d')
    for(const s of signs){
      m.box(0x373b3f,s*18.905,4.824,20.194,5.487,.093,15.018,'d')
      m.box(cream,s*21.752,5.175,9.614,.52,.952,36.26,'d')
      for(const z of [1.57,16.66])m.box(silver,s*14.161,1.469,z,.808,5.112,.807,'td')
      m.box(0x5e574e,s*12.779,5.224,26.372,17.987,.841,.778,'d')
      if(m.near)range(7,s*4.551,s*20.928,x=>{
        m.ball(0x586536,x,5.89,26.359,.616,.496,.616,7,4)
      })
    }
    // Slim canopy and white logotype on brushed metal.
    m.box(panels,0,10.793,.679,13.779,.637,27.998,'b')
    m.box(cream,0,10.262,.681,13.513,.452,27.981,'t')
    m.box(0x9a9893,0,10.237,14.297,13.771,1.97,.884,'b')
    m.box(silver,0,10.232,14.799,13.584,1.859,.096,'b')
    savaLogo(m,'sava centar congress',0,9.921,14.947,.906)
    for(const s of signs){
      m.box(panels,s*6.613,10.184,1.094,.403,1.813,26.187,'b')
      for(const z of [4.774,13.702]){
        m.box(silver,s*6.392,7.152,z,.538,4.907,.634,'dt')
        if(m.near)m.box(0x8e8b87,s*6.386,4.996,z,.613,.417,.708,'d')
      }
      if(m.near){
        m.box(stone,s*16.196,5.336,8.016,5.754,.986,1.722,'d')
        m.ball(0x576a3d,s*16.14,6.979,8.049,1.222,1.521,1.167,9,5)
      }
    }
    doors(m,12,15.361,5.452,4.852,-9.311,silver,glass)
    if(m.near){
      range(13,-11.486,12.312,z=>{
        m.box(stone,0,10.006,z,13.275,.071,.045,'t')
        for(const s of signs)m.lit(()=>m.box(0xfff2d4,s*4.39,9.959,z,.216,.085,.267))
      })
      for(const x of [-18.416,-11.74,-4.622,4.622,11.74,18.416]){
        m.box(0xcdcbc4,x,3.846,7.131,.493,.326,36.876,'t')
        for(let j=0;j<6;j++)m.lit(()=>m.box(0xffe6ba,x+.763,3.923,24-j*5.831,.386,.125,.967))
      }
      for(const s of signs)railing(m,s*11.322,4.797,27.762,21.016,silver,.884)
    }
    // Mapped upper approaches stop at the ground-level service network.
    for(const s of signs){
      const x=s*18.942
      const p=(dx,y,v)=>[x+dx,y+lerp(4.824,-.149,v),26.517+v*8.002]
      m.face(0x414349,p(-2.667,0,1),p(2.667,0,1),p(2.667,0,0),p(-2.667,0,0))
      for(const side of signs){
        const w=side*2.742
        m.face(cream,p(w-.179,.693,1),p(w+.179,.693,1),p(w+.179,.693,0),p(w-.179,.693,0))
        for(const a of signs){
          const u=w+a*.182
          const v=side*a>0?1:0
          m.face(cream,p(u,-.561,v),p(u,-.561,1-v),p(u,.705,1-v),p(u,.705,v))
          m.face(cream,p(u,.705,v),p(u,.705,1-v),p(u,-.561,1-v),p(u,-.561,v))
        }
        m.rod(black,p(w,.697,0),p(w,.697,1),.063,5)
        const a=p(w,.041,0),b=p(w,.041,1),c=[a[0],-.61,a[2]],d=[b[0],-.61,b[2]]
        if(side>0)m.face(stone,c,a,b,d)
        else m.face(stone,d,b,a,c)
      }
      m.face(stone,p(-2.651,-.443,0),p(2.651,-.443,0),p(2.651,-.443,1),p(-2.651,-.443,1))
      if(m.near){
        m.box(0xd0cbc0,x,.347,34.529,5.83,1.241,.384,'d')
        for(let i=0;i<5;i++)m.box(0xc53034,x+(i-2)*1.178,.615,34.746,.667,.261,.054,'b')
      }
    }
  })
}

function pool(m,grade){
  const y=grade(-96.91,96.992)
  m.at(-96.91,y,96.992,0,()=>{
    m.lathe(cream,0,0,0,[[12.941,-.561],[12.941,.526],[12.46,.611],[11.782,.611],[11.782,.227]],m.near?56:24)
    m.reflect(()=>m.drum(0x60989c,0,.324,0,11.861,.18,m.near?56:24))
    m.drum(white,0,.486,0,1.426,.776,16,1.19)
    m.radial(12,8.739,0,()=>{
      m.drum(cream,0,.613,0,1.512,.584,m.near?12:6)
      m.drum(0x6e644d,0,.931,0,1.371,.108,m.near?12:6)
      m.ball(m.shade(0x46613f,.059),0,1.074,0,1.324,.495,1.386,m.near?8:5,4)
      if(m.near)for(let j=0;j<5;j++){
        m.ball(0x607d47,.842*sin(j*1.257),1.119,.842*cos(j*1.257),.611,.471,.561,7,4)
      }
    })
  })
}

export default function congress(m){
  survey(m,-2224.3,92.7)
  const yaw=32.82*rad,g=ground(-2224.3,92.7,yaw)
  m.at(0,0,0,yaw,()=>{
    core(m)
    bars(m,-44.716,-128.214,-82.317,false,10.747)
    bars(m,-44.614,-82.316,-50.403,false,14.731)
    bars(m,-44.312,-50.402,24.224,false,10.696)
    bars(m,50.653,-114.474,-80.927,true,10.824,30)
    bars(m,54.816,-80.926,24.856,true,14.715,34.08)
    bars(m,49.211,24.857,112.38,true,10.71,31.04)
    connectors(m)
    portico(m)
    pool(m,g)
    signTower(m,g)
  })
}

function signTower(m,grade){
  const x=-94.801,z=128.23,y=grade(x,z)-.207
  const steel=0xc5c8c6,shadow=0x767d80
  m.at(x,y,z,0,()=>{
    m.box(stone,0,.285,0,5.294,.855,5.294,'d')
    m.rod(0xaab1b4,[0,.328,0],[0,33.394,0],.239,8)
    for(const a of signs)for(const b of signs){
      m.box(steel,2.231*a,17.071,2.231*b,.341,34.23,.341,'d')
      if(m.near){
        m.box(shadow,2.231*a,.939,2.231*b,.452,.455,.452,'d')
        range(11,2.248,31.57,t=>m.box(shadow,2.231*a,t,2.231*b,.392,.189,.392))
      }
    }
    // The open lattice contains a helical stair and ladder cage.
    if(m.near){
      const count=136,t=.262
      const point=(j,r,h=0)=>[r*sin(j*t),.87+.196*j+h,r*cos(j*t)]
      for(let i=0;i<count;i++){
        m.at(0,.82+.196*i,0,-i*t,()=>m.box(0x9fa4a5,0,0,.814,.314,.096,1.384,'b'))
        m.rod(0xaeb5b1,point(i,1.493,1.02),point(i+1,1.493,1.02),.036,4)
        if(i%3===0)m.rod(0x959e9f,point(i,1.491),point(i,1.491,1.026),.043,4)
      }
    }
    for(let j=0;j<4;j++)m.at(0,0,0,pi*.5*j,()=>{
      range(7,1.14,28.172,(v,i)=>{
        m.box(steel,0,v,2.24,4.508,.317,.262)
        if(i===6)return
        if(m.near){
          for(const u of [-.893,-.541,.776])m.rod(shadow,[u,v,2.161],[u,v+4.53,2.161],.039,4)
          m.rod(0xa5adaf,[-2.172,v+.101,2.119],[2.169,v+4.479,2.119],.063,4)
        }
      })
      m.box(0xd85425,0,31.124,2.077,4.331,5.702,.298,'b')
      savaLogo(m,'sc',0,30.694,2.282,2.54)
      if(m.near)savaLogo(m,'sava centar',0,29.811,2.271,.435)
    })
  })
}
