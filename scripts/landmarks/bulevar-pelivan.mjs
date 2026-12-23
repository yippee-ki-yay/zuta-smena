// Bulevar kralja Aleksandra 20, OSM 192616479. The shop sits under
// the right-hand bay, 5.39 metres from the centre of the elevation.
import {pi,range,tint} from './kit.mjs'
import {sign} from './lettering.mjs'
import {pane,unit,rail,directions,plate,valance,glazingBar,roofBox,rear} from './bulevar-detail.mjs'
const enamel=0x363b45,brass=0xb49157,milk=0xf5efd9,marble=0xd8c4ab
const cream=0xd6d4c6,concrete=0x969078,window=0x597286
const plan=[[7.933,-19.76],[5.044,-19.746],[5.022,-13.234],[-4.945,-13.24],[-4.923,-19.766],[-7.925,-19.771],[-7.922,-18.384],[-7.868,-9.928],[-6.863,-9.921],[-6.869,-8.215],[-7.86,-8.207],[-7.816,0],[7.816,0],[7.846,-8.154],[6.501,-8.149],[6.502,-10.053],[7.904,-10.056]]

// Hand-drawn Пеливан. The cap loop is a long copperplate swash.
// Vary the nib with the direction of travel and join the seven cursive forms.
function inscription(m,x,y,z){
  const strokes=[
    [[.023,.347],[.139,.895,.846,.287,1.22,.618]],
    [[0,.079],[.422,-.171,.206,.448,.464,.484]],
    [[.601,.465],[.515,.145,.548,.02,.714,.045],[.971,.071,1.024,.309,.858,.304],[.677,.302,.672,.009,.873,.022],[1.003,.027,1.042,.106,1.055,.26],[1.064,.301,1.095,.294,1.109,.245],[1.158,.041,1.207,-.029,1.359,.104]],
    [[.983,.283],[1.119,.267,1.151,.273,1.299,.282]],
    [[1.303,.298],[1.261,.004,1.305,-.081,1.492,.106],[1.521,.146,1.523,.201,1.533,.289]],
    [[1.534,.301],[1.498,.041,1.522,-.076,1.713,.099],[1.75,.142,1.752,.232,1.758,.295]],
    [[1.761,.307],[1.727,.1,1.734,-.05,1.901,.082]],
    [[1.878,.302],[2.034,.305,2.206,.577,2.045,.565],[1.916,.562,1.85,.246,1.903,.087],[1.939,-.032,2.107,.01,2.116,.188],[2.128,.356,1.947,.345,1.905,.183]],
    [[2.084,.094],[2.244,-.027,2.282,.033,2.298,.164],[2.323,.354,2.512,.347,2.524,.205],[2.54,.019,2.266,-.103,2.3,.169]],
    [[2.541,.305],[2.479,.017,2.558,-.046,2.712,.08]],
    [[2.736,.304],[2.715,.177,2.711,.094,2.693,.003]],
    [[2.717,.156],[2.797,.158,2.854,.159,2.937,.153]],
    [[2.965,.305],[2.935,.077,2.922,-.038,3.071,.062]],
  ]
  const col=0xefbc71
  for(const [[px,py],...segs] of strokes){
    let a=px,b=py
    for(const [c,d,e,f,g,h] of segs){
      const p=(t,s)=>{
        const v=1-t,w=t*t,u=v*v
        const dx=u*(c-a)+2*t*v*(e-c)+w*(g-e)
        const dy=u*(d-b)+2*t*v*(f-d)+w*(h-f)
        const k=1/(Math.hypot(dx,dy)||1),width=(.012+.029*Math.abs(k*dy))*s*k
        return [x+a*u*v+3*c*u*t+3*e*w*v+g*w*t+width*dy,y+b*u*v+3*d*u*t+3*f*w*v+h*w*t-width*dx,z]
      }
      for(let i=0;i<10;i++)m.face(col,p(i*.1,1),p(i*.1+.1,1),p(i*.1+.1,-1),p(i*.1,-1))
      a=g;b=h
    }
  }
  sign(m,col,'ПОСЛАСТИЧАРНИЦА',x+.41,y-.184,z,.103,.116,0,1.078)
  sign(m,col,'ОД 18 1',x+2.931,y-.189,z,.134,.104,0,1.049)
  const five=[[.039,.126],[-.038,.126],[-.04,.063],[.009,.079],[.042,.054],[.037,.016],[.007,0],[-.031,.003],[-.051,.022]]
  for(let i=1;i<five.length;i++){
    const point=([a,b])=>[x+3.213+a,y-.187+b,z]
    m.rod(col,point(five[i-1]),point(five[i]),.008,4)
  }
  m.wall(col,x+3.454,y-.18,z,.019,.019)
}

