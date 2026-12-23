// Right-hand pavement through the handoff. The junction is seen broadside
// at arm's length from the passenger window. Give the address plates and the
// lower sash divisions the same attention as the skyline.
import {house,local,ac,doors,fan,sash,plinth,cornice,bands,grille,plaque,pier,masonry,range,course,dormer,roof,drain,hotelLamp,label,tint,iron,gold,ivory,sides,apartment,disc,baguette,rail} from './skadarlija-kit.mjs'
const center=[278.31,-901.16]

function brickSill(m,x,y,width,col){
  course(m,tint(col,.81),x,y-.046,.087,width,.109,.269)
  if(m.near)range(Math.ceil(width/.221),x-width*.5+.101,x+width*.5-.101,u=>{
    m.box(tint(col,.824),u,y-.23,.125,.092,.287,.131,'bt')
    m.wall(col,u,y-.21,.202,.098,.233)
  })
}
function cellar(m,x,y,w=.871,c=iron){
  m.wall(c,x,y,.044,w,.437)
  grille(m,0x9c9082,x,y,.058,w,.424)
}
function gilt(m,x,y,z,text,w=.477,c=gold){
  if(!m.near)return
  m.box(c,x,y,z+.039,w,.304,.074,'b')
  label(m,iron,text,x,y+.019,z+.098,w*.809/text.length,.11)
  for(let n=0;n<3;n++)m.wall(0x60482a,x,y-.038-n*.032,z+.096,w*(.712-.14*n),.013)
}
function leanto(m,x,y,z,w,depth,c=0x372d2a){
  if(!m.near)return
  const a=x-w/2,b=x+w/2
  m.face(c,[a,y,z],[b,y,z],[b,y-.266,z+depth],[a,y-.266,z+depth])
  m.box(tint(c,.73),x,y-.338,z+depth,w,.155,.072,'t')
  for(const d of sides)m.rod(iron,[x+d*.41*w,y+.36,z],[x+d*.41*w,y-.24,z+depth],.021,4)
}
function corbel(m,x,y,z,col=ivory){
  if(!m.near)return
  for(const [dy,d,h,w]of [[.082,.679,.165,.288],[.228,.524,.143,.201],[.382,.337,.174,.158],[.544,.248,.188,.123]])
    course(m,tint(col,1-.36*dy),x,y-dy,z,w,h,d)
  disc(m,tint(col,.633),x,y-.325,z+.363,.078,7)
}
function flourish(m,x,y,w,c=0x795847){
  if(!m.near)return
  const a=i=>[x+w*(i/9-.5),y+.118*Math.sin(i*1.9)+.13*m.random(),.059]
  let prev=a(0)
  for(let i=1;i<=9;i++){
    const curr=a(i);baguette(m,c,prev,curr,.027);prev=curr
  }
}
function corner(m,g){
  const face=0xbdbcb0,trim=0xede9da,top=5.62
  const a=house(m,g,'J52',[-1,0],top,face)
  function wall(p,side){
    const {w,y}=p
    plinth(p,1.04,0x847862)
    bands(p,1.12,top-.654,face,.459)
    cornice(p,top,trim,true)
    for(const d of sides){
      pier(m,d*(w*.5-.253),1.002,top-.43,.016,.337,trim)
      drain(m,d*(w*.5-.569),-.641,top+.04,.193,.053,0x817f79)
    }
    const xs=side?[-6.524,-3.08,.039,3.074,6.24]:[-4.295,-1.431,1.431,4.295]
    for(const [i,x]of xs.entries()){
      if(side&&i===1){
        doors(m,x,y(x),.106,1.441,3.295,0x3e504e)
        plaque(m,x+1.127,2.293,.077,'52')
        leanto(m,x,3.94,.178,2.256,1.548,0x496150)
        hotelLamp(m,x-1.148,2.379,.108)
      }else{
        sash(m,x,2.842,1.167,2.357,{frame:0xf5f1e6,trim,n:2,crown:(i%2===1)?2:1,bars:1})
        course(m,0x989386,x,1.343,.034,1.593,.343,.059)
        m.wall(0xddd6c7,x,1.363,.114,1.385,.216)
        if(i%2===0)cellar(m,x,.686)
      }
    }
    if(side)plaque(m,4.626,4.104,.229,'ГОСПОДАР ЈЕВРЕМОВА',.193)
    else plaque(m,-5.554,3.982,.239,'ФРАНЦУСКА',.186)
  }
  a.face(p=>{
    wall(p,false)
    roof(m,p.w,top,4.91,1.314,0xa2563b,face)
  })
  a.facet(4,5,p=>{
    wall(p,true)
    m.at(-1.917,0,0,0,()=>roof(m,12.92,top,5.36,1.541,0xa4583e,face))
  })
  a.back(2,3,1,4,2.82,3.5)
  a.back(1,2,1,2,2.74,3.5)
}
function sixteen(m,g){
  const face=0xe7e4da,upper=0xefece6,blue=0x8caac6,frame=0x586573
  const house16=house(m,g,'F16',[-1,0],12.685,face)
  house16.face(p=>{
    const {w,top,y}=p
    masonry(p,blue,4.732,.802,.422)
    plinth(p,.854,0x898379)
    const bays=[-6.3,-3.835,-1.367,1.391,3.867,6.28]
    for(const [i,x]of bays.entries()){
      const color=i===0||i===5?tint(upper,.94):upper
      if(i===5){
        const b=y(x,.15)
        doors(m,x,b,.015,1.577,3.825-b,frame,true)
        m.arch(0x627a96,x,3.031,.185,.847,.849,.228,.132,15,3.051-b)
        for(const [k,ang]of [0,.92,1.57,2.18,Math.PI].entries()){
          const dx=Math.cos(ang)*1.118,h=Math.sin(ang)*1.118
          m.box(k===2?0x657993:0x819aba,x+dx,3.011+h,.128,.199,k===2?.365:.187,.171,'b')
        }
        plaque(m,x-1.527,2.537,.131,'16')
        gilt(m,x-1.491,1.967,.062,'MERAXIS',.73)
        hotelLamp(m,x+1.217,2.378,.087,.118)
      }else{
        sash(m,x,2.592,1.457,2.45,{n:2,frame:0xdddccf,trim:frame,bars:3,z:.083})
        brickSill(m,x,1.286,1.914,blue)
        grille(m,0x4f6378,x,2.164,.265,1.419,1.646,11)
        if(i===1||i===4)cellar(m,x,.551)
      }
      for(let row=0;row<2;row++){
        const at=6.446+row*3.712
        sash(m,x,at,1.387,2.277,{frame:ivory,trim:color,z:.052,bars:i%2===0?2:1,blind:row===1&&i===3})
        if(m.near&&row===0)for(const d of sides){
          m.wall(0xb5b1a3,x+d*.387,8.27,.054,.647,.66)
          m.box(upper,x+d*.387,8.27,.088,.556,.576,.063,'b')
        }
      }
      if(m.near&&i<5)pier(m,(x+bays[i+1])*.5,4.695,top-.54,.019,.287,upper)
    }
    for(const x of [-5.04,2.637])ac(m,x,3.479,.223,.806)
    ac(m,7.26,5.22,.181,.682)
    for(const d of sides)drain(m,d*(w*.5-.154),-.66,top+.021,.165,.077,frame)
    cornice(p,4.687,tint(blue,.927))
    cornice(p,top,tint(face,1.096),true)
    roof(m,w,top,8.57,3.76,0xa15536,0xa18670)
    for(const x of [-5.77,-2.887,0,2.887,5.77])dormer(m,x,top+.639,-.625,1.147,1.037)
  })
  house16.back(5,6,3,2,2.49,3.732)
  house16.back(3,4,3,3,2.547,3.673)
  house16.back(1,2,3,2,2.55,3.686)
}
function fourteen(m,g){
  const a=house(m,g,'F14',[-1,0],19.061,0xd8d3c5,0x806758)
  a.face(p=>{
    const {w,top,y}=p
    masonry(p,0xa49d8e,4.43,.6,.43)
    plinth(p,.659,0x6c594e)
    for(const x of [-3.044,-.764,1.536])sash(m,x,2.499,1.266,2.357,{n:2,trim:0x958a78,bars:2})
    doors(m,3.693,y(3.693),.025,1.487,3.54,0x583c31)
    plaque(m,2.614,2.249,.069,'14')
    gilt(m,2.64,1.81,.089,'IFTA')
    ac(m,-1.907,3.382,.208,.665)
    ac(m,.366,3.11,.143,.633)
    for(const x of [-2.692,0,2.692])corbel(m,x,4.512,.045)
    const cream=0xe1ddcd
    m.box(cream,-.33,10.592,.472,6.8,12.018,.929,'bd')
    for(let d=0;d<3;d++){
      const base=4.611+4.012*d
      for(const x of [-2.648,-.298,2.042])sash(m,x,base+1.906,1.439,2.287,{trim:0xefece0,n:2,bars:3,z:.976})
      course(m,0xbcb69f,-.325,base+.052,.065,7.116,.251,1.035)
      if(m.near)for(const s of sides){
        m.at(-.33+s*3.408,base,.484,-s*Math.PI/2,()=>apartment(m,0,1.914,.018,.575,2.12,1,ivory,0,true))
      }
      if(m.near)for(const x of [-2.682,-.31,2.031]){
        m.wall(0xb3ac9c,x,base+3.515,.981,1.529,.457)
        m.wall(0xe0dccb,x,base+3.515,.993,1.436,.385)
      }
    }
    if(m.near){
      for(const d of sides){
        drain(m,d*(w*.5-.176),-.23,top,.164,.076)
        aperture(m,d*(w*.5-.711),top-3.281)
      }
      flourish(m,-3.18,1.012,2.262,0xa54339)
      flourish(m,.04,1.149,1.816,0x497977)
    }
    course(m,0xc9c6bb,-.33,16.62,.116,7.061,.212,1.123)
    for(const x of [-2.681,-.324,2.027])apartment(m,x,17.775,.009,1.491,1.439,2,ivory,1)
    cornice(p,top)
    roof(m,w,top,8.5,2.536)
  })
  a.back(1,2,5,3,2.578,3.779)
}
function aperture(m,x,y){
  for(let j=0;j<3;j++)apartment(m,x,y-j*4.004,.013,.635,.962,1,ivory,0,true)
}

