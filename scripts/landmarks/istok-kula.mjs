// The 1963 Karaburma tower and the attached All Star bar. The tips of
// all twelve triangular loggias are present in way 385632008. Keep the
// surveyed irregularities when constructing every storey and the roof.
import { range, ring, pi, sin, cos, tint } from './kit.mjs'
import { sign } from './lettering.mjs'
import { edge, glass, level, doors, steps, plate, paving } from './istok-kit.mjs'

const site=[2459.4,-617.3]
const plan=[[-15.5,.8],[-13.7,-1.6],[-14.9,-4.4],[-11.9,-4],[-7.2,-10.3],[-8.4,-13],[-5.5,-12.7],
  [-3.7,-15.1],[-2.5,-12.3],[5.3,-11.5],[7.1,-13.9],[8.3,-11.1],[11.2,-10.8],[9.4,-8.3],
  [12.5,-1.2],[15.5,-.9],[13.7,1.5],[14.9,4.3],[11.9,3.9],[7.3,10.2],[8.5,12.9],[5.5,12.6],
  [3.7,15],[2.5,12.3],[-5.2,11.3],[-7,13.8],[-8.2,11],[-11.2,10.7],[-9.4,8.3],[-12.5,1.1]]
const bar=[[8.3,-11.1],[30.5,-38.5],[35.1,-25],[15.5,-.9],[12.5,-1.2],[9.4,-8.3],[11.2,-10.8]]
const core=plan.filter((_,i)=>i%5>=3)
const raw=0xb2afa5,slab=0xbfbbae,shadow=0x5d5b58,iron=0x3d4445,white=0xe7e4dc,glassBlue=0x3e5058
const floor=3.85,storey=2.71,count=17,top=floor+storey*count

function splitUnit(m,x,y,z) {
  m.box(0xd0ccc1,x,y,z+.19,.79,.501,.372,'b')
  m.wall(0x8a8c86,x-.094,y,z+.391,.548,.369)
  for(let n=-2;n<3;n++)m.wall(0xbbbcb4,x-.094,y+n*.066,z+.409,.512,.031)
  m.wall(0x4c6495,x+.284,y+.137,z+.399,.112,.06)
}

function glazing(m,x,y,z,w,h) {
  const shade=m.random()
  if(shade<.167){
    const col=[0x98765a,0xb69368,0x887753,0x9c8a70,0xa89074,0xceb899][Math.floor(m.random()*6)]
    m.lit(()=>m.wall(col,x,y,z,w,h))
  } else{
    m.reflect(()=>m.wall(m.shade(glassBlue,.29),x,y,z,w,h))
    if(shade>.78){
      const a=h*(.09+.79*m.random())
      m.wall(m.shade(0xb2b3a7,.18),x,y+(h-a)/2,z+.021,w,a)
    }
  }
}

// The projected V is a real open balcony, so its underside, afternoon
// shadow, curtains and occasional enclosed loggia move correctly in view.
function loggia(m,i,y,f) {
  const inner=plan[(i+29)%30]
  const poly=[inner,plan[i],plan[i+1],plan[i+2],plan[i+3]]
  const enclosed=m.random()<.17
  const colour=m.shade(slab,.084)
  m.plan(colour,poly,y-.12,y+1.03,0x969489)
  // Triangulate the two outer corners and the return across the inner wall.
  const under=k=>[poly[k][0],y-.12,poly[k][1]]
  m.tri(shadow,under(0),under(1),under(2))
  m.tri(shadow,under(2),under(3),under(4))
  m.tri(shadow,under(0),under(2),under(4))
  for(let j=0;j<4;j++)edge(m,poly,j,w=>{
    if(j===0||j===3){
      // Thin upright party walls separate the open balconies.
      m.wall(raw,0,y+1.8,0,w,1.57)
      if(j===3)m.wall(0x76736b,0,y+1.77,.026,w-.28,.93)
    } else if(enclosed){
      glazing(m,0,y+1.784,.013,w,1.51)
      m.wall(white,0,y+1.784,.052,.078,1.52)
    } else if(j===1&&m.random()<.21){
      // Linen on the inside of the concrete parapet.
      const c=[0x9f6559,0x5f8396,0xccbfaa,0x838c88][f%4]
      m.wall(c,.51,y+.93,.043,.76,.71)
      m.wall(tint(c,.65),.51,y+.77,.066,.76,.04)
    }
    if(j===1||j===2){
      m.wall(0x928c80,0,y+.092,.015,w,.063)
      m.wall(0xe1dfd1,0,y+1.014,.024,w,.052)
    }
  })
}

