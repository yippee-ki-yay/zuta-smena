import {axis,sides,hip} from './savski-common.mjs'
import {pi,cos,sin,rad,tau,range} from './kit.mjs'
import {sign} from './lettering.mjs'
import {windowArc,pediment,tricolor} from './ornament.mjs'

// The former railway station, post-restoration exterior. +Z looks out over
// the plaza. The station master's clock is just behind the surveyed origin.
const cream=0xf7eedc,stone=0xe6d9c2,beige=0xcdb99c,gold=0xe9ba74,base=0xc1a186
const roof=0x826a6d,slate=0x5e5055,oak=0x482b23,black=0x35201d,iron=0x2a2926,bronze=0xae8a47
const glass=0x36414c,trim=0xece1cb,orange=0xedc58d

function cornice(m,w,y,large=false){
  m.box(cream,0,y, .192,w+.54,.225,.62,'b')
  if(!m.near)return
  m.box(stone,0,y-.244,.085,w+.31,.263,.397,'b')
  m.box(beige,0,y-.103,.185,w+.414,.055,.48,'b')
  m.box(trim,0,y-.427,.124,w+.26,.076,.326,'b')
  m.box(iron,0,y+.146,.209,w+.69,.053,.681,'b')
  if(large)range(Math.floor(w/.673),-w/2+.171,w/2-.171,x=>m.box(trim,x,y-.197,.343,.204,.217,.282,'bt'))
}
function socle(m,w,h=1.295){
  m.dressed(()=>m.box(base,0,h*.5-1,.049,w,h+2,.194,'b'))
  m.box(stone,0,h+.08,.103,w+.075,.173,.262,'b')
  if(m.near)m.box(beige,0,h-.071,.095,w+.05,.074,.226,'b')
}
function pilaster(m,x,b,t,w,amount=.24){
  m.box(stone,x,(t+b)/2,amount*.5,w,t-b,amount,'b')
  if(!m.near)return
  for(const [y,f,h,s] of [[t-.46,1.06,.104,.059],[t-.22,1.099,.351,.097],[t-.012,1.188,.107,.183],[b+.122,1.19,.249,.168],[b+.35,1.108,.167,.124],[b+.5,1.04,.082,.063]]){
    m.box(cream,x,y,(amount+s)*.5,w*f,h,amount+s,'b')
  }
  if(w>.95){
    m.box(beige,x,b+.415,amount+.12,w*1.13,.042,.05,'b')
    m.box(beige,x,t-.127,amount+.125,w*1.12,.033,.05,'b')
  }
}
function quoin(m,x,y,h,w){
  if(!m.near){m.box(cream,x,y+h/2,.115,w,h,.275,'b');return}
  const n=Math.round(h/.493),inc=h/n
  for(let i=0;i<n;i++){
    m.box(m.shade(stone,.026),x,y+(i+.5)*inc,.114,w,inc-.059,.296,'b')
    if(i%2===0)m.wall(beige,x,y+(i+.5)*inc,.268,w*.725,inc*.44)
  }
}
function sashes(m,x,y,w,h,pair=true,lintel=false){
  const count=pair?2:1
  if(m.near){
    m.box(cream,x,y,.064,w+.374,h+.38,.161,'b')
    m.box(stone,x,y+h/2+.196,.136,w+.584,.177,.26,'b')
    m.box(cream,x,y-h/2-.163,.127,w+.497,.166,.29,'b')
    if(lintel)pediment(m,trim,x,y+h*.5+.292,.254,w+.64,.5,.29,stone)
  }
  for(let j=0;j<count;j++){
    const u=x+w*(j+.5-count*.5)/count,q=w/count-(pair?.107:0)
    m.reflect(()=>m.wall(m.shade(glass,.141),u,y,.164,q,h))
    if(!m.near)continue
    for(const s of sides)m.box(black,u+s*(q-.06)*.5,y,.168,.061,h+.04,.119,'b')
    m.box(oak,u,y+h*.148,.201,q,.103,.071,'b')
    m.box(iron,u,y+h*.462,.183,q,.069,.106,'b')
    if(!pair)m.box(black,u,y-h*.16,.197,.066,h*.676,.081,'b')
  }
}
function ashlar(m,w,h){
  if(!m.near)return
  const n=Math.round(h/.459)
  for(let k=1;k<n;k++)m.wall(0xba9466,0,k*h/n,.022,w,.041)
}
function tripleLamp(m,x,y,z){
  if(!m.near)return
  const col=0x171a20
  m.rod(col,[x,y-.85,z],[x,y-.34,z+.55],.075,7)
  m.rod(col,[x,y-.39,z+.53],[x,y+.66,z+.53],.054,7)
  for(const s of [-1,0,1]){
    const xx=x+s*.651,u=y-(s?.221:0)
    if(s)m.rod(col,[x,y-.381,z+.53],[xx,u,z+.53],.04,5)
    m.at(xx,u,z+.53,.7854,()=>{
      m.drum(col,0,.06,0,.16,.119,4,.21)
      m.lit(()=>m.drum(0xc4b996,0,.357,0,.134,.517,4,.222))
      m.drum(col,0,.691,0,.277,.206,4,.05)
      m.drum(col,0,.829,0,.049,.19,6,.022)
      for(let i=0;i<4;i++)m.rod(col,[.137*sin(i*pi/2),.113,.137*cos(i*pi/2)],[.226*sin(i*pi/2),.594,.226*cos(i*pi/2)],.024,4)
    })
  }
}
function wing(m,left){
  const lo=left?-45.87:16.614,hi=left?-15.139:50.802,n=left?9:10
  const width=hi-lo,dz=left?-11.01:-10.48,depth=25.78+dz,x=(lo+hi)/2
  m.at(x,0,dz,0,()=>{
    m.box(orange,0,4.269,-depth*.5,width+.015,12.036,depth,'td')
    for(const back of [false,true])m.at(0,0,back?-depth:0,back?pi:0,()=>{
      const w=width/n
      ashlar(m,width,9.777)
      cornice(m,width,10.226)
      socle(m,width,.838)
      m.box(stone,0,5.737,.058,width,.303,.36,'b')
      m.box(cream,0,6.15,.103,width,.142,.422,'b')
      for(let i=0;i<n;i++){
        const u=w*(i+.5-n*.5)
        const door=back?i===2||i===6:left?i===1||i===8:i===0||i===n-1
        const bottom=door?.25:1.191
        if(!back||m.near)windowArc(m,u,bottom,.006,1.51,4.913-bottom,m.shade(glass,.147),cream,black,false)
        else m.wall(glass,u,3.06,.043,1.54,3.94)
        sashes(m,u,7.787,1.721,2.128)
        if(!m.near)continue
        m.box(black,u,4.04,.112,1.552,.122,.128,'b')
        m.box(black,u,(4.025+bottom)/2,.123,.062,4.037-bottom,.102,'b')
        if(door){
          m.box(oak,u,.97,.183,1.499,1.446,.155,'b')
          m.box(black,u,.99,.272,.057,1.48,.065,'b')
          m.box(trim,u,.088,.471,2.362,.396,1.04,'bd')
        }
        for(let j=0;j<2;j++)m.wall(oak,u,bottom+.33+(3.93-bottom)*j*.485,.203,1.518,.05)
        m.box(trim,u,5.106,.101,.27,.402,.231,'b')
      }
      for(let j=0;j<=n;j++)pilaster(m,(j-n*.5)*w,1.07,5.67,.315,.186)
    })
    hip(m,roof,0,10.385,-depth*.5,width+.762,depth+.882,2.696)
    // Paired chimney stacks behind the ridge.
    if(m.near)for(let i=0;i<5;i++){
      const u=width*(i-2)/5.46
      m.box(cream,u,12.761,-depth*.59,.71,2.109,.616)
      m.box(slate,u,13.839,-depth*.59,.869,.132,.764)
    }
  })
}
function pavilionFace(m,w,front,door=false){
  socle(m,w,1.132)
  m.box(stone,0,5.815,.065,w,.53,.334,'b')
  if(m.near)m.box(cream,0,6.15,.118,w,.136,.531,'b')
  ashlar(m,w,13.972)
  cornice(m,w,14.645,front)
  const count=w<6.3?1:w<13.7?2:w>27?5:3,inc=w/count
  for(let i=0;i<count;i++){
    const c=(i+.5-count*.5)*inc
    const mid=i===1&&front,entry=mid||door&&i===0
    const low=entry?.43:1.44
    windowArc(m,c,low,.03,mid?2.639:1.877,5.136-low,m.shade(glass,.126),trim,oak,false)
    m.box(oak,c,4.044,.158,mid?2.622:1.928,.138,.097,'b')
    sashes(m,c,7.918,mid?2.393:1.452,2.289,mid,true)
    sashes(m,c,11.988,mid?2.389:1.421,2.319,mid)
    if(!m.near)continue
    m.box(black,c,(low+4.018)/2,.123,.091,4.018-low,.145,'b')
    m.box(cream,c,5.241,.124,.431,.511,.334,'b')
    if(entry){
      m.box(oak,c,1.118,.194,mid?2.61:1.884,1.42,.176,'b')
      m.box(black,c,1.126,.303,.064,1.381,.095,'b')
      for(let s=0;s<6;s++)m.box(stone,c,.315-s*.162,.49+s*.338,3.86,.242,.443,'bd')
    }
    if(mid){
      m.box(trim,c,6.501,.422,4.35,.197,.916,'b')
      m.box(beige,c,6.871,.867,4.239,.065,.073)
      m.box(iron,c,7.354,.867,4.239,.083,.083)
      range(21,c-2.051,c+2.051,x=>m.box(iron,x,6.976,.867,.034,.844,.042))
    }
  }
  for(const s of sides){
    quoin(m,s*(w*.5-.484),1.255,13.107,.949)
    if(front)quoin(m,s*(inc*.5+.499),1.273,13.035,.781)
  }
  if(front)pediment(m,stone,0,14.736,.407,inc+.642,1.316,.94,roof)
}
function pavilion(m,left){
  const x=left?-56.284:60.204,w=left?20.886:18.823,z=left?-5.421:-5.72
  const depth=left?20.386:20.01
  m.at(x,0,z,0,()=>{
    m.box(orange,0,6.621,-depth*.5,w,16.035,depth,'td')
    pavilionFace(m,w,true)
    m.at((left?-1:1)*w*.5,0,-depth*.5,left?pi/2:-pi/2,()=>pavilionFace(m,depth,false,true))
    m.at((left?1:-1)*w*.5,0,-2.675,left?-pi/2:pi/2,()=>pavilionFace(m,5.321,false))
    if(left)m.at(0,0,-depth,pi,()=>pavilionFace(m,w,false))
    hip(m,roof,0,14.841,-depth*.5,w+.81,depth+.81,3.374,8.211)
  })
}
function returnWing(m){
  // Bent return parallel to the former platforms.
  const d=36.13,w=14.025
  m.at(64.677,0,-43.75,-pi/2,()=>{
    m.box(orange,0,4.34,0,d,12.062,w,'td')
    hip(m,roof,0,10.387,0,d+.43,w+.811,2.585,3.051)
    for(const s of sides)m.at(0,0,s*w/2,s===1?0:pi,()=>{
      cornice(m,d,10.23)
      socle(m,d,1.125)
      m.box(stone,0,5.914,.076,d,.339,.303,'b')
      range(10,-16.1,16.1,u=>{
        windowArc(m,u,1.385,0,1.62,3.645,glass,stone,oak,false)
        sashes(m,u,7.883,1.817,2.126)
      })
    })
    m.at(d/2,0,0,-pi/2,()=>{
      cornice(m,w,10.23)
      for(const u of [-4.2,0,4.2]){
        windowArc(m,u,1.27,0,1.69,3.665,glass,stone,oak,false)
        sashes(m,u,7.883,1.803,2.126)
      }
    })
  })
}

