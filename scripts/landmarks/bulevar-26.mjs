// The Dragoljub Marinković endowment at Bulevar 26 / Resavska. The
// chamfered ground-floor plan turns into a curved window bay overhead.
import {pi,sin,cos,range} from './kit.mjs'
import {directions,label,pane,glazingBar,unit,plate,rail,jewelry,planter,rear} from './bulevar-detail.mjs'
import {display} from './storefront.mjs'
const plaster=0xddcdb3,dust=0xc2ad91,limestone=0xe6d9bf,shale=0x71695f
const window=0x576676,oldWhite=0xd9d7ca,iron=0x3c3a35,pearl=0xeee6da
const front=17.283,ground=4.966,top=20.216
const r=3.507,cx=-19.065+r,cz=-r
const corner=t=>[cx-r*cos(t*pi/2),cz+r*sin(t*pi/2)]
const arc=Array.from({length:10},(_,i)=>corner(i/9))
const footprint=[[17.468,-10.031],[-3.614,-10.073],[-3.654,-12.269],[-19.062,-12.207],...arc,[front,0]]
const rough=0x54514f

function pilaster(m,x){
  m.box(0xcdbca4,x,13.99,.177,.562,9.647,.513,'b')
  m.box(limestone,x,13.996,.439,.427,9.654,.119,'b')
  m.box(dust,x,9.219,.174,.773,.315,.621,'b')
  m.box(limestone,x,18.476,.238,.814,.223,.682,'b')
  if(!m.near)return
  m.box(plaster,x,18.247,.351,.698,.273,.536,'b')
  for(const s of directions){
    m.box(dust,x+s*.191,13.767,.498,.034,8.822,.03,'btd')
    m.rod(dust,[x+s*.296,18.211,.518],[x+s*.296,18.211,.693],.169,10,.184,true)
    m.rod(limestone,[x+s*.296,18.211,.695],[x+s*.296,18.211,.723],.103,8,.109,true)
    m.rod(0xa59176,[x+s*.296,18.211,.724],[x+s*.296,18.211,.751],.058,7,.049,true)
  }
  m.box(dust,x,18.627,.283,.904,.089,.76,'b')
}

function upperBay(m,x,k,edge=false){
  const center=k===3||k===7
  for(let i=0;i<3;i++){
    const y=[10.936,14.382,17.391][i]
    const h=i===2?1.999:center&&i===1?2.452:2.091
    const blind=(k+i*4)%7===1||(k===1&&i===0)||(k===8&&i===1)
    pane(m,x,y,.019,1.267,h,2,k%3?oldWhite:0xbdb9ae,window,.279,blind)
    if(m.near&&i<2){
      m.box(dust,x,y+h/2+.141,.094,1.551,.109,.166,'b')
      m.box(0xf3dfc1,x,y+h/2+.244,.081,1.653,.084,.181,'b')
      if(k===3||k===6||k===1)m.box(dust,x,y-h/2-.086,.113,1.511,.088,.241,'b')
      if((k*3+i)%5===0)unit(m,x+.921,y-.65,.119)
    }
  }
  if(center){
    m.box(dust,x,13.083,.394,1.693,.21,.837,'b')
    rail(m,x,13.201,.793,1.619,.813,iron,.154)
    if(m.near){
      for(const s of directions){
        m.at(x+s*.803,13.207,.419,-s*pi/2,()=>rail(m,0,0,0,.697,.813,iron,.152))
        m.rod(dust,[x+s*.515,12.684,.16],[x+s*.527,13.036,.647],.079,5,.115)
      }
    }
  }else if(m.near&&!edge){
    m.ball(dust,x,12.793,.087,.251,.23,.054,9,4)
    m.ball(plaster,x,12.793,.122,.163,.152,.061,9,4)
  }
}

