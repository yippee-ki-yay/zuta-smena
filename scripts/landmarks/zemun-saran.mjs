// Šaran, Njegoševa 53a. The restaurant and its long service range turn
// between the cobbled end of the street and the quay.
import {pi,rad,cos,sin,range,tint} from './kit.mjs'
import {site,sides,archWindow,tileHouse,sign,brass,dark,iron,cream} from './zemun-kit.mjs'

const creamwash=0xf5ede1, oak=0x45271e, wine=0x92312d, leaf=0x355835
function lamp(m,x,y,z){
  m.rod(iron,[x,y,z],[x,y+.123,z+.413],.032,5)
  m.drum(iron,x,y-.014,z+.436,.155,.172,8,.044)
  m.lit(()=>m.ball(0xffdc95,x,y-.153,z+.436,.104,.113,.104,7,4))
}
function panel(m,x,y,z){
  // Carp-shaped hanging emblem and red-edged standard.
  sign(m,oak,'РЕСТОРАН',x,y+.387,z,.156,.146,0,1.02)
  sign(m,oak,'ШАРАН',x,y-.454,z,.265,.189,0,1.11)
  m.ball(0x66462d,x+.037,y+.083,z,.452,.174,.079,12,5)
  m.tri(oak,[x-.596,y-.073,z],[x-.309,y+.084,z],[x-.596,y+.264,z])
  m.ball(brass,x+.332,y+.141,z+.077,.036,.042,.028,6,4)
  m.tri(oak,[x-.181,y+.192,z],[x+.173,y+.209,z],[x-.072,y+.334,z])
}
function window(m,x){
  archWindow(m,x,1.219,.056,1.106,2.188,.198,oak,0x39494c,3)
  if(!m.near)return
  m.arch(oak,x,3.211,.189,.573,.244,.081,.183,11,2.008)
  for(const s of sides){
    m.wall(0x835c45,x+s*.702,2.312,.083,.114,2.07)
    for(const t of [1.479,2.771])m.wall(iron,x+s*.626,t,.161,.192,.084)
  }
  m.box(0x654b3c,x,1.106,.145,1.452,.156,.411,'b')
  m.box(0x473829,x,1.047,.343,1.178,.24,.369,'b')
  m.box(leaf,x,1.178,.336,1.196,.114,.393)
  const col=[0xe44337,0xf2c241,0xf87698,0xb52234]
  range(9,x-.544,x+.551,u=>{
    const y=1.212+m.random()*.151
    m.ball(m.shade(leaf,.19),u,y,.372,.123,.127,.193,5,3)
    m.ball(col[Math.floor(4*m.random())],u,y+.073,.501,.087,.087,.09,5,3)
  })
  range(9,0,pi,t=>m.ball(m.shade(leaf,.21),x+.637*cos(t),3.138+.382*sin(t),.184,.157,.146,.109,5,3))
}
function elevation(m,w,entrance){
  m.box(0x897868,0,.096,.044,w,.904,.117,'bd')
  m.box(oak,0,4.12,.055,w,.231,.223,'b')
  range(4,-w/2+1.402,entrance?w/2-4.634:w/2-1.502,(x,i)=>{
    window(m,x)
    if(m.near&&i>0)lamp(m,x-1.184,3.446,.057)
  })
  if(!m.near||!entrance)return
  const u=w/2-2.69
  m.box(0x29201b,u,1.879,.138,1.978,2.887,.348,'b')
  m.reflect(()=>m.wall(0x384446,u,1.896,.35,1.591,2.649))
  for(const s of sides){
    m.wall(oak,u+.052*s,1.933,.375,.089,2.589)
    m.wall(oak,u+.441*s,1.122,.382,.73,.871)
    m.box(brass,u+.119*s,1.814,.447,.058,.334,.048)
  }
  for(let i=0;i<3;i++)m.box(0xae9c88,u,.424-i*.143,.339+i*.282,2.011+i*.144,.151,.385)
  for(let j=0;j<12;j++){
    const p=(i,a)=>[u+1.123*cos(pi*i/12),3.078+.746*sin(pi*i/12),a]
    m.face(j%2?0x2e3525:leaf,p(j,.03),p(j,1.064),p(j+1,1.064),p(j+1,.03))
  }
  m.arch(oak,u,3.078,1.083,1.094,.729,.077,.129,12)
  panel(m,w/2-.772,2.316,.368)
  lamp(m,w/2-.768,3.18,.04)
}
export default function saran(m){
  site(m,[-3722.08,-4236.49]).local(-3722.08,-4236.49,-50.4*rad,g=>{
    m.at(-1.441,0,1.581,0,()=>{
      tileHouse(m,-.3,13.422,12.053,4.314,creamwash,0x967867,.537)
      m.at(0,0,6.027,0,()=>elevation(m,13.422,true))
      m.at(6.711,0,0,-pi/2,()=>elevation(m,12.053,false))
      for(const f of sides)m.at(0,0,0,0,()=>{
        m.at(f>0?-6.72:0,0,f>0?0:-6.035,f>0?pi/2:pi,()=>{
          range(3,-3.795,3.795,x=>window(m,x))
        })
      })
      if(!m.near)return
      m.rod(oak,[6.809,-.445,6.095],[6.809,4.321,6.095],.073,7)
      for(const x of [1.453,4.291]){
        const y=g(x-1.441,9.664)
        m.rod(0xd3cfc9,[x,y-.068,8.08],[x,6.637,8.08],.049,7)
        m.rod(wine,[x,6.63,8.079],[x-1.199,6.63,8.079],.051,6)
        m.box(wine,x-.591,5.281,8.079,1.155,2.641,.044)
        m.wall(cream,x-.591,5.28,8.124,1.081,2.586)
        m.wall(cream,x-.591,5.282,8.157,.951,2.376)
        sign(m,wine,'ШАРАН',x-.581,4.592,8.18,.156,.182,0,1.129)
        m.ball(oak,x-.551,5.105,8.174,.347,.113,.021,8,4)
        m.tri(oak,[x-1.001,4.99,8.171],[x-.766,5.114,8.171],[x-1.001,5.214,8.171])
      }
      for(const x of [-4.82,-1.459,6.11]){
        const y=g(x-1.441,9.023)
        m.box(0x574333,x,y+.123,7.442,1.113,.542,.781)
        for(let j=0;j<4;j++)m.wall(0x987552,x,y-.047+j*.119,7.847,1.022,.088)
        m.rod(oak,[x,y+.281,7.442],[x,y+1.325,7.442],.078,5)
        for(let j=0;j<5;j++)m.ball(m.shade(leaf,.152),x+.249*sin(j*2.512),y+1.256+.081*j,7.442+.246*cos(j*2.512),.433,.518,.421,9,6)
      }
    })
    m.at(4.971,0,-11.163,1.705,()=>{
      tileHouse(m,-.485,14.119,5.737,3.987,creamwash,0x987968,.737)
      for(const f of sides)m.at(0,0,f*2.876,f===1?0:pi,()=>range(5,-5.324,5.324,x=>{
        archWindow(m,x,1.042,.032,1.106,2.084,.23,dark,0x47494b,3)
      }))
    })
  })
}
