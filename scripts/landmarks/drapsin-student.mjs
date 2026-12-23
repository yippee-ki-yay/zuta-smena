import {sites,plot} from './drapsin-plots.mjs'
import {slabs,entry} from './petar-shop.mjs'
import {ink,pi,range,number,streetPlate,pane,ac,cornice,ledge,sides,milk} from './dusan-kit.mjs'

const site=sites.student
const rose=0xd18d7c,shadow=0xab6357,pink=0xe3a391,wash=0xe5cfaf,ivory=0xeddabd,patina=0xbda47d,iron=0x414343

// Seven round-headed ground openings on Kralja Petra, three on Jovanova.
function lunette(m,x,y,b){
  const r=1.226
  const n=m.near?13:6
  m.archFill(0x795b51,x,y,.067,r+.125,r+.11,n,y-b+.058)
  m.archFill(m.shade(0x443f39,.084),x,y,.082,r,r*.984,n,y-b)
  if(!m.near)return
  m.arch(pink,x,y,.226,r+.08,r+.06,.137,.164,n)
  m.arch(shadow,x,y,.178,r+.248,r+.229,.057,.101,n)
  m.arch(milk,x,y,.143,r-.065,r-.084,.065,.042,n,y-b)
  m.arch(milk,x,y,.173,.401,.419,.055,.019,9)
  for(let k=1;k<6;k++){
    const t=pi*k/6,c=Math.cos(t),s=Math.sin(t)
    m.rod(milk,[x+.432*c,y+.418*s,.145],[x+1.17*c,y+1.146*s,.145],.024,4)
  }
  m.wall(milk,x,y-.076,.147,2.483,.148)
  m.wall(milk,x,(b+y)/2,.148,.071,y-b)
  for(const s of sides)m.wall(milk,x+.594*s,(b+y)/2,.147,.065,y-b)
  range(17,x-1.146,x+1.146,u=>m.wall(iron,u,(y+b)/2,.209,.02,y-b))
  for(const r of [.176,.901])m.wall(iron,x,b+(y-b)*r,.219,2.451,.033)
  ledge(m,0x9e9588,x,b-.072,.041,2.711,.128,.227)
}

function portal(m,b){
  const u=0,y=2.16
  m.archFill(0x6f4c45,u,y,.125,1.463,1.313,m.near?14:7,y-b)
  m.arch(pink,u,y,.351,1.436,1.316,.214,m.near?.251:0,14)
  entry(m,u,b,2.613,y-b+.13,0x56352d,.153)
  if(!m.near)return
  m.arch(0x945849,u,y,.249,1.251,1.113,.135,.093,14)
  for(const s of sides){
    ledge(m,0xe49f88,s*1.556,(b+y)/2,.044,.252,y-b,.285)
    for(const [w,h,cy] of [[.434,.184,2.172],[.503,.121,2.338],[.379,.222,b+.184]])
      ledge(m,pink,s*1.556,cy,.102,w,h,.307)
    m.arch(0xc88371,s*1.589,2.857,.313,.24,.239,.079,.179,9,0,0,2*pi)
  }
  // Shield and paired leaf scrolls above the round stone surround.
  for(const s of sides){
    m.arch(shadow,.473*s,3.939,.258,.241,.273,.112,.132,10,0,0,1.69*pi)
    m.arch(pink,s*.379,3.921,.314,.234,.246,.064,.091,9)
  }
  ledge(m,shadow,0,3.955,.141,.671,.586,.165)
  ledge(m,pink,0,3.955,.277,.431,.41,.108)
  for(let i=-1;i<=1;i++)m.wall(shadow,.097*i,3.994,.397,.045,.193)
  m.arch(shadow,0,3.913,.404,.127,.117,.029,0,7,0,pi,2*pi)
  m.tri(pink,[0,3.551,.384],[.217,3.771,.384],[-.217,3.771,.384])
  number(m,2.069,2.118,.091,'83')
  for(const s of sides){
    ledge(m,0x233660,s*2.186,1.651,.064,.663,.446,.072)
    ink(m,s===1?'ПЕТАР ДРАПШИН':'ДОМ УЧЕНИКА',s*2.186,1.672,.159,.599,.062,0xf6eee4,{font:'narrow',lit:false})
  }
}

// A cantilevered flagstaff and double-sided cloth, with a simplified shield.
function flag(m){
  if(!m.near)return
  m.rod(0x66645a,[0,6.239,.126],[0,7.317,1.962],.039,6)
  const pt=(u,k)=>[.09+u*1.347,7.191-u*.421-k*.821+.031*Math.cos(u*10),1.787+.089*Math.sin(u*8)-.156*k]
  for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    const l=i/9,r=(i+1)/9,a=j/3,b=(j+1)/3,c=[0xb72d31,0x354b79,0xeeeae3][j]
    const q=[pt(l,b),pt(r,b),pt(r,a),pt(l,a)]
    m.face(c,...q)
    m.face(c,...q.reverse())
  }
  ledge(m,0xaf3832,.471,6.672,1.762,.245,.342,.087)
  m.wall(0xe7deba,.471,6.686,1.855,.169,.106)
  m.wall(0xe7deba,.471,6.686,1.857,.066,.244)
  m.wall(0xd6aa5e,.471,6.874,1.849,.172,.081)
}

