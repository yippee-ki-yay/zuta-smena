// Nemanjina 46a. A row of tall casements and small attic roundels,
// a white party wall on the pizza side, and a rounded balcony stack.
import {pi,tau,cos,sin,lerp,tint,range} from './kit.mjs'
import {frame,shop,number,sash,cornice,pipe,glow,sides,strip,unit,tiledHip,white,iron,stone,bronze,slate,chalk} from './slavija-sw-kit.mjs'

const pts=[[454.14,895.99],[460.19,900.48],[459.5,905.81],[475.64,907.68],[477.67,893.21],[475.57,889.21],[470.25,885.02],[464.92,880.84],[459.5,886.94],[460.73,887.84]]
const render=0xb4a289, fresh=0xeeeae3, cap=0xb5ab9d, plinth=0xada599, joint=0x716758
const whiteStone=0xdcd7ca, window=0x433f38, rail=0x4a473d, brass=0x978367
function oculus(m,x,y,z){
  m.rod(joint,[x,y,z-.044],[x,y,z+.046],.533,18,.532,true)
  m.reflect(()=>m.rod(0x1e272b,[x,y,z+.052],[x,y,z+.092],.389,16,.388,true))
  if(!m.near)return
  m.arch(0xc6bcae,x,y,z+.124,.493,.537,.114,.092,21,0,0,tau)
  m.arch(0xe8e2d5,x,y,z+.171,.396,.432,.043,.043,21,0,0,tau)
  for(const s of sides)m.wall(window,x+.131*s,y,z+.146,.035,.728)
}
function patch(m,x,y,w,h,c){
  if(!m.near)return
  // Broken edges to the remnants of the limewash.
  let last
  const n=9+Math.floor(7*m.random())
  for(let i=0;i<=n;i++){
    const a=tau*(i%n)/n,amp=.74+.46*m.random()
    const p=[x+w*cos(a)*amp*.5,y+h*sin(a)*amp*.5,.077]
    if(last)m.tri(c,[x,y,.077],last,p)
    last=p
  }
}
function ground(m,w,g){
  m.dressed(()=>m.box(plinth,0,1.271,.048,w+.026,5.551,.12,'b'))
  strip(m,whiteStone,0,4.122,.291,w+.315,.323,.199)
  if(!m.near)return
  strip(m,rail,0,4.219,.326,w+.306,.361,.047)
  for(let y=-.38;y<4.019;y+=.489){
    m.wall(tint(plinth,.812),0,y,.123,w,.022)
    const step=y%2>.95?-.389:.352
    for(let i=-3;i<=3;i++){
      const x=step+i*2.82
      if(Math.abs(x)<w/2-.065)m.wall(tint(plinth,.836),x,y+.244,.125,.021,.451)
    }
  }
}
function display(m,x,g,y,z){
  m.box(iron,x,g+1.059,z,.847,2.132,.108,'b')
  if(!m.near)return
  m.lit(()=>{
    m.wall(0xfcf4ed,x,g+1.104,z+.073,.784,1.911)
    m.at(x,g+y,z+.099,0,()=>{
      const red=0xaf1e31
      for(const s of sides){
        m.tri(red,[0,.212,0],[-.141*s,.501,.002],[.153*s,.497,.002])
        m.tri(red,[0,.214,.004],[-.23,-.505,0],[.23,-.505,0])
        m.wall(red,s*.135,.396,.006,.081,.232)
      }
      m.wall(red,0,.318,.008,.195,.265)
    })
  })
  glow(m,rail,'STEM',x,g+.351,z+.111,.107,.145,1.051)
}
function shopfront(m,g){
  const doorB=g(-5.398)+.078
  shop(m,-5.398,1.883,doorB,3.281,38,{n:2,c:bronze,z:.221,door:0})
  m.box(cap,-5.398,3.483,.176,2.343,.333,.38,'b')
  number(m,-4.079,2.494,.178,'46A')
  shop(m,-1.292,4.231,g(-1.292)+.121,3.374,21,{n:3,c:0x6d6251,z:.226})
  shop(m,3.88,4.993,g(3.88)+.114,2.494,21,{n:4,c:0xa09989,z:.21,door:1})
  m.box(0x443c3b,3.88,2.933,.241,4.985,.947,.322,'b')
  if(m.near){
    m.box(brass,3.88,2.914,.419,.056,.957,.049)
    for(const s of sides){
      const x=3.88+1.218*s
      glow(m,chalk,'STEM',x,2.817,.428,.249,.128,1.126)
      m.lit(()=>m.wall(0xd2ad89,x,2.742,.434,1.371,.009))
    }
    display(m,5.69,g(5.69)+.127,1.092,.383)
    for(const x of [-6.361,-4.447,-3.571,.947,1.221,6.543]){
      m.box(whiteStone,x,1.425,.138,.139,4.137,.136,'b')
      m.box(cap,x,3.475,.149,.198,.161,.179,'b')
    }
    m.box(brass,-1.31,2.487,.318,4.206,.081,.069,'b')
    m.at(1.125,0,.582,-pi*.5,()=>{
      for(const y of [2.104,2.939])m.box(iron,0,y,0,1.113,.035,.067)
      m.box(0x7a2031,.144,2.538,0,.814,.818,.105)
      for(const a of [0,pi])m.at(.144,0,0,a,()=>glow(m,white,'STEM',0,2.448,.067,.165,.125,.994))
    })
  }
}
function front(m,w,g){
  ground(m,w,g)
  shopfront(m,g)
  m.dressed(()=>m.box(render,0,9.896,.009,w,11.536,.078,'b'),9)
  m.box(fresh,-6.327,9.803,.101,.918,11.374,.128,'b')
  for(const [x,y,width,h,c] of [
    [-4.789,9.146,3.897,2.419,0xe6e1d5],[-2.851,8.996,1.722,1.471,fresh],[-4.531,13.849,1.626,1.679,0xe0dbc8],
    [.282,15.176,2.516,.943,fresh],[-.185,14.126,1.029,1.591,0xccc3b2],[6.318,15.003,.675,.938,fresh]
  ])patch(m,x,y,width,h,c)
  for(let i=0;i<5;i++){
    const x=-5.083+2.577*i
    if(i%2===0)oculus(m,x,14.312,.123)
    m.box(fresh,x,8.907,.08,1.723,8.518,.076,'b')
    for(let k=0;k<2;k++){
      const y=6.528+4.606*k,c=(i===0&&k===1)||i===3?0xbab6ac:0xe2ddcf
      const blind=(k&&i>2)?.309:i===0?.477:i===3?.657:.911
      sash(m,x,y,.124,1.16,2.704,{c,blind,n:2,glass:window,sill:joint})
      if(!m.near)continue
      for(const side of sides){
        m.box(whiteStone,x+.711*side,y,.178,.147,2.851,.138,'b')
        m.box(0xc0b49d,x+.533*side,y-1.463,.184,.174,.177,.191,'b')
      }
      strip(m,0x766958,x,y-1.391,.411,1.565,.232,.119)
      if(i===3&&!k){
        m.box(0x7e503c,x,y-1.19,.353,.747,.229,.208)
        for(const r of [-1,0,1])m.ball(0x596439,x+.204*r,y-1.021,.362,.169,.17,.126,5,3)
      }
    }
    if(m.near)strip(m,0xf6efe4,x,13.129,.195,1.706,.127,.136)
  }
  m.box(0x7d746a,0,15.622,.011,w+.117,.126,.22,'b')
  pipe(m,w*.5-.208,g(w*.5-.208)+.259,15.632,.237)
}
function landing(m,w,y){
  // Elliptical return of each projecting balcony.
  const arc=[],n=m.near?8:3
  for(const side of sides)for(let j=0;j<=n;j++){
    const a=((side+1)*.25+(j/n)*.5)*pi
    arc.push([side*(w*.5-.854)-.854*cos(a),.116+1.102*sin(a)])
  }
  const bowl=[[arc[0][0],-.25],...arc,[arc.at(-1)[0],-.25]]
  m.plan(whiteStone,bowl,y-.223,y,cap)
  for(let i=1;i<arc.length;i++){
    const [x,z]=arc[i-1],[u,v]=arc[i],angle=Math.atan2(v-z,u-x),width=Math.hypot(v-z,u-x)
    m.at((x+u)*.5,y,(z+v)*.5,angle,()=>{
      const opening=i===n+1
      m.box(whiteStone,0,.476,-.065,width+.039,.878,.134,'b')
      m.box(rail,0,.944,-.024,width+.093,.08,.157)
      if(opening){
        m.wall(rail,0,.551,.021,width-.649,.389)
        if(m.near){
          range(13,-width*.5+.337,width*.5-.337,a=>m.wall(tint(rail,1.389),a,.554,.035,.016,.372))
          m.wall(cap,0,.471,.039,width-.661,.032)
        }
      }
      if(!m.near)return
      m.box(joint,0,-.187,.017,width+.042,.063,.139,'b')
      m.box(0xb9b3a5,0,.134,.012,width+.087,.159,.081,'b')
      m.wall(tint(cap,.765),0,.229,.045,width+.044,.039)
    })
  }
}
function turn(m,w,g){
  ground(m,w,g)
  for(let i=0;i<3;i++){
    const base=4.338+3.496*i
    sash(m,-.539,base+1.365,.021,1.278,2.598,{c:chalk,blind:i===2?.221:.658})
    sash(m,1.024,base+1.706,.021,1.119,1.862,{c:chalk,blind:.667})
    landing(m,w+.596,base)
  }
  cornice(m,chalk,w,15.428,0,.572,.48,true)
  shop(m,0,w-.77,g()+.128,3.026,32,{z:.22,c:slate,n:3})
  m.box(0x3e7253,0,3.379,.232,w-.42,.658,.395,'b')
  if(m.near){
    glow(m,chalk,'BANKA',0,3.236,.449,.268,.142,1.183)
    for(const s of sides){
      m.box(whiteStone,s*(w*.5-.179),1.364,.167,.314,5.458,.184,'b')
      for(let i=0;i<3;i++)m.box(cap,s*(w*.5-.413),4.224+3.486*i,.259,.221,.511,.731)
    }
  }
}
function boulevard(m,w,g){
  ground(m,w,g)
  cornice(m,chalk,w,15.428,0,.572,.48,true)
  m.dressed(()=>m.box(0xded9c9,0,9.776,.011,w,11.06,.059,'b'))
  range(5,-5.966,5.968,(x,i)=>{
    m.box(0xada391,x,9.89,.041,2.158,10.227,.081,'b')
    for(let k=0;k<3;k++){
      sash(m,x,6.048+3.512*k,.082,1.804,2.209,{n:3,c:i===2?bronze:chalk})
      if(i===1&&k===1||i===2&&k===2||i===4&&k===1)unit(m,x-1.328,6.481+3.512*k,.312)
    }
  })
  shop(m,3.71,6.512,g(3.71)+.064,2.906,32,{z:.214,n:5,c:slate,door:3})
  m.box(0x3e7253,3.71,3.392,.18,6.59,.677,.404,'b')
  shop(m,-1.006,1.965,g(-1.006)+.061,3.419,38,{z:.228,n:1,c:bronze,door:0})
  shop(m,-4.531,4.276,g(-4.531)+.062,3.481,42,{z:.218,n:3,c:satinGrey,door:1})
  if(m.near){
    glow(m,white,'BANKA',3.828,3.212,.409,.331,.133,1.084)
    pipe(m,-w/2+.176,g(-w/2)+.267,15.668,.207)
    for(const x of [-2.173,.217,7.103])m.box(cap,x,1.893,.131,.315,4.193,.214,'b')
    // Cash point and the small flag mounted over the side door.
    m.box(iron,1.402,g(1.402)+1.02,.442,.947,2.012,.286)
    m.box(0x8b8d87,1.402,g(1.402)+1.114,.596,.85,1.516,.166)
    m.lit(()=>m.wall(0x6c9ca5,1.402,g(1.402)+1.406,.689,.616,.373))
    for(const i of [-1,1])m.wall(0x2c383a,1.404,g(1.402)+.994+.124*i,.692,.573,.055)
    m.at(6.315,0,.732,-pi/2,()=>{
      m.box(0x508855,0,3.487,0,1.43,.667,.135)
      for(const a of [0,pi])m.at(0,0,0,a,()=>glow(m,white,'ATM',0,3.35,.096,.247,.132,1.125))
    })
  }
}
const satinGrey=0x73787d
function pitchedRoof(m,w){
  const ridge=18.284,y=15.612,z=-5.423
  const colours=[0x985844,0x8e5746],e=w/2+.042,f=-w/2-.127
  m.tri(fresh,[e,y,-10.841],[e,ridge,z],[e,y,0])
  m.tri(whiteStone,[f,y,0],[f,ridge,z],[f,y,-10.841])
  m.box(cap,0,y-.113,-5.421,w+.164,.249,10.839,'t')
  for(const side of [0,1]){
    const toe=side?-10.841:.119,L=side?e:f,R=side?f:e
    const p=(x,t,r=0)=>[x,lerp(y,ridge,t)+r,lerp(toe,z,t)]
    m.face(colours[side],p(L,0),p(R,0),p(R,1),p(L,1))
    if(!m.near)continue
    for(let j=0;j<16;j++){
      const t=j/16
      m.face(0x744435,p(L,t,.026),p(R,t,.026),p(R,t+.007,.026),p(L,t+.007,.026))
    }
    range(37,L,R,x=>m.rod(m.shade(0x985741,.169),p(x,0,.035),p(x,.986,.035),.038,4))
    if(!side)for(const x of [-5.464,-3.442,1.528,4.262,5.394]){
      const t=x>3?.223:.44
      m.face(0x736b63,p(x-.513,.031,.093),p(x+.513,.031,.093),p(x+.513,t,.093),p(x-.513,t,.093))
      m.reflect(()=>m.face(0x486174,p(x-.412,.053,.119),p(x+.412,.053,.119),p(x+.412,t-.021,.119),p(x-.412,t-.021,.119)))
    }
  }
  m.rod(0x684337,[f,ridge,z],[e,ridge,z],.129,6)
  m.box(fresh,-2.01,16.444,-5.307,.836,3.959,.824)
  m.box(joint,-2.01,18.434,-5.307,.907,.145,.904)
  m.box(0x6c6053,0,15.62,-5.321,w,.149,10.701)
}
export default function stem(m){
  const face=frame(m,'stem',pts,15.522,render,0x7a6c61)
  face(5,(w,g)=>{
    front(m,w,g)
    pitchedRoof(m,w)
  },7)
  face(4,(w,g)=>turn(m,w,g))
  face(3,(w,g)=>{
    boulevard(m,w,g)
    tiledHip(m,0,15.556,-4.496,w+.021,9.204,1.269,11.84,3.211)
  })
  face(7,(w,g)=>{
    m.box(fresh,0,6.397,.049,w,18.464,.138,'b')
    strip(m,cap,0,15.56,.131,w,.241,.132)
  })
  for(const i of [0,1,2,9])face(i,(w,g)=>{
    const n=Math.max(1,Math.floor(w/3.028))
    range(n,-w/2+1.639,w/2-1.639,(x,j)=>{
      for(let k=0;k<4;k++){
        const y=3.005+3.353*k
        if(k===3&&m.near)sash(m,x,y,.025,1.383,1.711,{c:chalk})
        else {
          m.reflect(()=>m.wall(m.shade(0x454748,.149),x,y,.039,1.348,1.938))
          if(m.near)m.wall(chalk,x,y,.063,.064,1.953)
        }
      }
    })
    pipe(m,w/2-.546,g(w/2-.546)+.317,15.53)
  })
}

