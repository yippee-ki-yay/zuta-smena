// Original static low-poly bronze studies of the three Vračar memorials.
// Positions are the OSM memorial nodes 1801457232, 6297757140, 7897392590.
import {pi,tau,sin,cos,range,tint,lerp} from './kit.mjs'
import {sign} from './lettering.mjs'
import {site,monuments,sides,disc,baguette} from './hram-kit.mjs'

const deep=0x232b2b,alloy=0x3d4542,brass=0x626961,bright=0x898b78,warm=0xa48055
const patina=0x4e5e54,onyx=0x393839,marble=0xb8b0a2,granite=0x373834
function section(m,col,profile,n,ribs=0){
  const ring=(i,j)=>{
    const a=tau*i/n,[h,w,d,x=0,z=0]=profile[j]
    const f=ribs*(.678*cos(9*a-j*.199)+.322*sin(13*a+j*.351))
    return [x+w*(1+f)*sin(a),h,z+d*(1+f)*cos(a)]
  }
  for(let i=0;i<n;i++){
    const c=m.shade(col,.076)
    for(let j=1;j<profile.length;j++){
      m.face(c,ring(i,j-1),ring(i+1,j-1),ring(i+1,j),ring(i,j))
    }
    for(const j of [0,profile.length-1]){
      const [y,,,x=0,z=0]=profile[j]
      m.tri(c,[x,y,z],ring(j?i:i+1,j),ring(j?i+1:i,j))
    }
  }
}
function ribbon(m,col,pts,r,tip=r,n=5){
  const radius=i=>lerp(r,tip,i/(pts.length-1))
  for(let j=1;j<pts.length;j++)m.rod(col,pts[j-1],pts[j],radius(j-1),n,radius(j))
}
function portrait(m,c,s,beard=false,hair=true){
  const l=tint(c,1.151),d=tint(c,.737),n=m.near?10:7
  section(m,c,[
    [-.924,.434,.472,0,-.081],[-.632,.558,.659,0,.073],
    [-.077,.672,.702,0,.084],[.443,.659,.761,0,.019],
    [.828,.531,.574],[.968,.238,.338]
  ].map(row=>row.map(v=>v*s)),n)
  if(hair)m.ball(d,0,.544*s,-.082*s,.729*s,.471*s,.798*s,n,4,.134,-.122)
  if(beard)m.ball(d,0,-.84*s,.61*s,.561*s,.738*s,.362*s,n,5,-.261)
  if(!m.near)return
  for(const t of sides){
    m.ball(c,.623*s*t,-.078*s,0,.141*s,.268*s,.181*s,5,3)
    m.ball(d,.264*t*s,.129*s,.784*s,.169*s,.062*s,.084*s,6,3)
    m.ball(l,.248*t*s,.237*s,.765*s,.287*s,.073*s,.093*s,7,4,0,-t*.091)
    m.ball(d,.203*t*s,-.429*s,.757*s,.309*s,.121*s,.159*s,6,3,-.08,-t*.379)
    m.ball(c,.351*t*s,-.131*s,.614*s,.195*s,.166*s,.149*s,6,3)
    if(beard)for(let k=0;k<3;k++)m.ball(tint(d,1+k*.047),(.088+k*.158)*t*s,-.913*s,.87*s,.132*s,(.631-k*.103)*s,.137*s,5,3,-.131,-t*.118)
  }
  m.rod(l,[0,-.234*s,.887*s],[0,.262*s,.764*s],s*.164,5,.066*s,true)
  m.ball(c,0,-.554*s,.691*s,.214*s,.052*s,.127*s,7,3)
}
function juniper(m,x,y,z,w,h,d){
  const c=m.shade(0x455d32,.165)
  m.ball(c,x,y,z,w,h,d,7,4,.347*m.random(),.297*m.random())
  for(let k=0;k<5;k++){
    const a=tau*(k+.25*m.random())/5
    const dx=w*sin(a),dz=d*cos(a)
    m.rod(m.shade(c,.128),[x+.189*dx,y+.371*h,z+.197*dz],[x+.816*dx,y+.967*h,z+.902*dz],h*.641,5,.077)
  }
}
function mound(m){
  const p=(q,j,k)=>[Math.sign(sin(q))*Math.abs(sin(q))**.63*j,k,Math.sign(cos(q))*Math.abs(cos(q))**.63*j]
  const n=m.near?32:12
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n
    m.face(0x52613a,p(a,8.733,.889),p(b,8.733,.889),p(b,1.23,3.758),p(a,1.23,3.758))
    m.face(0x837558,p(a,8.817,-.857),p(b,8.817,-.857),p(b,8.725,.963),p(a,8.725,.963))
    if(!m.near)continue
    for(let j=0;j<2;j++){
      if((i===0||i===31)&&j%2===0)continue
      const r=7.552-j*2.653-m.random()*1.247
      const [x,y,z]=p(a,r,.939+(.412*(8.812-r)))
      juniper(m,x,y,z,1.416,.61+m.random()*.395,1.547)
    }
  }
  m.box(0x645d3d,0,1.694,0,3.015,3.964,3.071,'d')
  if(!m.near)return
  for(let i=0;i<10;i++){
    const a=tau*i/10
    juniper(m,2.321*sin(a),3.159,2.174*cos(a),1.136,.576,1.112)
  }
  for(let j=0;j<4;j++)m.at(0,0,0,j*pi/2,()=>{
    const z=8.497
    for(const t of sides)m.at(t*5.395,0,z,0,()=>{
      m.box(0xb5ab92,0,.107,0,6.811,1.489,.688,'d')
      for(let row=0;row<3;row++)for(let i=0;i<8;i++){
        m.wall(m.shade(0xd6cbbc,.083),i*.848-2.967,.139+.283*row,.361,.812,.254)
      }
      m.box(0xd8d1bd,0,.871,0,6.894,.095,.711,'bd')
    })
    if(j===0)for(let k=0;k<5;k++){
      m.box(0xb5ad96,0,.838-.166*k,8.141+.293*k,3.965,.233,.419,'bd')
    }
    m.box(marble,0,.14,8.416,4.122,1.344,.649,'d')
  })
}
function pedestal(m){
  m.box(0x8c8174,0,3.726,0,2.51,.241,2.258,'d')
  m.box(0xb2ab9e,0,3.839,0,2.39,.163,2.119,'d')
  m.box(0x9e9688,0,4.326,0,2.073,.998,1.884,'d')
  m.box(0xaba395,0,4.785,0,1.981,.127,1.79,'d')
  m.box(0x625e56,0,4.856,0,1.807,.095,1.611,'d')
  if(!m.near)return
  const c=0x292724
  m.wall(0xb5ada0,0,4.326,.971,1.874,.596)
  m.wall(0x80776d,0,4.003,.984,1.728,.031)
  sign(m,c,'КАРА ОР Е',0,4.229,1.018,.17,.159,0,1.091)
  for(const t of [0,3]){
    const x=.1855*t
    for(const stroke of [[[-.064,.171],[.059,.171]],[[0,.17],[0,-.001]],[[-.058,.141],[.062,.141]],[[0,.073],[.048,.079],[.066,.062],[.066,-.013],[.029,-.041]]]){
      for(let i=1;i<stroke.length;i++){
        const pt=j=>[x+stroke[j][0],4.229+stroke[j][1],1.026]
        baguette(m,c,pt(i-1),pt(i),.013)
      }
    }
  }
}


