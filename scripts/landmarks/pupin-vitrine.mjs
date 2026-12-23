// Street-level fittings are baked into the near model. Depth is measured
// from the glass plane, with the cabinet returns behind the metal mullions.
// Geometry rather than extra images keeps the close-up lettering sharp.
import {tint} from './kit.mjs'
const dark=0x293030,metal=0x4b5559,cream=0xe8dec8,oak=0x986945
const packs=[0xb66b43,0xe3b772,0x436259,0x934e42,0xc8c4b3,0x587998]
const herbs=[0x6a804f,0x598371,0x4b6457,0x91a56d]
const pair=[-1,1]

function foliage(m,x,y,z,h,t=0){
  const r=h*.15
  m.face(t?0x875a41:0x626761,[x-r*.67,y,z],[x+r*.67,y,z],[x+r,y+h*.31,z],[x-r,y+h*.31,z])
  m.wall(0x9e8e79,x,y+h*.306,z+.013,2.131*r,.052)
  for(let i=-2;i<=2;i++){
    const b=y+h*.277,u=x+i*.814*r,a=y+h*(1-.034*i*i)
    m.tri(herbs[(i+t+2)%4],[x-r*.42,b,z],[x+r*.42,b,z],[u,a,z+.026])
    m.tri(herbs[(i+t+3)%4],[x-r*.12,b,z],[u,a,z+.026],[u-r*.732,a-.17*h,z+.014])
  }
}
function coat(m,x,y,z,w,t){
  const color=[0xc28551,0x567886,0x964638,0xcbb9a3,0x41645d][t%5]
  const p=(a,b)=>[x+w*a,y+w*b,z]
  m.face(color,p(-.352,-.597),p(.332,-.597),p(.287,.434),p(-.289,.434))
  m.face(color,p(-.594,-.343),p(-.367,-.401),p(-.179,.433),p(-.33,.348))
  m.face(color,p(.367,-.427),p(.604,-.363),p(.359,.356),p(.189,.43))
  m.wall(dark,x,y+.433*w,z+.009,.246*w,.116*w)
  m.wall(0xd3cfc3,x,y-.067*w,z+.014,.025,1.017*w)
  m.wall(cream,x+.145*w,y+.176*w,z+.022,.132*w,.069*w)
}
function till(m,x,y,z,w,wood=oak){
  m.box(wood,x,y+.599,z,w,.804,.103,'bd')
  m.wall(0x513c2d,x,y+.239,z+.066,w,.111)
  m.wall(0xc3a787,x,y+1.012,z+.077,w+.025,.084)
  m.wall(metal,x+w*.201,y+1.179,z+.037,.087,.336)
  m.wall(dark,x+w*.201,y+1.355,z+.061,.479,.329)
  m.wall(0x516979,x+w*.201,y+1.368,z+.072,.42,.241)
}
function parcels(m,w,t,clinic=false){
  const n=clinic?6:5,step=(w-.281)/n
  const colors=clinic?[0xcbd2c6,0x9ab4b6,0x86a9a1,0xd6e0c9,0xc9c8ac,0xd4d9d4]:packs
  m.wall(clinic?0x415b60:0x403932,0,1.211,.114,w-.233,1.899)
  for(let i=0;i<3;i++){
    const y=.437+.523*i
    m.box(clinic?0xa7b6b7:0x907050,0,y,.147,w-.191,.073,.168,'bd')
    for(let j=0;j<n;j++){
      const p=(j+.5-n*.5)*step,index=(t+i*3+j)%6,h=.224+.047*(index%4)
      m.wall(colors[index],p,y+.05+h*.5,.161,step-.036,h)
      if(clinic||j%2===0)m.wall(clinic?0x448677:cream,p,y+.088+h*.513,.187,step*.708,.047)
    }
    m.lit(()=>m.wall(clinic?0xc9eee8:0xe6c482,0,y+.437,.142,w-.371,.039))
  }
}
function treats(m,w,t){
  // Refrigerated glass counter with two rows of pastries or gelato tubs.
  m.wall(0x846041,0,.425,.191,w-.156,.443)
  m.wall(0x475757,0,.958,.136,w-.163,.706)
  const n=Math.max(3,Math.round(w/.437)),d=(w-.338)/n
  for(let j=0;j<2;j++){
    const y=j*.331+.706
    for(let i=0;i<n;i++){
      const x=(i+.5-n*.5)*d,c=[0xc88c47,0xe2bf77,0xcba184,0x995c38][(i+j*3+t)%4]
      m.wall(cream,x,y,.183,d-.045,.065)
      m.face(c,[x-d*.428,y+.04,.196],[x+d*.428,y+.04,.196],[x+d*.267,y+.209,.163],[x-d*.277,y+.209,.163])
      if(i%2===0)m.wall(0xedd6a6,x,y+.181,.189,d*.266,.036)
    }
    m.wall(metal,0,y-.048,.202,w-.158,.034)
  }
  m.box(0x989783,0,1.328,.204,w-.169,.092,.187,'bd')
  m.lit(()=>m.wall(0xffcf92,0,1.249,.191,w-.223,.049))
}
function bottles(m,w,t){
  m.wall(0x352828,0,1.258,.107,w-.19,1.925)
  const n=Math.max(4,Math.round(w/.337)),d=(w-.267)/n
  for(let j=0;j<3;j++){
    const y=j*.534+.435
    m.wall(oak,0,y,.186,w-.147,.087)
    for(let k=0;k<n;k++){
      const x=(k+.5-.5*n)*d
      m.wall([0x5d332c,0x455036,0x8e642b][(j+t+k)%3],x,y+.224,.145,.154,.377)
      m.wall(0xa88455,x,y+.453,.137,.077,.109)
      m.wall((k+j)%2?0xcdb58e:0xc2bdad,x,y+.216,.179,.153,.144)
    }
  }
}
function cafe(m,w,t){
  const timber=[0x896046,0x78553c,0x775844][t%3]
  m.box(timber,0,.762,.221,w*.645,.086,.247,'bd')
  m.wall(metal,0,.43,.22,.08,.613)
  m.wall(metal,0,.142,.233,.411,.061)
  for(const s of pair){
    const x=s*w*.317
    for(const side of pair)m.wall(dark,x+side*.172,.357,.228,.047,.412)
    m.wall(0x78523b,x,.596,.245,.493,.184)
    m.wall(0xb78e62,x,.692,.247,.493,.054)
    m.wall(dark,x+.147*s,.844,.224,.044,.382)
    m.wall(timber,x+.125*s,.997,.241,.172,.223)
    m.wall(cream,s*.331,.857,.252,.149,.096)
    m.wall(0xc4bdab,s*.331,.816,.276,.204,.029)
  }
  m.wall(slateTint(t),0,1.014,.197,.172,.401)
  m.wall(0x7c9376,0,1.249,.222,.071,.163)
}
const slateTint=t=>[0x688682,0x6c825f,0x9f7945][t%3]
function menu(m,w,t,blue=false){
  const hue=blue?0x228892:0x54443b
  m.wall(dark,0,1.97,.132,w*.829,.836)
  m.wall(hue,0,1.97,.15,w*.785,.747)
  m.lit(()=>m.wall(blue?0xff8e45:0xefe2bd,0,2.177,.169,w*.604,.094))
  for(let j=0;j<3;j++){
    m.wall(cream,-w*.097,2.027-j*.125,.17,w*(.399-.042*((t+j)%3)),.032)
    m.wall(0xe6b173,w*.251,2.027-j*.125,.173,.162,.051)
  }
}