function dessert(m){
  const steel=0xb9c4c1
  // Steel serving case with two staggered rows of pans, flavour cards,
  // waffle cones and the stacks of paper cups in the open serving window.
  m.box(0x595d5e,0,.38,-.223,2.109,.85,.72)
  m.box(steel,0,.782,-.223,2.112,.064,.731)
  m.box(steel,0,1.396,-.23,2.116,.053,.716)
  m.reflect(()=>m.wall(0x68909c,0,1.093,-.513,2.108,.586))
  const colors=[0xd79674,0xfedaae,0x9b6554,0xa6be67,0xe88c97,0xeedc7e,0xf0eee7]
  for(let row=0;row<2;row++){
    range(7,-.915,.915,(x,i)=>{
      const y=.82+row*.179,z=-row*.291
      m.box(steel,x,y,z,.298,.052,.27,'bd')
      const c=colors[(i+row*3)%colors.length]
      m.ball(c,x,y+.026,z,.132,.11,.134,7,3)
      m.ball(tint(c,.863),x+.062,y+.034,z+.054,.075,.074,.061,6,3)
      m.wall(milk,x-.046,y+.159,z+.022,.114,.079)
      m.wall(0x73584d,x-.046,y+.164,z+.026,.081,.013)
    })
  }
  for(const s of directions)m.box(steel,s*1.029,1.091,.122,.046,.582,.035)
  for(const y of [.877,1.31])m.wall(0xd9e8e6,0,y,.15,2.078,.011)
  m.wall(0x232628,.893,1.221,.162,.187,.261)
  range(4,1.149,1.296,y=>m.wall(0xbdbcb7,.891,y,.172,.118,.015))
  for(let i=0;i<3;i++){
    const x=-.87+i*.19,h=.334+.089*i
    m.drum(0xe8deca,x,1.417+h/2,-.094,.061,h,8,.082)
    for(let j=0;j<6+i*2;j++)m.drum(0xc1b49d,x,1.461+j*.047,-.094,.085,.021,8)
  }
  for(let i=0;i<3;i++){
    const x=.23+i*.178
    m.drum(0xd3a165,x,1.668,-.208,.021,.53,8,.089)
    for(let j=0;j<6+i;j++)m.drum(0xcd9353,x,1.708+j*.041,-.208,.079,.045,9,.091)
    m.drum(0x70411e,x,1.954+i*.04,-.208,.072,.024,9)
  }
  for(let i=0;i<2;i++){
    m.wall(0x704b33,.918,1.72+i*.207,-.474,.204,.202)
    m.wall(0xf2d4aa,.918,1.72+i*.207,-.465,.144,.131)
  }
}

