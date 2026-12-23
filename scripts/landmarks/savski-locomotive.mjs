import {pi,tau,cos,sin,range} from './kit.mjs'
import {axis,sides} from './savski-common.mjs'
import {sign} from './lettering.mjs'

// Preserved MÁVAG JŽ 11-022. Local +X is the smokebox end, pointing
// towards the south pavilion of the former station. 20.79 m over buffers.
const black=0x22252b,iron=0x373638,coal=0x141514,gray=0x645b58,brass=0xb48850,silver=0xc0c2bf
const ox=0x803926,red=0xa64330,wheelRed=0xc4543b,rim=0xf5eada,blue=0x5288b8,sky=0x68a6d7,deep=0x315a89
const railY=.203
const drive=[-1.848,-.093,1.662,3.417]
function pipe(m,col,a,b,r=.029,n=6){m.rod(col,a,b,r,n,r,true)}
function rail(m){
  m.box(0x70685c,0,-.121,0,21.475,.388,3.529)
  range(31,-10.447,10.447,x=>m.box(m.shade(0x574337,.132),x,.072,0,.211,.091,2.467))
  for(let i=0;i<460;i++){
    const x=m.random()*21.405-10.698,z=(m.random()-.5)*3.492
    m.drum(m.shade(0x807465,.261),x,.073,z,.067,.062,4,.031,m.random())
  }
  for(const s of sides){
    m.box(black,0,.129,s*.745,21.477,.088,.119)
    m.box(gray,0,.184,s*.745,21.489,.039,.071)
  }
}
function wheel(m,x,r,driven=false,tender=false){
  const y=railY+r,col=tender?iron:wheelRed
  m.rod(black,[x,y,-.82],[x,y,.82],.099,8)
  for(const s of sides){
    m.at(x,y,.833*s,s<0?pi:0,()=>{
      m.arch(black,0,0,.022,r*.908,r*.908,.096*r,.142,driven?28:19,0,0,tau)
      m.arch(tender?gray:rim,0,0,.032,r*.927,r*.927,.076*r,.019,driven?28:19,0,0,tau)
      m.arch(col,0,0,.036,r*.821,r*.821,.101*r,.089,driven?28:19,0,0,tau)
      const n=driven?17:10
      for(let i=0;i<n;i++){
        const t=tau*i/n
        m.rod(col,[0,0,-.017],[.849*r*cos(t),.849*r*sin(t),-.017],.054,4,.035)
      }
      pipe(m,col,[0,0,-.105],[0,0,.097],driven?.208:.127,10)
      pipe(m,iron,[0,0,.074],[0,0,.118],.071,8)
      if(driven)m.arch(ox,0,0,.061,r*.557,r*.557,.291*r,.081,7,0,.4,1.768)
    })
  }
}
function sideGear(m,s){
  const z=s*1.037
  const piston=(x,y,r,l)=>m.rod(iron,[x-l*.5,y,z],[x+l*.5,y,z],r,15,r,true)
  piston(7.076,.996,.419,1.282)
  piston(7.076,1.544,.213,1.306)
  m.box(blue,7.105,1.169,s*1.392,1.022,.961,.137)
  m.box(deep,7.105,.727,s*1.389,.965,.098,.157)
  m.box(ox,3.718,1.946,s*.654,10.413,.203,.142)
  m.box(blue,3.166,2.688,s*1.142,11.441,.104,.212)
  m.box(red,3.192,2.633,s*1.173,11.453,.048,.216)
  m.box(iron,4.896,1.152,z,2.825,.085,.089)
  m.box(gray,4.896,.864,z,2.825,.084,.085)
  pipe(m,gray,[5.041,1.03,z],[6.704,1.03,z],.075)
  pipe(m,iron,[5.027,1.329,z],[6.317,1.484,z],.074)
  pipe(m,iron,[4.041,1.467,z],[5.942,1.299,z],.059)
  for(const x of [6.523,7.647]){
    pipe(m,black,[x,1.526,z],[x+.059,2.653,z*.73],.137)
    for(let j=0;j<6;j++)m.box(silver,x,1.431-.157*j,s*1.46,.051,.047,.044)
  }
  m.at(7.173,1.253,s*1.487,s<0?pi:0,()=>m.arch(brass,0,0,0,.117,.117,.043,.067,10,0,0,tau))
  for(let j=0;j<4;j++){
    const a=j*pi/2
    pipe(m,brass,[7.173,1.253,s*1.494],[7.173+.127*cos(a),1.253+.127*sin(a),s*1.494],.018,4)
  }
  m.box(black,5.178,.996,s*1.067,.535,.432,.382)
  for(let j=0;j<5;j++)m.box(gray,5.178,.867+.064*j,s*1.243,.539,.033,.073)
  const T=s<0?pi/2:0, dx=.291*cos(T-.91),dy=.291*sin(T-.91)
  const y=railY+.803+dy
  for(const x of drive){
    m.rod(ox,[x,railY+.803,s*.893],[x+dx,y,s*.893],.153,6,.121)
    pipe(m,black,[x+dx,y,s*.926],[x+dx,y,s*1.081],.155,8)
    pipe(m,silver,[x+dx,y,s*1.069],[x+dx,y,s*1.104],.066,7)
    m.box(black,x,1.926,s*.69,.437,.248,.312)
    pipe(m,black,[x,1.914,s*.69],[x-.294,2.638,s*.818],.084)
  }
  m.box(red,(drive[3]+drive[0])*.5+dx,y,s*1.035,drive[3]-drive[0],.148,.072)
  m.box(gray,(drive[3]+drive[0])*.5+dx,y+.064,s*1.037,drive[3]-drive[0],.037,.089)
  pipe(m,red,[drive[2]+dx,y,s*1.161],[5.2,1.021,s*1.182],.087,5)
  pipe(m,silver,[drive[2]+dx,y+.067,s*1.177],[5.183,1.088,s*1.17],.028,4)
  pipe(m,iron,[drive[2]+dx,y,s*.981],[drive[2]+dx,y,s*1.249],.134,9)
  pipe(m,sky,[-1.424,2.341,s*1.102],[3.791,1.907,s*1.151],.053)
  pipe(m,deep,[-1.341,2.47,s*1.187],[-1.451,1.705,s*1.117],.037)
  for(let i=0;i<7;i++){
    const u=-1.081+1.331*i
    pipe(m,silver,[u,3.489,s*.805],[u,3.496,s*.987],.024)
    pipe(m,black,[u,2.658,s*1.224],[u+.458,2.254,s*.631],.04)
  }
  pipe(m,silver,[-1.481,3.498,s*.99],[9.144,3.498,s*.99],.027)
}
function buffers(m,x,s,c){
  m.box(c,x,1.23,0,.301,.33,2.644)
  for(const side of sides){
    const z=.881*side
    pipe(m,iron,[x,1.221,z],[x+.397*s,1.221,z],.147,8)
    pipe(m,black,[x+.382*s,1.221,z],[x+.447*s,1.221,z],.243,12)
    for(let j=0;j<6;j++)m.box(ox,x+s*.158,1.161+j%2*.153,side*(.571+.277*Math.trunc(j/2)),.051,.051,.051)
  }
  pipe(m,gray,[x,1.183,0],[x+s*.407,1.176,0],.089,7)
  pipe(m,black,[x+s*.293,1.204,0],[x+s*.368,.877,0],.056)
  pipe(m,black,[x+s*.348,.87,0],[x+s*.097,.688,0],.048)
}
function plate(m,x,y,z,full=false){
  if(full){
    m.box(iron,x,y+.191,z,.627,.178,.042,'b')
    sign(m,0xd58d60,'JZ ЈЖ',x,y+.134,z+.038,.101,.137)
    for(const s of sides)pipe(m,0xd58d60,[x-.115,y+.255,z+.039],[x-.115+s*.035,y+.276,z+.039],.007,4)
    m.wall(0xd58d60,x,y+.181,z+.041,.074,.019)
  }
  m.box(iron,x,y,z,.627,.171,.042,'b')
  sign(m,0xdd9369,'11 022',x,y-.058,z+.036,.099,.139,0,1.03)
  m.wall(0xdd9369,x-.052,y,z+.041,.056,.018)
}

