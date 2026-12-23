// Plava dvorana, Sava Centar. The concert entrance has three joined
// inclined glass planes and a low cantilever over the patterned garden.
import {pi,rad,range} from './kit.mjs'
import {curtain,doors,ground,savaLogo,signs} from './novi-kit.mjs'

const glass=0x286273,blue=0x253c57,sky=0x4b8794,silver=0xc1c7c5,
 black=0x273536,steel=0x6a7b7c,ivory=0xe8e3d7,stone=0xcbc5b9,dark=0x9d9688

function stage(m){
  // Stage house rises behind the auditorium on the west side.
  m.box(ivory,-42.92,8.041,.46,57.647,18.36,69.621,'d')
  m.box(stone,-42.96,17.327,.46,57.832,.447,69.782,'d')
  m.box(0xd4cec1,-18.979,20.66,.345,69.421,7.276,50.186,'d')
  m.box(stone,-18.96,24.318,.347,69.708,.229,50.398,'d')
  m.box(blue,-50.681,25.251,.235,22.618,17.457,38.928,'d')
  m.box(0x333b46,-50.716,33.96,.235,22.812,.457,39.117,'d')
  for(const s of signs){
    const z=s<0?-34.431:35.366
    m.at(-42.908,0,z,s<0?pi:0,()=>{
      m.box(dark,0,5.869,0,57.607,.877,1.128,'b')
      m.reflect(()=>m.wall(0x485c63,0,8.714,.064,38.973,4.172))
      for(let i=0;i<2;i++)range(19,-19.291,19.291,x=>{
        const y=7.751+i*1.816
        if(m.near){
          m.box(steel,x,y,.315,1.284,1.062,.639,'b')
          m.reflect(()=>m.wall(0x22353f,x,y,.682,1.059,.838))
        }else m.wall(black,x,y,.102,1.11,.873)
      })
      m.box(ivory,0,8.62,.115,39.321,.716,.824,'b')
      if(m.near){
        range(23,-27.483,27.483,x=>m.wall(0xafadac,x,13.632,.044,.039,6.241))
        range(14,-27,27,x=>m.box(0x918d84,x,2.592,.227,.124,5.651,.475,'b'))
        m.box(0x72706a,0,4.274,.272,56.42,.247,.823,'b')
      }
    })
    m.at(-45.952,0,s<0?-37.276:39.079,s<0?pi:0,()=>{
      m.box(ivory,0,2.126,0,8.147,5.939,6.883,'d')
      doors(m,4,5.414,3.814,.13,3.514,steel,black)
      m.box(stone,0,4.569,3.741,8.469,.477,1.431,'b')
    })
  }

  for(const [x,z,a,w] of [[-62.067,.206,pi/2,38.677],[-50.631,19.761,0,22.341],[-50.731,-19.284,pi,22.339],[-39.347,.239,-pi/2,38.839]]){
    m.at(x,0,z,a,()=>{
      for(const v of [24.491,33.837])m.box(0x2c3f4e,0,v,.162,w,.313,.459,'b')
      if(m.near){
        range(Math.ceil(w/1.441),.13-w/2,w/2-.13,u=>m.wall(0x46576b,u,28.972,.07,.067,8.654))
        range(4,26.121,32.441,y=>m.wall(0x142c44,0,y,.079,w,.059))
      }
    })
  }
  m.at(-71.771,0,.546,pi/2,()=>{
    curtain(m,69.936,9.48,17.059,2.896,69.936,0x314f63,steel)
    m.box(stone,0,9.432,0,70.027,.5,.761,'b')
  })
  if(m.near){
    m.box(0x2e3e50,-49.15,35.12,.21,10.861,2.149,11.162,'d')
    m.box(0x454b4f,-49.151,36.229,.21,11.121,.189,11.431,'d')
    for(const z of [-17.787,-4.571,6.46,17.781]){
      m.box(0xacada8,-23.81,24.908,z,12.718,.911,5.124,'d')
      m.box(0x777477,-23.818,25.39,z,12.81,.093,5.202,'d')
    }
  }
}

