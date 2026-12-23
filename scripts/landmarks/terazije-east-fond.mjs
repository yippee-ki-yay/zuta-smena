import {rad,pi} from './kit.mjs'
import {edge,inset,sash,cooler,letters,sides,ivory,amber,rail,silver,steel,doorway,rear} from './terazije-east-detail.mjs'
import {plazaWing,sandstone} from './terazije-east-plaza.mjs'
import {shop} from './storefront.mjs'
import {sign} from './lettering.mjs'

const plan=[[115.48,-316.42],[117.45,-310.05],[120.43,-300.4],[122.43,-295.13],[125.23,-290.78],[131,-287.13],[153.85,-283.18],[167.34,-280.85],[167.39,-281.36],[169.32,-300.35],[170.29,-309.87],[171.18,-318.64],[157.03,-323],[145.84,-322.82],[145.59,-318.3],[135.71,-319.34],[130.4,-317.88],[129.04,-321.03]]
const stone=0xd7c9b6,lintel=0xb9a994,grey=0x7e756a,polished=0xc8b69e,gold=0xe4c17e,brass=0x8f7854
const proscenium=0x302a2a
function medallion(m){
  if(!m.near)return
  m.archFill(proscenium,0,0,.062,1.531,1.481,25)
  m.arch(silver,0,0,.091,1.501,1.491,.067,.084,24)
  m.arch(proscenium,0,0,.097,.029,.029,.722,0,24,0,0,2*pi)
  m.wall(proscenium,0,0,.097,.074,.074)
  m.arch(0xd9cebd,0,0,.135,.683,.683,.082,.033,24,0,0,2*pi)
  const title='ПОЗОРИШТЕ НА ТЕРАЗИЈАМА'
  for(let i=0;i<title.length;i++){
    const a=pi-.082-(pi-.164)*i/(title.length-1)
    sign(m,gold,title[i],.976*Math.cos(a),.964*Math.sin(a),.157,.133,.163,0,1,a-pi/2)
  }
  // Two gilt dancers and the trailing scarves on the theatre badge.
  for(const s of sides){
    const col=s<0?0xffdf93:0xdeb366
    const r=(a,b,r,v=r)=>m.rod(col,[s*a[0],a[1],.181],[s*b[0],b[1],.181],r,6,v)
    m.ball(col,s*.163,.35,.191,.089,.108,.037,7,4)
    r([.151,.273],[.238,-.028],.077,.108)
    r([.242,-.012],[.086,-.289],.089,.048)
    r([.086,-.289],[.217,-.548],.051,.026)
    r([.236,-.018],[.397,-.167],.069,.043)
    r([.397,-.167],[.466,.076],.039,.025)
    r([.162,.186],[.389,.367],.057,.044)
    r([.389,.367],[.548,.266],.046,.026)
    r([.15,.207],[-.138,.039],.044,.032)
    m.arch(col,s*.501,.121,.188,.063,.126,.034,.022,7,0,-.673,pi+.509)
  }
}
function foyer(m,w){
  m.box(0x443a32,0,3.937,-2.774,w,8.14,.231,'b')
  m.box(polished,0,7.469,-.984,w,1.128,2.464,'bt')
  m.box(0xaa9981,0,-.084,-1.126,w,.256,3.841,'b')
  doorway(m,0,.073,-2.536,w-.773,3.873,0x6f6965)
  for(const s of sides){
    m.drum(polished,s*(w*.5-.319),3.628,.193,.338,7.47,m.near?13:7)
    if(m.near){
      m.drum(0x827564,s*(w*.5-.319),.167,.193,.374,.351,11)
      m.box(silver,s*1.609,2.762,.33,.097,5.566,.178,'b')
      m.box(0x493d36,s*1.643,3.135,-1.29,.14,6.693,3.439,'b')
      for(let k=0;k<3;k++){
        const z=-.364-.793*k
        m.box(0x917755,s*1.562,2.445,z,.177,3.409,.71)
        m.lit(()=>m.box(0xecbc8f,s*1.489,2.422,z,.144,3.157,.581))
      }
      for(const x of [.484,.646,1.167,1.312])m.box(0x684933,x*s,.051,-1.134,.066,.033,3.457)
    }
  }
  m.arch(0x948e85,0,5.182,2.012,1.566,1.563,.076,2.481,14)
  if(!m.near)return
  for(const z of [2.036,.933,-.368])m.arch(0xc8c0b6,0,5.182,z,1.525,1.531,.152,.086,18)
  for(let k=1;k<=5;k++){
    const a=k*pi/6
    m.box(rail,1.52*Math.cos(a),5.182+1.525*Math.sin(a),.741,.067,.069,2.561)
  }
  m.at(0,5.07,.898,0,()=>medallion(m))
  m.box(0xd4c6b6,1.859,3.077,.556,.355,.247,.065,'b')
  letters(m,'29',1.859,3.077,.619,.158,.307,0x40352d,.121)
  m.box(0x40353a,0,3.565,-1.217,.997,1.715,.076,'b')
  m.rod(brass,[0,4.376,-1.201],[0,5.018,-1.201],.033,5)
  m.arch(0xb67245,0,3.463,-1.154,.44,.51,.031,0,14,0,-1.844,.67)
  letters(m,'МЈУЗИКЛ',0,3.972,-1.143,.084,.858,gold,.14)
  letters(m,'ТЕРАЗИЈЕ',0,3.74,-1.143,.069,.876,gold,.14)
}