function raisedBay(m,x,w){
  m.box(plaster,x,6.981,.138,w,3.978,.421,'b')
  m.box(dust,x,5.241,.083,w,.318,.413,'b')
  m.box(limestone,x,5.983,.229,w,.104,.484,'b')
  pane(m,x,7.36,.371,1.505,2.513,2,0xe2dfd3,0x596973,.319)
  if(!m.near)return
  m.box(dust,x,6.048,.404,1.764,.115,.214,'b')
  for(const s of directions){
    m.box(0xc4b69f,x+s*.859,7.321,.398,.115,2.561,.148,'b')
    m.box(limestone,x+s*.868,8.629,.417,.152,.128,.211,'b')
  }
  m.box(plaster,x,8.881,.311,1.87,.141,.205,'b')
}

function longFace(m,w,n,side=false){
  const gap=w/n
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*gap
    raisedBay(m,x,gap)
    upperBay(m,x,i,side)
    if(i>0)pilaster(m,x-gap/2)
    else pilaster(m,x-gap/2+.156)
    if(m.near&&!side&&[0,3,6,9].includes(i))unit(m,x-.957,6.51,.448)
  }
  pilaster(m,w*.5-.143)
  const band=(col,y,h,d)=>m.box(col,0,y,d/2-.025,w+.022,h,d,'b')
  band(dust,5.011,.265,.26)
  band(dust,8.993,.175,.547)
  band(limestone,9.143,.134,.739)
  band(0xcfb997,9.263,.121,.832)
  band(0x948772,18.803,.175,.466)
  band(limestone,18.948,.116,.547)
  band(plaster,19.572,1.116,.457)
  band(0x998973,20.174,.156,.611)
  band(limestone,20.327,.167,.831)
  band(dust,20.461,.102,1.034)
  band(0x675d55,20.554,.076,1.061)
  if(m.near){
    range(n*4,-w/2+.204,w/2-.204,x=>{
      m.box(0xbfac91,x,9.05,.541,.229,.178,.215,'btd')
      m.box(0xb9aa95,x,20.127,.553,.261,.177,.158,'btd')
    })
    for(const y of [5.857,16.118])band(dust,y,.087,.219)
    if(!side){
      for(const x of [-w/2+2.465,w/2-.183]){
        m.rod(0x958e83,[x,5.193,.584],[x,20.24,.592],.063,6)
      }
      m.box(0xd4bea0,0,19.525,.414,17.628,.734,.161,'b')
      label(m,0x90785e,'ЗАДУЖБИНА ДРАГОЉУБА МАРИНКОВИЋА',0,19.343,.536,.354,.117)
    }
  }
}

function drum(m){
  for(let i=0;i<9;i++){
    const [x,z]=arc[i],[u,v]=arc[i+1]
    const width=Math.hypot(x-u,z-v)
    m.at((x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x),()=>{
      for(const [col,y,h,d] of [[dust,5.086,.289,.199],[plaster,5.649,.92,.33],[limestone,6.051,.176,.509],
        [dust,8.98,.153,.467],[limestone,9.176,.237,.66],[dust,15.567,.183,.322],[limestone,15.771,.239,.562],
        [dust,16.19,.282,.689],[limestone,18.926,.167,.57],[plaster,19.571,1.172,.441],
        [dust,20.172,.146,.629],[limestone,20.344,.147,.828],[shale,20.488,.112,.969]]){
        m.box(col,0,y,d/2-.027,width*(1+d/r),h,d,'b')
      }
    })
  }
  for(const f of [.162,.5,.838]){
    const [x,z]=corner(f)
    m.at(x,0,z,(1-f)*pi*.5,()=>{
      const center=f===.5
      const w=center?1.124:.669
      for(const [y,h] of [[7.414,2.391],[10.943,2.117],[14.139,2.669],[17.485,2.019]]){
        pane(m,0,y,.071,w,h,center?2:1,oldWhite,0x444f59,.245,y>10&&y<12)
        if(m.near&&center&&y>14&&y<16)rail(m,0,12.795,.378,1.275,.832,iron,.155)
      }
      if(center){
        m.gable(shale,0,9.276,.674,2.535,.653,.481,plaster)
        m.gable(dust,0,9.277,.701,2.086,.499,.035)
        m.box(limestone,0,9.203,.524,2.63,.113,.389,'b')
      }
      for(const s of directions){
        m.box(plaster,s*(w*.5+.137),7.438,.139,.196,2.737,.243,'b')
        m.box(plaster,s*(w*.5+.137),17.494,.148,.212,2.383,.295,'b')
      }
    })
  }
}

