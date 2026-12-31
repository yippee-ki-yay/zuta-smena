import {opening} from './ground.mjs'
// Studentski trg 1. Two pairs of triforia, two balconies and the paired
// doors of the Rectorate. All levels share the surveyed, sloping pavement.
import {section,both,mould,sash,ink,pi,tint,range,address,brass,iron} from './vasina-kit.mjs'
const cream=0xe8dec6,alabaster=0xece2d1,red=0xa65543,clay=0xbf6651,dark=0x76382a,frame=0xc49455,stone=0xbfbbb3
function rosette(m,x,y,z,r){
  if(!m.near)return
  m.rod(dark,[x,y,z],[x,y,z+.034],r,11)
  for(let i=0;i<6;i++){
    const t=i*pi/3
    m.rod(clay,[x,y,z+.049],[x+.826*r*Math.cos(t),y+.826*r*Math.sin(t),z+.052],r*.146,4)
  }
  m.rod(frame,[x,y,z+.049],[x,y,z+.068],r*.227,6)
}
function curve(m,x,y,z,w,h,sh,segment=false){
  const rise=segment?w*.222:w*.5
  let centre
  ;[centre,h]=opening(m,x,y+h/2,z,w,h)
  if(h<rise+.52)return
  y=centre-h/2
  if(m.near)m.arch(dark,x,y+h-rise,z+.107,w*.5+.123,rise+.109,.096,.115,12,h-rise)
  sash(m,x,y+h/2,z,w,h,{n:2,frame,trim:sh,arch:rise,fan:true,sill:false,glass:m.shade(0x405059,.13)})
  mould(m,x,y-.046,z-.062,w+.454,.11,.247,sh)
}
function paired(m,x,z){
  m.archFill(red,x,9.098,z,1.974,1.98,12,7.321)
  m.arch(dark,x,9.098,z+.1,1.956,2.003,.154,.13,14,7.355)
  m.archFill(red,x,14.539,z,1.908,.632,11,2.406)
  m.arch(clay,x,14.539,z+.19,1.853,.619,.176,.18,10,2.534)
  for(const d of both){
    const u=x+d*.813
    curve(m,u,2.381,z+.164,1.302,2.533,clay,true)
    curve(m,u,6.805,z+.164,1.302,3.12,clay)
    curve(m,u,12.243,z+.171,1.336,2.405,red,true)
    if(m.near)for(const t of both)m.rod(clay,[u,5.2,z+.183],[u+t*.747,5.69,z+.172],.054,4)
  }
  rosette(m,x,10.365,z+.11,.381)
  for(const u of [0,1])mould(m,x,6.2+u*.325,z,4.133,.135,.407,clay)
  mould(m,x,12.061,z,4.066,.152,.441,clay)
  if(m.near){
    m.arch(dark,x,4.62,z+.29,1.756,.944,.09,.057,12)
    rosette(m,x,5.291,z+.294,.227)
    range(7,x-1.72,x+1.72,u=>rosette(m,u,6.355,z+.289,.129))
    range(14,x-1.77,x+1.77,u=>m.box(red,u,5.967,z+.184,.112,.309,.217,'b'))
  }
}
function loggia(m,x,z,d){
  for(const u of [x-2.794,x,x+2.794]){
    curve(m,u,2.268,z+.02,1.545,2.67,red,true)
    curve(m,u,6.521,z+.02,1.574,2.961,red)
    curve(m,u,12.203,z+.02,1.591,2.522,red,true)
    m.wall(red,u,1.988,z+.136,1.993,.377)
    if(m.near){
      m.arch(dark,u,8.751,z+.164,1.303,1.461,.132,.127,14,2.546)
      for(const a of both)m.rod(clay,[u,1.84,z+.168],[u+a*.843,2.102,z+.168],.054,4)
    }
  }
  mould(m,x,11.631,z-.03,8.575,.512,.425,red)
  mould(m,x,11.951,z-.03,8.997,.176,.53,dark)
  mould(m,x,6.237,z-.057,8.774,.325,1.397,red)
  mould(m,x,6.388,z-.054,8.926,.109,1.472,cream)
  m.box(iron,x,7.263,z+1.214,8.758,.077,.066)
  if(!m.near)return
  for(let i=-1.5;i<=1.5;i++){
    const u=x+i*2.793
    m.box(alabaster,u,5.907,z+.602,.368,.38,1.239,'bt')
    m.rod(cream,[u,5.035,z+.167],[u,5.83,z+1.066],.181,5)
    m.box(cream,u,6.838,z+1.212,.219,.94,.195)
    m.box(cream,u,7.269,z+1.222,.291,.12,.225)
    m.box(red,u,8.263,z+.185,.164,3.846,.203)
  }
  range(27,x-4.046,x+4.046,(u,i)=>{
    m.wall(iron,u,6.826,z+1.21,.032,.862)
    for(const a of both)m.rod(iron,[u,6.443,z+1.214],[u+a*.238,7.252,z+1.214],.021,3)
    if(i%2===0)rosette(m,u,11.658,z+.39,.197)
  })
  m.rod(0xa39778,[x,6.32,z+1.28],[x+.404*d,11.014,z+2.072],.033,6)
  const colours=d>0?[0xcc3435,0x2c4e88,0xeae8df]:[0x385087,0x385087,0x385087]
  for(let k=0;k<3;k++)for(let i=0;i<5;i++){
    const pt=(a,b)=>[x+.41*d+d*(a*.37-b*.04),10.933-b*.52-a*.136+.117*Math.sin(a*.978),z+2.075+.145*Math.sin(a*1.61-b*.27)]
    const u=pt(i,k),v=pt(i+1,k),p=pt(i+1,k+1),q=pt(i,k+1)
    m.face(colours[k],u,v,p,q)
    m.face(colours[k],q,p,v,u)
  }
}
function battlement(m,x,y,z,w,step){
  mould(m,x,y-.494,z-.59,w,.388,1.24,alabaster)
  mould(m,x,y-.147,z-.5,w+.174,.148,1.27,cream)
  const n=Math.round(w/step)
  if(m.near)range(n,x-w/2+.449,x+w/2-.449,u=>m.arch(tint(cream,.86),u,y-1.098,z+.458,.277,.324,.087,.097,6,.128))
  m.box(cream,x,y+.172,z-.116,w,.471,.743)
  range(n,x-w/2+.29,x+w/2-.29,u=>{
    m.box(cream,u,y+.55,z-.09,.391,.39,.619)
    if(m.near)m.box(alabaster,u,y+.783,z-.109,.493,.078,.695)
  })
  for(const d of both){
    const u=x+d*(w/2-.412)
    m.box(cream,u,y+.432,z,.804,1.301,.93)
    m.box(alabaster,u,y+1.097,z,.977,.147,1.048)
    rosette(m,u,y+.573,z+.468,.297)
  }
}
function nave(F){
  const {m,y}=F
  const z=.667
  m.dressed(()=>mould(m,0,9.484,-.296,13.112,20.286,.878,cream),2)
  m.box(cream,0,18.4,-4.97,13.096,3.998,11.068)
  for(const x of [-5.112,-1.885,1.885,5.112]){
    const w=Math.abs(x)<2?2.95:1.51
    const b=y(x,.923),h=3.734-b
    m.archFill(0x2d2624,x,3.734,z,w*.5,w*.507,16,h+.327)
    m.arch(stone,x,3.734,z+.22,w*.51,w*.517,.225,.308,18,h+.314)
    m.arch(0x8f816d,x,3.734,z+.264,w*.5,w*.507,.043,.304,16,h+.193)
    mould(m,x,b+.037,z-.131,w+.135,.147,.546,0x98938a)
    if(!m.near)continue
    m.archFill(0x343737,x,3.734,z+.066,w*.454,w*.46,17)
    for(let j=1;j<10;j++){
      const a=j*pi/10
      m.rod(0x191818,[x,3.734,z+.091],[x+w*.484*Math.cos(a),3.734+w*.484*Math.sin(a),z+.09],.027,4)
    }
    for(const d of both){
      const u=x+d*w*.219
      mould(m,u,(b+3.734)/2,z+.048,.393*w,h-.177,.049,0x392e29)
      mould(m,u,1.034+b,z+.091,.329*w,1.444,.046,0x2f2726)
      m.rod(0x6c5140,[u-.169*w,b+.311,z+.137],[u+.169*w,b+1.738,z+.137],.043,4)
      m.rod(0x6c5140,[u+.169*w,b+.311,z+.137],[u-.169*w,b+1.738,z+.137],.043,4)
      m.ball(brass,x+d*.134,1.219+b,z+.211,.061,.061,.081,6,4)
    }
  }
  m.dressed(()=>mould(m,0,5.907,z-.293,13.221,.177,.709,alabaster),2)
  for(const x of [-3.824,0,3.824])rosette(m,x,5.253,z,.247)
  for(const d of both){
    const x=d*5.344
    m.arch(red,x,9.732,z+.099,.77,.781,.076,.113,13)
    m.archFill(0xb8b2a0,x,9.725,z,.704,.71,12,3.194)
    m.box(0x736c60,x,6.498,z+.147,1.165,.281,.523)
    // The niches, each occupied by a dark draped figure.
    if(m.near){
      const c=0x363630
      m.drum(c,x,7.826,z+.188,.369,2.443,7,.243)
      m.ball(c,x,8.672,z+.069,.419,.536,.302,7,5)
      m.ball(c,x,9.383,z+.146,.228,.33,.24,7,4)
      m.ball(0x272b28,x-.043,9.582,z+.093,.242,.194,.239,6,5)
      for(const k of both)m.rod(c,[x+k*.345,8.776,z+.11],[x+k*.187,7.798,z+.521],.144,6,.092)
    }
  }
  for(const upper of [false,true]){
    const inc=upper?1.191:1.112,count=upper?9:7,b=upper?12.547:6.872
    const half=count*inc*.5
    mould(m,0,b-.43,z-.146,2*half+.429,.617,.378,red)
    mould(m,0,b-.054,z,2*half+.739,.164,.446,clay)
    range(count,inc*(1-count)/2,inc*(count-1)/2,x=>{
      curve(m,x,b,z+.085,inc-.208,upper?3.773:3.089,red)
      if(m.near){
        mould(m,x,b-.387,z+.24,inc-.098,.432,.069,dark)
        mould(m,x,b-.387,z+.31,inc-.22,.329,.031,clay)
        rosette(m,x,b-.377,z+.347,.123)
        m.drum(frame,x+inc*.501,b+1.276,z+.221,.09,2.665,6,.079)
      }
    })
  }
  for(const x of [-3.491,0,3.491]){
    m.arch(clay,x,15.868,z+.249,1.752,1.432,.218,.143,13)
    if(m.near)m.arch(dark,x,15.87,z+.281,1.759,1.442,.046,.112,13)
    rosette(m,x,16.823,z+.089,.286)
  }
  ink(m,'МИША АНАСТАСИЈЕВИЋЪ СВОМЪ ОТЕЧЕСТВУ.',0,18.017,z+.074,11.978,.397,0x453b30,{font:'book',lit:false,stretch:true,depth:.033})
  battlement(m,0,20.411,z,13.28,.793)
  // Small dark lookout set behind the parapet with a slender weather vane.
  m.box(iron,0,21.062,-4.578,2.69,3.067,2.36)
  m.box(0x4e4841,0,22.639,-4.578,2.98,.223,2.671)
  range(5,-1.307,1.307,x=>m.box(0xe2d2b8,x,21.523,-3.379,.092,2.159,.111))
  m.rod(iron,[0,22.655,-4.51],[0,24.477,-4.51],.038,5)
  m.box(iron,0,24.173,-4.51,1.345,.052,.064)
  m.tri(iron,[.725,24.173,-4.51],[.323,24.373,-4.51],[.323,23.973,-4.51])
}
export default function build(m){
  section(m,'rektorat',plot=>{
    const a=plot(-8889430,{ref:11,end:52,h:16.843,c:cream,roof:0x73534a,finish:2})
    a.side(11,52,F=>{
      const {w,h,b}=F
      m.dressed(()=>mould(m,0,(1.633+b)/2,-.29,w,1.633-b,.976,stone),2)
      mould(m,0,1.628,.277,w,.147,.508,alabaster)
      mould(m,0,h-.16,.023,w,.323,.581,cream)
      mould(m,0,h-.405,.013,w,.129,.474,alabaster)
      if(m.near)range(83,-28.339,28.339,x=>m.arch(tint(cream,.828),x,15.932,.314,.286,.321,.086,.14,7,.162))
      for(const d of both){
        for(const k of [10,25.728]){
          const x=k*d
          mould(m,x,8.972,-.215,5.654,14.614,.536,cream)
          paired(m,x,.353)
          mould(m,x,.884,.695,1.275,.517,.04,0x77695b)
          if(m.near)range(6,x-.493,x+.493,j=>m.wall(brass,j,.882,.755,.027,.463))
        }
        const x=d*17.686,z=d===1?.44:.079
        loggia(m,x,z,d)
        for(const u of [12.864,22.526]){
          mould(m,u*d,9.445,-.092,.815,15.941,z+.572,alabaster)
          mould(m,u*d,1.525,.043,1.039,.287,.814,alabaster)
        }
        battlement(m,x,17.013,z+.138,10.617,.752)
      }
      address(m,-27.733,2.411,.383,'1')
      nave(F)
    })
    for(const [i,j,n] of [[6,8,3],[8,9,6],[9,10,2],[10,11,4],[53,69,8],[1,3,10]]){
      a.side(i,j,F=>{
        const {l,r,w,h}=F
        for(const b of [2.671,7.145,11.759])range(n,l+1.738,r-1.738,x=>curve(m,x,b,.233,1.422,2.59,clay,true))
        mould(m,0,6.108,.026,w,.254,.401,red)
        mould(m,0,5.859,.019,w,.143,.357,dark)
        mould(m,0,h-.217,.011,w,.433,.546,cream)
      })
    }
    a.rear([0,4,5,69,73],3,3.046,3.458)
  })
}
