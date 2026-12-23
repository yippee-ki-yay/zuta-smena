// The three open-air pools are separate OSM rings. Preserve the hexagonal
// paddling pool and the bent outline of the leisure basin in both LODs.
import { ShapeUtils,Vector2 } from 'three'
import { pi,sin,cos,range } from './kit.mjs'
import { edge,glass,doors,steps,plate } from './istok-kit.mjs'
import { sign } from './lettering.mjs'

const site=[-563,-2221],deck=.976,water=.822
const pool=[[6.2,26.5],[7,52.6],[58.4,51],[57.6,25]]
const lagoon=[[-38.5,5],[-34.2,12.7],[-19.2,12.4],[-12.5,24.3],[-4.5,24],[3.1,11.2],
  [17.4,10.8],[20.7,3.5],[13,-8.5],[5.6,-8.7],[2.7,-2.3],[-19.1,-1.6],[-23.7,-6.7],[-31.5,-6.9]]
const kids=[[-49.1,-26.2],[-45.6,-20.6],[-39,-20.7],[-35.9,-26.5],[-39.4,-32.1],[-45.9,-31.9]]
// Pull the south fence 2.2 m off the car park's full-width service lane.
const area=[[-71,-13.8],[-59.2,4.3],[-67.1,17.4],[-39.3,17.6],[-29.1,34.6],
  [-26.5,38.9],[-23.1,38.9],[-21.7,72.3],[58.6,67.4],[78.5,36.6],[64.4,14.4],
  [41.5,15.3],[17.5,-23.9],[10.4,-23.8],[-27.2,-22.8],[-22.7,-30.9],[-30.8,-45.7],
  [-38.9,-45.8],[-43.9,-39.6],[-55,-39.2]].reverse()
const pavilion=[[-27.2,-22.8],[-9.2,-55.3],[10.4,-23.8]]
const blue=0x24568c,deep=0x184f68,silver=0xc4cdcb,white=0xe4e4dc,shade=0x92928c

function basin(m,p,c) {
  // The runtime material recognises horizontal kind-1 faces. Only the
  // water is reflective here, leaving the dry pool lip as normal concrete.
  const points=p.map(([x,z])=>new Vector2(x,z))
  const q=i=>[p[i][0],water,p[i][1]]
  glass(m,()=>{
    for(const [a,b,d] of ShapeUtils.triangulateShape(points,[]))m.tri(c,q(a),q(d),q(b))
  })
  if(!m.near)return
  p.forEach((_,i)=>edge(m,p,i,w=>{
    m.box(white,0,deck+.018,.011,w+.125,.115,.31,'db')
    m.box(0x4e8795,0,water+.049,.038,w,.121,.214,'db')
    m.box(0x81847d,0,deck+.013,-.266,w,.057,.121,'d')
  }))
}

function ladder(m,x,z,yaw) {
  m.at(x,deck,z,yaw,()=>{
    for(const s of [-1,1]){
      const p=i=>[s*.342,.262+.376*sin(i*pi/7),.376*cos(i*pi/7)]
      m.rod(silver,[s*.342,-.26,.376],p(0),.045,5)
      for(let i=0;i<7;i++)m.rod(silver,p(i),p(i+1),.044,5)
      m.rod(silver,p(7),[s*.342,-.061,-.376],.044,5)
    }
    m.rod(silver,[-.342,-.076,.376],[.342,-.076,.376],.049,5)
  })
}