function cab(m){
  m.box(black,-2.762,1.675,0,2.286,.373,2.713)
  m.box(blue,-2.713,2.983,0,2.242,2.573,2.621)
  m.box(deep,-2.703,4.224,0,2.611,.113,2.913)
  m.box(blue,-2.709,4.32,0,2.623,.118,2.479)
  for(const s of sides)m.at(-2.713,0,s*1.323,s<0?pi:0,()=>{
    m.box(red,0,1.796,0,2.593,.074,.15)
    m.box(sky,0,2.978,0,2.27,.093,.104)
    for(let j=-1;j<=1;j++){
      const u=j*.719
      m.wall(black,u,3.587,.023,.64,.862)
        m.reflect(()=>m.wall(j===1?0x3a4c62:0x333e44,u,3.581,.047,.529,.754))
      m.box(iron,u,3.086,.043,.737,.063,.136,'b')
      for(const h of sides)m.box(gray,u+h*.301,3.583,.038,.047,.874,.057,'b')
    }
      m.rod(brass,[s*-.424,2.391,.034],[s*-.424,2.391,.083],.199,15,.181,true)
    plate(m,s*.421,2.309,.038,true)
    for(let j=0;j<3;j++)m.box(gray,-1.329*s,.866+.301*j,.064,.521,.057,.394)
    pipe(m,silver,[-1.146*s,1.557,.086],[-1.146*s,3.824,.086],.038)
    pipe(m,silver,[-1.549*s,.796,.148],[-1.549*s,1.934,.086],.037)
    for(let i=0;i<9;i++)for(const k of sides)m.box(deep,k*1.026,1.936+.108*i,.045,.046,.047,.044)
  })
  for(const s of sides)m.at(-1.594,0,s*1.037,-pi/2,()=>{
    m.archFill(black,0,3.679,.043,.226,.228,11,.353)
      m.arch(sky,0,3.677,.112,.226,.229,.058,.119,12,.373)
  })
}
function tender(m){
  m.box(black,-7.083,1.288,0,5.744,.442,2.322)
  m.box(deep,-7.076,1.54,0,5.765,.197,2.786)
  m.box(blue,-7.126,2.365,0,5.471,1.557,2.628)
  m.box(blue,-5.793,3.392,0,2.841,.619,2.392)
  m.box(sky,-7.126,3.142,0,5.482,.092,2.693)
  m.box(coal,-5.842,3.719,0,2.682,.073,2.253)
  for(const x of [-9.337,-7.974,-6.395,-5.038])wheel(m,x,.49,false,true)
  buffers(m,-9.949,-1,red)
  for(let i=0;i<42;i++){
    const [x,z]=[m.random()*2.431-7.071,m.random()*1.97-.984]
    m.drum(m.shade(coal,.081),x,3.782,z,.148,.136,5,.081,m.random())
  }
  for(const s of sides){
    for(let j=0;j<7;j++){
      const x=-9.471+.796*j
      m.box(blue,x,2.369,s*1.332,.061,1.486,.043)
      for(let k=0;k<7;k++)m.box(sky,x,1.774+.183*k,s*1.364,.039,.036,.051)
    }
    for(const x of [-8.67,-5.708]){
      m.box(black,x,.917,s*.913,2.295,.214,.193)
      m.box(gray,x,1.054,s*.94,1.925,.124,.212)
      for(const side of sides)m.box(iron,x+side*.695,.732,s*1.001,.364,.323,.213)
    }
    for(const y of [1.738,3.027])m.box(brass,-7.131,y,s*1.336,5.337,.029,.037)
    pipe(m,silver,[-4.411,1.672,s*1.419],[-4.411,3.611,s*1.419],.036)
    m.box(deep,-5.078,2.095,s*1.396,.79,.528,.048)
    for(let j=0;j<6;j++)m.box(0xbcbeb6,-5.067,1.928+j*.068,s*1.431,.641,.017,.024)
  }
  for(let i=0;i<6;i++)m.box(black,-9.946,1.651+.243*i,0,.216,.04,.756)
  for(const s of sides)m.box(black,-9.816,2.178,.391*s,.097,2.014,.056)
}
function boiler(m){
  const h=3.187,n=29
  const shell=(c,x,u,r)=>m.rod(c,[x,h,0],[u,h,0],r,n,r,true)
  shell(blue,-1.586,6.612,.923)
  shell(black,6.583,9.25,.922)
  shell(iron,9.245,9.354,.871)
  for(let i=0;i<3;i++){
    const x=.777+i*2.253
    m.drum(blue,x,4.138,0,.469,.612,n,.443)
    m.drum(deep,x,4.43,0,.451,.079,n,.439)
    m.drum(sky,x,4.478,0,.439,.079,n,.391)
  }
  m.box(deep,-.274,3.433,0,2.609,1.035,1.921)
  m.box(blue,-.704,4.12,0,1.019,.617,1.422)
  m.drum(iron,8.477,4.264,0,.342,.678,n,.306)
  m.drum(black,8.477,4.592,0,.374,.089,n)
  for(const s of sides){
    m.box(black,7.939,4.256,s*.431,2.428,.584,.06)
    m.box(iron,7.939,4.535,s*.478,2.425,.151,.136)
  }
  for(const x of [-1.391,.386,2.277,4.743,6.481,6.701,8.982,9.198])shell(x>6.68?gray:deep,x,x+.062,.943)
  shell(black,9.317,9.457,.827)
  shell(0x473e31,9.441,9.539,.188)
  shell(brass,9.536,9.584,.158)
  for(let j=0;j<15;j++){
    const a=j*tau/15
    m.box(gray,9.351,h+.906*cos(a),.906*sin(a),.092,.058,.059)
  }
  for(const s of sides){
    m.box(iron,9.483,h+.464*s,.327,.049,.051,.694)
    m.box(iron,9.481,h-.021,.672*s,.061,.934,.064)
    pipe(m,silver,[9.21,2.589,s*.677],[9.21,3.657,s*.825],.028)
    for(let i=0;i<6;i++)m.box(deep,-.989+.351*i,3.788,s*.98,.064,.088,.078)
  }
}
function prow(m){
  buffers(m,9.948,1,red)
  m.box(black,9.034,1.926,0,1.191,1.233,1.612)
  m.box(ox,9.887,.757,0,.12,.617,1.701)
  m.at(9.657,0,0,-pi/2,()=>{
    m.box(iron,0,1.823,0,1.396,.929,.113)
    plate(m,0,1.903,.081)
    m.rod(brass,[0,2.143,.051],[0,2.143,.119],.134,10,.109,true)
    for(const s of sides){
      m.rod(brass,[0,2.149,.099],[s*.289,2.226,.101],.07,5,.022)
      m.box(red,s*.841,1.494,-.291,.041,.283,.879)
      pipe(m,iron,[s*.951,1.311,.054],[s*.951,1.757,.121],.044)
      pipe(m,black,[s*.951,1.729,.017],[s*.951,1.729,.221],.132,11)
      pipe(m,0xccbe97,[s*.951,1.729,.212],[s*.951,1.729,.241],.105,11)
      m.box(red,s*.985,1.736,-.102,.057,.671,.056)
    }
  })
}
export default function locomotive(m){
  m.at(0,0,0,axis,()=>{
    if(!m.near){
      // At 127 m only the wheel edges and main boiler remain legible.
      m.box(gray,0,-.113,0,21.475,.389,3.529)
      m.box(iron,0,1.49,0,19.85,.832,1.413)
      m.box(red,9.832,1.179,0,.371,.457,2.649)
      m.box(blue,-7.109,2.308,0,5.663,1.806,2.644)
      m.box(blue,-5.79,3.395,0,2.851,.622,2.372)
      m.box(blue,-2.732,2.941,0,2.32,2.619,2.632)
      m.box(black,-2.698,3.608,0,1.98,.854,2.679)
      m.box(deep,-2.721,4.256,0,2.637,.171,2.956)
      m.rod(blue,[-1.715,3.184,0],[6.673,3.184,0],.933,10,.933,true)
      m.rod(black,[6.671,3.184,0],[9.489,3.184,0],.93,10,.93,true)
      for(const x of [.777,3.03,5.283])m.drum(blue,x,4.14,0,.463,.655,6,.441)
      m.box(black,7.926,4.284,0,2.418,.637,.945)
      m.box(blue,7.057,1.249,0,1.058,1.122,2.849)
      m.box(black,9.163,1.912,0,1.254,1.214,1.679)
      m.box(iron,3.497,2.322,0,11.627,.667,1.173)
      for(const s of sides)m.box(red,3.208,2.646,s*1.158,11.54,.073,.207)
      for(const x of [-9.337,-7.974,-6.395,-5.038,...drive,5.759,8.674]){
        const r=drive.includes(x)?.803:.503,y=railY+r,front=x>=-2
        m.rod(front?rim:iron,[x,y,-.903],[x,y,.903],r,9,r,true)
        if(front)for(const s of sides)m.at(x,y,.925*s,s<0?pi:0,()=>{
          const P=i=>[r*.907*cos(tau*i/9),r*.907*sin(tau*i/9),0]
          for(let j=0;j<9;j++)m.tri(wheelRed,[0,0,0],P(j),P(j+1))
        })
      }
      return
    }
    rail(m)
    m.box(iron,-.218,1.518,0,19.426,.701,1.057)
    m.box(black,3.369,2.258,0,11.812,.563,1.063)
    for(const u of drive)wheel(m,u,.803,true)
    for(const u of [5.759,8.674])wheel(m,u,.503)
    for(const s of sides)sideGear(m,s)
    boiler(m)
    cab(m)
    tender(m)
    prow(m)
  })
}

