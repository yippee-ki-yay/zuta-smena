// The two older BAS canopies and sawtooth coach stands in Blok 42.
// Distinct from the framed terminal still going up along the eastern edge.
import {site,glass,lamp,pole,sides,white,silver,cream,steel,dark,rubber,red,pi} from './jgs-kit.mjs'
import {ink} from './inscriptions.mjs'

const enamel=0xf0f1e9
const liveries=[
  [enamel,0xb73227,0x184696],
  [0xe9c823,0x2b3540,0xdb4c25],
  [0x2b4990,0xede9d8,0x4bb4ce],
  [enamel,0x1f7b67,0x90c647],
  [0xce3427,0xffebab,0x773132],
]
function coach(m,k){
  const [shell,ribbon,piping]=liveries[k%liveries.length]
  if(!m.near){
    m.box(shell,0,1.869,0,2.512,3.496,12.39,'d')
    m.box(0x233642,0,2.583,0,2.561,1.573,12.456,'dt')
    for(const side of sides)m.at(side*1.286,0,0,-side*pi/2,()=>m.wall(ribbon,0,1.567,0,12.391,.417))
    return
  }
  const body=[[-1.214,-6.23],[-1.263,-5.93],[-1.263,5.86],[-1.1,6.22],[-.78,6.31],[.78,6.31],
    [1.1,6.22],[1.263,5.86],[1.263,-5.93],[1.214,-6.23]]
  m.box(0x272a2b,0,.268,.013,2.28,.29,11.86,'d')
  m.plan(shell,body,.339,3.588,enamel)
  m.box(steel,0,3.669,-1.351,2.076,.252,3.81,'d')
  for(const side of sides){
    m.at(side*1.265,0,0,-side*pi/2,()=>{
      m.wall(0x18272e,0,2.581,.024,11.934,1.561)
      m.wall(ribbon,0,1.603,.03,11.935,.388)
      if(!m.near)return
      for(let i=0;i<7;i++){
        const x=(i-3)*1.693
        m.wall(m.shade(0x344952,.193),x,2.59,.056,1.622,1.27)
        m.wall(0x6e8181,x,3.138,.069,1.62,.094)
        m.wall(0x68797e,x-.71,2.633,.084,.108,1.101)
      }
      m.wall(piping,0,1.29,.035,11.935,.124)
      m.wall(steel,0,.43,.029,11.943,.062)
      for(let j=-2;j<=2;j++){
        m.wall(steel,j*1.146,.925,.041,.03,1.133)
        if(j===2)continue
        m.wall(dark,j*1.146+.559,1.193,.055,.187,.047)
      }
      for(const z of [-3.419,3.451]){
        const w=z*side
        m.rod(rubber,[w,.502,-.338],[w,.502,.083],.527,10,.527,true)
        m.rod(silver,[w,.502,.081],[w,.502,.142],.325,9,.302,true)
        m.wall(0xe49925,w-.79,.84,.051,.129,.112)
      }
      if(side<0)m.wall(0x1c2b33,-5.478,1.684,.083,.968,2.613)
    })
  }
  m.wall(0x263741,0,2.372,6.34,2.174,1.945)
  m.at(0,0,-6.277,pi,()=>{
    m.wall(0x314047,0,2.811,.023,2.353,1.151)
    m.wall(ribbon,0,1.612,.039,2.316,.389)
    if(!m.near)return
    for(let i=0;i<6;i++)m.wall(steel,0,.776+.098*i,.043,1.445,.047)
    for(const s of sides)m.wall(red,s*1.03,.942,.064,.201,.897)
    m.wall(white,0,.554,.083,.553,.123)
  })
  if(!m.near)return
  m.wall(dark,0,1.02,6.327,2.096,.418)
  m.wall(white,0,.558,6.347,.538,.122)
  for(const s of sides){
    m.wall(0xc0cbc9,.801*s,1.05,6.359,.49,.225)
    m.box(dark,1.41*s,2.128,6.48,.231,.486,.192)
    m.rod(dark,[1.41*s,2.375,6.47],[1*s,2.909,6.25],.067,5)
  }
  m.wall(0x151d26,0,2.986,6.372,1.637,.312)
  lamp(m,0xffaf48,0,3.012,6.4,.99,.114)
}