function highRise(m) {
  m.plan(shadow,core,-2.2,top,0x8c8a81)
  m.plan(slab,plan,top-.11,top+.62,0x77746c)
  m.drum(raw,0,top+1.43,0,6.28,2.03,12)
  m.drum(0x888880,0,top+2.51,0,6.49,.21,12)
  if(!m.near) {
    m.plan(0xa29e95,plan,floor,top-.11)
    for(let i=3;i<30;i+=5)edge(m,plan,i,w=>{
      for(let k=0;k<count;k++){
        m.wall(k%6===2?0x75695d:0x53626b,0,floor+k*storey+1.67,.057,w-.62,1.43)
      }
    })
    for(let i=0;i<30;i+=5)for(let j=0;j<=1;j++)edge(m,plan,i+j,w=>{
      m.wall(0x777770,0,(top+floor)/2,.048,w,top-floor)
    })
    return
  }
  for(let k=0;k<count;k++){
    const y=floor+k*storey
    for(let i=0;i<30;i+=5)loggia(m,i,y,k)
    for(let j=0;j<core.length;j++)edge(m,core,j,w=>{
      if(j%2===1){
        glazing(m,0,y+1.73,.029,w-.42,1.48)
        m.wall(0xb5aca1,0,y+1.73,.049,.117,1.56)
        return
      }
      const pitch=(w-.69)/3
      m.dressed(()=>m.wall(m.shade(raw,.076),0,y+1.205,.036,w,storey),9)
      m.wall(0x807e74,0,y+.026,.065,w,.083)
      m.wall(0x6d6e6c,0,y+1.72,.074,w-.55,1.62)
      for(const a of [-1,0,1]){
        const u=a*pitch
        m.wall(m.shade(0xc3b9ab,.072),u,y+1.72,.106,pitch-.064,1.56)
        glazing(m,u,y+1.72,.149,pitch-.194,1.414)
        m.wall(white,u+(a<0?-.31:.31),y+1.72,.185,.081,1.46)
        if(m.random()<.067)splitUnit(m,u-.06,y+.552,.11)
      }
      m.wall(0xd3ccbd,0,y+.914,.187,w-.46,.067)
    })
  }
  // Lift overrun and the radial clerestory at the top of the central core.
  m.radial(12,6.17,top+1.51,()=>m.reflect(()=>m.wall(glassBlue,0,0,0,2.28,.96)),pi/12)
  m.drum(raw,0,top+3.04,0,3.11,1.27,12)
  m.rod(iron,[1,top+3,1],[1,top+7,1],.117,6,.048)
  m.lit(()=>m.ball(0xf25034,1,top+7.05,1,.139,.125,.139,6,3))
  for(const x of [-1,0,1])m.box(0xb8b4aa,x*.71,top+5.11,1,.39,1.51,.42)
}

