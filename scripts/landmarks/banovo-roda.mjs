import {parcel,ribbon,entrance,word,lightbox,edge,plant,line} from './banovo-kit.mjs'
import {sin,cos,tau} from './kit.mjs'

const white=0xe4e1d7,old=0xbbb9ac,silver=0xaeada9,charcoal=0x303337
const parcel83a=[[-3618.71,3959.43],[-3610.7,4005.54],[-3600.52,4003.46],[-3580.35,4002.98],[-3571.82,3999.1]]
const parcel1=[[-3610.7,4005.54],[-3607.98,4021.12],[-3589.91,4017.25],[-3585.4,4020.41],
  [-3586.51,4010.55],[-3579.55,4009.04],[-3580.35,4002.98],[-3600.52,4003.46]]

function offices(m,w,z=.046,n=3){
  for(let j=0;j<n;j++){
    const y=6.064+j*3.679,count=Math.max(2,Math.round(w/1.524))
    m.box(j===1?0x504c48:0x454641,w*.5,y,z,w-.15,2.027,.161,'b')
    ribbon(m,j===1?0x48514f:0x404e54,w*.5,y,z+.106,w-.31,1.932,count,charcoal,.782)
    m.box(j===2?old:white,w*.5,y+1.783,z+.128,w,1.519,.347,'b')
    if(m.near){
      m.box(0x72726a,w*.5,y+1.062,z+.301,w+.034,.085,.142,'b')
      for(let i=1;i<count;i++){
        const x=.168+(w-.336)*i/count
        if(i%3===0)m.wall(0xa09d96,x,y+1.77,z+.316,.019,1.383)
        if((j*19+i*7)%13<7)continue
        // Half-closed blinds of different lengths.
        const height=.31+m.random()*1.491
        m.wall(m.shade(0x9e9b8b,.13),x-(w-.32)/(2*count),y+.938-height/2,z+.147,(w-.32)/count-.09,height)
      }
    }
  }
  m.box(charcoal,w/2,4.418,z+.091,w,1.197,.34,'b')
  m.box(white,w/2,4.477,z+.267,w,1.059,.154,'b')
}

function cinema(m){
  const blue=0x274383,red=0xe5524b
  m.box(white,0,5.624,.201,7.24,1.897,.471,'b')
  m.box(0x303e60,0,4.68,.27,7.29,.128,.559,'b')
  m.lit(()=>{
    const arc=Array.from({length:m.near?22:12},(_,i)=>i)
    const p=arc.map((_,i)=>[.682*cos(tau*(.19+.795*i/(arc.length-1))),.682*sin(tau*(.19+.795*i/(arc.length-1)))])
    line(m,blue,p,-1.938,5.641,.483,1,.138)
    line(m,blue,[[-.663,.178],[-.459,.127],[-.301,.158],[-.128,.159],[.03,.067],[.321,.051]],-1.938,5.641,.491,1,.119)
    m.wall(blue,.284,5.104,.479,4.421,.347)
    word(m,red,'RODA',.585,5.389,.515,.862,.206,1.137)
    if(m.near)word(m,0xe3e5ee,'CINEPLEX',1.031,5.017,.509,.196,.149,1.256)
  })
  ribbon(m,0x636e71,0,7.715,.055,7.151,2.181,7,silver,0)
  for(const y of [8.929,11.786]){
    m.box(white,0,y,.57,7.555,.306,1.776,'b')
    m.box(0x827c73,0,y+.176,.641,7.602,.084,1.884,'b')
  }
  ribbon(m,0x494f55,0,10.357,.041,6.802,2.178,6,old,0)
}

function posters(m,w=4.1){
  m.box(0x302b28,0,2.359,.053,w+.126,2.773,.16,'b')
  // Graphic cinema one-sheet of a taxi under the Ada bridge.
  m.wall(0x152533,0,2.359,.166,w,2.618)
  m.wall(0xc97748,0,2.135,.183,w,.826)
  const moon=[-.217*w,2.648,.199],r=.495
  for(let i=0;i<16;i++){
    const pt=j=>[moon[0]+r*cos(tau*j/16),moon[1]+r*sin(tau*j/16),.199]
    m.tri(0xe7c379,moon,pt(i),pt(i+1))
  }
  m.wall(0x3b3535,0,1.849,.209,w,.228)
  m.wall(0x3b3535,.17*w,2.525,.217,.106,1.311)
  for(let i=-5;i<=3;i++)line(m,0x30282b,[[.17*w,3.164],[w*(.17+i*.111),1.916]],0,0,.226,1,.028)
  m.lit(()=>word(m,0xfbe6bf,'TAXI',-.256,1.197,.232,.46,.195))
  for(const s of [-1,1]){
    m.rod(0x60544b,[s*w*.315,3.85,.074],[s*w*.315,4.081,.58],.033,5)
    m.box(0x2f322f,s*w*.315,4.07,.648,.264,.132,.316)
    m.lit(()=>m.box(0xe2d592,s*w*.315,3.997,.649,.201,.041,.256,'t'))
  }
}

