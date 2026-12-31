// The coordinates here are the game's surveyed metres, including corners
// and stepped returns. The builders use metres across a face as seen from
// the pavement. Ordinates are above that building's reference threshold.
import {range,pi,tint,mix} from './kit.mjs'
import {ground,survey,opening} from './ground.mjs'
import {ink} from './inscriptions.mjs'
import {ac,door,glassPanel,hotelLamp,menu,rail,lampRow} from './madera-kit.mjs'
import {plant} from './terazije-east-detail.mjs'
import {anchors,parcels} from './vasina-cadastre.mjs'
export {ac,door,glassPanel,hotelLamp,menu,rail,plant,ink,range,pi,tint,mix,lampRow}
export const light=0xeee8dd,stone=0xd3c4ad,shade=0x776d62,iron=0x2b3037,zinc=0x726e65,brass=0xb69561,walnut=0x644531
export const both=[-1,1],blue=0x25568b,cream=0xfff9e8,night=0x303d45
export function section(m,slug,fn){
  const [x,z]=anchors[slug]
  survey(m,x,z)
  const g=(u,v)=>ground(u,v)-ground(x,z)+.02
  m.at(-x,0,-z,0,()=>fn((...args)=>building(m,g,...args),g))
}
export function building(m,g,id,o){
  const [loop,...holes]=parcels[id]
  const {h,c,finish=0,roof=0x73665b,ref=0}=o
  const p=i=>loop[(i+loop.length)%loop.length]
  const floor=(g(...p(ref))+g(...p(o.end??ref+1)))/2
  const b=Math.min(...loop.map(a=>g(...a)))-floor-.77
  const levels=h+floor
  if(!o.manual)m.dressed(()=>m.plan(c,loop,b+floor,levels,roof,holes),finish)
  const side=(i,j,fn)=>{
    const a=p(i),b1=p(j),x=(a[0]+b1[0])/2,z=(a[1]+b1[1])/2
    const dx=b1[0]-a[0],dz=b1[1]-a[1],w=Math.hypot(dx,dz)
    const y=(u=0,d=0)=>g(x+(dx*u-dz*d)/w,z+(dz*u+dx*d)/w)-floor
    const yaw=Math.atan2(dz,dx)
    m.at(x,floor,z,yaw,()=>fn({m,w,h,b,c,y,l:-w/2,r:w/2,yaw,i}))
  }
  // Small courtyard openings remain subordinate to the street elevations.
  function rear(ids,num=3,pitch=3.5,first=2.12){
    for(const i of ids)side(i,i+1,({w})=>{
      const cols=Math.max(1,Math.floor(w/pitch))
      for(let j=0;j<num;j++)range(cols,(-w+w/cols)/2,(w-w/cols)/2,(x,k)=>{
        if(w<1.26||first+j*(h-first)/(num+.1)>h-.73)return
        const span=Math.min(1.35,w/cols*.57)
        const [u,size]=opening(m,x,first+j*(h-first)/(num+.1),.052,span,1.62)
        if(size<.45)return
        m.reflect(()=>m.wall(m.shade(0x434951,.22),x,u,.052,span,size))
        if(m.near){
          m.wall(0xada599,x,u,.073,.058,size)
          m.box(zinc,x,u-size/2-.03,.06,span+.15,.077,.18,'bd')
          if(j>0&&(j*3+k*7+i)%15===1)ac(m,x+.29,u-1.21,.028,.734)
        }
      })
    })
  }
  return {side,rear,p,loop,b,top:levels,floor,holes}
}
export function mould(m,x,y,z,w,h,d,c=light){
  m.box(c,x,y,z+d*.5,w,h,d,'b')
}
export function crown({m,w,h,c},height=h,col=c,depth=.3){
  mould(m,0,height-.143,-.044,w+.12,.29,depth,col)
  if(m.near){
    mould(m,0,height-.357,0,w+.063,.106,depth*.745,tint(col,.78))
    mould(m,0,height-.475,0,w+.04,.073,depth*.67,col)
    mould(m,0,height-.009,0,w+.136,.044,depth+.026,zinc)
  }
}
export function tympanum(m,x,y,z,w,h,c=light){
  m.tri(c,[x-w*.5,y,z],[x+w*.5,y,z],[x,y+h,z])
  if(!m.near)return
  m.tri(tint(c,.82),[x-w*.346,y+.054,z+.013],[x+w*.346,y+.054,z+.013],[x,y+h*.807,z+.013])
  for(const s of both){
    const a=x+s*(w*.5+.04)
    m.rod(c,[a,y,z+.027],[x,y+h+.009,z+.027],.061,4)
  }
  mould(m,x,y,z-.13,w+.17,.136,.24,c)
}
export function sill(m,x,y,z,w,h,trim=light){
  mould(m,x,y-h/2-.138,z,w+.312,.114,.119,tint(trim,.8))
  mould(m,x,y-h/2-.064,z,w+.384,.107,.245,trim)
}
// The glass sits behind a dark reveal and projecting plaster returns.
// A transom, roller blind and balcony are selected per actual bay.
export function sash(m,x,y,z,w,h,opt={}){
  const {frame=light,trim=frame,n=2,fan=false,arch=0,brow=false,pediment=false}=opt
  ;[y,h]=opening(m,x,y,z,w,h)
  if(h<arch+.52)return false
  const bot=y-h/2,top=y+h/2-arch
  const opaque=opt.blind??0
  const glazing=opt.glass??m.shade([0x33404c,0x494746,0x495460,0x313d46][Math.floor(m.random()*4)],.09)
  m.reflect(()=>{
    if(arch)m.archFill(glazing,x,top,z+.022,w/2,arch,m.near?10:6,top-bot)
    else m.wall(glazing,x,y,z+.022,w,h)
  })
  if(!m.near)return true
  if(arch){
    m.arch(trim,x,top,z+.103,w/2,arch,.111,.098,12,top-bot)
    if(fan)for(let i=1;i<6;i++){
      const theta=i*pi/6
      m.rod(frame,[x,top,z+.064],[x+w*.5*Math.cos(theta),top+arch*Math.sin(theta),z+.064],.023,4)
    }
  }else{
    m.wall(0x343131,x,y,z+.009,w+.13,h+.119)
    m.wall(frame,x,top-.026,z+.067,w,.061)
    if(opt.reveal)for(const d of both)mould(m,x+d*(w/2+.107),y-.016,z,w*.069,h+.231,.124,trim)
  }
  for(const s of both)mould(m,x+s*(w/2-.026),(top+bot)/2,z+.017,.067,top-bot,.067,frame)
  m.wall(frame,x,bot+.04,z+.087,w,.077)
  for(let j=1;j<n;j++)m.wall(frame,x+w*(j/n-.5),(top+bot)/2,z+.063,.055,top-bot)
  if(fan||arch)m.wall(frame,x,arch?top:top-.49,z+.076,w,.078)
  if(opaque>0&&!arch){
    const dy=h*opaque
    const paint=opt.blindColor??m.shade(0xbeb5ac,.13)
    m.wall(paint,x,top-dy/2,z+.093,w-.069,dy)
    for(let t=top-.102;t>top-dy;t-=.139)m.wall(tint(paint,.796),x,t,z+.11,w-.073,.018)
    m.wall(tint(paint,.72),x,top-dy,z+.116,w-.068,.05)
  }else if(m.random()<.33){
    const u=x+w*.444
    m.face(0xaca394,[u-w*.17,bot+.05,z+.043],[u,bot+.05,z+.043],[u,top-.04,z+.043],[u-w*.063,top-.04,z+.043])
  }
  if(opt.sill!==false)sill(m,x,y,z,w,h,trim)
  if(brow||pediment){
    mould(m,x,top+.136,z,w+.361,.286,.128,trim)
    mould(m,x,top+.32,z,w+.57,.135,.252,trim)
    if(pediment)tympanum(m,x,top+.4,z+.188,w+.63,.391,trim)
  }
  return true
}
export function balcony(m,x,y,z,w,style='metal',depth=.868,c=light){
  mould(m,x,y-.096,z,w+.074,.2,depth,c)
  const v=z+depth-.077
  if(style==='solid'||style==='curve'){
    if(style==='curve'){
      const p=t=>[x+w*(t-.5),v+.21*Math.sin(pi*t)]
      for(let j=0;j<8;j++){
        const [a,b]=p(j/8),[u,d]=p((j+1)/8)
        m.face(c,[a,y-.08,b],[u,y-.08,d],[u,y+.89,d],[a,y+.89,b])
        if(m.near)m.rod(iron,[a,y+.94,b],[u,y+.94,d],.037,5)
      }
    }else m.box(c,x,y+.435,v,w,.871,.123)
    if(m.near)for(const s of both)m.box(c,x+s*(w/2-.052),y+.426,z+depth*.5,.119,.88,depth-.044)
  }else if(style==='stone'){
    m.box(c,x,y+.906,v,w+.088,.144,.182)
    if(!m.near)return
    for(const d of both)m.box(c,x+w*.458*d,y+.516,v,.198,.937,.182)
    range(Math.round(w/.21),x-w*.429,x+w*.429,a=>{
      m.drum(c,a,y+.46,v,.072,.76,5,.052)
      m.drum(c,a,y+.318,v,.093,.312,5,.074)
    })
  }else if(m.near){
    rail(m,x,y,v,w,iron,.897)
    for(const s of both){
      m.box(iron,x+s*w*.488,y+.88,z+depth/2,.047,.058,depth-.06)
      m.box(iron,x+s*w*.488,y+.242,z+depth/2,.033,.046,depth-.06)
    }
  }else m.wall(0x474443,x,y+.7,v,w,.27)
}
export function address(m,x,y,z,label){
  if(!m.near)return
  const w=label.length>2?.48:.309
  m.box(0xf1f0e6,x,y,z,w,.268,.053,'b')
  m.wall(0x163a6a,x,y,z+.032,w-.019,.243)
  ink(m,label,x,y,z+.049,w-.046,.143,cream,{lit:false})
}
export function drain(m,x,b,h,z=.151){
  if(!m.near)return
  m.drum(0x615c54,x,(b+h)*.5,z,.067,h-b,7)
  for(let y=b+1.51;y<h;y+=3.295)m.drum(0x473f36,x,y,z,.084,.049,7)
}


