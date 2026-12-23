import {pi,rad,cos,sin,range} from './kit.mjs'
import {cupola} from './ornament.mjs'
import {barrel,cross,rose,litWindow,mosaic} from './church.mjs'
const marble=0xfbf9f3,stone=0xf5f3e9,trim=0xfffcf5,shade=0xd3cec1,bronze=0x544942,copper=0x7fa99a,glass=0x252b32,base=0x918c7c
const signs=[-1,1]

function mainDome(m){
  m.drum(marble,0,35.374,0,22.873,15.748,8,22.873,pi/8,false)
  m.drum(bronze,0,43.263,0,19.822,.348,32)
  m.lathe(stone,0,0,0,[[19.675,43.39],[19.503,43.707],[18.793,43.768],[18.52,44.2],[18.52,50.24],[0,50.25]],24,pi/24,false)
  m.radial(24,18.405,0,()=>{
    litWindow(m,0,44.419,0,1.578,5.02,trim,glass,false)
    m.arch(marble,0,48.646,.218,1.817,1.476,.382,.55,m.near?12:5,4.58)
    if(!m.near)return
    for(let i=0;i<5;i++) {
      const h=44.782+i*.923
      m.wall(0x807762,0,h,.083,1.41,.063)
      m.rod(0x716759,[-.651,h,.094],[.643,h+.466,.094],.037,4)
      m.rod(0x716759,[.642,h,.094],[-.651,h+.466,.094],.037,4)
    }
    m.arch(shade,0,48.589,.262,.894,.924,.139,.176,8,4.222)
    m.box(marble,2.279,47.387,.163,.434,6.669,.724,'b')
    m.box(bronze,0,43.982,1.081,5.098,.072,.095)
    range(9,-2.38,2.38,x=>m.box(bronze,x,43.772,1.086,.033,.743,.041,'btd'))
  })
  m.radial(24,18.438,0,()=>{
    m.arch(bronze,0,49.381,.597,2.471,.927,.211,.838,m.near?10:5)
    if(m.near)m.arch(0x756759,0,49.513,.652,2.452,1.131,.193,.355,10)
  })
  m.drum(copper,0,50.374,0,18.734,.367,48)
  cupola(m,0x80ad9f,0,50.455,0,18.793,18.026,24)
  m.drum(0xb19450,0,68.487,0,1.067,.547,12)
  cross(m,0,68.537,0,10.44)
}

function bell(m) {
  m.dressed(()=>m.box(marble,0,15.337,0,8.954,36.147,8.951),3)
  m.box(base,0,.352,0,9.176,1.071,9.176)
  m.box(bronze,0,33.269,0,9.17,.359,9.17)
  m.box(marble,0,36.556,0,8.429,6.332,8.429)
  m.radial(4,4.215,0,i=>{
    if(i===0||i===1)litWindow(m,0,9.513,i===1?.842:.302,.561,15.463,trim,glass,false)
    litWindow(m,0,34.031,.045,4.268,5.366,trim,glass,true)
    m.archFill(marble,0,38.747,.02,4.16,2.143,m.near?12:6)
    m.arch(bronze,0,38.747,.172,4.147,2.149,.209,.461,m.near?13:7)
    if(!m.near)return
    m.arch(shade,0,37.233,.307,2.273,2.285,.163,.287,12,3.473)
    m.wall(0x715f51,0,36.21,.198,.151,4.032)
    m.wall(0x715f51,0,37.758,.194,3.992,.169)
  })
  m.drum(stone,0,40.064,0,4.393,1.761,8,4.37,pi/8,false)
  m.drum(bronze,0,41.017,0,4.637,.312,8,4.637,pi/8,false)
  cupola(m,copper,0,41.133,0,4.382,3.443,10)
  cross(m,0,44.442,0,2.932)
}
function vestibuleTower(m) {
  m.dressed(()=>m.box(marble,0,9.327,0,6.25,24.615,6.302),3)
  m.box(base,0,.548,0,6.349,1.067,6.388)
  m.box(bronze,0,21.691,0,6.43,.346,6.417)
  m.drum(marble,0,22.57,0,3.032,1.733,8,3.032,pi/8)
  m.drum(bronze,0,23.429,0,3.105,.203,8,3.105,pi/8)
  cupola(m,copper,0,23.463,0,2.896,2.486,8)
  cross(m,0,25.897,0,2.156)
  m.radial(4,3.16,0,()=>{
    m.arch(shade,0,19.008,.116,1.243,1.207,.223,.182,10,2.843)
    for(const k of signs)litWindow(m,k*.512,16.381,.054,.606,2.996,trim,glass,false)
    litWindow(m,0,3.879,.026,.557,2.743,trim,glass,false)
  })
}

