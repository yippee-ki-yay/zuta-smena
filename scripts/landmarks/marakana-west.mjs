import {outer as survey} from './marakana-rings.mjs'
import {pi,sin,cos,lerp} from './kit.mjs'
import {edge,entrance,ribbon,word,line,lightbox} from './banovo-kit.mjs'

const scarlet=0xcd2630,white=0xe9e7de,steel=0x434448,red=0x9c262a
// Recess the wall by the shop's window and threshold depth. At the shop the
// OSM façade line is only 22 cm from the edge of service way 697880974.
const outer=survey.map(([x,z],i)=>[x+(i===0||i===1?.931:0),z])
const streetWall=[[231.85,2919.1],[232.92,2924.27],[236.94,2943.83],[239.21,2956.61],
  [241.18,2966.58],[241.66,2973.12],[241.56,2980.64],[240.05,2990.52]]

function star(m,col,x,y,z,r){
  const p=i=>[x+r*(i%2?.417:1)*sin(-i*pi/5),y+r*(i%2?.417:1)*cos(i*pi/5),z]
  for(let i=0;i<10;i++)m.tri(col,[x,y,z],p(i),p(i+1))
}

function crest(m){
  m.box(white,0,0,0,4.797,8.385,.538,'b')
  const shield=(col,w,h,z)=>{
    m.wall(col,0,h*.309,z,w,h*.62)
    m.tri(col,[0,-h*.474,z],[w/2,.015,z],[-w/2,.015,z])
  }
  shield(0x922327,3.996,4.013,.285)
  shield(white,3.693,3.739,.306)
  m.tri(scarlet,[0,-1.589,.329],[1.713,.031,.329],[1.713,2.152,.329])
  m.tri(scarlet,[-1.701,0,.329],[0,-1.589,.329],[1.713,2.152,.329])
  m.lit(()=>{
    star(m,0xe7cf9d,0,.465,.343,1.811)
    for(let j=-1;j<=1;j++)star(m,0xb29354,j*1.281,3.057+.464*(1-Math.abs(j)),.369,.588)
  })
  m.lit(()=>star(m,scarlet,0,.465,.371,1.552))
  if(m.near)word(m,0x862a2d,'ЦЗ',-.889,1.625,.384,.39,.14)
}

function portico(m,w,y){
  // Recessed fan entrance between the two red office wings.
  const x=w*.438
  m.box(0x9e4c37,w*.5,8.156,-2.01,w-.391,5.42,1.207,'b')
  m.box(0x843625,w*.5,14.414,-2.053,w-.352,7.758,1.027,'b')
  m.box(white,w*.5,18.788,-.948,w+.392,1.019,4.714)
  m.box(0x593e37,w*.5,18.357,-.716,w-.491,.116,3.721,'b')
  m.box(white,w*.5,10.803,-.751,w-.343,.413,3.731)
  ribbon(m,0x3e4343,w*.5,14.229,-1.419,w-.715,3.649,17,0xb1a394,.85)
  m.box(0x6c3423,x,10.882,.807,8.091,1.931,.741,'b')
  m.box(0xd4a57c,x,10.923,1.232,7.808,1.743,.137,'b')
  m.at(w-2.216,14.369,.863,-.016,()=>crest(m))
  for(const s of [-1,1]){
    const post=x+s*4.209
    m.box(0xa5322c,post,12.26,.632,.376,12.061,.581,'d')
    m.box(0xa72b29,post,18.075,-.662,.457,.38,3.808,'bt')
    m.box(white,w*.5+s*(w*.5-.078),12.211,.246,.301,13.711,.976,'bt')
  }
  if(!m.near)return
  // Existing sign uses letterspaced Cyrillic, including a final Ћ.
  m.lit(()=>{
    word(m,0x8d4330,'СТАДИОН',x,11.111,1.329,.386,.121,1.418)
    word(m,0x783829,'РАЈКО МИТИ ',x,10.364,1.329,.426,.122,1.339)
    const u=x+2.671
    line(m,0x783829,[[0,.877],[.619,.877]],u,10.364,1.329,.429,.119)
    line(m,0x783829,[[.241,1.082],[.241,0]],u,10.364,1.329,.429,.119)
    line(m,0x783829,[[.24,.597],[.572,.593],[.783,.465],[.783,.011]],u,10.364,1.329,.429,.119)
    m.wall(0xffdea9,x,10.028,1.326,7.933,.084)
  })
  for(let j=-1;j<=1;j++){
    entrance(m,x+2.058*j,y+.338,-1.167,2.032,2.897,0x333335)
    m.box(0xac7053,x+2.058*j,9.67,-.748,2.045,.201,1.36,'b')
  }
  for(const k of [0,1,2])m.box(0xbc8870,x,y+.04+.114*k,.461-.439*k,9.826,.188,2.955-.31*k,'bd')
  for(const s of [-1,1]){
    // The two bowed flagstaffs and the hanging red and white pennants.
    const u=x+s*4.14
    m.rod(white,[u,13.613,.924],[u+s*.192,17.775,1.813],.039,5)
    const p=[u+s*.192,17.773,1.817]
    for(let i=0;i<3;i++){
      const a=p[0]+s*.29*i,b=p[0]+s*.29*(i+1)
      const pts=[[a+.38*s,14.852,1.94],[b+.38*s,14.752,2.041],[b,17.435,1.671],[a,17.733,1.786]]
      m.face(i===1?white:scarlet,...(s>0?pts:pts.reverse()))
    }
    m.box(0x302f2e,x+s*8.645,8.187,-1.27,2.993,4.268,.504,'b')
    entrance(m,x+s*8.644,y+.037,-.85,1.976,2.755,steel)
  }
  for(let j=0;j<10;j++)m.wall(0xcec7bb,1.118+j*2.218,14.64,.316,.046,7.249)
}

