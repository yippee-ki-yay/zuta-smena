import {sites,plot} from './petar-plots.mjs'
import {ink,range,number,cornice,ledge,stock,metal,pane,hip,streetPlate,windowGlass,ac,sides,pi} from './dusan-kit.mjs'
import {slabs,stripe,entry,display} from './petar-shop.mjs'
const site=sites.museum
const render=0xb89b7d,stone=0xc8b295,rim=0xd4bfa1,shade=0x927c68,base=0xa99781,iron=0x333432
const oak=0x583b2d,white=0xe7e2d8

function archWindow(m,x,y,z,r,h,frame=white,bars=false){
  m.archFill(shade,x,y,z,r+.12,r+.12,9,h+.11)
  windowGlass(m,()=>m.archFill(m.shade(0x47515a,.08),x,y,z+.022,r,r,9,h))
  if(!m.near)return
  m.arch(frame,x,y,z+.084,r-.055,r-.055,.055,0,9)
  m.arch(stone,x,y,z+.147,r+.042,r+.042,.104,.112,11,h)
  m.wall(frame,x,y-.045,z+.093,2*r,.082)
  for(const s of sides){
    m.wall(frame,x+r*.344*s,y-h/2,z+.087,.051,h)
    m.wall(frame,x+r*.942*s,y-h/2,z+.087,.072,h)
  }
  ledge(m,rim,x,y-h-.074,z+.011,r*2+.38,.178,.226)
  if(bars)for(let k=-4;k<=4;k++){
    const radius=.201*k
    const t=Math.sqrt(1-radius*radius)*r
    m.wall(iron,x+radius*r,y+(t-h)/2,z+.188,.032,h+t)
  }
}

function portal(m){
  m.archFill(0x5c5247,0,3.26,.072,2.652,2.4,17,3.52)
  m.archFill(0x373332,0,3.246,.079,2.341,2.111,16,3.52)
  if(!m.near)return
  for(const [i,r] of [2.317,2.489,2.698].entries())m.arch(i===1?shade:stone,0,3.24,.236+i*.05,r,r-.25,.113,.152,20)
  for(const s of sides){
    const x=.861*s
    m.archFill(0x494a47,x,3.229,.112,.741,.816,11)
    m.arch(shade,x,3.198,.228,.744,.819,.141,.102,12)
    m.arch(stone,x,3.198,.273,.927,1.012,.081,.089,12)
    for(const k of [1.892,2.262]){
      m.drum(k<2?0x85725f:stone,k*s,1.428,.302,.169,3.195,9)
      for(const [y,r,h] of [[.196,.217,.297],[.453,.193,.162],[2.963,.211,.115],[3.13,.251,.234],[3.262,.295,.071]])m.drum(stone,k*s,y,.308,r,h,8)
    }
  }
  m.archFill(shade,0,4.527,.149,.294,.294,10,.136)
  m.arch(rim,0,4.49,.207,.31,.317,.067,.081,10,0,0,pi*2)
  ledge(m,oak,0,1.524,.082,3.36,3.27,.087)
  for(const x of [-1.291,-.401,.401,1.291]){
    for(const [y,h] of [[.544,.716],[1.955,1.771]]){
      m.wall(0x85604a,x,y,.182,.716,h)
      m.wall(h>1?0x433931:0x613c2a,x,y,.209,.611,h-.113)
    }
  }
  for(const s of sides){
    ledge(m,0xaf8751,s*.11,1.372,.199,.046,.541,.071)
    for(let k=0;k<8;k++)m.wall(0x916e47,s*1.685,.224+k*.388,.211,.067,.07)
    const x=s*1.291
    m.box(0xb9b7a7,x,1.947,.229,.664,.847,.066,'b')
    m.wall(0x686d65,x,1.952,.277,.606,.014)
    ink(m,s<0?'JEVREJSKA OPŠTINA':'SAVEZ JEVREJSKIH',x,2.146,.278,.593,.041,iron,{font:'narrow',lit:false})
    ink(m,s<0?'JEWISH COMMUNITY':'OPŠTINA SRBIJE',x,2.061,.278,.569,.038,iron,{font:'narrow',lit:false})
    ink(m,s<0?'ISTORIJSKI MUZEJ':'BEOGRAD',x,1.787,.278,.559,.046,iron,{font:'narrow',lit:false})
  }
  ledge(m,0x8a8176,0,.011,.147,3.627,.19,.501)
  number(m,-2.912,2.385,.189,'71')
}

