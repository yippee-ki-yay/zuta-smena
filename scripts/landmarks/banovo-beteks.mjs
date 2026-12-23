import {parcel,ribbon,entrance,word,line,lightbox} from './banovo-kit.mjs'

const outline=[[-3373.87,3061.6],[-3353.82,3100.22],[-3351.99,3099.27],[-3351.5,3100.22],
  [-3331.72,3090.01],[-3332.51,3088.51],[-3330.53,3087.49],[-3346.76,3056.22],
  [-3347.94,3053.94],[-3349.19,3054.59],[-3351.53,3050.07]]
const graphite=0x43464a,shadow=0x222225,white=0xf4f2e6

// The long horizontal stroke on the initial Б doubles as a roof over the
// other connected forms. The abbreviated mark repeats on the short return.
function beteks(m,x,y,z,em,mono=false){
  const path=(pts,w=.105)=>line(m,white,pts,x,y,z,em,w)
  path([[.26,-.13],[.106,-.073],[.024,.079],[.047,.272],[.196,.423],[.45,.482],
    [.621,.40],[.634,.261],[.505,.073],[.305,.024],[.227,.073],[.324,.57],[.59,.939]])
  path([[.165,.895],[.241,.954],[.534,.962],[.942,.87],[mono?1.08:1.428,.863]])
  if(mono)return
  const e=(u)=>path([[u-.052,.124],[u+.234,.254],[u+.442,.436],[u+.464,.566],[u+.36,.61],
    [u+.148,.514],[u+.029,.292],[u+.038,.113],[u+.16,.025],[u+.398,.077],[u+.639,.277]])
  e(.66)
  path([[1.254,.052],[1.44,.596],[1.42,.391],[1.64,.56],[1.799,.559],[1.739,.205],
    [1.963,.508],[2.136,.575],[2.177,.491],[2.04,.089],[2.13,.044],[2.396,.29]])
  e(2.269)
  path([[2.88,.031],[3.086,.602]])
  path([[3.033,.263],[3.435,.582],[3.531,.592]])
  path([[3.043,.299],[3.182,.278],[3.283,.058],[3.414,.035],[3.674,.212]])
  path([[4.065,.492],[4.075,.565],[3.955,.62],[3.773,.536],[3.612,.36],[3.55,.153],
    [3.62,.054],[3.798,.036],[4.092,.183]])
}

