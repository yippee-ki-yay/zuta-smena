import {survey,opening} from './ground.mjs'
// Narodna biblioteka Srbije. Ivo Kurtović's main reading volume has a high
// ventilated copper roof and a narrow connecting gallery to the offices.
import {pi,sin,cos,mix,tint,range} from './kit.mjs'
import {unit} from './bulevar-detail.mjs'
import {doors} from './novi-kit.mjs'
import {sign} from './lettering.mjs'
import {site,library,sides,ash,copper,slate,white,ivory,brass,black,drain,rail,roofSheet,disc} from './hram-kit.mjs'
import {glass,topGear,glazing} from './slavija-east-kit.mjs'

const W=89.191,D=45.419,deck=5.191,eave=12.641
const tar=0x424641,edge=0xc0b9a9,flint=0x8d8879,light=0xb2afa0
const granite=0x966e65,linen=0xe2dece,pewter=0x77786e,wood=0x6c5540
const roof=0x76a592,shadow=0x5b5246

function balconyBand(m,w,z,y=deck){
  m.box(edge,0,y-.434,z-.145,w,.923,.42,'b')
  m.box(0x615949,0,y-.887,z-.064,w,.085,.326,'b')
  m.box(0xdedccb,0,y-.068,z+.041,w,.159,.198,'b')
  m.box(0x939180,0,y+.351,z+.026,w,.091,.087,'b')
  if(!m.near)return
  range(Math.ceil(w/2.663)+1,-w/2,w/2,x=>{
    m.wall(tint(edge,.759),x,y-.434,z+.09,.051,.763)
    m.box(linen,x,y+.141,z+.012,.063,.389,.06,'btd')
  })
  for(let j=0;j<w*.4;j++){
    const x=w*(m.random()-.5),h=.093+m.random()*.623
    m.tri(0x948d7d,[x-.127,y-.139,z+.098],[x,y-h-.15,z+.098],[x+.069,y-.139,z+.098])
  }
}
function graniteWall(m,w,z,entry=false){
  m.wall(granite,0,.717,z,w,7.424)
  if(!m.near)return
  // Coarse rose granite plates and upper basement vents.
  const n=Math.round(w/2.484)
  for(let j=0;j<6;j++){
    const v=-1.281+j*.891
    for(let i=0;i<n;i++){
      const x=w*((i+.5)/n-.5)
      if(entry&&Math.abs(x)<2.691)continue
      m.wall(m.shade(granite,.088),x,v,z+.034,w/n-.043,.86)
      if(j===1||j===5)m.wall(0x675955,x,v-.438,z+.037,w/n,.035)
      if(j===5&&i%3!==2){
        m.reflect(()=>m.wall(0x2b3436,x,v-.015,z+.051,w/n-.199,.646))
        m.wall(ash,x,v-.268,z+.081,w/n-.215,.037)
      }
    }
  }
}
function lightBox(m,x,y,z){
  m.box(black,x,y,z,.346,.238,.286,'b')
  m.lit(()=>m.wall(0xf9eac3,x,y-.033,z+.163,.252,.081))
}
function door(m,x,y,z,w,title=true){
  m.at(x,y,z,0,()=>{
    m.box(0x423e37,0,1.567,.033,w+.343,3.243,.231,'bd')
    m.box(0x3b3b38,0,1.56,.167,w+.171,3.128,.193,'b')
    glazing(m,w,0,3.027,5,1,.288)
    m.at(0,0,.29,0,()=>doors(m,2,w*.477,2.542,.104,.114,0xbbb4a1,0x262e35))
    if(!m.near)return
    m.wall(0x625e50,0,2.598,.33,w,.099)
    m.wall(0xe2dccc,0,.096,.35,w-.069,.114)
    for(let k=0;k<4;k++)m.wall(ivory,.096+(k-2)*.419,1.477,.477,.148,.268)
    m.box(brass,-w*.5-.884,2.314,.151,.719,.383,.163,'b')
    for(let j=0;j<3;j++)m.wall(0x463a29,-w*.5-.884,2.391-.075*j,.247,.452-.054*j,.027)
    disc(m,0x413930,w*.5+.886,2.263,.178,.393,19)
    if(title)sign(m,0xe9e1bc,'НАРОДНА БИБЛИОТЕКА СРБИЈЕ',0,2.789,.334,.146,.114,0,1.121)
    lightBox(m,-w*.5-.897,3.524,.736)
    lightBox(m,w*.5+.897,3.524,.736)
  })
}
function readingBay(m,w,x,z,dim){
  m.at(x,0,z,0,()=>{
    const visible=w-.472
    const c=mix(0x364447,0x69818d,dim?.324:.671)
    m.wall(0x564e42,0,8.775,0,visible+.111,6.673)
    const unit=visible/4
    for(let j=0;j<4;j++){
      const u=unit*(j-1.5)
      const warm=m.random()<.33
      const top=warm?0x7d8081:0x53606c
      glass(m,u,8.225,.037,unit-.053,4.519,m.shade(c,.134))
      if(!m.near)continue
      m.wall(wood,u,5.696,.052,unit-.062,.741)
      glass(m,u,11.388,.048,unit-.079,1.216,m.shade(top,.071))
      if(m.random()<.277){
        const drop=.643+m.random()*2.371
        m.wall(m.shade(0xb3a694,.103),u,10.353-.5*drop,.061,unit-.12,drop)
        m.wall(0x877d70,u,10.334-drop,.074,unit-.149,.087)
      }
      m.wall(0x78807d,u,7.439,.078,unit-.063,.087)
      m.wall(0x4d5152,u,9.861,.079,unit-.074,.097)
    }
    if(!m.near)return
    range(5,-visible/2,visible/2,u=>{
      m.box(0x847765,u,8.749,.12,.083,6.251,.216,'btd')
      m.wall(0xb4a995,u,8.77,.237,.043,6.341)
    })
    m.wall(0x353737,0,10.498,.164,visible,.236)
    m.box(flint,0,10.228,.211,w-.284,.167,.493,'b')
    for(const v of [-1,1])m.rod(flint,[v*visible*.477,9.431,.196],[v*visible*.477,10.214,.473],.061,4)
  })
}
function side(m,w,south){
  const bays=12,gap=w/bays
  graniteWall(m,w-5.961,-1.936,south)
  m.box(0xaca596,0,8.782,-1.576,w,7.085,.527,'bd')
  balconyBand(m,w,.164)
  // Repeated square columns have a continuous passage under the reading room.
  range(bays+1,-w/2+.196,w/2-.196,(x,j)=>{
    const c=j===0||j===bays?light:flint
    m.box(c,x,.818,-.352,.657,7.218,.719,'td')
    m.box(light,x,8.955,-.437,.614,7.285,.746,'td')
    if(!m.near)return
    m.wall(0x777567,x+.265,8.959,-.049,.086,7.239)
    m.wall(0xcfc7b7,x-.273,8.98,-.046,.068,7.263)
    m.box(0x8b8172,x,4.027,-1.177,.376,.434,1.941,'btd')
    if(j%2===1)lightBox(m,x,4.483,.318)
  })
  for(let i=0;i<bays;i++){
    const x=gap*(i+.5)-w/2
    if(i===(south?1:10)){
      m.dressed(()=>m.box(0x918976,x,8.727,-.916,gap-.569,7.447,.839,'bt'),9)
      if(m.near)unit(m,x+1.867,6.352,-.312)
    }else{
      readingBay(m,gap,x,-.839,!south)
      if(south&&m.near&&i%3===1)unit(m,x+.679,6.181,-.683)
    }
  }
  if(south)door(m,-2.897,.351,-1.737,5.427,false)
}
function shortSide(m,w,entry){
  const gap=w/6
  graniteWall(m,w-1.119,-2.214,entry)
  m.wall(0x887d6d,0,8.779,-2.456,w-.984,7.813)
  const span=entry?1.891:1.334
  for(let i=0;i<6;i++){
    const x=(i-2.5)*gap
    if(i===0||i===5){
      m.dressed(()=>m.box(0x918574,x,8.724,-1.91,gap-.063,7.313,.714,'bt'),9)
      if(m.near&&i===0)unit(m,x+.321,6.322,-1.462)
    }else readingBay(m,gap,x,-span,false)
  }
  range(7,-w*.5+.119,w*.5-.119,(x,j)=>{
    m.box(0xc3bcad,x,1.056,-.33,.633,6.629,.697,'td')
    m.box(light,x,8.934,-.456,.612,7.339,.786,'td')
    if(m.near){
      m.box(flint,x,4.079,-1.38,.531,.403,2.976,'b')
      m.box(0x6b665a,x,8.971,-.78,.167,7.246,.736,'td')
      m.wall(0x898476,x+.196,2.406,.033,.055,3.693)
      if(j%2===0)lightBox(m,x,4.467,.428)
    }
  })
  balconyBand(m,w+.196,.236)
  if(entry){
    door(m,0,1.173,-2.046,5.371)
    m.box(paleConcrete,0,.691,-.331,9.426,.843,4.321,'bd')
    m.box(0x8a8477,0,1.131,-.306,9.375,.156,4.438,'b')
    for(let j=0;j<3;j++)m.box(0xbebcaa,0,.962-.122*j,2.08+.317*j,9.288,.191,.443,'bd')
    if(m.near)for(let s of sides)rail(m,4.403*s,1.224,.653,.34,.941,slate,2)
  }
}
const paleConcrete=0xc2bbac
function dormer(m,x,z,dir){
  m.at(x,0,z,dir,()=>{
    m.box(0x504f46,0,14.881,-.879,7.184,1.552,2.155,'bd')
    m.gable(0x514b43,0,15.52,-1.008,7.451,.429,2.616,0x4f5d52)
    m.wall(0x2a3136,0,15.037,.222,6.957,.903)
    if(m.near){
      range(9,-3.433,3.433,u=>m.box(0x62635e,u,15.079,.257,.192,.961,.236,'btd'))
      m.box(0x847f73,0,15.556,.279,7.457,.117,.241,'b')
    }
  })
}
function roofLine(m){
  const width=W+6.301,depth=D+6.427,ridge=width-depth
  const y=eave+1.445
  m.box(0x675e4f,0,eave+.297,0,width,.692,depth,'t')
  m.box(0x756e61,0,eave-.211,0,width-.188,.117,depth-.193,'t')
  for(let i=0;i<4;i++){
    const w=i%2?depth:width
    const d=i%2?width:depth
    m.at(0,0,0,pi*.5*i,()=>{
      m.at(0,y,(d-depth)/2,0,()=>roofSheet(m,w,depth*.5,i%2?.014:ridge,5.512,copper,Math.ceil(w/.731)))
      const base=eave-.103
      const p=(x,f)=>[x,base+f*(y-base),d*.5+.047+f*.281]
      m.face(roof,p(-w/2,0),p(w/2,0),p(w/2,1),p(-w/2,1))
      m.box(tar,0,base,d*.5+.053,w+.175,.115,.232,'b')
      m.box(0x456c5b,0,y,d*.5+.197,w+.487,.18,.498,'bd')
      if(!m.near)return
      const n=Math.round(w/.782)
      range(n+1,-w/2,w/2,x=>{
        m.rod(0x416858,p(x,0),p(x,1),.048,4)
      })
      range(Math.ceil(w/3.196),-w/2+.847,w/2-.847,x=>m.box(0x564d40,x,eave-.263,d*.5-1.541,.093,.147,2.673,'tb'))
    })
  }
  for(let x of [-7.656,0,7.656]){
    dormer(m,x,depth/2-5.261,0)
    dormer(m,x,-depth/2+5.261,pi)
  }
  m.box(ash,0,y+5.687,0,34.61,1.867,3.779,'d')
  m.box(0x777265,0,y+6.722,0,34.871,.19,4.073,'d')
  if(m.near)for(const s of sides)range(33,-16.622,16.622,x=>m.wall(0x645b4e,x,y+5.877,s*1.926,.071,1.383))
}