function roof(m,s,bev,wide,slots){
  const h=5.69
  const half=wide/2
  // Opaque strips alternate with flush polycarbonate roof lights.
  m.box(0x9caaad,0,h-.155,0,bev,.278,wide)
  for(const side of sides){
    m.box(cream,0,h+.105,side*wide*.276,bev,.218,wide*.423)
    m.box(enamel,0,h-.096,side*half,bev,.527,.224)
    m.box(silver,side*bev/2,h-.115,0,.236,.569,wide)
  }
  glass(m,0x516875,0,h+.109,.114,bev,.206)
  m.box(0x677e84,0,h+.114,0,bev,.113,wide*.119)
  const n=Math.round(bev/8)
  for(let i=0;i<=n;i++){
    const x=(bev-2.69)*(i/n-.5),y=s.atGround(x,0)
    m.box(cream,x,.5*h-.171,0,.381,h+.652,.436,'dt')
    if(!m.near)continue
    for(const v of sides){
      m.rod(silver,[x,3.34,0],[x,5.291,v*(half-1.03)],.136,5)
      if(m.near){
        m.rod(cream,[x,4.25,v*(half-1.22)*.45],[x,5.341,v*(half-1.22)*.45],.062,4)
        m.lit(()=>m.box(0xfff1c6,x,h-.649,v*wide*.216,3.818,.076,.209))
      }
    }
    m.box(white,x,5.281,0,.183,.317,wide,'t')
    if(!m.near)continue
    m.box(steel,x,y+.315,0,.543,.686,.56,'d')
    if(i%2===0){
      m.box(steel,x,y+.423,.872,2.282,.124,.544)
      m.box(steel,x,y+.423,-.872,2.282,.124,.544)
      for(const v of sides)m.box(steel,x+v*.895,y+.065,0,.108,.609,1.821,'dt')
    }
  }
  if(!m.near)return
  for(let j=0;j<slots.length;j++){
    const [x,z,number]=slots[j]
    m.at(x,0,z,z<0?pi:0,()=>{
      m.box(steel,0,5.061,0,.097,.886,.091)
      m.box(0x18386d,0,4.569,0,1.272,.978,.117)
      ink(m,String(number),0,4.55,.085,1,.57,0xe5f3ee)
    })
  }
  // Analogue clock hanging between the long twin departure canopies.
  m.at(18,4.74,half-.064,0,()=>{
    m.rod(steel,[0,0,-.22],[0,0,0],.531,18,.531,true)
    m.rod(enamel,[0,0,.021],[0,0,.07],.431,18,.431,true)
    m.rod(dark,[0,0,.08],[.27,.16,.08],.026,4)
    m.rod(dark,[0,0,.08],[-.183,.145,.08],.031,4)
  })
}
function platform(m,s,length,depth,x,z){
  const steps=Math.ceil(length/(m.near?6:24))
  for(let i=0;i<steps;i++){
    const a=x+length*((i+.5)/steps-.5),b=s.atGround(a,z)
    m.box(0xa7a89e,a,b-.21,z,length/steps,.63,depth,'dlr')
    if(m.near)m.box(0xdbaf4c,a,b+.12,z-depth*.5+.265,length/steps,.042,.192,'dlr')
  }
}

