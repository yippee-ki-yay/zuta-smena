// Church of the Assumption on Veliki trg and the long Masarikov frontage.
import {angle,fountain} from '../../src/landmarks/zemun-centre.ts'
import {pi,range} from './kit.mjs'
import {site,sides,iron,archWindow} from './zemun-kit.mjs'
import {plot,ivory,pane,portal} from './zemun-park-kit.mjs'
import {cornice,roof,streetRow} from './zemun-centre-kit.mjs'
const anchor=[-3656,-3935],ocher=0xebb07e,plaster=0xf4cf99,patina=0x476158
function tower(m){
  m.box(ocher,0,16.53,-2.091,5.68,12.35,5.712)
  for(const h of [16.12,22.18])m.box(ivory,0,h,-2.091,6.24,.367,6.24)
  m.at(0,0,-2.091,0,()=>{
    m.radial(4,2.871,0,()=>{
      archWindow(m,0,17.43,.063,1.772,3.684,.82,iron,0x292220,2)
      if(m.near){
        m.arch(ivory,0,20.297,.215,.898,.844,.134,.181,12,2.87)
        range(14,17.59,20.16,y=>m.wall(0x5c4b42,0,y,.183,1.517,.089))
        for(const s of sides)m.box(plaster,s*2.34,19.22,.097,.427,5.792,.204,'b')
      }
      m.arch(ocher,0,22.184,.345,1.371,1.241,.17,.673,13)
      m.rod(iron,[0,22.17,.163],[0,22.17,.367],.887,20,.887,true)
      if(m.near){
        m.rod(ivory,[0,22.17,.396],[.42,22.031,.396],.052,5)
        m.rod(ivory,[0,22.17,.397],[-.319,22.837,.397],.037,5)
      }
    })
    m.lathe(patina,0,0,0,[[4.27,22.3],[3.32,22.74],[2.09,23.73],[1.69,24.54],[1.943,25.04],[2.631,25.27],[2.707,25.79],[1.888,26.22],[.944,26.529],[.491,27.211],[.078,30.41]],8,pi/8,false)
    m.ball(0xb59247,0,30.24,0,.31,.31,.31,8,5)
    m.box(iron,0,31.34,0,.117,2.345,.117)
    m.box(iron,0,31.81,0,1.324,.119,.114)
  })
}
function church(m){
  const p=plot(m,anchor,308102476)
  p.shell(ocher,10.32)
  p.face(0,14,w=>{
    roof(m,w,20.18,10.32,5.81,0xb85535,.29)
    m.box(0xcbb39b,0,.363,.043,w,1.85,.118,'bd')
    cornice(m,w,10.52)
    m.gable(ocher,0,10.547,.37,w,5.85,.735)
    for(const x of [-6.948,-5.99,-2.335,2.335,5.99,6.948]){
      m.box(plaster,x,5.354,.092,.494,9.833,.264,'bd')
      m.box(ivory,x,9.723,.195,.803,.256,.406)
    }
    for(const x of [-4.287,0,4.287]){
      const h=x===0?4.129:3.547
      archWindow(m,x,4.37,.081,1.448,h,.819,iron,0x3d3830,2)
      m.arch(plaster,x,3.551+h,.242,.806,.852,.207,.28,14,h-.81)
      m.box(ivory,x,4.231,.169,1.981,.181,.396,'b')
      if(x)m.ball(0xb69b7d,x,5.416,.166,.334,.865,.247,7,5)
    }
    portal(m,0,1.72,2.9)
    m.gable(ivory,0,3.148,.367,2.752,.486,.412)
    m.arch(ivory,0,10.366,.587,2.649,1.01,.216,.682,18)
    tower(m)
    m.wall(iron,0,13.329,.816,1.181,2.363)
    for(const s of sides)m.ball(stone,s*6.43,11.58,0,.264,.361,.264,6,4)
  })
  for(const [a,b] of [[1,0],[14,13]])p.face(a,b,w=>range(3,-w*.31,w*.31,x=>pane(m,x,4.68,1.863,3.947,{arch:.923})))
}
const stone=0xb9ab98
function pool(m){
  m.drum(stone,0,.163,0,3.654,.656,24)
  m.drum(0x568381,0,.492,0,3.24,.018,24)
  m.radial(6,1.423,0,(_,a)=>{
    const h=1.546+.278*Math.cos(a*3)
    m.rod(ivory,[0,.413,0],[.327,h,.312],.434,5,.192,true)
    if(m.near)for(let i=0;i<5;i++){
      const p=t=>[0,.56+4.311*t*(1-t),t*1.336]
      m.rod(0xa9c6cc,p(i/5),p((i+1)/5),.036,4)
    }
  })
}
export default function veliki(m){
  church(m)
  site(m,anchor).pose(...fountain,angle,()=>pool(m))
  streetRow(m,anchor,[
    [308102474,0,14.64,12.47,0xccc9c7,6,'',10],
    [378317020,2,11.3,4.66,0xf1d7b0,12,'',3],
    [951242111,2,9.6,4.59,0xe5c6ac,3,'',1],
    [378467096,2,9.98,4.618,0xf1d6aa,4,''],
    [378467102,2,12.84,4.646,0xe6bd9e,5,''],
    [402333735,2,13.6,8.89,0xedd3a2,5,''],
    [402332606,4,12.39,9.21,0xe7c997,4,''],
    [402332609,2,11.37,8.89,0xc4caaa,4,''],
    [402332611,2,8.14,4.717,0xefb599,3,''],
    [402332613,2,12.47,8.96,0xd9ba93,4,''],
    [402332615,2,10.84,8.81,0xe4b194,4,''],
    [1238040334,2,10.92,4.657,0xd9c7a4,3,''],
    [951242109,2,10.97,4.213,0xf3dcbb,2,'']
  ])
}
