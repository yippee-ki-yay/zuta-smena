// Palata Srbije (former Federal Executive Council). Geometry is in metres
// in the local frame of Bulevar Mihajla Pupina. The four office ends are
// splayed, with the Danube side much closer to parallel.
import {pi,rad,range,sin,cos,tint} from './kit.mjs'
import {doors,edge,ground,signs,tricolor,under} from './novi-kit.mjs'

const ivory=0xf3eee3,brac=0xf5f1e7,grout=0xaba69c,plinth=0x948b80,stone=0xdad4c9,
  glass=0x435159,silk=0xbac7c8,steel=0xa0a7ab,roof=0x686260
const contour=[[-119.5,31.9],[-104.6,35.8],[-89.9,-13.7],[-84.3,-34.9],[-16.6,-27.5],
 [46.9,-26.9],[69.2,-27.2],[111.2,-30.9],[112.6,-23.4],[128.4,40.7],
 [144.4,36.4],[129.8,-19.6],[131.2,-20],[127.8,-37],[127.3,-47.5],[128.3,-60],
 [126.5,-60.2],[130.3,-118.9],[114.7,-119.4],[109.4,-41.1],[98.3,-39.2],
 [97.4,-45.5],[36.9,-40.8],[-24,-41.5],[-73.1,-48],[-73.3,-44.6],
 [-81.1,-45.4],[-83.1,-67.7],[-85.3,-124.3],[-101,-123.9],[-98.8,-65.2],
 [-99.9,-65.4],[-100.2,-49.4],[-101.9,-37.3],[-104.7,-25.7],[-102.9,-25.2]]
const fronts=[[-94.8,2.4],[-87.3,4.6],[-69,8.8],[-30,12.3],[-30.1,-6.4],[-59.4,-8.8],[-89.9,-13.7]]
const east=[[58.9,13.9],[83.7,12.8],[120.4,8.2],[116,-9.6],[92.1,-6.6],[59.1,-4.5]]
const low=[[-30.6,42.1],[58.5,42.9],[59.1,-4.5],[46.6,-4.6],[46.9,-26.9],[-16.6,-27.5],[-16.9,-6.3],[-30.1,-6.4]]
const high=[[-17.7,29.2],[52.3,30.1],[51.9,9],[31.6,9.6],[32.1,-20.2],[18.2,-19.9],[2.9,-20.6],[2.8,8.5],[-17.1,7.8]]

function col(m,x,z,h,w=.74){
  m.box(ivory,x,(h-1.05)/2,z,w,h+1.05,w,'dt')
  if(m.near){
    m.box(grout,x,.12,z,w+.05,.72,w+.05,'dt')
    m.box(stone,x,h-.19,z,w+.146,.4,w+.146,'t')
  }
}

function office(m,w,core,short){
  // Six registers are cut into a thin marble screen. Transoms and
  // occasional drawn blinds stop the facade reading as one dark ribbon.
  const n=Math.round((w-.85)/(core?2.04:2.82)),a=(w-.85)/n
  const bottom=4.655,H=24.8
  m.reflect(()=>m.wall(glass,0,bottom+H*.5,.028,a*n,H,n,1))
  if(!core){
    range(7,bottom,bottom+H,y=>{
      if(m.near){
        m.box(ivory,0,y,.188,w,1.512,.344,'b')
        m.wall(grout,0,y-.644,.374,w,.056)
      }else m.wall(ivory,0,y,.084,w,1.52)
    })
    if(m.near)for(let j=0;j<6;j++){
      const y=bottom+(j+.5)*H/6
      m.wall(steel,0,y+.573,.112,w-.56,.074)
      range(n,(.5-.5*n)*a,(.5*n-.5)*a,x=>{
        const k=m.random()
        if(k<.17)m.wall(silk,x,y+.519,.092,a-.656,1.39)
        else if(k<.34)m.reflect(()=>m.wall(0x7e959f,x,y,.072,a-.597,2.63))
        else if(k>.945)m.wall(0xd7c9af,x,y,.122,a-.597,2.63)
        m.wall(steel,x+.243*a,y,.148,.072,2.638)
      })
    }
  }else if(m.near){
    range(12,bottom+.73,bottom+H-.93,y=>m.wall(steel,0,y,.107,w-.65,.154))
  }
  range(n+1,-a*n*.5,a*n*.5,x=>{
    const t=core?.886:.698
    if(m.near)m.box(m.shade(brac,.035),x,bottom+.5*H,core?.412:.22,t,H+.765,core?.852:.405,'bt')
    else m.wall(ivory,x,bottom+.5*H,.141,t,H+.57)
  })
  if(m.near){
    m.box(stone,0,4.202,.31,w,.624,.647,'b')
    m.box(steel,0,30.39,.044,w,.148,.58,'bd')
    if(!short&&w>13)range(Math.max(2,Math.round(w/11)),4-w/2,w/2-4,x=>{
      m.box(0x706c6a,x,30.962,-2.05,1.52,.923,2.13,'d')
      m.box(0xaaa597,x,31.456,-2.05,1.74,.119,2.35,'d')
    })
  }
  if(!short){
    m.reflect(()=>m.wall(0x38484d,0,2.033,.034,w,3.7))
    range(Math.ceil(w/5.7)+1,.35-w/2,w/2-.35,x=>col(m,x,.31,4.19,.612))
    if(m.near)m.box(plinth,0,.18,.227,w,.734,.47,'b')
  }
}