function turnstile(m,x,y,w,text){
  const h=Math.max(2.518,10.868-y),c=y+h/2
  m.box(0x383435,x,c,.233,w,h,.248,'bd')
  if(!m.near)return
  if(text)lightbox(m,x,10.169,.473,w-.244,.739,red,text,white,.448)
  const n=Math.max(5,Math.round(w/.291))
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*w/n
    m.wall(0x8f918d,u,c-.326,.413,.039,h-.734)
  }
  m.box(0x89847f,x,y+1.143,.437,w,.069,.084,'b')
  m.box(0x80242a,x,y+.133,.354,w,.218,.154,'b')
  for(const s of [-1,1])m.box(0x80242a,x+s*w/2,c,.451,.148,h,.26,'bd')
}

function offices(m,i,g){
  edge(m,outer[i],outer[(i+1)%outer.length],w=>{
    const bays=Math.max(2,Math.round(w/1.579))
    m.box(white,w/2,14.855,.274,w+.061,8.136,.737,'b')
    for(const [a,b]of [[10.903,12.335],[14.297,15.687],[17.949,18.874]]){
      m.box(scarlet,w/2,(a+b)/2,.627,w+.048,b-a,.481,'b')
      if(!m.near)continue
      m.wall(0x8e1d26,w/2,a+.042,.897,w,.085)
      for(let j=0;j<bays;j++){
        const x=(j+.5)*w/bays
        if(b-a>1.26&&w/bays>1.301){
          // Stamped shield pattern on the red aluminium spandrels.
          const profile=[[-.528,.529],[.549,.529],[.457,.112],[.213,-.229],[0,-.481],[-.297,-.149],[-.476,.175],[-.528,.529]]
          line(m,0x9d242a,profile,x,(a+b)*.5,.889,1.015,.018)
        }
      }
    }
    for(const [j,y]of [13.322,16.802].entries()){
      m.reflect(()=>m.wall(j?0x607382:0x4e626f,w/2,y,.693,w,1.992,m.near?bays:1))
      if(!m.near)continue
      for(let k=0;k<bays;k++){
        const x=(k+.5)*w/bays,pan=w/bays-.17
        const t=(31*i+17*k+23*j)%41
        if(t<12){
          const h=.29+t*.113
          m.wall(m.shade(0xbdc0bc,.128),x,y+1-h/2,.713,pan,h)
          for(let e=1;e<5;e++)m.wall(0xa09c96,x,y+1-e*h/5,.719,pan,.019)
        }else if(t===18){
          m.box(0xa9a8a2,x,y-.496,1.026,.854,.713,.548,'b')
          m.wall(0x43464d,x,y-.497,1.328,.639,.48)
        }else if(t===26||t===29){
          const l=x-pan/2,r=x+pan/2
          m.wall(0x272b30,x,y,.706,pan,1.885)
          m.reflect(()=>m.face(0x8197ac,[l,y-.031,.994],[r,y-.031,.994],[r,y+.876,.749],[l,y+.876,.749]))
          m.box(white,x,y-.061,.994,pan,.062,.067,'b')
        }
      }
    }
    if(!m.near)return
    for(let j=0;j<=bays;j++){
      const x=w*j/bays
      if(j%4===0)m.box(white,x,14.92,.811,.091,8.082,.277,'b')
      else m.wall(white,x,14.92,.906,.089,8.082)
    }
    const base=g-.206
    for(const x of [.184,w-.184])m.box(white,x,(10.912+base)/2,.305,.387,10.912-base,.594,'btd')
    if(w<5)return
    const n=Math.max(1,Math.round(w/5.676))
    const central=(n-1)>>1
    if(i===0){
      // High vestibule on the downhill side of the main shop.
      m.at(0,0,-.423,0,()=>{
        const h=10.871-base
        ribbon(m,0x39454c,w/2,base+h/2,.598,w-.67,h,9,steel,.615)
        lightbox(m,w/2,10.066,.741,w-.764,1.383,red,'RED STAR SHOP',white,.517)
        entrance(m,w/2,g,.686,2.38,3.027)
        for(const s of [-1,1])for(const t of [1.64,2.542,3.444]){
          m.wall(s>0?0x722e32:0x83333e,w/2+s*(1.3+t),g+2.217,.717,.741,2.727)
          m.wall(white,w/2+s*(1.3+t),g+2.217,.738,.258,2.717)
        }
      })
      return
    }
    for(let j=0;j<n;j++){
      const x=(j+.5)*w/n
      if(i===1&&j===0){
        ribbon(m,0x495658,x,7.487,.106,w/n-.379,4.595,4,steel,.777)
        lightbox(m,x,10.028,.211,w/n-.437,.803,0x9b2630,'CHAMPION CLUB')
        m.at(0,0,-.18,0,()=>entrance(m,x,g,.284,2.085,3.079))
      }else if(i===2||i===8||i===9&&j===1){
        // Lockable ticket windows with a narrow stainless counter.
        const y=g+.976,u=w/n
        m.box(0x8f282d,x,8.435,.102,u-.276,4.344,.243,'bd')
        m.box(0xaaa29a,x,y+.671,.263,u*.77,1.536,.238,'b')
        m.wall(0x2b3339,x,y+.674,.401,u*.723,1.396)
        for(const k of [-1,1]){
          m.box(0x595950,x+u*k*.171,y+.671,.441,u*.318,1.321,.101,'b')
          for(let j=0;j<9;j++)m.wall(0x8a8984,x+u*k*.171,y+.177+j*.128,.532,u*.302,.036)
        }
        m.box(0xb3ada4,x,y-.094,.423,u*.798,.139,.572,'b')
        if(j===central)lightbox(m,x,10.157,.397,u-.652,.806,red,'БЛАГАЈНА',white,.438)
        else m.lit(()=>star(m,0xf0d190,x,10.15,.343,.287))
      }else{
        const label=i===1?'СЕРВИС':i===9?'УЛАЗ':i===10?'ЗАПАД':i===11?'ЦРВЕНА ЗВЕЗДА':i>=12&&i<20?'ЈУГ':'СЕВЕР'
        const bay=w/n-.543
        turnstile(m,x,base,bay,j===central?label:'')
        if(j!==central){
          m.box(red,x,10.181,.473,bay-.062,.724,.172,'b')
          if(i>=10&&i<20){
            // Access to the south gates is via Rajka Mitića.
            const arrow=[[0,.5],[1,.5]],tip=[[.568,.081],[1,.5],[.568,.917]]
            m.lit(()=>{
              for(const pts of [arrow,tip])line(m,white,pts,x-.249,9.921,.603,.486,.156)
            })
          }else m.lit(()=>star(m,0xefdcbe,x,10.169,.61,.289))
        }
      }
    }
    if(i===9||i===10||i===11||i===2){
      m.box(0x6c2729,w/2,10.726,.81,w-.236,.113,1.784,'b')
      m.lit(()=>m.wall(0xefd6a1,w/2,10.68,1.706,w-.663,.066))
    }
  })
}

