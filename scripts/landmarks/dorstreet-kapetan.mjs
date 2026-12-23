import {sites,plot} from './dorstreet-plots.mjs'
import {range,pi,sides,ledge,number,streetPlate,pane,cornice,ink,pavement,
  ac,balcony,projecting,display} from './dusan-kit.mjs'
const site=sites.kapetan
const slate=0x84919b, plaster=0xc7c2b6, wine=0x502f26, cream=0xe2d2ae

function eaves(m,x,w){
  // Rounded, canvas-covered canopy on the restaurant corner.
  const p=(x,t)=>[x,2.959+.732*Math.cos(t),.153+1.336*Math.sin(t)]
  const r=x+w/2,l=x-w/2
  for(let i=0;i<5;i++){
    const a=i*pi/10,b=(i+1)*pi/10
    const face=[p(l,a),p(l,b),p(r,b),p(r,a)]
    m.face(cream,...face)
    if(m.near)m.face(0x937450,...face.reverse())
  }
  m.box(cream,x,2.831,1.456,w,.285,.078)
  if(!m.near)return
  for(const s of sides){
    const x=s<0?l:r
    for(let i=0;i<5;i++)m.tri(cream,[x,2.959,.164],p(x,(i+(s<0?0:1))*pi/10),p(x,(i+(s<0?1:0))*pi/10))
    m.rod(0x695845,[x,2.732,.11],[x,2.926,1.454],.039,4)
  }
}

function dinner(m){
  return (x,y,z,w,h)=>{
    const n=Math.max(2,Math.floor(w/1.93))
    range(n,x-w/2+.729,x+w/2-.756,(u,i)=>{
      // Café chairs, linen, wine glasses and brass hanging lamps.
      for(const s of sides){
        m.wall(0x583727,u+s*.605,y+.397,z+.039,.246,.708)
        m.wall(0xac8157,u+s*.605,y+.476,z+.066,.251,.043)
      }
      m.wall(0xd8ceba,u,y+.554,z+.078,1.084,.457)
      m.tri(0xede1c6,[u-.549,y+.745,z+.105],[u+.428,y+.518,z+.105],[u+.549,y+.745,z+.105])
      m.wall(0x767552,u,y+.92,z+.063,.119,.358)
      m.wall(0xd2b367,u,y+1.138,z+.087,.052,.139)
      for(const s of sides){
        m.wall(cream,u+s*.258,y+.836,z+.063,.029,.141)
        m.wall(0xcdb88a,u+s*.258,y+.951,z+.069,.113,.111)
      }
      m.wall(0x472f27,u,y+h-.343,z+.024,.031,.432)
      m.wall(0xb49c68,u,y+h-.513,z+.049,.332,.113)
      m.lit(()=>m.wall(0xffbc74,u,y+h-.57,z+.065,.264,.063))
    })
  }
}

function kitchen(m){
  const h=8.696
  const a=plot(m,site,'car',5,h,slate,0x865a43)
  for(const side of [4,5])a.face(side,(w,at)=>{
    const cara=side===5,s=cara?1:-1
    const union=s*(w/2-3.478),shopWidth=6.968
    cornice(m,w,h,0xbfc1bc,.345)
    ledge(m,0x838783,0,.045,0,w,1.144,.11)
    ledge(m,0x70797b,0,4.041,.017,w,.141,.142)
    const count=cara?4:6
    range(count,-w/2+1.995,w/2-1.995,(u,i)=>{
      pane(m,u,6.191,1.662,2.427,{top:true,frame:0xe4ded0,blind:i===2?.276:0})
      if(m.near){
        ledge(m,plaster,u,7.535,.042,1.964,.181,.131)
        ledge(m,0xb9b7ae,u,7.699,.051,2.197,.112,.209)
        if(i!==0&&i!==3)for(const sign of sides)m.rod(0xc5c3b9,[u+sign*.984,7.724,.22],[u,8.035,.164],.071,4)
        for(const k of sides)ledge(m,0x909698,u+k*.911,6.201,.051,.126,2.579,.128)
      }
      if(Math.abs(u-union)<4.065)return
      const lower=at(u)
      pane(m,u,1.933+lower,1.531,2.41,{frame:wine,glass:0x514e44,top:true,blind:i===3?.823:0})
      ledge(m,0x676a68,u,.683+lower,.019,1.852,.12,.19)
    })
    const b=at(union)
    display(m,union,b,.113,shopWidth-.388,3.104-b,{frame:wine,bays:4,door:cara?3:0,
      art:dinner(m),paneColor:0x564036,light:0xffbd71,transom:.487})
    eaves(m,union,shopWidth)
    ink(m,cara?'НА УГЛУ КОД КАПЕТАНА':'РИБЉИ РЕСТОРАН',union,2.835,1.517,6.028,.194,0x663832,{font:'book',space:.107,lit:false})
    streetPlate(m,s*(w/2-.854),4.377,.198,cara?'ЦАРА ДУШАНА':'КАПЕТАН МИШИНА')
    number(m,union-s*3.729,2.74,.151,cara?'41':'25')
    if(cara)projecting(m,union-3.04,3.942,.81,.644,0x452f27,()=>{
      m.wall(0xdbb97b,0,.012,.025,.407,.154)
      m.tri(0xdbb97b,[-.222,-.024,.037],[-.392,.133,.037],[-.392,-.159,.037])
      m.wall(0x443125,.144,.029,.045,.044,.044)
    })
  })
  a.back(2,2,4,3.522,2.738)
  a.back(3,2,3,3.838,2.287)
  if(m.near)a.face(4,w=>{
    m.box(0x68513c,3.69,h+.68,-4.822,.662,1.498,.772,'d')
    m.box(0x4e4c46,3.69,h+1.454,-4.822,.774,.101,.864,'d')
  })
}