function karadjordje(m){
  mound(m)
  pedestal(m)
  m.at(0,4.899,0,0,()=>{
    for(const s of sides){
      m.ball(deep,.428*s,.086,.107,.139,.1,.258,8,4,0,-.059*s)
      m.rod(alloy,[.418*s,.089,0],[.304*s,.868,0],.103,7,.143,true)
      m.rod(alloy,[.33*s,.668,0],[.216*s,1.626,-.075],.152,7,.185)
      if(m.near){
        m.rod(deep,[.368*s,.461,0],[.352*s,.571,0],.164,8,.166,true)
        m.rod(brass,[.343*s,.624,0],[.337*s,.664,0],.154,8,.166)
      }
    }
    const coat=0x39413e
    section(m,coat,[[.721,.533,.317],[.909,.527,.324],[1.621,.362,.264],[2.033,.365,.275],[2.482,.469,.292],[2.671,.433,.246],[2.735,.197,.161]],m.near?20:8,.041)
    section(m,deep,[[1.685,.378,.286],[1.884,.371,.287]],m.near?12:7)
    m.rod(deep,[0,2.615,0],[0,2.911,.041],.164,7,.118)
    m.at(0,2.993,.045,-.19,()=>portrait(m,alloy,.213,false,true))
    for(const s of sides){
      const upper=[.441*s,2.532,.008],elbow=[.53*s,1.987,.019],wrist=s<0?[-.534,1.413,.191]:[.331,1.58,.323]
      m.ball(coat,...upper,.129,.168,.152,6,4)
      m.rod(coat,upper,elbow,.146,7,.128)
      m.rod(coat,elbow,wrist,.129,7,.114,true)
      m.ball(patina,wrist[0],wrist[1]-.078,wrist[2]+.021,.098,.153,.121,7,4,.071,-s*.142)
      if(m.near){
        const lapel=[[s*.364,2.666,.162],[s*.193,2.283,.294],[s*.167,1.956,.275],[s*.387,1.643,.317]]
        ribbon(m,brass,lapel,.038,.059)
        ribbon(m,deep,lapel.map(([x,y,z])=>[x+s*.032,y,z+.023]),.016,.018,4)
        m.box(brass,s*.133,2.489,.284,.075,.143,.051)
        for(let j=0;j<6;j++)m.wall(brass,.18*s,2.077+j*.082,.314,.038,.053)
      }
    }
    const sword=[[.132,1.785,.361],[.302,1.527,.397],[.58,1.309,.409],[.763,1.029,.402],[.848,.669,.369],[.827,.131,.287],[.779,.048,.277]]
    ribbon(m,deep,sword,.081,.042,m.near?7:4)
    if(m.near){
      ribbon(m,brass,sword.map(([x,y,z])=>[x-.033,y,z+.051]),.022,.017,4)
      m.rod(brass,[.169,1.425,.395],[.448,1.671,.402],.039,6,.045,true)
      m.rod(brass,[-.229,1.854,.294],[.071,1.937,.297],.051,5,.041,true)
      m.box(patina,0,2.266,.311,.062,.772,.08)
    }
  })
}