function trusses(m){
  // Repeating red tubular frames above the rectangular west press canopy.
  const frame=(z,dx)=>{
    const a=-115.21+dx,b=-55.198,rise=3.392
    const point=(t,h)=>[lerp(a,b,t),19.543+t*1.867+h,z]
    m.rod(red,point(0,.127),point(1,.127),.221,4)
    m.rod(red,point(0,.136),point(.38,rise),.218,4)
    m.rod(red,point(.38,rise),point(1,.136),.185,4)
    if(!m.near)return
    const peak=t=>rise*(t<.38?t/.38:(1-t)/.62)
    for(let j=1;j<10;j++){
      const t=j/10
      m.rod(0xb64040,point(t,.154),point(t,peak(t)),.118,4)
      if(j>1)m.rod(0x9c4040,point(t,.183),point(t-.1,peak(t-.1)),.104,4)
    }
  }
  const n=m.near?17:8
  for(let i=0;i<=n;i++){
    const z=lerp(-88,86,i/n),d=z*z*.00139
    frame(z,d)
    if(i===n)continue
    const z2=lerp(-88,86,(i+1)/n),d2=z2*z2*.00139
    const panel=h=>[[-115.72+d2,19.548+h,z2],[-54.67,21.406+h,z2],[-54.67,21.406+h,z],[-115.72+d,19.548+h,z]]
    m.face(i%2?0xded9ce:0xe2ded4,...panel(0))
    m.face(0x988d84,...panel(-.237).reverse())
    m.face(white,[-115.72+d,19.112,z],[-115.72+d2,19.112,z2],[-115.72+d2,19.548,z2],[-115.72+d,19.548,z])
    m.face(white,[-54.67,20.881,z2],[-54.67,20.881,z],[-54.67,21.426,z],[-54.67,21.426,z2])
    if(m.near){
      m.rod(0x615a54,[-54.811,21.247,z],[-54.811,21.247,z2],.248,5)
      m.rod(0x6b574b,[-109.182+d,19.374,z],[-54.78,20.784,z],.291,4)
      m.at(-54.664,20.752,(z+z2)*.5,-pi/2,()=>{
        m.box(steel,0,0,0,4.607,.669,.445)
        m.lit(()=>{
          for(let k=-3;k<=3;k++)m.wall(0xddefff,k*.619,0,.267,.498,.52)
        })
      })
    }
  }
}