function mitic(m){
  // Three unequal bays. The last has a white overdoor and a silver frame.
  m.box(rough,0,2.171,-.877,10.553,5.57,.141,'b')
  m.box(rough,0,4.806,-.328,10.673,.348,.976,'b')
  for(let j=0;j<3;j++){
    const x=[-3.227,.132,3.407][j],w=[2.791,2.55,2.579][j]
    const trim=j===2?0xe0e0d8:0x28282a,gold=j===2?0x262729:0xf6d48d
    m.at(x,.302-.086*j,.068,0,()=>{
      m.reflect(()=>m.wall(0x938977,0,3.759,-.114,w,.973))
      m.box(trim,0,3.018,-.025,w,.579,.214,'b')
      if(j===1){
        for(const s of directions)glazingBar(m,s*w*.248,1.369,-.115,w*.491,2.748,trim)
      }else jewelry(m,w,2.719,j)
      if(!m.near)return
      m.lit(()=>label(m,gold,'MITIĆ',0,2.888,.105,.306,.168,0,1.163))
      for(const k of directions){
        m.box(trim,k*w/2,2.12,-.023,.108,4.227,.181,'b')
        m.box(0x383635,k*w*.244,4.288,.116,.39,.073,.469,'b')
        m.lit(()=>m.box(0xffefce,k*w*.244,4.246,.141,.271,.037,.274,'b'))
      }
      m.box(trim,0,4.197,-.088,w,.094,.19,'b')
      if(j===2)glazingBar(m,.722,1.364,.056,1.092,2.713,trim)
      if(j===0){
        m.lit(()=>m.wall(0xe9c795,0,3.668,-.087,.83,.074))
        for(let i=0;i<6;i++)m.rod(0xd5b05c,[0,4.149,-.063],[.281*sin(i),3.712,-.058],.017,4)
      }
    })
  }
  for(const x of [-5.056,-1.458,1.763,4.979]){
    m.box(rough,x,2.119,-.288,.552,5.541,.764,'b')
    planter(m,x,.193-.03*x,.333,0x216244,1.097)
  }
}

function books(m){
  m.box(0x493e36,0,2.021,-.72,6.076,5.659,.239,'b')
  m.box(rough,0,4.742,-.162,6.187,.546,.737,'b')
  const blue=0x2e3b64
  m.box(blue,0,3.757,.041,6.141,1.436,.359,'b')
  if(!m.near)return
  m.lit(()=>{
    label(m,0xfff3db,'ПРОДАВНИЦА',.202,3.932,.246,.246,.171)
    label(m,0xfff3db,'СРПСКЕ ПРАВОСЛАВНЕ ЦРКВЕ',.23,3.381,.246,.198,.171,0,1.072)
  })
  m.rod(0xc59542,[-2.646,3.797,.238],[-2.646,3.797,.259],.271,9,.259,true)
  m.box(0xe6d8ba,-2.645,3.849,.28,.084,.638,.054,'b')
  m.box(0xe6d8ba,-2.645,3.97,.28,.364,.081,.057,'b')
  m.reflect(()=>m.wall(0x493e38,0,1.32,-.56,5.931,3.592))
  glazingBar(m,0,1.498,.014,1.17,3.009,0x674a32)
  for(const s of directions){
    const u=s*1.791
    m.box(0x8a673c,u,2.927,-.246,2.241,.143,.594)
    m.box(0x654a38,u,.226,-.187,2.276,.532,.399,'b')
    for(let j=0;j<4;j++){
      const y=.553+j*.566
      m.box(0x735232,u,y,-.181,2.297,.069,.433,'b')
      range(5,u-.899,u+.899,(x,k)=>{
        const c=[0x6a2c25,0xb39a67,0x243c3a,0x86613d,0x3f3947][(k+j)%5]
        const h=.224+m.random()*.194
        m.box(c,x,y+h/2+.04,-.156,.331,h,.163,'bd')
        m.wall(0xd0b977,x,y+h*.391,-.059,.19,.022)
        if((k+j)%3===1){
          m.wall(0xe4c780,x,y+h*.751,-.057,.028,h*.36)
          m.wall(0xe4c780,x,y+h*.825,-.054,.117,.028)
        }else{
          m.wall(0xb79967,x,y+h*.751,-.054,.159,h*.377)
          m.wall(0x9e784d,x,y+h*.736,-.044,.114,h*.294)
        }
      })
    }
    for(const a of [-1,0,1])m.box(0x63442c,u+1.173*a,1.538,.028,.08,2.933,.083,'b')
  }
}


