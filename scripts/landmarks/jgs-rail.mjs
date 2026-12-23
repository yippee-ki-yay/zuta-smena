import {site,edges,door,glass,ink,lamp,pi,sides,white,silver,cream,amber,steel,dark,blue,rubber,red} from './jgs-kit.mjs'
import {axis,level,islands,viaduct} from './jgs-rail-kit.mjs'

const stone=0xadb3b1,cobalt=0x124378,glassBlue=0x344e5b

// Passenger entrance tucked beneath Bulevar heroja sa Košara. Its existing
// elevated carriageways are generated independently of the landmark.
function annex(m,s){
  const hall=s.building(973255130).p
  m.plan(steel,hall,-1.63,3.804,stone)
  edges(m,hall,(i,w)=>m.at(0,-.48,0,0,()=>{
    if(!m.near){
      m.wall(cobalt,0,3.618,.19,w,.864)
      glass(m,glassBlue,0,1.645,.101,w-.355,2.97)
      return
    }
    const n=i%2?14:12,d=w/n
    m.box(cream,0,3.894,.058,w,.712,.264,'bd')
    m.box(cobalt,0,3.332,.134,w,.467,.206,'b')
    for(let j=0;j<n;j++){
      const x=d*(j+.5-n/2)
      if(i%2&&(j===6||j===7)){
        door(m,x,.169,2.734,2.246)
      }else{
        glass(m,glassBlue,x,1.615,.113,d-.127,2.835)
        if(m.near){
          m.wall(silver,x,1.363,.161,d-.119,.066)
          m.wall(silver,x,2.561,.161,d-.119,.066)
          if(j%3===0)lamp(m,0x8f8973,x,2.793,.175,d*.78,.059)
        }
      }
    }
    if(i%2){
      m.box(cobalt,0,3.828,.47,15.61,.812,.246,'b')
      ink(m,'БЕОГРАДСКА АУТОБУСКА СТАНИЦА',0,3.853,.626,14.2,.459,white)
      m.box(dark,0,3.064,1.145,17.14,.167,2.323)
      lamp(m,white,0,3.043,2.317,16.92,.064)
      if(m.near){
        for(const d of sides){
          m.box(blue,d*6.723,1.461,1.995,.138,3.243,.157,'dt')
          m.box(cobalt,d*12.826,3.465,.272,7.555,.915,.312,'b')
          ink(m,d===1?'ПРОДАЈА КАРАТА':'ИНФОРМАЦИЈЕ',d*12.826,3.456,.461,6.67,.443,white)
          m.box(cream,d*4.244,1.665,.168,1.088,1.589,.216,'b')
          m.wall(cobalt,d*4.244,2.268,.29,.997,.199)
          for(let k=0;k<8;k++)m.wall(steel,d*4.244,1.119+k*.119,.3,.763,.034)
        }
      }
    }else{
      ink(m,'БАС',0,3.85,.225,4.02,.545,blue)
      if(m.near)door(m,4.58,.16)
    }
  }))
  // Concourse canopy including its two long rooflights. This is a roof
  // relation with holes and no walls, so leave the passages open.
  const roof=s.building(-18099488).p
  const voids=[[[-34.9,37.9],[-30.2,40.9],[-14.5,16.8],[-19.2,13.8]],
    [[-24.2,44.8],[-21.2,46.7],[-5.5,22.6],[-8.5,20.7]]]
  m.plan(stone,roof,3.863,4.662,cream,voids)
  for(const aperture of voids)m.reflect(()=>m.plan(0x4d7485,aperture,4.42,4.517))
  m.at(0,0,0,axis,()=>{
    for(const x of [-14,-3,6,13])for(const z of [17.08,33.3,50.2]){
      m.box(stone,x,1.434,z,.487,5.276,.451,'td')
      if(m.near)m.box(blue,x,3.702,z,.715,.376,.758,'t')
    }
    for(const x of [-14,-3,6,13]){
      m.box(silver,x,3.889,33.29,.473,.193,35.3)
      if(m.near)for(const z of [25.14,41.36]){
        m.lit(()=>m.box(0xffedca,x,3.733,z,.217,.093,5.16))
      }
    }
    for(const z of [17.08,33.3,50.2])m.box(stone,-.5,3.954,z,30.36,.46,.352)
  })
  const toilet=s.building(1319101271).p
  m.plan(0xbfc3bd,toilet,-1.58,4.554,stone)
  edges(m,toilet,(i,w)=>{
    m.box(blue,0,3.88,.064,w,.457,.167,'b')
    if(i===3||i===1){
      door(m,0,.146,2.428,1.576)
      m.box(cobalt,0,3.155,.209,3.423,.846,.216)
      ink(m,'WC',0,3.16,.344,1.432,.524,white)
    }else if(i===0){
      for(let j=-5;j<=5;j++)glass(m,glassBlue,j*2.555,2.928,.127,2.37,1.01)
    }
  })
}

