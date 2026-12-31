import {survey} from './ground.mjs'
// Novi dvor. The garden side uses the postwar 13-bay Ionic colonnade.
// The original oblique north-west street corner and the bow on Andrićev
// venac are measured separately, so the rear façade is visibly asymmetric.
import {pi,rad,sin,cos,range,tint,lerp} from './kit.mjs'
import {ashlar,stone,lit,plinth,grey,chalk,railing,glass,copper,patina,sides,course,crown,quoin,balustrade,column,pediment,pane,spire,flag,lantern} from './royal-details.mjs'
const tan=0xb6aa9b,ecru=0xd9cdbb,cream=0xf0e4d4,slate=0x79746d,sill=3.985,band=14.369,top=19.862
function skirt(m,w,z=0,y=sill){
  m.dressed(()=>m.wall(0xbeb5a7,0,(y-2.6)/2,z+.011,w,y+2.6,Math.ceil(w/2.6),4))
  course(m,0,y,z,w,.257,.235,stone)
  if(!m.near)return
  course(m,0,-.231,z,w,.143,.156,plinth)
  course(m,0,y-.215,z,w,.137,.116,ashlar)
  for(let i=0;i<7;i++)course(m,0,3.432-i*.51,z,w,.033,.042,grey,false)
}
function smallWing(m,side){
  // Open balconies to each side of the tall columns. At the street corner
  // the floor wraps the building and continues as the return elevation.
  const w=7.892,x=side*23.268
  m.at(x,0,-13.539,pi,()=>{
    m.dressed(()=>m.box(tan,0,9.254,-.367,w,10.382,.699,'btd'))
    m.box(cream,0,17.139,-.124,w,5.07,.229,'btd')
    m.box(tan,0,.529,3.399,w,6.846,6.855,'bd')
    skirt(m,w,6.838)
    pane(m,0,.609,6.844,1.982,2.516,{arch:true,bars:true,frame:ashlar})
    for(const u of [-1.186,1.186])pane(m,u,4.7,.01,1.763,3.778,{arch:true,frame:ashlar,sash:0x65574b})
    pane(m,0,10.309,.004,1.832,3.158,{arch:true})
    pane(m,0,15.43,.004,1.644,3.176,{arch:true})
    m.box(tan,0,9.14,3.434,w,.479,7.052,'b')
    crown(m,0,9.444,6.795,w+.038,.813,true)
    balustrade(m,0,9.559,6.855,w-.339,1.019)
    balustrade(m,0,4.115,6.531,w-.696,.897)
    for(const k of sides){
      const x=k*(w*.5-.453)
      column(m,x,sill,6.56,4.907,.279)
      m.box(ashlar,x,sill+2.435,6.061,.584,4.883,.553,'td')
      column(m,x,sill,.448,4.907,.28)
      if(m.near){
        m.box(tan,k*(w*.5-.66),16.95,.148,.527,4.129,.323,'b')
        m.box(lit,k*2.019,16.95,.162,.276,3.79,.364,'b')
      }
    }
    m.at(-side*w*.5,0,3.411,side*pi/2,()=>{
      skirt(m,6.844)
      pane(m,0,.799,.009,1.771,2.479,{arch:true,bars:true})
      crown(m,0,9.444,0,6.99,.841,true)
      balustrade(m,0,9.554,0,6.57,1.02)
      balustrade(m,0,4.135,-.209,6.075,.875)
      if(m.near){
        column(m,-2.194,sill,-.381,4.907,.277)
        column(m,2.194,sill,-.381,4.907,.277)
      }
    })
    crown(m,0,band,0,w,.874,true)
    crown(m,0,top,0,w+.253,.676)
  })
}
function garden(m){
  m.at(0,0,-20.371,pi,()=>{
    const span=38.462
    skirt(m,span)
    for(const side of sides){
      const x=side*(span*.5-1.106)
      m.dressed(()=>m.box(ashlar,x,10.002,-1.074,2.237,12.531,2.23,'btd'))
      quoin(m,x,4.118,15.666,.033,1.925)
      m.box(stone,x,15.807,-.123,2.419,.232,.428)
      flag(m,side*18.146,17.569,-4.105,6.679,-.507)
    }
    range(13,-15.72,15.72,(x,i)=>{
      if(i<5||i>7)pane(m,x,-.097-.024*x,.022,1.234,2.759+.024*x,{arch:true,bars:true,frame:tan,sash:slate,dark:0x283237})
      else pane(m,x,-.262,.022,2.207,3.673,{frame:0x736352,sash:0x725944,dark:0x312c26})
      pane(m,x,5.395,-1.758,1.311,3.489,{head:'triangle',sash:0x68594e,frame:ashlar,dark:0x38404a})
      pane(m,x,10.94,-1.758,1.449,3.457,{sash:0x655341,frame:ashlar,dark:0x37424d})
      if(m.near){
        for(const s of sides)course(m,x+s*1.06,10.011,-1.761,.226,10.93,.23,tan)
        course(m,x,10.267,-1.767,2.277,.128,.201,stone)
      }
    })
    range(14,-17.03,17.03,(x,i)=>{
      const fig=i%2===0
      m.box(ecru,x,4.604,-.294,.977,1.03,1.055,'td')
      m.box(lit,x,5.131,-.281,1.109,.174,1.18)
      column(m,x,5.223,-.291,10.36,.432,'ionic',0xd0c1ac)
      if(m.near){
        m.box(ashlar,x,4.61,.244,.665,.746,.061,'b')
        m.wall(0xb4a188,x,4.598,.284,.384,.451)
        if(fig)course(m,x,15.749,-.043,1.372,.247,.338,lit)
      }
    })
    balustrade(m,0,4.145,-.142,34.094,.965,14,tan)
    m.box(ashlar,0,16.393,-.818,span,1.649,2.422,'b')
    crown(m,0,17.251,.203,span+.256,.961,true)
    balustrade(m,0,17.403,.074,span+.017,.986,14)
    flag(m,0,17.354,-.093,6.513,.124)
    // The shallow entrance canopy and checkerboard paving sit below a second terrace.
    for(const x of [-4.213,-1.387,1.387,4.213]){
      m.box(0xb4a998,x,1.201,3.072,.611,4.929,.635,'td')
      m.box(stone,x,3.461,3.072,.795,.284,.84)
      m.box(plinth,x,.033,3.072,.733,1.008,.802)
    }
    m.box(ashlar,0,3.761,1.748,9.508,.636,3.868,'b')
    course(m,0,3.971,3.637,9.689,.201,.249,lit)
    balustrade(m,0,4.116,3.437,8.858,1.096,4)
    for(const s of sides)m.at(s*4.386,0,1.582,-s*pi/2,()=>balustrade(m,0,4.116,0,3.565,1.096,2))
    if(m.near)for(let i=0;i<7;i++)m.box(ashlar,0,-.203-i*.144,3.875+.293*i,7.862,.168,.392,'bd')
    if(m.near)for(let i=0;i<24;i++)for(let j=0;j<8;j++){
      if((i+j)%2===0)continue
      m.box(0x7e746f,-4.577+i*.397,4.08,.417+j*.397,.397,.031,.397,'rlfbd')
    }
  })
  for(const k of sides)smallWing(m,k)
}
function roof(m){
  // Hipped standing-seam copper perimeter around a recessed terrace.
  const eaves=top+.111,peak=top+2.913
  const ridge=(x,z)=>[x,peak,z]
  const low=(x,z)=>[x,eaves,z]
  const panel=(p,q,r,s,n)=>{
    m.face(copper,p,q,r,s)
    if(!m.near)return
    for(let i=0;i<=n;i++){
      const t=i/n
      const A=p.map((a,j)=>lerp(a,q[j],t)),B=s.map((a,j)=>lerp(a,r[j],t))
      m.rod(patina,A,B,.032,4)
    }
  }
  panel(low(-24.112,17.989),low(27.741,17.989),ridge(23.384,11.631),ridge(-22.956,11.631),74)
  panel(low(19.442,5.295),low(-19.182,5.295),ridge(-22.956,11.631),ridge(23.384,11.631),65)
  for(const k of sides){
    const x=k<0?-27.412:27.741,mid=k<0?-22.956:23.384,inner=k<0?-19.182:19.442
    let left=low(x,-14.003),right=low(x,k<0?14.47:17.989),r=ridge(mid,11.631),l=ridge(mid,-9.313)
    if(k<0){panel(left,right,r,l,45);m.tri(copper,right,low(-24.112,17.989),r)}
    else panel(right,left,l,r,45)
    left=low(inner,-14.003);right=low(inner,5.295)
    if(k<0)panel(right,left,l,r,33)
    else panel(left,right,r,l,33)
    const a=low(Math.max(x,inner),-14.003),b=low(Math.min(x,inner),-14.003)
    m.tri(copper,a,b,l)
    m.rod(patina,a,l,.064,5)
    m.rod(patina,b,l,.064,5)
    if(m.near)for(const z of [-7.593,-2.578,2.684,6.992]){
      m.box(tan,mid,peak+.324,z,.521,.827,.571,'d')
      m.box(patina,mid,peak+.763,z,.62,.11,.702)
    }
  }
  range(7,-16,16,(x,i)=>{
    if(i%2===0)return
    for(const k of sides){
      m.box(ashlar,x+k*.324,peak+.705,11.63,.563,1.714,.68,'d')
      m.rod(railing,[x+k*.324,peak+1.45,11.63],[x+k*.324,peak+1.979,11.63],.153,6)
    }
  })
  m.box(0xbfb6ac,0,17.256,-7.382,38.721,.39,25.528,'d')
  if(m.near)for(let i=0;i<42;i++)for(let j=0;j<27;j++){
    if((i+j)%2===0)continue
    m.box(0x958b82,-18.684+i*.915,17.451,-19.117+j*.917,.915,.044,.917,'frlbd')
  }
  m.at(0,0,5.543,pi,()=>{
    range(11,-15.821,15.821,x=>pane(m,x,17.476,0,1.487,1.936,{arch:true}))
    crown(m,0,top,0,38.611,.453)
  })
}
function street(m){
  // The arched street bays, rusticated piers and white painted sash windows
  // are distinct from the larger brown-framed park colonnade.
  m.at(-26.994,0,-2.586,pi/2,()=>{
    const w=21.775
    skirt(m,w)
    range(6,-8.432,8.432,(x,i)=>{
      pane(m,x,.111,0,1.245,2.702,{arch:true,bars:true,sash:stone})
      pane(m,x,4.795,0,1.542,3.432,{arch:true,head:'triangle',shield:true,frame:ashlar})
      pane(m,x,10.124,0,1.52,3.183,{arch:true,frame:ashlar})
      pane(m,x,15.644,0,1.51,3.251,{arch:true})
      if(m.near){
        for(const d of sides){
          course(m,x+d*1.144,9.022,0,.314,9.377,.176,tan)
          course(m,x+d*1.042,16.931,0,.261,3.951,.144,ecru)
        }
        if(i%4===1){
          m.box(0xdcd8cc,x+.842,2.03,.284,.923,.617,.451,'b')
          m.ball(0x757773,x+.986,2.043,.504,.224,.224,.015,9,4)
          m.box(0xbdbdb9,x+.699,9.937,.277,.834,.536,.456,'b')
        }
      }
    })
    for(const x of [-10.55,10.55])quoin(m,x,sill,band-.845,0,.939)
    course(m,0,9.438,0,w,.155,.17,ashlar)
    crown(m,0,band,0,w,1.024,true)
    crown(m,0,top,0,w,.783)
  })
}
function walkway(m){
  const facade=(w,n,curved=false)=>{
    skirt(m,w)
    range(n,-w*.5+w/(2*n),w*.5-w/(2*n),(x,i)=>{
      pane(m,x,.092,0,1.241,2.691,{arch:true,bars:true})
      pane(m,x,4.814,0,1.571,3.451,{arch:true,head:'triangle',shield:true})
      pane(m,x,10.173,0,1.52,3.015,{arch:true,head:curved?'straight':'none'})
      pane(m,x,15.562,0,1.494,3.039,{arch:true})
      if(m.near)for(const d of sides)course(m,x+d*1.17,9.215,0,.275,9.214,.199,tan)
    })
    if(!curved)for(const d of sides)quoin(m,d*(w*.5-.359),sill,band-.87,0,.681)
    course(m,0,9.448,0,w,.195,.181,ashlar)
    crown(m,0,band,0,w,.821,true)
    crown(m,0,top,0,w,.81)
  }
  m.at(-11.657,0,17.608,0,()=>facade(13.991,4))
  m.at(16.449,0,17.608,0,()=>facade(21.73,6))
  const r=6.073,z=14.399,central=.462
  const arc=1.063
  const p=Array.from({length:6},(_,i)=>[central+r*sin(-arc+i*arc*.4),z+r*cos(-arc+i*arc*.4)])
  m.dressed(()=>m.plan(tan,p,-2.694,band))
  m.plan(cream,p,band,top,copper)
  for(let j=0;j<5;j++){
    const [x0,z0]=p[j],[x1,z1]=p[j+1]
    const a=Math.atan2(z1-z0,x1-x0)
    m.at((x0+x1)*.5-.014*sin(a),0,(z0+z1)*.5+.014*cos(a),a,()=>facade(Math.hypot(x1-x0,z1-z0),1,true))
  }
  m.dressed(()=>m.plan(ashlar,p,top+.06,top+.421,copper))
}
function portico(m){
  // Park entrance overlooking the Ivo Andrić steps.
  m.at(27.392,0,2.013,-pi/2,()=>{
    skirt(m,30.946)
    range(7,-12.263,12.263,(x,i)=>{
      const wide=i===3
      if(i<2||i>4)pane(m,x,1.672,.016,1.217,1.978,{arch:true,bars:true})
      pane(m,x,wide?1.98:4.695,.016,wide?2.524:1.798,wide?6.064:3.565,{arch:true,head:wide?'none':'triangle',shield:!wide})
      pane(m,x,10.137,.016,1.794,3.125,{arch:true})
      pane(m,x,15.497,.016,1.792,3.261,{arch:true})
      if(m.near)for(const d of sides){
        course(m,x+d*1.555,9.056,0,.322,9.526,.208,tan)
        course(m,x+d*1.44,17.093,0,.206,4.11,.146,ecru)
      }
    })
    for(const d of sides){
      quoin(m,d*14.982,sill,band-.832,.13,.839)
      flag(m,d*6.442,13.674,.422,4.464,.42)
    }
    crown(m,0,band,0,31.142,1.059,true)
    crown(m,0,top,0,31.235,.767)
    m.box(stone,0,8.723,1.012,10.906,.785,2.182,'b')
    crown(m,0,9.079,1.981,11.235,.892,true)
    balustrade(m,0,9.248,2.013,10.742,.975,5)
    range(4,-4.64,4.64,x=>{
      column(m,x,2.035,1.503,6.468,.329,'ionic')
    })
    m.box(ecru,0,.916,1.049,11.057,2.186,2.124,'db')
    if(m.near){
      for(let j=0;j<5;j++){
        const y=1.867-.138*j
        m.box(stone,0,y*.5,2.129+.189*j,10.531,y,.23,'db')
      }
      for(const d of sides){
        m.box(0x493c34,d*.604,3.854,.164,1.179,3.787,.244,'db')
        for(let i=0;i<3;i++){
          m.box(0x665142,d*.604,2.641+1.15*i,.291,.938,1.039,.04,'db')
        }
      }
      lantern(m,0,7.036,.904)
      for(const d of sides)m.at(5.307*d,0,.999,-d*pi/2,()=>balustrade(m,0,9.248,0,1.943,.975,2))
    }
  })
}
function tower(m){
  m.at(-22.722,0,13.245,0,()=>{
    const r=4.834,z=r*cos(pi/8)
    m.dressed(()=>m.drum(0xd3c6b3,0,9.631,0,r,24.723,8,r,pi/8,false))
    m.drum(stone,0,21.945,0,r+.417,.291,8,r+.417,pi/8,false)
    m.drum(tan,0,22.485,0,r+.104,.889,8,r+.104,pi/8,false)
    m.drum(lit,0,22.926,0,r+.329,.185,8,r+.329,pi/8,false)
    m.radial(8,z,0,i=>{
      if(i===0||i===6||i===7){
        skirt(m,3.738)
        pane(m,0,.032,.035,1.36,2.647,{arch:true,bars:true})
        pane(m,0,4.625,.035,1.531,3.798,{arch:true,head:'triangle',shield:true})
        pane(m,0,10.254,.035,1.576,3.071,{arch:true,head:'triangle'})
        pane(m,0,15.131,.035,1.572,3.08,{arch:true,head:'triangle'})
        course(m,0,9.579,0,3.917,.256,.33,lit)
        crown(m,0,band,0,3.828,.72,true)
        crown(m,0,19.376,0,3.812,.621)
      }
      if(m.near){
        pane(m,0,20.142,0,1.353,.682,{frame:tan,sash:tan})
        crown(m,0,21.764,0,3.896,.609,true)
        balustrade(m,0,22.075,.147,3.37,.844,2)
      }
    })
    spire(m,0,23.063,0,4.106,false)
  })
}
export default function novi(m){
  survey(m,251.34,10.8)
  m.at(0,0,0,-21.62*rad,()=>{
    const outline=[[-26.969,-13.491],[27.371,-13.491],[27.371,17.579],[-23.977,17.579],[-26.969,14.551]]
    m.dressed(()=>m.plan(0xc0b6a6,outline,-2.73,band,slate))
    m.box(0xb8aa98,0,7.248,-15.122,38.428,19.986,6.951,'df')
    m.box(tan,0,.627,-18.914,38.431,6.592,2.884,'fd')
    const upper=[[-26.969,-13.491],[-19.184,-13.491],[-19.184,5.561],[19.34,5.561],[19.34,-13.491],[27.371,-13.491],[27.371,17.579],[-23.977,17.579],[-26.969,14.551]]
    m.plan(cream,upper,band-.034,top-.012,copper)
    garden(m);roof(m);street(m);walkway(m);portico(m);tower(m)
  })
}
