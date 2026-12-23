// Millennium tower, 1896. The curved lookout faces the Danube and town.
// Its four masonry piers and the smaller twin stair turrets are distinct.
import {sin,cos,pi,rad,range} from './kit.mjs'
import {site,tower,sides,archWindow,archStones,iron,dark,brass,limestone as stone,streetLight} from './zemun-kit.mjs'

const ochre=0xbeb69a, block=0xdbceb6, copper=0x433631, cap=0x312b2a
const axis=-25.8*rad

function lantern(m){
  // The middle shaft rises behind paired gallery columns and above the walk.
  const n=m.near?48:20
  m.dressed(()=>m.lathe(ochre,0,0,0,[[3.46,7.4],[3.46,13.57],[3.39,13.62],[3.39,16],
    [3.29,16.16],[3.29,25.81]],n),6)
  m.lathe(block,0,0,0,[[3.43,15.94],[3.51,16.03],[3.51,16.13],[3.31,16.18]],n)
  m.lathe(stone,0,0,0,[[3.28,20.46],[3.409,20.59],[3.409,20.82],[3.278,20.9]],n)
  m.lathe(stone,0,0,0,[[3.27,24.62],[3.35,24.71],[3.38,25.18],[3.6,25.28],
    [3.64,25.5],[3.56,25.55],[3.56,26.51],[3.69,26.6],[3.69,26.76],[0,26.76]],n)
  // Four great windows, each spanning the interval between the buttresses.
  m.radial(4,3.26,0,()=>{
    const y=23.09
    m.box(stone,0,20.728,-.046,2.55,.41,.389,'bd')
    archWindow(m,0,20.918,.063,2.02,3.149,1.03,iron,0x687782,3)
    if(!m.near)return
    m.dressed(()=>archStones(m,ochre,0,y-.051,.177,1.014,1.056,.217,.37,11),6)
    for(const x of [-1.1,1.1])m.dressed(()=>m.box(ochre,x,21.961,-.042,.217,2.153,.399,'bd'),6)
    m.box(block,0,20.91,-.047,2.611,.115,.49,'b')
    for(const y of [21.112,21.391])m.box(iron,0,y,.253,2.202,.033,.039,'b')
    for(const x of [-.99,0,.99])m.box(iron,x,21.177,.245,.038,.517,.044,'b')
    range(5,-1.406,1.406,x=>{
      const z=Math.sqrt(3.45**2-x**2)-3.266
      m.archFill(0x806e5a,x,24.771,z,.206,.173,5,.149)
      m.arch(block,x,24.771,z+.053,.207,.176,.116,.191,6,.116)
    })
    range(5,-1.229,1.229,x=>{
      const z=Math.sqrt(3.614**2-x**2)-3.264
      m.arch(block,x,26.079,z,.083,.094,.071,.148,5,.26)
    })
  },pi/4)
  for(let i=0;i<4;i++)m.at(0,0,0,pi/2*i,()=>{
    // The four pale corbels, brick ribs, capstones and drain spouts.
    m.dressed(()=>m.box(0xb5825f,0,23.153,3.305,1.35,6.191,.69,'btd'),6)
    m.box(block,0,19.977,3.342,1.52,.347,.789,'b')
    m.box(block,0,19.691,3.29,1.164,.225,.602,'b')
    m.archFill(stone,0,26.44,3.754,.97,1.032,m.near?16:6,.417)
    m.arch(stone,0,26.44,3.776,.789,.891,.203,.722,m.near?16:6,.289)
    if(!m.near)return
    m.box(stone,0,20.211,3.346,1.607,.116,.856,'b')
    m.arch(block,0,26.44,3.819,.692,.756,.056,.086,14)
    m.rod(copper,[0,26.427,3.693],[0,26.233,4.218],.133,8,.094,true)
    m.box(copper,0,26.415,3.811,.216,.549,.091,'b')
    m.ball(brass,0,27.569,3.381,.134,.167,.134,8,4)
    m.drum(cap,0,27.449,3.385,.171,.091,8)
  })
  for(const i of [0,2])m.at(0,0,0,i*pi/2,()=>{
    archWindow(m,0,13.493,3.4,1.024,2.233,.155,iron,0x3c4449)
    archWindow(m,0,8.65,3.49,1.393,3.124,.338,dark,0x51565c)
  })
  m.radial(4,3.32,18.29,()=>{
    m.archFill(iron,0,0,0,.277,.298,7,.088)
    if(m.near)m.arch(0xaa7054,0,0,.054,.278,.304,.077,.114,6,.074)
  },pi/4)
  // Eight standing seams, cross straps, crown and lightning rod.
  const angle=pi/8
  m.lathe(copper,0,0,0,[[3.34,26.736],[.087,35.86],[0,35.86]],8,angle,false)
  if(m.near){
    m.radial(8,0,0,()=>{
      m.rod(cap,[0,26.687,3.346],[0,35.898,.058],.128,5,.044)
    },angle)
    for(const k of [0,.224,.414,.595,.756]){
      const r=3.413-3.155*k,y=26.746+9.117*k
      m.lathe(cap,0,y,0,[[r,0],[r-.055,.136],[r-.131,.197]],8,angle,false)
    }
    m.drum(brass,0,35.901,0,.142,.172,10,.107)
    m.rod(iron,[0,35.8,0],[0,38.054,0],.036,6,.019)
    m.ball(copper,0,35.997,0,.131,.146,.131,9,5)
  }
}