function offices(m){
  m.dressed(()=>m.plan(brac,contour,-1.25,30.5,roof),3)
  contour.forEach((a,i)=>{
    const b=contour[(i+1)%contour.length]
    edge(m,a,b,w=>{
      const core=(i>=12&&i<=14)||(i>=31&&i<=33)
      if([0,9,17,28].includes(i)){
        m.box(ivory,0,30.15,.034,w,.711,.491,'b')
        if(m.near)for(const s of signs)m.wall(stone,s*(w/2-.189),17,.028,.378,25)
      }else if(w>16.4||core)office(m,w,core,[1,2,3,4,5,6,8].includes(i))
      else if(w>7)office(m,w,false,true)
    })
  })
  m.at(-90.3,0,-93.5,87.96*rad,()=>{
    m.box(0x584f4a,0,30.86,0,53,.731,7.2,'d')
    m.box(steel,0,31.425,0,54,.43,8.7,'d')
  })
  m.at(121.12,0,-83.6,93.6*rad,()=>{
    m.box(0x625f57,0,30.859,0,57,.723,7.1,'d')
    m.box(steel,0,31.41,0,58,.422,8.64,'d')
  })
  for(const [x,z,a] of [[-101.97,-18.7,-76.2],[125.5,-15.9,76.3]]){
    m.at(x,0,z,a*rad,()=>{
      m.box(plinth,0,31.15,0,78,1.31,8.23,'d')
      m.box(0x9cafaf,0,31.974,0,79,.405,10.78,'d')
    })
  }
  if(m.near){
    tricolor(m,116.8,31.63,-78,7.2)
    tricolor(m,35.2,30.45,-34.2,8.3,1.22)
  }
}

function promenades(m){
  for(const [p,edges] of [[fronts,[1,2,4,5]],[east,[0,1,3,4]]]){
    m.plan(ivory,p,5,13.94,roof)
    under(m,stone,p,5)
    for(const k of edges)edge(m,p[k],p[k+1],w=>{
      const n=Math.round(w/1.558)
      m.reflect(()=>m.wall(0x46565f,0,9.532,.041,w,6.55,n))
      range(n+1,.15-w/2,w/2-.15,x=>{
        if(m.near)m.box(brac,x,9.54,.186,.31,6.61,.39,'bdt')
        else m.wall(brac,x,9.54,.076,.31,6.61)
      })
      for(const y of [6.2,12.81])m.box(0xd9d6cc,0,y,.146,w,.264,.473,'b')
      if(m.near)for(const y of [7.42,10.7,11.8])m.wall(silk,0,y,.115,w,.119)
      range(Math.round(w/6.9),3.1-w/2,w/2-3.1,x=>col(m,x,-.95,5.05))
    })
  }
  // The outer colonnades have four barrel-vault lanterns over each garage.
  for(const [p,w,z,a] of [
    [[[-174.2,47.2],[-106.5,68.2],[-95.4,35.5],[-114.2,13.7],[-164.7,13.1]],-133.8,35.8,.265],
    [[[135.6,68.2],[203.5,52.7],[194.6,20.3],[139.9,19.1],[120.4,8.2]],164.6,38.7,-.237]
  ]){
    m.plan(ivory,p,4.8,5.71,roof)
    under(m,stone,p,4.8)
    p.forEach((q,i)=>edge(m,q,p[(i+1)%p.length],l=>{
      if(i===2&&w<0||i===3&&w>0)return
      range(Math.ceil(l/7.57),3.1-l/2,l/2-3.1,x=>col(m,x,-1.29,4.82,.71))
      if(m.near)m.box(brac,0,5.56,.012,l,.25,.337,'b')
    }))
    m.at(w,0,z,a,()=>{
      m.box(0x514b46,0,1.91,-1,58,5.79,27.8,'td')
      m.box(stone,0,5.91,-1,58,.397,27.8,'d')
      m.reflect(()=>m.wall(0x354148,0,2.62,12.932,57,4.01))
      range(4,-19.7,19.7,x=>{
        m.box(plinth,x,6.29,0,7.63,.47,20.56,'d')
        if(!m.near)return
        const pt=(j,r=1)=>[x+3.573*r*cos(pi*j/8),6.515+1.52*r*sin(pi*j/8)]
        for(let i=0;i<8;i++){
          const [u,v]=pt(i),[s,t]=pt(i+1)
          m.reflect(()=>m.face(0x55595b,[u,v,10],[s,t,10],[s,t,-10],[u,v,-10]))
          if(i>0)m.box(steel,u,v,0,.107,.108,20,'d')
          m.tri(0x6f6e69,[x,6.511,10],[u,v,10],[s,t,10])
          m.tri(0x6f6e69,[x,6.511,-10],[s,t,-10],[u,v,-10])
        }
      })
    })
  }
}

