import {plot,sites} from './spoj-plots.mjs'
import {pavement,hip,pane,range,sides,cornice,number,streetPlate,ac,milk,ledge,ink} from './dusan-kit.mjs'
import {entry,display} from './petar-shop.mjs'
import {shutter} from './drapsin-details.mjs'

const site=sites.court,trim=0xd6c9b1,grey=0x999080,wood=0x5f4b38
function gate(m,x,b){
  const spring=2.812
  m.archFill(0x3c3a35,x,spring,.126,1.693,.974,14,spring-b+.052)
  m.arch(trim,x,spring,.268,1.683,.966,.245,.169,14,spring-b+.021)
  if(!m.near)return
  m.arch(wood,x,spring,.165,1.578,.786,.124,.046,14)
  for(let j=0;j<8;j++){
    const t=(j+.5)*Math.PI/8
    m.rod(wood,[x,spring,.149],[x+1.58*Math.cos(t),spring+.815*Math.sin(t),.148],.031,4)
  }
  for(const s of sides){
    const u=x+.819*s,h=spring-b
    m.wall(wood,u,b+h/2,.163,1.604,h)
    for(const y of [.706,1.93]){
      m.wall(0x45372f,u,b+y,.173,1.248,1.082)
      m.wall(0x725949,u,b+y,.194,1.121,.903)
    }
    ledge(m,0xc49965,x+s*.166,b+1.192,.19,.029,.379,.055)
  }
  ledge(m,trim,x,3.744,.187,.358,.334,.172)
  ledge(m,0x555c61,x+2.498,1.992,.121,.922,.594,.107)
  ink(m,'FCB',x+2.494,2.054,.242,.62,.198,milk,{lit:false})
  ink(m,'AFIRMA',x+2.494,1.881,.242,.604,.084,milk,{lit:false})
  number(m,x-2.301,b+2.36,.19,'42')
}

export default function court(m){
  const a=plot(m,site,'court',1,8.026,0xbaac95)
  a.face(1,(w,at)=>{
    cornice(m,w,8.017,trim,.335)
    ledge(m,grey,0,-.831,.019,w,2.68,.107)
    ledge(m,trim,0,4.141,.028,w,.207,.221)
    if(m.near)range(11,.751,3.86,y=>m.wall(0x918571,0,y,.026,w,.019))
    for(const s of sides)for(let i=0;i<5;i++){
      const x=s*(4.662+i*2.871)
      pane(m,x,5.944,1.468,2.231,{top:true,frame:i%3===0?0x806f5a:milk})
      ledge(m,trim,x,7.242,.059,1.945,.123,.24)
      ledge(m,trim,x,4.686,.052,1.747,.116,.131)
      if(i===0&&s<0)ac(m,x-1.257,4.765)
      if(i===2&&s>0)ac(m,x+1.407,5.877)
      const y=at(x)+1.981
      pane(m,x,y,1.563,2.416,{top:true,frame:wood,z:.051})
      if(m.near)range(7,x-.689,x+.689,u=>m.wall(0x4b4541,u,y-.624,.126,.028,1.076))
    }
    gate(m,-.71,at(-.71))
    for(const x of [-1.792,.419])pane(m,x,5.991,1.34,2.213,{frame:wood,top:true})
    for(const s of sides)for(const x of [3.097,17.21])ledge(m,trim,s*x,5.974,.035,.279,3.376,.156)
    if(m.near)range(37,-w/2+.229,w/2-.229,x=>ledge(m,trim,x,7.453,.063,.187,.176,.187))
  })
  hip(m,a.plan,a.base+8.017,3.32,1)
  if(m.near)a.face(1,()=>{
    range(7,-13.279,13.274,x=>{
      ledge(m,0xb4a996,x,8.867,-4.311,1.888,1.636,2.803)
      pane(m,x,9.124,1.221,.881,{frame:wood,z:-1.486})
      m.gable(0xd1beaa,x,9.705,-1.269,2.11,.467,2.913,0x974e37)
    })
  })
  a.back(2,2,5,3.9,2.011)
  a.back(3,2,11,3.9,2.011)
  const b=plot(m,site,'kiosk',3,3.971,0xb6987c,0x866552)
  for(const i of [1,2,3,4])b.face(i,(w,at)=>{
    ledge(m,0xc8b69d,0,3.747,.041,w,.298,.394)
    ledge(m,0x6d6457,0,3.973,.051,w,.114,.438)
    if(i===1){
      entry(m,-3.045,at(-3.045),1.823,3.123,wood)
      number(m,-1.801,2.419,.18,'44')
      shutter(m,1.047,at(1.047),4.458,3.043)
    }else if(i===3){
      display(m,-1.871,at(-1.871),.037,4.018,2.871,{frame:wood,bays:3,door:1})
      shutter(m,2.169,at(2.169),3.514,2.895,0x837b68)
      streetPlate(m,-3.231,3.324,.206,'ЦАРА ДУШАНА')
    }else if(i===4){
      const x=w*.219
      entry(m,x,at(x),1.921,3.049)
      number(m,x-1.351,2.271,.171,'21')
      for(const p of [-6.234,-3.436,-.639,6.714])pane(m,p,at(p)+1.743,1.488,2.124,{frame:wood})
      streetPlate(m,w/2-.923,3.32,.22,'ВИШЊИЋЕВА')
    }
  })
  pavement(m,site,-320.17,-284.922,15.631,15.635,6.821,6.825)
  pavement(m,site,-280.529,-271.721,21.063,21.027,6.827,6.819)
  pavement(m,site,-271.713,-263.095,15.591,15.631,6.818,6.804)
}
