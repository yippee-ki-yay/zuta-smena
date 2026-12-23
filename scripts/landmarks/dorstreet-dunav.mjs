import {sites,plot} from './dorstreet-plots.mjs'
import {range,pi,sides,ledge,number,stone,pane,cornice,ink,pavement,windowGlass,hip} from './dusan-kit.mjs'
import {level} from './istok-kit.mjs'
const site=sites.dunav
const render=0xc2bbab,trim=0xd1cec2,shadow=0x807669,base=0x978976,roof=0xa65d44
const iron=0x353832,walnut=0x342f2a

function pediment(m,x,y,z,w,h){
  m.tri(0xa8a393,[x-w/2,y,z],[x+w/2,y,z],[x,y+h,z])
  ledge(m,0xa19b8c,x,y-.062,z-.04,w+.045,.151,.21)
  if(!m.near)return
  ledge(m,trim,x,y+.011,z-.018,w+.145,.076,.272)
  for(const s of sides){
    m.rod(0x8b8271,[x+s*w/2,y+.039,z+.061],[x,y+h+.057,z+.061],.104,4)
    m.rod(trim,[x+s*w/2,y+.118,z+.163],[x,y+h+.139,z+.163],.11,4)
  }
}

function pilaster(m,x,b,t,w,z=.151){
  ledge(m,trim,x,(b+t)/2,.022,w,t-b,z)
  if(!m.near)return
  for(const [k,y,h,d,c] of [[1.29,b+.117,.219,.132,render],[1.26,b+.282,.089,.159,trim],
    [1.13,b+.408,.092,.101,0xb6b09e],[1.046,t-.416,.071,.065,shadow],[1.21,t-.087,.079,.122,render],
    [1.46,t+.01,.091,.168,trim]])ledge(m,c,x,y,z-.012,k*w,h,d)
  range(5,x-.403*w,x+.403*w,(u,i)=>{
    const f=z+.076
    m.tri(i%2?0xb8b09f:0xe2dfd2,[u-.058,t-.131,f],[u,t-.361,f+.035],[u+.058,t-.131,f])
  })
  for(const s of sides){
    m.ball(0xc3bca8,x+s*w*.518,t-.195,z+.176,.102,.088,.073,6,3)
    m.wall(shadow,x+s*w*.518,t-.195,z+.253,.056,.049)
  }
}

function grille(m,x,b,t,w){
  if(!m.near)return
  range(8,x-w*.46,x+w*.46,u=>m.wall(iron,u,(b+t)/2,.178,.029,t-b))
  range(4,b+.217,t-.194,y=>m.wall(iron,x,y,.19,w,.031))
}

function classic(m,x){
  pane(m,x,3.122,1.607,2.932,{z:.064,frame:0x6d6a5d,count:2,top:true,glass:0x35403e})
  grille(m,x,1.711,4.554,1.513)
  if(m.near){
    for(const s of sides)ledge(m,trim,x+s*.918,3.204,.018,.149,3.228,.136)
    ledge(m,trim,x,4.757,.051,1.971,.126,.169)
    ledge(m,0x9f998a,x,4.907,.046,2.127,.112,.198)
  }
  pediment(m,x,5.113,.17,2.609,.487)
}

