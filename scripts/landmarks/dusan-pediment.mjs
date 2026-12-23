import {sites} from './dusan-plots.mjs'
import {house,ink,milk,range,sides,ledge,cornice,pane,number,display,stock,hip} from './dusan-kit.mjs'
const site=sites.planet
const brick=0x9b654b, lead=0x675b50, blue=0x3a7b91

function crackedRender(m,w,y){
  if(!m.near)return
  for(let i=0;i<61;i++){
    const x=(m.random()-.5)*(w-.291),h=m.random()*(y-.58)+.15,s=.056+.166*m.random()
    m.tri(i%3?0x857868:0xbdb7a7,[x-s,h,.033],[x+s*.358,h-s,.033],[x+s*.66,h+.263,.033])
  }
}

// The two older party walls narrow abruptly before the one-storey shop arcade.
function tenement(m){
  const a=house(m,site,'pet',3,10.668,0xaaa293,0x827668,9)
  a.face(3,(w,at)=>{
    cornice(m,w,10.668,0xaaa08e)
    ledge(m,0x817969,0,1.638,.014,w,3.898,.078)
    ledge(m,0x998c78,0,3.591,.019,w,.205,.254)
    crackedRender(m,w,10.471)
    if(m.near)for(let k=0;k<9;k++)m.wall(0x625d52,0,.176+k*.364,.123,w,.047)
    range(5,-5.679,5.679,(x,i)=>{
      for(let j=0;j<2;j++){
        const y=5.293+j*3.26
        pane(m,x,y,1.672,2.427,{frame:i===3&&j===1?milk:0x837465,glass:0x535655,
          top:true,count:2,blind:i===2?.433:0,blindColor:0xb3a795})
        ledge(m,0xa59981,x,y+1.272,.111,1.94,.129,.158)
      }
      if(i===2||i===3)return
      pane(m,x,1.708,1.595,2.632,{z:.133,frame:lead,glass:0x34322b,blind:.929,blindColor:0x827c6d})
    })
    if(m.near){
      for(const s of sides){
        m.box(0x766c5d,s*6.853,4.962,.186,.112,9.929,.127,'b')
        ledge(m,0x81796b,1.459+s*1.614,1.482,.084,.242,3.251,.267)
      }
      range(4,.255,2.656,(x,i)=>m.wall(i<2?0x45372e:0x4b3c32,x,1.607,.306,.786,3.199))
    }
    display(m,1.481,at(1.481),.124,2.837,3.116,{frame:0x483830,bays:2,door:1,paneColor:0x3a3731})
    number(m,3.394,2.717,.161,'57')
    ledge(m,0x554739,1.462,3.417,.133,3.731,.122,.677)
  })
  a.face(2,w=>{
    ledge(m,brick,0,7.292,0,w,6.255,.029)
    if(m.near)for(let j=0;j<19;j++)m.wall(0xa3755d,0,4.296+j*.323,.042,w,.031)
    m.wall(0xb3957e,2.879,7.16,.054,8.815,5.655)
    pane(m,-7.107,8.488,1.062,1.878,{top:true,z:.071,frame:lead})
  })
  a.back(1,2,4,3.268,5.294)
  hip(m,a.plan,a.base+10.657,1.967,0,0x835546)
  const b=house(m,site,'nine',3,4.166,0xc0b6a5,brick,9)
  b.face(3,(w,at)=>{
    cornice(m,w,4.166,0xb3a58f,.23)
    crackedRender(m,w,3.93)
    ledge(m,0x847967,0,.286,.02,w,.867,.134)
    pane(m,1.003,2.102,1.409,1.984,{frame:lead,blind:.397,blindColor:0x8c7660})
    ledge(m,0xc4b9a4,1.003,3.269,.045,1.972,.211,.172)
    display(m,-1.004,at(-1.004),.053,1.562,2.909,{bays:1,door:0,frame:lead,light:0})
    number(m,-2.124,2.626,.093,'59')
    ledge(m,0xb4a694,-1.004,3.097,.043,1.94,.192,.224)
  })
  hip(m,b.plan,b.base+4.153,1.396,0)
}