// A shop bay between the risers, on a local tangent facing +Z.
export function goods(m,x,w,name,kind,t,i){
  m.at(x,0,0,0,()=>{
    if(/TOTO/i.test(name)){
      menu(m,w,t,true)
      till(m,0,0,.149,w-.195,i%2?0xc26e39:0x367984)
    }else if(/MobiliArt/i.test(name)){
      m.wall(0x584134,0,1.038,.114,w-.22,1.664)
      m.wall(0xb99b77,0,.669,.182,w-.19,.093)
      for(let j=-1;j<=1;j++){
        const u=j*w*.273,h=.557+.157*((t+j+3)%3)
        m.box(0x4c4236,u,.751,.193,.32,.073,.184,'bd')
        m.wall(0xa6926e,u,.751+h*.5,.187,.047,h)
        m.lit(()=>m.drum(j===0?0xe5bf8c:0xf7d4a5,u,h+.715,.197,.258,.371,7,.187))
      }
    }else if(/kamin/i.test(name)){
      m.wall(metal,0,1.929,.142,w-.312,.06)
      coat(m,-w*.193,1.527,.165,.753,t)
      coat(m,w*.183,1.527,.172,.757,t+2)
      m.wall(oak,0,.806,.195,w-.296,.084)
      m.box(0x847259,0,.373,.197,w-.379,.423,.13,'bd')
    }else if(/floris|bilja/i.test(name)){
      for(const s of [-1,0,1]){
        const u=s*w*.264
        foliage(m,u,.222,.191,1.301+.529*((s+t+1)%2),1)
        for(let j=-1;j<=1;j++)m.wall([0xc34851,0xf6ab7e,0xeadc7e][j+1],u+j*.117,1.31+.133*(j%2),.221,.173,.147)
      }
    }else if(/Stamevski|Dobro mesto|KORZO|Mr\. Sač|pekar|Пекар|crna ovca|^PAN$|PIZZA/i.test(name)){
      treats(m,w,t)
      if(i%2===0||/KORZO|Mr\. Sač/i.test(name))menu(m,w,t)
    }else if(/Enoteka/i.test(name)){
      bottles(m,w,t)
    }else if(kind==='cafe'){
      cafe(m,w,t)
      if(i%3===1)foliage(m,w*.413,.122,.207,1.354,1)
    }else if(/meridian|mozzart|blade|via tours|dhl/i.test(name)){
      menu(m,w,t)
      till(m,0,0,.143,w-.182,0x635647)
    }else if(/obuć|обућ/i.test(name)){
      for(let j=0;j<3;j++){
        const y=.47+.529*j
        m.wall(0x967356,0,y,.234,w-.194,.077)
        for(const s of pair){
          const u=w*.216*s
          m.wall(t%2?0x4a3225:0x85503e,u,y+.155,.188,.513,.196)
          m.wall(cream,u,y+.063,.201,.531,.054)
          m.wall(0x533323,u-.157,y+.291,.178,.187,.104)
        }
      }
    }else if(/dr |pet |PetVet|teofil|estetik/i.test(name)){
      if(i%3===1)foliage(m,0,.129,.121,1.961)
      else{
        till(m,0,0,.141,w-.219,0x708888)
        m.wall(0xabbfc0,0,1.811,.138,w*.627,.537)
        for(const a of pair)m.wall(0x568a89,a*w*.148,1.894,.177,w*.223,.047)
      }
    }else{
      const clinic=/galen|pharm|Benu|zdravlja|Apoteka|апотека/i.test(name)
      parcels(m,w,t,clinic)
      if(clinic&&i%3===0){
        m.lit(()=>{
          m.wall(0x5ec69d,0,1.573,.242,.665,.205)
          m.wall(0x5ec69d,0,1.573,.252,.193,.704)
        })
      }
    }
  })
}
function shade(m,x,y,z,w,t){
  const col=t%2?0x718285:0x6d7571
  m.wall(col,x,y,z,w,.926)
  for(let j=0;j<5;j++)m.wall(tint(col,.723),x,y-.343+j*.167,z+.013,w,.035)
}
function bench(m,x,z,w,t){
  const col=[0x774635,0x88735c,0x567678,0x626548][t%4]
  for(const s of pair)m.wall(metal,x+s*w*.383,.298,z+.074,.078,.369)
  m.box(tint(col,.798),x,.676,z,w,.463,.177,'bd')
  m.wall(col,x,.773,z+.083,w-.194,.505)
  m.wall(tint(col,1.154),x,.531,z+.111,w-.154,.145)
  for(const s of pair)m.wall(tint(col,.873),x+s*w*.444,.675,z+.127,.146,.365)
}
function lamp(m,x,z,accent){
  m.wall(0x6e6259,x,1.079,z,.05,1.862)
  m.wall(metal,x,.168,z+.032,.478,.076)
  m.lit(()=>m.face(accent,
    [x-.308,1.736,z+.016],[x+.308,1.736,z+.016],
    [x+.195,2.097,z+.023],[x-.195,2.097,z+.023]))
}