function entry(m) {
  for(let j=0;j<core.length;j++)edge(m,core,j,w=>{
    if(j===3||j===4)return // party wall with the bar
    const y=level(m,site)
    m.box(m.shade(0x9f9a8e),w/2-.3,1.09,.1,.66,5.58,.52,'btd')
    m.box(0x928b80,0,floor-.21,.19,w,.31,.57,'b')
    if(j===6){
      const x=(.5-.667)*w
      steps(m,site,4.55,.92,1.61,.99,x)
      doors(m,x,.92,.03,3.58,4,0x54493d,2.54)
      m.box(0x8c8984,x,3.45,1.04,4.91,.26,2.22,'b')
      m.lit(()=>m.wall(0xf7dca6,x,3.42,2.181,2.37,.066))
      plate(m,'9',x+2.23,2.64,.21)
      m.box(0xc2b18e,2.39,2.14,.148,.73,.92,.29,'b')
      range(6,1.86,2.43,h=>m.wall(0x60584d,2.39,h,.317,.52,.058))
      return
    }
    m.dressed(()=>{
      m.wall(0x9c998d,0,(floor+y)/2,.038,w,floor-y)
      m.wall(0xb7ae9e,0,y+.37,.081,w,.79)
    },9)
    m.box(0xc0baa9,0,y+.761,.106,w-.44,.095,.201,'b')
    const n=Math.ceil(w/1.33), pitch=(w-1.24)/n, h=2.57-y
    range(n,-(w-1.24-pitch)/2,(w-1.24-pitch)/2,(x,i)=>{
      m.wall(0x968f85,x,2.04+y/2,.12,pitch-.035,h)
      glazing(m,x,2.04+y/2,.175,pitch-.128,h-.16)
      m.wall(0x806e56,x,2.64,.217,pitch-.08,.069)
      if(i===n-1){
        for(let k=0;k<3;k++)m.wall(iron,x+(k-1)*.24,1.92,.236,.035,1.41)
        for(const s of [-1,1])m.wall(iron,x,1.92+s*.7,.248,.646,.036)
      }
    })
    if(j===8||j===9){
      m.box(0x8b8171,-1.69,y+.986,.339,1.37,.33,.423)
      for(let i=0;i<6;i++){
        const u=-2.245+.214*i
        m.ball(m.shade(0x466641),u,y+1.185,.374,.178,.165,.145,5,3)
        m.ball(i%2?0xb13531:0xe3886d,u+.025,y+1.307,.419,.083,.072,.088,5,3)
      }
    }
    // Rainwater pipe and wall straps, visible from the Dragoslava stop.
    if(j===8||j===10){
      m.rod(0x887d71,[w/2-.382,y-.143,.428],[w/2-.382,3.56,.428],.093,7)
      for(const h of [1.41,2.78])m.box(0x4a4842,w/2-.382,h,.397,.235,.085,.26,'b')
    }
    if(j===8){
      m.box(0x214578,0,3.29,.278,3.25,.503,.127,'b')
      sign(m,white,'МИЈЕ КОВАЧЕВИЋА',0,3.184,.364,.19,.132,0,.996)
      plate(m,'9',2.07,3.24,.276)
    }
  })
}

function star(m,x,y,z,r) {
  const q=ring(10,(a,i)=>[x+sin(a)*(i%2?.42:1)*r,y+cos(a)*(i%2?.42:1)*r,z])
  for(let i=0;i<10;i++)m.tri(0xf2bb44,[x,y,z],q[(i+1)%10],q[i])
}

