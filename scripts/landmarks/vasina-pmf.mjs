// Studentski trg 12–16. A low screen on cylindrical supports faces the
// park. The much taller laboratories are set back behind this gallery.
// The two tunnel sections are separated by the fourth mapped light well.
import {opening} from './ground.mjs'
import {section,range,door,glassPanel,ink,ac,address,tint,iron,both,pi} from './vasina-kit.mjs'
import ground from '../../src/landmarks/pmf-ground.json' with {type:'json'}

const stone=0xd5cdbb,face=0xc7bda6,metal=0x524e45,shadow=0x746a5b,patina=0x8ea99e,slate=0x776f65,edge=0xd8d2c3
const beam=4.27,gallery=9.29,eaves=21.83
const pane=[0x41535d,0x37434b,0x42484a,0x464546,0x344246,0x5c5850]
function labs(m,w,base,bays,levels,step=3.63){
  const dx=(w-1.28)/bays,span=Math.min(1.32,dx*.746)
  for(let j=0;j<levels;j++){
    range(bays,-(bays-1)*dx*.5,(bays-1)*dx*.5,(x,i)=>{
      const [y,h]=opening(m,x,base+j*step,.032,span,2.31)
      if(h<.46)return
      m.reflect(()=>m.wall(m.shade(pane[(i*5+j*7)%pane.length],.083),x,y,.032,span,h))
      if(!m.near)return
      m.wall(0x3f403c,x,y,.012,span+.137,h+.1)
      m.wall(m.random()<.32?0xa29c88:metal,x,y-.106,.055,span,.071)
      if(h>1&&(9*i+7*j)%17===4)m.wall(m.shade(0xbaaf98),x,y+h/2-.449,.063,span-.061,.829)
      m.box(shadow,x,y-h/2-.046,.054,span+.151,.096,.178,'bd')
      if(h>=2.3&&(3*i+7*j)%26===1)ac(m,x+.08,y-1.586,.029,.808)
    })
  }
}
function band(m,x,y,z,w,n){
  m.reflect(()=>m.wall(0x38454b,x,y,z,w,1.186))
  if(m.near)range(n+1,x-w*.5,x+w*.5,u=>m.wall(metal,u,y,z+.03,.075,1.21))
  m.box(patina,x,y+.652,z+.109,w+.43,.175,.605,'b')
  if(m.near)m.box(metal,x,y+.538,z+.151,w+.37,.092,.442,'b')
}
function balconyScreen(m,x,w,glazed){
  const y=6.813,n=Math.round(w/(glazed?1.62:1.282)),dx=w/n
  m.box(0x93836e,x,beam+.14,.137,w,.283,.477,'b')
  m.box(0xbeb6a2,x,8.913,.136,w,.732,.49,'b')
  m.box(0xd2c8b7,x,9.295,.215,w,.101,.491,'b')
  for(let i=0;i<n;i++){
    const px=x-w*.5+(i+.5)*dx
    m.reflect(()=>m.wall(m.shade(glazed?0x58686b:0x364047,.177),px,y,.154,dx,glazed?3.01:3.36))
    if(!glazed)m.wall(m.shade(face,.115),px,4.89,.163,dx,.946)
    if(!m.near)continue
    m.wall(glazed?0x92887c:metal,px,6.759,.19,dx,.103)
    m.wall(metal,px,5.273,.199,dx,.109)
    if(glazed)m.wall(metal,px,8.27,.199,dx,.11)
    else if(m.random()<.19)m.wall(m.shade(0x847766,.38),px,8.033,.207,dx-.11,.757)
  }
  range(n+1,x-w*.5,x+w*.5,px=>{
    if(glazed)m.wall(metal,px,y,.228,.101,3.034)
    else m.box(m.shade(stone,.036),px,6.488,.315,.206,4.224,.483,'b')
  })
  if(m.near&&!glazed){
    for(let i=0;i<n;i++)m.wall(0xa39a88,x+(i-n/2)*dx,8.918,.385,.023,.718)
  }
}
function colonnade(m,a){
  a.side(0,11,({l,r,y,w})=>{
    m.at(l,0,0,0,()=>{
      // The glazing is behind the structural piers. End the paving and
      // the soffit at the mouths. There is daylight between the bridges.
      for(const [left,right] of [[.15,99.05],[106.954,w-.23]]){
        m.box(0x837b6d,(left+right)/2,beam+.025,-1.609,right-left,.053,3.69)
      }
      const doors=[[22.561,'16','ХЕМИЈСКИ ФАКУЛТЕТ'],[87.59,'14','ФИЗИЧКИ ФАКУЛТЕТ'],[110.36,'12','МАТЕМАТИЧКИ ФАКУЛТЕТ']]
      const z=-3.303
      for(const [left,right] of [[.691,18.74],[26.33,83.763],[91.426,98.82],[114.11,w-.555]]){
        const n=Math.ceil((right-left)/5.32),dx=(right-left)/n
        for(let j=0;j<n;j++){
          const x=left+dx*(j+.5)
          const b=y(x+l,z)
          glassPanel(m,x,b+.451,3.71,z,dx-.433,m.shade(0x2f3638,.20),metal,2.304,3)
          if(m.near){
            m.box(shadow,x,b+.336,z+.064,dx-.304,.16,.231,'b')
            m.box(tint(stone,.79),x,3.747,z+.088,dx-.367,.139,.252,'b')
          }
        }
      }
      for(const [x,number,title] of doors){
        const b=y(x+l,z)
        door(m,x,b,z,2.583,2.919,0x908776,0x222f36)
        for(const s of both)glassPanel(m,x+s*2.397,b+.089,b+2.919,z,2.087,0x29353c,metal,b+2.31,2)
        m.box(0x665e51,x,b+3.175,z+.235,7.04,.548,.6,'b')
        address(m,x+1.628,b+2.136,z+.112,number)
        ink(m,title,x,b+3.164,z+.549,6.64,.283,0xfff4da,{font:'bold',depth:.019})
        if(m.near)for(const s of both){
          m.box(0x826734,x+s*2.399,b+1.811,z+.162,.607,.444,.046,'b')
          for(let i=0;i<3;i++)m.wall(0xc8b686,x+s*2.399,b+1.866-.072*i,z+.187,.4-.068*i,.025)
          m.lit(()=>m.box(0xfad8a1,x+s*1.85,b+2.88,z+.39,.951,.062,.138))
        }
      }
      for(const [x1,x2,glass] of [[.119,15.39],[15.39,29.12],[29.12,30.697],[30.697,42.25,true],[42.25,43.78],[43.78,82.558],[82.558,92.051,true],[92.051,129.804],[129.804,w-.05,true]]){
        balconyScreen(m,(x1+x2)/2,x2-x1,glass)
      }
      if(m.near){
        // The open roof terrace and its light steel balustrade.
        for(const [x1,x2] of [[15.72,28.85],[44.127,129.43]]){
          const c=(x1+x2)*.5
          range(1+Math.ceil((x2-x1)/2),x1,x2,x=>m.box(metal,x,9.722,-.396,.04,.902,.041))
          for(const h of [9.752,10.137])m.box(metal,c,h,-.398,x2-x1,.042,.043)
        }
      }
    })
  })
}