function blackGranite(m){
  m.box(onyx,0,.056,0,4.933,.761,4.227,'d')
  m.box(0x292b2f,0,.368,0,4.994,.144,4.29,'d')
  m.box(onyx,0,1.767,0,2.937,2.672,2.655,'d')
  m.box(0x434348,0,3.091,0,2.955,.118,2.67,'d')
  m.drum(0x373a3a,0,3.398,0,1.131,.572,14,.856)
  m.drum(0x292d2c,0,3.695,0,.924,.119,14,.931)
  if(!m.near)return
  for(const s of sides){
    m.wall(0x4c4c4a,s*1.361,1.764,1.341,.025,2.673)
    m.wall(0x282731,s*1.412,1.764,1.354,.048,2.673)
  }
  const gold=0xd2ac69
  sign(m,gold,'ТРУДОМ',-.136,2.651,1.372,.189,.118)
  sign(m,gold,'СВОИМ',-.136,2.248,1.372,.201,.118)
  sign(m,gold,'ВСЕ',0,1.878,1.372,.2,.118)
  sign(m,gold,'ПРИОБРЕТЕ',0,1.469,1.372,.192,.115)
  // Hard signs in the inscription's older Cyrillic spelling.
  for(const [x,y] of [[.574,2.651],[.526,2.248]]){
    const pts=[[-.061,.191],[0,.191],[0,.011],[.088,.011],[.103,.055],[.088,.091],[0,.091]]
    for(let j=1;j<pts.length;j++){
      const point=i=>[pts[i][0]+x,pts[i][1]+y,1.373]
      baguette(m,gold,point(j-1),point(j),.012)
    }
  }
}
function stole(m,x,y,z,r=.185){
  m.box(brass,x,y,z,.211*r,r,.027,'b')
  m.box(brass,x,y+.065*r,z,.881*r,.192*r,.026,'b')
}
function svetisava(m){
  blackGranite(m)
  m.at(0,3.762,0,0,()=>{
    const n=m.near?32:10
    section(m,0x343b3a,[[0,.717,.633],[.373,.69,.608],[1.981,.567,.537],[3.066,.56,.424],[3.817,.658,.384],[4.196,.826,.402],[4.453,.354,.269]],n,.068)
    for(const s of sides){
      m.ball(deep,s*.278,.083,.547,.195,.108,.253,7,4)
      const shoulder=[s*.664,4.083,0],elbow=[s*1.253,3.728,.158],hand=[s*1.739,4.047,.612]
      m.rod(alloy,shoulder,elbow,.47,7,.282,true)
      m.rod(alloy,elbow,hand,.241,7,.121,true)
      m.ball(patina,...hand,.124,.139,.19,7,4,.046,.211*s)
      if(m.near){
        // Folded corners of the mantle hanging below the bent elbows.
        const a=s*.632,b=s*1.172
        section(m,0x323934,[
          [1.526,.101,.111,a,-.246],[1.877,.201,.283,s*.739,-.074],
          [2.164,.152,.249,s*.826,-.226],[2.677,.228,.324,s*.904,-.114],
          [3.316,.319,.233,s*.961,-.116],[3.747,.218,.288,b,-.044],[3.839,.142,.149,b,.083]
        ],11,.154)
        ribbon(m,brass,[[a,1.611,-.177],[s*.852,1.977,.102],[s*.925,2.319,.016],[s*1.076,2.946,.125],[s*1.211,3.476,.127]],.038,.068)
        for(let j=0;j<3;j++)m.ball(brass,hand[0]+.033*s*j,hand[1]-.063+j*.049,hand[2]+.141,.078,.027,.053,5,3,.08,.164*s)
      }
    }
    section(m,alloy,[[2.937,.539,.499],[3.185,.872,.551],[3.619,1.21,.487],[4.044,.986,.471],[4.514,.386,.312]],n,.044)
    m.box(0x343938,0,2.065,.592,.693,2.367,.083,'b')
    m.box(alloy,0,3.398,.577,.752,1.253,.155,'b')
    m.drum(alloy,0,4.474,0,.324,.344,11,.266)
    m.at(0,4.83,.012,.039,()=>portrait(m,0x4a5351,.372,true,true))
    m.arch(0x8a805d,0,4.939,-.172,.506,.518,.04,.053,m.near?22:11,0,0,tau)
    m.box(brass,-1.747,4.416,.633,.079,1.287,.097)
    m.box(brass,-1.747,4.726,.633,.799,.094,.097)
    m.at(1.749,4.318,.657,-.541,()=>{
      m.box(deep,0,0,0,.482,.692,.231)
      m.box(0x80755c,0,0,.014,.452,.639,.235)
      m.box(patina,0,0,.119,.461,.649,.062)
      if(m.near)stole(m,0,0,.166,.259)
    })
    if(!m.near)return
    for(const s of sides){
      ribbon(m,brass,[[s*.178,4.416,.394],[s*.457,4.314,.491],[s*.231,4.079,.548],[.004,3.949,.608]],.096,.085)
      for(let k=0;k<3;k++)for(let j=0;j<4-k;j++){
        const x=s*(.387+j*.19+k*.049),y=3.357+k*.254+j*.091
        stole(m,x,y,.553-.248*Math.abs(x)**2,.139)
      }
      for(let j=0;j<5;j++)m.box(brass,s*(.027+j*.069),.779,.606,.035,.215,.041,'b')
      for(const [x,y]of [[.39,.198],[.532,.249],[.713,3.598]])stole(m,x*s,y,.558,.129)
      m.ball(brass,-1.748+s*.439,4.728,.634,.076,.072,.074,6,4)
    }
    stole(m,0,3.397,.681,.416)
    for(let j=0;j<4;j++)m.box(brass,0,1.036+j*.116,.648,.726,.048,.046,'b')
    for(let j=0;j<2;j++)m.box(brass,0,2.594+j*.142,.651,.716,.062,.049,'b')
    for(const h of [4.507,4.877])m.box(brass,-1.747,h,.633,.361,.063,.093)
  })
}


