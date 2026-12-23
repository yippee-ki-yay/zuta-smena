// Deligradska 1. The narrow splayed corner carries a small stone balcony.
// The pizza counter continues around the corner to Deligradska.
import {pi,tau,cos,sin,tint,range,lerp} from './kit.mjs'
import {sides,frame,anchors,sash,cornice,pipe,reveal,strip,shop,number,glow,white,iron,chalk,satin,unit} from './slavija-sw-kit.mjs'

const pts=[[443.25,884.85],[452.68,892.52],[464.04,879.27],[459.22,875.69],[455.13,872.66],[452.86,872.66],[448.05,878.75],[446.61,880.58]]
const plaster=0xc2cdba, mould=0xe8e7d6, shadow=0xa29b8d, wine=0xbd241d, coal=0x211f21, gold=0xffbb2c
const base=0x78695e, dark=0x494238
function pier(m,x,h,y,z=.094){
  m.box(mould,x,y,z,.224,h,.2,'b')
  if(!m.near)return
  for(const s of sides){
    m.box(shadow,x+.142*s,y,z-.04,.072,h-.066,.11,'b')
    m.box(chalk,x+s*.131,y,z+.082,.065,h-.097,.083,'b')
    for(const r of [-1,1]){
      const d=y+s*(h*.48-r*.113)
      m.box(mould,x,d,z+.012,.365,.103,.231,'b')
    }
  }
}
function cartouche(m,x,y,z,w){
  if(!m.near)return
  m.box(shadow,x,y,z-.053,w,.439,.093,'b')
  m.box(0xcac7b4,x,y,z+.014,w-.153,.339,.062,'b')
  for(const side of sides){
    const a=x+side*w*.251
    for(const r of [-1,1])m.rod(chalk,[a-.13,y+.056*r,z+.052],[a+.135,y-.038*r,z+.075],.052,4)
    m.box(mould,x+side*(w/2-.062),y,z+.047,.089,.401,.154,'b')
  }
  m.ball(mould,x,y,z+.084,.134,.13,.092,6,4)
}
function windows(m,w,n,door=false){
  const h=door?3.003:2.561
  range(n,-w*.5+w/(n*2),w*.5-w/(n*2),(x,j)=>{
    const frame=j===n-1&&n>1?0x7d654f:chalk
    sash(m,x,8.165-h/2,.034,1.286,h,{c:frame,n:2,blind:door?.73:j===n-1?.167:.672})
    if(m.near){
      reveal(m,x,8.17-h/2,.191,1.578,h+.175,mould,.185,.156)
      cartouche(m,x,8.625,.185,1.933)
      strip(m,mould,x,8.372,.311,2.013,.269,.092)
      strip(m,0xbcb5a9,x,8.939,.299,2.103,.24,.112)
      if(!door)cartouche(m,x,5.139,.15,1.327)
      for(const side of sides){
        m.box(mould,x+.808*side,8.177,.131,.209,.22,.258,'b')
        m.box(mould,x+.611*side,8.655,.232,.064,.234,.094,'b')
      }
    }
  })
}
function common(m,w){
  m.box(0xaba38f,0,4.533,.081,w+.046,.198,.189,'b')
  strip(m,mould,0,4.631,.31,w+.283,.37,.136)
  strip(m,0xdcd9c3,0,4.842,.212,w+.159,.251,.131)
  strip(m,0xbdb4a6,0,9.004,.162,w+.189,.171,.163)
  cornice(m,mould,w,9.516,0,.62,.403,true)
  strip(m,dark,0,9.874,.395,w+.384,.49,.079)
  if(m.near){
    for(const side of sides)pier(m,side*(w/2-.224),4.26,6.929)
  }
}
function badge(m,x,y,z,r){
  m.rod(white,[x,y,z-.067],[x,y,z+.011],r,18,r,true)
  m.lit(()=>m.rod(wine,[x,y,z+.011],[x,y,z+.038],r*.882,18,r*.866,true))
  m.lit(()=>m.arch(gold,x,y,z+.047,r*.576,r*.546,r*.171,.042,18,0,.636,tau-.743))
  m.lit(()=>m.tri(white,[x,y,z+.083],[x+1.06*r,y-.284*r,z+.083],[x+.926*r,y+.467*r,z+.083]))
}
function menu(m,x,b,z){
  m.box(coal,x,b+.899,z,.727,1.791,.082,'b')
  if(!m.near)return
  m.wall(0xffdc9a,x,b+.849,z+.049,.668,1.616)
  for(let i=0;i<3;i++){
    const y=b+.334+i*.5
    m.wall(wine,x+.08,y+.095,z+.061,.411,.094)
    m.rod(0xad542b,[x-.118,y,z+.058],[x-.118,y,z+.071],.179,9,.166,true)
    m.rod(gold,[x-.118,y,z+.072],[x-.118,y,z+.091],.149,9,.131,true)
    for(const s of sides)m.wall(wine,x-.118+.059*s,y+.033*s,z+.119,.064,.063)
    m.wall(dark,x+.162,y-.066,z+.086,.211,.073)
  }
}
function counter(m,x,w,b,canopy){
  shop(m,x,w,b,2.823,51,{n:4,c:coal,door:2})
  const z=canopy?1.593:.359
  if(canopy){
    for(const side of sides){
      const u=x+side*(w/2-.08)
      m.box(coal,u,(b+2.917)/2,z-.181,.094,2.917-b,.118)
      m.rod(satin,[u,2.294,z-.129],[u,2.926,.073],.046,5)
    }
    m.box(coal,x,2.79,z*.492,w+.042,.103,z)
    m.box(0xa83424,x,2.922,z*.426,w+.075,.197,z*.92)
    m.box(0x7b2823,x,b+.563,.341,w*.534,.881,.183,'b')
    m.box(satin,x,b+1.014,.472,w*.609,.091,.56)
    if(m.near){
      for(let i=0;i<4;i++){
        const u=x+w*(i-1.5)/4
        m.lit(()=>m.box(0xffda8f,u,2.702,.669,.393,.057,.127))
      }
      menu(m,x-w/2+.376,b+.193,.377)
    }
  }
  m.box(wine,x,3.118,z-.102,w+.059,.628,.221)
  strip(m,white,x,3.429,z+.032,w+.065,.262,.031)
  strip(m,white,x,2.811,z+.032,w+.065,.262,.029)
  if(!m.near)return
  glow(m,white,'CARIBIC',x-.709,2.942,z+.051,.337,.178,.937,.084)
  glow(m,gold,'PIZZA',x+1.074,3.001,z+.054,.215,.165,.968,.104)
  badge(m,x-2.311,3.116,z+.092,.257)
}
function ledge(m,w){
  m.box(mould,0,4.867,.38,w+.068,.323,.942)
  m.box(shadow,0,4.615,.278,w-.068,.186,.708,'b')
  m.box(mould,0,5.724,.834,w+.074,.132,.211)
  if(!m.near)return
  for(const s of sides){
    m.box(mould,(w*.5-.074)*s,5.724,.372,.176,.134,.774)
    m.box(mould,(w*.5-.144)*s,5.314,.728,.27,.662,.267)
    m.box(shadow,s*.773,4.511,.287,.268,.474,.576)
    for(let i=0;i<3;i++)m.drum(mould,s*(w/2-.089),5.33,.116+.198*i,.056,.693,6)
  }
  range(8,-.768,.768,u=>m.lathe(mould,u,4.961,.791,[[.078,0],[.095,.186],[.04,.431],[.059,.571],[.076,.721]],6))
}
function canopySide(m,w,g){
  m.box(base,0,-.62,.076,w,3.749,.162,'b')
  m.box(0x635647,0,1.23,.091,w,.112,.215,'b')
  shop(m,-5.726,1.672,g(-5.726)+.104,3.19,51,{n:1,c:coal,door:0})
  number(m,-6.907,2.317,.183,'1')
  for(const [x,j] of [[-2.543,0],[.536,1],[3.723,2],[6.236,3]]){
    sash(m,x,2.732,.028,1.351,1.858,{n:2,c:chalk})
    if(m.near)cartouche(m,x,4.029,.175,1.697)
    if(j===0||j===2){
      m.box(wine,x,1.103,.336,1.462,1.701,.71,'b')
      m.box(iron,x,.984,.718,1.336,1.289,.132,'b')
      if(m.near){
        m.reflect(()=>m.wall(0x536171,x,.971,.799,1.209,1.172))
        m.wall(coal,x,.871,.818,.027,1.171)
        for(let i=0;i<3;i++)m.wall(satin,x,.54+.268*i,.811,1.198,.031)
        glow(m,white,'MAXIM',x,1.692,.716,.169,.153,1.04,.097)
      }
    }
  }
  if(!m.near)return
  menu(m,-.875,1.972,.19)
  m.box(iron,-4.918,3.49,.63,.068,.084,1.131)
  m.box(wine,-4.925,3.144,1.197,1.322,.742,.182)
  glow(m,chalk,'PIZZA',-4.933,3.024,1.299,.186,.156,1.07)
  m.at(-4.925,3.144,1.197,pi,()=>glow(m,chalk,'PIZZA',0,-.12,.105,.186,.156,1.07))
  m.at(-4.329,0,1.14,-pi/2,()=>{
    m.box(wine,0,3.986,0,1.31,.679,.126)
    for(const side of [0,pi])m.at(0,0,0,side,()=>glow(m,chalk,'PIZZA',0,3.871,.081,.225,.139,1.064,.117))
  })
  unit(m,4.963,4,.198)
  pipe(m,4.769,g(4.769)+.201,9.923)
}
function roof(m){
  const [x,z]=anchors.caribic
  const a=[-1.789,12.324,2.408],b=[1.846,12.324,-1.909]
  // Each run is cut all the way back to the ridge so the roof follows
  // the diagonally cut corner as well as the party wall.
  const vertex=i=>[pts[i][0]-x,9.913,pts[i][1]-z]
  for(const [left,right,p,q] of [[0,1,a,a],[1,2,a,b],[2,4,b,b],[4,5,b,b],[5,0,b,a]]){
    const l=vertex(left),r=vertex(right),col=0x8b5845
    if(p===q)m.tri(col,l,r,p)
    else m.face(col,l,r,q,p)
    m.rod(0x6f4131,l,p,.092,6)
    if(!m.near)continue
    function pt(u,v,dy=0){
      return [0,1,2].map(i=>lerp(lerp(l[i],r[i],u),lerp(p[i],q[i],u),v)+(i===1?dy:0))
    }
    for(let j=0;j<18;j++){
      const u=j/18,v=u+.005
      m.face(0x71412e,pt(0,u,.028),pt(1,u,.028),pt(1,v,.028),pt(0,v,.028))
    }
    const n=Math.round(Math.hypot(r[0]-l[0],r[2]-l[2])/.321)
    range(n,.016,.982,u=>m.rod(m.shade(0x9a604a,.145),pt(u,.008,.036),pt(u,.951,.036),.033,4))
  }
  m.rod(dark,a,b,.146,7)
  for(const [u,v] of [[3.356,-3.213],[-.475,-1.66],[-1.012,4.217]]){
    m.box(0x9c7864,u,11.503,v,.651,2.498,.698)
    m.box(0x714f43,u,12.762,v,.87,.154,.801)
    m.box(0x514a40,u,12.871,v,.665,.138,.663)
  }
}
export default function caribic(m){
  const face=frame(m,'caribic',pts,9.92,plaster,0x614b44)
  face(2,(w,g)=>{
    common(m,w)
    windows(m,w,3)
    m.box(base,0,-.557,.076,w,2.18,.158,'b')
    counter(m,-2.13,5.921,g(-2.13)+.104,true)
    shop(m,2.967,2.102,g(2.967)+.117,2.623,51,{door:0,c:0x4e493f,n:2})
    m.box(coal,2.967,2.941,.19,2.317,.579,.383,'b')
    if(m.near){
      glow(m,white,'PIZZA',2.967,2.862,.411,.178,.134,1.12)
      menu(m,.996,g(.996)+.154,.195)
      unit(m,4.723,3.66)
      pipe(m,-5.22,g(-5.22)+.204,9.91)
    }
  },4)
  face(4,(w,g)=>{
    common(m,w)
    windows(m,w,1,true)
    ledge(m,w)
    shop(m,0,w-.426,g()+.067,3.204,51,{door:0,n:1,c:dark})
    m.box(0x2e2d2c,0,3.478,.079,2.029,.524,.216)
    if(m.near)glow(m,white,'CARIBIC',0,3.353,.21,.214,.164,1.029,.081)
  })
  face(5,(w,g)=>{
    common(m,w)
    windows(m,w,4)
    canopySide(m,w,g)
  },0)
  for(const i of [0,1])face(i,(w,g)=>{
    common(m,w)
    const n=i===0?3:4
    range(n,-w*.5+1.887,w*.5-1.887,(x,j)=>{
      sash(m,x,6.826,.016,1.309,2.362,{c:j%2?dark:chalk})
      m.reflect(()=>m.wall(0x3b4344,x,3.132,.066,1.322,1.673))
    })
    pipe(m,w/2-.657,g(w/2-.657)+.226,9.928)
  })
  roof(m)
}