function hall(m){
  // The lower edge splays 16m on both sides as the roof descends.
  const h=21.827,b=5.627
  m.box(0xa29c91,17.492,2.055,-.814,63.032,6.073,83.471,'d')
  m.box(ivory,17.486,5.102,-.802,63.826,1.079,84.549,'d')
  m.box(stone,9.404,h,-.794,47.521,.374,51.891,'d')
  m.at(49.292,0,-.815,-pi/2,()=>{
    curtain(m,83.752,b,h,16.193,51.563,glass,steel,1.664,2.244)
    // A set of deep pale mullions stands proud of the glass.
    range(7,-.75,.75,s=>{
      m.rod(0xbac8c2,[s*41.776,b,.256],[s*25.79,h,-15.939],.158,5)
      if(m.near)for(const y of [8.441,15.913])m.rod(silver,[s*(41.87+b-y),y,b-y+.04],[s*(41.87+b-y),y,b-y+.74],.086,5)
    })
    m.box(black,0,h+.073,-16.111,51.849,.459,.579,'bd')
    m.reflect(()=>m.wall(0x2d4149,0,2.568,.09,77.7,4.216))
    range(17,-37.17,37.17,x=>m.box(ivory,x,2.115,.516,.418,5.983,.73,'dt'))
    for(const x of [-28.468,-18.14,18.14,28.468]){
      m.at(x,0,0,0,()=>doors(m,6,7.472,4.239,-.016,.154,steel,0x36444a))
    }
    m.at(0,0,.219,0,()=>doors(m,18,28.463,4.137,.14,.094))
  })
  for(const s of signs){
    const z=-.815+s*41.876
    m.at(17.489,0,z,s<0?pi:0,()=>{
      curtain(m,63.605,b,h,16.093,47.412,sky,steel,1.887,2.139,-8.096*s)
      m.reflect(()=>m.wall(0x2a4249,0,2.228,.296,60.477,4.245))
      range(12,-30.459,30.459,x=>m.box(ivory,x,2.018,.586,.55,6.1,.932,'dt'))
      if(m.near){
        range(27,-29.93,29.93,x=>m.wall(steel,x,2.327,.365,.101,4.668))
        for(const u of [-18.332,3.714,18.927])m.at(u,0,0,0,()=>doors(m,4,5.12,4.008,.071,.447))
      }
    })
    const y=s>0?35.287:-34.427
    const c=s>0?25.394:-24.762
    const p=[[-14.274,b,z],[-14.274,h,-.815+s*25.783],[-14.274,h,c],[-14.274,5.146,c]]
    m.face(0xb9b1a3,...p)
    m.face(0xb9b1a3,...[...p].reverse())
    m.box(0xc5c3bb,-14.26,10.914,y,.71,12.402,.867,'d')
  }
}

function entry(m,grade){
  m.at(49.236,0,-1.427,-pi/2,()=>{
    m.box(dark,0,-.579,11.131,33.843,1.772,22.337,'d')
    m.box(ivory,0,.288,11.21,33.899,.153,22.531,'d')
    // Broad, low forecourt stairs and projecting canopy (OSM 1109041834).
    for(let i=0;i<6;i++)m.box(stone,0,.162-i*.149,22.638+i*.476,33.846,.225,.517,'d')
    m.box(stone,0,5.318,11.138,34.81,.867,23.921,'t')
    m.box(0x8c8986,0,5.76,11.131,34.961,.19,24.122,'d')
    m.box(ivory,0,4.857,11.153,33.929,.192,23.476,'t')
    m.box(0xada69a,0,5.513,23.191,34.981,1.203,.298,'b')
    savaLogo(m,'sava centar',0,5.131,23.393,1.132)
    range(5,-14.927,14.927,x=>m.box(silver,x,2.541,16.626,.349,4.822,.511,'td'))
    for(const x of [-13.54,13.54])m.box(ivory,x,2.34,7.53,5.981,4.49,.418,'td')
    if(m.near){
      range(17,-15.78,15.78,x=>{
        m.box(0xbfb9ad,x,4.753,11.611,.066,.068,22.564,'t')
        for(const z of [3.951,9.633,15.641,21.739])m.lit(()=>m.box(0xffebc7,x+.178,4.702,z,.151,.067,.252))
      })
      for(const s of signs){
        m.box(0xb7b5b1,s*16.66,.718,17.461,.615,.887,10.257,'d')
        m.rod(steel,[s*8.353,1.278,22.157],[s*8.353,.28,25.781],.05,6)
        for(let j=0;j<4;j++)m.rod(steel,[s*8.353,.293-j*.255,22.451+j*.969],[s*8.353,1.192-j*.255,22.451+j*.969],.039,6)
      }
    }
  })
  const beds=[
    [[85.5,-12.8],[91.6,-12.4],[95.9,-14.1],[107.9,-26.3],[107.3,-32.5],[101.8,-30.7],[89.7,-18.5],[85.5,-16.8]],
    [[85.9,14],[90,15.6],[102.6,27.3],[108.1,28.9],[108.6,22.7],[96.1,11],[91.8,9.3],[85.7,10.1]],
    [[91.2,-5.6],[99.3,-5.2],[102.6,-6.3],[112.2,-16],[112.1,-20.7],[106.7,-20],[97.5,-11.2],[91.5,-9.2]],
    [[90.9,5.4],[96.9,7.3],[106.3,15.9],[111.7,16.5],[111.7,11.8],[102,2.3],[98.7,1.3],[90.6,1.8]],
    [[84.8,40.2],[100.7,40.2],[100.7,31.3],[88.3,18.5],[84.8,18.3]]
  ]
  for(const points of beds){
    const pt=([x,z],v)=>[x,grade(x,z)+v,z]
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length]
      m.rod(0xb2a99b,pt(a,.037),pt(b,.037),.132,4)
      if(m.near)m.lit(()=>m.rod(0xffdfa4,pt(a,.181),pt(b,.181),.041,5))
    }
  }
  for(const s of signs){
    const z=s===1?1.4:-2.652
    for(const x of [55.7,63.814,72.016]){
      const a=[x,grade(x,z+s*18.7)+.092,z+s*18.7],b=[x,grade(x,z+s*39)+.092,z+s*39]
      m.rod(ivory,a,b,.118,4)
      if(m.near)m.lit(()=>m.rod(0xffe3ad,[x,a[1]+.121,a[2]],[x,b[1]+.121,b[2]],.046,5))
    }
  }
}

export default function blueHall(m){
  const yaw=32.9*rad
  m.at(0,0,0,yaw,()=>{
    stage(m)
    hall(m)
    entry(m,ground(-2128.7,209.8,yaw))
  })
}
