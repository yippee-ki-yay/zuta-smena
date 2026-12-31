import {survey,opening} from './ground.mjs'
import {rad,pi,range,tint} from './kit.mjs'
import {pediment,finial,tricolor} from './ornament.mjs'
import {sign} from './lettering.mjs'

const plaster=0xeadfd0,cream=0xf9f0e4,stone=0xe1d2c0,shadow=0x998875,granite=0x9e9287
const slate=0x535756,copper=0x7d876a,glass=0x435459,iron=0x363431,paper=0xf5eacf
const crimson=0x9f3244,brass=0x9e805c,signs=[-1,1]
function glassWindow(m,x,y,z,w,h,framed=true){
  m.wall(iron,x,y,z+.032,w+.136,h+.16)
  m.reflect(()=>m.wall(m.shade(glass,.146),x,y,z+.057,w,h))
  if(!m.near)return
  m.wall(brass,x,y+h*.158,z+.078,w,.092)
  if(w>1.388)m.wall(brass,x,y,z+.079,.082,h)
  if(!framed)return
  for(const s of signs){
    m.box(stone,x+s*(w/2+.109),y,z+.109,.146,h+.384,.215,'b')
    m.box(cream,x,y+s*(h/2+.137),z+.176,w+.549,.168,.354,'b')
  }
}
function cornice(m,w,y,depth=0){
  m.box(cream,0,y-.609,depth+.138,w+.083,.159,.336,'b')
  m.box(cream,0,y+.086,depth+.166,w+.271,.173,.496,'b')
  m.box(plaster,0,y+.271,depth+.231,w+.484,.248,.649,'b')
  m.box(slate,0,y+.437,depth+.282,w+.519,.094,.752,'b')
  if(m.near)range(Math.ceil(w/.916),-w/2+.251,w/2-.251,x=>{
    m.box(stone,x,y-.263,depth+.146,.262,.661,.349,'b')
    m.box(cream,x,y-.081,depth+.257,.169,.197,.457,'b')
  })
}
function crest(m,x,y,z,w){
  if(!m.near)return
  const q=w/2
  for(const s of signs){
    m.ball(cream,x+s*q*.46,y,z+.239,q*.301,q*.113,.127,7,4,0,s*.271)
    m.ball(stone,x+s*q*.638,y+q*.103,z+.229,q*.183,q*.177,.15,7,4)
    m.ball(cream,x+s*q*.81,y+q*.202,z+.242,q*.136,q*.118,.126,6,4)
    m.rod(stone,[x+s*q*.267,y-.181,z+.126],[x+s*q*.771,y+.139,z+.131],.07,6,.127)
  }
  m.ball(cream,x,y+q*.071,z+.256,q*.263,q*.333,.225,9,5)
  m.ball(stone,x,y+q*.057,z+.429,q*.164,q*.192,.067,8,4)
}