function terrace(m,x,w,z){
  ledge(m,stone,x,6.735,z,w,.434,1.276)
  if(!m.near)return
  ledge(m,shade,x,6.458,z,w-.213,.141,1.227)
  ledge(m,rim,x,7.779,z,w,.135,1.244)
  ledge(m,stone,x,7.624,z+.983,w-.113,.133,.239)
  const u=w/2-.198
  for(const s of sides){
    for(const k of [u,u-.524]){
      m.box(base,x+s*k,6.091,z+.435,.364,.679,.887,'b')
      m.box(shade,x+s*k,5.751,z+.293,.319,.245,.626,'b')
      m.box(stone,x+s*k,6.328,z+.578,.478,.232,1.201,'b')
    }
    for(const k of [.178,.558,1.024])m.box(stone,x+s*u,7.313,z+k,.338,.758,.339,'td')
  }
  range(Math.ceil(w/.299)-2,x-u+.372,x+u-.372,v=>{
    m.drum(m.shade(rim,.047),v,7.17,z+1.084,.11,.431,5,.058)
    m.drum(stone,v,7.446,z+1.084,.058,.23,5,.093)
  })
}

function highBay(m,x,z,index){
  const frame=[.036,.701,0,.152,.48][index%5]
  const bottom=6.89,top=16.883
  m.wall(shade,x,(bottom+top)*.5,z+.021,1.743,top-bottom)
  for(const [i,y] of [8.335,12.11,15.949].entries()){
    pane(m,x,y,1.536,i===0?2.64:1.947,{top:true,z:z+.039,sill:false,blind:i===2?0:(i+index)%3===1?frame:0,blindColor:0xbdb39d})
    if(i===0)continue
    const b=y-1.74
    ledge(m,base,x,b,z+.032,1.54,1.392,.173)
    if(m.near){
      m.wall(shade,x,b,z+.223,1.289,1.066)
      m.wall(0xb6987b,x,b,z+.237,1.173,.904)
      m.archFill(0x806c5d,x,b,z+.259,.19,.16,6,.116)
      m.archFill(stone,x,b,z+.273,.125,.118,6,.08)
      ledge(m,stone,x,b-.593,z+.156,1.579,.12,.137)
      ledge(m,rim,x,b+.662,z+.136,1.587,.116,.212)
    }
  }
  m.archFill(0x414c58,x,16.935,z+.093,.717,.686,m.near?10:5)
  m.arch(rim,x,16.934,z+.173,.692,.708,.091,0,9)
  if(!m.near)return
  for(const [i,r] of [.844,1.014,1.218].entries()){
    m.arch([base,rim,shade][i],x,16.921,z+.236+.026*i,r,r,.144,i===1?.147:0,13)
  }
  for(const s of sides){
    const u=x+.951*s
    m.drum(0xba9f81,u,12.021,z+.239,.133,9.744,7)
    for(const y of [7.109,9.637,12.396,15.524,16.799])m.drum(shade,u,y,z+.239,.147,.072,7)
    m.box(rim,u,16.955,z+.262,.32,.199,.282)
  }
}

function museum(m){
  const a=plot(m,site,'museum',2,21.953,render,0x777b79)
  a.face(2,(w,at)=>{
    ledge(m,base,0,2.573,0,w,7.631,.037)
    if(m.near){
      for(let i=0;i<13;i++){
        const y=5.967-i*.516
        m.wall(0x685c50,0,y,.051,w,.021)
        for(let k=-6;k<=6;k++){
          const x=(k+i%2*.5)*2.314
          m.wall(0x706154,x,y-.259,.051,.023,.515)
        }
      }
    }
    for(const x of [-13.327,-8.687,-4.418,4.418,8.687,13.327]){
      archWindow(m,x,4.754,.073,.842,1.62)
      if(x<12)archWindow(m,x,1.431,.073,.838,Math.max(.336,1.431-at(x)-.158),white,true)
    }
    const deck=at(13.12)
    entry(m,13.12,deck,1.779,2.681,oak,.097)
    ledge(m,stone,13.12,deck+2.828,.073,2.152,.188,.406)
    if(m.near)for(let i=-1;i<=1;i++)m.arch(shade,13.12+i*.622,deck+2.983,.331,.224,.246,.092,.18,8)
    number(m,11.983,deck+2.237,.088,'71a')
    portal(m)
    ledge(m,shade,0,6.347,.022,w,.232,.221)
    ledge(m,stone,0,6.619,.094,w,.34,.232)
    ledge(m,rim,0,6.85,.147,w,.118,.267)
    for(const [i,x] of [-8.687,0,8.687].entries()){
      ledge(m,stone,x,13.995,.008,i===1?6.493:3.697,14.012,.221)
      terrace(m,x,i===1?5.952:4.123,.126)
    }
    for(const [i,x] of [-13.327,-8.687,-4.296,-1.396,1.396,4.296,8.687,13.327].entries()){
      const j=Math.abs(x),z=j<2||j>7&&j<10?.229:0
      highBay(m,x,z,i)
    }
    ledge(m,shade,0,18.671,0,w,.152,.436)
    ledge(m,stone,0,18.852,0,w,.184,.592)
    for(const [x,count] of [[0,8],[-8.687,3],[8.687,3],[-13.327,2],[13.327,2]]){
      const z=count===2?0:.237
      if(z)ledge(m,stone,x,20.395,.001,count===3?3.701:9.878,2.923,.229)
      for(let j=0;j<count;j++){
        const u=x+1.143*(j-(count-1)/2)
        m.archFill(m.shade(0x514942,.132),u,20.175,z+.015,.413,.507,6,.819)
        if(m.near)m.arch(rim,u,20.175,z+.119,.423,.516,.096,.099,8,.813)
      }
    }
    cornice(m,w,21.953,stone,.489)
    m.archFill(stone,0,21.572,.464,5.916,1.714,m.near?21:9)
    m.arch(shade,0,21.572,.497,5.889,1.683,.176,.554,m.near?21:9)
    if(m.near){
      ink(m,'Д О М',0,22.817,.531,1.723,.273,iron,{font:'serif',lit:false})
      ink(m,'ЦРКВЕНО ШКОЛСКЕ',0,22.461,.531,5.386,.281,iron,{font:'serif',lit:false})
      ink(m,'ЈЕВРЕЈСКЕ ОПШТИНЕ',0,22.048,.531,5.763,.291,iron,{font:'serif',lit:false})
      ac(m,6.461,1.478,.136,0xc5bdb2)
    }
    for(const x of [-8.687,8.687]){
      m.ball(0x808889,x,21.948,-1.428,1.739,1.157,1.719,m.near?12:7,m.near?6:4)
      ledge(m,stone,x,21.813,.235,3.789,.454,.346)
    }
  })
  a.back(0,5,9,3.733,4.108)
}

