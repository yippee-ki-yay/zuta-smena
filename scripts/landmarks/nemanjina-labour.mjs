import {scene,hull,edge,pi,sin,cos,tint,sides,indexed,pane,frieze,pilaster,shop,doors,stairs,flag,sign,plaque,condenser} from './nemanjina-common.mjs'

// The five separate addresses on the final block before Slavija.
// Each shop and vestibule is stepped to its own pavement elevation.
const ochre=0xa28a6f,warm=0xc8b7a1,glass=0x62707c,iron=0x302e2c,stone=0x9c8877
function posters(m,x,y,z,n=3){
  m.box(iron,x,y,z,.886*n+.084,1.453,.118,'b')
  if(!m.near)return
  indexed(n,.849*n,(q,i)=>{
    const c=[0x9a2732,0xe8a146,0x355276,0xd5c7a3][i%4]
    m.wall(c,x+q,y,z+.071,.775,1.283)
    m.wall(tint(c,.62),x+q,y+.018,z+.079,.702,.864)
    m.rod(0xdfb991,[x+q,y+.171,z+.086],[x+q,y+.171,z+.102],.146,7,.134,true)
    m.tri(0x302d3b,[x+q-.282,y-.388,z+.107],[x+q+.248,y-.388,z+.107],[x+q,y+.142,z+.107])
    for(let j=0;j<3;j++)m.wall(0xeee0c1,x+q,y-.387-.061*j,z+.113,.619-.085*j,.027)
  })
}
function academy(m,w,side=false){
  const n=side?5:11,cream=0xbca58b
  m.dressed(()=>{
    m.box(0x8f806e,0,1.283,-.181,w+.016,5.961,.421,'btd')
    m.box(ochre,0,14.494,-.152,w+.02,20.588,.369,'btd')
  },2)
  if(m.near)indexed(11,6.034,u=>m.wall(0x63584d,0,u+1.339,.067,w,.023))
  frieze(m,cream,0,4.292,w+.097,.332,.095,.481)
  frieze(m,cream,0,21.167,w+.218,.429,.038,.627)
  frieze(m,0xa79884,0,24.724,w+.61,.584,.114,.846)
  indexed(n,w,(x,i,b)=>{
    for(let j=0;j<5;j++){
      const h=j===0?3.396:2.347
      const y=j===0?6.778:7.401+3.801*j
      pane(m,x,y,.164,1.936,h,cream,glass,{lit:(3*i+7*j)%19===1,sill:false})
      if(m.near){
        for(const s of sides)m.wall(cream,x+s*.493,y,.229,.058,h)
        frieze(m,0x726456,x,y-h*.5-.089,2.263,.218,.162,.417)
        if((i*27+j*13)%12===3)condenser(m,x+.969,y-h*.5-.631,.306,0xccc6be,true)
      }
    }
    if(i<n-1)pilaster(m,x+b*.5,4.396,.137,16.533,.387,cream)
    if(!side&&i!==1&&i!==6){
      m.wall(0xb4a28d,x,1.31,.142,2.432,2.637)
      if(m.near){
        m.wall(0x766f62,x,1.336,.168,2.034,2.31)
        m.wall(i%2?0xe2d79e:0xddcfba,x,1.336,.179,1.558,1.963)
        m.wall(i%2?0x5b5e48:0x626357,x,1.574,.185,1.183,.886)
      }
    }
    if(m.near&&i%2===1)m.box(0x827666,x,21.818,.234,.647,.321,.537,'b')
  })
  if(side){
    for(const x of [-6.469,.534])doors(m,x,.113,.166,2.173,2.917,0x2f2824)
    for(const x of [-3.027,4.514])posters(m,x,1.677,.327)
    m.box(cream,-2.962,3.51,.362,9.121,.216,.761,'b')
    for(const x of [-5.904,.389])m.box(cream,x,3.361,.429,.461,.396,.546,'b')
    plaque(m,-8.784,2.851,.28,'С МАРКОВИЋА',1.511,.568,0x284d86)
    return
  }
  for(const [x,y] of [[-15.619,1.104],[3.754,.123]]){
    doors(m,x,y,.184,2.167,2.704,iron)
    m.box(0x383339,x,y+2.994,.265,3.993,.743,.286,'b')
    if(m.near){
      m.lit(()=>sign(m,0xf9e5bc,'АКАДЕМИЈА 28',x,y+2.84,.423,.293,.171,0,.983))
      for(const s of sides)m.rod(iron,[x+1.627*s,y+3.157,.16],[x+1.627*s,y+3.681,.791],.036,4)
      posters(m,x+3.76,y+1.636,.351)
    }
    stairs(m,x,y,.201,2.318,3,.141,.251)
  }
  m.box(0x625a51,0,4.539,.481,16.047,.471,1.171,'b')
  if(m.near)indexed(9,15.562,x=>m.rod(0x38312b,[x,3.937,.163],[x,4.321,.997],.116,5,.078))
}
function social(m,w,n,front){
  const red=0x8d5246,cream=0xcfb597
  m.wall(0x2d3838,0,1.967,.082,w,5.152)
  m.dressed(()=>m.box(red,0,16.966,.548,w,24.228,1.318,'b'),9)
  for(let j=0;j<7;j++)indexed(n,w,(x,i,b)=>{
    const y=6.643+j*3.392
    m.wall(cream,x,y-.917,1.233,1.417,.924)
    m.wall(0x63564c,x,y-.919,1.246,1.021,.733)
    pane(m,x,y+.709,1.244,b-.147,1.662,iron,glass,{lit:(i*3+13*j)%18===1,sill:false,split:false})
    if(!m.near)return
    m.wall(iron,x,y+.716,1.328,.097,1.731)
    // The renovation removes exterior condenser units from this facade.
  })
  indexed(n,w,(x,i,b)=>{
    m.box(iron,x-b*.5,16.87,1.311,.129,23.997,.187,'b')
    pane(m,x,2.644,.108,b-.141,3.416,iron,0x445456,{sill:false})
  })
  m.box(iron,0,29.062,.649,w+.151,.313,1.724,'b')
  m.box(0x544f46,0,4.958,.632,w+.151,.217,1.736,'b')
  indexed(Math.round(n*.5),w,x=>m.drum(red,x,2.294,1.187,.301,5.214,m.near?11:6))
  if(!front)return
  m.box(0x493832,0,.254,1.087,w-.577,.975,2.148,'b')
  stairs(m,0,.728,2.157,w-.622,6,.158,.263)
  doors(m,2.968,.748,.275,3.056,3.54,0x293332)
  if(m.near){
    for(const x of [-4.363,3.766,8.804]){
      m.wall(0xf8f2da,x,2.46,.279,.748,.45)
      for(let i=0;i<4;i++)m.wall(0x403935,x,2.533-.053*i,.296,.532,.018)
    }
    for(const x of [-10.59,-6.582,-2.693,6.867,10.279]){
      m.rod(0xb7b8af,[x,1.687,2.029],[x,.795,3.64],.046,6)
      for(const [a,b] of [[2.029,1.687],[3.64,.795]])m.rod(0xb7b8af,[x,b-1.001,a],[x,b,a],.032,5)
    }
  }
  plaque(m,2.963,4.492,.163,'ПИО',2.34,.439,0x234c6a)
  m.box(0xc1b9aa,8.682,1.828,.468,1.432,2.176,.623,'b')
  m.wall(0x415566,8.682,2.247,.788,.818,.417)
  m.wall(0xffb829,8.682,3.244,.821,1.917,.582)
  if(m.near)sign(m,0x263e76,'БАНКА',8.682,3.097,.836,.279)
}
function housing(m,w,n,floors,tone,modern=false,plain=false){
  const start=modern?3.582:4.156
  m.dressed(()=>m.box(tone,0,start+floors*1.684,-.063,w+.022,floors*3.366,.234,'btd'),2)
  indexed(n,w,(x,i,b)=>{
    for(let j=0;j<floors;j++){
      const y=start+1.687+j*3.365
      pane(m,x,y,.133,b*(modern?.65:.561),modern?1.568:1.913,0xbcb8af,glass,{sill:!modern,lit:(i*7+3*j)%23===1})
      if(!m.near)continue
      if(!plain&&(11*i+j*13)%16===1)condenser(m,x-b*.29,y-1.235,.158)
      if(modern&&i%4===3)m.wall(0x958879,x+b*.476,y,.089,.052,3.344)
    }
  })
  if(modern&&m.near)indexed(floors,floors*3.366,y=>m.wall(0x776b61,0,start+floors*1.683+y,.107,w,.037))
  frieze(m,0xb8ab9a,0,start+3.366*floors,w+.373,.283,.046,.491)
  if(!modern)frieze(m,0x978b7d,0,start,w+.374,.303,.042,.563)
}
function bakery(m,x){
  // Barrel sign above a separate arch of scrolled iron, flower baskets and
  // a warm brass-framed display. The smaller left door adjoins the counter.
  m.at(x,0,.293,0,()=>{
    const brass=0xe0b474,copper=0x6b3b28,steel=0x4a3328
    const glow=0xf9bb65
    m.box(0x483025,0,1.288,-.053,4.852,5.34,.294,'b')
    m.box(0x362419,-1.492,1.356,.15,1.642,2.481,.156,'bd')
    m.reflect(()=>m.wall(0x563523,-1.505,1.349,.237,1.48,2.248))
    m.box(0x432a22,.874,1.334,.138,3.126,2.529,.246,'b')
    m.reflect(()=>m.wall(0x673d1e,.874,1.628,.272,2.901,1.63))
    m.box(0x56311e,0,2.621,.247,4.761,.351,.251,'b')
    m.box(0xbc8f50,0,2.433,.232,4.766,.066,.623,'b')
    m.box(0xc29354,-.666,1.326,.249,.086,2.292,.113,'b')
    stairs(m,-1.48,.099,.277,1.561,2,.111,.218)
    if(m.near){
      m.lit(()=>{
        sign(m,brass,'ПЕКАРА',-1.5,2.522,.392,.181,.157,0,1.048)
        sign(m,brass,'ТРПКОВИЋ',.843,2.516,.392,.211,.158,0,1.079)
        m.wall(0xffcb73,.832,2.311,.312,2.878,.136)
      })
      m.rod(brass,[-1.957,.883,.284],[-1.957,1.42,.284],.038,5)
      for(let j=0;j<3;j++){
        const y=.805+.438*j
        m.box(copper,.878,y,.364,2.966,.074,.246,'b')
        m.lit(()=>m.wall(0xffc780,.873,y+.014,.49,2.927,.035))
        indexed(7,2.842,(a,k)=>{
          const color=[0xc67b3c,0xf4c173,0xe1a657,0xbe6f34]
          m.ball(color[(k+2*j)%4],.88+a,y+.116,.388,.164,.085+.01*k,.11,6,3,0,.114)
          if(k%3===1)m.ball(color[j],.88+a,y+.252,.387,.162,.096,.094,6,3,0,-.142)
        })
      }
      m.wall(0x35251c,.888,.504,.284,2.963,.462)
      indexed(8,4.635,u=>m.wall(0x976947,u,3.327,.163,.038,.934))
    }
    const n=m.near?24:6
    for(let j=0;j<n;j++){
      const a=-pi/2+pi*j/n,b=-pi/2+pi*(j+1)/n
      const v=(a,y,r=1.834)=>[2.293*sin(a),y,.388+r*cos(a)]
      m.face(copper,v(a,3.69),v(b,3.69),v(b,4.345),v(a,4.345))
      m.tri(0x805540,[0,3.68,.387],v(b,3.676),v(a,3.676))
      m.tri(0x754c2c,[0,3.659,.387],v(a,3.659),v(b,3.659))
      for(const y of [3.702,4.346])m.rod(brass,v(a,y),v(b,y),.035,4)
      if(m.near&&j%2===0){
        m.rod(steel,v(a,4.355),v(a,4.604,2.037),.023,4)
        m.lit(()=>m.ball(glow,...v(a,4.543,2.059),.056,.081,.056,6,3))
      }
    }
    if(!m.near)return
    const word='ПЕКАРА'
    for(let i=0;i<word.length;i++){
      const a=(i-2.5)*.231+(i<3?-.103:.103)
      m.at(2.326*sin(a),3.822,.398+1.861*cos(a),-a,()=>m.lit(()=>sign(m,0xffd083,word[i],0,0,.013,.397,.193)))
    }
    m.rod(0xe4c182,[0,4.033,2.201],[0,4.033,2.348],.344,10,.364,true)
    m.rod(0x703622,[0,4.033,2.352],[0,4.033,2.387],.302,10,.307,true)
    sign(m,brass,'190',-.068,3.982,2.397,.12,.158)
    // The last digit of 1905 uses a squared enamel stroke.
    for(const y of [3.983,4.042,4.1])m.wall(brass,.201,y,2.397,.098,.02)
    for(const s of sides)m.wall(brass,.201-s*.039,4.042+s*.029,2.397,.019,.059)
    m.arch(steel,0,2.801,2.413,2.441,.924,.061,.068,18)
    m.arch(copper,0,2.911,2.359,2.196,.722,.052,.056,18)
    m.rod(steel,[-2.353,2.882,2.379],[2.353,2.882,2.379],.041,5)
    // Mirrored curls trace the curved underside of the fanlight.
    for(const s of sides){
      const x=2.258*s
      m.rod(steel,[x,2.203,.147],[x,3.197,2.298],.054,5)
      m.rod(steel,[x,3.861,.138],[x,3.916,1.195],.041,5)
      m.rod(steel,[x,3.588,.17],[x,2.883,2.388],.04,5)
      m.rod(steel,[x,3.619,.182],[x,4.491,1.372],.031,5)
      m.drum(copper,x,2.873,2.32,.241,.161,5,.104)
      m.drum(steel,x,2.393,2.32,.081,.137,5,.168)
      m.lit(()=>m.drum(0xffad3b,x,2.628,2.32,.146,.364,5,.201))
      for(let k=0;k<4;k++){
        const X=.266+k*.488,H=.378-.034*k
        for(let j=0;j<14;j++){
          const v=i=>{
            const t=i*.67,R=1-i/17
            return [s*(X+R*.275*cos(t)),2.897+H*(1+R*sin(t)),2.338]
          }
          m.rod(copper,v(j),v(j+1),.021,4)
        }
      }
      m.box(0x5e3b2a,s*1.186,2.913,1.21,1.672,.19,.206,'b')
      for(let j=0;j<8;j++){
        const k=s*(.52+j*.192),h=3+.126*sin(7*j)
        m.ball(j%2?0x637341:0x4e5c33,k,h,1.248,.159,.131,.101,5,3)
        m.ball([0xb74938,0xd58a22,0xd9c565][j%3],k-.042,h+.086,1.309,.084,.072,.076,5,3)
      }
    }
    m.rod(0x5e5e59,[1.765,4.019,.261],[1.874,7.454,2.49],.042,6)
    flag(m,1.874,7.358,2.49,.148,2.831)
  })
}
function no32(m,w){
  housing(m,w,7,5,0xbaab98)
  bakery(m,-7.164)
  shop(m,-1.018,-.064,.13,6.627,'ПРАВИ ЛЕСКОВАЧКИ РОШТИЉ',0x763523,0xffebb8,'bakery',3.911)
  doors(m,-10.885,.011,.217,1.762,3.254,0x3f2e25)
  for(const x of [4.667,9.404])pane(m,x,1.918,.137,3.264,2.522,0xa6937e,glass)
  m.box(0x5d4c3d,-10.841,3.504,.496,2.097,.163,1.122,'b')
  plaque(m,-9.755,2.432,.345,'32',.537,.291)
}
function no34(m,w){
  housing(m,w,8,7,0xaa988b,true)
  m.dressed(()=>m.box(0x8e7d70,0,.984,-.114,w,5.215,.403,'b'),9)
  indexed(8,w,x=>{
    if(x< -8.37)return
    pane(m,x,2.159,.142,2.121,1.385,0xada7a2,glass,{sill:false})
    pane(m,x,-.013,.172,1.906,.664,0x807361,0x333c41,{sill:false})
  })
  doors(m,-9.94,.114,.164,3.48,3.076,0x282524)
  plaque(m,-7.631,2.013,.222,'34',.424,.694)
  if(m.near){
    m.box(0xbda96b,-7.372,1.648,.188,.583,.533,.132,'b')
    coatOffice(m,-7.37,1.667,.269)
  }
}
function coatOffice(m,x,y,z){
  m.wall(0x926f41,x,y,z,.384,.282)
  m.wall(0xf4d893,x,y,z+.009,.052,.241)
  m.wall(0xf4d893,x,y+.03,z+.013,.333,.055)
}
function no36(m,w,front=true){
  const ivory=0xd9d4c6
  m.dressed(()=>m.box(ivory,0,14.083,-.072,w+.026,20.104,.307,'btd'),2)
  for(let i=0;i<6;i++){
    const y=5.817+3.341*i
    indexed(5,w,(x,k,b)=>{
      const out=front&&k%4!==3?.971:.244
      m.box(0xc4bcb0,x,y-.115,out*.448,b-.032,2.817,out,'b')
      pane(m,x,y,out+.028,b*.844,1.743,0x979487,glass,{sill:false,lit:(k*3+i)%13===2})
      frieze(m,0x968f83,x,y-.987,b+.037,.142,out+.041,.236)
      if(m.near){
        for(const s of sides)m.wall(0xb9b6a9,x+s*b*.282,y,out+.12,.082,1.764)
      }
    })
    frieze(m,ivory,0,y-1.331,w+.243,.386,.059,1.371)
  }
  m.box(0xbeb3a2,0,24.114,.436,w+.587,.317,1.663,'b')
  if(front){
    shop(m,-7.796,.147,.16,5.567,'ХЛЕБ И КИФЛЕ',0xeadabd,0x6c4225,'bakery',3.673)
    shop(m,-1.712,.023,.171,6.324,'DENKA SHOES',0x22232a,0xede8c8,'shoes',3.734)
    doors(m,3.363,-.138,.193,2.164,2.786,0x312a26)
    shop(m,7.617,-.296,.164,5.939,'МЕЊАЧНИЦА',0xf0c648,0x222528,'bank',3.718)
    m.box(0x262931,-4.837,1.961,.84,.316,3.612,1.241)
    m.lit(()=>m.wall(0x1c9a90,-4.837,1.925,1.484,.212,2.774))
  }else indexed(5,w,(x,i,b)=>pane(m,x,2.278,.128,b-.479,2.968,0x595850,glass,{sill:false}))
}
export default function build(m){
  scene(m,303,747,()=>{
    const run=(a,b,y,fn)=>edge(m,a,b,w=>m.at(0,y,0,0,()=>fn(w)))
    hull(m,246106000,113.012,27.121,ochre,0x6a645c)
    run([361.39,18.97],[318.29,18.83],115.294,w=>academy(m,w))
    run([361.85,38.9],[361.39,18.97],116.554,w=>academy(m,w,true))
    run([318.29,18.83],[318.8,38.98],114.37,w=>housing(m,w,5,6,ochre,false,true))
    hull(m,393223998,115.827,30.97,0x8c5143,0x665c53,9)
    run([399.12,21.81],[372.85,22.29],117.695,w=>social(m,w,10,true))
    run([372.85,22.29],[373.43,61.42],117.695,w=>social(m,w,15,false))
    run([373.43,61.42],[401.66,60.91],117.695,w=>housing(m,w,8,7,0x96725c,true,true))
    run([401.66,60.91],[401.42,46.08],117.695,w=>housing(m,w,4,7,0x96725c,true,true))
    hull(m,393223999,117.274,22.567,0xb1a190)
    run([423.11,21.39],[399.12,21.81],118.88,w=>no32(m,w))
    run([399.35,37.29],[423.34,36.85],118.88,w=>housing(m,w,7,5,0xb1a190,false,true))
    hull(m,393224000,118.17,28.574,0xb1a091,0x756b60,9)
    run([450.07,20.91],[423.11,21.39],119.479,w=>no34(m,w))
    run([423.34,36.85],[450.3,36.38],119.479,w=>housing(m,w,8,7,0xa69786,true,true))
    hull(m,393224001,118.56,25.762,0xd8d2c5)
    run([471.49,20.53],[450.07,20.91],120.116,w=>no36(m,w))
    run([471.79,40.2],[471.49,20.53],120.116,w=>no36(m,w,false))
    run([450.3,36.38],[471.8,36.029],120.116,w=>housing(m,w,6,6,0xbcb4a8,false,true))
  })
}

