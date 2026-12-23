// Number 24. Offset loggias alternate against the continuous ribbon glazing.
// Projecting concrete aprons taper toward both party walls.
import {range,tint} from './kit.mjs'
import {label,jewelry,directions,glazingBar,pane,plate,unit,rear} from './bulevar-detail.mjs'

const stone=0xb7afa0,buff=0xc8c0af,weather=0x81786f,shadow=0x6f6961
const aluminum=0xd1d1c8,window=0x6c8291,black=0x29282a
const outline=[[12.211,-10.155],[-12.261,-10.033],[-12.25,-.976],[12.25,-.976]]
const eaves=24.619,first=4.249,step=2.91

function ribbon(m,x,z,w,deep,i,recess,sections=3){
  const y=first+i*step
  const col=m.shade(i%2?stone:buff,.064)
  m.box(0x635f58,x,y+step-.064,z-deep/2,w,.136,deep,'b')
  m.box(col,x,y+.591,z-.13,w,1.179,.285,'b')
  m.box(tint(col,.846),x,y+.077,z-.137,w,.147,.32,'b')
  m.box(aluminum,x,y+1.164,z-.095,w,.061,.281,'b')
  m.box(shadow,x,y+1.846,z-.372,w,1.516,.086,'b')
  if(!m.near){
    m.reflect(()=>m.wall(recess?0x3b4140:window,x,y+1.962,z-.313,w-.088,1.48))
    return
  }
  const width=w/sections
  for(let j=0;j<sections;j++){
    const u=x-w/2+(j+.5)*width
    const h=1.568, v=y+2.014
    const shade=(i===0&&j===1)||(i>0&&i%3===0&&j===2)
    pane(m,u,v,z-.305,width-.186,h,Math.max(2,Math.round(width/.887)),
      i===3&&j===2?0x8d8881:aluminum,recess?0x405159:window,0,shade)
    m.box(shadow,u-width/2,v,z-.253,.103,h+.048,.181,'btd')
  }
  m.box(0x766f62,x,y+2.812,z-.116,w,.121,.295,'b')
  for(const s of directions){
    m.wall(tint(col,.778),x+s*w*.405,y+.59,z+.017,.022,1.11)
    if(i%2===1)m.wall(weather,x+s*w*.312,y+.77,z+.021,.058,.062)
  }
  if(recess){
    m.box(0x6a5e57,x,y+.758,z+.339,w,.849,.088,'b')
    m.box(0x454849,x,y+1.168,z+.315,w,.076,.217,'b')
  }
}

function flats(m){
  // Each level has a recessed left balcony or a flush strip of windows.
  // The right half steps back in two stages next to the Embassy.
  m.box(0x797367,0,14.441,-.898,24.452,20.4,.271,'b')
  for(let i=0;i<7;i++){
    const y=first+i*step,open=i%2===0
    const front=open?.232:1.182
    m.at(-6.468,0,front,.047,()=>ribbon(m,0,0,11.232,1.873,i,open,3))
    m.box(tint(stone,.862),-.775,y+step*.5,.638,.192,step,1.506,'b')
    m.at(4.045,0,1.229,-.039,()=>ribbon(m,0,0,9.621,1.957,i,false,3))
    m.at(10.365,0,.559,-.335,()=>ribbon(m,0,0,3.174,1.287,i,false,1))
    m.box(stone,11.939,y+1.455,-.022,.524,2.91,1.405,'btd')
    m.box(stone,-12.092,y+1.455,-.083,.319,2.909,1.287,'btd')
    m.box(stone,8.915,y+.63,.512,.347,1.268,1.038,'b')
    m.box(0x69665e,8.934,y+1.973,.433,.218,1.42,.789,'b')
    if(!m.near)continue
    if(i===0||i===3||i===5)unit(m,-.144,y+1.438,1.405)
    if(i===1||i===4||i===5)unit(m,10.176,y+1.475,.672)
    if(i===2||i===5)unit(m,-8.916,y+1.309,front+.128)
    if(i===1||i===4){
      m.rod(0x8d8475,[10.437,y+.913,.832],[11.888,y+1.188,.357],.028,5)
      m.rod(0x8d8475,[11.888,y+1.188,.357],[11.888,y+2.467,.341],.029,5)
    }
  }
  m.box(0x736d66,0,eaves-.031,-.214,24.492,.167,2.956,'b')
  // Low penthouse and dormer inside the dark folded roof.
  m.box(0x989184,-1.716,eaves+1.166,-4.397,17.119,2.397,7.005,'d')
  m.box(0x61584e,-1.716,eaves+2.411,-4.397,17.493,.181,7.377)
  m.face(0x555055,[-10.273,eaves,.074],[6.931,eaves,.074],[6.931,eaves+2.457,-1.047],[-10.273,eaves+2.457,-1.047])
  if(m.near){
    for(const x of [-7.581,-3.632,2.352]){
      m.box(0x655f58,x,eaves+1.197,-.673,2.981,1.607,1.271)
      pane(m,x,eaves+1.199,-.014,2.753,1.237,3,aluminum,window)
    }
    for(const x of [-10.743,8.476,10.741]){
      m.box(0xb5afa2,x,eaves+.944,-5.227,.533,2.022,.637)
      m.box(0x675f59,x,eaves+1.967,-5.227,.696,.137,.812)
    }
    m.rod(0x80796d,[5.447,eaves+.223,-1.17],[5.445,eaves+4.628,-1.169],.021,5)
  }
}