function racingLanes(m) {
  m.at(32.3,0,38.8,-.03,()=>{
    for(const s of [-1,1]){
      m.box(white,25.446*s,deck+.033,0,.27,.15,25.97,'d')
      if(m.near){
        for(const t of [-1,1])ladder(m,21.34*t,13.012*s,s<0?0:pi)
        range(8,-10.46,10.46,z=>{
          m.box(0x96a2a6,s*25.994,deck+.27,z,.524,.56,.437,'d')
          m.box(white,s*25.953,deck+.615,z,.804,.178,.699)
          m.box(blue,s*25.953,deck+.723,z,.789,.065,.666,'d')
        })
      }
    }
    range(9,-11.944,11.944,(z,k)=>{
      const c=k===0||k===8?0x447294:k>2&&k<6?0xead054:0x287daf
      m.box(c,0,water+.057,z,40.784,.088,.137,'d')
      for(const s of [-1,1])m.box(0xd8413a,s*22.807,water+.057,z,4.95,.088,.138,'d')
      if(m.near&&k<8){
        m.box(0x227994,0,water+.014,z+1.49,45.49,.021,.247,'d')
        for(const s of [-1,1])m.box(0x227994,s*22.788,water+.014,z+1.49,.224,.021,1.578,'d')
      }
    })
    if(!m.near)return
    for(const s of [-1,1]){
      const x=s*19.99
      for(const t of [-1,1])m.rod(silver,[x,deck,t*13.63],[x,deck+3.224,t*13.63],.057,5)
      const p=z=>[x,deck+2.917+z*z*.00168,z]
      range(32,-13.201,13.201,(z,i)=>{
        const a=p(z-.417),b=p(z+.417)
        m.rod(white,a,b,.018,3)
        const r=p(z); r[1]-=.619
        const col=i%2?white:blue
        m.tri(col,a,r,b)
        m.tri(col,b,r,a)
      })
    }
  })
}

function parasol(m,x,z,cream) {
  const col=cream?0xe4d9c4:0xf1f0e7
  m.rod(silver,[x,deck,z],[x,deck+2.941,z],.046,5)
  m.drum(shade,x,deck+.109,z,.389,.22,6,.311)
  const pt=(a,y)=>[x+1.59*sin(a),deck+y,z+1.59*cos(a)]
  for(let i=0;i<8;i++){
    const a=i*pi/4,b=(i+1)*pi/4
    const l=pt(a,2.249),r=pt(b,2.249)
    m.tri(m.shade(col),[x,deck+2.891,z],l,r)
    m.tri(0xb6b5a8,[x,deck+2.861,z],r,l)
    m.face(col,pt(a,2.09),pt(b,2.09),r,l)
  }
}

function loungers(m,x,z,count,yaw=0) {
  m.at(x,0,z,yaw,()=>{
    range(count,0,(count-1)*2.81,(u,i)=>{
      if(i%2===0)parasol(m,u-.157,-.981,i%4===0)
      m.at(u,deck,.741,.116*(i%3-1),()=>{
        const c=i%4===2?0x4584a7:white
        m.box(c,0,.307,0,.791,.121,1.585,'d')
        for(const s of [-1,1])m.box(0xacaeab,0,.137,.551*s,.694,.296,.094,'td')
        const q=[[-.4,.335,-.658],[.4,.335,-.658],[.4,.904,-1.151],[-.4,.904,-1.151]]
        m.face(c,...q)
        m.face(0xa3a5a1,...q.reverse())
      })
    })
  })
}

function mast(m,x,z,yaw) {
  m.at(x,deck,z,yaw,()=>{
    m.rod(0xa1a6a5,[0,-.44,0],[0,13.75,0],.184,m.near?7:4,.088)
    m.box(0x5a6265,0,13.483,0,3.148,1.183,.437,'d')
    if(!m.near)return
    range(5,-1.188,1.188,u=>{
      m.box(0x768489,u,13.389,.296,.459,.898,.287,'b')
      m.lit(()=>m.wall(0xd6e1df,u,13.357,.475,.367,.72))
    })
    for(const s of [-1,1])m.rod(shade,[0,11.941,0],[s*1.36,12.996,0],.066,4)
  })
}

