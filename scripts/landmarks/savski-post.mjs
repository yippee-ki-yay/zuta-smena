import {pi,tau,sin,cos,range} from './kit.mjs'
import {siteFrame,sides,rear} from './savski-common.mjs'

// Savska 2, former Beograd 6 post office. An interpretation of the
// Korunović facade planned for the new theatre and museum building.
const outline=[[-421.41,334.15],[-405.7,343.12],[-371.81,284.2],[-409.53,262.64],[-419.88,280.63],[-397.86,293.21]]
const plinth=0x6c6056,basalt=0x473e39,bronze=0x322925,oak=0x48372d,sash=0x352b28,glass=0x364654
const wall=0xe8d9cd,cream=0xffefdc,trim=0xecdaca,clay=0xc1a996,shade=0xb09480,roof=0x978477,gold=0xe5ba75
const edge=(m,x,y,z,w,h=.208,d=.476,c=trim)=>m.box(c,x,y,z+d*.379,w,h,d,'b')
function cornice(m,x,y,z,w,d=.646){
  edge(m,x,y,z,w,.238,d,cream)
  if(!m.near)return
  edge(m,x,y-.244,z,w-.291,.264,d*.609,clay)
  edge(m,x,y-.415,z,w-.372,.093,d*.777)
  edge(m,x,y+.143,z,w+.088,.064,d+.079,roof)
}
function pane(m,x,b,z,w,h,cap=0){
  const g=m.shade(glass,.113)
  m.reflect(()=>{
    if(cap&&m.near)m.archFill(g,x,b+h-cap,z+.04,w*.5,cap,8,h-cap)
    else m.wall(g,x,b+h*.5,z+.04,w,h)
  })
  if(!m.near)return
  const y=b+h-cap
  for(const s of sides)m.wall(sash,x+s*(w*.5-.031),b+(h-cap)*.5,z+.072,.081,h-cap)
  if(cap)m.arch(sash,x,y,z+.092,w*.5-.079,cap-.072,.094,0,8)
  m.wall(sash,x,b+h*.488,z+.077,.069,h*.976)
  m.wall(sash,x,b+h*.675,z+.084,w,.087)
  m.wall(sash,x,b+.045,z+.084,w,.091)
  if(!cap)m.wall(sash,x,y-.036,z+.071,w,.074)
}
// Arcades of three, four or five narrow arched lights. The heavier outer
// stone arch springs from a single corbel at either end of each group.
function cluster(m,x,b,z,n,d,h,rich=false){
  const w=n*d,cap=d*.409,r=d*.635
  if(m.near){
    for(let i=0;i<n;i++){
      const a=x+(i-(n-1)*.5)*d
      m.archFill(clay,a,b+h-cap+.108,z+.039,r,r,8)
      m.arch(trim,a,b+h-cap+.108,z+.258,r,r,.078,.221,8)
    }
    edge(m,x,b-.128,z,w+.754,.219,.446)
    for(const s of sides)edge(m,x+s*(w*.5+.192),b+h-cap,z,.477,.152,.332,cream)
  }
  range(n,x-(w-d)*.5,x+(w-d)*.5,u=>pane(m,u,b,z+.055,d*.721,h,cap))
  if(!rich||!m.near)return
  for(let j=1;j<n;j++){
    const u=x+d*(j-n*.5)
    m.box(cream,u,b+(h-cap)*.5,z+.119,d*.179,h-cap,.276,'btd')
    edge(m,u,b+h-cap,z,d*.298,.13,.346)
  }
}
function wheel(m,x,y,z,r){
  const disk=(c,a,d,n=24)=>m.rod(c,[x,y,z-.061],[x,y,z+d],a,n,a,true)
  disk(clay,1.458*r,.146,m.near?28:12)
  disk(bronze,r,.215,m.near?28:12)
  if(!m.near)return
  m.arch(trim,x,y,z+.263,1.116*r,1.116*r,.241*r,.227,31,0,0,tau)
  m.arch(gold,x,y,z+.281,.911*r,.911*r,.076,.086,26,0,0,tau)
  const a=.785*r
  for(let i=0;i<8;i++){
    const t=i*tau/8
    m.arch(gold,x+.567*a*cos(t),y+.567*a*sin(t),z+.297,.441*a,.441*a,.057,.039,13,0,0,tau)
  }
  for(const s of sides){
    m.rod(gold,[x+s*.406*r,y-.461*r,z+.313],[x+s*.406*r,y+.443*r,z+.313],.048,5)
    m.rod(gold,[x+s*.406*r,y+.461*r,z+.313],[x,y,z+.313],.05,5)
  }
  disk(gold,.114*r,.356,8)
}
function portal(m,x,z,b){
  // Carved black stone doubled arches above the doors and glazed fanlight.
  const shoulder=8.811,r=2.177
  m.box(plinth,x,(shoulder-1.105)*.5,z+.255,6.154,shoulder+1.105,.616,'b')
  m.archFill(plinth,x,shoulder-.023,z+.555,3.077,.785,14)
  m.archFill(bronze,x,5.893,z+.591,r,r,m.near?14:7,6.772)
  if(!m.near)return
  m.arch(basalt,x,5.902,z+.708,r,r,.094,.118,18,5.977-b)
  m.arch(cream,x,shoulder,z+.714,3.086,.779,.214,.215,17)
  for(let j=0;j<9;j++){
    const a=(j-4)*.322,u=x+sin(a)*2.629,y=5.96+cos(a)*2.614
    m.rod(0x261f1d,[u,y,z+.552],[u,y,z+.579],.251,10,.26,true)
    m.arch(clay,u,y,z+.649,.259,.259,.054,.119,10,0,0,tau)
  }
  for(let j=-1;j<=1;j++)pane(m,x+1.136*j,5.674,z+.602,.991,j===0?2.028:1.634,.792)
  edge(m,x,5.501,z+.583,4.471,.213,.303,plinth)
  m.archFill(oak,x,3.352,z+.661,1.45,1.629,15,3.462-b)
  m.arch(0x271f19,x,3.347,z+.794,1.447,1.612,.125,.129,16,3.434-b)
  m.wall(bronze,x,1.733+b*.5,z+.699,.079,3.377-b)
  for(const s of sides){
    const u=x+s*.697
    for(let j=0;j<3;j++){
      const h=(3.183-b)/3
      m.wall(bronze,u,b+.097+h*(j+.5),z+.711,1.083,h-.134)
      m.wall(0x534236,u,b+.097+h*(j+.5),z+.737,.944,h-.293)
    }
    m.box(gold,x+s*.172,b+1.463,z+.853,.067,.522,.092)
    m.box(0x6d5e52,x+s*1.889,2.011,z+.621,.311,1.019,.194,'b')
    m.lit(()=>m.wall(0xf5ddac,x+s*1.889,2.111,z+.743,.234,.671))
  }
  m.arch(bronze,x,3.346,z+.756,1.279,1.412,.114,.091,14)
  for(let j=1;j<6;j++){
    const a=pi*j/6
    m.rod(bronze,[x,3.362,z+.784],[x+cos(a)*1.277,3.362+sin(a)*1.408,z+.784],.041,4)
  }
  for(let j=0;j<3;j++)edge(m,x,b+.242-.154*j,z+.592,4.612,.197,.623+j*.45,clay)
}
function middle(m,x,z,base,door=false){
  // Tripartite, arched centre bays below the principal cornice.
  if(door)portal(m,x,z,base)
  else pane(m,x,1.768,z,1.635,2.764,.777)
  for(let i=0;i<3;i++){
    const u=x+(i-1)*1.456
    if(!door)pane(m,u,6.089,z,.978,2.136)
    pane(m,u,9.849,z,.978,2.183)
    pane(m,u,13.931,z,.978,i===1?2.216:1.829,i===1?.392:.626)
    if(m.near&&i!==1){
      const s=i-1
      m.tri(trim,[u-s*.547,15.619,z+.179],[u+s*.548,15.275,z+.179],[u+s*.548,16.123,z+.179])
      m.tri(trim,[u-s*.547,15.619,z+.179],[u+s*.548,16.123,z+.179],[u+s*.548,15.275,z+.179])
    }
  }
  if(!m.near)return
  m.arch(clay,x,13.949,z+.258,2.177,2.263,.207,.26,14)
  m.arch(trim,x,13.949,z+.378,2.381,2.472,.155,.383,14)
  edge(m,x,13.841,z,4.724,.172,.514)
  edge(m,x,12.422,z,4.664,.224,.418)
  if(!door){
    edge(m,x,8.672,z,4.761,.228,.508)
    edge(m,x,5.714,z,4.78,.295,.488)
  }
}

