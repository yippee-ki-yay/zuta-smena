import {pi,tau,range,cos,sin,lerp,tint} from './kit.mjs'
import {hotel,courtyards} from './waterfront-plan.mjs'
import {atSite,along,ground,sides,lit,overlay,strip,frame,glassPane,record,plant,steel} from './waterfront-kit.mjs'

const body=0xb4a68f,trim=0xd0c0a5,plaster=0xddcfb6,bronze=0x756654,cream=0xe2d6bf,
  dark=0x25252b,window=0x526076,roof=0x736e68,iron=0x3d3b3c,patina=0x60847f,linen=0xefe7d4
const levels=[7.831,11.939,16.094]
function panel(m,x,y,z,w,h,c){
  strip(m,c,x,y,z,w,h,.14)
  if(m.near){
    frame(m,tint(c,.884),x,y,z+.067,w-.117,h-.119,.067,.083)
    for(const k of sides)strip(m,plaster,x+k*w*.345,y,z+.083,.079,h*.675,.066)
  }
}
function relief(m,x,y,z,s,deep=false){
  if(!m.near)return
  m.at(x,y,z,0,()=>{
    const oval=(x,y,w,h,c)=>m.ball(c,x*s,y*s,.049*s,w*s,h*s,.165*s,6,3)
    oval(0,0,.347,.431,plaster)
    for(const k of sides){
      oval(k*.336,-.162,.174,.291,trim)
      oval(k*.54,.101,.119,.13,cream)
      if(deep){
        oval(k*.298,.36,.182,.173,cream)
        oval(k*.151,.467,.123,.136,plaster)
        m.rod(trim,[k*.187*s,-.073*s,.081*s],[k*.748*s,-.421*s,.042*s],.123*s,4,.064*s)
      }
    }
    if(deep){
      oval(0,-.515,.108,.317,cream)
      m.ball(0xb19976,0,0,.229*s,.067*s,.118*s,.096*s,5,3)
    }
  })
}
function cornice(m,w,rich){
  for(const [y,h,d,c] of [[5.569,.347,.347,trim],[5.797,.153,.473,plaster],[18.851,.232,.313,trim],
    [19.118,.312,.552,body],[19.301,.124,.721,cream],[20.369,.163,.331,trim]]){
    strip(m,c,0,y,d,w+.139,h,d+.018)
  }
  if(!m.near)return
  for(const [y,d,h] of [[5.349,.193,.072],[5.941,.319,.074],[18.628,.321,.128],[19.422,.572,.107]]){
    strip(m,plaster,0,y,d,w+.186,h,d)
  }
  if(rich)range(Math.max(3,Math.round(w/1.593)),-w/2+.437,w/2-.437,x=>{
    strip(m,trim,x,18.621,.431,.214,.536,.374)
    strip(m,cream,x,18.848,.592,.319,.116,.469)
  })
}
function sash(m,x,j,arch=false){
  const y=levels[j],w=1.344,h=2.387
  if(m.near)m.wall(0x514f4a,x,y,.036,w+.163,h+.214)
  glassPane(m,x,y-h*.5,y+h*.5,.062,w,2,m.shade(window,.131),linen,y+.647)
  if(!m.near)return
  strip(m,trim,x,y-h*.5-.076,.336,w+.314,.144,.314)
  frame(m,linen,x,y,.165,w,h,.078,.085)
  strip(m,j===1?body:plaster,x,y+h*.5+.119,.282,w+.32,.147,.254)
  if(j===2){
    if(arch)m.arch(cream,x,y+h*.5+.153,.189,w*.54,.431,.096,.142,8)
    strip(m,trim,x,y-1.483,.179,1.1,.312,.169)
    for(const k of [-2,-1,0,1,2])strip(m,plaster,x+k*.24,y-1.522,.239,.097,.32,.123)
  }
  if(j===0){
    strip(m,cream,x,9.325,.329,w+.449,.122,.311)
    for(const k of sides){
      strip(m,trim,x+k*.69,9.112,.261,.176,.293,.208)
      strip(m,plaster,x+k*.751,9.219,.341,.24,.082,.076)
    }
  }
}
function balcony(m,x,y,carved,w=2.944,d=.993){
  if(!m.near){m.box(carved?plaster:iron,x,y+.238,d/2,w,1.01,d,'b');return}
  m.box(trim,x,y-.161,d/2,w,.285,d,'b')
  m.box(plaster,x,y-.122,d,w+.127,.121,.163,'b')
  if(carved){
    strip(m,trim,x,y+.429,d,w,.874,.222)
    if(m.near){
      panel(m,x,y+.447,d+.045,w-.18,.694,plaster)
      relief(m,x,y+.391,d+.135,.579)
      for(const k of sides)m.box(body,x+k*(w-.174)/2,y+.478,d*.432,.201,1.104,d,'b')
    }
    return
  }
  for(const k of sides)m.rod(trim,[x+k*w*.284,y-.232,d*.736],[x+k*w*.284,y-.967,.053],.159,5,.112)
  for(const h of [.142,.728,1.022]){
    m.box(dark,x,y+h,d,w,.043,.049)
    for(const k of sides)m.box(dark,x+k*w/2,y+h,d/2,.055,.055,d)
  }
  range(16,x-w/2,x+w/2,u=>m.wall(iron,u,y+.524,d,.044,.949))
  range(5,x-w*.379,x+w*.379,u=>{
    m.arch(iron,u,y+.515,d+.019,.188,.212,.033,0,6)
    m.arch(iron,u,y+.515,d+.019,.188,.294,.033,0,6,0,pi,tau)
  })
}
function pediment(m,x,y,z,size=1){
  const s=size
  m.at(x,y,z,0,()=>{
    if(!m.near){m.gable(trim,0,-.11*s,.29,4.78*s,2.272*s,.643);return}
    m.box(body,0,.723*s,0,1.865*s,1.95*s,.495,'d')
    m.gable(plaster,0,1.668*s,.349,2.013*s,.435*s,.643)
    strip(m,plaster,0,.031*s,.334,1.949*s,.146*s,.648)
    for(const k of sides){
      const at=i=>[k*(.89+i*1.721)*s,(1.038*(1-i)**2-.13)*s,.165]
      let a=at(0)
      for(let j=1;j<=8;j++){
        const b=at(j/8)
        const skirt=[a,b,[b[0],-.45,b[2]],[a[0],-.45,a[2]]]
        m.face(trim,...(k>0?skirt.reverse():skirt))
        m.rod(cream,a,b,.077*s,4)
        a=b
      }
      m.rod(cream,[0,2.148*s,.424],[k*1.013*s,1.711*s,.424],.094*s,4)
      if(m.near)m.arch(plaster,k*1.389*s,.013*s,.217,.212*s,.228*s,.087*s,.093,10,0,-pi*.41,1.21*pi)
    }
    relief(m,0,.944*s,.41,1.17*s,true)
    if(m.near){
      m.ball(plaster,0,1.769*s,.423,.324*s,.421*s,.233*s,8,6)
      for(const k of sides){
        m.ball(cream,k*.277*s,1.891*s,.469,.198*s,.288*s,.118*s,6,4)
        m.ball(bronze,k*.112*s,1.811*s,.639,.061*s,.034*s,.036*s,5,3)
      }
      m.ball(trim,0,1.713*s,.657,.051*s,.122*s,.078*s,5,3)
    }
  })
}
function bay(m,x,i,w,rich,front=false){
  for(const j of [0,1,2])sash(m,x,j,i%3===0)
  if(!rich)return
  if(m.near){
    if(i%3!==1||front)relief(m,x,9.823,.183,.82,true)
    if(i%2===0||front)relief(m,x,13.927,.15,.549)
    const u=x-w/2
    if(i>0)for(const k of sides)relief(m,u+k*.329,17.835,.061,.483)
    strip(m,trim,x,17.713,.233,1.941,.13,.179)
    if(i%3===1)panel(m,x,19.852,.132,1.121,.984,trim)
  }
  if(!front&&i%4===1){
    balcony(m,x,6.534,true,2.536,.796)
    balcony(m,x,10.618,false)
    balcony(m,x,14.802,false)
  }else if(!front&&i%4===3)balcony(m,x,14.81,false,2.89,.86)
  if(front&&i===1){
    balcony(m,x,6.369,true,2.735,1.231)
    balcony(m,x,14.826,true,3.604,1.119)
    for(const k of sides)strip(m,trim,x+k*1.636,10.54,.274,.158,8.108,.174)
  }
}
function archEntry(m,x,w,b,curved,code){
  const a=Math.min(1.576,w*.387),t=curved?3.611:4.933
  if(!m.near){m.reflect(()=>m.wall(window,x,(b+4.841)*.5,.169,2*a,4.841-b));return}
  strip(m,dark,x,(t+b)*.5,.137,a*2+.186,t-b+.04,.148)
  glassPane(m,x,b+.134,t-.029,.186,a*2,2,m.shade(0x313d48,.167),dark,t-.746)
  if(curved){
    m.reflect(()=>m.archFill(0x313b41,x,t,.169,a,1.36,13))
    m.arch(dark,x,t,.224,a,1.36,.109,.173,12,t-b)
    if(m.near)strip(m,iron,x,t+.669,.277,.067,1.319,.139)
  }
  overlay(m,x,b+.198,t-.103,.208,a*2-.135,code)
  frame(m,dark,x,(b+t)*.5,.258,a*2,t-b,.102,.124)
  strip(m,bronze,x,b+.21,.291,a*2,.293,.157)
  for(const k of sides)strip(m,0xd7be8d,x+k*.124,b+1.334,.299,.031,.61,.057)
}
function flags(m){
  if(!m.near)return
  for(const k of sides)for(let j=0;j<3;j++){
    const x=k*(1.389+j*.819),top=8.288+j*.099,dx=k*(.114+j*.118)
    m.rod(dark,[x,5.71,.18],[x+dx,top,1.734],.042,6)
    m.ball(0xc4a263,x+dx,top,1.734,.071,.091,.071,6,3)
    const col=j===0?[0x664679,0x77558c,0x664679]:j===1?[0xf7f4ed,0xe4e1de,0xf7f4ed]:[0xce2c38,0x263f80,0xede9df]
    const point=(u,v)=>[x+dx+k*(u*.676+.102*sin(v*4+j)),top-v*2.866-u*.348,1.705+u*.29+.074*sin(u*7+v*4)]
    for(let i=0;i<3;i++)for(let a=0;a<7;a++){
      const t=[point(i/3,a/7),point((i+1)/3,a/7),point((i+1)/3,(a+1)/7),point(i/3,(a+1)/7)]
      m.face(col[i],...t);m.face(col[i],...t.reverse())
    }
    if(j===2)m.ball(0xf1d8bb,x+dx+.17*k,7.291,1.839,.091,.126,.036,6,3)
  }
}
function lobby(m,w){
  const b=ground(m)
  for(const k of sides)archEntry(m,k*3.528,4.071,b,false,38)
  archEntry(m,0,2.204,b,true,38)
  m.box(dark,0,3.889,1.796,w-.755,.347,3.531,'b')
  m.box(iron,0,3.778,3.571,w-.578,.383,.153)
  m.reflect(()=>m.box(0xa8b3b3,0,4.112,1.94,w-.466,.197,3.761))
  lit(m,linen,'THE BRISTOL',0,3.649,3.727,.342,.121,.967)
  if(!m.near)return
  range(23,(-w+1)/2,(w-1)/2,x=>{
    m.box(dark,x,4.181,1.918,.054,.124,3.786,'b')
    m.lit(()=>m.box(0xf4d6ae,x,3.676,3.409,.156,.053,.118))
  })
  for(const k of sides){
    const x=k*(w/2-.883)
    m.box(dark,x,(b+3.806)/2,2.849,.153,3.806-b,.201)
    record(m,x,2.849,.198,.218,3.796-b)
    m.box(steel,k*1.391,4.801,.363,.121,1.693,.521)
    m.ball(0xffe4b0,k*1.391,4.638,.645,.192,.258,.192,7,4)
    plant(m,k*1.648,1.553,1.195,dark)
    plant(m,k*5.502,1.455,1.817,dark)
    m.box(bronze,k*3.117,b+.265,1.207,1.679,.323,.797)
    m.box(0xc4a284,k*3.117,b+.663,.843,1.675,.613,.247)
    m.box(0xe6d1af,k*3.117,b+.518,1.185,1.589,.159,.711)
    record(m,k*3.117,1.201,1.681,.792,.907)
  }
  flags(m)
}
function wing(m,w,n,rich,front=false){
  const b=ground(m)
  strip(m,0x554b44,0,b+.016,.143,w,.936,.192)
  cornice(m,w,rich)
  if(m.near)for(let y=5.246;y>b+.597;y-=.424){
    m.wall(0x867865,0,y,.022,w,.031)
    strip(m,trim,0,y-.043,.039,w,.037,.036)
  }
  const dx=(w-(front?2.257:2.702))/n
  range(n,dx*(1-n)/2,dx*(n-1)/2,(x,i)=>{
    bay(m,x,i,dx,rich,front)
    if(front)return
    archEntry(m,x,dx,ground(m,x),i%4===0,[38,21,43,50][i%4])
    if(rich&&i%3===0&&m.near){
      plant(m,x-.629,1.79,1.42,dark)
      const f=x+dx*.437
      m.box(dark,f,3.002,.267,.234,1.051,.314)
      m.lit(()=>m.wall(0xffe4bc,f,3.053,.437,.143,.844))
    }
  })
  if(front){
    pediment(m,0,20.322,.165,1.093)
    lobby(m,w)
  }else if(rich){
    for(const k of sides)pediment(m,k*(w*.5-4.183),20.156,.053,.871)
    if(w>55)pediment(m,0,20.12,.17,.944)
  }
}
function turret(m,x,z){
  m.at(x,0,z,0,()=>{
    if(!m.near){
      m.lathe(trim,0,0,0,[[.038,5.041],[1.331,5.512],[1.227,19.28],[1.212,21.016]],8,pi/8,false)
      m.radial(8,1.248,0,()=>{for(const y of levels)m.reflect(()=>m.wall(window,0,y,.03,.681,2.477))})
      m.lathe(patina,0,0,0,[[1.19,20.933],[1.07,21.897],[.438,22.583],[0,22.866]],8)
      return
    }
    m.lathe(trim,0,0,0,[[.01,4.984],[.432,5.016],[.752,5.147],[1.277,5.529],[1.358,5.604],[1.358,5.887],[1.202,6.001],[1.202,18.774],[1.398,19.119],[1.415,19.394],[1.178,19.611],[1.178,20.814],[1.265,20.914],[1.147,21.056]],8,pi/8,false)
    m.radial(8,1.125,0,()=>{
      for(const j of [0,1,2]){
        const y=levels[j]
        glassPane(m,0,y-1.241,y+1.227,.036,.576,1,window,linen,y+.452)
        if(m.near)frame(m,plaster,0,y,.102,.611,2.488,.093,.105)
        if(j!==1)relief(m,0,y-1.744,.028,.431)
      }
      panel(m,0,18.269,.031,.847,.75,plaster)
      relief(m,0,20.281,.043,.441)
    })
    for(const [h,r] of [[5.82,1.381],[6.421,1.244],[10.441,1.263],[14.811,1.286],[17.591,1.271],[19.32,1.47]])
      m.drum(plaster,0,h,0,r,.121,8,r,pi/8)
    m.drum(iron,0,21.337,0,1.073,.732,16)
    m.lathe(patina,0,0,0,[[1.109,21.682],[1.055,21.909],[.894,22.173],[.643,22.446],[.273,22.577],[.056,22.613]],18)
    if(m.near)m.radial(14,0,0,()=>{
      m.rod(dark,[0,21.682,1.124],[0,22.123,.955],.023,4)
      m.rod(dark,[0,22.123,.955],[0,22.593,.21],.022,4)
    })
    m.drum(iron,0,22.796,0,.045,.774,6)
    m.ball(patina,0,22.74,0,.117,.168,.117,8,5)
  })
}
export default function bristol(m){
  atSite(m,'bristol',()=>{
    m.dressed(()=>m.plan(body,hotel,-4,19.618,roof,courtyards))
    m.plan(0x967f65,hotel,19.627,20.222,roof,courtyards)
    for(const [i,j,n,rich] of [[0,1,19,false],[3,4,4,false],[4,5,17,true],[5,6,3,true],[6,0,7,true]]){
      along(m,hotel[i],hotel[j],w=>wing(m,w,n,rich,i===5))
    }
    for(const i of [0,4,5,6])turret(m,...hotel[i])
    if(!m.near)return
    for(const g of courtyards)for(let i=0;i<g.length;i++){
      along(m,g[i],g[(i+1)%g.length],w=>{
        if(w<2.716)return
        const n=Math.round(w/3.41)
        for(const y of levels)range(n,-w/2+1.39,w/2-1.39,x=>glassPane(m,x,y-1.04,y+1.069,.1,1.121,2,window,cream))
      })
    }
  })
}