function bigDoors(m){
  for(const [x,w,h] of [[-5.416,1.282,4.359],[0,1.633,5.638],[5.416,1.282,4.359]]){
    const spring=x===0?9.144:8.341
    const R=x===0?2.874:1.957
    m.archFill(0xada08b,x,spring,.064,R+.137,R+1.027,14,spring-1.182)
    m.archFill(0xece6d9,x,spring-.327,.123,R,R+.93,14,spring-1.423)
    m.arch(trim,x,spring,.89,R+.077,R+1.052,.956,.944,14,x===0?0:7.07)
    m.arch(shade,x,spring,.79,R-.122,R+.821,.164,.861,14)
    if(m.near) {
      m.arch(0xb6a998,x,spring,.944,R+.793,R+1.782,.098,.291,15)
      range(15,.132,pi-.132,a=>m.ball(shade,x+(R+.512)*cos(a),spring+(R+1.49)*sin(a),.905,.144,.157,.043,5,3))
    }
    m.wall(0x745032,x,1.03+h*.5,.178,w*2+.299,h+.274)
    m.reflect(()=>m.wall(0x252428,x,1+h*.5,.195,w*2,h))
    if(m.near){
      m.wall(0xa4824c,x,2.517,.236,.079,2.999)
      m.wall(0xa4824c,x,4.022,.236,w*2,.067)
      mosaic(m,x,h+1.812,.183,w*.917,x===0?0xd2ac62:0xb69e5d,x<0?0x3f573e:0x874839)
    }
  }
  for(const s of signs){
    const x=s*3.351
    m.lathe(trim,x,0,.532,[[.889,1.044],[.921,1.331],[.733,1.429],[.632,1.581],[.58,7.471],[.818,7.691],[.954,8.24]],12)
    m.box(marble,x,8.353,.551,1.967,.268,1.857)
    if(!m.near)continue
    m.box(trim,s*8.06,4.518,.399,1.013,7.098,.818,'b')
    m.box(shade,s*8.049,8.142,.294,1.335,.228,1.322,'b')
    for(let j=0;j<11;j++)m.ball(shade,s*8.071,1.519+j*.566,.835,.222,.281,.078,6,4)
  }
  const count=m.near?7:2
  for(let j=0;j<count;j++)m.box(base,0,-.679+1.172*(j+1)/count,1.144,21.955,1.343,6.193-4*j/count)
  rose(m,0,16.859,.113,1.859,trim,0x5e5349,14)
}

function nave(m,length,entrance) {
  const outside=length+2.117
  m.box(marble,0,13.825,17.944,32.176,37.912,15.339)
  barrel(m,0,32.58,25.873,16.106,7.73,13.352,marble,copper,bronze)
  m.box(marble,0,8.58,(length+22)/2,33.61,23.926,length-22)
  m.box(base,0,.63,(length+22)/2,34.033,1.013,length-21.86)
  m.box(bronze,0,20.232,(length+22.031)/2,33.897,.512,length-21.916)
  m.dressed(()=>m.box(marble,0,9.323,31.339,22.452,23.411,outside*2-62.599),3)
  m.gable(marble,0,20.891,outside+.037,22.47,4.614,14.372,copper)
  m.gable(bronze,0,20.854,outside+.183,22.776,4.948,.203,copper)
  m.dressed(()=>m.gable(marble,0,20.869,outside+.239,22.523,4.383,.37,bronze),3)
  if(entrance) {
    m.at(0,0,outside+.01,0,()=>bigDoors(m))
  } else {
    m.drum(marble,0,8.223,length-1.825,11.316,25.336,24)
    m.drum(bronze,0,20.984,length-1.825,11.461,.374,24)
    cupola(m,copper,0,21.067,length-1.825,11.449,8.707,16)
  }
  for(const s of signs)m.at(14.27*s,0,length-3.101,0,vestibuleTower.bind(null,m))
  // Half-domes round out the four sides of the cross-in-square footprint.
  m.at(0,0,23.202,0,()=>{
    m.drum(stone,0,24.228,0,12.353,7.516,24,12.353,pi/24,false)
    m.drum(0x789482,0,22.509,0,12.742,.374,24)
    m.drum(bronze,0,28.218,0,12.794,.529,24)
    m.radial(24,12.318,0,(i)=>{
      if(i>5&&i<19)return
      litWindow(m,0,23.74,.041,1.183,3.457,trim,glass,true)
      if(!m.near)return
      m.arch(shade,0,26.248,.387,1.39,1.564,.144,.219,8,3.093)
      m.arch(bronze,0,27.949,.508,1.571,.467,.149,.23,8)
    })
    cupola(m,copper,0,28.321,0,12.757,9.253,20)
  })
}
export default function sava(m){
  m.at(0,0,0,80.63*rad,()=>{
    m.dressed(()=>m.box(marble,0,13.638,0,49.141,37.621,50.377),3)
    m.box(base,0,.487,0,49.545,1.039,50.707)
    m.box(bronze,0,32.567,0,49.537,.434,50.713)
    for(let i=0;i<4;i++)m.at(0,0,0,i*pi/2,()=>{
      m.at(20.239,0,20.804,0,()=>bell(m))
      nave(m,[40.643,36.817,38.101,36.899][i],i!==2)
    })
    mainDome(m)
  })
}