function approach(m,grade,map){
  const wall=streetWall.map(map)
  for(let i=0;i<wall.length-1;i++){
    const a=wall[i],b=wall[i+1]
    edge(m,a,b,w=>{
      const ya=grade(...a),yb=grade(...b)
      const height=t=>lerp(ya,yb,t)
      m.face(i%2?0xc33b37:0xaa2d2f,[0,ya-.291,.138],[w,yb-.291,.138],[w,yb+1.788,.138],[0,ya+1.788,.138])
      m.face(0xb4ab97,[0,ya+1.788,.144],[w,yb+1.788,.144],[w,yb+1.788,-.144],[0,ya+1.788,-.144])
      if(!m.near)return
      for(const h of [1.891,2.655])m.rod(0x465046,[0,ya+h,0],[w,yb+h,0],.037,4)
      const n=Math.max(1,Math.round(w/2.619))
      for(let j=0;j<n;j++)m.box(0x334b42,w*j/n,height(j/n)+2.173,0,.082,1.236,.072,'d')
      for(let x=.257;x<w;x+=.33)m.wall(0x526056,x,height(x/w)+2.214,.033,.024,.873)
      const label=['','ЦРВЕНА ЗВЕЗДА','СЕВЕР','БЕОГРАД','ЗВЕЗДА','БЕЗ СТРАХА','ДЕЛИЈЕ'][i]
      if(label){
        const h=Math.min(w/(1.118*label.length),.973)
        word(m,i<3?0xe0b743:0xddd8b9,label,w/2,(ya+yb-h)/2+.862,.168,h,.184)
      }
    })
  }
  // White-striped shop vestibule behind the painted outer wall.
  const [x,z]=map([237.21,2935.85])
  m.at(x,grade(x,z),z,1.487+.314314,()=>{
    m.box(white,0,1.486,0,4.368,3.831,2.528,'d')
    m.box(red,0,3.431,0,4.613,.827,2.766)
    if(m.near)for(let k=0;k<4;k++)m.at(0,0,0,k*pi/2,()=>{
      const w=k%2?2.528:4.368,d=k%2?2.184:1.264
      const n=k%2?2:3
      for(let i=0;i<n;i++)m.wall(scarlet,w*((i+.5)/n-.5),1.359,d+.021,w/(2*n),3.242)
      m.lit(()=>word(m,white,k%2?'SHOP':'RED STAR SHOP',0,3.295,d+.164,.263,.157))
    })
  })
  // Single-storey service building 1374269169 in the western forecourt.
  const shed=[[245.84,3021.84],[249.35,3026.49],[251.51,3024.87],[247.99,3020.21]].map(map)
  const h=grade(...shed[0])
  m.plan(0xb0a794,shed,h-.848,h+2.478,0x746c68)
  m.plan(white,shed,h+2.469,h+2.711,0x86827e)
  if(m.near){
    for(let j=0;j<4;j++)edge(m,shed[j],shed[(j+1)%4],w=>{
      m.box(red,w/2,h+2.419,.041,w+.056,.164,.139,'b')
      m.box(0x4d5559,w/2,h+1.125,.023,w-.67,1.63,.138,'b')
      for(let i=0;i<11;i++)m.wall(0x80827f,w/2,h+.467+i*.133,.127,w-.832,.064)
    })
    // Low conifers separate the service kiosk from the open approach.
    const a=map([242.84,3022.29]),b=map([249.35,3029.71])
    for(let i=0;i<9;i++){
      const u=lerp(a[0],b[0],i/8),v=lerp(a[1],b[1],i/8),top=1.698+m.random()*.62
      m.lathe(m.shade(0x476236,.215),u,grade(u,v),v,[[.121,-.21],[.169,.117],[.502,.336],[.461,top*.613],[0,top]],7)
    }
  }
}

