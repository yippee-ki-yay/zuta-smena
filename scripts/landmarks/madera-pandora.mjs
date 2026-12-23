// Bulevar 48 and Svetozara Markovića 2. The return into the smaller street
// is the clearest sight of the dressed ground floor, paired consoles,
// shallow curved balconies and sculpted stone balusters.
import {pi,range,tint} from './kit.mjs'
import {pandora,street,edge,apartment,ac,conduit,chrome,ivory,white,iron,sides,
  sign,door,disc,hotelLamp,serif,baguette} from './madera-kit.mjs'
import {entry,shop,pharmacyCross} from './madera-retail.mjs'
import {balcony,shell,panel,shutter} from './madera-row.mjs'

const corner=[[-35.61,59.62],[-21.28,60.09],[-20.95,50.78],[-20.66,42.02],
  [-24.23,39.01],[-31.11,38.9],[-41.98,38.73],[-42.19,48.15],[-35.36,48.3]]
const lens=[[-58.41,53.39],[-50.64,53.56],[-50.42,47.98],[-42.19,48.15],[-41.98,38.73],[-58.17,38.48]]
const no44=[[-75.93,52.98],[-58.41,53.39],[-58.17,38.48],[-75.7,38.2]]
const fofa=[[-99.5,52.44],[-75.93,52.98],[-75.7,38.2],[-85.59,38.04],[-88.8,37.99],[-99.25,37.83]]
const paint=0xd9c6aa,sand=0xd1ba97,stone=0xe3d1b7,chalk=0xf2e4d0,cap=0x8e8275,shade=0x927454,cream=0xe7decf
const L=4.713,H=3.872,T=L+4*H
const card=0x2b374b
function consoleStone(m,x,y,z){
  for(let i=0;i<4;i++){
    const c=tint(sand,.977-i*.029)
    m.box(c,x,y-.129-i*.114,z+.203-i*.039,.341-i*.042,.143,.547-i*.121,'btd')
  }
  disc(m,sand,x,y-.247,z+.478,.119,8)
  disc(m,shade,x,y-.247,z+.49,.069,8)
  disc(m,chalk,x,y-.247,z+.501,.039,7)
}
function baluster(m,x,y,z,h){
  const sec=[[.079,.056],[.062,.131],[.033,.203],[.081,.56],[.044,.689],[.075,.776]]
  for(let j=1;j<sec.length;j++){
    const [r,a]=sec[j-1],[q,b]=sec[j]
    m.face(stone,[x-r,y+a*h,z],[x+r,y+a*h,z],[x+q,y+b*h,z],[x-q,y+b*h,z])
    m.face(tint(stone,.824),[x+r,y+a*h,z],[x,y+a*h,z-.092],[x,y+b*h,z-.092],[x+q,y+b*h,z])
  }
}
function curved(m,x,y,w,bow=true,rich=true){
  m.at(x,y,0,0,()=>{
    const dz=(u)=>.875+(bow?.284*(1-4*u*u):0),n=bow?9:2
    for(let j=0;j<n;j++){
      const a=j/n-.5,b=(j+1)/n-.5
      const A=[a*w,0,dz(a)],B=[b*w,0,dz(b)]
      const lift=([u,,v],t,k=0)=>[u,t,v+k]
      m.face(sand,lift(A,-.178),lift(B,-.178),lift(B,.114),lift(A,.114))
      m.face(stone,lift(A,.077),lift(B,.077),[b*w,.077,0],[a*w,.077,0])
      m.face(0xa99076,[a*w,-.178,0],[b*w,-.178,0],lift(B,-.178),lift(A,-.178))
      if(m.near){
        m.face(chalk,lift(A,.08,.033),lift(B,.08,.033),lift(B,.169,.033),lift(A,.169,.033))
        m.face(stone,lift(A,.911,.035),lift(B,.911,.035),lift(B,1.072,.035),lift(A,1.072,.035))
        m.face(cap,lift(A,1.072,.046),lift(B,1.072,.046),lift(B,1.114,.046),lift(A,1.114,.046))
        m.face(stone,lift(A,1.114,.052),lift(B,1.114,.052),lift(B,1.114,-.111),lift(A,1.114,-.111))
      }else m.face(stone,lift(A,.133),lift(B,.133),lift(B,.934),lift(A,.934))
    }
    if(!m.near)return
    for(const d of sides){
      const u=d*(w*.5-.107)
      m.box(stone,u,.543,.824,.219,.963,.219,'td')
      m.box(chalk,u,1.051,.476,.194,.135,.911,'b')
      m.box(sand,u,.039,.498,.192,.17,.921,'b')
      if(rich)consoleStone(m,u*.79,-.174,.118)
      for(let j=0;j<3;j++)m.box(stone,u,.507,.145+j*.216,.071,.887,.087,'td')
    }
    range(Math.round(w/.223)-1,-w*.5+.248,w*.5-.248,u=>baluster(m,u,.092,dz(u/w)-.033,1.079))
  })
}
function colonnade(m,w,n,central){
  for(let j=0;j<4;j++){
    const y=L+H*j
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(x,i)=>{
      const balcony=central?j<3:(i===1||i===n-2)&&j<3
      const doorH=balcony?2.806:2.153
      const a=y+(balcony?.121:.851),u=central?1.648:1.354
      if(central){
        // Narrower arched return lights flanking the double sash.
        for(const d of sides)apartment(m,x+d*1.36,a+doorH*.5,.107,.549,doorH,1,ivory,.293)
      }
      m.box(tint(paint,.934),x,y+1.71,.058,u+.155,doorH+.183,.221,'btd')
      apartment(m,x,a+doorH*.5,.193,u,doorH,2,ivory,.276,false,false)
      if(balcony)curved(m,x,y+.09,central?3.632:2.382,central||j===1,j<2)
      if(!m.near)return
      for(const s of sides){
        const p=x+s*(u*.5+.108)
        m.box(chalk,p,a+doorH*.52,.181,.112,doorH+.277,.207,'btd')
        if(j<3)m.box(stone,p,a+doorH*.74,.251,.164,.205,.139,'btd')
      }
      m.box(chalk,x,a+doorH+.079,.217,u+.396,.182,.218,'b')
      m.box(cap,x,a-.068,.267,u+.352,.099,.262,'bd')
      if(j===2&&!central){
        m.arch(stone,x,a+doorH+.046,.276,u*.55,.414,.089,.116,8)
        m.box(tint(sand,.906),x,a+doorH+.513,.304,.201,.216,.14,'b')
      }
      if(!balcony&&j<2){
        m.box(sand,x,y+.442,.096,u+.159,.479,.126,'b')
        m.wall(0xba9e7b,x,y+.441,.176,u-.089,.288)
        m.wall(stone,x,y+.441,.201,u-.18,.191)
      }
      if(!central&&i===0&&j%2===1)ac(m,x+1.207,y+.994,.097,.716)
      if(!central&&i===n-1&&j===1)ac(m,x-.847,y+.344,.11)
    })
    if(j===1||j===3)m.box(tint(stone,1.031),0,y-.067,.194,w+.174,.116,.431,'b')
  }
}
function render48(m,g,i,j,n,fn){
  edge(m,corner[i],corner[j],g,(w,ground)=>{
    const central=i===3
    // Pale rusticated ground storey below a warm ochre render.
    panel(m,0,1.765,.069,w,5.768,cream,11)
    for(const d of sides){
      const x=d*(w*.5-.171)
      panel(m,x,1.943,.093,.471,5.231,cream,10)
      panel(m,x,(L+T)*.5,.052,.422,T-L,tint(sand,1.058),24)
    }
    for(const [v,c,t,d] of [[L-.169,sand,.293,.41],[L+.033,chalk,.125,.537],[L+.147,cap,.083,.573],[T-.535,stone,.261,.398],[T-.293,sand,.162,.557],[T-.074,chalk,.196,.692],[T+.107,cap,.171,.836]])m.box(c,0,v,d*.45,w+d*.7,t,d,'b')
    if(m.near){
      range(Math.round(w/.416),-w*.5+.126,w*.5-.126,x=>m.box(tint(stone,.952),x,T-.47,.408,.176,.236,.294,'bt'))
      if(!central)conduit(m,w*.5-.567,.142,T-.516,.295)
    }
    colonnade(m,w,n,central)
    fn(w,ground)
  })
}
function pandoraStore(m,g,a,b,d=0){
  shop(m,g,a,b,'PANDORA','jewel',{board:0xefe6d8,frame:0x9b785e,face:.233,portal:d,height:1.108,
    signFace:(m,w,y,z)=>{
      const s=Math.min(.438,w*.092)
      serif(m,0x2d201a,'PANDORA',0,y-s*.474,z,s,.161,1.209)
      const cx=s*1.208,ty=y+.664*s
      for(const t of [-1,0,1]){
        baguette(m,0x2d221c,[cx+.099*t,ty,z],[cx+.131*t,ty+.112-.031*Math.abs(t),z],.021)
        disc(m,0x2d221c,cx+.131*t,ty+.153-.031*Math.abs(t),z,.026,5)
      }
      m.lit(()=>m.wall(0xffedc3,0,y-.448,z,w*.806,.026))
    }
  })
}
function apoteka(m,g){
  shop(m,g,-4.146,.338,'BELLA','chemist',{board:ivory,ink:0x19866a,frame:0xc5c5b7,face:.229,portal:1,height:.921,size:.431,bold:.17,letter:false})
  if(!m.near)return
  pharmacyCross(m,-3.907,g(-3.866)+3.472,1.218)
  const x=-2.68,b=g(x)
  m.wall(0x195c43,x,b+1.861,.673,1.047,1.187)
  for(const d of [0,1])m.lit(()=>m.wall(0x91dc8c,x,b+2.033,.693,d?.117:.496,d?.496:.117))
  m.lit(()=>sign(m,white,'APOTEKA',x,b+1.464,.708,.111,.139))
}
function heritage(m,g){
  m.dressed(()=>m.plan(paint,corner,-2.981,T,0x6d594c))
  render48(m,g,3,4,1,(w,grade)=>pandoraStore(m,grade,-w*.5+.325,w*.5-.351,1))
  render48(m,g,4,6,6,(w,grade)=>{
    pandoraStore(m,grade,-w*.5+.323,-4.182)
    apoteka(m,grade)
    shop(m,grade,.367,5.282,'MULTI COOK','frozen',{board:0xc83029,ink:white,face:.234,portal:-1,frame:iron,size:.341,bold:.172})
    m.at(0,0,.216,0,()=>entry(m,grade,6.967,2.021,'48',0x5f4633))
  })
  render48(m,g,1,3,6,(w,grade)=>{
    pandoraStore(m,grade,w*.5-3.719,w*.5-.488)
    m.at(0,0,.221,0,()=>entry(m,grade,1.469,2.22,'2',0x57412e))
    m.at(-4.132,0,.206,0,()=>{
      for(const x of [-1.713,1.716]){
        const b=grade(x-4.132)
        door(m,x,b,.171,2.06,3.526,0x49382b,0x584836,true,chrome)
        if(m.near){
          m.box(sand,x,b+3.664,.267,2.358,.221,.436,'b')
          m.arch(stone,x,b+3.759,.385,.948,.464,.169,.243,10)
        }
      }
    })
    if(!m.near)return
    ac(m,w*.5-1.048,grade(w*.5-1)+3.948,.791,.727)
    ac(m,3.01,grade(3)+3.392,.27,.874)
    m.box(card,3.279,2.631,.334,.627,.613,.079,'b')
    m.lit(()=>{
      sign(m,ivory,'СВЕТОЗАРА',3.279,2.696,.399,.055,.144)
      sign(m,ivory,'МАРКОВИЋА',3.279,2.565,.399,.055,.144)
      sign(m,ivory,'2',3.279,2.397,.399,.102,.144)
    })
    m.box(card,w*.5-.91,4.652,.613,1.116,.281,.094,'b')
    m.lit(()=>m.wall(white,w*.5-.91,4.659,.679,.903,.036))
  })
  edge(m,corner[0],corner[1],g,w=>{
    for(let j=0;j<4;j++)range(4,-w*.382,w*.382,x=>apartment(m,x,L+H*(j+.511),.007,1.526,1.966,2,ivory,1,true))
  })
  // Truncated corner on the hipped, dormered attic.
  const inset=corner.map(([x,z])=>[-30.762+(x+30.762)*.805,48.442+(z-48.442)*.786])
  const atop=p=>[p[0],T+2.81,p[1]],base=p=>[p[0],T+.092,p[1]]
  for(let i=0;i<corner.length;i++){
    const j=(i+1)%corner.length
    m.face(0x8e5543,base(corner[i]),base(corner[j]),atop(inset[j]),atop(inset[i]))
  }
  m.plan(0x986550,inset,T-.112,T+2.831,0x815744)
  for(const [i,j,n] of [[4,6,3],[1,3,3],[3,4,1]])edge(m,corner[i],corner[j],g,w=>{
    range(n,-w*.309,w*.309,x=>{
      m.box(0xb7a38a,x,T+.881,-1.101,1.551,1.623,1.682,'b')
      m.gable(cream,x,T+1.604,-.127,1.789,.601,1.731,0x885b4c)
      apartment(m,x,T+.941,-.245,.984,1.193,2,chrome,0,true)
    })
  })
}