function tesla(m){
  // Half-figure, one upturned palm and the inscribed black stone pedestal.
  m.box(granite,0,.036,0,1.38,.222,1.29,'d')
  m.box(0x484742,0,.162,0,1.198,.132,1.149,'d')
  m.box(onyx,0,.889,0,.817,1.37,.746,'d')
  m.box(0x46413c,0,1.575,0,.875,.075,.815,'d')
  if(m.near){
    sign(m,0xcab16c,'НИКОЛА ТЕСЛА',0,1.209,.408,.048,.155,0,1.133)
    sign(m,0xcab16c,'Т',0,.831,.408,.118)
    m.wall(warm,0,1.087,.403,.276,.022)
  }
  const c=0x84664a,d=0x6b513c
  m.at(0,1.612,0,0,()=>{
    section(m,c,[[0,.346,.177],[.449,.276,.152],[.886,.291,.171],[1.091,.267,.124],[1.174,.102,.098]],m.near?15:7,.052)
    m.rod(d,[0,1.074,0],[0,1.274,.021],.081,6,.095)
    m.at(0,1.359,.047,.394,()=>portrait(m,c,.148))
    for(const s of sides){
      const a=[s*.256,1.002,0],b=[s*.308,.538,.011],q=[s*.209,.663+s*.042,.333]
      m.rod(c,a,b,.093,7,.084)
      m.ball(c,...a,.101,.118,.091,6,4)
      m.rod(c,b,q,.095,7,.067,true)
      m.ball(warm,...q,.067,.032,.108,7,4,.141,.079*s)
      if(m.near){
        ribbon(m,warm,[[s*.177,1.088,.105],[s*.219,.969,.149],[s*.144,.876,.138],[0,.591,.159]],.031,.016)
        m.wall(d,.029*s,.498,.176,.019,.939)
        m.ball(warm,q[0]-.042*s,q[1]+.043,q[2]+.019,.027,.033,.052,5,3)
      }
    }
    if(m.near)ribbon(m,d,[[0,1.108,.139],[.002,.973,.176],[.016,.696,.155]],.035,.066)
  })
}
export default function monumentsOnVracar(m){
  const {pose}=site(m,monuments)
  pose(515.06,1293.9,1.311,()=>karadjordje(m))
  pose(688.45,1240.94,2.924,()=>svetisava(m))
  pose(623.04,1370.89,-1.827,()=>tesla(m))
}