function cafe(m) {
  m.plan(0x8a7968,bar,-1.9,3.87,0x696f70)
  edge(m,bar,2,w=>{
    m.box(0x2d3535,0,3.63,.144,w,.68,.48,'b')
    glass(m,()=>m.wall(0x3a505b,0,1.84,.091,w-.45,2.79))
    if(!m.near)return
    paving(m,site,3.84,3.94,21.13,7.94,0x968e82)
    const x=(.5-.513)*w
    range(20,-w/2+.4,w/2-.4,(u,i)=>{
      m.box(0x60584d,u,1.43,.214,.155,3.94,.29,'btd')
      if(i===19)return
      if(i%3!==0)m.lit(()=>m.wall(i%4===0?0x80634a:0x6d5947,u+.796,1.72,.164,1.45,2.37))
      m.wall(0x473a2f,u+.796,2.43,.189,1.55,.076)
      if(i%2){
        m.rod(iron,[u+.72,2.38,.244],[u+.72,2.12,.244],.018,4)
        m.lit(()=>m.drum(0xfad595,u+.72,2.054,.273,.176,.143,8,.079))
      }
    })
    m.box(iron,x,3.63,.409,9.13,1.19,.54,'b')
    m.lit(()=>{
      sign(m,white,'ALL STAR',x,3.299,.742,.683,.17,0,1.14)
      for(const s of [-1,1])star(m,x+s*3.677,3.67,.754,.466)
    })
    doors(m,x,.51,.39,2.65,2,iron,2.47)
    for(const k of [0,1]) {
      const u=k ? 6.49 : -4.092, span=k ? 9.65 : 3.75
      const n=k?16:6
      for(let i=0;i<n;i++){
        const a=u-span/2+i*span/n,b=a+span/n,c=i%2?0x395044:0x475f51
        m.face(c,[a,2.724,2.78],[b,2.724,2.78],[b,3.22,.22],[a,3.22,.22])
        m.wall(i%2?0x2e3d33:0x35493b,(a+b)/2,2.54,2.78,b-a,.37)
      }
      m.box(0xb3ab9d,u,2.372,2.75,span,.072,.092)
      for(const s of [-1,1])m.box(0x3b4740,u+s*(span/2-.14),1.29,2.6,.094,2.87,.094)
      m.box(0x816453,u,.099,1.94,span+.25,.76,3.33,'b')
      const tables=k?3:1
      range(tables,u-2.99,u+2.99,t=>{
        m.drum(iron,t,.821,2.13,.078,.705,6)
        m.drum(0x91624b,t,1.208,2.13,.455,.077,9)
        for(const s of [-1,1]){
          m.box(0x45352e,t+.75*s,.91,2.13,.516,.075,.547)
          m.box(0x553d33,t+.99*s,1.087,2.13,.076,.584,.519)
          for(const d of [-.215,.215])m.box(iron,t+.75*s,.682,2.13+d,.447,.46,.04)
        }
      })
    }
    m.box(0x827668,x,.201,1.07,3.24,.58,1.99,'b')
  })
  for(const i of [0,1])edge(m,bar,i,w=>{
    m.box(iron,0,3.79,.087,w,.28,.23,'b')
    if(!m.near)return
    range(Math.round(w/4.55),2.27-w/2,w/2-2.27,u=>{
      m.wall(0x524b44,u,2.22,.057,3.12,1.97)
      m.reflect(()=>m.wall(0x434f50,u,2.22,.096,2.88,1.8))
      m.wall(0x827467,u,2.22,.116,.098,1.87)
    })
  })
}

function tripod(m) {
  const x=2504-site[0],z=-576-site[1]
  const blue=0x0f4bab
  m.at(x,level(m,site,x,z),z,.14,()=>{
    // The island climbs about a metre from north to south. Only the little
    // foundation below the steel is horizontal. Sample the turf all around.
    if(m.near) {
      const p=(a,r,y)=>{
        const u=sin(a)*r,v=cos(a)*r
        return [u,level(m,site,u,v)-m.pos[1]+y,v]
      }
      for(let i=0;i<40;i++) {
        const a=i*pi/20,b=(i+1)*pi/20
        m.tri(0x75894c,[0,.134,0],p(a,10.71,.102),p(b,10.71,.102))
        m.face(0x829553,p(a,10.71,.102),p(a,12.47,.019),p(b,12.47,.019),p(b,10.71,.102))
      }
      m.drum(0x9a9a94,0,.083,0,3.95,.55,32)
      m.drum(0xc1bdb5,0,.354,0,3.97,.073,32)
      m.radial(6,3.44,.39,()=>{
        m.drum(0x313949,0,.093,0,.178,.175,8,.229)
        m.lit(()=>m.drum(0xbcdaf2,0,.194,0,.205,.036,8))
      })
    }
    // Three pointed, inclined steel fins. Each face stays planar, with a
    // separate return along the fold so the blue changes across the edge.
    m.radial(3,0,m.near?.386:0,()=>{
      const q=[[2.87,0],[3.37,0],[2.06,5.43],[2.93,8.5],[.19,7.71],[-.31,5.39]]
      const v=(j,s)=>[s*[.141,.181,.451,.065,.24,.37][j],q[j][1],q[j][0]]
      for(let j=0;j<q.length;j++){
        const k=(j+1)%q.length
        const b=v(j,1),c=v(k,1)
        m.face(blue,v(j,-1),b,c,v(k,-1))
      }
      for(const s of [-1,1])for(const t of [[0,1,2],[0,2,5],[5,2,4],[4,2,3]]){
        const pts=t.map(j=>v(j,s))
        const emit=t[0]===0
        const draw=()=>m.tri(emit?0x173f92:blue,...s===1?pts.reverse():pts)
        if(m.near&&emit)m.lit(draw)
        else draw()
      }
    })
  })
}

export default function tower(m){
  highRise(m)
  if(m.near)entry(m)
  cafe(m)
  tripod(m)
}