function passage(m,a){
  // Each return sits .82 m farther back, matching pmf-ground.json.
  const d=Math.hypot(26.1,25.43)
  m.at(-58.995,a.floor,-1022.96,Math.atan2(26.1,25.43),()=>{
    for(const [start,end] of [[.014,9.44],[17.035,d-.022]]){
      const c=-(start+end)/2,len=end-start
      m.box(0x878172,0,beam+.092,c,9.414,.19,len+.104)
      for(const s of both){
        m.box(0x625e53,s*4.632,beam-.329,c,.094,.664,len)
        m.box(0x55504c,s*4.613,-.983,c,.092,2.399,len)
        if(!m.near)continue
        m.box(0x8b7860,s*4.551,beam-.33,c,.107,.116,len)
        m.box(0x5c6563,s*2.404,beam-.075,c,.09,.132,len)
        const n=Math.round(len/3.775)
        range(n,-start-1.724,-end+1.724,z=>{
          m.box(0x606161,s*2.404,beam-.126,z,.483,.149,1.863)
          m.lit(()=>m.box(0xffdfac,s*2.404,beam-.219,z,.337,.049,1.593))
          for(const i of both)m.box(0x444444,s*2.404,beam-.218,z+.746*i,.38,.065,.068)
          if(start<1&&z>-3)return
          m.box(0x615d53,s*4.611,1.352,z,.135,5.032,.073)
          m.box(0xefdec1,s*4.528,1.564,z,.057,.482,.19)
          m.wall(0xbf432e,s*4.527,1.586,z+.097,.065,.103)
        })
      }
      for(const [z,t]of [[-start,0],[-end,pi]])m.at(0,0,z,t,()=>{
        m.box(0x9f9785,0,beam+.213,.067,9.599,.415,.25,'b')
        if(m.near){
          for(const s of both){
            m.box(0x554c41,s*2.738,beam+.195,.234,1.609,.264,.078,'b')
            for(let i=0;i<7;i++){
              const x=s*2.738+(i-3)*.209
              m.face(0xf9d26d,[x-.112,beam+.072,.28],[x-.013,beam+.072,.28],[x+.136,beam+.32,.28],[x+.037,beam+.32,.28])
            }
          }
        }
      })
    }
  })
}
function upper(m,a){
  const {p,loop,holes}=a
  const [H,I,J,K]=holes
  // Two comb-shaped end wings joined by the long main spine. A high
  // clerestory follows the patinated sheet-metal coping above the labs.
  const recess=(x,d)=>{
    const w=Math.hypot(p(11)[0]-p(0)[0],p(11)[1]-p(0)[1])
    const c=(p(11)[0]-p(0)[0])/w,s=(p(11)[1]-p(0)[1])/w
    return [p(0)[0]+x*c+d*s,p(0)[1]+x*s-d*c]
  }
  const outline=[p(0),p(1),recess(15.56,17.3),recess(29.24,17.3),p(3),p(4),I[1],I[2],K[1],K[6],
    recess(129.804,.03),...loop.slice(11,23),p(27),J[3],J[0],...loop.slice(30,36),p(38)]
  m.dressed(()=>m.plan(stone,outline,a.floor+gallery,a.top,patina,[H]),9)
  function side(u,v,fn){
    const dx=v[0]-u[0],dz=v[1]-u[1],w=Math.hypot(dx,dz)
    m.at((u[0]+v[0])/2,a.floor,(u[1]+v[1])/2,Math.atan2(dz,dx),()=>fn(w))
  }
  for(let i=0;i<outline.length;i++){
    const u=outline[i],v=outline[(i+1)%outline.length]
    side(u,v,w=>{
      if(w<1.16)return
      band(m,0,21.001,.043,w,Math.ceil(w/1.664))
      const blank=[0,4,10].includes(i)
      if(!blank)labs(m,w,11.367,Math.max(2,Math.round((w-1.264)/1.843)),3)
      if(i===6){
        for(const j of [0,1,2]){
          const y=11.403+j*3.637
          m.box(0x969587,-w*.294,y,.425,7.808,3.432,.947,'b')
          glassPanel(m,-w*.294,y-1.397,y+1.488,.906,7.626,0x52676b,0x8c9f98,y+.41,6)
          m.box(patina,-w*.294,y+1.621,.471,7.941,.236,1.157,'b')
        }
      }
      if(!m.near)return
      if(blank)for(let j=0;j<7;j++)m.wall(0xb1a99b,0,10.869+j*1.557,.008,w,.022)
      for(const s of both)m.box(0xb1ab9b,(w/2-.142)*s,14.887,.076,.072,10.923,.104)
    })
  }
  // West and east side façades below the two slit windows at the top.
  for(const [i,j]of [[11,12],[12,13],[13,14],[14,15],[15,16],[16,17],[17,18],[18,19],[19,20],[20,21],[21,22],[27,28],[28,34],[34,35],[35,36],[36,37],[37,38],[38,0]]){
    a.side(i,j,({w,y})=>{
      const start=y()<-2.831?-.642:1.728
      if(i===11||i===38){
        const x=(i===11?1:-1)*1.763
        m.at(x,0,0,0,()=>labs(m,w-3.621,1.215,Math.round((w-4)/2.14),2,4.216))
      }else{
        labs(m,w,start,Math.round(w/2.25),2,4.435)
        if(start<0)labs(m,w,7.303,Math.round(w/2.25),1)
      }
    })
  }
  a.side(22,27,({w})=>{
    labs(m,w,6.96,6,1)
    if(m.near)ink(m,'СТУДЕНТСКИ ТРГ',0,5.19,.108,6.251,.358,0x453d35,{lit:false})
  })
  a.side(0,11,({l})=>m.at(l,0,0,0,()=>{
    // The rooftop mechanical rooms at the back of the set-back block.
    m.box(0xafa794,76,22.596,-26.226,64.046,1.634,11.594)
    m.box(patina,76,23.43,-26.226,65.22,.119,12.406)
    m.wall(0x3d4340,76,22.625,-20.417,61.795,1.04)
    if(m.near){
      range(34,45.248,106.753,x=>m.wall(0xb6ab93,x,22.631,-20.395,.137,1.178))
      for(const [x,z] of [[8,7],[8,27],[35,19],[37,42],[55,25],[61,25],[79,26],[92,24],[116,39],[133,25]]){
        const base=x>=45&&x<108?23.537:eaves
        m.box(0x7f7c73,x,base+.242,-z,1.779,.528,1.553)
        m.box(0x4f504b,x,base+.812,-z,1.302,.827,1.06)
        m.box(0x898980,x,base+1.173,-z,1.555,.154,1.252)
      }
    }
  }))
}
export default function build(m){
  section(m,'pmf',plot=>{
    const a=plot(-16766243,{ref:7,end:8,h:eaves,c:stone,manual:true})
    for(const [q,...holes]of ground)m.dressed(()=>m.plan(q.length===8?face:0xa79e8a,q,a.floor+a.b,a.floor+beam,shadow,holes),2)
    m.dressed(()=>m.plan(stone,a.loop,a.floor+beam,a.floor+gallery,slate,a.holes),9)
    colonnade(m,a)
    passage(m,a)
    upper(m,a)
  })
}
