// Deligradska 2. The front faces the uphill side street. The longer
// McCafé elevation faces Nemanjina. Model dimensions in metres.
import {sin,cos,pi,tau,range,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {sides,white,chalk,inset,cornice,number,tiledHip,pipe} from './slavija-sw-kit.mjs'
const cream=0xe2d3aa, shell=0xe8dbb9, plinth=0x827461, shadow=0xa89e88
const ivory=0xf2efe4,bone=0xcfc9ba,black=0x221f1f,bronze=0x56493a,roof=0x974634
const xHalf=7.70,dHalf=9.426,yaw=-.84632

function line(m,color,a,b,d=.038){
  const x=b[0]-a[0],y=b[1]-a[1],len=Math.hypot(x,y),u=y/len*d*.5,v=-x/len*d*.5
  const p=(a,s,t)=>[a[0]+u*s-v*t,a[1]+v*s+u*t,a[2]]
  m.face(color,p(a,1,-.5),p(b,1,.5),p(b,-1,.5),p(a,-1,-.5))
}
// Signwriter's outlines on the dark lintel.
const arc=(x,y,u,v,l=0,r=tau,n=12)=>Array.from({length:n+1},(_,i)=>[x+u*cos(l+(r-l)*i/n),y+v*sin(l+(r-l)*i/n)])
const shapes={
 M:[.95,[[0,0],[0,.995],[.459,.262],[.92,.995],[.92,0]]],
 c:[.664,arc(.348,.354,.336,.354,.69,tau-.69)], C:[.85,arc(.45,.5,.433,.509,.64,tau-.64)],
 D:[.874,[[0,0],[0,1],[.326,1],...arc(.326,.501,.501,.501,pi/2,-pi/2),[0,0]]],
 o:[.724,arc(.358,.357,.334,.353)],
 n:[.693,[[.018,.681],[.018,0]],[[.03,.525],[.19,.676],[.44,.691],[.601,.599],[.646,.474],[.646,0]]],
 a:[.69,arc(.32,.331,.308,.337),[[.646,.66],[.646,0]]],
 l:[.146,[[.065,1.026],[.065,.027],[.135,.013]]],
 d:[.694,arc(.329,.349,.312,.346),[[.655,1.021],[.655,0]]],
 "'":[.234,[[.161,.999],[.051,.779]]],
 s:[.62,[[.565,.571],[.401,.688],[.189,.694],[.041,.589],[.047,.463],[.189,.369],[.455,.31],[.569,.203],[.545,.094],[.397,.018],[.161,.022],[.014,.102]]],
 f:[.505,[[.504,.999],[.328,1.033],[.179,.941],[.152,.742],[.133,-.198]],[[.003,.659],[.473,.659]]],
 é:[.709,[[.031,.362],[.671,.362],...arc(.353,.35,.319,.348,0,tau-.773,16)],[[.274,.861],[.51,1.039]]]
}
function word(m,text,x,y,z,h,slant=0){
  const width=[...text].reduce((t,i)=>t+shapes[i][0]+.196,-.196)
  let at=x-width*h*.5
  for(const ch of text){
    const [length,...lines]=shapes[ch]
    for(const s of lines){
      const p=([u,v])=>[at+h*(u+v*slant),y+h*v,z]
      for(let j=0;j<s.length-1;j++)line(m,white,p(s[j]),p(s[j+1]),h*(slant?.111:.152))
    }
    at+=(length+.196)*h
  }
}

function arches(m,x,y,z,h){
  // Twin golden arches with narrow, three-dimensional yellow returns.
  const count=m.near?15:8
  for(const s of sides){
    const p=(v,r,z0)=>[x+h*(s*.299+cos(v)*r),y+h*sin(v)*(r>.26?1:.906),z+z0]
    for(let j=0;j<count;j++){
      const a=pi*j/count,b=pi*(j+1)/count
      m.lit(()=>m.face(0xffbf08,p(a,.189,.06),p(a,.35,.06),p(b,.35,.06),p(b,.189,.06)))
      if(m.near){
        m.face(0xcd7d08,p(a,.35,.06),p(a,.35,-.069),p(b,.35,-.069),p(b,.35,.06))
        m.face(0xad6510,p(a,.189,.06),p(b,.189,.06),p(b,.189,-.069),p(a,.189,-.069))
      }
    }
  }
}

function capital(m,x,y,z,w=.417){
  m.box(chalk,x,y+.189,z,w*1.15,.461,.25,'b')
  m.box(bone,x,y+.412,z+.011,w*1.39,.129,.291,'b')
  if(!m.near)return
  for(const s of sides){
    const u=x+s*w*.523
    m.rod(0xb9b2a2,[u,y+.293,z+.128],[u,y+.293,z+.238],w*.231,8,w*.235,true)
    m.rod(ivory,[u,y+.293,z+.234],[u,y+.293,z+.258],w*.126,7,w*.107,true)
  }
  for(let k=-2;k<=2;k++){
    const a=x+k*w*.08
    const b=x+k*w*.216
    m.tri(ivory,[a-.063,y,z+.141],[a+.063,y,z+.151],[b,y+.251-Math.abs(k)*.033,z+.193])
    m.tri(0xbcb5a3,[a+.063,y,z+.155],[b+.051,y+.191,z+.187],[b,y+.251-Math.abs(k)*.033,z+.193])
  }
  m.box(white,x,y+.453,z+.053,w*1.53,.055,.34,'b')
}
function pilaster(m,x,z,w,b,t,raised=false){
  if(raised){
    m.drum(chalk,x,(b+t)/2,z+.069,w*.537,t-b,12,w*.464)
  }else m.box(chalk,x,(b+t)/2,z+.100,w,t-b,.201,'b')
  m.box(ivory,x,b+.09,z+.105,w*1.232,.179,.252,'b')
  capital(m,x,t-.482,z+.124,w)
  if(!m.near)return
  for(let j=-2;j<=2;j++){
    const d=j*.18,depth=raised?.069+Math.sqrt(.513**2-d*d)*w:.201
    const z1=z+depth+.011
    m.wall(tint(shadow,1.086),x+d*w,(b+t)/2-.133,z1,w*.081,t-b-.989)
    m.wall(white,x+d*w+w*.058,(b+t)/2-.133,z1+.015,w*.035,t-b-.953)
  }
  for(const y of [b+.225,b+.297,t-.54])m.box(bone,x,y,z+.137,w*1.106,.047,.263,'b')
}
function tympanum(m,x,y,z,w,h,d,large=false){
  m.gable(bone,x,y,z,w,h,d)
  const r=large?.156:.089
  m.tri(shadow,[x-w*.442,y+r,z+.032],[x+w*.442,y+r,z+.032],[x,y+h-r,z+.032])
  m.tri(chalk,[x-w*.389,y+r*1.231,z+.056],[x+w*.389,y+r*1.231,z+.056],[x,y+h-r*1.476,z+.056])
  m.box(ivory,x,y,z,w+.125,r,d*.742,'b')
  for(const s of sides){
    const a=[x+s*w*.524,y-.031,z+.065],b=[x,y+h+.061,z+.065]
    m.rod(ivory,a,b,r*.848,5)
    if(m.near){
      m.rod(0x71675d,[a[0],a[1]+r,a[2]],[b[0],b[1]+r,b[2]],r*.453,4)
      if(large){
        for(let i=0;i<5;i++){
          const u=x+s*(.49+i*.252),height=.336-i*.03
          m.ball(0xd8d0be,u,y+.212+height*.37,z+.12,.201,height,.096,6,4,.09,s*.832)
        }
      }
    }
  }
  if(large&&m.near){
    m.rod(bone,[x,y+.551,z+.063],[x,y+.551,z+.23],.35,11,.336,true)
    m.rod(ivory,[x,y+.551,z+.231],[x,y+.551,z+.252],.244,11,.239,true)
  }
}

function opening(m,x,y,z,cafe=false,decoration=true){
  const w=1.843,h=3.13
  m.box(black,x,y+h/2,z+.057,w+.185,h+.164,.151,'b')
  m.reflect(()=>m.wall(0x36383d,x,y+h/2,z+.147,w,h))
  m.box(black,x,y+h/2,z+.189,.101,h,.071,'b')
  m.box(black,x,y+h*.675,z+.179,w,.124,.077,'b')
  for(const s of sides)pilaster(m,x+1.138*s,z,.229,y-.067,y+h+.517)
  m.box(ivory,x,y-.047,z+.147,w+.899,.153,.316,'b')
  if(decoration)tympanum(m,x,y+h+.98,z+.183,3.256,.72,.283)
  if(decoration&&!cafe)arches(m,x,y+h+.163,z+.425,.741)
  if(!m.near)return
  for(const s of sides){
    if(cafe){
      m.wall(0xa09c8e,x+.446*s,y+1.025,z+.187,.762,1.856)
      m.at(x+.446*s,y+1.025,z+.212,0,()=>{
        sign(m,0x79584a,'CAFE',-.225,-.277,.013,.168,.18,.23,.982,.879)
      })
    }else{
      m.wall(0x535150,x+.786*s,y+1.046,z+.166,.132,1.937)
      m.wall(0x676057,x+.834*s,y+2.658,z+.167,.093,.881)
    }
  }
  if(cafe&&decoration){
    m.box(0x443124,x,y+h+.491,z+.261,1.97,.434,.172,'b')
    m.lit(()=>word(m,'McCafé',x-.04,y+h+.357,z+.365,.356,.237))
  }
}
function entrance(m){
  const x=0, y=3.197
  m.box(cream,x,3.48,.207,5.463,7.682,.439,'b')
  m.archFill(0x1e201f,x,y,.468,1.084,1.235,19,3.665)
  m.arch(ivory,x,y,.668,1.073,1.229,.161,.204,18,3.066)
  for(const s of sides){
    inset(m,s*.498,1.713,.534,.943,2.684,53,s>0?.51:.045,s>0?.955:.49)
    m.box(black,s*.523,.306,.573,.989,.425,.132)
    m.box(ivory,s*1.475,3.781,.543,.187,3.261,.217,'b')
    capital(m,s*1.469,4.924,.604,.29)
    pilaster(m,2.492*s,.36,.52,1.52,6.755,true)
    m.box(chalk,2.487*s,.765,.39,.823,1.681,.671,'b')
    m.box(bone,2.487*s,1.547,.475,.921,.186,.693,'b')
    if(!m.near)continue
    m.box(black,s*.507,3.102,.61,1.133,.249,.166)
    m.box(black,s*.064,1.671,.609,.098,2.822,.103)
    m.rod(0xab9980,[s*.189,1.034,.704],[s*.189,1.611,.704],.031,7)
    m.box(0x54463a,s*1.633,1.902,.779,.883,1.675,.116)
    // Small lit menu vitrines with a hand-modelled stack of bun, tomato and patty.
    m.lit(()=>{
      m.wall(0x443128,s*1.633,1.871,.842,.784,1.611)
      for(let j=0;j<4;j++)m.wall([0xdfad4c,0x873a27,0x9ca432,0xc4783b][j],s*1.633,1.657+j*.085,.861,.68,.071)
      m.archFill(0xd08b36,s*1.633,1.954,.866,.339,.193,9)
      for(let j=0;j<3;j++)m.wall(0xffe8ac,1.633*s,1.283+j*.077,.863,.54-j*.088,.025)
      arches(m,s*1.633,2.323,.894,.189)
    })
  }
  for(let i=0;i<4;i++)m.box(tint(0x918778,1+i*.061),0,-.295+i*.131,1.234-i*.167,2.304,.178,.792)
  m.box(chalk,x,5.361,.683,3.485,.236,.517,'b')
  tympanum(m,0,5.392,.933,3.586,.819,.613)
  m.box(black,0,5.292,1.069,3.751,.485,.181,'b')
  m.lit(()=>word(m,"McDonald's",0,5.13,1.184,.359))
  cornice(m,ivory,5.648,7.124,.542,.854,.552,true)
  tympanum(m,0,7.558,1.084,6.996,1.441,3.257,true)
  if(!m.near)return
  for(let i=1;i<8;i++){
    const a=pi*i/8
    m.rod(0x403d39,[0,y,.517],[1.076*cos(a),y+1.202*sin(a),.517],.026,4)
  }
  m.box(bone,0,4.444,.642,.217,.373,.211)
}

function mainWall(m,w,front){
  m.box(plinth,0,-.712,.067,w+.133,2.868,.191,'b')
  m.box(shell,0,1.261,.068,w+.114,1.082,.162,'b')
  for(const y of [.75,1.788,1.927,6.639,6.901])m.box(ivory,0,y,.109,w+.266,.13,.26,'b')
  if(m.near){
    for(let y=2.62;y<6.49;y+=.772)m.wall(shadow,0,y,.025,w,.033)
    for(const u of [-w*.362,w*.326]){
      m.box(shadow,u,.256,.183,.795,.361,.076,'b')
      for(let j=0;j<8;j++)m.wall(0x5c564c,u-.307+j*.094,.251,.238,.041,.279)
    }
  }
  for(const s of sides){
    pilaster(m,s*(w/2-.457),0,.416,1.779,6.715)
    if(!front){
      pilaster(m,s*(w/2-1.514),0,.39,1.813,6.716)
      for(const u of [2.714,3.778])pilaster(m,s*u,0,.414,1.847,6.716)
    }
    opening(m,(front?5.019:6.201)*s,1.931,0)
  }
  cornice(m,ivory,w,7.16,0,.854,.446,true)
  if(front)entrance(m)
  else opening(m,0,1.931,0,true)
  if(!m.near)return
  if(front){
    number(m,6.698,3.01,.086,'2')
    m.box(0x173f73,6.698,3.64,.088,.832,.381,.061)
    sign(m,white,'ДЕЛИГРАДСКА',6.698,3.552,.139,.068,.141,0,.978)
    m.box(0x574838,3.211,2.722,.118,.593,.429,.133)
    for(let i=0;i<5;i++)m.wall(0xb1956d,3.211,2.624+.049*i,.189,.392+.014*i,.018)
  }else{
    m.box(bronze,-1.719,3.872,.054,.879,.591,.067)
    for(let i=0;i<5;i++)m.wall(0xc2a279,-1.719,3.755+.062*i,.099,.646-.033*i,.02)
  }
  for(const s of sides){
    pipe(m,s*(front?2.965:2.372),-.177,7.23,front?.272:.16)
    range(2,1.3,4.38,u=>m.box(0x565452,s*u,7.203,.446,.252,.127,.181))
  }
}

function annexe(m){
  // The low glazed winter garden fits between the villa and number 4.
  const X=-10.986,Z=4.187
  m.at(X,.74,Z,0,()=>{
    const r=3.43
    m.drum(0x67574b,0,.157,0,r,.457,16)
    m.reflect(()=>m.drum(0x706b61,0,1.571,0,r-.085,2.666,16))
    m.lathe(black,0,0,0,[[r,2.772],[r+.157,2.827],[r+.161,3.015],[r,3.09]],16)
    m.reflect(()=>m.lathe(0x9b9690,0,0,0,[[r,2.963],[r-.876,3.98],[1.461,4.477],[.761,4.654]],16,0,false))
    m.drum(0x423630,0,4.729,0,.815,.234,14)
    m.drum(0x68594c,0,5.033,0,.271,.659,8)
    if(!m.near)return
    m.radial(16,r-.061,0,()=>{
      m.box(bronze,0,1.533,0,.098,2.823,.118)
      m.box(black,0,2.41,-.016,1.308,.09,.162)
      m.rod(bronze,[0,3,.089],[0,3.987,-.791],.069,5)
      m.rod(bronze,[0,3.987,-.791],[0,4.69,-2.632],.064,5)
      m.arch(bronze,0,2.31,.12,.211,.215,.028,.049,7)
      m.arch(bronze,0,2.31,.12,.211,.215,.028,.049,7,0,pi,tau)
    })
    m.drum(bronze,0,4.016,0,2.646,.07,16)
    m.drum(0x988066,0,5.377,0,.334,.141,8)
  })
  m.at(-11.021,0,dHalf,0,()=>{
    m.box(0x796c59,0,.414,0,6.828,2.712,.299)
    for(const x of [-3.143,-1.099,1.042,3.131]){
      m.dressed(()=>m.box(0xb9a989,x,1.926,0,.388,3.093,.531))
      m.box(bone,x,3.418,0,.637,.122,.676)
      m.box(bronze,x,3.537,0,.591,.092,.648)
    }
    if(!m.near)return
    for(const y of [1.776,3.188])m.box(black,0,y,0,6.141,.094,.086)
    range(44,-3.124,3.124,x=>m.box(black,x,2.46,.031,.029,1.456,.031,'dt'))
  })
}

export default function villa(m){
  m.at(0,0,0,yaw,()=>{
    m.dressed(()=>m.box(cream,0,2.617,0,xHalf*2,9.864,dHalf*2,'d'))
    m.at(0,0,dHalf,0,()=>mainWall(m,xHalf*2,true))
    m.at(xHalf,0,0,-pi/2,()=>mainWall(m,dHalf*2,false))
    for(const side of [0,1])m.at(side?-xHalf:0,0,side?0:-dHalf,side?pi/2:pi,()=>{
      const w=side?2*dHalf:2*xHalf
      m.box(plinth,0,-.358,.059,w,2.721,.152,'b')
      cornice(m,bone,w,7.142,0,.841,.424)
      for(const x of [-3.912,0,3.912]){
        m.reflect(()=>m.wall(0x454447,x,3.294,.054,1.771,3.282))
        if(m.near)m.box(bone,x,4.987,.108,2.114,.147,.192,'b')
      }
      if(m.near){
        pilaster(m,-w*.5+.379,0,.386,1.761,6.75)
        pilaster(m,w*.5-.379,0,.386,1.761,6.75)
      }
    })
    m.box(0x65544d,0,7.633,0,16.439,.158,19.887)
    tiledHip(m,0,7.728,0,16.329,19.789,2.233,4.772,6.133,roof)
    m.box(0x794335,0,10.235,0,4.749,.677,6.027)
    m.box(0x624338,0,10.608,0,5.424,.184,6.581)
    m.box(0x7a5c48,0,10.718,0,5.534,.073,6.744)
    if(m.near){
      for(let i=0;i<3;i++)m.box(0x4d3935,0,10.023+.18*i,0,4.816,.057,6.105)
      m.box(0x343032,0,10.951,1.821,.275,.62,.381)
      for(const s of sides)m.box(0x192227,.251*s,11.248,1.821,.457,.088,.495)
    }
    annexe(m)
    m.at(xHalf,0,-12.198,-pi/2,()=>{
      m.box(0x323535,0,1.03,0,5.334,3.329,.121)
      if(!m.near)return
      for(const s of sides){
        m.box(bone,2.439*s,1.105,0,.367,3.516,.49)
        m.box(0xa49785,2.439*s,2.899,0,.505,.178,.628)
      }
      range(30,-2.214,2.214,x=>m.box(0x252824,x,1.454,.132,.041,2.931,.083,'dt'))
    })
  })
}

