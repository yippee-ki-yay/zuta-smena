import {survey,opening} from './ground.mjs'
import {setback} from '../../src/landmarks/setbacks.ts'
// Rear elevations seen over the parking lots, on both sides of Prote Mateje.
// The site at no. 10 has a blank mural wall followed by a recessed elevation
// with a pink plinth, four banks of ceramic screens and top-floor galleries.
import {pi,cos,sin,range} from './kit.mjs'
import {hip} from './savski-common.mjs'
import {sash,balcony,rear,cooler,plant,doorway} from './terazije-east-detail.mjs'
import {roofBox,unit,plate,valance} from './bulevar-detail.mjs'
import {facade,glass,band,disc,baguette,faces,glazing,topGear} from './slavija-east-kit.mjs'

const origin=[617.62,802.49]
const pm10=[[629.01,809.75],[637.38,816.63],[639.92,813.56],[663.89,833.25],[676.88,817.54],[657.24,801.4],[656.21,802.65],[651.76,798.99],[658.68,790.62],[660.76,788.11],[652.52,781.33],[650.43,783.86]].map(([x,z])=>setback(393230622,x,z))
const pm5=[[600.87,796.82],[613.13,806.88],[619.27,799.46],[607.06,789.38]]
const pm7=[[607.06,789.38],[619.27,799.46],[624.91,792.58],[612.67,782.62]]
const pm9=[[598.34,770.11],[607.48,777.53],[610.79,773.49],[616.03,777.75],[612.29,782.32],[612.67,782.62],[624.91,792.58],[632.24,783.62],[619.49,773.24],[614.73,769.46],[605.34,761.66]]
const back=[[585.43,759.27],[593.6,765.86],[599.21,758.96],[602.62,761.71],[605.35,758.34],[593.76,749.01]]