function stationRoof(m,z,w,j){
  const x=3.16,len=101.2,under=4.193,crest=4.81
  m.at(x,0,z,0,()=>{
    // Wide shallow inverted-V folds with visible white steel ribs.
    for(const d of sides){
      const a=[-len/2,under,.02*d],b=[len/2,under,.02*d]
      const c=[len/2,crest,d*w/2],e=[-len/2,crest,d*w/2]
      m.face(d===1?steel:cream,a,b,c,e)
      m.face(d===1?cream:steel,b,a,e,c)
      m.box(cream,0,crest+.027,d*w/2,len+.24,.223,.216)
      m.box(white,0,under+.04,d*.153,len,.19,.327)
      if(m.near){
        for(let k=-5;k<=5;k++)m.lit(()=>m.box(0xffedc7,k*9.2,4.219,d*w*.195,5.8,.081,.134))
      }
    }
    for(let i=-5;i<=5;i++){
      if(!m.near&&i%2===0)continue
      const x=i*9.974
      m.box(white,x,2.525,0,.253,3.81,.322,'td')
      if(m.near){
        for(const d of sides)m.rod(white,[x,3.613,0],[x,4.757,d*.494*w],.139,4)
        m.box(steel,x,.908,0,.48,.557,.54,'d')
        if(i%2===0&&i!==0){
          m.box(blue,x,3.329,0,.775,.77,.49)
          for(const d of sides)m.at(x,3.329,.273*d,d===1?0:pi,()=>{
            ink(m,String([1,2,4,6][j]),0,0,0,.557,.532,white)
          })
        }
      }
    }
    if(j===0||j===3){
      const d=j===0?-1:1
      for(const col of [-2,2])m.at(col*9.974,2.691,d*.278,d===1?0:pi,()=>{
        m.box(cobalt,0,0,0,9.076,1.415,.251)
        ink(m,'НОВИ БЕОГРАД',0,.296,.162,8.11,.54,white)
        ink(m,'NOVI BEOGRAD',0,-.33,.162,6.749,.377,white)
      })
    }
    // Stair and lift headhouses, with a low parapet between the two.
    m.box(steel,-9,1.852,0,3.25,2.687,2.4,'d')
    m.box(stone,-3,1.16,0,8.97,1.109,2.341,'d')
    if(m.near)for(const d of sides)m.at(-9,1.927,d*1.26,d===1?0:pi,()=>{
      glass(m,0x4a6871,0,0,0,2.95,1.983)
    })
  })
}

function train(m){
  // Four articulated silver/red electric commuter units. The waist line
  // and vestibule doors stay continuous around the curved driving cab.
  const win=0x26343b
  for(let j=0;j<4;j++){
    m.at(21.4*(j-1.5),0,0,0,()=>{
      if(!m.near){
        m.box(cream,0,2.011,0,21.236,3.448,2.896,'d')
        for(const d of sides)m.at(0,0,d*1.462,d===1?0:pi,()=>{
          m.wall(red,0,1.073,.012,21.236,.599)
          glass(m,win,0,2.47,.011,21.116,1.233)
        })
        return
      }
      m.box(steel,0,.86,0,19.45,.684,2.24,'t')
      m.box(cream,0,2.211,0,20.948,2.841,2.891,'d')
      m.box(stone,0,3.704,0,20.883,.223,2.333,'d')
      m.box(steel,-.46,3.968,0,5.64,.36,1.889,'d')
      if(j!==3)m.box(rubber,10.697,2.213,0,.534,2.696,2.716)
      for(const d of sides)m.at(0,0,d*1.45,d===1?0:pi,()=>{
        m.wall(red,0,1.098,.018,20.881,.597)
        m.wall(red,0,3.448,.025,20.925,.293)
        glass(m,win,0,2.548,.035,20.872,1.225)
        if(!m.near)return
        for(let i=-5;i<=5;i++)m.wall(dark,1.911*i,2.54,.066,.146,1.208)
        for(const side of sides){
          const x=side*6.733
          m.wall(red,x,2.063,.088,1.583,2.69)
          for(const p of sides)glass(m,win,x+p*.344,2.416,.112,.513,1.173)
          m.wall(dark,x,2.092,.134,.051,2.408)
          m.box(rubber,x,.583,-.704,3.354,.819,1.06)
        }
      })
    })
  }
  if(!m.near)return
  for(const d of sides)m.at(d*42.516,0,0,d===1?-pi/2:pi/2,()=>{
    m.box(red,0,1.846,1.024,2.865,2.051,2.353)
    m.face(win,[-1.411,2.437,2.208],[1.411,2.437,2.208],[1.336,3.623,.104],[-1.336,3.623,.104])
    for(const h of sides){
      const A=[h*1.436,2.438,2.208],B=[h*1.436,2.438,.033],C=[h*1.336,3.627,.033]
      m.tri(0xac2533,A,h>0?B:C,h>0?C:B)
      lamp(m,d===1?white:red,h*.92,1.801,2.24,.562,.247)
    }
    m.box(dark,0,1.091,2.344,1.128,.537,.648)
  })
}

export default function rail(m){
  const s=site(m,-3364,336)
  annex(m,s)
  m.at(0,level(-3364,336),0,axis,()=>{
    viaduct(m,-158,110.6,[-135,-106,-78,-50,-24,1,26,48,95,107],[-156,-102,-54,59,103])
    islands.forEach(([z,w],i)=>stationRoof(m,z,w-.21,i))
    m.at(-42,0,7.2,0,()=>train(m))
    for(const side of sides)m.at(69.71,-.365,side===1?14.82:-43.36,side===1?0:pi,()=>{
      m.box(cobalt,0,0,0,19.427,1.894,.359)
      ink(m,'НОВИ БЕОГРАД',0,.061,.201,17.247,1.027,white)
      lamp(m,amber,0,-.754,.217,18.847,.067)
    })
  })
}
