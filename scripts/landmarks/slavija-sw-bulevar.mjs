// The west side of the Bulevar oslobođenja tram stop, nos. 2–6.
import {pi,tau,cos,sin,tint,range} from './kit.mjs'
import {frame,anchors,ground,shop,number,sash,cornice,pipe,glow,sides,strip,unit,tiledHip,placard,balustrade,white,iron,stone,bronze,slate,chalk,satin,trim} from './slavija-sw-kit.mjs'

const way2=[[449.56,921.62],[454.21,922.16],[453.8,925.66],[473.28,927.91],[475.64,907.68],[459.5,905.81],[456.25,905.43],[455.99,907.64],[451.25,907.1]]
const way4=[[453.04,936.94],[460.37,943.03],[471.55,942.68],[473.13,931.18],[460.2,929.97],[453.56,932.4]]
const way6=[[453.73,943.55],[453.84,948.44],[455.66,949.47],[468.06,959.93],[470.34,959.93],[471.55,942.68],[460.37,943.03]]
const ivory=0xd7d1c2, granite=0x726a5e, coal=0x343334, wine=0xab2837
const roof=0x76524a, zinc=0x605d5c, ironBlue=0x343d40
function back(m,face,edges,y,dy=3.184){
  for(const i of edges)face(i,(w,g)=>{
    strip(m,0x76706a,0,y,.123,w+.108,.203,.121)
    const n=Math.floor(w/3.551)
    range(n,-w*.5+1.922,w*.5-1.922,(x,j)=>{
      for(let k=0;k<4;k++){
        const sy=y-1.794-(3-k)*dy
        m.reflect(()=>m.wall(m.shade(0x494e4e,.117),x,sy,.036,1.627,1.857))
        if(!m.near)continue
        m.wall(m.shade(0xb4ac9a),x,sy,.061,.083,1.923)
        m.wall(granite,x,sy-.955,.11,1.933,.111)
        if(k>0&&m.random()<.222)m.box(0xb6b2a5,x-.421,sy-.21,.168,.741,.986,.231,'b')
      }
    })
    if(m.near&&w>8)pipe(m,-w/2+.375,g(-w/2+.375)+.295,y+.06)
  })
}
function opticEye(m,x,y,z,r,c){
  if(!m.near)return
  m.lit(()=>{
    m.arch(c,x,y,z,r*.386,r*.421,r*.079,.025,16,0,0,tau)
    for(const a of [0,pi]){
      const s=a?-1:1
      m.arch(c,x,y,z+.017,r,r*.72,r*.087,.021,10,0,a+.175,a+pi-.26)
      m.rod(c,[x-.936*r*s,y+.28*r*s,z+.017],[x-.633*r*s,y-.218*r*s,z+.017],.053*r,4)
    }
  })
}
function optic(m,x,g){
  const green=0x073f34,gold=0xffdc82,frame=0x969b97
  const b=g(x)+.158
  m.dressed(()=>m.box(0xcec5af,x,b+1.642,.17,4.316,3.599,.392,'b'),3)
  for(let j=0;j<5;j++)m.wall(0x8c826d,x,b+.516*j,.372,4.26,.017)
  shop(m,x+.211,2.919,b+.042,b+2.909,42,{c:frame,z:.462,n:3,door:2})
  m.box(frame,x,b+3.033,.594,4.306,.714,.632,'b')
  m.box(green,x,b+3.033,.913,4.188,.609,.061,'b')
  m.box(green,x-1.582,b+1.572,.536,.756,2.624,.166,'b')
  m.box(ivory,x+.046,b-.042,.428,3.523,.215,.51)
  if(!m.near)return
  for(const s of sides){
    const u=x+1.019*s
    glow(m,gold,s<0?'PROFI':'OPTIK',u,b+2.925,.966,.219,.138,1.136)
    m.lit(()=>m.box(0xffe0a8,u,b+2.656,.712,.218,.049,.18))
  }
  opticEye(m,x,b+3.034,.988,.291,gold)
  opticEye(m,x-1.582,b+2.618,.665,.236,gold)
  for(const [y,txt] of [[2.258,'PROFI'],[2.133,'OPTIK'],[1.617,'OPTIKA'],[1.405,'SOCIVA'],[.893,'SERVIS']])
    glow(m,gold,txt,x-1.582,b+y,.671,.081,.135,1.028)
  for(let j=0;j<3;j++)m.wall(gold,x-1.582,b+.325+.076*j,.654,.433-j*.027,.018)
  for(const s of sides){
    m.box(ironBlue,x+s*1.396,b+.927,.675,.058,.099,.231)
    m.box(0x9e997f,x+s*1.38,b+1.199,.807,.081,.627,.074)
  }
}
function grocery(m,x,w,g){
  const b=g(x)+.08
  shop(m,x,w,b,2.37,48,{door:0,c:0x484137,z:.21,n:3})
  const c=0x4b3b33
  placard(m,x,2.364,.351,w,.716,c,'PEKARA',0xffc582,.238,1.133)
  if(!m.near)return
  // Slim neon pastry panel in the doorway, visible under the tree canopy.
  m.box(ironBlue,x-1.917,b+1.137,.385,.608,2.246,.261)
  m.lit(()=>{
    for(let j=0;j<4;j++){
      const y=b+.443+j*.488
      m.arch([0xecab46,0xd6d095,0xad473b,0x68b973][j],x-1.917,y,.541,.214,.114,.03,.024,12,0,0,tau)
      m.wall(0xffd693,x-1.917,y-.163,.564,.258,.021)
    }
  })
}
function mansard(m,w){
  const y=13.264
  // Steep front pitch followed by a shallow tiled cap above the dormers.
  m.face(zinc,[-w/2,y,.188],[w/2,y,.188],[w/2,y+3.201,-1.068],[-w/2,y+3.201,-1.068])
  for(const side of sides){
    const a=w/2*side
    m.box(0x94877b,a,y+1.557,-7.818,.159,3.168,13.678,'b')
    m.tri(zinc,[a,y,.188],[a,y,-1.078],[a,y+3.201,-1.068])
    m.tri(zinc,[a,y,.188],[a,y+3.201,-1.068],[a,y,-1.078])
  }
  m.box(0x85796e,0,y+1.563,-8.683,w-.075,3.19,15.302)
  tiledHip(m,0,y+3.166,-8.566,w+.273,15.301,.917,12.021,7.018,roof)
  if(m.near)range(33,-w/2,w/2,x=>m.rod(0x474344,[x,y+.057,.219],[x,y+3.161,-1.011],.031,4))
  for(const [x,j] of [[-7.328,1],[-3.622,2],[.086,3],[3.787,4],[7.513,5]]){
    m.box(0x786d61,x,y+1.547,-.465,2.012,2.116,1.017,'b')
    m.box(0x49484d,x,y+2.631,-.438,2.231,.151,1.382,'b')
    sash(m,x,y+1.577,.061,1.579,1.605,{c:j%2?0xc6beaf:0x7e664c,n:2,full:true})
  }
  for(const x of [-5.846,5.946]){
    m.box(0x896857,x,y+4.097,-4.797,.802,1.946,1.706)
    m.box(0x706359,x,y+5.071,-4.797,.981,.155,1.804)
    for(const v of [-5.306,-4.656])m.drum(zinc,x,y+5.234,v,.133,.462,8)
  }
}
function second(m){
  const face=frame(m,'bulevar',way2,13.026,0xc4c0b2,0x787064)
  back(m,face,[0,2,6,7,8],13.028)
  face(3,(w,g)=>{
    m.dressed(()=>m.box(0x998d7e,0,.045,.034,w,5.226,.163,'b'))
    cornice(m,ivory,w,2.948,0,.361,.215)
    cornice(m,trim,w,12.99,0,.661,.423,true)
    strip(m,zinc,0,13.303,.529,w+.673,.569,.093)
    range(7,-8.613,8.613,(x,j)=>{
      const double=j===0||j===3||j===6
      m.box(double?0xb2ad9f:0xccc7b9,x,7.952,.056,double?2.565:2.162,9.487,.079,'b')
      for(let k=0;k<3;k++){
        const y=4.796+3.141*k
        const c=j===2&&k===2||j===5&&k===0?bronze:0xcdc8be
        sash(m,x,y,.098,double?1.863:1.411,2.075,{n:double?3:2,c,sill:granite})
        if(m.near){
          if(double){
            for(const s of sides)m.box(ivory,x+s*1.147,y,.122,.119,2.971,.189,'b')
            strip(m,trim,x,y+1.211,.162,2.319,.142,.182)
          }
          if((k+j*2)%5===2)unit(m,x+.935,y-.964,.389)
        }
      }
    })
    mansard(m,w)
    optic(m,-.184,g)
    grocery(m,4.49,4.424,g)
    shop(m,8.343,1.989,g(8.343)+.114,2.461,38,{door:0,n:1,c:bronze,z:.212})
    shop(m,-4.04,2.135,g(-4.04)+.085,2.537,38,{door:0,n:2,c:ironBlue,z:.218})
    shop(m,-7.738,3.784,g(-7.738)+.086,2.434,21,{door:1,n:3,c:bronze,z:.201})
    placard(m,-7.738,2.433,.481,3.899,.446,0x373032,'CITY BRIDES',0xffe9b6,.215,1.017)
    if(!m.near)return
    number(m,-2.745,2.144,.193,'2')
    for(const x of [-9.976,-5.464,-2.591,6.993,9.822]){
      m.box(0xb6ad98,x,.074,.129,.317,5.202,.243,'b')
      m.box(granite,x,-.989,.164,.418,2.279,.303,'b')
    }
    for(const s of sides)pipe(m,(w/2-.239)*s,g((w/2-.239)*s)+.281,13.224,.317)
    unit(m,8.841,3.231,.484)
  })
}
function dryCleaner(m,x,w,g){
  const orange=0xe27227,paper=0xecebe5,b=g(x)+.11
  shop(m,x,w,b,2.782,21,{z:.234,n:5,c:0xc1c1b9,door:2})
  m.box(0x615d57,x,3.213,.287,w,.902,.373,'b')
  m.box(paper,x,3.213,.498,w-.095,.814,.061,'b')
  strip(m,orange,x,2.873,.578,w,.158,.071)
  if(!m.near)return
  m.lit(()=>{
    m.rod(orange,[x-1.051,3.231,.534],[x-1.051,3.231,.548],.301,18,.292,true)
    const p=[[-.903,3.418],[-1.171,3.418],[-1.187,3.233],[-1.048,3.263],[-.938,3.211],[-.935,3.123],[-1.038,3.058],[-1.191,3.084]]
    m.at(x,0,0,0,()=>{
      for(let i=1;i<p.length;i++)m.rod(white,[...p[i-1],.597],[...p[i],.597],.031,5)
    })
  })
  glow(m,iron,'A',x-.492,3.146,.568,.193,.151,1.093,.09)
  glow(m,iron,'SEC',x+.451,3.052,.573,.352,.133,1.043,.13)
  for(const s of sides){
    m.wall(orange,x+s*w*.289,b+1.236,.391,w*.371,.087)
    m.wall(paper,x+s*w*.293,b+1.139,.393,w*.361,.027)
  }
}
function fourth(m){
  const face=frame(m,'bulevar',way4,14.556,0xc3b9a4,zinc)
  back(m,face,[0,3,4,5],14.559)
  face(2,(w,g)=>{
    cornice(m,ivory,w,14.294,0,.559,.369)
    m.dressed(()=>m.box(0xa69d8b,0,1.262,.041,w,4.986,.161,'b'),9)
    strip(m,ironBlue,0,3.846,.281,w,.381,.161)
    for(let j=0;j<3;j++){
      const y=5.601+3.372*j
      for(const s of sides){
        m.box(0xd0c5af,3.579*s,y,.129,3.737,3.392,.309,'b')
        sash(m,3.579*s,y,.283,2.384,1.881,{c:j===0&&s===1?bronze:chalk,n:3})
        if(m.near){
          strip(m,granite,3.579*s,y+1.38,.426,3.815,.243,.119)
          if(j===1||s<0)unit(m,3.181*s,y-1.348,.543)
        }
      }
      sash(m,0,y-.245,.031,1.451,2.322,{c:bronze})
      balustrade(m,0,y-1.464,.045,3.45,1.224,trim,ironBlue,.995)
    }
    dryCleaner(m,1.931,6.976,g)
    shop(m,-3.764,2.616,g(-3.764)+.137,3.25,38,{door:0,c:ironBlue,n:2,z:.208})
    if(m.near){
      number(m,-2.004,2.387,.179,'4')
      pipe(m,w*.5-.249,g(w*.5-.249)+.12,14.521,.22)
      m.box(0x9c957f,-3.764,3.328,.413,3.231,.263,.842)
    }
  })
  m.box(0x766757,-.197,15.339,5.771,3.074,1.895,2.766)
  m.box(zinc,-.197,16.312,5.771,3.383,.137,3.071)
}
function sixth(m){
  const face=frame(m,'bulevar',way6,14.612,0x928576,zinc)
  back(m,face,[0,2],14.616)
  face(4,(w,g)=>{
    m.dressed(()=>m.box(0x6b6258,0,1.995,.042,w,5.093,.106,'b'))
    strip(m,zinc,0,4.323,.458,w+.392,.491,.275)
    strip(m,ironBlue,0,14.621,.293,w+.387,.433,.166)
    range(5,-6.849,6.849,(x,j)=>{
      for(let k=0;k<3;k++){
        const y=5.991+k*3.37
        m.box(0x7e7363,x,y,.038,2.739,2.938,.072,'b')
        sash(m,x,y,.079,2.114,1.932,{c:(j+k)%3?chalk:bronze,n:3,full:k===0})
        if(m.near&&((j+k*3)%4===0||j===4&&k===2))unit(m,x+.776,y-1.321,.304)
      }
      if(m.near)strip(m,granite,x,14.237,.253,3.33,.262,.189)
    })
    for(const [x,w,code,j] of [[-5.718,4.901,19,2],[-1.544,2.026,38,0],[3.947,7.092,46,1]]){
      shop(m,x,w,g(x)+.103,3.436,code,{z:.24,n:j===0?1:j===1?5:3,door:j,c:j===0?bronze:iron})
    }
    placard(m,3.947,3.404,.514,7.261,.658,0x572e2d,'MARKET',0xffe3b4,.301,1.21)
    placard(m,-5.718,3.381,.474,4.968,.736,0x303639,'KAFE',0xffe3b4,.249,1.227)
    if(m.near){
      number(m,-.127,2.569,.171,'6')
      for(const s of sides)pipe(m,(w*.5-.228)*s,g((w*.5-.228)*s)+.198,14.571,.244)
      m.box(zinc,-1.545,3.478,.548,2.989,.197,1.235)
      range(6,-7.884,7.884,x=>m.box(iron,x,4.284,.256,.049,.08,.436,'b'))
    }
  })
}
function kiosk(m){
  const x=477.349,z=946.246
  const [a,b]=anchors.bulevar
  m.at(x-a,0,z-b,-1.445,()=>{
    const y=ground(m,'bulevar')
    m.at(0,y,0,0,()=>{
      const red=0xb32234, paper=0xf8e3c5
      m.box(ironBlue,0,1.117,0,3.478,2.614,1.914,'d')
      m.box(wine,0,2.433,0,3.891,.437,2.231)
      m.box(0x404643,0,2.724,0,3.991,.157,2.282)
      for(let side=0;side<4;side++)m.at(0,0,0,side*pi/2,()=>{
        const w=side%2?1.939:3.482,z=side%2?1.746:.962
        m.box(red,0,2.451,z+.127,w+.358,.414,.144,'b')
        if(m.near)glow(m,white,'MOJ KIOSK',0,2.343,z+.242,side%2?.155:.217,.151,1.015,.093)
        if(side===2){
          m.box(0x34393c,0,1.678,z+.057,w-.229,1.033,.138,'b')
          m.box(satin,0,1.133,z+.145,w-.128,.112,.375,'b')
          if(m.near)range(14,-1.39,1.39,(x,j)=>{
            const c=[wine,paper,0x51655c,0xc39d54,0x545979][j%5]
            m.box(c,x,.725,z+.036,.201,.549,.093,'b')
            m.wall(paper,x,.894,z+.096,.18,.032)
            m.wall(iron,x,.672,z+.102,.169,.046)
            for(let k=0;k<3;k++)m.wall(m.shade(0xb78353,.358),x,1.402+k*.232,z+.141,.172,.192)
          })
        }else if(side%2){
          const c=side===1?0x8eaa86:0x687e8a
          m.box(iron,0,1.237,z+.047,1.714,1.947,.092,'b')
          m.wall(c,0,1.214,z+.101,1.597,1.807)
          if(m.near){
            m.rod(paper,[0,1.395,z+.118],[0,1.395,z+.144],.475,22,.475,true)
            m.rod(red,[0,1.395,z+.15],[0,1.395,z+.177],.375,22,.375,true)
            glow(m,white,'BG',0,1.286,z+.216,.206,.127,1.171)
            glow(m,paper,'SLAVIJA',0,.619,z+.134,.145,.141,1.083)
            m.wall(paper,0,.534,z+.118,1.118,.026)
          }
        }else{
          m.reflect(()=>m.wall(0x334044,0,1.663,z+.043,3.229,.936))
          if(m.near)for(const s of sides){
            m.box(ironBlue,s*.698,1.663,z+.109,.069,.953,.081)
            m.box(0x6e3534,s*.841,.615,z+.083,1.411,.938,.138,'b')
          }
        }
      })
    })
  })
}
export default function bulevar(m){
  second(m)
  fourth(m)
  sixth(m)
  kiosk(m)
}