function wing(m,x,z,w){
  // Four bays wrap each corner at the front.
  m.box(wall,x,16.574,z*.5,w,20.118,z,'b')
  m.box(plinth,x,2.175,(z+.077)*.5,w+.021,6.209,z+.077,'b')
  const d=(w-1.784)*.25
  range(4,x-1.5*d,x+1.5*d,u=>{
    for(const [b,h] of [[2.031,2.14],[6.061,2.217],[9.902,2.233],[13.911,2.095]])pane(m,u,b,z+.101,.975,h,b>13?.502:0)
  })
  for(const b of [18.619,23.477])cluster(m,x,b,z,4,d,2.154)
  cornice(m,x,17.213,z,w+.491,.794)
  cornice(m,x,26.518,z,w+.577,.741)
  m.box(wall,x,27.308,z*.428-1.217,w,1.441,z*.927+2.17,'b')
  for(const s of sides)m.box(wall,x+s*(w*.5-.784),28.239,z*.381-1.114,1.345,2.472,z*.875+2.07)
  if(!m.near)return
  for(const b of [5.376,8.796,12.448,22.27])edge(m,x,b,z,w-.823,.168,.364)
  range(14,x-.382*w,x+.382*w,u=>{
    m.archFill(clay,u,27.346,z-.103,.168,.259,6,.403)
    m.arch(trim,u,27.348,z+.002,.174,.277,.087,.097,6,.418)
  })
}
function turret(m,x,z){
  m.box(wall,x,16.972,z*.5,2.921,23.999,z,'b')
  m.box(plinth,x,2.139,(z+.088)*.5,2.927,6.206,z+.088,'b')
  m.gable(wall,x,28.906,z,2.93,2.395,z+.085)
  m.archFill(clay,x,17.873,z+.079,1.284,1.485,m.near?13:6)
  m.wall(shade,x,10.202,z+.057,.342,12.4)
  m.arch(trim,x,17.877,z+.253,1.275,1.502,.181,.225,m.near?12:6)
  for(let j=0;j<2;j++){
    const y=24.48+j*3.472
    m.archFill(plinth,x,y,z+.048,.448,.614,m.near?9:5,.717)
    if(!m.near)continue
    m.arch(cream,x,y,z+.264,.456,.628,.226,.268,10,.718)
    m.arch(clay,x,y,z+.217,.701,.867,.133,.229,10,.735)
    m.wall(roof,x,y-.137,z+.087,.092,1.095)
  }
  if(!m.near)return
  m.arch(clay,x,17.879,z+.216,1.181,1.37,.111,.213,17,11.811)
  edge(m,x,19.886,z,3.111,.319,.603)
  m.arch(wall,x,20.433,z+.315,1.412,1.547,.246,.414,15)
  m.arch(clay,x,20.433,z+.269,1.232,1.326,.177,.306,15)
  m.arch(trim,x,20.414,z+.338,.817,.868,.252,.337,14)
  m.arch(clay,x,20.403,z+.314,.436,.446,.138,.302,16,0,0,tau)
  edge(m,x,22.359,z,2.739,.218,.475)
  edge(m,x,26.286,z,2.781,.105,.228)
}
function crest(m,z){
  // Undulating coronet below the rose and central foliate crest.
  for(const y of [23.419,27.384]){
    let p
    for(let j=-10;j<=10;j++){
      const a=j/10,q=[a*4.055,y+1.289*(.5+.5*cos(pi*a)),z+.442]
      if(p){
        m.rod(roof,p,q,.107,4)
        m.rod(cream,[p[0],p[1]-.233,p[2]],[q[0],q[1]-.233,q[2]],.154,5)
      }
      p=q
    }
  }
  const cy=26.606
  m.arch(clay,0,cy,z+.274,.585,.792,.154,.213,20,0,0,tau)
  for(const s of sides){
    for(let i=0;i<4;i++){
      const a=.468*i-.124
      m.arch(clay,s*(1.107+.298*i),cy+.361-.737*i/4,z+.328,.354,.321,.088,.206,9,0,0,tau)
      m.rod(trim,[s*.596,cy-.633,z+.227],[s*(1.201+.619*i),cy+.739-.468*sin(a),z+.358],.128,4,.068)
    }
  }
}
function crown(m,x,z,d,front){
  if(front){
    m.box(wall,x,28.414,z-d*.5-.034,21.156,13.099,d,'bd')
    for(const s of sides){
      const u=x+6.403*s
      m.box(wall,x+s*10.014,34.466,z-d*.5,2.223,3.672,d)
      m.box(wall,x+s*2.839,35.314,z-d*.5,1.921,4.995,d)
      cluster(m,u,28.502,z,5,1.057,2.076,true)
      cornice(m,u,32.909,z,8.998,.603)
      if(m.near)for(let j=0;j<3;j++){
        const X=x+s*(4.768+j*1.536)
        m.arch(clay,X,33.918,z+.109,.44,.445,.12,.135,12,0,0,tau)
        m.arch(cream,X,33.918,z+.191,.565,.574,.11,.217,13,0,0,tau)
        m.rod(plinth,[X,33.918,z],[X,33.918,z+.121],.172,8,.172,true)
      }
    }
    const y=32.692
    m.archFill(wall,x,y,z+.149,3.94,4.171,15,4.391)
    m.arch(cream,x,y,z+.564,3.884,4.173,.349,.436,18)
    m.arch(clay,x,y,z+.414,3.685,3.932,.198,.295,18)
    wheel(m,x,y,z+.148,1.784)
    if(m.near)crest(m,z)
    return
  }
  m.box(wall,x,30.647,z-d*.5,5.572,7.739,d)
  m.gable(wall,x,34.474,z,5.574,1.862,d,roof)
  wheel(m,x,32.228,z,1.591)
  for(const s of sides)m.at(x+s*2.785,0,z-d*.5,-pi*.5*s,()=>wheel(m,0,32.228,0,1.518))
}
function square(m,w,h){
  const z=1.395
  for(const s of sides){
    wing(m,s*(w*.5-4.132),.611,8.291)
    turret(m,s*11.906,2.141)
  }
  m.box(wall,0,16.63,z*.5,20.968,22.925,z,'b')
  m.box(plinth,0,1.855,z*.5+.049,20.968,6.67,z+.098,'b')
  for(const a of [-6.547,0,6.547]){
    middle(m,a,z+.104,h(a),a!==0)
    cluster(m,a,18.719,z,3,1.511,2.134,true)
    cluster(m,a,23.899,z,3,1.511,2.123,true)
    if(m.near){
      m.arch(cream,a,19.778,z+.495,2.168,1.849,.363,.502,14,.937)
      m.arch(clay,a,19.762,z+.251,2.048,1.721,.127,.261,14,.953)
      for(const s of sides){
        m.box(cream,a+s*2.196,17.602,z+.413,.372,.918,.887)
        m.rod(cream,[a+s*2.188,17.411,z+.711],[a+s*2.188,16.727,z+.292],.213,5,.158)
      }
    }
  }
  cornice(m,0,18.216,z,20.963,1.143)
  for(const s of sides)cornice(m,s*6.467,23.318,z,7.766,.703)
  crown(m,0,z,9.838,true)
}
function avenueTower(m,x,h,z=1.639){
  m.box(wall,x,17.402,z*.5,6.693,24.416,z,'b')
  m.box(plinth,x,1.873,z*.5+.037,6.698,6.747,z+.074,'b')
  portal(m,x,z+.117,h(x))
  for(let j=0;j<3;j++){
    pane(m,x+(j-1)*1.362,10.37,z,.899,j===1?4.671:4.302,.465)
    pane(m,x+(j-1)*1.362,18.65,z,.899,j===1?2.501:2.309,.465)
    pane(m,x+(j-1)*1.362,24.522,z,.899,j===1?3.183:2.91,.462)
  }
  for(const [y,r,b] of [[13.936,2.25,9.766],[19.726,2.285,18.246],[25.714,2.388,24.039]]){
    m.arch(trim,x,y,z+.318,r,r,.324,.377,m.near?16:7,y-b)
    if(!m.near)continue
    m.arch(clay,x,y,z+.268,r-.124,r-.124,.123,.282,14,y-b)
    m.arch(cream,x,y,z+.578,r+.326,r+.326,.204,.589,16)
    edge(m,x,b,z,5.337,.296,.715)
  }
  crown(m,x,z,6.261,false)
}
function avenue(m,w,h){
  const x=w*.5-12.393,z=.637,wings=w*.5-x-3.388
  for(const s of sides){
    wing(m,s*(w*.5-wings*.5),.419,wings)
    avenueTower(m,x*s,h)
  }
  const span=2*(x-3.361)
  m.box(wall,0,16.844,z/2,span,22.359,z,'b')
  for(const j of [-2,-1,0,1,2]){
    const a=j*span/5
    middle(m,a,z,h(a))
    cluster(m,a,18.639,z,3,1.519,2.238,true)
    cluster(m,a,23.519,z,3,1.519,2.236)
    if(!m.near)continue
    m.arch(clay,a,14.053,z+.518,2.705,2.731,.352,.637,16,8.864)
    m.arch(trim,a,14.053,z+.728,3.071,3.073,.227,.774,16,8.878)
    edge(m,a,5.416,z,6.314,.299,.711,plinth)
  }
  cornice(m,0,17.791,z,span+.287,1.358)
  cornice(m,0,22.681,z,span+.331,.634)
  cornice(m,0,26.876,z,span+.386,.713)
  if(m.near)range(18,-span*.475,span*.475,u=>edge(m,u,27.603,z,.326,.854,.181))
}
export default function post(m){
  const {pts,face}=siteFrame(m,[-390.67,273.42],outline)
  m.plan(plinth,pts,-1.386,5.539)
  m.plan(wall,pts,5.537,27.174,roof)
  face(2,(w,h)=>square(m,w,h))
  face(1,(w,h)=>avenue(m,w,h))
  rear(m,face,[0,3,4,5],6,4.194,3.164)
  for(const i of [0,3,4,5])face(i,w=>{
    for(const y of [5.58,17.373,26.993])cornice(m,0,y,0,w+.132,.513)
  })
}

