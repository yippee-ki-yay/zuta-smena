import {range,sin,tint} from './kit.mjs'
import {sign} from './lettering.mjs'

const timber=0x786148, bronze=0x89684c, sill=0x312e2a, amber=0xf6d1a4
const clothes=[0x9d6d4e,0xb78d60,0x48372f,0x97725d,0xceaa84,0x5d493b,0xe7d0b9,0xaa5d37]
const signs=[-1,1]
function mannequin(m,x,y,z,j){
  const fabric=clothes[(j*3+4)%clothes.length]
  const pale=0xe8d7c5
  m.at(x,y,z,.161*sin(j*3),()=>{
    m.box(timber,0,.052,0,.526,.082,.456)
    m.ball(fabric,0,1.194,0,.203,.326,.139,8,5,.066)
    m.drum(pale,0,1.471,.012,.066,.229,7)
    m.ball(pale,0,1.685,.031,.101,.137,.123,8,5)
    m.drum(fabric,0,.881,-.013,.29,.621,10,.168)
    m.drum(tint(fabric,.626),0,1.136,0,.196,.052,8)
    for(const s of signs){
      const knee=[s*.091,.496,s*.062]
      m.rod(0x56473b,[s*.083,.947,0],knee,.115,7,.079)
      m.rod(0x514237,knee,[s*.116,.161,s*.094],.078,7,.051)
      m.ball(sill,s*.118,.111,.031+s*.088,.066,.056,.131,7,4)
      m.rod(fabric,[s*.167,1.393,.002],[s*.261,.919,.099],.091,7,.061)
      m.ball(pale,s*.271,.898,.107,.054,.076,.06,6,4)
      m.rod(tint(fabric,1.416),[s*.11,1.436,.125],[0,1.229,.188],.041,5,.011)
    }
  })
}
export function display(m,w,j,depth=1.21,type='fashion'){
  m.box(sill,0,.076,depth*.5,w,.197,depth,'b')
  m.box(amber,0,.202,depth*.511,w,.076,depth,'b')
  m.box(0x98734f,0,3.029,depth*.5,w,.213,depth,'b')
  m.lit(()=>m.wall(m.shade(0xc69c70,.186),0,1.561,.099,w,2.947))
  for(const s of signs){
    m.box(bronze,s*(w/2-.043),1.566,depth-.054,.078,3.1,.094)
    m.box(0xd8b596,s*(w/2-.097),1.577,.331,.109,2.782,.512)
    m.lit(()=>m.box(0xffedc5,s*(w/2-.231),1.529,.135,.04,2.759,.108,'b'))
  }
  if(!m.near)return
  range(Math.max(2,Math.floor(w/.789)),-w/2+.413,w/2-.413,x=>m.lit(()=>m.drum(0xfff5cf,x,2.874,depth*.787,.089,.106,7)))
  if(type==='jewelry'){
    for(let i=0;i<3;i++){
      const y=.476+.631*i
      m.box(sill,0,y,.477,w-.142,.09,.651)
      m.lit(()=>m.wall(0xffedd2,0,y+.078,.718,w-.265,.044))
      range(3,-w*.31,w*.31,(x,k)=>{
        const col=k===1?0x403634:0xe8d8bf
        m.drum(col,x,y+.292,.431,.223,.388,7,.144)
        m.arch(0xe5bd6e,x,y+.469,.639,-.144,-.184,-.022,.022,9)
        m.ball(0xe3be78,x,y+.257,.651,.027,.051,.023,6,4)
      })
    }
  }else if(type==='beauty'){
    m.reflect(()=>m.wall(0x98918b,0,1.648,.216,w*.741,1.572))
    m.box(sill,0,.881,.43,w*.797,.112,.564)
    m.drum(bronze,0,.438,.629,.051,.531,7)
    m.box(sill,0,.751,.627,.684,.199,.643)
    m.box(sill,0,.976,.811,.661,.445,.111)
    for(const s of signs)range(4,.221,.389,x=>{
      const yy=.091+.087*m.random()
      m.drum(m.shade(0xe1aa6b),s*w*x,1.058,.535,.038,yy,6)
      m.drum(sill,s*w*x,1.058+yy/2,.535,.019,.037,5)
    })
  }else if(j%3===1){
    m.box(timber,0,.613,.548,w*.525,.798,.423)
    m.box(0xeed7c0,0,1.064,.528,w*.562,.099,.581)
    m.rod(sill,[-w*.37,2.337,.387],[w*.37,2.337,.387],.032,5)
    range(Math.floor(w*2.4),-w*.327,w*.327,(x,i)=>{
      m.rod(sill,[x,2.343,.398],[x,2.212,.43],.015,5)
      m.box(m.shade(clothes[(i+j)%clothes.length]),x,1.691,.42,.141,1.002,.384)
    })
    range(3,-.222*w,.222*w,(x,i)=>{
      m.box(clothes[(j+2*i)%clothes.length],x,1.225,.699,.39,.264,.15)
      m.arch(timber,x,1.34,.739,.081,.089,.021,.061,7)
    })
  }else{
    mannequin(m,0,.236,.66,j)
    if(w>2.6)mannequin(m,w*.311,.23,.561,j+4)
    m.box(timber,-w*.306,.543,.513,.582,.625,.43)
    m.box(0xb66b43,-w*.306,.933,.532,.421,.221,.151)
    m.arch(bronze,-w*.306,1.034,.562,.094,.093,.027,.044,7)
  }
  m.box(bronze,0,2.749,depth,w,.054,.036)
}
export function shop(m,w,word,j,fascia=0x262728,letters=0xeee6d6,depth=.914,type='fashion'){
  const count=Math.max(1,Math.floor(w/2.65))
  const width=w/count
  m.box(0x343235,0,-1.382,depth*.5,w,2.764,depth,'b')
  m.box(fascia,0,3.526,depth*.5,w,.969,depth+.051,'b')
  m.box(0x484648,0,4.043,depth*.5,w,.081,depth+.36,'b')
  range(count,-w/2+width/2,w/2-width/2,(x,i)=>m.at(x,0,0,0,()=>{
    if(i===0 && count>1){
      m.reflect(()=>m.wall(0x4f5559,0,1.567,depth-.109,width,3.166))
      range(3,-width*.479,width*.479,u=>m.box(bronze,u,1.546,depth-.061,.082,3.114,.149))
      for(const s of signs)m.box(0xb69461,s*.163,1.236,depth+.08,.039,.629,.066)
      m.box(timber,0,.067,depth-.044,width,.096,.284)
    }else display(m,width,j+i,depth,type)
  }))
  if(m.near&&word){
    const h=Math.min(.458,(w-.4)/(word.length*1.108))
    m.lit(()=>sign(m,letters,word,0,3.513-h/2,depth+.068,h,.115))
  }
}
