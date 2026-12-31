import {pi,cos,sin,range,rad} from './kit.mjs'
import {sign} from './lettering.mjs'

const bronze=0x374441,patina=0x51605a,dark=0x25302e
const pale=0xe0dcd1,grey=0xb7b5ac,edge=0x958e86

// The bronze is fixed on an asymmetric five-metre granite plinth.
function bronzeStatue(m){
  const n=m.near?12:6
  m.plan(dark,[[-.79,-.6],[.83,-.65],[.91,.61],[-.76,.63]],0,.17,bronze)
  for(const s of [-1,1]){
    const foot=s<0?.217:-.061
    m.ball(dark,s*.33,.223,foot,.207,.145,.36,n,5)
    m.rod(bronze,[s*.33,.246,foot-.09],[s*.257,1.14,foot+.096],.212,n,.198)
    m.rod(bronze,[s*.257,1.08,foot+.096],[s*.195,2.186,0],.199,n,.277)
    if(m.near){
      m.rod(patina,[s*.33,.34,foot+.118],[s*.261,1.2,foot+.297],.018,5,.032)
      m.rod(bronze,[s*.332,.542,foot-.021],[s*.257,1.264,foot+.082],.201,8,.212)
      m.rod(dark,[s*.371,1.248,foot+.21],[s*.341,.35,foot+.128],.024,5,.022)
      m.ball(patina,s*.32,.482,foot-.02,.211,.087,.213,9,4,s*.2)
    }
  }
  m.ball(bronze,0,2.56,.012,.562,.86,.444,n,7)
  m.ball(bronze,0,3.04,.019,.693,.455,.4,n,6,.05)
  m.rod(bronze,[0,3.28,.007],[0,3.78,.057],.223,n,.18)
  // Long frock coat, hands clasped behind the back.
  for(const s of [-1,1]){
    const outline=[[.196,.355],[.334,.451],[.584,.312],[.72,.133],[.752,-.34],[.391,-.48],[0,-.51]]
    for(let j=1;j<outline.length;j++){
      const point=(k,t)=>[s*(outline[k][0]+t*.029),3.114-2.036*t,outline[k][1]+(s<0?.032:-.055)*t]
      const a=s<0?j-1:j,b=s<0?j:j-1
      m.face(bronze,point(a,1),point(b,1),point(b,0),point(a,0))
      if(m.near)m.tri(dark,point(a,1),point(b,1),[0,1.078,.06])
    }
    const shoulder=[s*.549,3.153,-.03],elbow=[s*.707,2.391,-.315],wrist=[s*.146,2.283,-.538]
    m.ball(bronze,...shoulder,.247,.236,.253,n,5)
    m.rod(bronze,shoulder,elbow,.239,n,.164)
    m.rod(bronze,elbow,wrist,.161,n,.103)
    m.ball(patina,...wrist,.175,.09,.092,n,4)
    if(m.near){
      m.ball(bronze,...elbow,.169,.196,.181,8,4)
      m.rod(patina,[s*.41,3.371,.249],[s*.226,2.636,.467],.103,6,.054)
      m.rod(bronze,[s*.568,3.216,.235],[s*.259,2.539,.448],.083,6,.038)
      m.rod(0x394441,[s*.479,2.417,.367],[s*.517,1.102,.363],.029,5,.104)
      m.rod(patina,[s*.693,2.181,.177],[s*.662,1.165,.226],.031,5,.039)
      m.rod(bronze,[s*.309,2.276,.278],[s*.319,1.328,.201],.123,7,.082)
      m.rod(bronze,[s*.331,2.952,.391],[s*.212,1.094,.397],.073,6,.049)
      m.rod(dark,[s*.505,2.295,.372],[s*.641,1.116,.35],.015,5,.037)
      m.ball(dark,s*.094,3.37,.348,.096,.085,.067,6,4)
    }
  }
  if(m.near)range(5,2.285,3.121,y=>m.ball(patina,0,y,.444,.035,.03,.024,5,4))
  // The plinth follows the axis of the pool. The head turns towards Parliament.
  m.at(0,3.857,.019,-.299,()=>{
    m.ball(bronze,0,0,0,.255,.339,.269,n,n-2,.092)
    m.ball(patina,.016,.104,-.05,.249,.234,.251,n,5)
    m.rod(bronze,[0,-.072,.203],[0,-.504,.282],.199,n,.048)
    if(!m.near)return
    m.rod(patina,[0,.056,.265],[0,-.057,.332],.042,7,.05,true)
    for(const s of [-1,1]){
      m.ball(patina,s*.244,-.017,.011,.043,.081,.058,7,4)
      m.rod(dark,[s*.081,-.014,.247],[s*.169,.012,.211],.03,6,.019)
      m.rod(patina,[s*.165,.052,.204],[s*.024,.024,.272],.021,6,.032)
      m.rod(patina,[0,-.079,.339],[s*.149,-.142,.301],.04,6,.031)
      m.ball(bronze,s*.144,-.103,.131,.104,.121,.097,7,4)
      m.ball(dark,s*.091,-.005,.259,.032,.023,.018,6,4)
    }
    range(9,-.12,.12,x=>m.rod(patina,[x,-.15,.333],[x*.668,-.451+Math.abs(x),.362],.024,5,.008))
  })
}
function monument(m){
  const blocks=[
    [-.37,.233,7.75,6.48,grey],[.233,.478,6.71,5.62,pale],[.478,.759,5.4,4.532,grey],
    [.758,1.715,3.084,2.686,grey],[1.715,1.839,2.857,2.431,pale],
    [1.839,4.9,2.184,1.875,0xd9d9cf],[4.9,5.018,2.236,1.965,grey],[5.018,5.101,1.88,1.601,dark]
  ]
  m.dressed(()=>{
    for(const [lo,hi,w,d,c] of blocks)m.box(c,0,(hi+lo)/2,0,w,hi-lo,d,'d')
    for(const s of [-1,1])m.box(pale,s*.887,3.348,.93,.225,2.912,.085)
  },3)
  if(m.near){
    for(const h of [2.86,3.87])m.wall(edge,0,h,.948,1.521,.012)
    for(const x of [-1.2,-.4,.4,1.2])m.wall(edge,x,1.238,1.351,.017,.932)
    sign(m,bronze,'НИКОЛА ПАШИЋ',0,3.563,.968,.105,.126,0,1.057)
    sign(m,bronze,'184    1926',0,3.327,.968,.093,.117)
    m.wall(bronze,-.214,3.418,.972,.069,.011)
    m.wall(bronze,-.245,3.395,.972,.011,.047)
    m.wall(bronze,-.214,3.377,.972,.072,.011)
    m.wall(bronze,-.182,3.352,.972,.011,.049)
    m.wall(bronze,-.214,3.327,.972,.073,.011)
    m.wall(bronze,0,3.368,.974,.146,.011)
  }else m.wall(edge,0,3.52,.96,1.16,.17)
  m.at(0,5.101,0,0,()=>bronzeStatue(m))
}

