// Glavna 7–13. The two landmark elevations face across the carriageway.
import {svetla} from './zemun-svetla-kit.mjs'
import {pi,range} from './kit.mjs'
import {sides,sign,iron,archWindow} from './zemun-kit.mjs'
import {plot,ivory,portal,pane,balcony,roundel,yard} from './zemun-park-kit.mjs'
import {roof,cornice,flag,streetRow} from './zemun-centre-kit.mjs'
const anchor=[-3754,-3661],red=0xa44436,stone=0xe2d6bf,grey=0x89807a
function postal(m,w,main){
  m.box(stone,0,2.4,-.024,w,6.6,.085,'bd')
  m.box(grey,0,.35,.078,w,1.88,.12,'bd')
  m.box(ivory,0,5.69,.119,w,.382,.486,'b')
  for(let y=1.31;y<5.5;y+=.418)m.wall(grey,0,y,.027,w,.027)
  cornice(m,w,11.03)
  const bay=(x,pair,door)=>{
    if(door){
      portal(m,x,2.09,3.22)
      m.archFill(iron,x,3.47,.16,1.141,.93)
      m.arch(ivory,x,3.47,.295,1.18,.95,.21,.26,13,3.55)
      balcony(m,x,5.91,3.22)
    }else{
      pane(m,x,1.82,1.32,2.5,{arch:.32,bays:2})
      if(m.near)m.wall(iron,x,.616,.148,1.09,.467)
    }
    for(const a of pair?[-.614,.614]:[0]){
      const r=pair?.514:.728
      archWindow(m,x+a,6.28,.077,r*2,3.05,r,0x5e514e,0x394957,2)
      m.arch(ivory,x+a,9.33-r,.245,r,r,.169,.242,13,3.05-r)
      m.box(ivory,x+a,6.22,.14,r*2+.31,.127,.391,'b')
      if(m.near)m.box(ivory,x+a,8.89-r,.166,r*2+.28,.116,.23,'b')
    }
    if(m.near&&!door){
      m.box(ivory,x,4.61,.182,.32,.37,.281)
      m.box(ivory,x,5.31,.206,1.8,.163,.338,'b')
    }
  }
  for(const s of sides){
    const center=s*(w/2-2.06)
    m.box(ivory,center,11.76,-1.95,4.22,1.67,4.33)
    m.lathe(0x55545a,center,0,-1.95,[[3.2,12.68],[2.49,13.46],[1.526,13.85],[0,13.85]],4,pi/4,false)
    m.box(ivory,center,12.65,-1.97,4.52,.195,4.48)
    if(m.near){
      m.archFill(0x766259,center,11.88,.238,.467,.357)
      for(const t of sides){
        m.drum(iron,center+t*1.95,13.22,0,.056,1.48,6)
        m.ball(0x855137,center+t*1.95,13.34,0,.119,.173,.119,6,4)
      }
    }
    bay(center,true,false)
    balcony(m,center,5.99,3.22)
    if(main)range(5,6.93,w/2-5.68,x=>bay(s*x,false,false))
    for(const v of [w/2-.232,w/2-4.01,...(main?[5.41]:[])]){
      m.box(ivory,s*v,8.17,.071,.327,5.43,.214,'bd')
      if(m.near)range(10,1.56,5.38,y=>m.box(ivory,s*v,y,.121,.571,.367,.213,'bd'))
    }
  }
  if(!main)return
  for(const x of [-3.57,0,3.57])bay(x,true,x===0)
  for(const s of sides){
    m.box(0x78493d,s*11.466,10.527,.122,11.4,.262,.191)
    if(m.near){
      range(18,5.74,18.277,x=>m.drum(ivory,s*x,11.197,.073,.044,.576,5))
      m.box(ivory,s*12,11.474,.073,13.217,.08,.091)
    }
  }
  m.box(ivory,0,11.55,.126,10.88,1.21,.497)
  m.gable(ivory,0,12.1,.39,8.61,1.43,.55)
  m.box(ivory,0,12.51,.231,2.78,2.63,.49)
  m.gable(grey,0,13.81,.55,3.37,.95,1.63)
  m.drum(iron,0,15.05,0,.044,1.69,7)
  if(m.near){
    roundel(m,0,12.12,.526,grey)
    m.rod(grey,[0,12.16,.482],[0,12.16,.59],.484,16,.484,true)
    flag(m,-1.56,6.53,.34)
    for(const s of sides){
      const x=s*12.64
      for(const t of sides)m.box(iron,x+t*3.2,11.77,0,.062,1.67,.062)
      m.wall(iron,x,11.48,.024,7.82,.081)
      m.lit(()=>sign(m,0x295288,'ПОШТА',x+.57,11.56,.14,.893,.176,.31))
      for(const y of [11.7,12.04,12.38])m.wall(0xefad27,x-2.74,y,.156,1.21,.21)
    }
  }
}
function post(m){
  const p=plot(m,anchor,380972114)
  p.shell(red,11)
  p.face(0,4,w=>{
    roof(m,w,14.74,11.04,3.19,0x8e6256)
    postal(m,w,true)
  })
  p.face(4,3,w=>postal(m,w,false))
  p.face(3,2,w=>yard(m,w,[3.08,7.91]))
}
function museum(m){
  const p=plot(m,anchor,395354645),ochre=0xd9b489,blood=0x973832
  p.shell(blood,8.19)
  p.face(3,2,w=>{
    roof(m,w,14.52,8.21,3.78,0x724d42)
    m.box(0xa19889,0,.22,.046,w,1.92,.124)
    m.box(ochre,0,7.86,.162,w,.477,.383,'b')
    for(const [x,n] of [[-8.62,3],[-2.55,3],[3.51,2]]){
      const width=n*1.38+.85
      m.box(ochre,x,4.09,.005,width,5.68,.168,'bd')
      range(n,x-(n-1)*.69,x+(n-1)*.69,u=>{
        archWindow(m,u,2.32,.14,1.104,3.36,.793,0x735841,0x485365,2)
        m.arch(ivory,u,4.887,.279,.574,.808,.126,.143,14,2.627)
        if(m.near){
          m.wall(0x986b49,u,1.832,.183,1.212,.936)
          m.wall(ochre,u,1.835,.201,1.097,.804)
          for(const s of sides)m.rod(ivory,[u+s*.52,1.48,.238],[u-s*.52,2.17,.238],.044,4)
          m.rod(ivory,[u,5.68,.217],[u,6.23,.217],.07,6,.016)
        }
      })
      m.box(ivory,x,2.259,.186,width,.161,.29,'b')
      if(m.near)range(n*3,x-width*.452,x+width*.452,u=>m.arch(ivory,u,6.62,.171,.202,.184,.048,.055,6,.32))
    }
    m.gable(ochre,-2.55,7.788,.361,7.152,1.26,.57)
    m.gable(blood,-2.55,7.57,.39,6.38,1.17,.052)
    portal(m,8.421,3.74,4.12,ochre)
    m.archFill(0x493125,8.421,4.19,.247,1.978,2.211)
    m.arch(ochre,8.421,4.19,.392,2.06,2.29,.343,.321,20,4.37)
    for(const x of [-5.563,.463,5.621,11.267])m.box(blood,x,4.66,.12,.557,6.47,.29,'b')
  })
  p.face(1,0,w=>yard(m,w,[2.79,6.22]))
}
export default function posta(m){
  svetla(m,anchor,-3709,0)
  post(m)
  museum(m)
  streetRow(m,anchor,[
    [395354644,2,13.99,5.86,0xd19b81,6,'AIK BANKA',3,0x344956],
    [304190984,2,14,8.85,0xb86753,6,'PIZZA CORNER|A1',null,0x77362d],
    [403304895,10,10,8.21,0xe1bf94,4,'MAXI',1,0xb53e38],
  ])
}