function pairedBays(m,side){
  const w=side<0?7.842:8.521,z=side<0?-2.921:-2.725
  const u=side<0?-11.211:12.38,depth=22.934
  m.at(u,0,z,0,()=>{
    m.box(orange,0,4.85,-depth*.5,w,13.465,depth,'td')
    for(const f of [0,1]){
      const l=f?7.473:w
      m.at(f?side*w/2:0,0,f?-3.745:0,f?-side*pi/2:0,()=>{
        ashlar(m,l,10.415)
        socle(m,l,1.215)
        for(const s of sides){
          pilaster(m,(l/2-.928)*s,1.325,10.143,.842,.251)
          windowArc(m,.632*s,2.183,.024,.983,2.931,glass,cream,oak,false)
          if(m.near)m.box(black,.632*s,4.187,.111,.981,.117,.085,'b')
        }
        sashes(m,0,7.66,2.321,2.424)
        cornice(m,l,11.528)
        if(!f)sign(m,iron,side<0?'БЕОГРАД':'BEOGRAD',0,10.365,.325,.423,.171,.05,1.29)
        if(!m.near)return
        m.box(trim,0,9.612,.134,l,.185,.326,'b')
        m.box(stone,0,5.464,.104,l,.212,.311,'b')
        m.box(cream,0,1.89,.136,3.426,.186,.432,'b')
        m.box(trim,0,12.108,.081,l,.126,.363,'b')
        m.box(stone,0,11.893,.047,l,.384,.167,'b')
      })
    }
    hip(m,roof,0,11.639,-depth*.5,w,depth,1.15,2.85)
    m.at(0,0,-depth,pi,()=>{
      cornice(m,w,11.528)
      for(const x of [-2,2]){
        windowArc(m,x,.48,0,1.791,4.51,glass,stone,oak,false)
        sashes(m,x,7.653,1.882,2.276)
      }
    })
  })
}
function clock(m){
  const y=8.601,z=.296
  for(const [radius,col,off] of [[.878,black,.118],[.752,beige,.105],[.69,0xdce3dd,.081]]){
    m.rod(col,[0,y,z-off],[0,y,z+.2-off],radius,m.near?33:13,radius,true)
  }
  const hand=(a,b,c,col,w,h=.457)=>{
    const q=a*pi/6
    m.rod(col,[sin(q)*b,y+cos(q)*b,h],[sin(q)*c,y+cos(q)*c,h],w,5)
  }
  if(m.near)for(let i=0;i<12;i++)hand(i,.614,.499,iron,.025)
  hand(10.125,-.139,.351,black,.052,.472)
  hand(2.073,-.194,.556,black,.04,.471)
  m.ball(black,0,y,.476,.072,.072,.043,7,4)
}
function portico(m){
  const w=15.415
  m.at(.43,0,0,0,()=>{
    // Portico clerestory with pale skylight panels and longitudinal cap seams.
    m.box(gold,0,6.422,-13.091,w,15.9,26.012,'td')
    m.gable(stone,0,14.29,.266,15.889,2.431,26.528,0xa4aab0)
    for(const s of sides){
      m.at(s*w/2,0,-13.013,-s*pi/2,()=>{
        cornice(m,26.421,14.217)
        m.box(cream,0,12.533,.116,26.3,.283,.395,'b')
      })
      if(m.near){
        for(let zz=0;zz>-26;zz-=1.294)m.rod(0xc9bba9,[0,16.787,zz],[7.96*s,14.339,zz],.076,5)
        m.rod(beige,[7.961*s,14.3,.216],[7.961*s,14.3,-26.4],.118,6)
      }
    }
    m.rod(slate,[0,16.786,.19],[0,16.786,-26.23],.104,6)
    for(const back of [false,true])m.at(0,0,back?-26.18:0,back?pi:0,()=>{
      const yy=7.51,rr=2.731,low=.533
      m.box(black,0,3.174,.012,5.472,5.693,.228,'b')
      m.reflect(()=>m.archFill(0x35393f,0,yy,.079,rr,rr,m.near?32:12,yy-5.976))
      m.arch(cream,0,yy,.417,rr,rr,.628,.562,m.near?29:11,yy-low)
      for(const s of sides){
        m.dressed(()=>m.box(base,s*5.586,-.116,.177,4.532,3.127,.581,'b'))
        m.box(stone,s*5.595,1.407,.205,4.55,.243,.688,'b')
        pilaster(m,s*4.639,1.539,12.1,1.113,.415)
        pilaster(m,s*6.237,1.539,12.1,1.119,.415)
        quoin(m,s*7.311,.28,12.426,.794)
      }
      m.box(stone,0,6.692,.187,5.737,1.095,.442,'b')
      m.box(cream,0,7.328,.203,5.828,.199,.483,'b')
      m.box(cream,0,12.471,.049,w,.725,.446,'b')
      m.box(stone,0,13.255,.039,w,.934,.332,'b')
      m.box(cream,0,12.736,.066,w+.411,.169,.635,'b')
      cornice(m,w,14.21,true)
      pediment(m,trim,0,14.349,.656,16.12,2.518,.738,beige)
      sign(m,bronze,'MDCCCLXXXIV',0,12.941,.346,.47,.186,.01,1.17)
      clock(m)
      for(let j=0;j<4;j++)m.box(stone,0,.478-j*.145,.414+j*.303,6.741,.164,.553,'bd')
      if(!m.near)return
      m.box(cream,0,11.267,.103,8.463,.147,.311,'b')
      ashlar(m,w,12.503)
      m.arch(stone,0,yy,.587,3.367,3.367,.172,.335,31,yy-low)
      m.arch(cream,0,yy,.324,3.57,3.57,.133,.329,27)
      m.arch(beige,0,yy,.467,2.952,2.952,.069,.103,29,yy-low)
      m.arch(black,0,yy,.182,2.689,2.689,.101,.194,29)
      m.arch(oak,0,yy,.211,2.119,2.119,.146,.207,29)
      for(let i=0;i<=12;i++){
        const a=i*pi/12
        m.rod(oak,[2.127*cos(a),yy+2.127*sin(a),.162],[2.706*cos(a),yy+2.706*sin(a),.173],.079,6)
      }
      for(let i=1;i<8;i++){
        const a=i*pi/8
        m.ball(stone,3.09*cos(a),yy+3.09*sin(a),.464,.164,.163,.066,8,4)
      }
      for(const s of sides){
        const x=s*3.256
        m.box(cream,3.143*s,yy,.274,.94,.199,.793,'b')
        m.box(trim,x,6.824,.194,.516,.784,.44,'b')
        m.box(cream,x,.769,.318,.662,.489,.753,'b')
        m.box(stone,x,1.158,.246,.603,.313,.688,'b')
        tripleLamp(m,s*5.338,6.968,.215)
        m.ball(beige,s*3.246,10.72,.166,.389,.389,.121,12,5)
        m.ball(cream,s*3.246,10.72,.236,.319,.319,.169,11,5)
        m.rod(cream,[s*3.854,7.512,.193],[s*3.854,11.223,.193],.069,5)
        for(let j=0;j<2;j++){
          const a=s*(4.858+j*1.58)
          m.arch(stone,a,13.234,.363,.29,.29,.104,.13,15,0,0,tau)
          for(let o=0;o<3;o++)m.ball(trim,a+s*(o-1)*.264,12.951,.336,.161,.081,.09,6,4)
        }
        for(let k=0;k<2;k++)for(let j=0;j<12;j++){
          const a=j*pi/11,u=s*(.412+1.814*k+.833*(1-cos(a)))
          m.ball(beige,u,12.034-.274*sin(a),.317,.126,.087,.072,5,4)
        }
        // Carved attendants flank the crest in the pediment.
        m.ball(stone,s*1.06,14.856,.705,.5,.173,.199,9,6,0,s*.439)
        m.ball(cream,s*1.408,15.129,.799,.122,.169,.168,8,5)
        m.rod(stone,[s*1.387,14.92,.76],[s*2.284,14.483,.738],.126,6,.057)
        m.rod(stone,[s*1.322,14.951,.76],[s*.599,15.322,.738],.104,6,.046)
        // Raised side panels and double doors.
        for(let j=0;j<3;j++){
          const cx=1.817*s*.5
          m.box(oak,cx,1.464+1.601*j,.172,1.701,1.538,.107,'b')
          m.reflect(()=>m.wall(0x252729,cx,1.475+1.601*j,.255,1.246,1.126))
        }
        for(let j=0;j<9;j++)m.box(0x3c2f2c,s*2.254,.931+j*.587,.177,.484,.423,.085,'b')
        for(let j=0;j<4;j++)m.box(0x382a2a,s*(.321+.651*j),5.766,.186,.489,.458,.113,'b')
      }
      for(const s of sides){
        m.box(black,s*.148,2.837,.212,.089,4.466,.146,'b')
        m.box(iron,s*.281,2.914,.332,.075,.547,.098,'b')
        for(const yy of [1.464,3.065,4.666]){
          for(const u of sides){
            m.box(black,s*.909+.651*u,yy,.246,.046,1.203,.062,'b')
            m.box(black,s*.909,yy+.581*u,.243,1.351,.051,.063,'b')
          }
        }
        m.box(black,s*1.803,3.257,.169,.144,5.263,.199,'b')
      }
      m.box(cream,0,11.956,.333,.718,.853,.632)
      m.box(cream,0,11.407,.387,.453,.571,.613)
      m.ball(cream,0,15.045,.754,.617,.657,.208,14,9)
      for(const [x,y] of [[0,16.813],[7.126,14.645],[-7.126,14.645]]){
        m.lathe(trim,x,y,.276,[[.426,0],[.439,.193],[.221,.378],[.324,.542],[.282,.734],[0,.942]],8)
        for(const s of sides)m.ball(stone,x+s*.324,y+.179,.346,.183,.324,.143,7,4,0,.388*s)
      }
    })
    m.rod(slate,[0,16.736,-.734],[0,22.152,-.734],.054,7,.03)
    tricolor(m,0,21.98,-.736,1.939,pi-.527)
  })
}
export default function station(m){
  m.at(0,0,0,axis,()=>{
    wing(m,true);wing(m,false)
    pavilion(m,true);pavilion(m,false)
    returnWing(m)
    for(const s of sides)pairedBays(m,s)
    portico(m)
  })
}
