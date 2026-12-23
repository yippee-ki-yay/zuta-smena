// Umetnosti 16a. The post office sits below repeated dark projecting bays.
// Two roof signs are visible on approach from opposite directions.
import {pi} from './kit.mjs'
import {ink} from './inscriptions.mjs'
import {atSite,record,complex,courtyard,edges,wall,roof,pane,glass,canopy,doors,shop,interior,label,plant,heightAt,hedge,frame,grey,white,bone,shell,slate,sides} from './blok30-kit.mjs'
const whiteStone=0xd8d6cd,smoke=0x303f52,red=0x992f39,dark=0x253345,steel=0x9fa5a4

function towerSign(m,x,h,w){
  const d=w*.454
  for(let i=-3;i<=3;i++){
    const a=x+i*d*.31
    m.box(frame,a,h+.49,.158,.091,1.497,.074)
    if(m.near)m.rod(steel,[a,h+.823,.111],[a,h-2.056,-1.962],.048,4)
  }
  m.box(smoke,x,h+.34,.244,w,.098,.144)
  ink(m,'Telekom Srbija',x,h+1.336,.314,w,1.57,red,{space:.023,depth:.138,far:true})
}
function post(m,b){
  const y=b.level,h=y+20.036
  courtyard(m,b,h)
  edges(m,b,(i,w,x)=>{
    const front=i===2,side=i===1||i===3
    wall(m,w,b.low-.964,h-.042,whiteStone)
    pane(m,0,y+1.904,.115,w-.412,3.633,0x364752,2.076)
    const bays=front||i===0?16:13,pitch=w/bays
    for(let j=0;j<bays;j++){
      const u=(j+.5-.5*bays)*pitch
      const projected=j%4===1||j%4===2
      const corner=j===0||j===bays-1
      const arch=front&&j>=10&&j<=12
      if(arch)continue
      const col=corner?0x744234:dark
      if(m.near){
        m.box(shell,u-pitch*.5+.224,y+1.854,.224,.464,3.968,.606,'btd')
        if(!front||Math.abs(u+7.169)>9.746&&Math.abs(u+25.92)>4.936)interior(m,u,y,.161,pitch-.856,i+j,'office')
        if(corner)m.box(col,u,y+11.857,.119,pitch*.861,15.752,.242,'b')
        if(j%4===0&&!corner)pane(m,u-pitch*.473,y+11.721,.161,.606,14.406,0x35455b,.63)
      }
      for(let k=0;k<4;k++){
        const a=y+6.116+k*3.948
        const depth=projected&&k%3===0?.546:.136
        if(m.near||depth>.22)m.box(col,u,a,depth*.5+.027,2.856,2.341,depth,'b')
        glass(m,u,a,depth+.074,2.552,2.066,0x404968)
        if(m.near){
          m.wall(smoke,u,a-.992,depth+.121,2.659,.093)
          m.wall(0x566170,u,a,depth+.137,.057,2.062)
          if(corner)m.wall(shell,u,a-1.384,depth+.099,pitch*.911,.17)
        }
      }
    }
    m.box(whiteStone,0,h-.258,.209,w+.227,.582,.536,'b')
    // Upper colonnade is open to the sky.
    const count=Math.round(w/8.956)
    for(let k=0;k<=count;k++)m.box(whiteStone,(k/count-.5)*(w-.689),h+1.146,.032,.671,2.321,.647,'td')
    m.box(whiteStone,0,h+2.241,.048,w+.155,.468,.923,'b')
    if(front){
      const a=3.5*pitch
      m.box(whiteStone,a,y+11.95,.19,pitch*3.002,15.953,.516,'b')
      m.box(0x835a4b,a,y+11.657,.509,pitch*2.809,14.866,.344,'b')
      // Convex central window with angled returns to the frame.
      for(let k=-2;k<3;k++){
        const yaw=k*.221
        m.at(a+Math.sin(yaw)*6.722,y+11.77,.607+(Math.cos(yaw)-.887)*6.722,-yaw,()=>{
          pane(m,0,0,.057,1.531,11.969,0x354d69,.832)
          if(m.near)for(let h=-4;h<=4;h++)m.wall(dark,0,1.301*h,.103,1.535,.081)
        })
      }
      const g=heightAt(m,a)
      m.at(a,g,0,0,()=>doors(m,0,.041,.349,6.934,3.626))
      for(const s of sides)m.box(bone,a+6.37*s,y+9.89,.556,1.631,19.924,1.364,'b')
      canopy(m,a,g+3.941,.242,12.408,2.041)
      shop(m,-7.169,13.263,'ПОШТА 11150',0xe4ae36,0x243855,'bank',3)
      label(m,'mts Biznis centar',-25.92,g+3.731,.508,12.966,.838,0xd3cbc1,red)
      m.at(-25.92,g,0,0,()=>doors(m,0,.079,.241,6.235,3.006))
      for(const u of [-36.585,-16.277,4.813,32.142])hedge(m,u,.513,3.692)
      towerSign(m,-18.663,h+2.387,20.637)
    }else if(i===3)towerSign(m,8.474,h+2.402,18.799)
  })
  const [x,z]=b.p[0],[u,v]=b.p[1]
  plant(m,(x+u)*.5+5.89,h,(z+v)*.5+2.2,.581,7.176)
}

function south(m,b){
  const h=b.h
  roof(m,b)
  edges(m,b,(i,w,x)=>{
    wall(m,w,b.low-.968,h-.059,0xbcbab0,0,2)
    if(w<7)return
    for(let k=0;k<3;k++){
      const y=b.level+3.567+k*3.561
      pane(m,0,y,.087,w-4.261,2.739,0x3e5361,1.763)
      m.box(steel,0,y-1.383,.121,w-4.094,.118,.269,'b')
    }
    if(i===4){
      m.box(0x555755,-w*.244,b.level+8.612,.619,4.912,17.875,1.696,'b')
      pane(m,-w*.244,b.level+8.513,1.499,4.53,16.568,0x435c71,1.513)
      if(m.near)for(let j=1;j<=7;j++)m.wall(smoke,-w*.244,b.level+2.171*j,1.584,4.556,.096)
      m.at(x,heightAt(m,x),0,0,()=>doors(m,0,.086,.278,3.632,3.009))
      canopy(m,x,b.level+3.395,.051,5.447,1.438)
    }
  })
}
export default function build(m){
  atSite(m,-3802.4,-840.6,()=>{
    post(m,complex(m,-2740750))
    south(m,record(m,204171787))
  })
}