function offices(m,w,south){
  const n=18,gap=w/n
  m.box(0x8f806f,0,.444,-.147,w,5.434,.336,'bd')
  m.wall(0xafa996,0,6.641,.028,w,7.921)
  for(let f=0;f<3;f++){
    const y=2.438+3.217*f
    const step=gap/4
    for(let i=0;i<n;i++){
      const x=(i+.5)*gap-w/2
      const cold=south&&i<9
      const [centre,height]=opening(m,x,y,.095,gap,1.996)
      if(height<.48)continue
      const sill=centre-height/2
      if(height<1.995)m.box(0x908678,x,sill-.086,.126,gap,.173,.391,'btd')
      if(!m.near){
        glass(m,x,centre,.095,gap-.317,height,cold?0x61717a:0x52606a)
        continue
      }
      for(let j=0;j<4;j++){
        const u=x+(j-1.5)*step
        const dim=m.random()
        const c=dim<.13?0x838783:cold?0x5a6873:0x4c5d69
        glass(m,u,centre,.093,step-.114,height,m.shade(c,.089))
        if(dim<.471){
          const h=Math.min(height-.03,.396+m.random()*1.57)
          m.wall(m.shade(0xcac6b9,.124),u,y+.973-h*.5,.122,step-.144,h)
        }
        m.wall(pewter,u+step*.5,centre,.146,.126,height+.159)
      }
      if(height>1.995&&m.random()<(south?.451:.178))unit(m,x+(m.random()-.5)*5.219,y-1.487,.216)
      if(i%4===0)m.wall(0x9d9382,x+.074,y-1.36,.137,gap-.183,.032)
    }
    m.box(0x908678,0,y-1.064,.126,w,.173,.391,'btd')
    m.box(0x696257,0,y+1.107,.086,w,.14,.191,'btd')
    if(f===1)m.box(edge,0,y+1.068,.197,w,.133,.501,'bd')
  }
  range(n+1,-w/2+.146,w/2-.146,x=>m.box(0x958976,x,5.348,.097,.345,9.812,.439,'btd'))
  if(m.near){
    for(let x of [-w*.446,-w*.117,w*.225,w*.446])drain(m,x,.14,10.117,.436,.094,0x50493c)
    m.box(flint,0,6.341,.327,w,.086,.219,'b')
  }
}
function annex(m){
  const w=125.051,d=15.776
  m.at(100.717,0,61.038,0,()=>{
    m.box(0xa2978a,0,3.738,0,w,13.081,d,'td')
    m.box(0x59594f,0,10.272,0,w+.956,.196,d+1.087,'t')
    m.box(0x7a9989,0,10.989,0,w+.996,1.327,d+1.224,'d')
    m.box(0x526457,0,11.683,0,w+1.139,.18,d+1.397,'d')
    m.box(0x7b7167,0,11.7,0,w-.13,.183,d-.183,'d')
    for(let j=0;j<4;j++){
      const a=j*pi*.5,short=j%2!==0
      const width=short?d:w,dep=short?w:d
      m.at(-sin(a)*dep*.5,0,cos(a)*dep*.5,a,()=>{
        if(short){
          m.wall(0xaa9d8b,0,6.439,.039,width,8.289)
          for(let y of [3.143,6.175,9.281]){
            const [centre,height]=opening(m,0,y+.0255,.076,width,1.669)
            if(height<.48)continue
            const sill=centre-height/2
            glazing(m,width-1.011,sill,y+.86,10,1,.076)
            m.box(0x877d6d,0,sill-.122,.129,width,.198,.319,'b')
          }
          for(let x of [-6,0,6])m.box(0x9a9180,x,6.228,.153,.364,8.194,.319,'btd')
        }else offices(m,width,j===0)
        m.box(0x3e554f,0,10.367,.614,width+1.136,.113,.137,'b')
        if(!m.near)return
        range(Math.floor(width/.834)+1,-width*.5-.432,width*.5+.432,x=>m.wall(0x4b6a5d,x,10.966,.657,.039,1.166))
      })
    }
    if(m.near){
      for(let s of sides){
        m.box(0x615e55,0,11.971,s*5.709,w-.213,.218,.594,'d')
        for(let x of [-53,-42,-8,1,44])topGear(m,x,11.768,s*3.934,4.549,1.032,1.953)
      }
      m.box(0x8c8474,-.56,12.155,-1.49,8.631,.868,3.167,'d')
    }
  })
  m.at(61.529,0,49.482,0,()=>{
    m.box(0x8e8371,0,4.376,0,31.253,10.257,8.782,'d')
    m.box(0x7a9380,0,9.513,0,31.873,.518,9.181,'d')
    for(let s of sides)m.at(15.649*s,0,0,-s*pi*.5,()=>{
      for(let j=0;j<2;j++)glazing(m,7.189,1.991+3.784*j,4.618+3.784*j,4,1,.087)
    })
  })
}

