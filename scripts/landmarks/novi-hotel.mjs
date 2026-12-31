import {survey} from './ground.mjs'
// Crowne Plaza (original InterContinental), connected to the Congress Hall.
// The blue-green slab has paired bands of operable windows and spandrels.
import {pi,rad,tau,sin,cos,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {curtain,doors,ground,signs,stripe,tricolor} from './novi-kit.mjs'

const black=0x21292a,frame=0x38474a,teal=0x387780,aqua=0x4d9498,
      green=0x2a545a,metal=0x8a9290,brass=0xad8b57,stone=0xc7c1b1,
      concrete=0xb5ae9d,ivory=0xede6d6,slate=0x4b4844,roof=0x948b78

function hotelMark(m,x,y,z,k){
  // Name and oval CP monogram on the graphite rooftop screen.
  m.lit(()=>{
    sign(m,ivory,'CROWNE PLAZA',x+1.635*k,y,z,k,.125,0,1.047)
    sign(m,ivory,'CP',x-6.046*k,y+.157*k,z,k*.721,.141,.214,.815)
    const n=m.near?29:15
    for(let i=0;i<n;i++){
      const pt=(j,r)=>[x+k*(1.326*r*cos(tau*j/n)-5.963),y+k*(.691*r*sin(tau*j/n)+.533)]
      stripe(m,ivory,[pt(i,1),pt(i+1,1),pt(i+1,.883),pt(i,.883)],z+.038)
    }
  })
}

function roomGrid(m,w,n){
  const a=w/n,b=12.253,h=3.333
  m.box(black,0,27.334,.028,w,30.012,.328,'b')
  // Narrow lighter windows are open every few bays.
  for(let j=0;j<9;j++){
    const y=b+j*h
    m.reflect(()=>{
      if(!m.near){
        m.wall(j%3?teal:0x3e6a77,0,y+2.074,.248,w,1.976,Math.ceil(n/5),1)
        m.wall(0x2f3338,0,y+.543,.243,w,1.14)
        return
      }
      for(let i=0;i<n;i++){
        const x=(i+.5)*a-w*.5,r=m.random()
        const c=m.shade(r>.946?0x699a98:r>.916?0x247080:r>.794?0x294e54:teal,.096)
        m.wall(c,x,y+2.062,.222,a-.07,1.892)
        m.wall(m.shade(0x30343a,.072),x,y+.479,.219,a-.07,1.011)
        if(r>.883){
          m.wall(0x23373b,x,y+1.195,.266,a-.064,.224)
          m.wall(0x789b97,x,y+1.334,.284,a-.069,.072)
        }
      }
    })
    if(m.near){
      m.wall(0x537273,0,y+3.031,.256,w,.11)
      m.wall(frame,0,y+1.102,.292,w,.089)
    }
  }
  range(Math.ceil(n/2)+1,.068-w/2,w/2-.068,x=>{
    if(m.near)m.box(0x394d50,x,27.207,.293,.086,30.021,.113,'bd')
    else m.wall(black,x,27.217,.331,.079,29.921)
  })
  m.box(metal,0,42.288,.1,w+.245,.237,.559,'b')
  m.box(frame,0,12.242,.189,w+.241,.289,.672,'b')
  m.at(0,0,1.24,0,()=>curtain(m,w+.89,10.461,12.153,.92,w,0x4d8d90,0x486260,1.981))
}
function tower(m){
  m.at(-8.237,0,-8.451,-pi/2,()=>{
    m.box(roof,0,26.282,0,120.146,32.191,16.102,'d')
    for(const s of signs){
      m.at(0,0,s*8.081,s===1?0:pi,()=>roomGrid(m,120.16,74))
      m.at(s*60.134,0,0,-s*pi/2,()=>roomGrid(m,16.147,10))
    }
    m.box(slate,-2.758,45.334,-.769,29.45,5.98,10.678,'d')
    m.box(0x5c5957,-2.749,48.437,-.761,29.812,.341,10.891,'d')
    for(const s of signs)m.at(s*34.25,0,s*4.853,s<0?pi:0,()=>{
      m.box(0x423e42,0,44.361,0,35.314,4.129,5.174,'d')
      m.box(0x53504d,0,46.498,0,35.581,.247,5.387,'d')
      hotelMark(m,0,43.446,2.742,1.842)
      if(m.near)range(25,-16.89,16.89,x=>{
        m.wall(0x333334,x,44.356,2.615,.064,3.984)
      })
    })
    if(m.near){
      for(const x of [-48.16,-39.419,-23.74,23.631,31.955,47.41]){
        m.box(0x737571,x,43.141,-2,3.217,1.525,3.351,'d')
        m.drum(0x494b4a,x,43.942,-2,1.144,.257,10)
      }
      for(const x of [-46.981,-17.439,12.096,42.713]){
        m.rod(metal,[x,42.431,-6.711],[x,47.636,-6.711],.066,5)
      }
    }
  })
}

function bay(m,u,a,b,d,h=9.478){
  // Broken line of inclined glazing with pale concrete cheek walls.
  m.at(u,0,(a+b)/2,-pi/2,()=>{
    const w=b-a,B=-.754
    m.box(roof,0,(B+h)*.5,-(u+d)*.5,w,h-B,u-d,'d')
    m.box(black,0,h,-(u+d)*.5,w+.147,.216,u-d+.153,'bd')
    curtain(m,w,B,h-.037,d,w,aqua,frame,1.614,2.672)
    for(const s of signs){
      const x=s*w*.5
      const p=[[x,B,-u],[x,B,.148],[x,h,-d+.161],[x,h,-u]]
      m.face(concrete,...p)
      m.face(concrete,...[...p].reverse())
      m.rod(stone,[x,B,.235],[x,h+.073,-d+.246],.242,5)
      if(m.near){
        for(let j=0;j<5;j++){
          const t=.177*(j+1),y=B+t*(h-B)
          m.box(stone,x,y,-(u+t*d)*.5,.121,.069,u-t*d,'b')
        }
      }
    }
  })
}

function pedestal(m){
  m.box(concrete,-8.03,4.875,-12.933,27.211,12.104,127.859,'d')
  m.box(stone,-8.419,4.876,63.911,15.638,11.449,27.046,'d')
  m.box(black,-8.422,10.608,63.911,15.832,.261,27.134,'d')
  m.at(-8.477,0,77.518,0,()=>curtain(m,15.944,.396,10.467,.229,15.944,teal))
  m.box(roof,-28.981,4.634,-2.446,15.39,11.158,45.721,'d')
  m.box(roof,-22.385,4.627,27.688,13.138,11.116,14.367,'d')
  for(const [u,z,w] of [[-21.76,-50.912,51.316],[-36.763,-2.344,45.927],[-29.058,27.556,14.525],[-16.531,55.874,42.894]]){
    m.at(u,0,z,pi/2,()=>{
      curtain(m,w,.031,9.872,.074,w,0x38656b,frame)
      if(m.near)range(Math.ceil(w/5.245),1.919-w/2,w/2-1.919,x=>m.box(0x555654,x,2.386,.279,.179,4.756,.408,'b'))
    })
  }
  m.at(-7.55,0,-77.364,pi,()=>curtain(m,29,.143,10.287,.181,29,green))
  bay(m,20.196,-25.955,35.603,5.099)
  bay(m,16.813,35.603,43.534,4.475)
  bay(m,9.486,43.537,51.401,3.655,8.774)
  bay(m,22.971,-40.014,-25.953,5.167)
  bay(m,17.279,-59.412,-40.013,5.106)
  bay(m,6.831,-77.354,-59.415,4.619,8.986)
  if(m.near)for(const z of [-67.19,-53.42,-36.729,26.317]){
    m.box(slate,1.582,9.62,z,2.872,.875,3.729,'d')
    m.box(metal,1.591,10.149,z,3.134,.317,3.979,'d')
  }
}

function arrival(m){
  m.at(20.19,0,-5.126,-pi/2,()=>{
    // Covered one-way drive at z=9.0m. The supports are on the forecourt.
    m.box(roof,0,5.343,6.823,41.962,.791,19.717)
    m.box(slate,0,5.716,6.898,42.088,.35,19.869,'d')
    m.box(0x574e45,0,4.811,16.637,42.026,1.383,.651,'b')
    m.box(brass,0,4.083,16.781,42.093,.114,.44,'b')
    m.at(0,0,15.861,0,()=>curtain(m,41.941,5.073,6.464,1.517,41.641,0x436d73,metal,1.427))
    hotelMark(m,0,4.416,17.011,.451)
    m.box(0x2a3437,0,2.018,.39,30.167,5.857,.963,'bdt')
    range(5,-12.152,12.152,x=>{
      m.at(x,0,0,0,()=>doors(m,4,5.221,4.341,-.114,.957,brass,0x374345))
    })
    range(6,-15.164,15.164,x=>{
      m.box(concrete,x,2.119,1.279,.423,5.684,.463,'td')
      m.box(slate,x,2.171,15.828,.51,5.331,.513,'dt')
      m.box(brass,x,.392,15.828,.544,.843,.541,'td')
    })
    m.box(stone,0,.103,2.377,26.337,.298,2.719,'d')
    if(m.near){
      range(27,-19.611,19.611,x=>{
        m.box(0x514b44,x,4.923,6.96,.092,.178,18.974,'t')
        for(const z of [3.136,8.973,14.461])m.lit(()=>m.box(0xffe7bc,x+.318,4.898,z,.185,.163,.673))
      })
      range(7,-3.712,3.712,x=>m.drum(0x66503b,x,.628,3.873,.124,.852,7))
      for(const s of signs){
        m.box(0x746c5b,s*17.846,.617,1.804,3.912,1.43,1.36,'d')
        for(let j=0;j<3;j++)m.ball(0x4c5f3d,s*17.846+j-1,1.597,1.881,.726,.932,.617,8,4)
      }
    }
  })
}

function flags(m,grade){
  range(20,-7.017,65.644,(z,i)=>{
    const x=58.427+.197*i/19,y=grade(x,z)
    if(i===0||i%5===4){
      tricolor(m,x,y-.141,z,8.33,.842)
      return
    }
    m.rod(silver,[x,y-.231,z],[x,y+8.293,z],.075,6,.041)
    m.at(x,y,z,-.142,()=>{
      const c=i%2?0x6b1c36:0xf9f6f0
      m.box(c,-.657,6.844,0,1.277,2.643,.036,'td')
      if(m.near){
        for(const s of signs)m.at(-.643,0,s*.044,s===1?0:pi,()=>{
          sign(m,i%2?ivory:0x84284a,'CP',-.086,6.911,.02,.378,.131,.103,.774)
          sign(m,i%2?ivory:0x84284a,'CROWNE',0,6.514,.02,.118,.172)
        })
      }
    })
  })
}
const silver=0xb1afab
export default function crownePlaza(m){
  survey(m,-2045.6,69.4)
  const yaw=32.66*rad
  m.at(0,0,0,yaw,()=>{
    pedestal(m)
    tower(m)
    arrival(m)
    flags(m,ground(-2045.6,69.4,yaw))
  })
}