function pavilion(m,s) {
  const w=8.336,d=9.318
  m.at(s*10.824,0,51.791,0,()=>{
    m.box(plaster,0,7.1,0,w,24.372,d)
    m.box(cream,0,19.596,0,w+.344,.319,d+.362)
    m.box(slate,0,19.836,0,w+.381,.158,d+.392)
    m.drum(slate,0,20.043,0,5.036,.421,4,5.036,pi/4)
    m.drum(copper,0,20.763,0,5.061,1.046,4,.663,pi/4)
    for(const a of signs)for(const b of signs){
      const x=3.275*a,z=3.668*b
      m.box(plaster,x,19.221,z,1.062,1.557,1.112)
      m.box(cream,x,19.961,z,1.102,.182,1.149)
      if(m.near){
        finial(m,plaster,x,20.009,z,1.638)
        for(const dir of signs)m.rod(cream,[x+.304*dir,20.407,z],[x+.092*dir,21.318,z+.178],.144,7,.067)
      }else m.drum(cream,x,20.679,z,.35,1.361,7,.133)
    }
    for(const side of [0,1,2,3]){
      const span=side%2?d:w
      m.at(0,0,0,-side*pi/2,()=>m.at(0,0,(side%2?w:d)/2,0,()=>{
        cornice(m,span,17.097,.111)
        m.box(cream,0,5.528,.135,span,.279,.455,'b')
        m.box(stone,0,5.841,.163,span,.312,.467,'b')
        m.box(cream,0,6.076,.219,span,.152,.582,'b')
        m.box(stone,0,-.871,.059,span,2.552,.201,'b')
        glassWindow(m,0,3.863,.114,1.086,1.411)
        glassWindow(m,0,12.344,.127,1.17,2.518)
        m.box(stone,0,7.824,.149,2.481,3.538,.341,'b')
        m.box(plaster,0,8.061,.319,1.896,1.253,.107,'b')
        for(const b of signs){
          m.box(stone,b*1.331,10.932,.139,.316,9.566,.261,'b')
          m.box(stone,b*1.132,12.383,.173,.266,3.463,.338,'b')
          if(m.near){
            range(24,6.386,16.071,y=>m.box(plaster,b*2.173,y,.116,1.195,.377,.239,'b'))
            m.box(cream,b*1.308,10.739,.246,.336,9.296,.147,'b')
          }
        }
        crest(m,0,6.907,.315,1.796)
        crest(m,0,9.438,.287,1.978)
        crest(m,0,10.685,.217,1.549)
        m.box(cream,0,10.911,.244,2.368,.114,.465,'b')
        m.box(stone,0,14.018,.243,2.592,.361,.534,'b')
        if(m.near){
          range(12,-.224,5.178,y=>m.box(plaster,0,y,.044,span,.443,.093,'b'))
          pediment(m,plaster,0,14.159,.563,2.913,.603,.564,copper)
          m.wall(glass,0,14.789,.098,1.269,.883)
          crest(m,0,14.261,.451,2.251)
          crest(m,0,18.374,.038,3.031)
          for(const b of signs){
            m.box(plaster,b*2.166,18.578,.12,.494,1.686,.216,'b')
            m.box(cream,b*2.147,19.343,.172,.582,.246,.318,'b')
          }
          if(!side){
            sign(m,iron,s<0?'1868':'1922',0,7.981,.396,.231,.164,0,.931)
            m.wall(iron,0,2.529,.112,.519,.681)
          }
        }
      }))
    }
    if(s>0){
      m.drum(slate,0,22.463,0,.04,3.911,7)
      tricolor(m,0,24.266,0,1.024,.266)
    }
  })
}
function baluster(m,x,y){
  m.box(stone,x,y,.273,2.721,.124,.382,'b')
  m.box(cream,x,y+.827,.277,2.697,.159,.415,'b')
  if(m.near)range(7,x-1.016,x+1.016,u=>m.lathe(plaster,u,y,.283,[[.093,.056],[.075,.315],[.108,.443],[.056,.735]],6))
}
function canopy(m) {
  m.at(0,5.166,53.522,0,()=>{
    const glass=0x838672
    m.reflect(()=>{
      m.face(glass,[-9.465,.15,4.168],[9.465,.15,4.168],[9.465,.548,0],[-9.465,.548,0])
      m.face(glass,[-9.465,.548,0],[9.465,.548,0],[9.465,.15,4.168],[-9.465,.15,4.168])
      m.box(0x77807a,0,-.164,4.508,18.981,.772,.139)
      m.face(glass,[-9.466,-.539,4.515],[9.466,-.539,4.515],[9.466,.176,4.166],[-9.466,.176,4.166])
    })
    m.box(slate,0,.144,4.17,19.068,.103,.11)
    if(!m.near)return
    for(const k of [-1,1])m.rod(slate,[k*9.456,.546,0],[k*9.456,-.529,4.523],.045,5)
    range(43,-9.448,9.448,x=>{
      m.rod(iron,[x,.558,0],[x,.172,4.18],.031,5)
      m.rod(iron,[x,.167,4.183],[x,-.579,4.565],.027,5)
      m.box(slate,x,-.189,4.582,.044,.805,.052)
    })
    for(let i=0;i<6;i++)m.box(slate,0,.548-i*.064,.677*i,18.819,.086,.051)
    for(const s of signs){
      const x=4.904*s
      m.box(stone,x,-5.683,4.072,1.051,3.117,.842)
      m.box(granite,x,-4.014,4.072,1.143,.233,.942)
      m.drum(brass,x,-2.881,4.067,.072,2.433,8)
      m.drum(iron,x,-3.038,4.067,.116,1.737,10,.073)
      for(const dir of [-1,0,1]){
        m.rod(iron,[x,-2.077,4.067],[x+dir*.563,-1.816,4.072],.043,6)
        m.ball(paper,x+dir*.567,-1.679,4.072,.23,.239,.238,8,5)
      }
    }
  })
}