function press(m){
  m.at(-87.64,0,-5.16,-pi/2,()=>{
    m.box(0x764640,0,15.052,-2.726,124.36,7.831,5.88,'b')
    m.box(0xe2ded4,0,18.919,-1.094,125.713,.419,4.632,'bt')
    m.box(white,0,12.21,.232,124.712,.197,.896,'b')
    for(const y of [13.721,16.873]){
      ribbon(m,0x48535e,0,y,.293,123.278,2.215,46,steel,.697)
      m.box(0xb92631,0,y+1.386,.26,124.58,.452,.845,'b')
      if(m.near){
        for(let j=-7;j<=7;j++)m.box(white,j*8.188,y,.421,.196,2.349,.436,'btd')
        m.lit(()=>m.wall(0xf9e9bb,0,y+.986,.528,123.358,.065))
      }
    }
    if(!m.near)return
    for(let j=-5;j<=5;j++){
      m.box(steel,j*10.98,13.074,1.244,4.394,.239,2.176,'b')
      m.box(0xb31d2b,j*10.98,13.31,2.316,4.383,.593,.178,'b')
    }
    m.lit(()=>word(m,white,'ЦРВЕНА ЗВЕЗДА',0,15.017,.774,.452,.159,1.209))
  })
}

export function stand(m,grade,map){
  const footprint=[...outer.slice(58),...outer.slice(0,16),[-89,46],[-89,-86],outer[57]]
  m.plan(0xaf4939,footprint,-1.49,18.823,0x9c9791)
  for(const i of [58,60,61,0,1,2,8,9,10,11,12,13]){
    const a=outer[i],b=outer[(i+1)%outer.length]
    offices(m,i,grade((a[0]+b[0])*.5,(a[1]+b[1])*.5))
  }
  edge(m,outer[3],outer[8],w=>portico(m,w,grade(...outer[6])))
  trusses(m)
  press(m)
  approach(m,grade,map)
}