function turret(m){
  const n=m.near?20:10
  m.dressed(()=>m.lathe(0xb8aa91,0,0,0,[[1.33,12.49],[1.463,14.09],[1.463,17.541]],n),6)
  m.lathe(stone,0,0,0,[[1.456,17.441],[1.559,17.556],[1.559,17.894],
    [1.697,18.031],[1.697,18.177],[1.605,18.219],[1.605,18.497],[1.766,18.582],[1.72,18.69]],n)
  const profile=[[1.652,18.65],[1.619,19.13],[1.463,19.501],[1.168,19.936],[.79,20.23],[.298,20.402],[0,20.413]]
  m.lathe(copper,0,0,0,profile,n,0,false)
  m.radial(8,1.459,0,()=>{
    archWindow(m,0,15.489,.012,.357,1.154,.203,0x8f5b44,iron,1)
    if(!m.near)return
    m.box(stone,0,15.49,.067,.453,.083,.173,'b')
    m.arch(0xac6f51,0,16.437,.068,.184,.208,.089,.136,6,.971)
    for(let i=1;i<profile.length-1;i++){
      const v=([r,y])=>[0,y,r-1.448]
      m.rod(cap,v(profile[i-1]),v(profile[i]),.049,4)
    }
  })
  if(m.near){
    m.radial(18,1.6,17.552,()=>m.box(0xe3d2b4,0,0,0,.123,.341,.194,'bd'))
    m.lathe(cap,0,0,0,[[.289,20.347],[.279,20.556],[.123,20.64],[.199,20.779],[.136,20.951],[.064,20.996],[.031,22.166]],10)
    m.ball(brass,0,21.305,0,.123,.14,.123,7,5)
    m.rod(cap,[-.335,21.398,0],[.335,21.398,0],.037,5)
  }
}
// Flat entrance elevation behind the half round gallery.
function front(m,col,profile,n){
  for(let k=1;k<profile.length;k++){
    const [a,y]=profile[k-1],[b,h]=profile[k]
    const p=(r,v,t)=>[r*sin(t),v,r*cos(t)]
    for(let i=0;i<n/2;i++){
      const l=-pi/2+2*pi*i/n,r=l+2*pi/n
      m.face(col,p(a,y,l),p(a,y,r),p(b,h,r),p(b,h,l))
    }
  }
}