function blueWave(m){
  m.plan(0xaea69c,pavilion,-2.56,6.293,0x8b9798)
  const roof=[[-27.88,-22.238],[-9.224,-56.456],[11.25,-23.418]]
  m.plan(white,roof,6.042,6.773,0x7d8b8c)
  for(const i of [0,1,2])edge(m,pavilion,i,w=>{
    glass(m,()=>m.wall(0x3b6475,0,4.422,.051,w-.191,3.156))
    m.box(white,0,2.687,.141,w+.21,.432,.442,'b')
    if(!m.near)return
    range(18,-w/2+.348,w/2-.348,(u,k)=>{
      m.wall(0x9ba6a7,u,4.42,.169,.09,3.21)
      if(k%6===1)m.lit(()=>m.wall(0x877861,u+1.042,4.401,.119,1.946,2.872))
    })
    if(i===2){
      m.box(blue,0,5.216,.469,10.73,1.324,.683,'b')
      m.lit(()=>sign(m,white,'BLUE WAVE',0,4.921,.851,.601,.135))
      m.box(0x223b47,0,2.039,.117,16.2,2.439,.489,'b')
      doors(m,0,deck,.397,6.31,6,0x97a7a4,2.569)
      for(const s of [-1,1]){
        m.lit(()=>m.wall(0x97714c,5.51*s,2.121,.407,4.201,1.707))
        m.box(white,5.51*s,1.421,.661,4.61,.148,.712)
      }
    }
    if(i===0){
      const x=(.5-.709)*w
      steps(m,site,5.82,-.633,2.479,1.261,x)
      doors(m,x,-.633,.151,4.66,4,0x77828a)
      plate(m,'63',x+2.648,.84,.319)
      m.box(deep,(.5-.849)*w,3.616,.25,8.88,1.333,.541,'b')
      m.lit(()=>sign(m,white,'BLUE WAVE',(.5-.849)*w,3.322,.579,.581))
    }
  })
}

function fence(m) {
  for(let i=0;i<area.length;i++){
    if(i===5||i===4)continue
    edge(m,area,i,w=>{
      m.box(0xafa99d,0,deck+.124,.12,w,.361,.324,'b')
      if(!m.near)return
      m.box(deep,0,deck+1.581,.121,w,.082,.099,'lr')
      for(const v of [.67,1.139])m.wall(0x5e7074,0,deck+v,.159,w,.054)
      const n=Math.max(2,Math.round(w/2.648))
      range(n,-w/2,w/2,u=>m.box(0x485459,u,deck+.93,.119,.09,1.362,.094,'td'))
    })
  }
}

export default function bazeni(m){
  m.plan(0xb9b5a7,area,-2.418,deck,0xc6bdaa,[pool,lagoon,kids])
  basin(m,pool,0x348fac)
  basin(m,lagoon,0x419fb7)
  basin(m,kids,0x49b6c9)
  racingLanes(m)
  blueWave(m)
  fence(m)
  if(m.near){
    for(const x of [-25.86,-7.11,10.704])ladder(m,x,x< -15?12.53:x<0?24.11:10.979,pi)
    // The little red umbrella fountain on the leisure pool's south lobe.
    m.lathe(0xd04436,-9,water,15.7,[[.25,0],[.254,2.167],[1.721,2.193],[1.721,2.409],[1.452,2.663],[.178,3.077],[0,3.146]],16)
    for(let i=0;i<16;i++){
      const a=i*pi/8,x=-9+1.69*sin(a),z=15.7+1.69*cos(a)
      m.rod(0xa8d9de,[x,water+2.29,z],[x+.19*sin(a),water+.021,z+.19*cos(a)],.043,4,.076)
    }
    loungers(m,52.9,61.75,26,pi-.035)
    loungers(m,-17.48,32.581,11,pi/2)
    loungers(m,-50.04,-13.07,19,-.024)
    loungers(m,2.285,18.981,13,-.034)
    loungers(m,65.192,25.15,7,pi/2)
  }
  mast(m,-17.9,65,pi)
  mast(m,56.87,64.1,pi)
  mast(m,-42.81,12.55,-pi/2)
  mast(m,32.291,15.258,0)
}
