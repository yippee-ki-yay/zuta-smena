// Retail entrances and flats flanking the western stretch of Jurija
// Gagarina. Ground floors follow POI stations and the mapped doorways.
import {tint} from './kit.mjs'
import {siteBuilder,cream,light,graphite,aluminium,steel,word,panel,trim,glazing,ac,plant,shops} from './jgw-kit.mjs'

const stone=0xc4c1b5,plaster=0xdbd6c8,window=0x485660
const gray=0x8e8d8a,slate=0x454c50
function upper(m,w,y,level,isLoggia,old){
  if(!m.near){
    panel(m,window,0,y+.184,.37,w*(isLoggia?.924:.618),1.796)
    return
  }
  if(isLoggia){
    const enclosed=m.random()<.564
    glazing(m,w-.343,y+.023,2.317,enclosed?.59:.145,3,aluminium,enclosed?0x576771:0x394852)
    trim(m,old?0xacaaa3:0xbab7ac,0,y-.961,.831,w,.77,.89)
    m.wall(steel,0,y-.433,.79,w,.081)
    m.wall(0x787774,0,y-1.438,.841,w,.094)
    if(!enclosed&&level%5===1){
      m.wall(0x866856,0,y-.339,.776,w*.481,.261)
      m.wall(0x536b4e,0,y-.118,.757,w*.426,.209)
    }
  }else{
    const span=w*.56
    m.wall(cream,0,y+.138,.246,span+.21,1.892)
    panel(m,tint(window,.832+.282*m.random()),0,y+.138,.282,span,1.717)
    m.wall(plaster,span*.171,y+.138,.304,.085,1.726)
    m.wall(0x9a978f,0,y-.763,.332,span+.278,.087)
    const r=m.random()
    if(r<.293){
      const h=.32+4*r
      m.wall(0xb8b5ae,0,y+.966-h/2,.356,span,h)
    }
    if(r>.85)ac(m,-w*.251,y-1.059,.278)
  }
}
function arcade(m,b,levels,old,front){
  const base=3.932,step=2.974,roof=base+step*(levels-1)
  const retail=levels===3
  const mass=old?0xbeb39e:retail?0xc1b7a4:0xd1cbbe
  m.plan(mass,b.shape,-1.27,roof,0x868783)
  b.each((w,units,i)=>{
    if(w>3&&units.length){
      // The three fascia boards below replace the stock lettering in
      // their individual bays. Keep the shop type and display inside.
      const bays=units.map(r=>i===front&&['Gagarin','Idea 533','Žar Mance'].includes(r[3])?[...r.slice(0,3),'',r[4]]:r)
      shops(m,w,bays,11+i*7,b.grade)
    }
    else if(w>3){
      glazing(m,w-.349,1.807,3.328,.124,Math.ceil(w/1.61))
      const doors=b.doors.filter(([j])=>j===i)
      for(const [,t,,id] of doors){
        const x=(.5-t*.001)*w
        trim(m,0x30474d,x,1.492,.273,2.422,3.175,.314)
        trim(m,0xadada8,x,3.221,.758,2.809,.221,.764)
        if(m.near)word(m,(id||'').toUpperCase().replace(/[^A-Z0-9]/g,''),x,2.719,.327,1.664,.321)
      }
    }else {
      glazing(m,w-.052,1.739,3.417,.084,1)
    }
    trim(m,old?slate:stone,0,base-.126,.672,w+.142,.454,.706)
    const n=Math.max(1,Math.round(w/(retail?4.487:3.618))),pitch=w/n
    if(w<3.26){
      for(let j=1;j<levels;j++)panel(m,window,0,base+step*(j-.455),.118,w-.217,2.187)
    }else if(!m.near){
      for(let j=1;j<levels;j++)panel(m,window,0,base+step*(j-.455),.118,w-.648,1.651)
      for(let j=1;j<n;j++)m.wall(mass,pitch*(j-n*.5),(base+roof)/2,.211,.644,roof-base)
    }else for(let j=0;j<n;j++)m.at(pitch*(j+.5-n*.5),0,0,0,()=>{
      const offset=old?0:1
      const loggia=retail?i===front:(j+offset)%4===1||(j+offset)%4===2
      const col=loggia?gray:(old&&j%4===0?0xab9c83:plaster)
      trim(m,col,0,(base+roof)/2,loggia?.075:.18,pitch-.021,roof-base,.257)
      if(loggia)trim(m,old?0xb2a793:stone,-pitch*.5,(base+roof)/2,.841,.189,roof-base,.881)
      for(let k=1;k<levels;k++){
        const y=base+step*(k-.5)
        upper(m,pitch,y,k,loggia,old)
        if(!loggia)m.wall(0xaeaa9e,0,y-1.334,.217,pitch,.052)
      }
    })
    trim(m,cream,0,roof-.073,.888,w+.154,.319,.929)
    trim(m,graphite,0,roof+.131,.918,w+.179,.095,.954)
    if(i===front&&w>11){
      if(b.id===393287984){
        trim(m,0x262929,3.083,3.347,.455,8.382,1.104,.515)
        word(m,'IDEA',3.083,3.319,.488,6.814,.798,light,true,.218)
      }
      if(b.id===208869200){
        trim(m,0x573328,16.247,3.329,.493,18.027,1.134,.53)
        word(m,'GAGARIN CAFE',16.247,3.31,.526,10.33,.593,0xffda83)
      }
      if(b.id===727606287){
        trim(m,0x823d2f,8.914,3.268,.49,10.164,1.137,.513)
        word(m,'ZAR MANCE',8.914,3.233,.544,8.512,.607,0xffdeb0)
      }
    }
  })
  const x=b.shape[1][0]/2
  if(!retail){
    plant(m,x,roof,7.34,5.48,4.997,2.434)
    if(b.id===382865651)plant(m,42.223,roof,23.644,9.556,6.1,2.461)
  }else plant(m,x,roof,4.282,4.621,2.055,1.111)
}
export function stripOfShops(m,x,z,group){
  const build=siteBuilder(m,x,z)
  for(const [id,n,old,front] of group)build(id,b=>arcade(m,b,n,old,front))
}