export default function nationalLibrary(m){
  survey(m,...library)
  const {local}=site(m,library)
  local(519.81,1371.59,-.175,g=>{
    m.at(W*.5,0,D*.5,0,()=>{
      m.dressed(()=>m.box(0x786d5c,0,4.72,0,W-5.654,15.738,D-5.217,'td'),9)
      m.box(0x868275,0,4.571,0,W,.27,D,'t')
      m.box(0xa49d90,0,5.165,0,W,.1,D,'d')
      for(let s of sides){
        m.at(0,0,s*D*.5,s>0?0:pi,()=>side(m,W,s>0))
        m.at(s*W*.5,0,0,-s*pi*.5,()=>shortSide(m,D,s>0))
      }
      roofLine(m)
    })
    annex(m)
    // The corner of the public podium descends toward Bulevar oslobođenja.
    const x=-1.476,z=D*.492
    const y=g(x,z)
    m.at(x,y,z,pi*.5,()=>{
      for(let j=0;j<4;j++)m.box(0xbdb7a8,0,.513-j*.145,j*.369,9.772,.244,.505,'bd')
      m.box(0x968e7a,0,.081,-.847,10.446,1.082,1.815,'bd')
      if(m.near)for(const s of sides){
        m.rod(slate,[4.683*s,1.472,-.172],[4.683*s,.911,1.549],.036,5)
        m.rod(slate,[4.683*s,.011,1.346],[4.683*s,.972,1.346],.036,5)
      }
    })
  })
}