function court(m,s){
  m.at(0,0,0,.57,()=>{
    // A former industrial site was mapped as grass between the stands.
    // Follow the same terrain samples as the tyres and keep a notch for
    // the west access road. The OSM central parking loop remains distinct.
    function plane(l,r,k,f){
      const cell=m.near?8:17
      const nx=Math.ceil((r-l)/cell),nz=Math.ceil((f-k)/cell)
      const sample=(i,j)=>{
        const x=l+(r-l)*i/nx,z=k+(f-k)*j/nz
        return [x,s.atGround(x,z)+.066,z]
      }
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
        const tint=m.shade(j%3===0?0x666766:0x636465,.03)
        m.face(tint,sample(i,j+1),sample(i+1,j+1),sample(i+1,j),sample(i,j))
      }
    }
    plane(-77,90,-96,-61)
    plane(-46,90,-61,-55.5)
    plane(-77,90,-55.5,89)
    const stripe=(x,z,u,v,color=white,w=.139)=>{
      const len=Math.hypot(u-x,v-z)
      const a=(v-z)*w/(2*len),b=(x-u)*w/(2*len)
      const A=s.atGround(x,z)+.094,B=s.atGround(u,v)+.094
      m.face(color,[x-a,A,z-b],[u-a,B,v-b],[u+a,B,v+b],[x+a,A,z+b])
    }
    const yellow=0xe1b33f
    // OSM 1222492178–1222492191 and 1225784214–1225784220.
    for(let j=0;j<=10;j++){
      stripe(-42.16+j*5.691,7.57,-33.47+j*5.691,-2.12)
      stripe(-34+j*5.809,23.074,-25.24+j*5.809,13.38)
    }
    for(let j=0;j<4;j++){
      for(const [x,z] of [[-34+j*15,-2.16],[-35+j*15,23.13]]){
        stripe(x,z,x+14.9,z,yellow,.21)
      }
    }
    for(const [x,z,k] of [[-33,2.8,3],[-10,2.8,4],[7.35,2.8,0],[-18,18.26,0],[-12.21,18.26,1],[17,18.26,2]]){
      m.at(x,s.atGround(x,z)+.029,z,k%2===0?.745:.745+pi,()=>coach(m,k))
    }
    for(const [x,z] of [[-54.4,-17.72],[37.14,-17.72],[-54.4,36.1],[37.14,36.1]]){
      const y=s.atGround(x,z)
      m.box(0xc6baa0,x,y+.287,z,1.74,.753,1.48,'d')
      if(!m.near){
        m.box(steel,x,y+5.778,z,.228,11.847,.23,'d')
        m.box(steel,x,y+11.665,z,6.647,.414,.422)
        continue
      }
      pole(m,x,z,y,11.7)
      m.box(steel,x,y+11.667,z,6.671,.174,.213)
      for(const d of sides){
        m.box(steel,x+2.97*d,y+11.777,z,.859,.534,.773)
        m.lit(()=>m.box(0xffe8c2,x+2.97*d,y+11.485,z,.782,.082,.649))
      }
    }
    if(!m.near)return
    for(let j=0;j<15;j++)stripe(-33.2+j*5.877,80.27,-41.55+j*5.877,71.478,yellow)
    for(let j=0;j<25;j++)stripe(-63.68+j*5.863,-73.41,-55.1+j*5.863,-63.96,yellow)
    for(const d of sides){
      const z=d===1?52:-38
      for(let j=-7;j<8;j++){
        const x=7.784*j
        stripe(x,z,x+3.69,z,cream,.175)
      }
      for(const x of [-43.5,20.3]){
        stripe(x,z-4.86,x+d*5.63,z-4.86,white,.371)
        stripe(x+d*5.63,z-4.86,x+d*3.19,z-3.49,white,.32)
        stripe(x+d*5.63,z-4.86,x+d*3.19,z-6.23,white,.32)
      }
      for(let k=0;k<16;k++){
        const v=k*6.24-43
        stripe(52*d,v,52*d,v+2.52,cream,.122)
      }
    }
    // White kerb blocks mark the turning radius, with small breaks at
    // the corners for drainage. Keep the central lane clear.
    for(const side of sides){
      for(let j=0;j<11;j++){
        const x=-47.53+j*7.69,z=side===1?42.66:-21.54
        stripe(x,z,x+7.27,z,yellow,.324)
      }
      for(const x of [-56,40])for(let j=-3;j<=3;j++)stripe(x,10+j*.784,x+6.76,10+j*.784,cream,.348)
    }
  })
}

export default function peroni(m){
  const s=site(m,-3596,456)
  court(m,s)
  s.put(-3626.901,532.163,.57,()=>{
    const slots=Array.from({length:14},(_,i)=>[-45.174+i*5.87,-4.92,1+i])
    roof(m,s,114.25,12.7,slots)
    platform(m,s,113.26,6.61,0,2.713)
    for(const [i,color] of [[1,0],[4,2],[5,1],[10,0],[12,3]]){
      const x=slots[i][0]-3.22,z=-7.484
      m.at(x,s.atGround(x,z),z,-.727,()=>coach(m,color))
    }
  })
  s.put(-3549.233,389.061,.5675,()=>{
    const slots=Array.from({length:24},(_,i)=>[-66.894+i*5.861,7.894,30+i])
    roof(m,s,154.5,18.18,slots)
    platform(m,s,153.56,13.74,0,-1.284)
    for(const [i,color] of [[2,3],[4,0],[8,2],[11,1],[12,0],[18,4],[22,2]]){
      const x=slots[i][0]-3.036,z=13.667
      m.at(x,s.atGround(x,z),z,-pi+.726,()=>coach(m,color))
    }
  })
  s.put(-3493,517,Math.atan2(-159.4,101),()=>{
    for(const [x,k] of [[-72,0],[-59,4],[-37,1],[-22,0],[4,2],[26,3],[37,0],[61,4]]){
      m.at(x,s.atGround(x,-44.766),-44.766,.695,()=>coach(m,k))
    }
  })
}