export default function build(m){
  parcel(m,-3352,3075,outline[3],outline[4],(map,grade)=>{
    const footprint=outline.map(map)
    m.plan(0x403b37,footprint,-2.3,3.48,shadow)
    m.dressed(()=>m.plan(0xd2c6b6,footprint,3.47,16.76,0x6a6a64),6)
    m.plan(graphite,footprint,16.75,17.04,0x83817e)
    // Raised dark corner volume floats above the continuous ground-floor glass.
    m.box(graphite,20.34,10.29,-2.413,9.43,13.73,6.03)
    m.box(shadow,20.34,17.13,-2.413,9.54,.167,6.18)
    m.box(0x363535,-1.95,10.17,-1.161,.664,13.746,.51)
    m.box(graphite,-.08,10.17,-.057,.412,13.746,.362)
    m.box(graphite,15.505,10.19,.059,.294,13.78,.34)
    m.box(shadow,7.755,3.48,.052,15.64,.22,.269)
    m.box(shadow,7.755,16.924,.041,15.64,.244,.183)
    m.box(0x867f78,4.53,17.94,-32.18,9.86,1.827,11.62,'d')
    m.box(graphite,4.53,18.95,-32.18,10.03,.259,11.79,'d')
    const corner=(u,w)=>{
      ribbon(m,0x4a5760,u,12.294,.674,w,3.721,Math.round(w/1.52),0x292a2b,.43)
      if(!m.near)return
      // Narrow panel joints have a second run around the corner.
      for(let i=1;i<=14;i++){
        const h=3.443+i*.937
        if(h>10.36&&h<14.22)continue
        m.wall(0x292d31,u,h,.625,w,.022)
      }
      for(let i=-1;i<=1;i++)m.wall(0x343639,u+i*w*.321,6.905,.622,.022,6.92)
    }
    corner(20.34,9.407)
    m.lit(()=>{
      beteks(m,17.024,15.222,.736,1.552)
      if(!m.near)return
      word(m,white,'SHOPPING CENTER',20.135,14.631,.722,.322,.122,1.206)
      word(m,white,'NUMANOVIĆ',20.281,12.68,.822,.614,.104,1.164)
      word(m,white,'FABRIKA NAMEŠTAJA',20.281,12.136,.819,.237,.115,1.18)
    })
    m.at(25.055,0,.602,-Math.PI/2,()=>{
      m.at(0,0,-.602,0,()=>corner(3.015,6.01))
      m.lit(()=>beteks(m,1.935,14.776,.121,1.986,true))
    })

    ribbon(m,0x36484a,11.11,1.48,.098,22.18,2.887,15,0x292825,.848)
    lightbox(m,3.35,3.018,.219,6.69,.765,0x20202b,'NLB BANKA',white,.411)
    lightbox(m,10.33,3.018,.219,7.23,.765,0x292223,'NUMANOVIĆ',white,.39)
    lightbox(m,15.699,3.018,.219,3.46,.765,0x362b27,'FRATELLI',0xebe0b2,.354)
    lightbox(m,19.838,3.018,.219,4.801,.765,0x862030,'PROCREDIT',white,.414)
    if(m.near){
      for(const x of [2.52,10.33,15.54,20.43])entrance(m,x,.04,.248,1.934,2.48,0x8d928e)
      for(const x of [6.66,13.972,17.42])m.box(0x716a62,x,1.31,.135,.165,2.621,.294,'bd')
      m.lit(()=>m.wall(0xe0c195,11.11,2.59,.326,21.93,.045))
      // Cash machine and promotional glazing for the two banks.
      m.box(0x544d82,5.231,1.17,.186,1.128,2.318,.378,'bd')
      m.box(0x94959c,5.231,1.27,.422,.781,1.217,.163,'b')
      m.lit(()=>m.wall(0x73bbc6,5.231,1.428,.527,.622,.411))
      m.wall(shadow,5.231,1.071,.527,.628,.076)
      for(const x of [1.012,3.972,18.134,21.817]){
        m.wall(x<8?0x66518b:0xb62b43,x,1.261,.218,.56,1.224)
        m.lit(()=>m.wall(0xf1eddc,x,1.541,.227,.336,.084))
      }
      for(let i=0;i<5;i++){
        // Split AC units facing the alley.
        const z=-11.3-3.27*i
        m.box(0xb9b4a6,6.23,17.636,z,1.802,1.382,1.402,'d')
        m.box(0x4f5055,6.23,18.334,z,1.503,.075,1.112,'d')
      }
    }
    // Return along Kirovljeva. The yellow downward arrow above the
    // display windows and the second black stairwell are visible from the tram.
    m.at(24.47,0,-1.69,-Math.PI/2,()=>{
      ribbon(m,0x3f504c,18.76,1.312,.09,37.46,3.709,23,shadow,.729)
      m.box(shadow,19.003,3.368,.073,38.01,.278,.268,'b')
      m.box(graphite,32.121,10.152,.302,5.841,13.681,1.14,'b')
      ribbon(m,0x4b5a62,32.12,10.068,.906,4.92,12.833,4,shadow,.413)
      m.box(0x292721,22.422,10.119,.133,7.11,12.18,.462,'b')
      m.wall(0xac8a48,22.422,6.181,.392,6.721,4.097)
      m.wall(0x332829,22.422,7.687,.413,.913,1.182)
      m.tri(0x332829,[20.74,7.311,.423],[22.422,4.91,.423],[24.1,7.311,.423])
      if(!m.near)return
      m.box(graphite,10.584,16.901,.04,21.192,.24,.162,'b')
      m.box(graphite,37.53,10.234,.036,.44,13.757,.325,'b')
      m.lit(()=>{
        word(m,0xe5b95b,'MILANO',22.422,13.787,.472,.796)
        word(m,0xf6ead1,'ROBNA KUĆA',22.422,12.973,.477,.399)
      })
      for(const x of [7.597,17.424,22.43,32.111]){
        const y=grade(24.51,-1.69-x)
        entrance(m,x,y,.211,2.6,2.55)
        m.box(graphite,x,y+2.693,.68,3.96,.197,1.408,'b')
        m.lit(()=>m.wall(0xe4cf9f,x,y+2.62,1.401,3.743,.047))
      }
      lightbox(m,17.424,3.086,.285,5.65,.813,0x4f3634,'MILKY',0xd8afaa)
      for(const x of [4.74,9.657,13.492,20.185,26.134,29.413,35.024])
        m.box(0x504947,x,1.352,.135,.218,3.992,.26,'bd')
    })
    // Back service doors and mechanical louvers.
    if(m.near)m.at(-2.063,0,-1.18,Math.PI/2,()=>{
      for(let i=0;i<4;i++) {
        const x=-9.1-i*8.7
        m.box(0x635e58,x,1.158,.136,5.78,4.53,.217,'bd')
        for(let j=0;j<9;j++)m.wall(0x34353a,x,-.221+j*.356,.272,5.601,.034)
      }
    })
  })
}
