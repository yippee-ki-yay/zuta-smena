// The continuous east side of Nemanjina, from the park corner to no. 13.
// Each party wall, front width and rear return comes from the installed map.
import {range,pi,tint} from './kit.mjs'
import {sides,clay,sign,iron} from './zemun-kit.mjs'
import {plot,ivory,portal,balcony,roundel,pane,yard} from './zemun-park-kit.mjs'

const anchor=[-3840,-3540],slate=0x454647
const houses=[
  // way, number, render, basement, cornice, bays, door, balcony
  [398575544,1,0xd8bfaa,0xbcb1a6,10.49,7,3,3],
  [398575545,3,0xe0cead,0xd2c3ac,10.18,3,2,-1],
  [398575546,5,0xafa18c,0x70675c,9.4,4,0,2],
  [398575547,7,0xf3ddc0,0xd3b26f,10.13,4,3,1],
  [397466334,11,0xe8d8ba,0xb9ab93,10.21,4,0,2],
  [397466330,13,0xc7b793,0xe3ac81,9.88,4,0,2]
]
function basement(m,x,y,w){
  m.wall(0x443c33,x,y,.095,w,.636)
  if(!m.near)return
  range(8,x-w/2,x+w/2,u=>m.wall(0x907e6b,u,y,.133,.034,.65))
  m.wall(0xbeae95,x,y,.141,w,.037)
}
function stucco(m,x,y,w,h){
  // Patches of worn render on the corner house above its banded plinth.
  for(let i=0;i<12;i++){
    const a=x+(m.random()-.5)*w,b=y+(m.random()-.5)*h
    const r=.03+.12*m.random()
    m.tri(m.shade(0xb99b84,.14),[a-r,b,.022],[a+r,b-r,.022],[a,b+r*2.2,.022])
  }
}
function entrance(m,x,no,upper){
  if(no===1){
    portal(m,x,1.61,2.49,0xd2bc9e)
    m.archFill(0x3f302b,x,2.58,.245,.954,.75)
    m.arch(0xe7d6b8,x,2.58,.269,.963,.76,.196,.193,14)
    if(m.near)m.box(ivory,x,3.44,.237,.25,.35,.19)
  }else portal(m,x,no===3?1.13:1.59,upper-.3,0xeddfc7)
  if(m.near){
    m.wall(0x28476b,x+1.14,2.01,.15,.424,.269)
    sign(m,ivory,String(no),x+1.14,1.936,.16,.138,.15)
  }
}
function dormers(m,w,y,n){
  if(!m.near)return
  range(n,w*-.324,w*.324,x=>m.at(x,y+1.02,-1.89,0,()=>{
    m.box(0x6b4437,0,.46,-.84,1.37,1.11,1.71)
    m.gable(0xad5d43,0,1.01,.156,1.72,.317,1.93)
    m.wall(0x344250,0,.615,.03,1.12,.6)
    m.wall(0xe4d2bb,0,.615,.049,.062,.6)
  }))
}
function house(m,[id,no,c,foot,top,n,door,ledge]){
  const p=plot(m,anchor,id)
  p.shell(c,top)
  const elevation=(w,side=false)=>{
    const count=side?3:n,pitch=(w-.68)/count
    const h=no===1?2.51:no===3?1.28:no===5?1.18:1.65
    m.box(foot,0,h/2-.33,.016,w,h+.66,.095,'bd')
    m.box(tint(foot,1.22),0,h,.08,w,.187,.222,'b')
    m.box(0xe3d2b8,0,top-.232,.043,w,.285,.358,'bd')
    m.box(0xa69780,0,top-.478,.052,w,.114,.178,'b')
    if(m.near){
      for(let y=h-.45;y>0;y-=.413)m.wall(tint(foot,.79),0,y,.074,w,.027)
      for(const s of sides){
        m.rod(0x71685e,[s*(w/2-.188),.087,.124],[s*(w/2-.188),top,.178],.062,6)
        if(no===3||no===7)for(let i=0;i<5;i++)m.box(tint(c,1.115),s*(w/2-.39-i*.092),(top+h)/2,.082,.055,top-h-.4,.117,'bd')
      }
      m.rod(0x655b55,[-w/2,top,.198],[w/2,top,.198],.069,6)
    }
    range(count,(pitch-w+.68)/2,(w-pitch-.68)/2,(x,i)=>{
      const entry=!side&&i===door,projection=side?i===1:i===ledge
      const width=Math.min(1.94,pitch*.604)
      if(entry)entrance(m,x,no,3.42)
      else{
        basement(m,x,h*.48,width*.737)
        pane(m,x,h+.65,width,2.12,{blind:no===1&&i===6||no===5})
        if(no===3&&m.near){
          m.wall(0xefe5d5,x,h+.23,.043,width+.4,.81)
          range(10,x-width*.52,x+width*.52,u=>m.wall(0xb9a990,u,h+.26,.069,.039,.76))
          m.box(0xece1c8,x,h+3.09,.087,width+.44,.162,.297,'bd')
        }
      }
      pane(m,x,projection?top-4.12:top-3.65,width,projection?2.94:2.39,
        {arch:no===7?.64:0,blind:no===5||no===13&&i===1,bays:no===1||no===13?2:3})
      if(projection)balcony(m,x,top-4.23,no===7?3.09:3.66,[5,11,13].includes(no))
      if(no===1&&m.near){
        stucco(m,x-1.13,6.1,.4,6.7)
        m.box(0xd0b899,x,top-1.12,.101,.248,.378,.207,'b')
      }
      if(no===7&&m.near&&!entry)roundel(m,x,5.31,.117,ivory)
    })
    if(side)return
    const depth=({1:10.6,3:11.35,5:13.33,7:10.8,11:12.1,13:9.82})[no]
    m.at(0,top-.02,-depth/2,0,()=>{
      clay(m,w+.07,depth+.69,3.18,no===5?0x94482f:0xb26648,0,.52)
      for(const s of sides)m.at(s*(w/2-.057),0,0,-s*pi/2,()=>m.gable(c,0,0,0,depth+.64,3.15,.163))
      m.box(foot,w*.3,2.87,-1.42,.69,2.14,.78)
      m.box(0x95664c,w*.3,3.95,-1.42,.82,.173,.94)
    })
    if(no===1||no===7||no===11)dormers(m,w,top,no===1?4:3)
  }
  const simple=no===5||no===7
  p.face(0,simple?3:5,w=>elevation(w))
  p.face(2,1,w=>yard(m,w,[top-6.65,top-2.61]))
  if(!simple)p.face(4,3,w=>yard(m,w,[top-6.65,top-2.61]))
  if(no===1)p.face(1,0,w=>elevation(w,true))
}
function music(m){
  const p=plot(m,anchor,398395894)
  const concrete=0x968a75,base=0x868991,frame=0xa76032
  p.shell(concrete,9.43)
  p.face(2,1,w=>yard(m,w,[3.64,7.58]))
  p.face(0,3,w=>{
    m.box(base,0,.906,.043,w,2.8,.123,'bd')
    m.box(0xdbcdb1,0,9.37,.27,w+.27,.26,.86,'b')
    m.at(0,9.45,-6.46,0,()=>clay(m,w+.39,13.93,2.03,0x825040,.92,.41))
    for(const x of [-12.72,-8.68,-6.48,-2.58,1.29,3.64,7.51,10.64,13.03]){
      m.box(0xbeaf91,x,4.61,.154,.239,9.55,.512,'bd')
      m.box(0xa6a5a8,x,1.06,.169,.245,2.52,.519,'bd')
    }
    for(const x of [-10.72,-4.5,-.65,5.58,9.07]){
      const width=x>9?2.49:3.17
      for(const y of [2.63,6.47])pane(m,x,y,width,2.23,{frame,trim:concrete})
      if(m.near){
        m.box(0x604233,x,.55,.273,width,.139,.461,'b')
        m.box(slate,x,.22,.18,width-.26,.55,.27,'bd')
      }
    }
    if(m.near)for(const x of [-7.59,2.46])range(x<0?4:6,x<0?5.06:3.37,7.93,y=>{
      m.box(0xe1dccb,x,y,.287,1.051,.746,.539,'b')
      m.rod(0x696c6a,[x-.131,y,.566],[x-.131,y,.58],.285,12,.285,true)
      for(let i=-2;i<=2;i++)m.wall(0xc6bfa9,x-.131,y+i*.084,.591,.508,.016)
    })
    m.wall(0x393437,11.87,1.91,.072,2.23,4.11)
    m.box(slate,11.87,4.08,.49,2.21,.36,1.01,'b')
    if(m.near){
      sign(m,0xe4bf95,'МУЗИЧКА ШКОЛА',11.87,4,1.018,.14,.139,0,1.09)
      for(let i=0;i<3;i++)m.box(0xae9d87,11.87,.064+i*.147,.389-i*.119,1.92,.15,.23,'bd')
      m.rod(slate,[10.91,4.07,.31],[10.91,6.45,1.3],.034,6)
      for(let i=0;i<3;i++)m.box([0xae332d,0x314d83,ivory][i],10.94,6.08-i*.18,1.37,.89,.19,.034)
    }
  })
}
export default function nemanjina(m){
  for(const row of houses)house(m,row)
  music(m)
}