function awning(m,x,w){
  const l=x-w/2,r=x+w/2,red=0x962d2f
  const pt=(u,a)=>[u,3.376-.422*(1-Math.cos(a)),.078+1.128*Math.sin(a)]
  for(let i=0;i<6;i++){
    const k=Math.PI/12
    const q=[pt(l,i*k),pt(r,i*k),pt(r,(i+1)*k),pt(l,(i+1)*k)]
    m.face(i<2?0xc8443d:red,...q.reverse())
    if(m.near)m.face(red,...q.reverse())
  }
  m.box(red,x,2.815,1.183,w,.336,.081,'b')
  ink(m,'ČIKO',x,2.806,1.236,w-.361,.207,0xffecd0,{space:.111})
  if(m.near)for(const s of sides)m.rod(lead,[x+s*w*.471,2.367,.314],[x+s*w*.471,2.954,1.184],.025,5)
}

function arcade(m){
  const a=house(m,site,'red',3,3.785,0xb16550,0x805248)
  a.face(3,w=>{
    ledge(m,0x974739,0,3.653,.018,w,.458,.179)
    ledge(m,0x774337,0,3.904,.017,w,.089,.227)
    m.archFill(0xb16954,0,3.742,.238,3.075,.88,14)
    m.arch(0x854438,0,3.794,.299,3.038,.868,.077,.221,15)
    ink(m,'59А',0,4.109,.315,1.001,.323,0x633930,{lit:false})
    display(m,-5.869,.119,.051,4.149,2.823,{bays:3,door:1,frame:0x85533d,
      art:stock(m,[0xe4b06e,0x956948,0xdab580,0xb85c41],8,2,.36,0x9f6c3b,'bread'),light:0xffb071})
    awning(m,-5.878,4.862)
    display(m,-.359,.137,.066,5.739,2.834,{bays:4,door:1,frame:0x493835,paneColor:0x4a3e3c,
      art:stock(m,[0x917658,0xba6335,0xb1a36c],15,2,.41,0x9e7942,'bar'),light:0xffc089})
    ledge(m,0x4d3631,-.367,3.102,.119,5.788,.441,.311)
    ink(m,'BAR 24/7',-.376,3.116,.45,3.551,.289,0xe6bc80,{font:'narrow',space:.112})
    display(m,5.499,.097,.067,5.358,2.928,{bays:4,door:1,frame:blue,paneColor:0x355264,light:0xffd5a3})
    ledge(m,0x23566b,5.553,3.201,.021,5.703,.463,.224)
    ink(m,'NISSE',5.551,3.204,.272,2.784,.322,0xebe9dd,{font:'book',space:.234})
    for(const x of [2.752,8.241])ledge(m,blue,x,1.633,.012,.243,3.522,.333)
    if(m.near){
      for(const u of [4.523,6.376,7.256]){
        const color=u>6.5?0x8da6ac:u<5?0xcb9976:0xe8e1cc
        const p=(w,y)=>[u+w,y,.441]
        m.face(color,p(-.189,1.453),p(.189,1.453),p(.258,1.943),p(-.258,1.943))
        for(const s of sides){
          const sleeve=[p(.224*s,1.962),p(.44*s,1.642),p(.316*s,1.501),p(.178*s,1.668)]
          m.face(color,...(s<0?sleeve:sleeve.reverse()))
        }
        m.face(color,p(-.395,.668),p(.395,.668),p(.189,1.463),p(-.189,1.463))
        m.wall(0x615443,u,1.44,.472,.398,.059)
        m.wall(0xabaa99,u,2.016,.473,.14,.178)
        m.rod(0xc5b6a2,[u,2.167,.457],[u,2.447,.457],.074,6,.113)
      }
    }
  })
  a.face(2,w=>{
    ledge(m,blue,0,1.776,.014,w,3.711,.066)
    for(let j=-2;j<=2;j++)pane(m,j*1.808,1.711,1.43,2.398,{z:.096,top:true,count:2,frame:blue,glass:0x334c57})
  })
  hip(m,a.plan,a.base+3.769,1.522,3,0x875541)
}
export function oldRow(m){
  tenement(m)
  arcade(m)
}
