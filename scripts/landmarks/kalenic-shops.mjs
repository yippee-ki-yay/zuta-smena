import {pi,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {dark,green,mint,zinc,ivory,level} from './kalenic-yard.mjs'

const slate=0x3b4444,black=0x242726,blue=0x285874,red=0x893636
const alias={
  'Tropic ribarstvo':'TROPIC','Afrodita':'AFRODITA','Fish & Dish':'FISH DISH',
  'Pekarska radionica':'PEKARSKA RADIONICA','Kuća dobrog sira':'KUĆA DOBROG SIRA',
  'Torta Ivanjica':'TORTA IVANJICA','Sač kao nekad':'SAČ KAO NEKAD','Mlečno carstvo':'MLEČNO CARSTVO',
  'Pečenjara Tri Prasića':'TRI PRASIĆA','Moja tašta ne pije svašta':'MOJA TAŠTA',
  'Vrtlarija Andromeda':'ANDROMEDA','Lekovito bilje Đurišić':'ĐURIŠIĆ','The.Krtola':'KRTOLA',
  'Hercegovina od srca':'HERCEGOVINA','Rodeo Brazilian Grill':'RODEO','Ljuba':'МЕСАРА ЉУБА',
  'Kod veće perece':'PERECE','DTD Ribarstvo':'DTD RIBARSTVO','Vaš drugi dom':'VAŠ DRUGI DOM','Kalenić 1963':'KALENIĆ 1963'
}
function nameOf(name){
  return alias[name]||name.toUpperCase().replace(/[^A-ZČĆŠŽĐ 012346789]/g,'')
}
function colours(name,kind,seed){
  if(name==='ALTA')return [0x773859,ivory]
  if(name==='MAXI GO')return [0x9c2d30,ivory]
  if(name==='LAKI')return [0xf1e6c6,0x326155]
  if(name==='FISH DISH')return [0x143f4c,0xeee6d5]
  if(kind==='seafood')return [blue,0xe1f1e8]
  if(kind==='butcher')return [red,0xffe4c1]
  if(kind==='florist')return [0x4d6654,0xf9d6b9]
  if(kind==='bakery')return [0x633e2d,0xf2c98a]
  if(/cheese|dairy/.test(kind))return [0xe1d3b4,0x375267]
  return [[green,ivory],[0x4b332b,0xe9c87c],[0x833f33,ivory],[black,0xe9dbc2],[0xe8cb8c,0x432a18]][seed%5]
}
export function panel(m,text,x,y,z,w,h,board=green,ink=ivory,far=false){
  m.box(board,x,y,z,w,h,.109,'bd')
  if((!far&&!m.near)||!text)return
  const size=Math.min(.562*h,.892*w/(text.length*1.019))
  if(size<.145)return
  const draw=()=>{
    const plain=text.normalize('NFD').replace(/\p{Diacritic}/gu,'').replaceAll('Đ','D')
    sign(m,ink,plain,x,y-size*.497,z+.082,size,.136,0,1.019)
    // Retain the original Latin spelling even on the very small signs.
    for(let i=0;i<text.length;i++){
      const u=x+1.019*size*(i-.5*(text.length-1))
      const p=(a,b)=>[u+a*size,y+b*size,z+.09]
      const mark=(a,b)=>m.face(ink,p(...a),p(...b),p(b[0],b[1]+.113),p(a[0],a[1]+.113))
      if(/[ČŠŽ]/.test(text[i])){
        mark([-.24,.708],[0,.579])
        mark([0,.579],[.24,.708])
      }
      if(text[i]==='Ć')mark([-.098,.587],[.165,.719])
      if(text[i]==='Đ')mark([-.525,-.05],[-.089,-.05])
    }
  }
  if(ink>=0xaaaaaa)m.lit(draw)
  else draw()
}
function stripe(m,w,col,d){
  const n=2*Math.max(4,Math.round(w/.664))
  for(let i=0;i<n;i++){
    const l=w*(i/n-.5),r=l+w/n
    const paint=i%2===1?col:ivory
    m.face(paint,[l,2.22,d],[r,2.22,d],[r,2.566,.224],[l,2.566,.224])
    m.wall(tint(paint,.916),(l+r)*.5,2.141,d,w/n,.169)
  }
  for(const s of [-1,1])m.rod(zinc,[s*(w*.5-.077),2,.152],[s*(w*.5-.077),2.23,d],.032,4)
}
function fish(m,x,y,z,size){
  m.at(x,y,z,0,()=>{
    const p=(u,v)=>[u*size,v*size,0]
    m.face(0xc8dcda,p(-.47,0),p(-.08,-.176),p(.314,0),p(-.15,.193))
    m.tri(0xa6c8c6,p(.24,0),p(.47,-.174),p(.47,.17))
    m.wall(blue,-.246*size,.035*size,.017,.048*size,.048*size)
  })
}
function goods(m,w,seed,kind,d){
  const fishshop=kind==='seafood',meat=kind==='butcher'
  const bakery=kind==='bakery'||kind==='pastry'
  if(kind==='chemist'){
    m.lit(()=>{
      m.wall(0x52af84,0,1.437,0,.754,.211)
      m.wall(0x52af84,0,1.437,0,.211,.754)
    })
    m.wall(0x8ba6a0,0,.618,.034,w,.769)
    return
  }
  if(kind==='bureau_de_change'){
    m.wall(0x262a28,0,1.343,0,1.146,1.308)
    for(let i=0;i<3;i++){
      m.lit(()=>sign(m,0xffce6f,['EUR','USD','CHF'][i],-.235,1.687-i*.345,.027,.132,.156,0,1.071))
      m.wall(0xd8d4aa,.231,1.75-i*.345,.022,.435,.066)
    }
    return
  }
  if(fishshop||meat||bakery||kind==='dairy'||kind==='cheese'){
    m.box(meat?red:fishshop?blue:0x806245,0,.46,.06,w,.763,.289,'bd')
    m.box(zinc,0,.867,.145,w,.091,.26,'b')
    m.reflect(()=>m.wall(0x7f9293,0,1.117,-.067,w,.459))
    const count=Math.min(7,Math.floor(w/.349))
    for(let i=0;i<count;i++){
      const x=w*((i+.5)/count-.5)
      const width=Math.min(.497,w/count-.029)
      if(fishshop)fish(m,x,1.102,.025,width)
      else if(bakery){
        m.ball(i%2?0xba743f:0xcd954f,x,1.092,.011,width*.497,.092,.091,5,2)
      }else{
        m.wall(meat?[0xd07e69,0x9d423d,0xc7856f][i%3]:0xe3ce89,x,1.065,.01,width,.23)
        m.wall(ivory,x,1.202,.042,width*.661,.052)
      }
    }
    if(d){
      for(let i=0;i<4;i++)m.wall(0x555a59,0,.239+i*.089,.225,w*.929,.047)
      for(let s=-1;s<2;s++)m.wall(zinc,s*w*.468,1.072,.174,.042,.523)
      m.wall(0x84705a,0,1.638,-.105,w-.029,.081)
      if(fishshop){
        // Enamel menu, price cards and a hanging dial scale.
        const radius=.24,x=-w*.274
        m.wall(0x222d33,w*.184,1.966,-.134,w*.383,.489)
        for(let i=0;i<3;i++){
          m.wall(ivory,w*.171,2.105-i*.139,-.096,w*(.162+.041*i),.029)
          m.wall(0xffde81,w*.319,2.105-i*.139,-.078,.081,.036)
        }
        m.wall(zinc,x,2.238,.068,.042,.61)
        m.archFill(ivory,x,1.906,.113,radius,radius,9)
        for(let i=0;i<9;i++){
          const arc=t=>[x+radius*Math.cos(t),1.906+radius*Math.sin(t),.113]
          m.tri(ivory,[x,1.906,.113],arc(pi+i*pi/9),arc(pi+(i+1)*pi/9))
        }
        m.arch(dark,x,1.906,.14,radius,radius,.028,.074,18,0,0,pi*2)
        m.rod(red,[x,1.923,.136],[x-.116,2.061,.136],.017,4)
        m.rod(zinc,[x,1.687,.115],[x-.241,1.464,.115],.013,4)
        m.rod(zinc,[x,1.687,.115],[x+.241,1.464,.115],.013,4)
        m.wall(zinc,x,1.464,.137,.532,.056)
      }else{
        const n=Math.min(9,Math.floor(w/.308))
        for(let k=0;k<n;k++){
          const x=w*((k+.5)/n-.5)
          const width=Math.min(.211,w/n-.043),h=.227+((seed+k)%3)*.056
          m.wall(k%2?0xd0b280:0xc29956,x,1.681+h*.5,-.165,width,h)
          m.wall(ivory,x,1.644+h*.579,-.139,width*.764,.064)
          m.wall(0x2f4d3e,x,1.69+h,-.116,width,.046)
        }
      }
    }
    m.box(zinc,0,1.337,.047,w,.074,.271,'b')
    m.lit(()=>m.wall(0xf4d995,0,1.298,.191,w-.133,.036))
    return
  }
  const n=Math.max(3,Math.min(11,Math.floor(w/.332)))
  const silver=[0xccccaf,0xb08157,0x7d5041,0xd5b885,0x4e7562,0xad5041]
  for(let row=0;row<3;row++){
    const y=.487+row*.514
    m.wall(0x91745b,0,y,.123,w,.066)
    for(let i=0;i<n;i++){
      const col=silver[(seed+i+row*3)%silver.length]
      const h=.168+.052*((i+seed+row*2)%5)
      const u=(i+.5)/n*w-w*.5
      m.wall(col,u,y+h*.5,.092,Math.min(.279,w/n-.034),h)
      if(d>0)m.wall(ivory,u,y+h*.55,.115,Math.min(.186,w/n-.047),.048)
    }
  }
  m.wall(slate,0,.188,.139,w,.201)
}
function bay(m,w,tenant,seed,d,primary){
  const name=nameOf(tenant[3]||''),kind=tenant[4]||''
  const [paint,ink]=colours(name,kind,seed)
  if(!m.near){
    m.reflect(()=>m.wall(0x465351,0,1.353,.086,w-.194,2.388))
    m.wall(paint,0,2.972,.097,w-.062,.747)
    return
  }
  const x=w*.5
  // The opening looks back into a display case on the street facades.
  // The door and projecting canopy remain aligned to the surveyed wall.
  m.wall(slate,0,1.388,.033-d,w,2.724)
  m.reflect(()=>m.wall(seed%2?0x374648:0x394f54,0,1.365,.068-d,w-.172,2.426))
  if(d){
    m.box(zinc,0,.12,-d*.47,w,.195,d+.151,'bdlr')
    m.box(0x89765b,0,2.541,-d*.47,w,.139,d+.153,'btlr')
    for(const side of [-1,1])m.box(dark,side*(x-.04),1.35,-d*.48,.081,2.68,d+.044,'btd')
    m.box(0x746b5b,-x+1.33,1.326,-d*.48,.076,2.574,d+.061,'btd')
    m.wall(0x282b2b,-x+.701,1.652,.141,.468,.216)
    m.wall(ivory,-x+.701,1.655,.16,.344,.059)
  }
  m.box(zinc,0,.139,.089,w-.035,.247,.198,'btd')
  for(const u of [-x+.077,-x+1.316,x-.065]){
    m.box(black,u,1.401,.128,.093,2.529,.132,'btd')
    m.wall(zinc,u-.017,1.396,.21,.022,2.468)
  }
  m.wall(ivory,-x+1.164,1.229,.206,.046,.507)
  m.wall(zinc,0,2.17,.208,w-.131,.083)
  m.lit(()=>m.wall(0xffdcad,0,2.428,.137,w-.396,.07))
  if(w>2.617&&name){
    const span=w-1.723
    m.at(.612,0,d?-.38:.156,0,()=>goods(m,span,seed,kind,d))
    if(d&&w>3.3)m.wall(zinc,.642,1.206,.19,.051,1.872)
  }
  panel(m,name,0,2.984,.154,w-.095,.748,paint,ink)
  if(kind==='seafood'&&w>4.792){
    fish(m,-x+.489,2.978,.283,.607)
    fish(m,x-.489,2.978,.283,.607)
  }
  if(name==='PERECE')m.at(.67,0,0,0,()=>stripe(m,w-1.49,red,1.026))
  else if(kind==='florist'||kind==='bakery'||(seed%6===1&&d))stripe(m,w-.151,kind==='bakery'?0x8f3e36:green,d?1.026:.609)
  else if(primary){
    m.box(slate,0,2.568,.48,w-.058,.084,.789,'b')
    m.lit(()=>m.wall(0xffda9e,0,2.503,.83,w-.288,.061))
  }
}

function row(m,width,shops,seed,recess,primary){
  const n=shops.length
  const stations=shops.sort((a,b)=>b[1]-a[1])
  let left=-width*.5
  for(let i=0;i<n;i++){
    const shop=stations[i],next=stations[i+1]
    const station=next?1-(shop[1]+next[1])*.0005:1
    const right=width*(.57*(i+1)/n+.43*station-.5)
    const x=(left+right)*.5
    m.at(x,level(m,x),0,0,()=>bay(m,right-left,shop,seed+i*31,recess,primary))
    left=right
  }
}
function hallWindows(m,w,y,seed){
  m.reflect(()=>m.wall(0x435b60,0,y,.091,w-.291,2.392))
  m.box(black,0,y+1.213,.086,w,.176,.294,'b')
  m.box(zinc,0,y-1.203,.134,w,.109,.329,'b')
  if(!m.near)return
  const n=Math.ceil(w/1.373)
  for(let i=0;i<=n;i++){
    const u=(w-.162)*(i/n-.5)
    m.box(black,u,y,.149,.079,2.324,.118,'btd')
    if(i<n&&(i+seed)%4===0)m.wall(0xb4aa91,u+w*.5/n,y+.743,.132,w/n-.119,.812)
  }
  m.wall(slate,0,y+.577,.18,w,.061)
}
function service(m,w,h){
  const y=level(m)
  if(!m.near||w<2.7)return
  m.wall(dark,0,y+1.462,.039,w-.172,2.622)
  const n=Math.ceil(w/2.3)
  for(let i=0;i<n;i++)m.wall(0x526560,(i+.5)*w/n-w*.5,y+1.442,.079,w/n-.101,2.465)
  if(w<4.2)return
  m.box(zinc,-w*.282,h-.833,.276,.968,.641,.497,'b')
  m.wall(slate,-w*.282,h-.833,.536,.715,.454)
  for(let i=0;i<4;i++)m.wall(zinc,-w*.282,h-.99+i*.102,.559,.674,.027)
}

export function shopBlock(m,b){
  const [id,levels,height,,,ring,,places=[]]=b
  const code=id%1000
  const north=code>=615&&code<=619,south=code>=620&&code<=624
  const low=levels<2
  const p=ring.map(([x,z])=>level(m,x,z))
  const h=(Math.max(...p)+Math.min(...p))*.5+(low?Math.max(3.556,height*.1):height*.1)
  m.plan(low?0x747b78:0x696c6c,ring,h-.073,h)
  const finish=north||south?0x344746:low?0x6f6f63:0x5a5b53
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    const w=Math.hypot(x-u,z-v),yaw=Math.atan2(v-z,u-x)+pi
    const shops=places.filter(s=>s[0]===i)
    const primary=(north&&i===1&&[615,617,618].includes(code))||(south&&[622,624].includes(code)&&i===3)||code===620&&i===9
    if(code===615&&i===1)shops.push([1,509,5,'Fish & Dish','seafood'])
    if(code===618&&i===1)shops.push([1,116,7,'Moj dućan','convenience'])
    if(code===632&&i===2)shops.push([2,179,6,'Maxi Go','convenience'])
    const recess=m.near&&primary ? .672 : 0
    m.at((x+u)*.5,0,(z+v)*.5,yaw,()=>{
      const y=level(m),floor=recess?y+2.53:-1.972
      m.wall(finish,0,(h-.073+floor)*.5,0,w,h-.073-floor)
      if(recess)m.wall(dark,0,y+1.064,-recess-.038,w,3.967)
      if(m.near){
        m.box(slate,0,h-.032,.073,w+.048,.278,.277,'b')
        m.wall(zinc,0,h+.059,.226,w+.047,.044)
      }else m.wall(black,0,h-.04,.112,w,.198)
      if(m.near&&code===632&&i===2){
        // The small Maxi unit occupies the end by the north gate.
        const store=7.256
        m.at(w*.5-store*.5,0,0,0,()=>row(m,store,shops,code*13+i,0,true))
        m.at(-store*.5,0,0,0,()=>{
          hallWindows(m,w-store,y+1.659,i+4)
          const n=8
          for(let j=0;j<n;j++){
            const u=(w-store)*((j+.5)/n-.5)
            m.wall(j%2?0x38443e:green,u,y+2.953,.247,(w-store)/n-.057,.54)
            m.lit(()=>m.wall(0xd6b485,u,y+2.598,.212,(w-store)/n-.77,.057))
            m.box(0x666e62,u,y+1.304,.212,.127,2.531,.376,'btd')
          }
        })
      }else if(shops.length){
        row(m,w,shops,code*13+i,recess,primary)
      }else if(!low&&w>5){
        hallWindows(m,w,y+1.709,i+4)
      }else if(w>2.694){
        service(m,w,h)
      }
      if(!low&&w>2.51){
        hallWindows(m,w,h-1.956,code+i)
        if(w>6)m.box(slate,0,y+3.421,.452,w,.168,1.318,'b')
      }
      if(code===636&&i===13)panel(m,'ВАШ ДРУГИ ДОМ',0,h-1.356,.322,12.767,1.528,dark,ivory,true)
      if(code===632&&i===2)panel(m,'МЛЕЧНА ХАЛА',-8.624,h-.687,.48,10.86,1.134,green,ivory,true)
    })
  }
}