function gallery(m){
  const n=m.near?48:20
  // Half-round gallery punched into a rectangular entrance wing.
  for(const [a,b,r] of [[7.738,8.721,5.021],[12.746,13.482,5.116]]){
    front(m,stone,[[4.66,a-.156],[r,a],[r,b-.134],[r+.104,b-.117],[r+.104,b],[0,b]],n)
    m.box(stone,0,(a+b)*.5,-2.079,r*2,b-a,5.231)
    if(m.near){
      front(m,0xcbbba3,[[r,a+.069],[r+.056,a+.185],[r,a+.24],[r,b-.294],[r+.068,b-.197],[r,b-.167]],n)
      m.box(0xbcae97,0,b-.114,-2.123,2*r+.194,.098,5.356,'b')
    }
  }
  // Six pairs on the curved gallery and two more on the side elevations.
  for(const angle of [-99,-67,-30,0,30,67,99]){
    const a=angle*rad
    for(const s of sides)m.at(0,0,0,a+s*(angle===0?.245:.065),()=>{
      m.drum(stone,0,10.721,4.604,.21,4.073,m.near?10:5,.179)
      if(!m.near)return
      m.lathe(0xffecd2,0,0,4.604,[[.289,8.685],[.289,8.793],[.239,8.856],[.214,8.954]],10)
      m.lathe(block,0,0,4.604,[[.189,12.46],[.256,12.513],[.247,12.622],[.339,12.743]],10)
      m.box(stone,0,12.727,4.604,.598,.122,.568,'t')
    })
  }
  // Deep brickwork behind the stairs, white projecting corner stones.
  for(const s of sides){
    const x=s*3.303
    m.dressed(()=>m.box(ochre,x,11.214,-3.075,2.817,5.842,2.995,'dt'),6)
    m.at(x,0,-3.017,0,()=>turret(m))
    m.at(x,0,-4.564,pi,()=>{
      if(m.near){
        archWindow(m,0,9.329,.028,.337,1.352,.119,iron,iron,1)
        m.box(0x8b533c,0,9.262,.051,.433,.088,.229,'b')
      }
    })
    m.box(stone,s*2.445,10.702,-4.647,.827,4.195,.651,'dt')
    m.box(block,s*2.443,12.614,-4.633,1.074,.277,.889)
    m.box(block,s*2.443,8.871,-4.633,1.056,.285,.817)
    m.at(s*4.656,0,-4.393,-s*pi/4,()=>{
      m.box(stone,0,13.44,0,.857,.803,.384,'b')
      m.box(block,0,12.877,0,.606,.292,.349,'b')
    })
  }
  m.at(0,0,-3.061,pi,()=>{
    m.box(ochre,0,10.646,0,5.115,4.247,1.182)
    archWindow(m,0,8.731,.607,1.507,3.159,.153,dark,0x574a46)
    m.box(stone,0,13.189,1.624,5.78,.733,.542)
    if(m.near){
      m.box(block,0,13.677,1.552,4.96,.214,.671)
      range(6,-2.038,2.038,x=>m.box(block,x,13.804,1.574,.374,.253,.64))
      m.box(stone,0,13.968,1.613,4.802,.153,.731)
    }
  })
  if(m.near){
    const rail=0x352c29
    for(let i=-16;i<16;i++){
      const p=(j,y)=>[sin(j*pi/24)*4.777,y,cos(j*pi/24)*4.777]
      for(const y of [13.777,14.097,14.406])m.rod(rail,p(i,y),p(i+1,y),.029,4)
      m.rod(rail,p(i,13.435),p(i,14.434),.033,4)
      m.ball(rail,...p(i,14.461),.058,.06,.058,5,3)
    }
  }
}
function entry(m){
  const n=m.near?42:18
  m.dressed(()=>{
    front(m,stone,[[4.918,-1.048],[4.843,2.969],[0,2.969]],n)
    m.box(stone,0,.703,-2.129,9.788,4.513,5.151,'td')
  })
  m.dressed(()=>{
    front(m,ochre,[[4.714,2.794],[4.714,7.81],[0,7.81]],n)
    m.box(ochre,0,5.312,-2.152,9.623,5.014,4.911,'td')
  },6)
  front(m,block,[[4.877,2.754],[4.982,2.895],[4.982,3.043],[4.718,3.091]],n)
  m.box(block,0,2.945,-2.169,9.984,.211,5.242,'dt')
  for(const a of [-pi/2,0,pi/2])m.at(0,0,4.803*cos(a),a,()=>{
    const d=a===0?0:4.862
    m.dressed(()=>{
      m.box(stone,0,3.91,d,3.254,2.008,.435,'bd')
      m.box(stone,0,5.034,d,2.833,.546,.469,'b')
      m.box(stone,0,5.501,d,1.609,.367,.641,'b')
    })
    archWindow(m,0,3.114,d+.265,1.258,1.781,.561,iron,0x40444b)
    if(m.near){
      archStones(m,stone,0,4.32,d+.383,.639,.591,.411,.314,7)
      m.box(block,0,3.082,d+.263,1.857,.186,.393,'b')
      m.box(stone,0,5.689,d+.034,1.686,.157,.737)
    }
  })
  m.at(0,0,-4.687,pi,()=>{
    m.dressed(()=>{
      m.box(stone,0,2.05,.113,3.268,3.653,.472,'bd')
      m.box(stone,0,4.138,.13,2.586,.634,.543,'b')
      m.box(stone,0,4.712,.118,1.259,.596,.59,'b')
    })
    m.box(block,0,5.067,.212,1.476,.166,.696)
    archWindow(m,0,.63,.491,1.574,3.312,.774,0x603822,0x8b5633)
    m.arch(block,0,3.161,.603,.808,.82,.169,.34,m.near?14:6,2.545)
    for(const x of sides){
      archWindow(m,x*3.267,3.785,.019,.383,1.187,.065,iron,0x292125,1)
      if(m.near){
        for(const y of [1.168,2.155,3.172])m.wall(0x845130,x*.386,y,.59,.569,.693)
        m.ball(brass,x*.094,1.837,.623,.051,.055,.046,6,4)
      }
    }
    m.box(block,0,7.197,.118,4.431,.691,.314,'bt')
    m.box(stone,0,6.831,.153,1.538,.271,.392)
    for(let i=0;i<4;i++)m.box(0xcdb99d,0,.106+i*.154,1.424-i*.292,3.217-i*.207,.235,.529)
  })
}

