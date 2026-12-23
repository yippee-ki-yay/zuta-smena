// Individual units in the arcades of Jurija Gagarina. All signs, displays,
// coloured awnings and painted details are geometry, including distant LODs.
import {sign} from './lettering.mjs'
import {pi,tint} from './kit.mjs'

export const white=0xddd8c8,steel=0x9b9b91,slate=0x3b454b,black=0x282b2b
const palettes=[
  [0x34312f,0xedcf91],[0x98433a,0xffecca],[0x436257,0xebebcd],[0x363d4a,0xf6e4c9],
  [0xbdb3a0,0x393932],[0x274d67,0xf6e9d5],[0xeee8d7,0x873933],[0x69474e,0xffeac6],
  [0x50473c,0xffedc8],[0xd3c5a8,0x302925]
]
const labels={
  'McDonald\'s':'McDONALDS','11197 Beograd 119':'POSTA 119','M&M optic':'M M OPTIC',
  'Piramida':'PIRAMIDA','Pasport Garni':'PASSPORT','Cocomero Plus':'COCOMERO',
  'Ortopan piramida':'ORTOPAN','MDM electronics':'MDM','London Barber':'LONDON BARBER',
  'Raiffeisen bank':'RAIFFEISEN','Alexandar cosmetics':'ALEXANDAR','A&A Group':'A A',
  'A&A':'A A','Pozamanterija S':'POZAMANTERIJA','Mobil-trend':'MOBIL TREND',
  'Baštica 011':'BASTICA 011','Solaris':'SOLARIS','Dark obuća':'DARK','Pipi MiS':'PIPI MIS',
  'Valter':'WALTER','Valter ćevapi':'WALTER','Foto-Piramida':'FOTO PIRAMIDA',
  'Primed':'PRIMED','Balašević fashion':'BALASEVIC','Vid optik':'VID OPTIK','Magical 5':'MAGICAL','Hleb & Kifle':'HLEB I KIFLE','Mocart':'MOZZART',
}
const identity=[
  [/M M OPTIC|MDM|VID OPTIK/,[0x104983,0xeeeeea]],
  [/MCDONALDS|MCCAFE/,[0x282925,0xe9dcbf]],
  [/WALTER|MONA|HOTEL|PASSPORT/,[0x292625,0xe4c57d]],
  [/MARKFARM|APOTEKA/,[0x248974,0xf4f1df]],
  [/OTP BANKA/,[0x3f853d,0xfff4d6]],
  [/FOTO PIRAMIDA/,[0x992c24,0xf7d261]],
  [/PIRAMIDA|ERSTE BANK/,[0x1a5271,0xe4e0cc]],
  [/RAIFFEISEN|POSTA/,[0xe4b831,0x30312b]],
  [/MAX BET|MO[CZ]ART/,[0x222530,0xf6ca4e]],
  [/BONATTI|A1|BEX|ALTER|PANSPORT/,[0x92362e,0xffefe2]],
  [/LILLY/,[0x254470,0xeedfea]]
]
export function label(name){
  return (labels[name]||name).normalize('NFD').replace(/\p{Diacritic}/gu,'').toUpperCase()
    .replaceAll('Đ','DJ').replace(/[^A-Z 012346789]/g,'').trim()
}
function brand(name,seed){
  return identity.find(([re])=>re.test(name))?.[1]||palettes[seed%palettes.length]
}
function word(m,name,ink,x,y,z,w,h,slant=0){
  const size=Math.min(h,w/(name.length*1.01))
  if(size<.153)return
  sign(m,ink,name,x,y-size*.5,z,size,.142,slant,1.01)
}
function pane(m,x,y,z,w,h,col){
  m.reflect(()=>m.wall(col,x,y,z,w,h))
}
export function board(m,name,x,y,z,w,h,base,ink,slant=0){
  m.box(base,x,y,z,w,h,.105,h>1?'':'btd')
  if(m.near||h>1.06){
    const draw=()=>word(m,name,ink,x,y,z+.077,w*.913,h*.638,slant)
    if(ink>0x999999)m.lit(draw)
    else draw()
  }
}
// A mannequin wearing a jacket, long skirt or dress. The silhouette sits
// behind the frame, in front of the baked dark shop interior.
function mannequin(m,x,z,seed){
  const col=[0x962d32,0xd8ccc0,0x626662,0xb58d65,0xd8bfbb,0x26292c,0x455b73][seed%7]
  const skin=0xd2ad88
  const a=(dx,h)=>[x+dx,h,z]
  m.face(skin,a(-.062,1.63),a(.062,1.63),a(.079,1.796),a(-.079,1.796))
  m.face(col,a(-.127,1.164),a(.127,1.164),a(.22,1.602),a(-.22,1.602))
  if(seed%3){
    m.face(tint(col,.89),a(-.295,.402),a(.295,.402),a(.13,1.173),a(-.13,1.173))
  }else{
    for(const side of [-1,1])m.wall(black,x+side*.081,.72,z,.103,.898)
  }
  m.wall(0xd1b393,x,1.156,z+.014,.261,.043)
  m.wall(0xaa9979,x,.235,z,.466,.064)
}
function display(m,w,seed,trade,name){
  if(w<2.32)return
  const x=w*.193,usable=w*.38
  if(trade==='clothes'||trade==='shoes'){
    mannequin(m,x,.124,seed)
    if(w>5.3)mannequin(m,x+.58,.14,seed+2)
  }else if(trade==='bank'||/BANK|POSTA|RAIFFEISEN/.test(name)){
    m.box(0x727573,x,1.15,.154,.887,1.875,.198,'b')
    m.wall(0x283439,x,1.41,.273,.645,.62)
    m.lit(()=>m.wall(0x75bfd2,x,1.421,.294,.506,.362))
    m.box(0x43494b,x,1.009,.26,.628,.102,.198)
    m.wall(0x151c20,x,.71,.273,.435,.055)
  }else if(/MARKFARM|PRIMED|LILLY/.test(name)){
    m.lit(()=>{
      m.wall(0x5bdb98,x,1.42,.131,.267,.917)
      m.wall(0x5bdb98,x,1.42,.132,.917,.267)
    })
  }else if(/hairdresser|beauty|massage|dentist|doctors|chemist/.test(trade)){
    const brass=seed%2?0xb09368:0x8e867c
    // A barbershop mirror, chair and pedestal. The further panes carry a
    // frosted bottom strip so salons and clinics read differently at night.
    m.wall(0x869291,0,.683,.094,w-.313,.886)
    m.wall(brass,x,1.487,.114,.637,.962)
    pane(m,x,1.487,.135,.562,.873,0x798f99)
    m.lit(()=>m.wall(0xe2d5ae,x,2.087,.151,.589,.065))
    if(trade==='hairdresser'){
      m.wall(steel,x,.48,.151,.115,.472)
      m.wall(brass,x,.279,.151,.549,.084)
      m.wall(black,x,.78,.173,.586,.47)
      m.wall(0x69645d,x,1.039,.173,.257,.096)
    }
  }else if(/cafe|restaurant|fast_food|bakery|pastry/.test(trade)){
    for(const dx of w>4.7?[-.441,.447]:[0]){
      const centre=x+dx
      m.wall(0x241f1d,centre,1.47,.128,.736,1.095)
      m.wall(0xb7956b,centre,1.883,.154,.669,.116)
      for(let j=0;j<4;j++)m.wall(0xc8b89e,centre,1.728-j*.153,.146,.327+((seed+j)%3)*.128,.045)
      m.wall(0x484942,centre,2.124,.122,.029,.496)
      m.lit(()=>m.wall(0xe5a96c,centre,2.007,.167,.365,.066))
    }
    m.wall(0x875e42,x,.516,.171,usable,.716)
    m.wall(0xf1dfba,x,.902,.19,usable+.041,.061)
  }else if(/art|optician|mobile_phone|bookmaker|travel_agency|copyshop|post_office/.test(trade)){
    const colour=[0xc9a354,0x826b64,0xae5743,0x476b79][seed%4]
    m.wall(black,x,1.436,.102,usable*.82,1.343)
    m.wall(colour,x,1.436,.126,usable*.776,1.259)
    m.wall(0xe3d4ac,x,1.829,.154,usable*.611,.137)
    m.wall(0xdec7b1,x,1.669,.154,usable*.474,.051)
    if(/BEX/.test(name)){
      m.wall(0xb68a52,x,.547,.163,.58,.465)
      m.wall(0xf1dcab,x,.547,.178,.079,.466)
      m.wall(0xbb9766,x+.263,.933,.191,.424,.303)
    }else{
      m.wall(0xe1d7c5,x,1.191,.154,usable*.58,.349)
      m.wall(colour,x,1.191,.176,usable*.452,.067)
    }
  }else{
    for(let i=0;i<2+seed%2;i++){
      const h=.517+i*.494
      m.wall(0xb09a80,x,h,.118,usable,.04)
      for(let j=0;j<3;j++){
        const height=.147+.027*((seed+j*5+i)%7)
        m.wall([0xae473b,0xb9aa94,0xd7c49e,0x446c67,0x64535a][(i+seed+2*j)%5],
          x+usable*(j-1)*.28,h+height*.52,.124,Math.min(.47,usable*.202),height)
      }
    }
  }
}
function canopy(m,w,col){
  const x=w*.5
  m.face(col,[-x,2.52,1.082],[x,2.52,1.082],[x,2.966,.246],[-x,2.966,.246])
  m.box(tint(col,.83),0,2.453,1.068,w,.138,.069,'b')
  for(const side of [-1,1]){
    const u=side*(x-.09)
    m.rod(steel,[u,2.15,.234],[u,2.522,1.051],.021,4)
  }
}
const doorX=w=>-w*.262
function shop(m,w,row,seed,depth){
  const name=label(row?.[3]||''),trade=row?.[4]||''
  const [base,ink]=brand(name,seed)
  const dark=[0x314148,0x393f40,0x3d5052,0x4a565c][(seed>>3)%4]
  const cafe=/cafe|restaurant|bakery|fast_food/.test(trade)
  const shade=cafe||seed%7===0
  // Recessed sill and door, dark anodised frames and a glowing transom.
  if(!m.near){
    pane(m,0,1.495,.175,w-.186,2.733,dark)
    m.wall(base,0,3.302,.185,w-.079,.83)
    return
  }
  m.wall(black,0,1.57,.034-depth,w-.041,2.975)
  pane(m,0,1.495,.063-depth,w-.284,2.633,depth?tint(dark,1.134):dark)
  if(depth){
    // Each doorway and display window has a real reveal, sill and ceiling.
    // A light strip sits just inside the soffit for night-time approaches.
    m.box(0x82796e,0,.111,-depth*.497,w,.176,depth+.091,'bfldr')
    m.box(0xa49880,0,2.829,-depth*.451,w,.144,depth,'btlr')
    m.box(0x625c50,w*.5-.079,1.436,-depth*.44,.138,2.739,depth+.136,'btd')
    m.box(0x898274,doorX(w)+.689,1.437,-depth*.423,.071,2.679,depth*.918,'btd')
    m.lit(()=>m.wall(0xc7ac86,0,2.624,-depth*.56,w-.277,.056))
    if(!name&&!cafe){
      // Some unmapped units have lowered roller shutters.
      const n=seed%3+5
      m.wall(0x837e70,0,2.746-.073*n,-.083,w-.169,.146*n)
      for(let j=0;j<n;j++)m.wall(0x605c55,0,2.734-.146*j,-.068,w-.18,.023)
      m.wall(0x43403e,0,2.716-.146*n,-.053,w-.176,.089)
    }else{
      const x=doorX(w)-.067
      m.wall(0x403d37,x,1.64,.122,.428,.315)
      m.wall(0xd9cbb3,x,1.697,.154,.345,.076)
      m.wall(0xa8a493,x,1.588,.154,.259,.039)
    }
  }
  m.box(0x6a6c67,0,.09,.157,w-.067,.179,.292,'bdlr')
  m.box(white,w*.5-.062,1.715,.149,.124,3.432,.223,'btd')
  const door=doorX(w),span=Math.min(.991,w*.291)
  for(const side of [-1,1]){
    m.wall(slate,door+side*span*.5,1.476,.204,.074,2.61)
    m.wall(steel,door+side*span*.5,1.476,.224,.032,2.61)
  }
  m.wall(slate,0,2.314,.214,w-.09,.096)
  m.wall(steel,0,2.331,.23,w-.09,.022)
  m.wall(steel,door+span*.388,1.211,.248,.036,.49)
  m.lit(()=>m.wall(0xdfc296,0,2.739,.158,w*.828,.058))
  if(w>5.3)m.wall(steel,w*.273,1.233,.226,.047,2.094)
  if(name||cafe)m.at(0,0,-depth*.548,0,()=>display(m,w,seed,trade,name))
  const cabinet=name==='MCDONALDS'?w*.78:w-.134
  board(m,name,0,3.282,.231,cabinet,.872,!name&&cafe?black:base,ink,seed%4===1 ? .123 : 0)
  if(shade)canopy(m,w-.14,seed%2?base:0xb09272)
  if(name==='MCDONALDS'){
    const half=Math.min(1.032,w*.133),y=4.173
    m.box(0x242e25,0,y,.083,half*2.81,1.452,.288,'b')
    m.lit(()=>{
      for(const side of [-1,1]){
        const point=(a,r)=>[side*half*.5+Math.cos(a)*half*r,y-.514+Math.sin(a)*2.15*r,.27]
        for(let i=0;i<12;i++){
          const u=pi*i/12,v=pi*(i+1)/12
          m.face(0xffbd26,point(u,.416),point(u,.555),point(v,.555),point(v,.416))
        }
      }
    })
  }
}
function ac(m,x,y){
  m.box(0xaca89a,x,y,.297,.883,.593,.447,'b')
  m.wall(0x505a5a,x-.157,y,.534,.423,.41)
  for(let i=0;i<4;i++)m.wall(0xb9b4a2,x-.157,y-.151+i*.102,.552,.417,.025)
  m.wall(0x405267,x+.219,y+.09,.552,.177,.06)
  m.rod(0x4a5253,[x+.458,y-.137,.21],[x+.524,y-.66,.139],.023,4)
}
// The project records each POI's station along the OSM edge. Blend it with
// regular bay spacing to leave a usable door at tight groups of entrances.
export function rowOfShops(m,w,ground,tenants,seed,depth=0){
  const list=tenants.sort((a,b)=>b[1]-a[1])
  const num=Math.max(1,Math.min(list.length||Math.round(w/6),Math.floor(w/2.9)))
  const units=Array.from({length:num},(_,i)=>list[Math.floor(i*list.length/num)])
  let left=-w*.5
  for(let i=0;i<num;i++){
    const shopData=units[i],next=units[i+1]
    const u=(i+1)/num,station=next?1-(shopData[1]+next[1])*.0005:u
    const right=w*(.77*u+.23*station-.5)
    const x=(left+right)*.5
    m.at(x,ground(x),0,0,()=>shop(m,right-left,shopData,seed+29*i,depth))
    left=right
  }
}
export function upperFloor(m,w,y,seed){
  const wide=w-.38
  if(!m.near){
    pane(m,0,y,.198,wide-.16,2.383,0x495963)
    return
  }
  m.wall(0x515454,0,y,.086,wide,2.741)
  pane(m,0,y,.141,wide-.16,2.383,0x495963)
  const n=Math.max(1,Math.ceil(w/1.76))
  for(let i=0;i<=n;i++){
    const x=(wide-.119)*(i/n-.5)
    m.wall(white,x,y,.161,.081,2.509)
    if(i<n&&(seed+i)%5===1){
      const h=.23+.192*((seed+i)%7)
      m.wall(0xb2a38e,x+wide/(n*2),y+1.207-h/2,.166,wide/n-.17,h)
    }
    if(i%3===0&&i<n)m.box(0xd2ccbc,x,y,.166,.216,3.402,.36,'btd')
  }
  m.wall(steel,0,y+.507,.176,wide,.062)
  m.box(0x89847a,0,y-1.258,.162,wide+.158,.102,.378,'blr')
  if(w>9&&seed%2===1)ac(m,w*.291,y-.665)
}
export function marquee(m,x,y,z,width,letters='PIRAMIDA'){
  const h=width*.148
  m.box(0x29393d,x,y,z,width,h,.366)
  m.lit(()=>{
    const a=x-width*.396
    for(const dx of [-.41,0,.41]){
      const u=a+dx*h*.47
      m.tri(0xdaa660,[u-h*.173,y-h*.284,z+.215],[u+h*.173,y-h*.284,z+.215],[u,y+h*.292,z+.215])
    }
    word(m,letters,0xefeade,x+width*.092,y,z+.212,width*.756,h*.546)
  })
}