function fig(m){
  const a=plot(m,site,'smokvica',2,7.531,0xd5cbb3,0x88604c)
  hip(m,a.plan,a.base+7.531,2.621)
  const lime=0x93ad39,dark=0x4c5340
  a.face(2,(w,at)=>{
    for(let i=-2;i<=2;i++){
      const x=i*2.847
      pane(m,x,5.346,1.483,2.131,{top:true,frame:0xd7d1be,blind:i===0?.51:.053})
      ledge(m,0xc6ba9e,x,6.645,.042,1.907,.161,.221)
    }
    ledge(m,0xbfa987,0,3.713,.026,w,.161,.121)
    cornice(m,w,7.531,0xdbd0b6)
    const b=at(3.727)
    display(m,3.727,b,.045,6.669,2.937,{bays:5,door:2,frame:0x424747,art:stock(m,[0x99803b,0xbf4141,0x72914b,0xe2d6af,0x986450,0x64958d],19,4,.381)})
    ledge(m,0xb63226,3.727,b+3.217,.043,6.743,.558,.383)
    if(m.near)ink(m,'AMAN',3.727,b+3.219,.452,2.996,.414,0xfff3d6,{slant:.141,space:.083})
    for(const x of [-2,-5.106]){
      const b=at(x)
      display(m,x,b+.211,.034,2.602,2.675,{frame:dark,bays:2,art:stock(m,[0x685036,0x4f5536,0x824a31,0x8d7f5e],7,2,.412,0x77533d,'bar')})
    }
    stripe(m,-3.286,3.314,.157,5.647,1.142,0x8b916d,0xd7ccaf)
    streetPlate(m,6.212,3.976,.057,'КРАЉА ПЕТРА')
    if(m.near){
      const x=-6.545
      m.box(iron,x,3.646,.534,.063,.076,1.166)
      m.box(iron,x,3.227,1.176,.068,.914,.792)
      for(const s of sides)m.at(x+.041*s,3.227,1.176,-s*pi/2,()=>{
        m.ball(lime,0,0,.02,.351,.347,.019,16,8)
        ink(m,'SMOKVICA',0,0,.049,.672,.108,0xfcf5ce,{font:'narrow'})
      })
    }
  })
  a.face(3,(w,at)=>{
    for(let i=-2;i<=2;i++)pane(m,i*3.079,5.285,1.432,2.113,{top:true})
    cornice(m,w,7.531,0xc8b999)
    const x=w*.348,b=at(x)
    entry(m,x,b,1.724,2.646,dark)
    number(m,x-1.213,b+2.234,.108,'73')
    if(m.near)ink(m,'SMOKVICA',x,b+2.898,.132,2.893,.298,dark,{lit:false,font:'serif'})
  })
  a.back(1,2,5,3.494,1.842)
  a.back(0,2,4,3.494,1.842)
}

export default function community(m){
  museum(m)
  fig(m)
  slabs(m,site,-53.301,-22.302,-6.308,-6.918,-3.208,-3.231)
  slabs(m,site,-18.041,-3.612,-5.752,-7.199,-3.227,-3.212)
}