// Recessed central or side-hung doors, merchandise on shelves behind mullions
// and signwork on the outermost fascia. Each tenant has its own threshold.
function stock(m,x,w,z,b,h,type,j,trim){
  if(!m.near)return
  if(type==='leather'){
    const swatches=[0x964d35,0x785434,0xa97b47,0x8c8274,0x554443,0x294340,0x9e3328,0xc68a5a]
    // Vertical lengths of upholstery fabric, tightly wound rolls and
    // little paper labels. Derma is a leather and textile supplier.
    const n=Math.max(3,Math.floor(w/.232))
    range(n,x-w*.44+.074,x+w*.44-.074,(u,k)=>{
      const t=1.201+.57*m.random(),a=swatches[(k+j*3)%8]
      m.drum(a,u,b+.421+t*.5,z+.111,.094,t,7)
      m.drum(0xcca76f,u,b+.452+t,z+.111,.039,.067,6)
      m.wall(0xeae5d3,u,b+1.362,z+.214,.113,.067)
    })
    mould(m,x,b+.36,z,w-.042,.166,.249,trim)
    mould(m,x,b+2.353,z,w-.024,.084,.26,trim)
    range(n,x-w*.44+.089,x+w*.44-.089,(u,k)=>{
      m.rod(swatches[(k+j)%8],[u,b+2.513,z+.038],[u,b+2.513,z+.248],.109,8,.104,true)
      m.rod(0x523b28,[u,b+2.513,z+.25],[u,b+2.513,z+.269],.035,6,.035,true)
    })
    m.lit(()=>m.wall(0xffdbab,x,b+2.307,z+.273,w-.08,.033))
  }else if(type==='bakery'||type==='cafe'||type==='book'||type==='market'||type==='optics'||type==='beauty'){
    const bread=type==='bakery',optics=type==='optics',bar=type==='cafe'
    const n=bar?2:bread?3:4
    for(let i=0;i<n;i++){
      const p=b+.54+i*Math.min(.482,(h-.734)/n)
      mould(m,x,p,z,w-.078,.047,.20,trim)
      m.lit(()=>m.wall(0xffedc9,x,p-.017,z+.224,w*.92,.028))
      const count=Math.max(2,Math.round(w/(bread?.41:optics?.397:.205)))
      const span=w*.906/count
      range(count,x+(-w*.906+span)/2,x+(w*.906-span)/2,(u,k)=>{
        if((i+j+3*k)%13===0)return
        const c=m.shade([0xb07355,0x485966,0x9b353d,0x727448,0xc5a469,0xd3c6a5,0x705045][(k*5+i+j)%7],.09)
        if(bread){
          m.box(m.shade(0xc38941,.23),u,p+.118,z+.084,span*.86,.161,.156,'bdr')
          m.wall(0xf0bf70,u,p+.129,z+.17,span*.655,.039)
        }else if(optics){
          for(const s of both)m.wall(k%2?0x525866:0xa47144,u+s*.044,p+.075,z+.121,.068,.051)
          m.wall(0x443f38,u,p+.09,z+.138,.16,.012)
        }else{
          const dy=(type==='book'?.281:bar?.243:.201)+m.random()*.116
          m.wall(c,u,p+.022+dy/2,z+.158,span*.856,dy)
          m.wall(cream,u,p+dy*.72,z+.169,span*.625,.032)
          if(bar)m.wall(c,u,p+dy+.032,z+.164,.048,.09)
        }
      })
    }
  }else if(type==='bank'||type==='shop'||type==='hotel'){
    // Vision bands, blinds, shelf and a backlit display, with the modelled
    // door between bays. Keep the glass at the sides clear for reflections.
    if(type==='shop'&&j%3===1){
      m.wall(0x514c46,x,b+.5*h,z+.069,w-.073,h-.18)
      for(let t=.15;t<h-.08;t+=.108)m.wall(0x736c62,x,b+t,z+.094,w-.086,.022)
    }else{
      const steel=type==='bank'?0x506373:0x755a42
      m.wall(steel,x,b+.363,z+.145,w-.024,.451)
      if(j%2===0){
        const panel=Math.min(w*.678,.842)
        m.wall(0x282e33,x,b+1.62,z+.113,panel+.087,1.163)
        m.lit(()=>m.wall(type==='bank'?0x6896ac:0xc79367,x,b+1.62,z+.137,panel,1.077))
        m.wall(0xe5e7dd,x,b+2.02,z+.147,panel*.77,.071)
        for(let k=0;k<4;k++)m.wall(0xefe2d0,x,b+1.26+k*.075,z+.149,panel*(.67+(k%2)*.062),.03)
        m.wall(steel,x,b+1.734,z+.157,panel*.732,.268)
        for(const d of both)m.wall(0x574e4a,x+d*panel*.338,b+(h+2.2)*.5,z+.106,.023,h-2.2)
      }else if(w>.81){
        mould(m,x,b+.92,z+.041,w-.08,.174,.155,0x404342)
        m.wall(0x46413a,x,b+1.32,z+.152,.536,.341)
        m.lit(()=>m.wall(0xc79d73,x,b+1.319,z+.166,.49,.3))
      }
      for(const t of [1.03,1.114])m.wall(0xb7bdb5,x,b+t,z+.201,w-.048,.036)
    }
  }else if(type==='shoes'){
    const n=Math.max(1,Math.round(w/.629))
    for(let f=0;f<4;f++){
      const p=b+.412+f*.518
      mould(m,x,p,z,w-.067,.056,.219,0x866d54)
      m.lit(()=>m.wall(0xffd7a4,x,p-.024,z+.235,w-.113,.029))
      range(n,x-w*.5+.289,x+w*.5-.289,(u,k)=>{
        const c=[0x8c5034,0x873335,0xafaeab,0x534233,0xb28b62,0xa69985,0x364855][(k+f*3+j)%7]
        const dz=z+.138,dy=p+.123
        m.box(light,u,dy-.073,dz,.35,.054,.118,'bd')
        m.box(c,u+.057,dy,dz,.235,.133,.132,'bd')
        m.ball(c,u-.096,dy-.03,dz,.088,.061,.067,6,3)
        for(let i=0;i<3;i++)m.wall(cream,u-.048+i*.031,dy+.012+i*.009,dz+.082,.012,.047)
        if(f===1)m.box(c,u+.12,dy+.152,dz,.114,.238,.118,'bd')
      })
    }
  }else if(type==='fashion'){
    if(w<.642)return
    const n=w>1.556?2:1
    mould(m,x,b+.296,z,w-.093,.151,.213,0x9d8874)
    m.lit(()=>m.wall(0xffdeac,x,b+.384,z+.209,w-.138,.019))
    for(let k=0;k<n;k++){
      const u=x+((k+.5)/n-.5)*w
      const suit=[0x2b3038,0xb99073,0x985347,0x57606a,0xcabbb1,0x5e574a][Math.floor(m.random()*6)]
      const trouser=k?0x413d3c:0x313b4a,skin=0xcbbdaa,t=z+.116
      m.at(u,b,t,(m.random()-.5)*.36,()=>{
        m.ball(skin,0,2.016,.009,.105,.136,.11,7,5)
        m.drum(skin,0,1.868,0,.066,.173,7)
        m.drum(suit,0,1.594,0,.142,.467,7,.227)
        m.drum(suit,0,1.302,0,.17,.18,7,.144)
        m.tri(cream,[-.117,1.842,.138],[0,1.498,.188],[.117,1.842,.138])
        for(const s of both){
          m.rod(suit,[s*.18,1.768,0],[s*.255,1.293,.054],.079,6,.048)
          m.ball(skin,s*.256,1.235,.053,.047,.076,.048,5,3)
          m.rod(trouser,[s*.078,1.261,0],[s*.123,.447,.023],.099,6,.057)
          m.ball(0x493a33,s*.126,.421,.091,.07,.057,.132,6,3)
          m.rod(tint(suit,1.19),[s*.121,1.805,.114],[0,1.513,.187],.031,3)
        }
      })
    }
  }
}
export function retail(F,tenants,top=3.77,d=.038){
  const {m,w,y}=F
  const sum=tenants.reduce((n,a)=>n+a[1],0)
  let cursor=-w/2
  for(const [word,share,type='shop',bg=iron,fg=light,options={}]of tenants){
    const wide=share*w/sum,raw=cursor+wide*.5;cursor+=wide
    const b=y(raw,d+.12)
    const height=Math.max(2.7,top-b)
    const {number,frame=type==='cafe'?walnut:iron,signH=.75,doorAt=0,awning=0,project=false,font='bold',lit=true,italic=0,board=.353,bay=1.92}=options
    const H=height-signH,doorW=Math.min(wide-.226,wide<3.01?1.074:1.677)
    const doorX=doorAt*(wide-doorW-.28)/2
    if(type==='portal'){
      mould(m,raw,b+height/2-.26,d,wide,height+.533,.106,bg)
      door(m,raw,b+.048,d+.126,Math.min(2.1,wide-.25),H,frame,0x313330,wide>1.81)
      if(number)address(m,raw,b+H+signH*.5,d+.128,number)
      continue
    }
    m.at(raw,b,d,0,()=>{
      mould(m,0,-.217,-.029,wide,.604,.342,0x6c655c)
      mould(m,0,H+signH/2,.006,wide-.022,signH,board,bg)
      if(!m.near){
        m.reflect(()=>m.wall(0x394044,0,H/2,.086,wide-.144,H))
        return
      }
      const ledge=board+.012
      if(word)ink(m,word,0,H+signH*.502,ledge+.039,wide*.878,signH*(options.cap??.54),fg,{font,lit,slant:italic,space:options.space??.054,depth:options.relief?.036:0})
      m.lit(()=>m.wall(0xffddad,0,H-.029,ledge-.048,wide*.947,.036))
      for(const s of both){
        const a=s*wide/2,edge=doorX+s*doorW/2
        const span=Math.abs(a-edge)
        const count=Math.max(1,Math.round(span/bay))
        const width=span/count
        if(span>.38){
          for(let k=0;k<count;k++){
            const x=edge+s*width*(k+.5)
            m.reflect(()=>m.wall(m.shade(type==='optics'?0x86715f:0x675645,.105),x,H/2,.032,width,H-.072))
            stock(m,x,width,.062,.015,H,type,k,frame)
            mould(m,x,.15,.025,width,.251,.287,frame)
            mould(m,x+s*(width*.5-.029),H/2,.031,.066,H,.299,frame)
            m.wall(0x898274,x,H*.854,.316,width,.038)
            m.lit(()=>m.wall(0xffdec1,x,H-.094,.222,width*.912,.026))
          }
        }
        mould(m,s*(wide/2-.057),H*.5,.018,.124,H,.328,frame)
      }
      door(m,doorX,.037,.09,doorW,H-.06,frame,0x43484b,wide>3.1)
      for(const s of both)mould(m,doorX+s*(doorW/2-.034),H/2,.067,.085,H,.256,frame)
      if(number)address(m,Math.max(-wide/2+.16,doorX-doorW/2-.146),2.087,.376,number)
      if(awning){
        m.face(awning,[-wide/2,H-.29,1.17],[wide/2,H-.29,1.17],[wide/2,H,.29],[-wide/2,H,.29])
        m.wall(awning,0,H-.387,1.17,wide,.195)
        m.wall(tint(awning,.7),0,H-.489,1.17,wide,.043)
        for(const s of both)m.rod(frame,[s*wide*.479,H-.84,.279],[s*wide*.479,H-.315,1.14],.019,4)
      }
      if(project&&wide>3){
        const x=(wide*.5-.145)*(options.side??1),Y=H+.21
        m.box(frame,x,Y,.611,.084,.074,1.23)
        m.box(bg,x,Y,1.019,.139,.639,.877)
        for(const s of both)m.at(x+s*.082,Y,1.019,s*pi/2,()=>{
          if(type==='beauty')for(const k of both)m.lit(()=>m.wall(0x32bb60,0,0,.002,k<0?.404:.128,k>0?.404:.128))
          else ink(m,options.short||word.split(' ')[0],0,0,.001,.754,.265,fg,{font,lit})
        })
      }
    })
  }
}