function front(m) {
  m.box(plaster,0,6.751,50.239,13.336,21.481,6.481,'d')
  m.at(0,0,53.478,0,()=>{
    const banners=['ДРАМА','НАРОДНО','ОПЕРА','ПОЗОРИШТЕ','БАЛЕТ']
    range(5,-5.203,5.203,(x,j)=>{
      glassWindow(m,x,2.041,.055,1.903,4.204,false)
      glassWindow(m,x,8.018,.051,1.927,3.902,false)
      glassWindow(m,x,12.61,.078,1.731,2.027)
      m.wall(iron,x,15.402,.082,1.531,.615)
      m.wall(brass,x,1.682,.146,.054,3.602)
      m.wall(brass,x,3.616,.141,1.856,.145)
      baluster(m,x,5.963)
      baluster(m,x,10.652)
      if(m.near){
        pediment(m,stone,x,13.861,.453,2.182,.317,.376,copper)
        crest(m,x,13.922,.411,1.278)
        if(j===0||j===4){
          m.box(iron,x,1.694,.206,1.357,2.739,.116)
          m.wall(crimson,x,1.698,.277,1.261,2.652)
          m.ball(0xd3b999,x,2.212,.29,.408,.437,.023,8,4)
          sign(m,cream,banners[j],x,1.124,.31,.176,.114)
        }
      }
      const c=j%2?0x903444:crimson
      m.box(c,x,8.473,.576,1.602,4.247,.027,'b')
      m.box(brass,x,10.62,.572,1.738,.076,.079)
      if(m.near)sign(m,paper,banners[j],x-(j%2?.187:.281),8.477,.618,j%2?.328:.554,.134,0,1.094,-pi/2)
    })
    range(6,-6.532,6.532,x=>{
      m.box(stone,x,8.182,.165,.547,4.301,.352,'b')
      m.box(cream,x,10.031,.217,.742,.382,.561,'b')
      m.box(cream,x,10.882,.294,.626,1.336,.516,'b')
      m.drum(brass,x,11.859,.305,.059,.789,7)
      m.ball(paper,x,12.334,.318,.178,.184,.178,8,4)
      if(m.near){
        m.box(iron,x,1.72,.192,.519,1.69,.177)
        m.wall(0x8b293f,x,1.722,.292,.466,1.575)
        m.rod(iron,[x,8.216,.273],[x,8.722,.575],.057,5)
        m.ball(iron,x,8.846,.588,.136,.162,.148,7,4)
      }
    })
    m.box(cream,0,10.367,.198,13.532,.389,.566,'b')
    m.box(cream,0,14.902,.156,13.469,.129,.319,'b')
    cornice(m,13.513,16.929,.125)
  })
  m.box(slate,0,17.876,49.261,13.847,.947,8.891)
  for(const s of signs){
    m.at(0,0,49.179,s<0?pi:0,()=>{
      m.face(copper,[-6.866,18.215,4.466],[6.866,18.215,4.466],[6.093,20.441,2.021],[-6.093,20.441,2.021])
      m.face(copper,[6.866,18.215,4.466],[6.866,18.215,-4.466],[6.093,20.441,-2.021],[6.093,20.441,2.021])
      if(m.near)range(22,-6.73,6.73,x=>m.rod(tint(copper,.801),[x,18.218,4.483],[x*.88,20.464,2.067],.035,5))
    })
  }
  m.box(slate,0,20.493,49.179,12.53,.301,4.483)
  for(const s of signs)pavilion(m,s)
  canopy(m)
}
function gallery(m,s) {
  const w=65.88
  m.at(s*10.504,0,14.113,-s*pi/2,()=>{
    m.box(stone,0,6.521,.034,w,21.317,.124,'b')
    m.box(cream,0,13.177,.089,w,.149,.161,'b')
    m.box(cream,0,15.639,.123,w,.261,.264,'b')
    m.box(cream,0,14.022,.249,w,.788,.56,'b')
    m.box(cream,0,13.87,.088,w,.791,.168,'b')
    m.box(slate,0,15.966,.184,w,.157,.421,'b')
    m.box(cream,0,16.584,.092,w,1.219,.155,'b')
    m.box(slate,0,17.223,.137,w,.119,.299,'b')
    if(m.near)range(33,-1.804,12.097,y=>m.box(plaster,0,y,.124,w,.402,.092,'b'))
    range(23,-31.328,31.328,(x,i)=>{
      const doorway=(i===4||i===10||i===17)
      if(doorway) {
        glassWindow(m,x,1.24,.211,1.922,4.748)
        m.box(copper,x,3.89,.801,2.953,.256,1.793)
        m.gable(plaster,x,3.913,1.719,3.013,.894,1.799,copper)
        for(const k of signs)m.box(cream,x+k*1.181,1.357,.301,.289,5.473,.517,'b')
      } else {
        const [y,h]=opening(m,x,1.009,.192,1.114,1.66)
        if(h>=.45)glassWindow(m,x,y,.192,1.114,h,false)
        glassWindow(m,x,4.481,.191,1.093,1.791)
      }
      glassWindow(m,x,8.933,.204,1.179,2.098)
      glassWindow(m,x,12.326,.202,1.164,2.427)
      m.wall(shadow,x,15.081,.212,1.658,1.022)
      m.wall(plaster,x,15.081,.221,1.287,.772)
      if(i%4===2)m.box(cream,x-1.406,6.417,.223,.667,13.769,.338,'b')
      if(m.near){
        m.box(cream,x,13.619,.291,1.851,.18,.304,'b')
        m.box(stone,x,8.416,.306,1.422,.146,.163,'b')
        m.box(cream,x,13.864,.349,2.387,.099,.339,'b')
      }
    })
  })
}
function stage(m) {
  m.at(0,0,-3.427,0,()=>{
    m.box(plaster,0,19.166,0,21.137,10.616,26.279)
    m.box(cream,0,24.19,0,21.511,.419,26.782)
    m.gable(stone,0,24.397,13.399,21.618,2.257,26.808,copper)
    m.box(slate,0,26.622,0,.267,.176,26.942)
    for(const s of signs){
      m.at(10.573*s,0,0,-pi/2*s,()=>{
        cornice(m,26.481,23.985)
        range(10,-12.137,12.137,x=>{
          m.box(cream,x,20.451,.083,.657,5.964,.321,'b')
          m.box(cream,x,23.136,.264,.836,.544,.413,'b')
          m.box(cream,x,22.826,.188,.911,.136,.39,'b')
        })
      })
      m.at(0,0,s*13.218,s<0?pi:0,()=>{
        m.rod(slate,[-10.979,24.417,.176],[0,26.711,.176],.157,6)
        m.rod(slate,[10.979,24.417,.176],[0,26.711,.176],.157,6)
      })
      if(m.near)range(26,-12.991,12.991,z=>m.rod(tint(copper,.84),[0,26.676,z],[s*10.768,24.437,z],.044,5))
    }
  })
}
function annex(m){
  m.at(.512,0,-37.57,0,()=>{
    m.reflect(()=>m.box(0x3b4746,0,6.547,0,28.827,24.204,37.783))
    for(let j=0;j<4;j++){
      const width=j%2?37.782:28.832
      m.at(0,0,j%2?0:j? -18.891:18.891,j*pi/2,()=>m.at(0,0,j%2?14.421:0,0,()=>{
        for(let i=0;i<6;i++){
          const y=-1.034+3.136*i
          m.box(0x505755,0,y,.051,width,.851,.116,'b')
          m.box(slate,0,y+.541,.063,width,.211,.181,'b')
          range(Math.round(width/2.335),-width/2+1.094,width/2-1.094,x=>{
            m.reflect(()=>m.wall(m.shade(0x3b4d52,.088),x,y+1.712,.089,2.061,2.061))
          })
        }
        if(m.near){
          range(Math.ceil(width/1.205),-width/2+.107,width/2-.107,x=>m.box(0x515650,x,7.118,.125,.117,22.885,.097,'b'))
          m.box(iron,0,16.921,.088,width,.097,.148,'b')
          if(j===3){
            m.box(iron,-13.389,.011,.257,8.258,5.381,.341)
            m.box(crimson,-13.387,2.869,.827,8.437,.512,1.911)
            sign(m,paper,'СЦЕНА РАША ПЛАОВИЋ',-13.369,2.713,1.807,.286,.107)
            for(const k of signs)glassWindow(m,-13.329+k*1.207,.19,.466,2.298,4.472)
          }
        }
      }))
    }
    m.box(0x596058,0,18.846,0,28.945,.427,37.932)
    for(const s of signs){
      const x=s*11.849
      m.box(0x434b49,x,8.743,0,5.383,21.313,37.856,'d')
      m.rod(0x616760,[x,19.051,-18.939],[x,19.051,18.953],2.628,16,2.628,true)
      m.box(0x404c4c,x,9.969,0,5.416,18.125,36.072,'d')
      if(m.near)range(20,-18.083,18.083,z=>m.box(0x79807b,x,8.668,z,5.537,21.321,.085))
    }
  })
}
export default function pozoriste(m){
  survey(m,82.54,-781.47)
  m.at(0,1.231,0,48.37*rad,()=>{
    front(m)
    m.box(stone,0,5.467,14.154,20.916,23.257,65.913)
    m.gable(stone,0,17.011,47.167,21.262,2.236,65.953,copper)
    if(m.near)for(const s of signs)range(36,10.442,46.369,z=>m.rod(tint(copper,.86),[0,19.25,z],[10.611*s,17.028,z],.031,5))
    for(const s of signs)gallery(m,s)
    stage(m)
    annex(m)
  })
}