const white=0xd5d1be,ash=0x7f7c75
const screen=0x9c8a68,soot=0x4a4b4a
const blue=0x1e4061,cream=0xe3ded3,pale=0xc8c3b4
const turn=.687
function agedMural(m,w){
  m.wall(0xdfdad0,0,13.236,.048,w,23.553)
  const high=24.61
  const c=[0x858587,0xb3aaa8,0xc9ada9,0xbd7674,0xb36162,0xd5978b,0xb9a795,0xdbc98e,0xd8d2a0,0xc6bea7]
  const n=m.near?14:6
  for(let j=0;j<10;j++){
    const h=1.687
    for(let i=0;i<n;i++){
      const p=(x,y)=>[(w-.456)*(x/n-.5),high-y*h+(y>0&&y<10?2.377*(x/n-.5)+.267*sin(.73*x+1.38*y)-.391*cos(.684*y):0),.083]
      m.face(m.shade(c[j],.014),p(i,j+1),p(i+1,j+1),p(i+1,j),p(i,j))
    }
  }
  if(m.near)for(let j=0;j<21;j++){
    const x=(m.random()-.5)*(w-1.644),y=8.452+15.406*m.random()
    for(let k=0;k<7;k++){
      const r=.033+.158*m.random()
      const u=x+.95*(m.random()-.5),v=y+1.641*(m.random()-.5)
      const c=m.shade(0xc0bcaf,.09)
      m.face(c,[u-r*.83,v-.946*r,.116],[u+r,v-r*.341,.116],[u+.277*r,v+.709*r,.116],[u-r,v+.466*r,.116])
      if(k%3===0)m.tri(c,[u-r,v,.118],[u-.482*r,v-1.688*r,.118],[u+r,v-r*.347,.118])
    }
  }
  for(const s of faces){
    m.box(ash,s*(w*.5-.096),13.139,.093,.188,23.854,.264,'bd')
    m.box(white,s*(w*.5-.149),24.958,.119,.458,1.143,.319,'bd')
  }
}
function parkingFace(m,w,g){
  const h=25.248
  m.wall(0xb77f71,0,4.206,.038,w,4.041)
  m.wall(0xe3dfd3,0,15.624,.031,w,18.748)
  m.box(0x4b4644,0,6.208,.258,w,.148,.623,'b')
  m.box(0xdfd9cb,0,6.396,.266,w,.199,.631,'bd')
  // The base course is one inclined face between the two end grades.
  const left=g(-w/2,.168)+.482,right=g(w/2,.168)+.482
  const bandTop=x=>left+(right-left)*(x/w+.5)
  for(let i=0;i<11;i++){
    const x=(i-5)*2.707
    const small=i<2
    if(i===7)continue
    const width=small?.88:1.123
    const [y,h]=opening(m,x,small?5.131:4.529,.109,width,small?.779:1.407)
    const top=y+h/2
    const sill=Math.max(y-h/2,.12+Math.max(bandTop(x-width/2),bandTop(x+width/2)))
    if(top-sill>=.4)sash(m,x,(top+sill)/2,.109,width,top-sill,{parts:1,frame:soot,blinds:.12,color:0x222933,cross:false})
    if(m.near&&i%2===0)unit(m,x+.632,5.681,.12)
  }
  const step=(w-6.665)/4
  for(let j=0;j<4;j++){
    const x=-w*.5+6.584+(j+.5)*step
    m.box(0xa19275,x,10.73,.195,step-.57,5.36,.277,'bd')
    for(const k of faces)sash(m,x+k*step*.44,11.224,.353,.536,3.321,{parts:1,color:0x334653,frame:cream,blinds:0})
    if(m.near){
      for(let i=0;i<18;i++){
        const u=x-1.982+.231*i
        m.wall(m.shade(screen,.087),u,10.758,.36,.194,5.303)
        m.wall(0x665e4f,u-.094,10.752,.37,.049,5.287)
      }
      for(let i=0;i<22;i++)m.wall(0x6c6250,x,8.214+.239*i,.39,4.117,.037)
      if(j!==2)unit(m,x-1.306,8.817,.41)
    }
  }
  m.box(0xa19684,-w/2+3.336,10.526,.145,6.208,7.995,.272,'b')
  for(let j=0;j<3;j++){
    const y=7.744+j*2.731
    m.at(-w/2+3.343,0,.228,0,()=>glazing(m,5.883,y-.86,y+.934,4,1,.093))
    if(m.near)unit(m,-w*.5+5.108,y-1.166,.316)
  }
  for(let j=0;j<3;j++){
    const low=15.221+j*3.162
    m.at(0,0,.116,0,()=>glazing(m,w-.348,low+.17,low+1.947,20,1,.064))
    m.box(0x897e72,0,low+2.046,.224,w,.186,.459,'b')
    if(j>0){
      m.box(white,0,low+.241,.714,w,.443,1.033,'bd')
      m.box(ash,0,low-.063,.739,w,.164,1.039,'bd')
      if(m.near)range(18,-w*.47,w*.47,x=>m.wall(0x857969,x,low+.281,1.254,.051,.307))
    }
  }
  range(6,-w*.49,w*.49,(x,i)=>{
    const edge=i===0||i===5
    m.box(white,x,19.857,.481,.542,10.461,.917,'b')
    if(m.near&&!edge)m.box(0x675d53,x+.242,19.739,.952,.102,9.671,.163,'b')
    if(m.near&&i<5){
      m.wall(0x494744,x+2.632,23.367,.284,4.718,.246)
      if(i%2===1)unit(m,x+2.266,21.801,.327)
    }
  })
  m.box(white,0,h-.333,.67,w+.23,.527,1.608,'b')
  m.box(0x918977,0,h+.024,.698,w+.272,.168,1.601,'bd')
  band(m,0x898682,0,w,.168,g,.482,-.681)
}
function office(m){
  const h=25.248
  const {face,pts}=facade(m,origin,pm10)
  m.plan(0xc4bfb0,pts,-.145,h,0x7b7b76)
  face(0,w=>agedMural(m,w))
  face(1,w=>{
    m.wall(0x746d5f,0,14.122,.036,w,21.145)
    if(m.near)for(let i=0;i<6;i++)sash(m,0,5.575+3.188*i,.088,2.412,1.775,{parts:3,frame:cream,cross:false})
  })
  face(2,(w,g)=>parkingFace(m,w,g))
  face(11,(w,g)=>{
    // Long west elevation. Deep concrete eaves shade the continuous dark
    // window band. The entry steps rise with the street.
    m.box(0x89857d,0,4.776,.076,w,6.521,.195,'b')
    for(let i=0;i<5;i++){
      const y=9.073+i*3.334
      m.at(0,0,.024,0,()=>glazing(m,w-.156,y-.967,y+.69,Math.ceil(w/1.423),1,.083))
      m.box(0xaaa89f,0,y+1.311,.264,w,1.252,.639,'b')
      m.box(0x736f68,0,y+.739,.232,w,.094,.646,'b')
      if(m.near)range(8,-w*.45,w*.45,x=>m.wall(0x77746c,x,y+1.334,.607,.042,1.113))
    }
    const l=-w*.5+5.183
    const y=g(l)
    m.at(l,y,.231,0,()=>{
      doorway(m,0,0,.062,3.257,3.408,0x56585c)
      m.box(0x98917e,0,3.436,.712,6.477,.372,1.683)
      m.box(blue,0,3.172,.628,4.962,.192,1.283)
      plate(m,2.019,1.861,.125,'10')
    })
    for(let k=0;k<9;k++){
      const x=-w/2+1.604+k*3.836
      if(Math.abs(x-l)<3.299)continue
      sash(m,x,5.311,.164,2.667,2.154,{parts:3,frame:0x5d5f56,cross:false,blinds:.219})
    }
    if(m.near)for(const k of [-.493,.493])m.rod(0x746f65,[w*k,g(w*k),.499],[w*k,h,.499],.085,6)
    m.box(pale,0,h-.232,.467,w+.197,.618,1.169,'bd')
  })
  for(let i of [3,4,6,7,9]){
    face(i,w=>{
      if(w<5)return
      const n=Math.max(2,Math.round(w/3.927))
      range(n,-w/2+w/(2*n),w/2-w/(2*n),x=>{
        for(let j=0;j<6;j++){
          const y=6.948+j*3.081
          glass(m,x,y,.068,2.773,1.766,m.shade(0x4b545a,.151))
          if(m.near){
            for(let v of [-.509,.504])m.wall(cream,x+v,y,.102,.062,1.772)
            if(m.random()<.11)unit(m,x-.557,y-1.069,.043)
          }
        }
      })
    })
  }
  m.at(629.01-origin[0],h,809.75-origin[1],turn,()=>{
    roofBox(m,4.717,0,-22.71,5.614,7.831,1.583,0x9d9688)
    roofBox(m,21.83,0,-13.325,13.631,6.613,2.052,0xa29a8d)
    topGear(m,34.45,0,-9.321,5.516,1.173,3.776)
    if(!m.near)return
    range(11,2,40.671,x=>m.rod(ash,[x,.033,-5.75],[x,1.48,-5.75],.044,5))
    for(let k of [.6,1.433])m.rod(ash,[2,k,-5.75],[40.671,k,-5.75],.039,5)
  })
}