const tenants=[
  ['KICKS AND HEELZ',0xe2d7c7,0x262227],
  ['ABM CLINIC',0x334555,ivory],
  ['RIEKER',0x923825,0xe9dfd4],
  ['АПОТЕКА',0x266341,ivory],
  ['ELIPSA',0xe2d0b9,0x403731],
  ['BARBOSA',0x282525,0xeee0c5],
  ['URBAN PETS',0x19606f,ivory],
  ['LUNA',0xcfc1ab,0x463c34]
]
function retail(m,w,id,base){
  const [word,bg,fg]=tenants[id]
  m.at(0,base,-.935,0,()=>{
    if(id===3||id===2||id===6){
      const d=w*.47
      m.box(bg,0,3.477,.511,w,.991,1.232,'b')
      doorway(m,-w*.247,.036,1.044,d,3.086,steel)
      m.lit(()=>m.wall(id===3?0xa2c8ba:id===6?0x8ca9ae:0xc4a283,d*.5,1.521,.123,d,2.956))
      if(m.near){
        for(let k=0;k<4;k++){
          const y=.353+k*.656
          m.box(0x746453,d*.553,y,.688,d,.11,.791)
          m.lit(()=>m.wall(amber,d*.553,y+.038,1.121,d-.097,.042))
          const count=id===2?3:6
          for(let j=0;j<count;j++){
            const x=d*(j+.861)/count
            const h=(id===2?.166:.338)+m.random()*.063
            const color=[0xdcceab,0x574238,0x627e83,0x8d5a4b][(j+k)%4]
            m.box(color,x,y+.068+h*.5,.82,d/count*.717,h,.346)
            m.wall(0xf2e1cd,x,y+.11,.999,d/count*.574,.069)
          }
        }
        m.lit(()=>letters(m,word,0,3.431,1.171,.418,w-.231,fg,.135))
      }
    }else shop(m,w,word,id,bg,fg,1.07,id===1?'beauty':'fashion')
    if(m.near&&id===3){
      m.box(0x144635,0,4.313,1.563,.584,.741,.176)
      m.box(steel,0,4.482,1.251,.063,.094,.672)
      m.lit(()=>{
        m.wall(0x69f384,0,4.323,1.667,.444,.155)
        m.wall(0x69f384,0,4.323,1.667,.155,.544)
      })
    }
  })
  if(m.near){
    m.box(0xbeb7af,0,base+4.081,.624,w+.073,.216,1.346,'b')
    m.box(0x716c66,0,base+4.246,.586,w+.079,.084,1.442,'b')
    m.drum(lintel,-w*.5,base+2.019,.101,.228,4.284,10)
  }
}
function elevation(m,w,n,corner=false){
  const d=w/n
  m.box(grey,0,7.357,-1.517,w,.452,3.176,'bt')
  m.box(lintel,0,7.672,.154,w,.311,.579,'b')
  m.box(0x83796e,0,7.874,.242,w,.118,.834,'b')
  m.box(0xd2c4af,0,29.516,.173,w,.638,.552,'b')
  m.box(0x63594f,0,29.879,.306,w,.129,.888,'b')
  m.box(polished,0,30.126,.241,w,.397,.731,'b')
  m.box(0x9c8e7a,0,30.386,.284,w,.143,.93,'b')
  if(corner)m.box(0x9e8d7c,0,12.211,.258,w,.115,.759,'b')
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-w*.5
    for(let k=0;k<6;k++){
      const y=9.918+k*3.543
      const panel=corner?.111:.061
      if(m.near){
        m.dressed(()=>m.wall(m.shade(stone,.039),x,y,panel,d-.026,3.532),9)
        m.box(0xc6b398,x-d*.5,y,panel+.035,.168,3.552,.193,'btd')
        m.wall(0xb3a38e,x,y,panel+.026,d*.727,2.355)
        sash(m,x,y,panel+.076,d*.628,2.041,{frame:0x574c45,blinds:.561,blindCol:0xb09a76,parts:3,cross:false,color:0x6f7b88,sill:lintel})
        m.box(polished,x,y+1.136,panel+.123,d*.712,.174,.251,'b')
        if(m.random()<.497)cooler(m,x+((i+k)%2?.643:-.574),y-1.437,panel+.198,.745)
      }else m.reflect(()=>m.wall(m.shade(0x686f79,.126),x,y,.21,d*.648,2.041))
    }
  }
}
function lower(m,w,n,base){
  const d=w/n
  m.dressed(()=>m.box(stone,0,(11.506+base)*.5,-.662,w,3.651-base,1.292,'bt'),9)
  for(let k=0;k<n;k++){
    const x=(k+.5)*d-w*.5
    const y=base+4.179
    const h=7.528-y
    sash(m,x,y+h*.498,.014,d*.644,h-.341,{frame:0x704d38,blinds:.194,parts:3,color:0x677581,cross:false,sill:false})
    if(m.near&&m.random()<.522)cooler(m,x+.741,7.117,.206,.786)
  }
}
function premiere(m,w){
  // The former cinema's recessed poster board faces Trg Nikole Pašića.
  m.box(0x755c45,0,5.551,.383,w,4.047,.439,'b')
  m.lit(()=>{
    m.wall(0x4f2b32,0,5.49,.633,w-.258,3.708)
    if(!m.near)return
    m.arch(0xb3825b,.736,5.682,.669,1.009,1.241,.119,0,22,0,-2.867,1.134)
    letters(m,'ТЕРАЗИЈЕ',-.187,6.727,.701,.253,w-.338,amber,.105)
    letters(m,'ПРЕМИЈЕРА',-.161,6.147,.701,.147,w-.391,amber,.182)
    letters(m,'20 00',-.411,4.938,.702,.326,w-.682,ivory,.109)
  })
  doorway(m,0,1.322,.274,w-.377,2.384,rail)
  if(m.near)for(const s of sides)m.box(brass,s*w*.483,5.528,.604,.084,4.167,.233,'b')
}
function retailWing(m,w){
  const lengths=[8.577,9.121,3.738,w-21.436]
  let start=-w*.5
  for(let i=0;i<4;i++){
    const length=lengths[i],x=start+length*.5
    const base=.373+1.183*(x/w+.5)
    m.at(x,0,0,0,()=>{
      if(i===2)premiere(m,length)
      else{
        lower(m,length,i===3?4:2,base)
        retail(m,length-.047,[5,6,null,7][i],base)
      }
    })
    start+=length
  }
  elevation(m,w,10)
}
export default function fond(m){
  const setback=[inset(plan[0],2.981,72.83*rad),inset(plan[2],1.37,72.83*rad),inset(plan[3],1.348,62*rad),inset(plan[4],1.312,38*rad),inset(plan[5],1.341,17*rad),inset(plan[7],1.308,9.8*rad),...plan.slice(11)]
  const outer=[plan[0],plan[2],plan[3],plan[4],plan[5],plan[7],...plan.slice(11)]
  m.at(-125.23,0,290.78,0,()=>{
    m.dressed(()=>{
      m.plan(0x8c7965,setback,-1.742,7.596)
      m.plan(stone,outer,7.509,30.254,0x857971)
      m.plan(lintel,[...outer.slice(0,6),...setback.slice(0,6).reverse()],7.459,7.642)
    },9)
    edge(m,plan[0],plan[2],w=>{
      const a=4.277,b=(w-a)*.61,c=w-a-b
      m.at(-w*.5+a*.5,-.478,0,0,()=>foyer(m,a))
      m.at(-w*.5+a+b*.5,0,0,0,()=>{lower(m,b,2,-.39);retail(m,b,0,-.39)})
      m.at(w*.5-c*.5,0,0,0,()=>{lower(m,c,1,-.314);retail(m,c,1,-.314)})
      elevation(m,w,4)
    })
    for(let j=2;j<5;j++){
      const base=[-.197,-.076,.152][j-2]
      edge(m,plan[j],plan[j+1],w=>{
        retail(m,w-.076,j,base)
        lower(m,w,1,base)
        elevation(m,w,j===4?2:1,true)
      })
    }
    edge(m,plan[5],plan[7],w=>retailWing(m,w))
    edge(m,plan[7],plan[11],w=>{
      m.dressed(()=>m.box(sandstone,0,13.482,.039,w,30.524,.094,'b'),9)
      plazaWing(m,w,9,'left',0,.217)
      m.box(0x908576,0,29.183,-6.402,w*.719,.936,7.24)
      m.box(0xb3a691,0,29.717,-6.391,w*.736,.173,7.426)
      if(m.near){
        m.drum(steel,-5.261,33.237,-4.049,.092,8.016,7)
        for(const y of [34.429,35.558,36.499])m.box(0xc7c0b4,-5.261,y,-4.049,.427,.629,.194)
      }
    },1.517)
    rear(m,plan,[[12,13],[13,14],[14,15],[15,16],[16,17]],6,3.512,9.822)
  })
}
