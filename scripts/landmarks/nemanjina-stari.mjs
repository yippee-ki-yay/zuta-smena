import {opening as fit} from './ground.mjs'
import {scene,hull,edge,palette as p,pi,sin,cos,sides,indexed,pane,pilaster,frieze,classical,balustrade,pediment,stairs,doors,flag} from './nemanjina-common.mjs'

// Generalštab's earlier headquarters, behind the surviving A building.
// The large stone voussoirs and the open corners of the giant order are
// separate geometry to keep the relief visible at shallow street angles.
const Y=100.96,cream=0xd2cab9,lime=0xe0d8c7,rust=0x9e9287
const deep=0x71675c,glass=0x69737c
function wedge(m,x,y,z,r,t,a,b,c){
  const q=(angle,R)=>[x+R*cos(angle),y+R*sin(angle),z]
  m.face(c,q(a,r),q(a,r+t),q(b,r+t),q(b,r))
}
function opening(m,x,y,w,h,z=.149,lit=false,arch=false){
  ;[y,h]=fit(m,x,y,z,w,h,.32)
  if(h<.45)return
  pane(m,x,y,z,w,h,0xf1ebe0,glass,{arch,lit})
  if(!m.near)return
  for(const s of sides)m.wall(lime,x+s*w*.217,y,z+.093,.082,h*.934)
}
function portal(m,x,y){
  const r=1.195
  m.archFill(0x262524,x,6.361,.549,r,r,12,6.36-y)
  m.arch(lime,x,6.361,.637,r,r,.136,.376,12,6.39-y)
  doors(m,x,y,.576,2.319,5.924-y,0x282425)
  stairs(m,x,y,.637,4.227,8,.148,.313)
  if(!m.near)return
  for(const s of sides){
    m.box(rust,x+2.297*s,y-.202,1.69,.54,1.711,2.235,'b')
    m.box(lime,x+2.297*s,y+.655,1.69,.618,.17,2.252,'b')
    for(let i=0;i<7;i++)m.box(cream,x+1.815*s,1.074+.804*i,.268,1.107,.739,.672,'b')
    m.rod(0xd9b989,[x+.612*s,3.186,.661],[x+.612*s,3.186,.769],.211,8,.195,true)
  }
  for(let i=0;i<11;i++)wedge(m,x,6.361,.657,r+.133,1.409,i*pi/11+.012,(i+1)*pi/11-.012,i===5?lime:cream)
  m.rod(lime,[x,6.653,.593],[x,6.653,.663],.393,12,.373,true)
  frieze(m,lime,x,8.92,6.388,.523,.49,.978)
  balustrade(m,x,9.173,1.277,5.411,.813,lime)
}
function palace(m,w,n,door){
  m.dressed(()=>{
    m.box(rust,0,2.574,-.139,w+.01,12.349,.387,'btd')
    m.box(cream,0,18.459,-.096,w+.015,19.547,.303,'btd')
  },2)
  frieze(m,cream,0,8.891,w+.176,.389,.139,.612)
  frieze(m,lime,0,24.47,w+.276,.731,.163,1.571)
  frieze(m,lime,0,28.135,w+.454,.391,.143,.891)
  if(m.near){
    indexed(14,11.33,(y,j)=>{
      m.wall(deep,0,y+3.159,.082,w+.047,.038)
      indexed(n*3,w,x=>m.wall(deep,x+(j%2?-.381:.34),y+3.553,.084,.037,.785))
    })
    indexed(22,15.083,(y,j)=>m.wall(0xbcb3a5,0,y+16.523,.081,w,.028))
    indexed(Math.round(w/.606),w,x=>m.box(lime,x,23.962,.886,.281,.438,.647,'bt'))
    frieze(m,cream,0,23.681,w+.183,.233,.124,1.097)
    frieze(m,lime,0,24.903,w+.528,.28,.138,1.793)
  }
  const d=w/n
  indexed(n,w,(x,i)=>{
    if(i===Math.floor(n/2)&&door)portal(m,x,.591)
    else{
      opening(m,x,1.579,1.511,1.936,.144)
      opening(m,x,5.994,2.093,3.013,.139,false,true)
      if(m.near){
        for(let j=0;j<9;j++)wedge(m,x,6.454,.207,1.104,1.205,j*pi/9+.018,(j+1)*pi/9-.018,j%2?0xaaa095:0xb8a99b)
        indexed(7,1.467,u=>m.wall(p.iron,x+u,1.565,.253,.045,1.731))
      }
    }
    opening(m,x,11.493,2.253,3.434,.157,i===7)
    opening(m,x,16.738,1.811,2.963,.147,i===3)
    opening(m,x,21.062,1.834,2.157,.147,i===5)
    if(i<n-1){
      const k=x+d/2
      pilaster(m,k,8.998,.273,4.977,1.381,cream)
      classical(m,k,13.954,.289,9.61,.524,lime,'corinthian')
      pilaster(m,k,25.07,.132,2.883,.721,lime)
    }
    if(!m.near)return
    pediment(m,x,13.641,.736,3.682,.973,lime)
    m.arch(lime,x,18.559,.679,1.454,.439,.184,.407,10)
    frieze(m,cream,x,18.522,2.843,.211,.097,.624)
    m.arch(0xbaad9b,x,25.953,.372,1.661,.942,.297,.313,10)
    if(i!==Math.floor(n/2)||!door){
      frieze(m,lime,x,9.077,d-.627,.257,.165,.592)
      m.box(cream,x,9.968,.568,d-.741,.151,.38,'b')
      indexed(10,d-1.342,u=>m.box(lime,x+u,9.513,.567,.146,.741,.181,'btd'))
    }
    for(const a of sides){
      indexed(5,3.733,u=>m.box(0xb9ab98,x+a*1.434,11.717+u,.178,.355,.498,.461,'b'))
      m.box(lime,x+1.381*a,18.441,.347,.281,.529,.493,'b')
    }
  })
  for(const s of sides){
    const k=s*(w*.5-2.06)
    m.box(cream,k,11.239,1.19,4.377,4.684,2.445,'b')
    m.box(lime,k,13.531,1.16,4.654,.341,2.741,'b')
    m.box(lime,k,24.233,1.032,5.82,1.408,3.223,'b')
    m.box(cream,k,26.632,.449,4.951,3.411,1.689,'bt')
    m.box(lime,k,28.687,.398,5.423,.626,1.929,'b')
    for(const j of sides){
      classical(m,k+j*1.081,13.666,1.662,9.857,.563,lime,'corinthian')
      if(m.near)m.rod(cream,[k+j*1.773,24.911,1.388],[k+j*1.773,25.568,1.388],.314,7,.22,true)
    }
  }
  if(m.near){
    indexed(Math.round(w/.464),w,x=>m.box(cream,x,28.755,.137,.153,.972,.184,'btd'))
    frieze(m,lime,0,29.226,w+.009,.194,.041,.365)
  }
  if(door)flag(m,d*.586,9.46,1.198,7.752,3.871)
}
function rear(m,w,n){
  for(let j=0;j<6;j++)indexed(n,w,x=>{
    if(m.near)pane(m,x,2.545+j*4.17,.067,1.396,2.276,cream,glass,{sill:false})
    else m.wall(glass,x,2.545+j*4.17,.076,1.396,2.276)
  })
  for(const y of [8.851,24.223,28.141])frieze(m,lime,0,y,w+.354,.372,.028,.634)
}
export default function build(m){
  scene(m,133,412,()=>{
    hull(m,37051072,Y-3.639,31.817,cream,0x828078)
    edge(m,[21.24,-144.19],[21.36,-80.48],w=>m.at(0,Y,0,0,()=>palace(m,w,13,true)))
    edge(m,[74.9,-144.47],[21.24,-144.19],w=>m.at(0,Y,0,0,()=>palace(m,w,11,false)))
    for(const [a,b,n] of [[[21.36,-80.48],[40.06,-80.59],5],[[74.99,-100.5],[74.9,-144.47],12],[[32.05,-91.33],[32.01,-106.89],4],[[42.13,-106.95],[42.11,-118.23],3],[[60.61,-125.54],[60.66,-100.42],6],[[40.61,-128.84],[55.77,-128.92],4]]){
      edge(m,a,b,w=>m.at(0,Y,0,0,()=>rear(m,w,n)))
    }
  })
}