export default function build(m){
  parcel(m,-3600,3996,parcel83a[0],parcel83a[1],(map,grade)=>{
    const a=parcel83a.map(map),b=parcel1.map(map)
    // Single exterior shell for the joined footprints. The three-stepped
    // cinema end is a cantilever, with a walk-through lobby underneath.
    const shell=[a[0],b[1],b[2],b[3],b[4],b[5],a[3],a[4]]
    const lower=[a[0],b[1],b[2],b[3],b[4],[51.7,-22.79],[51.39,-29.97],a[3],a[4]]
    m.plan(0xbab7ae,lower,-1.89,6.381)
    m.plan(0xd8d6cc,shell,6.374,12.229,0x827d74)
    // Close the soffit all the way to the diagonal rear wall of the lobby.
    const soffit=([x,z])=>[x,6.371,z]
    m.face(0x777977,soffit(a[3]),soffit(b[5]),soffit(b[4]),soffit(lower[5]))
    m.plan(0xc7c5ba,a,12.217,15.368,0x797775)
    m.plan(0xbbb9b3,[b[0],b[1],b[2],b[3],b[4],b[6],b[7]],12.211,14.52,0x706d68)
    m.plan(charcoal,a,15.327,15.657,0x64645c)
    m.at(.17,0,0,0,()=>offices(m,46.48))
    m.at(46.776,0,0,0,()=>offices(m,15.871))
    m.box(0x3e4041,23.451,15.556,.386,47.987,.957,1.389)
    m.box(0x666663,23.451,16.045,.397,48.03,.149,1.497,'d')
    m.box(0x464549,54.632,15.344,.111,16.458,.417,.822)
    m.box(0x535453,27.942,16.375,-7.475,26.71,1.583,9.934,'d')
    m.box(0x636466,27.942,17.206,-7.475,27.117,.217,10.383,'d')
    // Rounded stairwell gives the complex its skyline at the tram junction.
    const stair=46.495
    m.box(0xf2eee4,stair,10.216,-1.342,3.948,20.877,4.584,'d')
    m.lathe(white,stair,0,.591,[[1.997,-1.412],[1.997,19.896],[2.24,19.896],
      [2.24,20.185],[2.075,20.185],[2.075,20.551],[0,20.551]],m.near?24:12)
    for(const s of [-1,1])m.box(0x37373b,stair+s*1.458,10.068,2.03,.428,19.7,.864,'bd')
    if(m.near){
      m.at(stair,0,2.593,0,()=>{
        m.box(0x292d35,0,10.615,.095,1.773,18.615,.325,'bd')
        ribbon(m,0x3b4b51,0,10.665,.291,1.648,18.146,2,0x24262d,0)
        for(let i=0;i<16;i++)m.wall(0x525454,0,2.371+i*1.098,.361,1.81,.075)
      })
      for(let j=0;j<2;j++)for(let i=0;i<6;i++){
        const x=19.3+i*4.58,y=5.42+3.68*j
        if((i+j*3)%4===0)continue
        m.box(0xb9b8ac,x,y,.535,.877,.577,.43,'b')
        m.wall(0x504e4c,x+.118,y,.775,.457,.367)
        for(let k=-2;k<=2;k++)m.wall(0x9f9d97,x+.118,y+k*.059,.785,.434,.024)
      }
      for(let i=0;i<4;i++)m.rod(0xddd8ce,[29+i*4,16,-3.167],[29+i*4,17.981+(i%2)*1.23,-3.167],.042,5)
    }
    // The ground floor addresses begin beside the service road on Požeška.
    ribbon(m,0x36444b,22.358,1.792,.118,43.937,4.126,25,charcoal,.697)
    ribbon(m,0x3c4542,55.014,1.775,.104,14.837,4.159,8,charcoal,.75)
    for(const [x,w]of [[14.925,2.244],[29.756,2.741],[38.997,2.462],[43.596,1.866],[51.503,2.719]]){
      const y=grade(x,0)
      entrance(m,x,y,.27,w,2.72,0x959893)
    }
    lightbox(m,14.836,3.342,.346,7.086,.971,0x6d3c3a,'PROMETEJ',0xf4ead9,.425)
    lightbox(m,29.707,3.343,.358,8.609,.98,0x4b4e51,'METROPOLITAN',0xe4d9d4,.415)
    lightbox(m,38.27,3.396,.359,7.129,.916,0xc33135,'UNICREDIT',0xf9f1e5,.421)
    m.box(0xe7e5db,42.191,4.48,.538,4.731,1.093,.286,'b')
    if(m.near){
      word(m,0x292831,'ГАЛЕРИЈА 73',42.191,4.333,.759,.346,.148,1.047)
      m.lit(()=>m.wall(0xf2deba,42.191,5.021,.737,4.599,.046))
      for(let i=0;i<8;i++){
        const x=2.511+i*5.897
        m.box(0x8d8b81,x,1.741,.218,.237,4.227,.397,'bd')
      }
      for(const x of [3.17,18.318,49.683,57.611])plant(m,x,grade(x,1.557)-.045,1.557,2.377)
      m.box(charcoal,53.809,3.341,.687,10.644,.323,1.681,'b')
      for(let i=0;i<5;i++)m.lit(()=>m.wall(0xf9e3ba,49.231+i*2.265,3.269,1.552,1.645,.06))
    }
    // Blagoja Parovića side, continuing up the hill towards Orfelinova.
    edge(m,b[1],b[2],len=>{
      offices(m,len,.047,2)
      ribbon(m,0x566365,len/2,2.285,.12,len-.514,3.06,9,silver,.712)
      m.box(0x746659,len/2,12.485,.192,len+.071,.203,.529,'b')
      for(const x of [3.459,8.867,14.921])m.box(0xe4e0d8,x,6.408,.245,.394,12.59,.369,'bd')
      lightbox(m,8.617,4.401,.49,7.839,1.17,0x344473,'RODA CINEPLEX',0xf0ece1,.432)
      if(m.near)m.at(14.933,1.526,.541,0,()=>posters(m))
    })
    edge(m,b[2],b[3],len=>{
      m.box(white,len/2,7.374,.074,len,13.897,.183,'bd')
      ribbon(m,0x536060,len/2,11.015,.207,len-.172,2.341,4,0x755247,0)
    })
    edge(m,b[3],b[4],len=>{
      m.box(white,len*.5,7.149,.071,len,14.604,.188,'bd')
      for(const x of [.084,len-.111])m.box(0x714c38,x,7.164,.197,.118,14.78,.168,'bd')
      if(m.near)m.at(5.074,2.84,.242,0,()=>posters(m,5.82))
    })
    edge(m,b[4],b[5],len=>{
      const y=grade(...b[4])+.942
      m.at(len/2,y-1.381,0,0,()=>cinema(m))
      m.box(0x9a968c,len/2,y-1.37,-2.55,len,2.734,5.21,'d')
      m.box(0x334352,len/2,6.377,-2.535,len,.157,5.512,'t')
      ribbon(m,0x3e5054,len*.5,y+1.433,-3.888,len,2.79,5,charcoal,.79)
      entrance(m,len/2,y,-3.749,2.683,2.666)
      for(let i=0;i<7;i++)m.box(0xa29d92,len*.5,y-1.071-.154*i,.218+i*.377,len-.846,2.148,.394,'bd')
      for(const s of [-1,1]){
        const x=len/2+s*(len-.406)*.5
        m.box(old,x,y-.622,1.262,.386,2.28,2.947,'d')
        m.box(white,x,y+.581,1.262,.423,.127,3.032,'d')
        if(m.near)m.lit(()=>m.box(0xffe4bb,x-s*1.631,6.281,-1.434,.61,.088,1.882,'t'))
      }
    })
    edge(m,a[4],a[0],len=>{
      for(let j=0;j<3;j++)ribbon(m,0x5b6766,len*.5,6.321+3.568*j,.076,len-4.211,1.961,29,0x766961,.703)
      for(let i=0;i<8;i++)m.box(0xacaca3,.52+i*(len-1.04)/7,8.167,.131,.506,14.704,.544,'bd')
      m.box(0x57585a,len*.5,15.462,.262,len,.498,.682,'b')
    })
  })
}