function portal(m,x){
  const d=.33
  ledge(m,render,x,3.819,.024,5.767,7.658,.241)
  m.archFill(walnut,x,3.277,d,1.124,1.136,16,3.533)
  pediment(m,x,7.259,.306,4.439,.831)
  ledge(m,trim,x,6.122,.172,5.484,.316,.182)
  for(const s of sides){
    pilaster(m,x+s*1.622,.036,5.943,.486,.501)
    if(m.near){
      for(let j=0;j<12;j++)ledge(m,j%2?0xc9c4b6:0xc6c0b0,x+s*2.402,.467+j*.481,.157,.903,.406,.224)
      m.box(0x716e64,x+s*2.973,3.462,.202,.119,6.854,.134,'b')
    }
  }
  if(!m.near)return
  ledge(m,trim,x,7.091,.244,4.245,.213,.317)
  ledge(m,trim,x,5.312,.281,1.923,.653,.113)
  for(const s of sides){
    const u=x+s*.583
    m.box(0x302a24,u,1.33,.36,1.081,2.507,.088,'b')
    m.wall(0x171e1c,u,1.552,.428,.827,1.612)
    m.wall(0x53493a,u,.381,.428,.783,.352)
    for(let k=0;k<4;k++){
      const q=u-.293+.195*k
      m.wall(iron,q,1.59,.451,.029,1.407)
      for(let j=0;j<3;j++)m.arch(0x514e40,q,1.03+.43*j,.454,.086,.128,.024,0,5)
    }
    m.box(0xb59463,x+s*.126,1.375,.476,.026,.238,.089)
    m.box(iron,x+s*1.263,3.068,.456,.09,.118,.191)
    m.lit(()=>m.ball(0xffedc1,x+s*1.263,3.076,.601,.143,.143,.133,9,5))
    ledge(m,trim,x+s*1.265,3.288,.271,.311,.106,.202)
  }
  windowGlass(m,()=>{
    m.archFill(0x343f3a,x,3.336,.371,1.061,.984,12)
    range(4,x-.796,x+.796,u=>m.wall(0x353d39,u,2.911,.392,.476,.592))
  })
  const pt=(a,r)=>[x+Math.cos(a)*r,3.33+Math.sin(a)*r,.438]
  for(let i=0;i<=8;i++)m.rod(iron,pt(i*pi/8,.178),pt(i*pi/8,1.048),.019,4)
  m.arch(0x4d4e42,x,3.33,.453,.558,.558,.028,.024,12)
  m.arch(trim,x,3.33,.489,1.126,1.145,.126,.175,19)
  m.arch(0xa39e91,x,3.33,.519,1.263,1.281,.052,.221,19)
  m.face(0xaea694,[x-.13,4.411,.54],[x+.13,4.411,.54],[x+.245,4.816,.54],[x-.245,4.816,.54])
  ledge(m,0x293f4a,x-1.671,3.007,.528,.617,.866,.077)
  ink(m,'ДУНАВ',x-1.671,3.204,.626,.51,.134,0xd6ce84,{lit:false,font:'narrow'})
  ink(m,'ПАРНО КУПАТИЛО',x-1.671,3.359,.627,.542,.057,0xc7b776,{lit:false,font:'narrow'})
  for(let i=0;i<4;i++)m.wall(0x969967,x-1.671,3.064-i*.115,.627,.416,.021)
  ink(m,'45',x+1.628,2.422,.553,.411,.331,0x8d3331,{lit:false,font:'narrow'})
}

function roofline(m,w,h){
  const l=-w/2,r=w/2
  const a=[l,h,.219],b=[r,h,.219],c=[r,h,-11.079],d=[l,h,-11.079]
  const f=[l,h+2.835,-5.436],k=[r,h+2.835,-5.436]
  stone(m,()=>{
    m.face(roof,a,b,k,f)
    m.face(0x99543f,c,d,f,k)
  },6)
  m.tri(render,d,a,f);m.tri(render,b,c,k)
  if(m.near){
    m.rod(0x995946,f,k,.09,6)
    for(const u of [-11.033,-8.224,-.592,4.406,9.779]){
      const pane=(x,t,off)=>[u+x,h+t*2.835+off,.219-5.655*t]
      const hatch=(c,width,b,t,off)=>m.face(c,pane(-width,b,off),pane(width,b,off),pane(width,t,off),pane(-width,t,off))
      hatch(0x5c5247,.445,.278,.426,.044)
      hatch(0xa0a4a0,.39,.291,.413,.083)
    }
  }
}

function steam(m){
  const h=7.207
  const a=plot(m,site,'dunav',5,h,render)
  a.face(5,w=>{
    roofline(m,w,h)
    ledge(m,base,0,.373,.007,w,1.155,.113)
    ledge(m,0xafa795,0,1.207,.025,w,.49,.108)
    ledge(m,trim,0,1.537,.022,w,.144,.221)
    cornice(m,w,h,trim,.412)
    ledge(m,trim,0,6.144,.021,w,.187,.183)
    ledge(m,0xada696,0,6.321,.007,w,.135,.23)
    for(const x of [-12.353,-7.573,3.397,7.862,12.185])classic(m,x)
    for(const x of [-14.477,-9.971,1.399,5.643,9.995,14.452])pilaster(m,x,1.592,6.062,.414)
    portal(m,-2.027)
    if(m.near){
      for(const x of [-13.419,-8.231,6.416,11.086]){
        ledge(m,0x49473f,x,.455,.119,.719,.244,.031)
        range(5,x-.287,x+.287,u=>m.wall(base,u,.45,.166,.026,.207))
      }
      range(9,-13.377,12.955,(x,k)=>{
        if(k===4)return
        const y=1.021+.146*m.random()
        m.wall(m.shade(0xc1baae),x,y,.145,1.917,.377)
      })
    }
  })
  a.back(3,1,5,2,4.147)
  a.back(2,1,3,2,4.177)
  return a
}

