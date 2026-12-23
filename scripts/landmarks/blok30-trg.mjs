// Umetnosti 27. Round upper windows in the board-marked concrete distinguish
// the passage from the apartment buildings up the street.
import {pi} from './kit.mjs'
import {ink} from './inscriptions.mjs'
import {atSite,record,complex,courtyard,edges,wall,roof,glass,pane,shop,awning,diner,label,ac,canopy,doors,hedge,heightAt,grey,white,bone,frame,red,slate,sides} from './blok30-kit.mjs'
const cement=0xaaa08f,concrete=0x887e72,green=0x164e43,cream=0xd7c8a8

function round(m,x,y,r,poster){
  const n=m.near?20:10
  m.reflect(()=>{
    for(let k=0;k<n;k++){
      const p=t=>[x+r*Math.cos(t*pi*2/n),y+r*Math.sin(t*pi*2/n),.095]
      m.tri(0x385159,[x,y,.095],p(k),p(k+1))
    }
  })
  if(!m.near)return
  m.arch(concrete,x,y,.229,r,r,.162,.228,20,0,0,2*pi)
  m.wall(cream,x,y,.126,.057,2*r)
  m.wall(cream,x,y+.235,.135,1.926*r,.057)
  if(poster){
    m.wall(poster,x,y-.544,.165,r*1.388,r*.596)
    m.wall(cream,x,y-.462,.189,r*.995,.106)
    m.wall(cream,x,y-.678,.189,r*.682,.054)
  }
}
function counters(m){
  const g=heightAt(m)
  shop(m,-15.263,16.491,'IDEA',0xb1252d,white,'retail',4)
  shop(m,14.579,11.484,'Caffe Motiv',0x393735,white,'cafe',7)
  diner(m,14.188,6.964,2.793,1)
  shop(m,5.138,6.916,'ОБУЋАР',cream,0x913029,'retail',8)
  shop(m,-2.501,7.998,'APOTEKA',bone,green,'retail',9)
  if(!m.near)return
  awning(m,5.139,g+2.882,.358,6.858,0xc8bdac)
  awning(m,-2.506,g+2.884,.336,7.928,green)
  for(const x of [-25.753,23.934])hedge(m,x,.417,3.549,.409)
  m.lit(()=>m.wall(0x54ca84,-5.377,g+3.158,.438,.581,.143))
  m.lit(()=>m.wall(0x54ca84,-5.377,g+3.158,.451,.136,.582))
  m.wall(0x294885,2.347,g+5.998,.149,1.691,1.665)
  ink(m,'L',2.354,g+6.016,.177,.982,1.171,white,{lit:false})
  ac(m,-6.718,g+4.169,.304)
}
function bazaar(m,b){
  const h=b.h
  courtyard(m,b,h)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.864,h-.051,cement)
    wall(m,w,b.low-.919,b.level+3.609,concrete,.033)
    if(w<5.2)return
    const n=Math.floor(w/4.12),pitch=w/n
    if(i===0||i===3||i===6||i===10||i===14||i===17){
      for(let j=0;j<n;j++){
        const u=(j+.5-n*.5)*pitch
        round(m,u,b.level+5.972,Math.min(pitch*.357,1.476),i===0&&j%3===0?0xb05840:0)
        if(!m.near)continue
        m.wall(concrete,u-pitch*.5+.026,b.level+5.972,.067,.058,4.198)
        for(const s of sides)m.wall(0x5e564c,u+s*pitch*.449,b.level+5.867,.12,.095*pitch,.193)
        if(j%6===3)ac(m,u-pitch*.427,b.level+7.533,.318)
      }
    }else{
      pane(m,0,b.level+5.586,.083,w-.415,1.567)
    }
    m.box(concrete,0,b.level+3.658,.209,w,.366,.544,'b')
    if(i===0)counters(m)
    else if(i===3)shop(m,-4.537,9.733,'PAN',0x915438,white,'retail',5)
    else if(i===5)shop(m,0,w-.132,'Dve Banane',0x386443,white,'retail',2)
    else if(i===6)shop(m,-3.972,7.413,'Dragan Đukić',0x394762,white,'retail',2)
    else{
      pane(m,0,b.level+1.755,.091,w-.611,2.874)
      if(i===10||i===14||i===17)m.at(0,heightAt(m),0,0,()=>doors(m,0,.068,.181,3.18,2.848))
    }
    if(!m.near)return
    for(let j=0;j<=n;j++){
      const u=(j/n-.5)*(w-.324)
      m.box(concrete,u,b.level+1.854,.132,.241,3.787,.323,'btd')
    }
    m.box(0x706c61,0,h-.067,.106,w,.149,.277,'b')
  })
  const [x,z]=b.p[0],[u,v]=b.p[15]
  m.at((x+u)*.5+3.721,h,(z+v)*.5-7.317,.576,()=>{
    m.box(cement,0,.756,0,11.693,1.514,7.338,'d')
    m.box(grey,0,1.539,0,11.931,.156,7.525,'d')
    if(m.near){
      for(let j=0;j<22;j++)m.wall(frame,(j-10.5)*.451,2.039,3.707,.039,.961)
      m.wall(frame,0,2.499,3.711,9.537,.055)
    }
  })
}
function kiosk(m,b,cer){
  roof(m,b)
  edges(m,b,(i,w)=>{
    wall(m,w,b.low-.684,b.h-.052,cer?0x7c776b:0x9d998a)
    if(i===0){
      const y=heightAt(m)
      pane(m,0,y+1.31,.1,w-.345,2.403)
      m.at(.672,y,0,0,()=>doors(m,0,.04,.195,1.892,2.412))
      canopy(m,0,y+2.466,0,w+.291,.889,cer?0x3c5e49:0x903f33)
      label(m,cer?'CER':'27b',0,y+2.933,.21,w-.136,.646,cer?green:red,white)
      if(m.near)for(let k=0;k<5;k++)m.wall([bone,red,green][k%3],-.974-k*.248,y+1.28,.17,.192,.523)
    }else if(i!==2){
      pane(m,0,b.level+1.752,.071,w-.917,1.246)
      if(m.near)ac(m,-.302,b.level+2.767,.267)
    }
    m.box(slate,0,b.h-.045,.088,w+.177,.193,.256,'b')
  })
}
export default function build(m){
  atSite(m,-3686.3,-761,()=>{
    bazaar(m,complex(m,-2720563))
    kiosk(m,record(m,1161030230),true)
    kiosk(m,record(m,1161030231),false)
  })
}