function cottage(m){
  const {face,pts}=facade(m,origin,pm5)
  const h=6.427
  m.dressed(()=>m.plan(0xc0aca2,pts,-2.266,h,0x944f3c),3)
  face(0,(w,g)=>{
    m.wall(0xd2c5b3,0,2.557,.021,w,7.365)
    m.box(0xd9ccc2,0,6.457,.163,w+.244,.332,.478,'b')
    m.box(0xa39888,0,5.853,.146,w,.169,.329,'b')
    m.box(0x8d8473,0,2.437,.108,w,.142,.244,'b')
    m.box(0x9d9688,0,.472,.094,w,.129,.304,'b')
    m.tri(0xcebcad,[w*.5-5.774,6.38,.028],[w*.5,6.38,.028],[w*.5-2.687,7.896,.028])
    m.box(0x817564,w*.5-2.741,6.914,.066,.478,.743,.071,'b')
    if(m.near){
      for(let u of [-7.419,-3.918,2.107,5.016,7.547]){
        m.box(0xc7beae,u,3.759,.099,.166,5.517,.191,'bd')
        if(u<0){
          m.wall(0xada196,u+1.46,4.616,.082,.472,.476)
          m.wall(0x6a6458,u+1.46,4.619,.097,.305,.348)
        }
      }
      // Layered paint and looping tags at the foot of the long blind wall.
      for(let i=0;i<4;i++){
        const x=-6.066+i*3.612,y=g(x)+.834
        const c=m.shade(0x584f49,.123)
        const stroke=(u,v)=>[x+u+v*.264,y+v,.204+i*.008]
        for(let k=0;k<4;k++){
          const u=-1.023+k*.647
          if(k%2===i%2){
            for(let j=0;j<11;j++){
              const p=t=>stroke(u+.366*cos(t*pi*.182),.462*sin(t*pi*.182))
              baguette(m,c,p(j),p(j+1),.046)
            }
            continue
          }
          const a=[[u-.348,-.188],[u+.185,.541],[u+.424,.043],[u-.21,.025],[u-.308,-.467],[u+.381,-.261]]
          for(let j=0;j<a.length-1;j++)baguette(m,c,stroke(...a[j]),stroke(...a[j+1]),.043)
        }
        baguette(m,c,stroke(-1.352,-.634),stroke(1.542,-.437),.036)
        if(i%2)disc(m,c,x+1.473,y+.36,.216,.076,8)
      }
    }
    band(m,0x7d7568,0,w,.19,g,.524,-.368)
    m.rod(0x72736c,[w*.5-.118,g(w*.5),.216],[w*.5-.118,h,.216],.059,6)
  })
  face(1,(w,g)=>{
    const x=-3.309
    doorway(m,x,g(x),.126,1.986,2.787,0x5c4437)
    plate(m,x+1.211,g(x)+1.739,.217,'5')
    for(let u of [-.646,2.758]){
      for(const y of [1.127,4.217]){
        m.box(0xb8ad9c,u,y,.091,2.296,2.476,.223,'b')
        sash(m,u,y,.237,1.811,1.836,{frame:0xe8dfd6,cross:true,blinds:.244})
        if(m.near)m.box(white,u,y+1.115,.224,2.259,.187,.384,'b')
      }
    }
    sash(m,x,4.315,.123,1.516,1.897,{frame:cream,cross:true,blinds:.671})
    if(m.near)unit(m,.803,2.565,.061)
    m.box(corniceColor,0,2.589,.081,w,.195,.256,'b')
    m.box(white,0,h-.185,.204,w,.399,.436,'b')
    if(m.near)for(let j=0;j<16;j++)m.box(white,-4.483+.597*j,5.961,.213,.212,.265,.232,'b')
  })
  m.at(600.87-origin[0],h,796.82-origin[1],turn,()=>{
    m.dressed(()=>hip(m,0xb1644d,7.971,0,-4.761,16.183,9.935,2.773,3.652),6)
    m.box(0xab8d71,4.671,1.794,-4.251,.857,2.787,.791,'d')
    m.box(0x685949,4.671,3.214,-4.251,.976,.184,.918,'d')
  })
}
const corniceColor=0xab9f8c
function garage(m){
  const {face,pts}=facade(m,origin,pm7)
  const h=4.097
  m.plan(0x938576,pts,-1.716,h,0x60635d)
  face(1,(w,g)=>{
    m.box(0x6b6456,0,h,.121,w+.25,.357,.396,'b')
    for(const x of [-2.321,2.278]){
      const bottom=g(x)
      m.box(0x615b4f,x,1.891,.045,3.633,3.486,.162,'b')
      m.wall(0x565959,x,1.847,.145,3.425,3.283)
      if(m.near)for(let j=0;j<15;j++)m.wall(0x858784,x,bottom+.144+j*.188,.174,3.219,.057)
      m.box(0x464846,x,bottom+.133,.164,3.455,.152,.177,'bd')
    }
    m.box(blue,.024,2.214,.166,.577,.582,.095,'b')
    plate(m,.013,2.224,.224,'7')
  })
}
function ivy(m,w,h){
  const c=0x394f29
  for(let i=0;i<13;i++){
    const x=(i-6)*w/13,top=h-1.423-1.697*(.5+.5*sin(i*2.613))-.265*i
    m.wall(m.shade(c,.063),x,(top+4.113)*.5,.181,w/13+.012,top-4.113)
    if(!m.near)continue
    for(let k=0;k<9;k++){
      const y=top-(top-4)*k/9
      const r=.46+.34*m.random()
      m.ball(m.shade(0x43582c,.123),x-.239+m.random()*.516,y,.126,r,1.14*r,r*.454,5,2)
    }
  }
}
function apartments(m){
  const {face,pts}=facade(m,origin,pm9)
  const h=17.76
  m.dressed(()=>m.plan(0xbda58f,pts,-2.941,h,0x8a7766),9)
  for(let i of [0,1,2,5,6]){
    face(i,(w,g)=>{
      const onStreet=i===6
      const n=i===0?4:i===6?3:i===5?5:1
      m.box(pale,0,h-.29,.171,w+.099,.425,.497,'b')
      if(i===5){
        m.wall(0xede3d7,0,h*.506,.091,w,h-.447)
        m.at(-3.594,0,0,0,()=>ivy(m,7.643,h))
        m.wall(0x948375,-.137,11.936,.229,1.713,10.637)
        if(m.near)range(3,8.611,15.594,y=>sash(m,-.115,y,.254,1.178,1.728,{frame:0xd8d3c4,blinds:.431}))
        m.rod(0x79715f,[w*.5-.119,4,.17],[w*.5-.119,h,.17],.071,6)
        return
      }
      range(n,-w/2+w/(2*n),w/2-w/(2*n),(x,k)=>{
        const bal=onStreet&&k===1||i===0&&k===0
        const bay=onStreet&&k===2
        const d=bay?.364:.043
        if(bay)m.box(0xc3b7a2,x,10.642,.139,w/n-.087,13.06,.379,'b')
        for(let j=0;j<5;j++){
          const y=onStreet?2.399+3.089*j:1.14+3.328*j
          if(onStreet&&j===0&&k===0)continue
          const parent=bal&&j!==0
          const trim=m.random()<.566?white:0x796553
          sash(m,x,y-(parent?.223:0),d,w/n*.669,parent?2.419:1.808,{parts:onStreet?3:2,cross:false,frame:trim,blinds:.649})
          if(parent){
            balcony(m,x,y-1.444,.136,w/n-.256,.884,soot,.962)
            if(m.near&&j===2)valance(m,x,y+1.012,.19,w/n-.152,.976,0x72613d)
            if(m.near&&j%2===1)plant(m,x-.496,y-1.316,.746,.188)
          }else if(m.near&&m.random()<.312)cooler(m,x+.45,y-1.16,d)
        }
      })
      if(onStreet){
        const x=-w/3
        doorway(m,x,g(x),.161,2.076,2.962,0x473f37)
        plate(m,x+1.324,g(x)+1.963,.207,'9')
      }
      for(let j=0;j<5;j++)m.box(0xa09786,0,3.931+3.081*j,.108,w,.109,.278,'b')
      band(m,0x756c5e,0,w,.205,g,.554,-.221)
    })
  }
  m.at(600.87-origin[0],h,796.82-origin[1],turn,()=>{
    m.dressed(()=>hip(m,0x9b5b45,7.808,0,-24.337,16.224,11.774,2.621,2.416),6)
    m.dressed(()=>hip(m,0xac6f54,-12.957,0,-24.516,11.853,10.737,2.154,1.125),6)
    for(let u of [-15.487,1.974,5.34,14.283])m.box(corniceColor,u,1.374,-26.47,.794,3.47,.98,'d')
  })
}
function eightA(m){
  const {face,pts}=facade(m,origin,back)
  const h=11.411
  m.dressed(()=>m.plan(0x9f7868,pts,-4.44,h,0x7b6b54),3)
  for(let i of [0,1,5])face(i,(w,g)=>{
    m.box(0xb9a18b,0,h-.263,.197,w+.216,.538,.452,'b')
    const n=i===0?3:2
    for(let j=0;j<4;j++){
      const y=-.801+j*3.164
      range(n,-w/2+w/(2*n),w/2-w/(2*n),(x,k)=>{
        sash(m,x,y,.113,1.571,1.953,{blinds:.918,frame:0xb49b86,cross:true,blindCol:cream,color:0x46525b})
        if(m.near&&j===1&&k===0)unit(m,x+.882,y-1.111,.162)
        if(m.near)m.wall(0x9d836f,x,y+1.112,.171,1.822,.158)
      })
    }
    if(m.near)for(let k=0;k<4;k++)m.wall(0x5b4d43,-w*.36+w*.237*k,10.254,.11,.657,.73)
    band(m,0x7d6958,0,w,.217,g,.49,-.234)
  })
  rear(m,pts,[[4,5]],4,3.186,-.547)
  m.at(593.652-origin[0],h,757.915-origin[1],turn,()=>{
    roofBox(m,-.734,0,.047,5.171,3.415,1.592,0xa48b73)
    if(m.near)m.rod(0x5e4e47,[.148,.147,-2.624],[.148,5.747,-2.624],.047,5)
  })
}
export default function parkingCourt(m){
  survey(m,...origin)
  office(m)
  cottage(m)
  garage(m)
  apartments(m)
  eightA(m)
}

