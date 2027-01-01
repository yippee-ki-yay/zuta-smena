// Two adjacent town halls. The portico at number 1 projects from the
// masonry line while number 3 has a lower, blue two-storey elevation.
import {range} from './kit.mjs'
import {iron,sides} from './zemun-kit.mjs'
import {plot,ivory,pane,portal,yard} from './zemun-park-kit.mjs'
import {cornice,courses,flag,roof} from './zemun-centre-kit.mjs'
const anchor=[-3684,-3801],grey=0xb1a795,base=0x887f73,stone=0xddcfb9,blue=0xb5c7d3
function colonnade(m){
  for(let i=0;i<9;i++)m.box(stone,0,.052+i*.154,3.21-i*.293,7.76,.196,1.84,'d')
  for(const s of sides){
    const x=s*4.99
    m.box(base,x,.75,1.18,2.16,2.41,3.57,'d')
    m.box(stone,x,1.97,1.18,2.35,.21,3.78,'b')
    m.box(base,x,2.39,1.177,2.04,.69,3.375)
  }
  m.box(stone,0,12.37,1.51,13.84,.784,3.78)
  m.box(base,0,12.9,1.49,13.66,.385,3.62)
  m.box(stone,0,13.24,1.51,14.18,.311,4.21)
  for(const x of [-5.31,-1.85,1.85,5.31]){
    m.box(stone,x,2.11,2.11,1.39,1.647,1.36)
    m.lathe(0xc0b49e,x,0,2.11,[[.755,2.85],[.706,3.04],[.552,3.24],[.459,11.28],[.658,11.39],[.698,11.73]],m.near?14:7,0,true)
    m.box(stone,x,11.825,2.11,1.49,.394,1.466)
    if(m.near)for(const s of sides)m.ball(stone,x+s*.496,11.493,2.635,.195,.226,.193,7,4)
  }
  m.gable(stone,0,16.13,1.08,13.71,3.195,2.35)
  m.gable(grey,0,16.33,1.11,11.79,2.641,.118)
  m.rod(0x555450,[0,16.296,1.15],[0,16.296,1.28],.964,18,.96,true)
  m.rod(stone,[0,16.296,1.28],[0,16.296,1.34],.787,16,.787,true)
  if(!m.near)return
  m.box(iron,0,16.64,1.371,.14,.84,.08)
  m.box(iron,0,16.79,1.371,.79,.146,.081)
  for(const s of sides){
    m.box(stone,s*3.66,7.173,.911,5.31,.26,1.65)
    m.box(stone,s*3.66,8.225,1.66,5.33,.177,.219)
    range(17,-2.61,2.61,u=>m.drum(stone,s*3.66+u,7.761,1.66,.082,.925,5))
    if(s===1)flag(m,3.42,8.29,1.731)
    else m.box(ivory,-3.42,9.477,1.772,1.261,2.283,.046)
  }
}
function town(m){
  const p=plot(m,anchor,308103240)
  p.shell(grey,16.11)
  const elevation=(w,n,centre=false)=>{
    m.box(base,0,.797,.028,w,2.967,.092,'bd')
    courses(m,w,6.75,0x786e60)
    cornice(m,w,12.84,stone)
    for(const y of [2.25,6.744,7.066,15.661])m.box(stone,0,y,.062,w,.199,.27,'b')
    const step=w/n
    range(n,(step-w)/2,(w-step)/2,(x,i)=>{
      if(centre&&i===1){
        portal(m,x,2.188,4.598,stone)
        m.archFill(0x362920,x,4.734,.253,1.191,1.128)
        m.arch(stone,x,4.734,.339,1.19,1.12,.23,.18,14,3.21)
      }else{
        pane(m,x,2.729,1.66,3.06,{arch:.856,trim:stone})
        if(m.near){
          m.wall(iron,x,1.12,.115,1.483,.88)
          range(9,x-.7,x+.7,u=>m.wall(stone,u,1.12,.149,.052,.89))
        }
      }
      pane(m,x,7.89,1.609,3.13,{trim:stone})
      if(!centre)pane(m,x,13.64,1.243,1.369,{bays:2,trim:stone})
      if(m.near){
        m.box(stone,x,11.203,.15,2.342,.179,.36,'b')
        if(i%3===1&&!centre)m.box(0xe1dfd6,x+1.021,7.436,.331,.719,.528,.396)
      }
    })
    if(centre)colonnade(m)
  }
  for(const [i,j,n] of [[4,3,5],[6,5,3],[8,7,7],[9,8,9],[0,9,4]])p.face(i,j,w=>elevation(w,n,i===6))
  for(const i of [1,2])p.face(i,i-1,w=>yard(m,w,[4,9.5,14]))
}
function old(m){
  const p=plot(m,anchor,380570474),band=0x697d93
  p.shell(blue,10.29)
  p.face(2,1,w=>{
    roof(m,w,12.71,10.24,4.03,0x965341)
    m.box(band,0,.58,.028,w,2.52,.14,'bd')
    m.box(0xedeae2,0,3.59,.018,w,3.46,.078)
    courses(m,w,5.43,0xa3a5aa,1.88)
    cornice(m,w,10.28)
    m.box(ivory,0,5.343,.102,w,.271,.292,'b')
    range(17,-w*.464,w*.464,(x,i)=>{
      if(i===8){
        portal(m,0,2.55,3.54)
        m.archFill(iron,0,3.63,.275,1.328,1.243)
        m.arch(ivory,0,3.63,.37,1.363,1.275,.262,.239,17,3.66)
        flag(m,1.376,4.29,.46)
      }else pane(m,x,2.328,1.283,2.073,{bays:2})
      pane(m,x,6.36,1.437,2.378,{bays:2})
      if(m.near)m.box(ivory,x,8.93,.159,2.126,.129,.29,'b')
    })
    for(const s of sides){
      for(const t of [5.102,24.899,28.26])m.box(ivory,s*t,5.849,.107,.594,8.932,.293,'bd')
      m.rod(0x676b70,[s*5.46,0,.221],[s*5.46,10.43,.221],.079,6)
    }
    if(m.near){
      m.box(0x243c54,-1.91,2.206,.176,.698,.947,.124)
      for(const h of [2.06,2.25,2.44])m.wall(0xdabd82,-1.91,h,.245,.483,.049)
      m.box(0x243c54,1.874,2.124,.176,.394,.264,.118)
    }
    m.gable(ivory,0,10.112,.393,11.764,2.814,1.163)
    m.gable(blue,0,10.396,.427,9.436,2.069,.138)
    if(m.near){
      m.rod(band,[0,11.124,.42],[0,11.124,.52],.528,14,.528,true)
      for(const s of sides)m.rod(ivory,[0,12.91,.481],[s*5.938,10.158,.481],.147,5)
    }
  })
  for(const i of [4,6,0])p.face(i,(i+7)%8,w=>yard(m,w,[3.23,7.47]))
}
export default function magistrat(m){
  town(m)
  old(m)
}