function archway(m){
  m.box(rough,0,2.158,-.293,2.642,5.628,.633,'b')
  m.box(rough,0,4.759,-.306,2.691,.513,.854,'b')
  m.archFill(0x252628,0,2.884,.052,.872,.925,14,2.877)
  m.arch(0x3a3937,0,2.884,.196,.873,.924,.143,.164,15,2.889)
  if(!m.near)return
  m.arch(0x777169,0,2.884,.231,1.073,1.163,.051,.21,15,2.917)
  for(const s of directions){
    glazingBar(m,s*.422,1.447,.06,.811,2.756,iron)
    m.box(0x797267,s*.919,2.794,.186,.303,.097,.245)
  }
  range(9,-.774,.774,x=>m.wall(iron,x,3.231,.119,.034,.71))
  m.box(shale,0,.105,.17,1.925,.182,.535)
  m.box(0xbba37a,-1.178,1.59,.169,.231,.504,.161)
  plate(m,1.15,2.27,.207,'26')
}

function fashion(m){
  const black=0x29292c
  m.box(black,0,3.738,-.317,12.76,2.173,.865,'b')
  m.box(rough,0,-.422,-.382,12.686,1.063,.917,'b')
  if(m.near){
    m.lit(()=>label(m,pearl,'PERLA',0,3.278,.142,.511,.095,0,1.451))
    m.lit(()=>label(m,pearl,'BRAND',0,3.049,.143,.132,.118,0,1.721))
    for(let j=0;j<3;j++){
      const x=[-4.517,-.876,4.927][j]
      m.at(x,-.259,-.986,0,()=>display(m,j===2?2.81:3.574,j,.994,'fashion'))
    }
    for(const s of directions)glazingBar(m,2.129+s*.597,1.272,.018,1.173,3.029,black)
  }else m.reflect(()=>m.wall(0x555451,0,1.386,-.021,12.373,3.211))
  for(const x of [-6.24,-2.668,.929,3.478,6.264])m.box(black,x,1.392,.016,.211,3.705,.225,'b')
}

