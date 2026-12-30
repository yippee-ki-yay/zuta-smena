// Glavna, department store to Dubrovačka.
import {svetla} from './zemun-svetla-kit.mjs'
import {pi,sin,cos} from './kit.mjs'
import {sign,iron,sides} from './zemun-kit.mjs'
import {plot,ivory,balcony,portal,pane,roundel} from './zemun-park-kit.mjs'
import {streetRow,cornice,shop,roof} from './zemun-centre-kit.mjs'
const anchor=[-3821,-3762]
function sundial(m){
  const p=plot(m,anchor,402717290),yellow=0xe4cd94
  p.shell(yellow,9.24)
  p.face(2,1,w=>{
    roof(m,w,17,9.25,3.54,0x88563e)
    cornice(m,w,9.24)
    m.gable(ivory,0,9.17,.34,8.45,2.34,.57)
    m.gable(yellow,0,9.22,.37,7.37,1.91,.042)
    roundel(m,0,9.994,.58)
    m.wall(iron,0,9.995,.136,.59,.58)
    m.box(ivory,0,4.18,.12,w,.26,.34)
    portal(m,0,1.9,3.35)
    balcony(m,0,4.4,4.42)
    for(const s of sides){
      shop(m,s*4.63,5.78,'',0x493832)
      for(const k of [2.9,5.88])pane(m,s*k,5.21,1.44,2.52,{bays:2})
    }
    pane(m,0,4.53,1.77,3.2)
    m.at(-w/2+.497,0,-.611,pi/4,()=>{
      m.box(ivory,0,3.912,0,3.28,.444,2.89)
      m.box(yellow,0,6.63,-.13,2.94,5.02,2.72)
      m.at(0,0,1.248,0,()=>pane(m,0,5.13,1.37,2.67,{bays:2}))
      m.box(ivory,0,9.153,0,3.19,.287,3.19)
      m.box(0x594b43,0,9.399,0,2.739,.65,2.821)
      m.lathe(0x554a44,0,0,0,[[2.314,9.02],[2.11,9.44],[1.6,9.97],[1.39,10.53],[.48,11.11],[.12,11.41]],8,pi/8,false)
      m.ball(0x977648,0,11.6,0,.217,.273,.217,7,4)
    })
  })
  p.face(3,2,w=>{
    cornice(m,w,9.24)
    shop(m,0,w-.64,'',0x826647)
    for(const x of [-8.3,-5.03,-1.76,1.51,8.32])pane(m,x,5.25,1.43,2.54,{bays:2})
    if(m.near){
      // Numbers follow the fan under the iron gnomon on Dubrovačka.
      for(let i=0;i<9;i++){
        const a=(i-4)*.225,x=4.91+sin(a)*1.764,y=7.32-cos(a)*1.852
        const digit=8+i>12?i-4:8+i
        sign(m,iron,String(digit),x,y,.087,.172,.172,0,.96,a)
      }
      m.rod(iron,[4.91,7.32,.047],[4.63,6.646,.876],.024,6)
    }
  })
}
function department(m){
  const p=plot(m,anchor,304190985)
  p.shell(0x797367,13.21)
  for(const [i,j] of [[2,1],[1,0],[3,2]])p.face(i,j,w=>{
    const n=Math.round(w/4.3)
    for(const y of [5.23,9.08,12.96])m.box(0xafa38c,0,y,.36,w+.1,.5,.92,'bd')
    for(let k=0;k<n;k++){
      const a=w/n,x=-w/2+a*(k+.5)
      m.box(0xb9ae99,x,9.016,.028,a-.11,7.51,.51,'b')
      for(const y of [7.05,10.83]){
        m.reflect(()=>m.wall(0x36454b,x,y,.31,a-.66,2.75))
        if(m.near)for(const f of [-1,0,1])m.wall(iron,x+f*(a-.66)/4,y,.355,.068,2.79)
      }
      shop(m,x,a-.11,i===2?['','IDEA','','','MTS','','',''][k]:'',k===1?0xc53230:0x3b3e41,4.09)
    }
    m.box(0x857d72,0,4.55,.537,w,.621,1.46)
  })
}
export default function glavna(m){
  svetla(m,anchor,-3840,-3709)
  sundial(m)
  department(m)
  streetRow(m,anchor,[
    [395354642,2,10.31,12.36,0xd3b581,18,'',1],
    [380781934,0,13.8,8.74,0xe2b782,9,'BEBAKIDS|TOYZZZ',8],
    [380781931,0,12,8.43,0xe9c898,4,''],
    [1220001890,0,12,8.42,0xf0d2a1,4,'XY'],
    [379961361,0,12.76,9.62,0xe3a59b,11,'DELFI|AMC|BRANKODEX',1],
    [379960422,0,11.07,8.86,0xf4ce8a,6,'DM'],
    [379960421,0,12.53,9.8,0xf1d7a9,7,'LEGEND',1],
    [378663768,0,12.53,4.73,0xd3ab84,8,'JOKIC|BIO SPAJZ|LILLY',1],
    [402717291,3,13.77,12.73,0xd1c4b3,7,'VULKAN|BENU'],
    [407091231,4,8.37,11.46,0xd2b690,3,'YETTEL'],
    [308098729,4,12.08,9.64,0xd6ad84,3,''],
  ])
}