function annex(m){
  const h=9.881
  const a=plot(m,site,'annex',3,h,0xb3aea2,0x756350,9)
  a.face(3,w=>{
    cornice(m,w,h,0xa29c92,.425)
    ledge(m,base,0,.282,.029,w,1.233,.133)
    ledge(m,0xb7b0a2,0,1.131,.038,w,.614,.144)
    ledge(m,trim,0,1.51,.028,w,.137,.194)
    for(const s of sides)pilaster(m,s*3.138,1.543,6.167,.323)
    m.archFill(0x394544,0,4.403,.097,.749,.784,12,2.825)
    m.arch(0xa09a89,0,4.403,.188,.767,.822,.153,.126,14)
    for(const x of [-1.834,0,1.839]){
      const lower=x<0?.089:1.661
      const upper=x===0?4.514:4.213
      pane(m,x,(lower+upper)/2,1.284,upper-lower,{frame:0x7c8179,top:true,z:.062})
      grille(m,x,lower,upper,1.301)
      pane(m,x,7.488,1.258,1.828,{frame:0xd4ceba,top:true,z:.086})
    }
    ledge(m,0xb4aa93,0,6.449,.058,5.496,.101,.141)
    ledge(m,0xb9b29f,0,8.64,.04,5.662,.152,.146)
    ledge(m,trim,0,8.792,.041,5.839,.117,.232)
    if(m.near){
      range(8,-2.491,2.49,u=>ledge(m,0xb6ad98,u,6.328,.054,.145,.187,.099))
      for(const u of [-1.742,1.742])ledge(m,0xa49a85,u,4.473,.033,1.712,.128,.153)
      for(const s of sides)m.box(0x706f69,s*3.432,4.684,.19,.103,9.578,.095,'b')
    }
  })
  a.back(1,2,2,3.135,3.789)
  const b=plot(m,site,'bay',3,6.95,0xaea597,0x81543e)
  b.back(3,2,2,2.991,2.199)
  b.back(2,2,4,2.869,2.214)
  hip(m,b.plan,b.base+6.944,1.359)
}

function yard(m){
  // The narrow wall and dark gate separate the courtyard from the pavement.
  const ax=209.2,az=-1353.3,bx=219,bz=-1345.8
  m.at((ax+bx)/2-site[0],0,(az+bz)/2-site[1],Math.atan2(bz-az,bx-ax),()=>{
    const y=level(m,site)
    m.box(0xada596,0,.914+y,0,12.3,3.091,.275)
    m.box(shadow,0,2.49+y,0,12.364,.122,.361)
    m.box(0x453633,-3.442,1.13+y,.147,4.661,2.618,.097,'b')
    if(m.near)range(25,-5.686,-1.199,x=>m.wall(0x584743,x,1.175+y,.215,.04,2.437))
    number(m,-.819,1.871+y,.168,'45б')
  })
  // OpenStreetMap node 7245320188, historic brick boiler chimney.
  const x=234.57-site[0],z=-1358.31-site[1],base=level(m,site,x,z)
  m.at(x,base,z,0,()=>{
    const n=m.near?19:9
    m.box(0x916956,0,1.319,0,3.082,3.742,3.09)
    stone(m,()=>m.drum(0xb88967,0,11.166,0,1.398,16.246,n,.771),6)
    m.drum(0xc6ac8d,0,18.827,0,.833,.973,n,.794)
    m.drum(0x826654,0,19.372,0,.827,.15,n)
    m.drum(0x3b342e,0,19.457,0,.685,.015,n)
    if(m.near)for(let i=0;i<8;i++){
      const y=4.772+1.689*i
      m.drum(0x876650,0,y,0,1.418-.03859*(y-3.043),.053,n)
    }
  })
}

export default function dunav(m){
  steam(m)
  annex(m)
  yard(m)
  pavement(m,site,-116.11,-67.28,-17.73,-18.465,-11.389,-10.969)
}