function halls(m){
  m.dressed(()=>{
    m.plan(brac,low,5,18.45,roof)
    m.plan(brac,high,18.39,24.39,roof)
    m.plan(ivory,[[-6.4,-21.1],[18.2,-19.9],[43.2,-20.5],[42.9,-27],[-6,-27.4]],18.42,26.37,grout)
  },3)
  under(m,stone,low,5)
  m.box(0x837f75,14.4,2.04,2.65,80.4,5.99,48.38,'td')
  m.box(0x4a4540,14.5,1.956,27.56,36,6.25,1.49,'td')
  edge(m,low[0],low[1],w=>{
    // The porte cochère sits above the carriageway, with a line of
    // supports on the reception side and set-back piers to the south.
    const span=w-8.58
    m.reflect(()=>m.wall(0x33474f,0,11.83,.037,span,8.451,23))
    const tones=[0x9faeb1,0xb5c4c2,0x89a3a7,0x64818a,0x4e6b76,0x4b5c64,0x596872,0x526574,0x9aaea8]
    range(29,-span*14/29,span*14/29,(x,i)=>{
      const c=m.shade(tones[Math.floor(i*.348)%tones.length],.079)
      m.reflect(()=>m.wall(c,x,10.557,.066,span/29-.087,5.657))
      if(m.near){
        m.reflect(()=>m.wall(tint(c,.789),x,14.63,.08,span/29-.087,2.273))
        m.box(steel,x-span/58,11.803,.155,.094,8.37,.136,'bdt')
        m.wall(0x819496,x,12.64,.089,span/29-.072,.065)
      }
    })
    for(const y of [7.51,16.14])m.box(grout,0,y,.199,span,.29,.427,'b')
    m.box(brac,0,17.32,.271,w,2.325,.578,'b')
    m.box(brac,0,6.13,.272,w,2.27,.578,'b')
    m.box(stone,0,5.1,.531,w,.31,.561,'b')
    m.box(0x534f4c,0,5.52,.587,w,.102,.049,'bd')
    for(const s of signs)m.box(brac,s*(w+span)/4,11.832,.257,.5*(w-span),9.2,.535,'b')
    m.box(0x292d2f,0,2.269,-13.821,76,4.791,.339,'b')
    range(11,-34,34,x=>{
      m.at(x,0,-13.621,0,()=>doors(m,4,5.85,4.37,-.16,0,steel,0x293238))
    })
    range(12,-37.434,37.434,x=>col(m,x,-12.85,5.03,.793))
    for(const s of signs){
      col(m,s*41.6,-14.51,5.03,1.209)
      col(m,s*23.33,-1.943,5.057,.98)
      col(m,s*37.414,-1.943,5.057,.98)
      if(m.near){
        m.box(grout,s*28.589,.21,-1.938,23.346,.927,1.623,'d')
        m.box(ivory,s*28.589,.754,-1.938,23.466,.197,1.745,'d')
      }
    }
    if(m.near){
      range(19,-42.3,42.3,x=>{
        m.box(grout,x,4.95,-7.423,.196,.129,14.761,'t')
        for(const v of [-4,-8,-12])m.lit(()=>m.box(0xfee3b2,x+.542,4.976,v,1.119,.079,.336,'t'))
      })
      m.box(0x9b9186,0,.075,-13.13,26,.188,.981)
      m.box(0xad9d85,0,.077,-12.08,13,.137,1.153)
      m.box(0xa43729,0,.18,-12.649,3.461,.045,2.273)
    }
  })
  for(const k of [1,7])edge(m,low[k],low[(k+1)%low.length],w=>{
    m.reflect(()=>m.wall(glass,0,11.48,.027,w*.532,7.753))
    range(13,-w*.266,w*.266,x=>m.box(ivory,x,11.48,.17,.498,7.8,.375,'bt'))
    for(const y of [7.514,15.457])m.box(stone,0,y,.178,w*.538,.23,.437,'b')
  })
  for(const k of [1,7])edge(m,high[k],high[(k+1)%high.length],w=>{
    m.reflect(()=>m.wall(glass,0,21.455,.049,w*.924,4.993))
    range(11,-w*.463,w*.463,x=>m.box(brac,x,21.45,.128,.455,5,.317,'b'))
    m.box(0x89aaa5,0,24.526,.034,w+.774,.328,1.589,'b')
  })
  m.drum(0xafa59a,16.71,24.755,12.86,9.923,.78,32)
  m.lathe(0x99aba8,16.71,24.99,12.86,[[9.79,0],[8.53,.624],[5.06,1.39],[0,1.71]],32)
  if(m.near){
    m.at(16.71,24.99,12.86,0,()=>m.radial(20,0,0,()=>{
      m.rod(steel,[0,.03,9.826],[0,1.45,5.067],.047,5)
      m.rod(steel,[0,1.45,5.067],[0,1.76,0],.047,5)
    }))
  }
}