function shop(m){
  m.box(enamel,0,3.624,.135,4.103,1.162,.485,'b')
  m.box(enamel,0,4.446,.067,4.139,.492,.247,'b')
  valance(m,0,4.308,.381,4.126,1.471,0xf1d9ad,.338)
  m.reflect(()=>m.wall(window,0,1.528,-.652,3.833,3.065))
  if(!m.near)return
  m.lit(()=>inscription(m,-1.531,3.317,.404))
  m.box(enamel,1.551,4.422,.287,.773,.491,.238)
  range(6,4.257,4.581,y=>m.wall(0x7a7d7f,1.543,y,.416,.703,.033))
  for(const s of directions){
    m.box(enamel,s*1.92,1.32,.126,.231,3.498,.401,'b')
    m.box(0x747578,s*1.85,4.214,.426,.149,.366,.339)
    m.ball(enamel,s*1.881,3.023,.336,.084,.088,.087,8,4)
  }
  m.box(enamel,-.52,1.512,.057,.173,3.132,.309,'b')
  glazingBar(m,-1.14,1.502,.033,1.353,3.059,enamel)
  m.box(0xc8c4b1,-.629,1.292,.208,.026,.805,.063)
  m.wall(0x1c5948,-1.578,2.748,.05,.209,.102)
  m.wall(milk,-1.582,2.746,.067,.131,.028)
  m.wall(0x334653,-1.126,1.64,.077,.411,.324)
  sign(m,milk,'12 22',-1.127,1.601,.088,.063,.127,0,1.15)
  for(const s of directions)m.wall(milk,-1.126,1.643+s*.147,.093,.394,.014)
  m.wall(0x804728,-1.255,2.147,.105,.334,.125)
  m.lit(()=>sign(m,0xf5dea2,'ПЕЛИВАН',-1.26,2.123,.127,.041,.121))
  m.wall(0x372621,.642,1.036,-.618,2.288,2.081)
  m.lit(()=>m.wall(0xeaaf65,.701,1.994,-.504,1.428,.035))
  m.box(enamel,.681,2.072,.02,2.383,.072,.096,'b')
  m.reflect(()=>m.wall(0x849ca3,.677,2.349,.025,2.277,.515))
  m.wall(0xece3cc,.657,2.775,.011,2.25,.528)
  m.box(enamel,.68,2.516,.026,2.261,.049,.119,'b')
  m.at(.675,0,.038,0,()=>dessert(m))
  m.box(0xb5ae9e,0,.029,.106,3.783,.066,.396,'b')
}

// The stone-faced shop next door has three tall glazed bays and small
// black caged lanterns. The leftmost door enters the residential floors.
function lobby(m){
  for(const x of [-7.37,-4.494,-2.058,.42,2.927]){
    const y=-.034*x
    m.dressed(()=>m.box(marble,x,1.469,.049,.624,3.821,.453,'b'),3)
    if(!m.near)continue
    if(x===-7.37){plate(m,x,2.473,.305,'20');continue}
    m.box(enamel,x,2.146+y,.296,.151,.185,.098)
    m.rod(enamel,[x,2.154+y,.334],[x,2.331+y,.601],.024,5)
    m.drum(enamel,x,2.236+y,.542,.151,.05,8,.079)
    m.lit(()=>m.drum(0xffe6b3,x,2.116+y,.536,.062,.185,7))
    range(3,x-.067,x+.067,u=>m.rod(enamel,[u,2.211+y,.638],[u,2.008+y,.628],.008,4))
    m.drum(enamel,x,2.016+y,.536,.113,.03,8)
  }
  for(const x of [-3.292,-.824,1.685]){
    pane(m,x,1.745,.027,1.837,2.627,2,0x484744,0x697370,0)
    if(!m.near)continue
    m.lit(()=>m.wall(0xb48c5d,x,2.765,.077,1.689,.044))
    m.wall(0x543d2a,x,.769,.063,1.718,.049)
    for(const s of directions){
      m.drum(0x845640,x+s*.483,.857,.133,.064,.149,6,.087)
      m.ball(m.shade(0x567242,.16),x+s*.483,.992,.124,.104,.116,.088,6,4)
    }
    m.dressed(()=>m.box(marble,x,.037,.01,1.896,.704,.323,'b'),3)
  }
  m.box(0x373738,-5.921,1.416,-.435,2.474,3.835,.432)
  glazingBar(m,-5.908,1.733,-.103,1.623,3.058,0x42443f)
  m.box(0x888478,-5.921,.19,.025,2.437,.183,.648,'b')
  m.box(0x515051,-2.119,3.415,.109,10.51,.454,.472,'b')
  m.box(0x9b917f,-2.119,3.223,.262,10.51,.078,.457,'b')
  if(!m.near)return
  for(const x of [-6.979,-4.872]){
    m.box(brass,x,1.683,.087,.382,.737,.156,'b')
    range(6,1.421,1.947,y=>m.wall(0x2e3030,x,y,.19,.283,.024))
  }
  m.box(0x918779,-2.119,3.677,.184,10.476,.118,.242,'b')
}