function resavska(m){
  // LED sign over the splayed corner. The panel art is a local geometric
  // illustration, separate from the neighbouring LED and black storefront.
  function panel(w,j){
    const midnight=0x28233c
    m.box(0x242328,0,1.706,-.395,w,5.532,.917,'b')
    m.lit(()=>m.wall(midnight,0,3.768,.093,w-.059,1.419))
    m.wall(0xb87735,0,1.821,.099,w-.138,2.123)
    if(!m.near)return
    if(j===1){
      m.lit(()=>label(m,0xffc861,'MOZZART',0,3.693,.123,.269,.168))
      m.lit(()=>label(m,0xc3bbd9,'SPORT',.499,3.372,.124,.131,.127,.166))
    }
    for(let i=0;i<3;i++){
      m.wall(i===1?0x8e4539:0x5a352e,(i-1)*.526,1.843,.125,.513,.699)
      m.lit(()=>label(m,0xf8d99c,'7',(i-1)*.523,1.651,.142,.396,.256,.097))
    }
    for(const s of directions)for(let i=0;i<5;i++){
      const x=s*(w/2-.096)-s*i*.052
      m.lit(()=>m.rod([0xe4a15e,0xce7042,0xd8b48a,0xfc973d,0xb77e59][i],[x,3.142,.131],[s*(w*.5-.106)-s*i*.027,4.357,.129],.021,4))
    }
    if(j!==1){
      const gold=0xe4ad4c
      m.rod(gold,[0,3.759,.136],[0,3.759,.171],.456,12,.456,true)
      m.rod(0x815336,[0,3.757,.183],[0,3.757,.196],.37,12,.36,true)
      m.lit(()=>label(m,0xf9e6bf,'M',0,3.531,.217,.428,.144))
    }
  }
  m.at(-18.174,.459,-1.112,.895,()=>panel(2.851,1))
  m.at(-16.084,.441,0,0,()=>panel(2.417,0))
  m.at(-19.065,.417,-3.774,pi/2,()=>panel(3.118,2))
  m.at(-19.065,.38,-8.748,pi/2,()=>{
    const dark=0x262528,gold=0xc59347
    m.box(dark,0,1.83,-.408,6.918,5.41,.936,'b')
    m.reflect(()=>m.wall(0x333637,0,1.598,.091,6.757,2.873))
    if(!m.near)return
    m.lit(()=>label(m,0xf4bd48,'MOZZART',0,3.52,.154,.483,.186,0,1.259))
    for(const s of directions){
      m.rod(gold,[s*1.352,.037,.114],[s*3.095,3.366,.118],.076,5)
      glazingBar(m,s*.623,1.504,.151,1.138,2.797,dark)
      m.box(gold,s*1.217,1.527,.219,.103,3.044,.127,'b')
    }
    m.box(gold,0,3.077,.185,2.543,.132,.179,'b')
  })
}

export default function endowment(m){
  m.at(0,0,0,-2.4381126,()=>{
    m.plan(0x544f49,[[17.468,-10.031],[-3.614,-10.073],[-3.654,-12.269],[-17.994,-12.223],[-17.997,-2.906],[-16.235,-1.124],[17.283,-1.124]],-2.069,ground+.032)
    m.plan(plaster,footprint,ground,top,0x8d8174)
    m.at((front+cx)*.5,0,0,0,()=>longFace(m,front-cx,11))
    m.at(-19.064,0,(-12.207+cz)/2,pi/2,()=>longFace(m,12.207+cz,3,true))
    drum(m)
    m.at(-9.547,0,0,0,()=>mitic(m))
    m.at(-3.003,.053,0,0,()=>archway(m))
    m.at(1.332,-.027,0,0,()=>books(m))
    m.at(10.877,0,0,0,()=>fashion(m))
    resavska(m)
    rear(m,footprint,[0,2],4,7.256,3.427,window)
    // A shallow hipped roof behind the overhanging eaves.
    const a=[-18.859,top,-11.97],b=[17.365,top,-9.956],c=[17.224,top,-.143],d=[-16.086,top,-.131]
    const l=[-13.237,top+1.843,-5.725],h=[12.92,top+1.843,-5.439]
    m.face(shale,d,c,h,l)
    m.face(shale,b,a,l,h)
    m.tri(shale,c,b,h)
    m.tri(shale,a,d,l)
    if(m.near){
      for(const x of [-14,-9.53,4.638,13.681]){
        m.box(0x9a7865,x,top+1.352,-6.211,.515,2.718,.645)
        m.box(0x746155,x,top+2.749,-6.201,.627,.159,.774)
      }
      m.rod(0x7d7668,[-10.223,top,-5.238],[-10.241,top+4.573,-5.239],.031,5)
    }
  })
}