function optician(m,g){
  const c=0xb7ae9d
  shell(m,g,lens,[4,5],[[0,1],[2,3]],6,c,{attic:true,kind:2},4.091,3.172,(w,grade,y,t,h)=>{
    for(let j=0;j<6;j++){
      const a=y+j*h
      for(const s of sides){
        const u=s*5.83
        apartment(m,u,a+1.627,.015,2.549,1.738,3,ivory,.244,false,m.random()<.34)
        if(j%3===1)ac(m,u,a+.476,.112,.691)
        apartment(m,s*1.712,a+1.455,.032,2.487,2.479,3,j===3?0x745644:ivory)
        if(j===1&&s===1)shutter(m,s*1.67,a+1.637,.66,3.121,2.766,ivory)
      }
      balcony(m,0,a,7.059,c,0x56564c,j%2===0)
      m.box(tint(c,.882),0,a+.602,.012,w,.105,.192,'bt')
    }
    for(const x of [-3.831,3.829])panel(m,x,(y+t)*.5,.17,.548,t-y,c,18)
    shop(m,grade,-7.964,.697,'MULTILENS','optical',{board:0x31302f,frame:0xb89c7a,ink:white,portal:1,size:.427,bold:.161,pitch:1.226})
    entry(m,grade,2.303,1.549,'46')
    shop(m,grade,3.862,7.979,'','optical',{board:0x8b7054,frame:0x806854,portal:0})
    if(!m.near)return
    // Two interlocking spectacles on the projecting plaque.
    m.at(-7.374,grade(-7.31)+3.28,.881,-pi/2,()=>{
      m.box(0x423c39,0,0,0,1.058,.797,.139)
      m.lit(()=>{
        for(const s of sides)m.arch(ivory,s*.213,0,.091,.155,.155,.054,0,12,0,0,pi*2)
        m.wall(ivory,0,0,.093,.163,.042)
      })
    })
  })
}
function noFortyFour(m,g){
  const c=0xc9bdab
  shell(m,g,no44,[2,3],[[0,1]],6,c,{attic:true},4.133,3.233,(w,grade,y,t,h)=>{
    const b=grade(0)
    for(let i=0;i<3;i++){
      const x=(i-1)*5.93
      panel(m,x,y+(t-y)*.5,.256,4.786,t-y,tint(c,1.049),6)
      for(let j=0;j<6;j++){
        const a=y+j*h
        for(const d of sides)apartment(m,x+d*1.083,a+1.692,.436,1.676,1.796,2,j===1?0x735d4d:ivory,.17,false,(i+j)%4===0)
        if(j%3===0)ac(m,x-.617,a+.419,.444,.706)
        m.box(tint(c,.696),x,a+.616,.413,4.797,.147,.252,'bd')
      }
    }
    for(const s of sides){
      const q=s*2.966
      for(let j=0;j<6;j++)apartment(m,q,y+h*j+1.665,.002,.714,1.677,1,0x777065,.24)
    }
    shop(m,grade,-8.61,-1.493,'IDEA','market',{frame:0x503f39,board:0xb82826,ink:white,size:.464,bold:.223,pitch:1.084})
    entry(m,grade,0,1.927,'44')
    shop(m,grade,1.511,8.632,'','dress',{frame:iron,board:0x453d36,portal:1})
    if(m.near)for(let i=0;i<5;i++)hotelLamp(m,1.979+i*1.496,b+3.287,.579,.157)
  })
}
function bakerySign(m,w,y,z){
  // The two Cyrillic Фs use the bakery's large round counters.
  const h=.391
  const title=' О А'
  sign(m,white,title,0,y-h*.5,z,h,.159,0,1.194)
  for(const i of [0,2]){
    const x=(i-1.5)*h*1.194
    m.arch(white,x,y,z,h*.385,h*.323,.062,0,12,0,2*pi)
    m.wall(white,x,y,z,.072,h*1.201)
  }
}
function market(m,g){
  const c=0xb0aa9e
  shell(m,g,fofa,[2,5],[[0,1]],7,c,{kind:2,attic:true},4.306,3.111,(w,grade,y,t,h)=>{
    for(let j=0;j<7;j++){
      const a=y+j*h
      for(let i=0;i<6;i++){
        const x=(i-2.5)*3.798
        if(j===0&&i<3){
          apartment(m,x,a+1.614,.402,3.486,2.667,3,chrome)
          if(m.near)m.box(0x77695b,x,a+.165,.296,3.788,.204,.751,'b')
          continue
        }
        apartment(m,x,a+1.683,.011,i%3===1?1.543:2.384,1.663,i%3===1?2:3,m.random()<.717?ivory:0x988879,.154,false,m.random()<.279)
        if(m.random()<.188)ac(m,x-.318,a+.44,.126,.73)
      }
      if(j>0&&j<5){
        m.box(0x8a786b,-6.947,a+.331,.061,9.336,.486,.283,'bd')
        m.box(tint(c,.813),5.764,a+.361,.057,10.92,.227,.216,'bd')
      }
    }
    for(const x of [-2.001,1.954])panel(m,x,(t+y)*.5,.092,.657,t-y,c,28)
    shop(m,grade,-11.601,-1.741,'AZIA MARKET','market',{board:0xb12724,ink:0xf5e4a5,frame:0x4c392f,bold:.194,portal:1,size:.397})
    entry(m,grade,0,1.871,'42')
    shop(m,grade,1.742,11.452,'','bakery',{board:0x414e4e,ink:white,portal:-1,signFace:bakerySign})
    if(!m.near)return
    for(const x of [3.919,10.717])m.box(0xb5b096,x,grade(x)+3.399,.576,.084,.699,.092,'b')
    m.at(10.841,grade(10.841)+3.408,.966,-pi/2,()=>{
      m.box(0x34403d,0,0,0,1.149,.614,.085)
      m.lit(()=>m.arch(ivory,0,0,.061,.178,.119,.047,0,11,0,2*pi))
      m.wall(ivory,0,0,.065,.047,.393)
    })
  })
}
export default function southwest(m){
  street(m,pandora,g=>{
    heritage(m,g)
    optician(m,g)
    noFortyFour(m,g)
    market(m,g)
  })
}
