// Church of St John the Baptist and St Anthony on Svetosavska.
// The lower wing along the cross street shares one OSM polygon with the nave.
import {pi,range} from './kit.mjs'
import {clay,sides,iron,archWindow} from './zemun-kit.mjs'
import {plot,pane,ivory,portal} from './zemun-park-kit.mjs'

const anchor=[-3869,-3615.6],ochre=0xf6d796,plinth=0xc1ae93,plaster=0xffe7b7
function belfry(m){
  m.box(ochre,0,12.22,0,4.31,7.92,4.31,'d')
  for(const [y,w,h] of [[11.33,4.58,.24],[11.66,4.45,.14],[15.87,4.57,.22],[16.11,4.98,.23]])
    m.box(ivory,0,y,0,w,h,w,'d')
  m.radial(4,2.16,0,()=>{
    archWindow(m,0,12.34,.033,1.75,2.84,.78,iron,0x2e2b28)
    if(!m.near)return
    m.arch(ivory,0,14.4,.129,.89,.8,.126,.15,12,2.06)
    range(12,12.43,14.69,y=>m.wall(0x352e2a,0,y,.103,1.51,.128))
    m.wall(0xc59e66,0,13.61,.131,.06,2.54)
    m.box(ivory,0,12.24,.1,2.29,.151,.246,'bd')
    for(const s of sides)m.box(ivory,s*1.77,13.79,.034,.571,4,.112,'b')
  })
  m.lathe(0x858e94,0,0,0,[[3.47,16.24],[2.73,16.97],[2.81,17.02],[.13,21.43],[0,21.53]],4,pi/4,false)
  m.drum(iron,0,21.93,0,.038,1.61,7)
  m.ball(0x9e7748,0,21.48,0,.17,.21,.17,8,5)
  m.box(iron,0,22.35,0,.78,.073,.084)
}
function nave(m,w,count){
  m.box(plinth,0,.38,.03,w,1.48,.103,'bd')
  m.box(ivory,0,8.19,.114,w+.17,.218,.345,'b')
  m.box(ochre,0,8.47,.127,w+.46,.226,.574,'b')
  for(const s of sides){
    const x=s*(w/2-.59)
    m.box(ochre,x,4.66,.032,.74,7.19,.148,'b')
    m.box(ivory,x,7.97,.104,.942,.176,.25,'b')
    if(m.near)m.rod(0x7d6b50,[s*(w/2-.175),.24,.166],[s*(w/2-.175),8.55,.244],.064,6)
  }
  range(count,-w*.172,w*.172,x=>{
    archWindow(m,x,3.74,.077,1.58,2.99,.763,0x453526,0x63594e)
    if(!m.near)return
    m.arch(ivory,x,5.967,.166,.794,.775,.141,.139,14,2.28)
    m.box(ivory,x,3.67,.103,1.94,.128,.291,'bd')
    for(const y of [4.22,5.32])m.wall(iron,x,y,.172,1.43,.042)
  })
  if(m.near){
    m.wall(0xd4b78f,0,4.66,.023,w,.03)
    m.rod(0x77664f,[-w/2,8.56,.354],[w/2,8.56,.354],.087,6)
  }
}
export default function church(m){
  const p=plot(m,anchor,402835780)
  p.shell(plaster,4.45)
  p.face(0,10,w=>{
    // The chancel is narrower and steps back from the road.
    m.plan(plaster,[[-w/2,0],[-7.8,-15.5],[4.9,-15.8],[9.4,-9.2],[w/2,0]],4.42,8.55)
    nave(m,w,2)
    m.at(0,8.54,-5.29,0,()=>clay(m,19.41,11.42,3.58,0xc56637,.72,.73))
    m.at(-6.02,0,-5.1,0,()=>belfry(m))
  })
  p.face(9,8,w=>{
    m.box(plaster,0,6.24,-3.95,w,3.61,7.9,'d')
    m.at(0,8.03,-3.96,0,()=>clay(m,w+.41,8.59,2.73,0xc16740,0,.59))
    nave(m,w,1)
  })
  p.face(8,7,w=>{
    m.gable(plaster,0,8.02,.051,w,2.74,.18)
    m.box(plinth,0,.42,.031,w,1.38,.096,'bd')
  })
  p.face(1,0,w=>{
    m.box(plinth,0,.42,.02,w,1.39,.06)
    portal(m,2.43,1.71,3.21)
    m.box(ivory,0,8.28,.046,w+.16,.29,.29)
  })
  p.face(7,6,w=>{
    m.at(0,4.46,-6.51,0,()=>clay(m,w+.54,13.78,3.4,0xc86c42,.84,.52))
    for(const s of [0,1])m.at(0,0,-s*13.14,s*pi,()=>{
      m.box(plinth,0,.188,.065,w,.99,.138,'bd')
      m.box(ivory,0,4.27,.11,w,.25,.31,'b')
      range(11,-w*.417,w*.417,(x,i)=>{
        if(i===4)portal(m,x,1.25,2.67)
        else pane(m,x,1.04,1.16,2.08,{frame:0x785445,bays:2,blind:i%4===1})
        if(m.near&&i%2===0){
          m.box(0xe7d0a6,x,7.65,-5,.69,1.69,.762)
          m.box(ivory,x,8.52,-5,.85,.16,.89)
        }
      })
    })
  })
  p.face(6,5,w=>range(4,-w*.37,w*.37,x=>pane(m,x,1.14,1.26,2.17)))
}