// Concentric rounded kerbs around the long pool re-opened in December 2024.
function basin(m){
  const half=26.53,n=m.near?22:9
  const contour=(r,y)=>{
    const p=[]
    for(const s of [-1,1])for(let j=0;j<=n;j++){
      const a=pi*(j/n-.5)
      p.push([s*(half+cos(a)*r),y,s*sin(a)*r])
    }
    return p
  }
  const band=(a,b,c)=>{
    const l=contour(...a),u=contour(...b)
    for(let i=0;i<l.length;i++){
      const j=(i+1)%l.length
      m.face(c,l[j],l[i],u[i],u[j])
    }
  }
  const profile=[[3.393,-.41],[3.393,.342],[3.343,.355],[3.343,.417],[3.427,.429],[3.427,.572],[3.394,.594],[2.792,.594],[2.76,.53],[2.76,.336]]
  const cols=[0xaeaead,0x888780,0x686b6e,0x898b88,0xbbbcba,0xd5d5cf,0xd7d6ce,0xb3b3ac,0x979894]
  m.dressed(()=>{for(let i=1;i<profile.length;i++)band(profile[i-1],profile[i],cols[i-1])},3)
  const water=contour(2.765,.407)
  m.reflect(()=>{
    for(let i=0;i<water.length;i++)m.tri(0x577984,[0,.407,0],water[(i+1)%water.length],water[i])
  })
  if(!m.near)return
  for(const s of [-1,1]){
    range(23,-half,half,x=>{
      m.box(0x999995,x,.602,s*3.078,.018,.01,.589)
      m.wall(0x999995,x,.195,s*3.402,.015,.315)
    })
    range(39,-25.7,25.7,x=>m.drum(0x687477,x,.409,s*2.304,.058,.054,6))
    for(let j=0;j<86;j++){
      const x=(m.random()-.5)*51.2,z=s*m.random()*2.678
      m.face(m.shade(0x749398,.16),[x,.422,z],[x-.065,.422,z+.045],[x+.227,.422,z+.055],[x+.22,.422,z+.033])
    }
  }
  for(const s of [-1,1])m.drum(0x707980,s*25.8,.451,0,.32,.093,12)
}
function planter(m,x,z,p){
  const bed=p.map(([u,v])=>[u-x,v-z])
  m.dressed(()=>m.plan(pale,bed,-.351,.352,grey),3)
  const u=bed.reduce((s,q)=>s+q[0],0)/bed.length,v=bed.reduce((s,q)=>s+q[1],0)/bed.length
  const inner=bed.map(([a,b])=>[u+(a-u)*.883,v+(b-v)*.883])
  m.plan(0x485638,inner,.348,.453,0x586c40)
  if(m.near)for(const [a,b] of inner){
    const n=Math.ceil(Math.hypot(a-u,b-v)/.749)
    range(n,.163,.953,t=>{
      const x=u+(a-u)*t,z=v+(b-v)*t
      m.ball(m.shade(0x587239,.25),x,.446,z,.414,.144+.17*m.random(),.392,6,3)
    })
  }
}
export default function square(m){
  const x=261.13,z=-263.08
  m.at(0,0,0,42.43*rad,()=>basin(m))
  m.at(230.47-x,.137,-300.28-z,-47.43*rad,()=>monument(m))
  planter(m,x,z,[[232.02,-266.9],[233.64,-260.28],[245.74,-256.41],[254.58,-252.23],[262.83,-246.76],[267.4,-245.84],[247.42,-263.59]])
  planter(m,x,z,[[253.96,-301.12],[260.01,-277.88],[261.34,-275.99],[278.1,-258.73],[277.23,-262.49],[272.17,-268.71],[268.19,-275.9],[258.12,-310.42]])
  planter(m,x,z,[[207.42,-305.29],[209.99,-289.13],[227.05,-285.5]])
}