// The projecting shop roundel is legible from either direction on Francuska.
function roundel(m,x,y,z){
  if(!m.near)return
  course(m,iron,x,y+.389,z,.065,.072,.914)
  for(const d of sides)m.at(x+d*.043,y,z+.551,d*Math.PI/2,()=>{
    disc(m,iron,0,0,0,.393,19)
    disc(m,gold,0,0,.011,.368,19)
    disc(m,0x181e21,0,0,.025,.35,19)
    label(m,ivory,'RAKIJA',0,-.013,.049,.083)
    label(m,gold,'STORE',0,-.129,.049,.066)
    for(const s of sides){
      disc(m,gold,s*.042,.148,.05,.057,7)
      baguette(m,gold,[0,.177,.051],[s*.067,.264,.051],.012)
    }
  })
}
function bottles(m,x,z){
  if(!m.near)return
  for(let j=0;j<3;j++){
    const y=1.458+j*.392
    m.wall(0x815633,x,y-.038,z,.982,.065)
    m.lit(()=>m.wall(0xffce8a,x,y-.087,z,.863,.017))
    range(6,x-.386,x+.386,(u,i)=>{
      const h=.159+.059*m.random(),c=[0x61351e,0x806238,0x476653,0xbb7932][(i+j)%4]
      m.wall(c,u,y+h*.5,z+.013,.116,h)
      m.wall(c,u,y+h+.043,z+.014,.049,.098)
      m.wall(0xe0caa4,u,y+.089,z+.036,.105,.065)
      m.wall(0xa05d37,u,y+.093,z+.048,.054,.035)
      m.wall(gold,u,y+h+.092,z+.019,.056,.023)
    })
  }
}
function manor(m,g,name,atStore){
  const columns=atStore?5:7
  const c=0xe6e3db,ground=0xd5d2c9,h=atStore?9.634:9.542
  const block=house(m,g,name,[-1,0],h,c)
  block.face(p=>{
    const {w,y,top}=p
    const base=4.634,step=w/columns
    plinth(p,.857,0x887e70)
    masonry(p,ground,base,.934,.444)
    range(columns,-w*.5+step*.5,w*.5-step*.5,(x,i)=>{
      const entry=atStore?i===2:i===3
      const main=atStore&&i===0
      if(entry){
        doors(m,x,y(x),.023,1.916,4.076-y(x),0x48362a,true)
        course(m,ivory,x,base-.129,.035,step+.972,.23,1.421)
        rail(m,x,base,.128+1.302,step+.897,iron,1.019)
        for(const s of sides){
          corbel(m,x+s*1.521,base-.234,.097,0x60584b)
          hotelLamp(m,x+s*1.318,2.616,.072,.156)
          m.at(x+s*(step+.891)*.5,0,.766,-s*Math.PI/2,()=>rail(m,0,base,0,1.332,iron,1.016))
        }
        plaque(m,x+1.232,2.084,.206,atStore?'12':'10')
        course(m,0xb9ab94,x,base+.047,.017,step+.976,.054,1.428)
      }else{
        fan(m,x,1.296,1.163,2.675,true,.065,0x323334,0x283b44)
        brickSill(m,x,1.302,1.527,c)
        if(i%2===1)cellar(m,x,.512,.688)
        if(main){
          roundel(m,x-1.013,2.923,.107)
          bottles(m,x,.221)
        }
        if(!atStore&&i>3){
          m.archFill(0x875e41,x,3.389,.139,.518,.527,9,.716)
          if(m.near)for(let j=0;j<9;j++)m.wall(0x69462d,x,2.731+j*.077,.161,1.026,.021)
        }
        if(atStore&&i===3&&m.near){
          course(m,iron,x,3.331,.131,1.107,.29,.081)
          label(m,ivory,'DI LINE',x,3.263,.244,.121,.104,1.206)
        }
      }
      const cy=entry?6.244:6.762
      sash(m,x,cy,entry?1.698:1.297,entry?3.121:2.365,{n:2,trim:0xeeede6,frame:0x323334,crown:1})
      if(!entry)brickSill(m,x,5.522,1.794,c)
      if(m.near&&i<columns-1){
        const q=x+step/2
        const tinting=m.shade(0xc5c2b9,.035)
        m.dressed(()=>m.wall(tinting,q,6.934,.028,step*.265,3.306),9)
      }
      if(m.near&&atStore&&i===3){
        m.wall(0x101a26,x,6.674,.266,1.137,.589)
        label(m,ivory,'DI LINE',x,6.61,.282,.124,.126)
      }
    })
    for(const s of sides)drain(m,s*(w*.5-.159),-.743,top,.144,.079)
    cornice(p,base,tint(c,.935))
    cornice(p,top,c,true)
    roof(m,w,top,12.531,3.842,0x944e35)
  })
  block.back(1,2,2,3,2.521,3.949)
  if(atStore)block.back(3,4,2,2,2.63,4.23)
}
function zone(m,g){
  if(!m.near)return
  const u=-9.864,v=3.093
  m.at(u,g(u,v),v,Math.PI/2,()=>{
    m.rod(0x838786,[0,-.172,0],[0,2.958,0],.041,7)
    m.box(0xabaeaa,0,2.774,.07,.731,1.085,.085,'td')
    m.wall(iron,0,2.774,.129,.713,1.072)
    m.wall(0xf0f2ef,0,2.774,.146,.691,1.051)
    label(m,iron,'ЗОНА',0,3.121,.156,.107,.163,1.114)
    label(m,iron,'ШКОЛЕ',0,2.969,.156,.1,.161,1.113)
    m.wall(iron,0,2.611,.145,.574,.567)
    m.wall(0xfad334,0,2.611,.16,.54,.531)
    for(const d of [0,1]){
      const x=d?.114:-.091,y=d?2.469:2.419,h=d?.209:.257,z=.174
      disc(m,iron,x-h*.29,y+h,z,h*.141,9)
      const hip=[x,y+h*.413,z],arm=[x-h*.121,y+h*.768,z]
      baguette(m,iron,hip,arm,.036)
      for(const s of sides){
        baguette(m,iron,hip,[x+s*h*.396,y-.003,z],.02)
        baguette(m,iron,arm,[x+s*h*.489,y+h*.621,z],.018)
      }
    }
  })
}
export default function keyStop(m){
  local(m,center,g=>{
    corner(m,g)
    sixteen(m,g)
    fourteen(m,g)
    manor(m,g,'F12',true)
    manor(m,g,'F10',false)
    zone(m,g)
  })
}