function awnings(m){
  const rear=[[-17.5,-61.4],[2.87,-56],[26.8,-55.2],[49.1,-59.8],[47.9,-69],[-16.4,-70.7]]
  const l=[[-103,-32.6],[-110,-34.3],[-117.6,-24.3],[-126.4,-29.8],[-121.2,-40.8],[-119.6,-48.3],[-119.8,-61],[-121.8,-68.1],[-112.2,-71.3],[-107.1,-59.4],[-100,-60.6]]
  const r=[[129.4,-29.1],[141.4,-31.3],[149,-20.5],[158.4,-25.8],[153.3,-36.6],[151.9,-47.1],[152.7,-55.5],[155.2,-63.8],[145.2,-66.9],[140.3,-55.9],[127.9,-56]]
  m.box(stone,15,2.02,-48.17,25.9,6.04,15.74,'dt')
  m.at(15,0,-56.083,pi,()=>doors(m,10,20.85,4.91,.11,0))
  for(const p of [rear,l,r]){
    m.plan(brac,p,5,5.862,grout)
    under(m,stone,p,5)
    if(m.near)p.forEach((a,i)=>edge(m,a,p[(i+1)%p.length],w=>m.box(ivory,0,5.862,0,w,.192,.34,'bd')))
  }
  for(const [x,z] of [[-124.32,-30.5],[-119.84,-43.54],[-118.336,-53.79],[-120.6,-67.04],[156.93,-26.91],[151.85,-38.45],[150.74,-50.76],[153.59,-62.91]]){
    col(m,x,z,5.13,.637)
  }
  for(const x of [-9.85,5.919,24.762,40.74])col(m,x,-68.5+.025*x,5.16)
}

function plaza(m,grade){
  // Curved outside parapets of the two service drives step down to the
  // entrance. These follow the surveyed edge of the small gardens.
  for(const s of signs){
    const walls=s===1?[[58.5,42.9],[72.5,47.3],[82.5,54.3],[64.3,57.3],[57.3,62.6],[53.3,69.2]]:[[-30.6,42.1],[-47.6,46.4],[-53.2,51.9],[-38.8,55.4],[-28.5,62],[-23,68.8]]
    if(m.near)for(let j=1;j<walls.length;j++){
      const a=walls[j-1],b=walls[j]
      edge(m,a,b,w=>{
        const y=grade(...a)+.621
        m.box(0xb7ac9e,0,y-.548,0,w,1.12,.681,'d')
        m.box(ivory,0,y+.077,0,w+.283,.192,.831,'d')
      })
    }
    for(let i=0;i<7;i++){
      const x=14+s*(20.21+i*5.517),z=46.83+i*.649
      const y=grade(x,z)
      m.ball(m.shade(0x4d5a31,.09),x,y+1.033,z,1.848,1.585,1.898,m.near?8:5,m.near?5:3)
      if(m.near)m.ball(0x567047,x+.417,y+.799,z+1.71,1.39,1.102,1.647,7,4)
    }
    for(const x of [14+s*34.98,14+s*72.831]){
      const z=91.1,y=grade(x,z)
      m.drum(grout,x,y+.608,z,.433,1.415,7)
      m.rod(steel,[x,y,z],[x,y+8.324,z],.193,7,.121)
      if(m.near)m.lit(()=>m.drum(0xffefcd,x,y+8.416,z,.293,.279,8))
    }
  }
}
export default function palace(m){
  const yaw=31.48*rad
  m.at(0,0,0,yaw,()=>{
    offices(m)
    promenades(m)
    halls(m)
    awnings(m)
    plaza(m,ground(-2584.5,-1130,yaw))
  })
}
