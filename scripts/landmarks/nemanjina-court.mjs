import {opening as fit} from './ground.mjs'
import {scene,shape,courts,edge,pi,cos,sides,indexed,pane,frieze,classical,doors,stairs,flag,plaque} from './nemanjina-common.mjs'

// Supreme Court at Nemanjina 9.
// The tall white colonnade stands proud of the upper windows.
const Y=90.82,white=0xe3dfd4,trim=0xd1c9b8,basalt=0x8d7c6e,ash=0x74685e
const metal=0x393638,pitch=0x29282a,glass=0x52616c
function window(m,x,y,w,h,lit,n=4,lower=false,z=.136){
  ;[y,h]=fit(m,x,y,z,w,h,.32)
  if(h<.45)return
  pane(m,x,y,z,w,h,0,glass,{lit,sill:false,split:false})
  if(!m.near)return
  for(let i=1;i<n;i++)m.wall(metal,x+w*(i/n-.5),y,z+.066,.077,h)
  m.wall(metal,x,y+h*.186,z+.082,w,.076)
  if(lower){
    for(let i=0;i<n*3;i++)m.wall(pitch,x+w*((i+.5)/(3*n)-.5),y,z+.127,.03,h)
    for(const s of sides)m.wall(metal,x,y+s*h*.264,z+.129,w,.04)
  }
  frieze(m,lower?basalt:trim,x,y-h*.5-.054,w+.228,.105,z,.221)
}
function entrance(m,x){
  const w=3.45
  m.archFill(0x6d6356,x,5.34,.125,w/2,w/2,14,5.612)
  m.arch(white,x,5.34,.282,w/2,w/2,.139,.232,14,5.614)
  m.archFill(pitch,x,5.282,.156,1.596,1.596,14)
  m.wall(0xc7baa5,x,4.36,.177,3.362,1.638)
  doors(m,x,-.044,.206,3.281,3.623,0x2e2422)
  if(!m.near)return
  for(let i=-4;i<=4;i++)m.wall(metal,x+i*.327,5.341+.46*cos(i*.33),.191,.067,.92*cos(i*.33))
  for(const s of sides)m.box(trim,x+s*1.79,1.021,.17,.171,2.523,.254,'b')
}
function stone(m,w,upper=true,d=.39){
  if(upper)m.dressed(()=>m.box(white,0,19.231,-d/2+.078,w+.036,21.19,d,'btd'),2)
  m.dressed(()=>{
    m.box(basalt,0,5.123,-d/2+.077,w+.029,6.755,d,'btd')
    m.box(0xa8937e,0,-1.457,-d/2+.109,w+.029,6.454,d+.021,'btd')
  },2)
  for(const y of [1.732,8.446,8.82,27.712,29.731]){
    if(!upper&&y>9)continue
    frieze(m,y<9?basalt:white,0,y,w+.128,y===8.446?.368:.213,.006,.447)
  }
  if(!m.near)return
  indexed(12,6.584,q=>m.wall(ash,0,5.148+q,.093,w+.025,.022))
  indexed(9,5.633,(y,j)=>{
    m.wall(0x716159,0,y-1.134,.132,w+.031,.033)
    indexed(Math.round(w/1.11),w,x=>m.wall(0x716159,x+.251*(j%2?1:-1),y-.821,.132,.032,.601))
  })
}
function main(m,w){
  stone(m,w,false,2.613)
  m.dressed(()=>m.box(white,0,19.243,-2.587,w,21.32,.443,'btd'),2)
  indexed(9,w-2.568,(x,i)=>{
    for(let j=0;j<5;j++)window(m,x,10.492+j*3.694,2.458,2.081,(j*7+3*i)%16===2,4,false,-2.312)
    if(i>2&&i<6)entrance(m,x*.96)
    else{
      window(m,x,.258,2.387,1.732,false,4,true,.19)
      window(m,x,3.323,2.746,2.286,false,4,true,.163)
      window(m,x,6.664,2.482,1.729,false,4,false,.163)
    }
  })
  for(const s of sides){
    const k=s*2.256
    m.box(basalt,k,3.296,.225,.212,.341,.324,'b')
    m.lit(()=>m.box(0xffe8c8,k,3.963,.323,.218,.817,.291))
    m.box(metal,k,4.411,.323,.266,.146,.31)
    plaque(m,k,2.156,.253,s<0?'СУД':'9',.627,.751,0x403d39)
    m.box(white,s*22.311,19.086,-1.271,.809,20.931,2.476,'bt')
    m.box(trim,s*22.312,28.233,-.758,1.057,.391,1.82,'b')
    flag(m,s*22.361,6.196,.521,10.58,2.054)
  }
  stairs(m,0,0,.23,13.84,14,.151,.287)
  for(const s of [-1.5,-.5,.5,1.5]){
    const x=s*4.57
    m.rod(metal,[x,.951,.375],[x,-1.071,4.204],.029,5)
    if(m.near)for(let j=0;j<5;j++)m.rod(metal,[x,-.131-.498*j,.368+j*.954],[x,.936-.499*j,.368+j*.954],.032,5)
  }
  indexed(10,47.877,(x,i)=>{
    classical(m,x,8.782,-.876,18.711,.918,white,'corinthian')
    m.box(trim,x,8.87,-.946,2.824,.242,2.864,'bd')
    if(!m.near)return
    for(const s of sides){
      m.rod(white,[x+s*.789,26.912,.176],[x+s*.789,26.912,.419],.247,7,.269,true)
      m.rod(white,[x+s*.731,26.746,.181],[x+s*.49,26.313,.018],.163,6,.098)
    }
  })
  m.box(white,0,28.702,-.835,w+.239,2.56,3.48,'b')
  for(const [y,d] of [[27.502,.594],[28.031,.738],[29.44,.974],[29.914,1.258]])
    frieze(m,y<29.44?white:trim,0,y,w+d,.234,.628,d)
  if(m.near)indexed(55,w,x=>m.box(white,x,29.082,1.188,.317,.513,.856,'b'))
}
function side(m,w,n,top=true){
  stone(m,w)
  indexed(n,w-.293,(x,i)=>{
    for(let j=0;j<(top?8:7);j++){
      const y=[3.36,6.701,10.502,14.174,17.854,21.548,25.249,28.713][j]
      const size=j===7?[1.346,1.398]:j<2?[1.624,1.952]:[1.592,2.051]
      if(m.near)window(m,x,y,...size,(11*i+3*j)%29===2,2,false)
      else m.wall(glass,x,y,.146,...size)
    }
    if(m.near)window(m,x,.023,1.373,1.643,false,2,true,.18)
  })
}
export default function build(m){
  scene(m,-44,359,()=>{
    // Set back only the upper windows behind the colonnade.
    const core=shape[-2337315].map(([x,z],i)=>[x,(i===2||i===3)?z-2.495:z])
    m.dressed(()=>m.plan(white,core,Y-4.534,Y+29.941,0x87847c,courts[-2337315]),2)
    const face=(a,b,n)=>edge(m,a,b,w=>m.at(0,Y,0,0,()=>n?side(m,w,n):main(m,w)))
    face([-147.02,-18.17],[-101.33,-17.94])
    face([-153.137,-21.687],[-146.981,-21.673],2)
    face([-101.26,-20.061],[-96.274,-20.014],2)
    face([-96.215,-20.013],[-96.145,-31.798],5)
    face([-97.535,-31.781],[-97.384,-60.529],12)
    face([-96.19,-60.482],[-96.052,-72.463],5)
    face([-96.121,-72.517],[-152.738,-72.84],22)
    face([-152.781,-72.815],[-152.868,-61.822],4)
    face([-151.654,-61.815],[-151.901,-33.887],11)
    face([-153.034,-33.862],[-153.198,-21.715],5)
    m.at(-124.571,Y,-45.417,.006,()=>{
      for(const s of sides)m.at(s*25.828,0,0,s>0?-pi/2:pi/2,()=>{
        m.box(0x48545e,0,29.45,-1.291,28.082,4.074,2.583,'b')
        indexed(18,28.082,x=>{
          m.reflect(()=>m.wall(0x597084,x,29.658,.044,1.478,3.468))
        })
        frieze(m,0xacb2ad,0,31.408,28.502,.361,.039,.353)
      })
      m.box(0x9b9388,0,30.393,13.879,34.348,1.009,8.264,'d')
      m.box(0x817c78,0,30.559,-7.614,8.761,1.321,14.171,'d')
    })
  })
}