function balcony(m,y,index){
  const railColor=0x625d54
  const paler=index%2?tint(cream,.954):cream
  m.box(concrete,0,y,.68,6.137,.205,1.423,'b')
  m.box(tint(paler,.819),0,y+.51,1.177,3.687,.954,.187,'b')
  for(const s of directions){
    pane(m,s*2.425,y+1.434,.025,1.013,2.448,1,0xe6e1d0,0x455961,.22)
    m.box(paler,s*1.788,y+1.718,.621,.184,3.265,1.22,'bd')
    m.box(concrete,s*2.409,y+.584,1.356,1.214,.775,.083,'b')
    m.box(0xedead9,s*2.409,y+.589,1.402,1.115,.711,.079,'b')
    rail(m,s*2.409,y+.112,1.42,1.255,.966,railColor,1.23)
    m.at(s*3.041,y+.112,.74,-s*pi*.5,()=>rail(m,0,0,0,1.303,.966,railColor,.235))
  }
  pane(m,0,y+2.076,1.213,3.407,2.124,index===2?3:4,index===1?0x9f977e:0xe2e2db,index===0?0x526878:window,index===3?.31:.51,index===1)
  if(!m.near)return
  m.box(0xb3af9f,0,y+.118,1.404,6.145,.076,.085,'b')
  for(const s of directions){
    if((index===1&&s===1)||(index===3&&s===-1)){
      m.box(0x744035,s*2.418,y+1.121,1.422,.927,.206,.246,'b')
      range(9,-.4,.4,(q,k)=>{
        m.ball(m.shade(0x4d6e38,.24),s*2.418+q,y+1.213,1.437,.105,.119+.072*m.random(),.14,6,3)
        if(k%2)m.ball(0xbc5049,s*2.418+q,y+1.327,1.506,.053,.051,.06,5,3)
      })
    }
  }
}

export default function pelivan(m){
  m.at(0,0,0,-2.4050686,()=>{
    const recessed=plan.map(([x,z])=>[x,z===0?-.722:z])
    m.plan(cream,recessed,-1.459,22.028,0x8f8c7d)
    m.dressed(()=>m.box(marble,0,4.371,-.311,15.613,1.47,.722,'b'),3)
    m.box(cream,0,13.496,-.352,15.633,17,.733,'b')
    m.box(0xa69b8c,0,4.989,.036,15.652,.143,.227,'b')
    m.box(0xe0d8bd,0,21.934,.079,15.72,.172,.29,'b')
    m.box(0x887f71,0,22.096,.068,15.728,.154,.324,'b')
    for(const x of [-7.607,7.499]){
      m.dressed(()=>m.box(marble,x,1.55,-.269,x<0?.406:.618,5.063,.806,'b'),3)
    }
    lobby(m)
    m.at(5.236,-.168,0,0,()=>shop(m))
    for(const s of directions){
      pane(m,s*4.655,6.156,.039,2.909,1.881,3,0xe6e3d9,window,0,s<0)
      pane(m,s*1.583,6.168,.042,2.418,1.871,2,0xece9df,window)
      unit(m,s*6.963,5.686,.023)
      if(m.near){
        m.rod(0x95948a,[s*7.598,.506,.14],[s*7.596,21.99,.144],.058,6)
        for(let j=0;j<9;j++)m.box(0x938e86,s*7.597,1.917+j*2.327,.149,.147,.065,.144,'b')
      }
    }
    unit(m,1.639,4.629,.103)
    for(let i=0;i<4;i++){
      const y=7.867+3.453*i
      balcony(m,y,i)
      for(const s of directions){
        const w=s>0?2.198:2.156
        const shade=(s===1&&i===1)||(s===-1&&i!==1)
        pane(m,s*5.288,y+1.776,.05,w,1.884,i===3?3:2,0xe9e8de,window,0,shade)
        if(i%2===1||s===-1&&i===2)unit(m,s*3.769,y+1.123,.036)
        if(m.near)m.wall(m.shade(0xbfbcae,.039),s*5.297,y+.787,.048,w+.195,.173)
      }
    }
    m.box(concrete,0,21.738,.694,6.081,.183,1.397,'b')
    m.box(cream,0,21.947,.68,6.161,.237,1.459,'b')
    rear(m,plan,[1,2,3],5,6.213,3.411,window)
    roofBox(m,1.937,22.016,-8.173,5.136,3.977,1.499,0xb1ae9c)
    if(m.near){
      for(const x of [-5.813,-4.726,6.224]){
        m.box(0xb39f88,x,22.723,-5.323,.762,1.416,.846,'d')
        m.box(0x7b7164,x,23.491,-5.323,.907,.183,.961)
      }
    }
  })
}

