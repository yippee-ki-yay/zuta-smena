import {
  parcel,bays,rear,ledge,roofRoom,shops,sash,ink,ribbon,cooler,rail,portal,edge,plans,trim,
  iron,stone,glass,bone,steel,amber,both,pi,notices,frameRow,pressFootings,punched,interior
} from './press-kit.mjs'
const centre=[219,-594],red=0xb34336,frame=0xd4d5cb,fascia=0xa8a7a2
function office(m){
  const p=plans[1370994554]
  m.plan(0x8d514b,p,9.647,46.716,0x7e7973)
  for(const [i,j,n] of [[0,1,6],[1,2,11],[2,3,6],[3,4,8],[4,0,16]]){
    edge(m,p[i],p[j],w=>{
      const step=3.376
      for(let r=0;r<11;r++){
        const y=9.666+r*step
        m.reflect(()=>m.wall(m.shade(0x718091,.137),0,y+.979,.082,w,1.928))
        m.wall(m.shade(red,.068),0,y+2.619,.117,w,1.461)
        ledge(m,w,y+.023,.171,.087,frame)
        if(!m.near)continue
        m.wall(frame,0,y+1.962,.166,w,.074)
        m.wall(frame,0,y+.791,.163,w,.063)
        bays(w,n,(x,b,k)=>{
          if((r*7+k*13)%31<4)cooler(m,x+.311,y+.252,.221,.789)
          if((k*7+r*11)%23<4)m.wall(0xb8aba0,x,y+1.616,.143,b-.072,.573)
        },0)
      }
      bays(w,n,(x,b)=>m.box(frame,x-b*.5,28.13,.181,.065,37.159,.102,'btd'),0)
      ledge(m,w,46.716,.204,.142,frame)
      if(i===4)roofRoom(m,w,46.716,.644,5.844,0xb4b2a5)
    })
  }
}
function spiral(m,x,y,z,r,light=false){
  if(!m.near)return
  m.at(x,y,z,0,()=>{
    m.rod(light?bone:iron,[0,0,-.126],[0,0,.086],r,28,r,true)
    for(let i=0;i<5;i++){
      const n=9+i*4
      for(let j=0;j<n;j++){
        const a=(j+.036)*2*pi/n,b=(j+.951)*2*pi/n
        const pt=(q,rho)=>[r*rho*Math.cos(q),r*rho*Math.sin(q),.118+.016*(4-i)]
        m.face(light?iron:m.shade(0x999590,.149),pt(a,.022+i*.2),pt(a,.197+i*.2),pt(b,.197+i*.2),pt(b,.022+i*.2))
      }
    }
  })
}
function mezzanine(m,w,n){
  m.box(0x454649,0,7.054,.316,w,5.813,.673,'b')
  ribbon(m,0x7390a4,0,6.563,.692,w,3.943,n,0x8c9498,.641)
  for(const y of [4.379,9.713])ledge(m,w,y,.851,.517,fascia)
  if(!m.near)return
  m.wall(steel,0,5.83,.742,w,.067)
  for(let i=0;i<8;i++)m.box(0x676564,0,8.686+.097*i,.722,w,.066,.101,'b')
  bays(w,n,(x,b)=>m.box(0x96989a,x-b*.5,9.718,.833,.044,.528,.045,'bt'),0)
}
function entry(m,w,g){
  const x=-6.114,y=g(x,1.437)
  m.wall(0x736455,0,1.697,.093,w,5.226)
  for(let k=0;k<7;k++)m.box(0x675c53,-12.331,.148+y+k*.552,.217,7.984,.411,.294,'b')
  spiral(m,-12.451,2.068+y,.433,1.987)
  m.at(x,y,.144,0,()=>{
    for(let k=-1;k<=1;k++)m.at(k*1.754,0,0,0,()=>portal(m,1.721,3.113,.628,steel))
    m.box(0xefeadd,0,3.507,.594,5.517,.749,.119,'b')
    ink(m,'ДОМ ОМЛАДИНЕ',0,3.498,.69,3.119,.231,iron,{lit:false})
    m.box(0x494746,.138,4.151,1.525,9.301,.201,3.184,'b')
    m.box(0xe7e4d9,.116,4.354,3.018,9.476,.804,.245,'b')
    ink(m,'Дом омладине Београда',.062,4.312,3.172,7.254,.443,0x393636,{lit:false})
    for(const s of both)spiral(m,s*4.02+.117,4.361,3.107,.269,true)
    if(m.near){
      for(const s of both)m.lit(()=>m.wall(0xdccda9,s*4.74+.109,4.309,3.161,.043,.782))
      bays(8.935,9,t=>m.lit(()=>m.drum(amber,t,4.026,2.346,.078,.054,6)))
      notices(m,-1.796,1.181,.623,1.257,.863,0x284667,'ДОБ')
    }
  })
  m.at(4.834,0,0,0,()=>shops(m,14.216,g,[[4.773,'BEOPOLIS',0xb0aba5,iron,'books'],[4.677,'Eventim',iron,bone],[4.766,'',0x5b4738]],0,4.15))
  if(m.near)bays(13.484,4,u=>m.at(u+4.766,0,0,0,()=>{
    m.box(0x857866,0,.338,1.236,1.453,.722,.807,'d')
    for(const s of both)m.ball(0x486240,s*.316,.916,1.298,.402,.336,.37,6,3)
  }))
}
function hall(m){
  parcel(m,centre,41234985,[9,0],9.939,0x9b938b,(front,side,p)=>{
    office(m)
    front((w,g)=>{
      mezzanine(m,w,11)
      entry(m,w,g)
      if(m.near){
        for(const s of [-1,0,1]){
          const x=-7.943+s*1.846
          m.rod(steel,[x,9.943,.076],[x,12.113,1.526],.028,5)
          if(s===0)for(const [k,c]of [0xa53132,0x41577b,0xe8e3d3].entries())m.wall(c,x+.461,11.958-k*.218,1.476,.976,.236)
          else m.wall(s<0?0x503b62:0xd7ac36,x+.46,11.663,1.463,.941,.669)
        }
      }
    })
    side(7,9,(w,g)=>{
      mezzanine(m,w,13)
      shops(m,w,g,[[8.837,'Амерички кутак',iron,bone,'books',{sign:{font:'narrow'}}],[7.136,'',iron],[8.83,'',0x493d33],[8.017,'',iron]],0,4.19)
    })
    side(2,3,w=>mezzanine(m,w,5))
    side(5,7,w=>mezzanine(m,w,9))
    // Angular screen at the chamfer, with original concert graphics.
    const [x,z]=p[9]
    m.at(x,6.981,z,2.236,()=>{
      m.box(iron,0,0,.179,6.511,4.494,.349,'b')
      m.lit(()=>m.wall(0x315e73,0,0,.383,6.31,4.293))
      if(!m.near)return
      m.lit(()=>m.arch(0xe6876a,-1.452,.039,.46,1.266,1.261,.272,.044,23,0,.217,pi*1.746))
      ink(m,'ДОБ',.883,.354,.497,3.136,1.74,bone,{font:'narrow'})
      ink(m,'КОНЦЕРТ',.941,-1.225,.519,3.218,.44,0xf6a674)
    })
  })
}
function sideStreet(m){
  // Service way 1107723695 ends on the wall. Keep the delivery bay clear
  // between the two shops and restore the straight survey above its entrance.
  const inset=pressFootings[1382046520][0]
  parcel(m,centre,inset,[0,2],26.357,0xd2be9f,(front,side)=>{
    front((w,g)=>{
      const x=-.321,half=2.712
      m.dressed(()=>m.wall(0xd2be9f,0,15.787,.026,w,21.142),9)
      m.box(0x594c43,x,5.346,-1.316,half*2,.574,2.691,'b')
      m.box(0x333332,x,2.243,-2.577,half*2,5.824,.142,'b')
      if(m.near)for(let i=0;i<27;i++)m.wall(0x68655f,x,.019+.181*i,-2.479,half*2-.14,.103)
      for(const s of both){
        const a=x+s*half,b=s*w*.5
        m.box(0x9c8c7a,a,2.344,-1.244,.181,5.83,2.837,'b')
        m.at((a+b)/2,0,0,0,()=>shops(m,Math.abs(b-a),g,s<0?[[1,'Obuća Jeni',0x503e33,bone,'fashion']]:[[1,'Yellshops',0x8d4734,bone]],0,5.153))
      }
      ink(m,'1',x,5.31,.106,.462,.416,stone)
      for(let r=0;r<6;r++){
        const y=6.568+r*3.317
        ribbon(m,glass,0,y,.105,w-.795,1.912,6,0x8e918a)
        ledge(m,w,y-1.166,.305,.342,0xbeae96)
      }
      ledge(m,w,26.336,.433,.304,trim)
    })
    side(2,3,w=>punched(m,w,6.221,3.34,6,4,{frame:0x776c5f,ac:.109}))
    rear(m,side,[[4,6]],6)
  })
  parcel(m,centre,393068175,[0,4],28.077,0x978c7d,(front,side)=>{
    front((w,g)=>{
      shops(m,w,g,[[10,'MIX MARKT',0x2c3b65,0xffdc53,'books'],[3,'5',iron],[5,'DDG',iron,bone,'fashion'],[4,'',iron]])
      // Continuous industrial metal sashes, with a regular vertical
      // concrete grid and roller blinds above the mezzanine.
      bays(w,5,(x,b)=>{
        ribbon(m,0x798584,x,6.189,.113,b-.221,3.368,5,0xb3afa1,.571)
        if(m.near)for(const y of [5.132,6.756,7.388])m.wall(0xa69f91,x,y,.191,b-.212,.064)
        m.box(0x766d63,x-b*.5,6.258,.144,.232,3.981,.407,'btd')
      })
      ledge(m,w,4.373,.633,.261,0x695e53)
      ledge(m,w,8.158,.421,.206,0x73675d)
      for(let r=0;r<6;r++){
        const y=9.867+r*3.211
        frameRow(m,w,y,9,{frame:0xbdb3a2,ac:.241,blinds:.631,width:.792,height:1.779})
      }
      bays(w,9,(x,b)=>m.box(0x837769,x-b*.5,18.04,.118,.199,19.618,.262,'btd'))
      ledge(m,w,28.066,.517,.233,trim)
    })
    rear(m,side,[[4,5],[6,7]],6)
  })
}
export default function build(m){hall(m);sideStreet(m)}