function ruins(m,g){
  // Low, broken medieval walls enclosing the courtyard. The four old
  // corner towers are hollow and capped with individual pale rubble.
  const wall=(x,z,w,d,h)=>m.dressed(()=>m.box(0xbfaf94,x,(h-4.7)*.5,z,w,h+4.7,d,'d'),6)
  for(const [x,z,r,h] of [[-15.386,-16.485,4.394,3.83],[18.449,-16.167,4.305,1.556],
    [-16.392,18.344,4.377,1.469],[18.507,19.887,4.353,-.372]]){
    const n=m.near?24:12
    m.dressed(()=>m.lathe(0xbeb59d,x,0,z,[[r,-5.22],[r,h],[r-1.66,h],[r-1.66,-5.22]],n),6)
    if(m.near)m.at(x,h,z,0,()=>{
      m.radial(24,r-.827,0,()=>m.box(m.shade(0xc4ab87,.141),0,.025,0,.994,.257*m.random()+.066,1.611,'d'))
    })
  }
  for(const [x,z,w,d,h] of [[-15.973,.811,1.744,27.877,2.676],[-8.107,-14.782,9.592,1.818,3.282],
    [7.967,-14.515,13.388,1.979,2.411],[16.615,-8.588,1.847,8.858,1.832],
    [16.149,10.905,1.645,11.742,.582],[-8.961,18.211,8.657,1.703,.698],
    [10.824,18.679,9.102,1.683,-.441]]){
    wall(x,z,w,d,h)
    if(!m.near)continue
    const len=Math.max(w,d),count=Math.ceil(len/1.037)
    m.at(x,h,z,w<d?pi/2:0,()=>{
      range(count,-(len-1)/2,(len-1)/2,p=>m.box(m.shade(0xc1a783,.16),p,.017,0,1.027,.066+.267*m.random(),Math.min(w,d)-.118,'d'))
    })
  }
  // Square of limestone setts and low edging. The west ground is higher
  // on the game's 16 m samples, so seat the square above its highest corner.
  m.dressed(()=>m.box(0xd0c2a8,0,-.531,0,15.55,2.316,15.89,'d'),3)
  if(m.near){
    for(const s of sides){
      m.box(0x68574a,0,.642,s*6.931,13.87,.024,.153,'bd')
      m.box(0x68574a,s*6.86,.643,0,.153,.022,13.833,'bd')
      streetLight(m,s*9.8,g(s*9.8,7.65),7.65,s===1?pi:0,4.92)
      streetLight(m,s*9.4,g(s*9.4,-7.57),-7.57,s===1?pi:0,4.92)
    }
    for(const s of sides)range(4,-4.3,4.3,x=>{
      m.drum(iron,x,.646,6.144*s,.148,.034,8)
      m.drum(stone,x,.669,6.144*s,.091,.017,8)
    })
  }
}

export default function gardos(m){
  site(m,tower).local(...tower,axis,g=>{
    ruins(m,g)
    m.at(0,.61,0,0,()=>{entry(m);gallery(m);lantern(m)})
  })
}