function lamps(m){
  return (x,b,z,w,h)=>{
    range(5,x-w*.377,x+w*.377,(u,i)=>{
      const y=b+h*.55+i%3*.258
      m.wall(0x564739,u,(b+h+y)/2,z+.028,.026,b+h-y)
      m.wall(0x967448,u,y,z+.063,.14,.176)
      m.lit(()=>m.archFill(i%2?0xfeb273:0xd9e8f3,u,y-.23,z+.075,.183,.166,7,.04))
      m.wall(0xa58c72,u,y-.288,z+.086,.468,.032)
    })
  }
}

function dentist(m){
  const top=16.212
  const a=plot(m,site,'doctor',5,top,0xaca69d)
  for(const side of [0,5,6])a.face(side,(w,at)=>{
    const kap=side===0
    cornice(m,w,top,0xacab9f,.204)
    ledge(m,0x868479,0,1.126,.007,w,4.076,.087)
    ledge(m,0xb8b3a9,0,3.427,.015,w,.254,.212)
    for(let j=0;j<4;j++){
      const y=4.988+j*3.046
      range(kap?7:3,-w/2+1.647,w/2-1.647,(x,k)=>{
        pane(m,x,y,1.573,1.799,{frame:k===1&&j%2?0xb0a995:0xe2ded2,blind:(j*3+k)%6===3?.626:0})
        if(kap&&k===4||!kap&&side===6&&k===0)balcony(m,x,y-1.114,3.019,{glass:j===1,panel:j===1?0x867668:0})
        if((k+j*4)%8===1)ac(m,x+1.137,y-.996)
      })
    }
    if(kap){
      display(m,-1.967,at(-1.967),.094,2.876,3.081,{door:0,bays:2,frame:0x5b564a})
      number(m,-.313,2.242,.143,'26')
      for(const x of [-10.818,-6.642,2.761,6.565,10.311])pane(m,x,1.459+at(x),2.232,1.877,{z:.096,count:3,top:true,blind:x<0?.554:0})
      return
    }
    const care=side===6
    const x=care?-.104:1.025
    display(m,x,.149,.12,w-2.537,2.665,{frame:care?0x718579:0x625a51,paneColor:care?0x58736f:0x504f49,
      bays:4,door:care?2:3,art:care?undefined:lamps(m)})
    ledge(m,care?0x2e6254:0x474849,x,3.034,.112,w-2.374,.535,.438)
    ink(m,care?'АНДРИЈАШЕВИЋ':'FERO MEDIKA',x,3.046,.568,w-3.205,.323,0xe4eadc,{space:.081})
    if(care){
      streetPlate(m,-w/2+.764,3.856,.091,'ЦАРА ДУШАНА')
      if(m.near)ink(m,'СТОМАТОЛОГИЈА',x-1.739,1.443,.566,2.837,.173,0xc6e3d0)
    }else{
      display(m,-w/2+1.135,at(-w/2+1.135),.092,1.984,2.949,{door:1,bays:2})
      number(m,-w/2+.996,3.192,.138,'43')
    }
  })
  a.back(1,4,4,3.01,4.984)
  a.back(4,4,3,3.036,4.961)
}

export default function kapetan(m){
  kitchen(m)
  dentist(m)
  pavement(m,site,-166.012,-151.194,-17.147,-16.739,-11.517,-11.503)
  pavement(m,site,-137.683,-116.326,-17.324,-17.857,-11.575,-11.395)
}