// Glass lobbies and unlabelled units use scaled reception desks, sofas and
// privacy louvers. Keep their furniture behind the mapped outer reveal.
export function interior(m,x,y,z,w,t,mode='office'){
  if(!m.near||w<1.614)return
  m.at(x,y,z,0,()=>{
    const p=((t%11)+11)%11
    const style=mode==='retail'?p:mode==='lobby'?p%4:p%7
    const warm=style%2?0xdec192:0xd8d2b8
    if(style===0||style===3){
      bench(m,-w*.071,.049,w*.562,p)
      if(style===0)lamp(m,-w*.374,.096,warm)
      else foliage(m,w*.363,.113,.107,1.634)
      const q=(p%2?.136:-.127)*w
      m.wall(0x473b2e,q,1.816,.013,w*.439,.749)
      m.wall([0x716154,0x887665,0x637d84][p%3],q,1.804,.025,w*.389,.634)
      m.wall(0xb7a179,q+w*.039,1.729,.039,w*.252,.06)
    }else if(style===1){
      till(m,0,0,.042,w*.763,mode==='lobby'?0x91694a:0x6b7778)
      for(let j=-2;j<=2;j++)m.wall(0x605349,j*.241*w*.472,.651,.111,.044,.584)
      m.wall(metal,0,2.322,.052,.034,.653)
      m.lit(()=>m.wall(warm,0,2.059,.087,w*.273,.115))
    }else if(style===2){
      m.wall(0x4c4641,0,1.081,.051,w-.152,1.842)
      for(let j=-2;j<=2;j++)m.wall(0x765e4c,j*w*.184,1.102,.082,.046,1.821)
      for(const s of pair)foliage(m,s*w*.231,.168,.113,s===1?1.527:1.892,s===1?0:1)
    }else if(style===4||style===5){
      const width=(w-.102)*.502
      shade(m,w*.248,2.099,.019,width,p)
      shade(m,-w*.248,1.893,.019,width,p)
      m.wall(0x627178,0,.559,.045,w-.134,.761)
    }else if(style===6){
      m.wall(0x4a585a,0,.73,.032,w*.913,1.089)
      m.wall(0x9da4a1,0,1.22,.083,w*.882,.076)
      m.wall(0x97a3a0,0,1.533,.054,w*.914,.077)
    }else if(style===7||style===8){
      for(const s of pair)m.wall(0x947054,s*w*.277,1.885,.031,.071,.876)
      m.wall(0xc4b899,0,1.85,.044,w*.775,.053)
      for(let k=-1;k<=1;k++)coat(m,k*w*.251,1.377,.058,Math.min(.869,w*.201),p+k)
      m.wall(oak,0,.552,.132,w*.82,.086)
    }else if(style===9){
      bench(m,0,.051,w*.694,p)
      for(const s of pair)lamp(m,s*w*.364,.106,warm)
    }else{
      // A small half-closed shutter below a transom breaks up long arcades.
      m.wall(0x6e7775,0,1.745,.021,w-.084,1.697)
      for(let i=0;i<6;i++)m.wall(0x4d5656,0,1.072+i*.236,.049,w-.098,.037)
      m.wall(metal,0,.856,.069,w-.046,.123)
    }
  })
}