function shoes(m){
  const w=4.621
  m.box(black,0,1.57,-.897,w,3.378,.177)
  m.box(0xe4ddcb,0,3.402,-.015,w,.842,.256)
  m.box(black,0,.151,-.221,w,.308,.49,'b')
  if(!m.near)return
  m.lit(()=>label(m,0x4b436f,'MR ANATOMICS',.322,3.285,.131,.246,.163))
  m.rod(0x564676,[-1.872,3.414,.168],[-1.872,3.414,.191],.289,13,.289,true)
  m.rod(0xf5eed6,[-1.817,3.443,.196],[-1.817,3.443,.21],.198,12,.198,true)
  for(let i=0;i<4;i++){
    const y=.517+i*.536
    m.box(0x645047,0,y,-.308,w,.108,.56,'b')
    m.lit(()=>m.wall(0xe7cfad,0,y+.061,-.057,w-.23,.029))
    range(8,-1.89,1.89,(x,j)=>{
      const c=[0x887267,0xe1d8c5,0xc39c7d,0x57443b][(i+j)%4]
      m.ball(c,x,y+.158,-.229,.174,.075,.072,7,3)
      m.box(c,x-.08,y+.217,-.23,.156,.095,.151,'d')
      m.box(0xeee4cf,x,y+.095,-.232,.328,.049,.168,'d')
    })
  }
  for(const u of [-2.181,-.821,.821,2.181])m.box(0x463934,u,1.623,.031,.056,2.764,.086,'b')
}

function panter(m){
  const red=0x852531
  m.box(red,0,1.681,-.243,3.681,4.527,.697,'b')
  m.reflect(()=>m.wall(0x334045,0,1.431,.132,3.283,2.319))
  if(!m.near)return
  m.lit(()=>label(m,0xffe7bd,'PANTER',0,3.032,.15,.362,.182))
  label(m,0xf3e4c2,'MENJAČNICA',0,3.542,.153,.152,.153)
  glazingBar(m,-.886,1.319,.186,1.193,2.551)
  m.box(0x22292a,.634,1.546,.142,1.637,1.392,.14)
  for(let i=0;i<4;i++){
    const y=1.935-.266*i
    m.lit(()=>label(m,0xf0bc62,['EUR','USD','CHF','BAM'][i],.181,y,.232,.118))
    m.lit(()=>label(m,0xb4e393,['117 13','112 41','125 31','59 31'][i],.978,y,.232,.102))
  }
}

function ground(m){
  m.box(0x564f48,0,-.973,-.38,24.432,1.998,1.217,'b')
  m.box(0x443c38,0,4.083,-.353,24.464,.389,1.188,'b')
  m.at(-10.212,.319,0,0,()=>panter(m))
  m.at(-5.819,.176,0,0,()=>shoes(m))
  m.at(2.353,-.075,-.046,0,()=>{
    m.box(black,0,3.683,-.376,11.427,1.149,1.057,'b')
    for(const s of directions)m.at(s*3.441,0,0,0,()=>jewelry(m,4.356,3.122,2))
    m.reflect(()=>m.wall(0x495455,0,1.608,-.276,2.342,3.151))
    if(!m.near)return
    for(const s of directions)glazingBar(m,s*.541,1.51,-.017,1.131,3.132,black)
    m.lit(()=>label(m,0xf2dcad,'TANASKOVIĆ',0,3.381,.188,.504,.117,.044,1.087))
    label(m,0xcdb79a,'ZLATARA',-4.084,3.439,.187,.206,.137)
    label(m,0xcdb79a,'JEWELRY',4.089,3.439,.187,.206,.137)
    for(let i=0;i<3;i++)m.rod(0xf8f2dc,[-3.238+i*.221,3.908,.175],[-3.031,3.604,.176],.021,4)
    m.rod(0xf8f2dc,[-3.238,3.908,.175],[-2.8,3.908,.176],.024,4)
    range(8,-5.09,5.09,x=>m.lit(()=>m.box(0xffe9c7,x,3.083,.264,.218,.044,.27,'b')))
  })
  m.at(10.1,-.349,0,0,()=>{
    glazingBar(m,.057,1.73,-.162,2.636,3.422,0x4b4541)
    m.box(0x363537,0,3.836,-.462,4.022,1.324,.811,'b')
    m.box(0x998976,0,.073,-.068,4.022,.191,.696,'b')
  })
  for(const u of [-12.012,-8.189,-3.418,1.101,3.604,8.194,11.891]){
    const door=u===1.101||u===3.604
    m.box(u===-8.189?0x842336:0x4a4540,u,door?1.258:1.954,.006,.303,door?3.456:4.802,.497,'b')
  }
  if(m.near){
    plate(m,8.183,2.045,.286,'24')
    unit(m,7.788,3.65,.213)
    unit(m,7.665,2.841,.237)
    m.rod(0x70695f,[-12.046,4.151,.374],[11.918,4.151,.374],.047,6)
  }
}

export default function tanaskovic(m){
  m.at(0,0,0,-2.4185773,()=>{
    m.plan(stone,outline,-2.083,eaves,0x766f68)
    rear(m,outline,[0],7,6.176,step,window)
    flats(m)
    ground(m)
  })
}

