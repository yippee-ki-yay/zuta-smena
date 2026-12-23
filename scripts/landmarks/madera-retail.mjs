// Small display windows with geometry at several depths. All merchandising
// is drawn here, inside the local shop plane, without photographs or decals.
import {pi,sin,cos,range,tint} from './kit.mjs'
import {label,plate} from './bulevar-detail.mjs'
import {sides,brass,ivory,chrome,white,iron,black,door,menu,disc,hotelLamp,
  lampRow,baguette} from './madera-kit.mjs'
const colors=[0xa7482f,0x7e843f,0xd5af61,0xc07446,0xc9b6a7,0x744c3b,0x90806a]
const pharmacy=[0xebdfc9,0x79ab9a,0xb5c7d7,0xb1bc8d,0xd2a995,0xe1dad2]
const pages=[0xac4436,0x76432d,0x9e9c8b,0x56606a,0x39474e,0xe1bf8e,0x47777d]
const clothes=[0x826964,0xb43937,0xdbc6aa,0x404657,0xe8e7d3,0x425243]
const choice=(m,list)=>list[Math.floor(m.random()*list.length)]
export function pharmacyCross(m,x,y,z){
  const neon=()=>{
    for(const d of [0,1]){
      m.box(0x1b4338,0,0,.019,d?.347:.977,d?.977:.347,.147,'b')
      m.lit(()=>m.wall(0x48e184,0,0,.113,d?.241:.874,d?.874:.241))
    }
    m.lit(()=>m.wall(0xd0ffd0,0,0,.127,.459,.148))
  }
  m.at(x,y,z,-pi*.5,()=>{
    m.box(black,-.447,0,0,.792,.088,.119,'r')
    neon()
    m.at(0,0,0,pi,neon)
  })
}
function shelves(m,w,kind){
  const c=kind==='chemist'?pharmacy:kind==='books'?pages:colors
  const small=kind==='books'||kind==='chemist'
  const n=Math.min(19,Math.ceil(w/(small?.198:.297)))
  for(let j=0;j<4;j++){
    const y=.343+j*.438
    m.box(0xb4a391,0,y,.192,w,.066,.228,'btd')
    for(let i=0;i<n;i++){
      const h=.207+m.random()*(small?.172:.129)
      const x=w*((i+.5)/n-.5)
      const col=m.shade(choice(m,c),.107)
      m.wall(col,x,y+h*.5+.039,.157,w*(small?.844:.919)/n,h)
      if(kind!=='books')m.wall(j%2?0xe0ccae:0xb2a87b,x,y+.162,.178,w*.621/n,.037)
      if((i+j)%4===0)m.wall(0xf3dfb3,x,y,.329,.093,.063)
    }
  }
  m.lit(()=>m.wall(0xd7ab69,0,2.054,.154,w*.93,.059))
}
function neck(m,x,y,c,z=.239){
  m.box(0xa1856c,x,y,z,.441,.061,.35,'b')
  m.box(c,x,y+.329,z,.184,.254,.184,'bd')
  const A=[x-.227,y+.045,z+.143],B=[x+.227,y+.045,z+.143]
  const C=[x+.196,y+.306,z+.123],D=[x-.196,y+.306,z+.123]
  m.face(c,A,B,C,D)
  m.face(c,D,C,[x+.087,y+.387,z+.075],[x-.087,y+.387,z+.075])
  const a=[x-.118,y+.327,z+.168],b=[x,y+.143,z+.179],d=[x+.118,y+.327,z+.168]
  baguette(m,brass,a,b,.016)
  baguette(m,brass,b,d,.016)
  m.lit(()=>disc(m,0xffcb85,x,y+.149,z+.193,.037,7))
}
function jewels(m,w){
  const n=Math.max(1,Math.floor(w/.507))
  for(let i=0;i<Math.ceil(w/.142);i++)m.wall(0xc69f84,i*.142-w*.5+.061,1.448,.106,.027,2.633)
  for(let j=0;j<2;j++){
    const y=.475+j*.711
    m.box(0xb78a66,0,y,.245,w,.071,.361,'b')
    m.lit(()=>m.wall(0xffe2ab,0,y+.039,.432,w-.048,.031))
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(x,i)=>{
      neck(m,x,y+.093,(i+j)%3===1?0x514740:0xe7d7c6)
      m.wall(0xf2e2ce,x+.069,y+.122,.459,.099,.054)
    })
  }
  m.lit(()=>{
    m.wall(0xffdeaf,0,2.611,.191,w-.075,.091)
    for(const d of sides)m.wall(0xffdfad,d*(w*.5-.046),1.376,.191,.05,2.56)
  })
  for(const d of sides){
    disc(m,0x725139,d*w*.196,2.187,.193,.136)
    m.arch(brass,d*w*.196,2.187,.221,.125,.125,.027,0,12,0,0,pi*2)
  }
}
function spectacles(m,w){
  const n=Math.min(9,Math.ceil(w/.451))
  for(let j=0;j<4;j++){
    const y=.691+j*.379
    m.box(0xc8b28c,0,y-.071,.233,w,.047,.288,'btd')
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,x=>{
      const c=m.shade(0x302a29,.141)
      m.wall(c,x,y,.293,.205,.023)
      for(const s of sides){
        const p=x+s*.079
        m.wall(c,p,y,.289,.119,.088)
        if((j%2)===1)m.wall(0x916f52,p,y,.312,.074,.054)
      }
    })
  }
}
function tailoring(m,w){
  const n=Math.min(4,Math.max(1,Math.floor(w/.977)))
  range(n,-w*.5+w*.5/n,w*.5-w*.5/n,(x,i)=>{
    const top=choice(m,clothes),bottom=choice(m,clothes),skin=0xddcbb7
    m.box(0x696056,x,.261,.271,.579,.083,.363,'b')
    for(const d of sides){
      m.wall(bottom,x+d*.094,.706,.247,.122,.832)
      m.box(bottom,x+d*.083,.339,.251,.145,.079,.137,'bt')
      baguette(m,top,[x+d*.164,1.694,.219],[x+d*.231,1.382,.273],.068)
      baguette(m,skin,[x+d*.231,1.422,.273],[x+d*.236,1.181,.286],.044)
    }
    m.face(top,[x-.178,1.119,.238],[x+.178,1.119,.238],[x+.192,1.751,.191],[x-.192,1.751,.191])
    m.wall(skin,x,1.782,.188,.098,.107)
    m.ball(skin,x,1.923,.209,.098,.128,.099,6,4)
    if(!i)m.wall(0xca433d,x+.236,.811,.421,.268,.176)
  })
}
function frozen(m,w){
  for(const y of [.672,1.68]){
    const x=(y>1?-.14:.154)*w
    const r=Math.min(.446,w*.198)
    disc(m,0xefe6cf,x,y,.163,r)
    disc(m,0xd9baa3,x,y,.18,r*.858)
    for(let i=0;i<7;i++){
      const a=i*.897
      disc(m,i%2?0xd9aa71:0xe9c99e,x+sin(a)*r*.557,y+cos(a)*r*.557,.2,r*.217,6)
    }
    disc(m,0x4c763d,x,y,.214,r*.324,7)
  }
  m.lit(()=>label(m,ivory,'DOMAĆE',0,2.238,.186,Math.min(w*.113,.167),.143))
}
function bakery(m,w){
  for(const y of [.476,.854,1.232]){
    m.box(0xa08265,0,y,.194,w,.054,.263,'btd')
    const n=Math.ceil(w/.262)
    range(n,-w*.5+w*.5/n,w*.5-w*.5/n,x=>{
      m.archFill(m.shade(0xd59852,.116),x,y+.066,.156,w*.467/n,.124,5,.037)
      m.wall(0xc9bfb1,x,y-.015,.354,.087,.042)
    })
  }
  for(const d of sides){
    m.wall(0x62351d,d*w*.242,2.451,.127,.026,.754)
    m.archFill(0xc69d66,d*w*.242,2.023,.154,.206,.224,6)
    m.lit(()=>m.wall(0xffdb8d,d*w*.242,2.004,.162,.308,.057))
  }
}
function screen(m,w,kind,frame,c){
  const backdrop={jewel:0x805b48,chemist:0xc3cbb5,books:0x453428,optical:0xb6a486,dress:0x655643,frozen:0x312a25,bakery:0x6a4d34}
  m.wall(backdrop[kind]||c,0,1.445,.08,w,2.957)
  if(!m.near)return
  if(kind==='jewel')jewels(m,w-.054)
  else if(kind==='optical')spectacles(m,w-.065)
  else if(kind==='dress')tailoring(m,w-.113)
  else if(kind==='bakery')bakery(m,w-.066)
  else if(kind==='frozen')frozen(m,w-.044)
  else if(['chemist','market','books'].includes(kind))shelves(m,w-.077,kind)
  else if(kind==='diner'){
    menu(m,0,1.78,.152,Math.min(w-.25,1.955),1.233,14,0x242926,ivory,'MENU',true)
    m.box(0x65402c,0,.44,.243,w-.025,.841,.25,'btd')
    m.box(brass,0,.895,.292,w,.092,.329,'bd')
  }else{
    const n=Math.ceil(w/.168)
    for(let k=0;k<n;k++)m.wall(tint(c,1.151),w*((k+.5)/n-.5),1.573,.124,w*.442/n,2.766)
  }
  for(const d of sides){
    const x=d*(w*.5-.051)
    m.box(frame,x,1.477,.278,.085,2.891,.467,'btd')
    m.wall(tint(frame,1.198),x,1.41,.521,.021,2.635)
  }
  m.box(frame,0,.127,.272,w,.248,.486,'btd')
  m.box(frame,0,2.749,.311,w,.059,.387,'btd')
  m.lit(()=>m.wall(0xeac18f,0,2.686,.277,w*.851,.047))
}
export function shop(m,g,a,b,title,kind,opt={}){
  const {board=0x252525,ink=white,frame=iron,base=0x38342e,face=0,
    height=.933,size=.393,bold=.149,tilt=0,pitch=1.116,portal=-1,
    signFace,display,letter=true,thick=.134,trim=.144,banner=false}=opt
  const width=b-a,x=(a+b)*.5,bottom=g(x)+.029,d=portal===0?0:Math.min(1.639,width*.357)
  m.at(x,bottom,face,0,()=>{
    const h=2.81+height
    m.box(frame,0,1.756,.031,width+.037,4.273,.046,'bt')
    const sw=width-d-trim*2
    const n=Math.max(1,Math.ceil(sw/3.43))
    const shopX=portal>0?-d*.5:d*.5
    for(let j=0;j<n;j++){
      const center=shopX+sw*((j+.5)/n-.5)
      m.at(center,0,0,0,()=>{
        if(display)display(m,sw/n,j)
        else screen(m,sw/n,kind,frame,base)
      })
    }
    if(d){
      const p=portal>0?width*.5-trim-d*.5:trim-width*.5+d*.5
      door(m,p,.057,.135,d-.069,2.758,frame,0x253035,d>1.36,chrome)
      if(m.near){
        m.box(0x605c57,p,.012,.317,d,.129,.646,'bd')
        for(const s of sides)m.box(frame,p+s*d*.496,1.476,.26,.08,2.773,.375,'btd')
        m.wall(tint(ink,.829),p,1.754,.241,.254,.087)
      }
    }
    m.box(board,0,h-height*.5,.464,width,height,thick,'b')
    if(m.near){
      for(const s of sides){
        m.box(frame,s*(width-trim)*.5,1.382,.261,trim,3.792,.475,'btd')
        m.box(tint(board,s>0?.87:.751),0,h-height*(.5+s*.468),.489,width,.061,thick+.051,'bd')
      }
      const z=.506+thick*.5
      if(signFace)signFace(m,width,h-height*.5,z)
      else if(title){
        const s=Math.min(size,(width-.355)/(title.length*pitch))
        const write=()=>label(m,ink,title,0,h-height*.5-s*.46,z,s,bold,tilt,pitch)
        if(letter)m.lit(write)
        else write()
      }
      if(banner)m.lit(()=>m.wall(banner,0,h-height+.019,z+.009,width-.135,.049))
      lampRow(m,0,h-height-.037,.434,width-.532,Math.ceil(width/1.487))
    }
  })
}
export function entry(m,g,x,w,n,frame=0x44372d){
  const b=g(x)+.052
  door(m,x,b,.092,w,3.149,frame,0x302c27,true,brass)
  if(!m.near)return
  m.box(0x938978,x,b,.234,w+.241,.148,.563,'bd')
  m.box(0x6b5c4c,x,b+3.228,.25,w+.173,.137,.684,'bt')
  if(n)plate(m,x-w*.5-.217,b+2.218,.136,n)
  hotelLamp(m,x+w*.5+.17,b+2.415,.086)
}