function bay(m,x,z,y,front=true){
  for(const [i,h] of [1.647,2.121,1.879].entries()){
    const cy=y[i]
    pane(m,x,cy,1.338,h,{frame:milk,count:2,z:z+.029,top:i===1,glass:0x474d4b})
    if(!m.near)continue
    const c=i===0?pink:ivory
    if(i>0){
      ledge(m,c,x,cy+h/2+.076,z+.012,1.614,.118,.134)
      for(const s of sides)ledge(m,c,x+.755*s,cy,z+.024,.087,h+.113,.117)
    }
    for(let k=1;k<5;k++)m.wall(milk,x,cy+h*(k/5-.5),z+.091,1.27,.028)
  }
  if(!m.near||!front)return
  const t=(y[1]+y[2])/2
  m.arch(patina,x,t,z+.117,.364,.358,.079,0,13,0,0,pi*2)
  for(let i=0;i<7;i++){
    const a=2*pi*i/7
    m.archFill(0xc4a989,x+.189*Math.cos(a),t+.186*Math.sin(a),z+.091,.073,.079,6,.055)
  }
}

function facade(m,w,at,front){
  ledge(m,rose,0,1.558,.007,w,5.886,.031)
  ledge(m,0xd89d8b,0,6.143,.011,w,3.495,.038)
  ledge(m,shadow,0,2.101,.033,w,.176,.019)
  ledge(m,pink,0,2.227,.031,w,.067,.029)
  ledge(m,pink,0,4.451,.053,w,.137,.213)
  ledge(m,shadow,0,4.593,.118,w,.082,.192)
  const xs=front?[-12.079,-8.026,-4.075,0,4.075,8.026,12.079]:[-4.181,0,4.181]
  for(const x of xs){
    if(x===0&&front)portal(m,at(0))
    else lunette(m,x,2.117,Math.max(.106,at(x)+.312))
  }
  // Two projecting shoulders and the recessed central three-window strip.
  const wings=front?[-10.066,10.066]:[0],width=front?8.338:w-.313
  for(const x of wings){
    ledge(m,wash,x,13.369,.015,width,10.688,.238)
    ledge(m,pink,x,7.324,.024,width,1.196,.243)
    ledge(m,ivory,x,7.887,.039,width,.143,.276)
    ledge(m,ivory,x,15.814,.176,width,.253,.378)
    if(m.near){
      range(front?3:5,x-width/2+.462,x+width/2-.462,u=>{
        ledge(m,rose,u,6.549,.051,.456,.419,.364)
        ledge(m,pink,u,6.743,.061,.82,.192,.437)
        ledge(m,shadow,u,6.298,.037,.293,.207,.253)
        m.arch(shadow,u,5.738,.14,.197,.241,.066,0,11,0,0,2*pi)
      })
    }
  }
  const upper=front?xs:[-4.645,-1.244,1.244,4.645]
  for(const x of upper){
    const wide=!front||Math.abs(x)>5.8,z=wide?.27:.073
    bay(m,x,z,[5.691,9.459,13.403],front&&!wide)
    const y=17.162
    pane(m,x,y,1.592,1.162,{frame:milk,z:z+.042})
    m.archFill(0x625b51,x,y+.564,z+.097,.769,.18,7)
    if(m.near){
      m.arch(ivory,x,y+.573,z+.162,.776,.21,.104,.093,8)
      for(const s of sides)ledge(m,0xd9be9d,x+s*1.012,11.784,z+.021,.159,6.768,.107)
    }
  }
  ledge(m,patina,0,15.467,.012,w,.149,.416)
  ledge(m,ivory,0,15.598,.013,w,.143,.561)
  ledge(m,ivory,0,15.848,.052,w,.224,.438)
  if(m.near)range(Math.floor(w/.64),.261-w/2,w/2-.261,x=>ledge(m,patina,x,15.294,.068,.241,.223,.41))
  cornice(m,w,18.714,0xd7c0a2,.423)
  if(front){
    flag(m)
    ledge(m,ivory,0,7.622,.019,9.471,.369,.298)
    m.drum(wash,0,7.594,-1.609,2.196,.519,m.near?17:7)
    streetPlate(m,-13.376,3.717,.076,'КРАЉА ПЕТРА')
    if(m.near)for(const x of [-10.03,10.03])ac(m,x,3.914,.093,0xddd6c5)
  }else{
    streetPlate(m,w/2-.98,3.72,.076,'ГОСПОДАР ЈОВАНОВА')
    ac(m,2.893,5.69,.096)
  }
}

export default function student(m){
  const a=plot(m,site,'student',4,18.675,wash,0x76675d)
  a.face(4,(w,at)=>{
    facade(m,w,at,true)
    m.box(0xd7c6aa,0,19.374,-5.121,5.831,1.609,4.228)
    m.box(0x7d756a,0,20.214,-5.121,6.166,.192,4.563)
    m.wall(0x535b5e,0,19.476,-2.987,5.284,.943)
    if(m.near)range(7,-2.599,2.599,x=>m.wall(milk,x,19.474,-2.968,.081,.979))
  })
  a.face(5,(w,at)=>facade(m,w,at,false))
  a.back(0,4,3,3.691,5.879)
  a.back(2,4,5,3.691,5.879)
  slabs(m,site,108.544,137.223,-7.166,-8.13,-3.292,-3.246)
}
