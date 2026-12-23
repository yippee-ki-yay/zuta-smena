// Intersection of Kralja Petra and Uzun Mirkova. The tiled merchant's
// house has a second wing on the other side of the small classicist house.
import {section,ink,range,pi,tint,both,retail,crown,mould,balcony,tympanum,
  sash,light,iron,brass,cream,glassPanel,door,lampRow} from './vasina-kit.mjs'
import exit from '../../src/landmarks/rajiceva-exit.json' with {type:'json'}
const biscuit=0xdac79e,plaster=0xe1d4b7,ceramic=0x69a7a1,rose=0xa28d69,evergreen=0x123939
function finial(m,x,y,z,k){
  m.drum(plaster,x,y+.13,z,.19*k,.26,8,.14*k)
  m.ball(biscuit,x,y+.444*k,z,.177*k,.223*k,.167*k,7,4)
  m.drum(plaster,x,y+.693*k,z,.071*k,.162*k,7,.003)
}
function flower(m,x,y,z,r,n=6){
  if(!m.near)return
  m.rod(rose,[x,y,z],[x,y,z+.048],r,9)
  for(let i=0;i<n;i++){
    const a=i*2*pi/n
    m.wall(plaster,x+.648*r*Math.cos(a),y+.648*r*Math.sin(a),z+.06,r*.583,r*.559)
  }
  m.rod(plaster,[x,y,z+.05],[x,y,z+.134],r*.385,7)
}
function stamen(F,n,shops,front){
  const {m,w,h,l,r}=F,step=(w-.447)/n
  retail(F,shops,4.181,.053)
  // Between the bays the glaze is a field of narrow, offset ceramic strips.
  m.dressed(()=>mould(m,0,8.474,.002,w,8.636,.071,0x8bc8bb),3)
  if(m.near)for(let k=0;k<38;k++){
    m.wall(m.shade(ceramic,.095),0,4.511+k*.221,.086,w,.089)
    m.wall(0x558782,0,4.449+k*.221,.086,w,.021)
  }
  for(const k of [4.169,4.407,12.837])mould(m,0,k,.037,w+.025,.122,.224,plaster)
  for(const u of [l+.221,r-.221]){
    mould(m,u,9.823,.041,.453,10.967,.233,plaster)
    if(m.near){
      flower(m,u,12.516,.276,.153)
      for(let i=0;i<3;i++)m.wall(rose,u+.075*(i-1),11.822,.295,.039,.94)
      mould(m,u,15.551,-.16,.514,.553,.457,plaster)
      finial(m,u,15.827,.114,.89)
    }
  }
  range(n,-(n-1)*step/2,(n-1)*step/2,(x,i)=>{
    const w1=Math.min(2.576,step-.702)
    mould(m,x,8.666,.023,w1,8.286,.122,plaster)
    for(const y of [6.086,10.581]){
      sash(m,x,y,.17,1.534,2.742,{frame:0xeee7d4,fan:true,reveal:true,trim:plaster})
      if(m.near){
        mould(m,x,y+.419,.253,1.534,.064,.049,light)
        for(const s of both){
          mould(m,x+s*.97,y+.995,.149,.045,1.172,.088,rose)
          mould(m,x+s*.884,y+1.515,.146,.147,.099,.111,biscuit)
        }
      }
    }
    sash(m,x,14.028,.137,1.352,1.364,{frame:rose,trim:biscuit})
    if(m.near){
      mould(m,x,8.867,.146,1.54,.538,.087,0x9d886b)
      for(let j=-2;j<=2;j++)flower(m,x+j*.296,8.89,.245,.125,5)
      for(const s of both){
        m.arch(biscuit,x+s*.371,7.786,.394,.325,.292,.062,.188,7)
        m.rod(rose,[x+s*.559,7.47,.257],[x+s*.165,8.168,.255],.073,4)
        if(i!==n-1){
          mould(m,x+step*.5+s*.133,12.145,.129,.077,1.309,.069,biscuit)
          m.box(rose,x+step*.5+s*.133,11.39,.167,.127,.139,.069)
        }
      }
      flower(m,x,7.892,.337,.263,8)
      if(i!==n-1)flower(m,x+step*.5,12.46,.206,.245)
    }
  })
  crown(F,h,plaster,.425)
  // Raised crest with fan, pendant stems, volutes and central mascaron.
  if(front){
    m.box(biscuit,0,15.321,-.068,3.297,.462,.641)
    m.archFill(plaster,0,15.409,.365,1.593,.779,10)
    m.arch(plaster,0,15.409,.461,1.593,.779,.162,.222,10)
    m.box(rose,0,14.352,.231,.826,3.513,.269,'b')
    for(const s of both){
      const x=s*1.841
      mould(m,x,14.111,.069,.547,3.828,.352,plaster)
      finial(m,x,16.025,.143,1.085)
      if(m.near){
        m.arch(biscuit,s*.816,13.058,.466,.77,.894,.159,.162,9)
        for(let k=0;k<6;k++)m.rod(rose,[s*.262,12.983,.415],[s*(.539+k*.184),13.762-.021*k*k,.418],.035,4)
        for(let k=0;k<4;k++)m.rod(rose,[s*.331,15.574-.224*k,.434],[s*1.51,15.155-.217*k,.417],.047,4)
        m.ball(biscuit,s*.26,15.995,.544,.204,.458,.241,7,4)
        flower(m,s*1.163,14.672,.469,.244)
      }
    }
    if(m.near){
      m.ball(plaster,0,15.919,.662,.255,.343,.228,9,6)
      m.ball(biscuit,0,15.963,.882,.046,.093,.071,5,3)
      for(const s of both)m.wall(rose,s*.082,16.029,.882,.084,.045)
      flower(m,0,12.865,.536,.469,10)
    }
    // The green iron fascia travels around a slight central splay.
    for(let i=-1;i<=1;i++)m.at(i*(w/3-.01),4.315,i===0?.479:.396,i*.034,()=>{
      const span=w/3
      m.box(evergreen,0,-.013,.035,span,.096,.663,'b')
      m.box(0x166e61,0,.341,.299,span,.654,.107)
      m.box(evergreen,0,.692,.318,span,.091,.117)
      if(m.near)range(8,-span*.437,span*.437,u=>{
        m.arch(evergreen,u,.295,.391,.223,.303,.05,0,7)
        m.wall(evergreen,u,.18,.384,.076,.29)
        m.wall(0x399688,u,.291,.407,.087,.107)
      })
    })
  }
}
function clubhouse(F){
  const {m,w,l,y,h}=F
  mould(m,0,2.502,.012,w,5.111,.106,0xcebb98)
  if(m.near)for(let k=0;k<10;k++)mould(m,0,.197+.457*k,.114,w,.423,.071,plaster)
  range(3,-w/3,w/3,(x,i)=>{
    const b=y(x),rx=.866
    m.reflect(()=>m.archFill(0x373236,x,2.627,.217,rx,.949,11,2.667-b))
    m.arch(rose,x,2.627,.339,rx,.949,.118,.175,11,2.627-b)
    if(m.near){
      door(m,x,b,.256,1.704,2.638-b,0x543f37)
      m.lit(()=>m.wall(0xe5b776,x,2.45,.424,1.521,.041))
      const name=i===0?'MAXBET':i===1?'KOKTEL':'KLUB'
      m.wall(i===0?0x8b1b21:0x382c30,x,2.721,.45,1.563,.477)
      ink(m,name,x,2.733,.472,1.34,.223,cream,{lit:true,font:i?'serif':'bold'})
    }
  })
  range(4,l+.978,-l-.978,(x,i)=>{
    const mid=i>0&&i!==3
    sash(m,x,mid?6.651:6.818,.151,1.137,mid?3.143:2.454,{frame:0x695444,trim:plaster,fan:true,brow:true,reveal:true})
    if(mid)m.arch(plaster,x,8.589,.37,.771,.415,.128,.162,9)
    else tympanum(m,x,8.582,.269,1.733,.417)
    if(m.near)mould(m,x,7.919,.256,1.221,.178,.118,plaster)
  })
  mould(m,0,4.786,.077,w,.241,.276,plaster)
  balcony(m,0,5.037,.147,3.781,'metal',.983,plaster)
  crown(F,h,plaster,.507)
}

// Thin fins and deeply projecting double truss at the two public entrances.
// Keep the lattice open from below. A solid roof here darkens the whole walk.
const steel=0x2c3238,black=0x171c1e,alloy=0x828890
function truss(m,x,t,z,w,d,cols){
  m.at(x,t,z,0,()=>{
    m.box(steel,0,.189,d,w+.21,.454,.178)
    m.box(steel,0,.294,d*.42,w+.11,.221,.171)
    if(!m.near)return
    range(1+cols,-w/2,w/2,u=>{
      for(const k of [0,.455])m.box(steel,u,k,d/2,.14,.123,d+.19)
      for(let j=0;j<4;j++){
        const a=d*j/4,b=d*(j+1)/4
        m.rod(steel,[u,j%2?.32:.047,a],[u,j%2?.047:.32,b],.05,4)
      }
      m.rod(steel,[u,-1.254,.011],[u,0,d*.743],.086,6)
    })
    for(let j=0;j<5;j++)m.box(steel,0,.437,j*d/5,w+.079,.093,.091)
    range(cols*2,-w/2+.61,w/2-.61,u=>{
      m.box(alloy,u,.479,d/2,.054,.05,d)
      m.lit(()=>m.wall(0xffdda0,u,.018,d+.097,.259,.054))
    })
  })
}
function panes(m,x,b,t,z,w,count,dark=false) {
  const pitch=w/count
  range(count,x-w/2+pitch/2,x+w/2-pitch/2,(u,j)=>{
    const c=dark?[0x282e33,0x322e2d,0x20262d,0x40474b][j%4]:[0x63707c,0x596875,0x596a73,0x646f75][j%4]
    m.reflect(()=>m.wall(m.shade(c,.116),u,(t+b)/2,z,pitch-.029,t-b-.047))
    if(!m.near)return
    mould(m,u-pitch/2,(t+b)/2,z,.065,t-b,.099,steel)
    m.wall(alloy,u-pitch/2+.01,(t+b)/2,z+.106,.027,t-b)
  })
  if(m.near)mould(m,x,b+.029,z,w,.073,.131,steel)
}
function hotel(m,y){
  // The upper storeys step back behind the neck of Rajićeva.
  for(const [x,d,w,len,t]of [[.2,15.79,24.445,25.683,3],[-2.45,37.37,21.071,17.509,2]]){
    const h=3.48*t
    m.at(x,y,-d,0,()=>{
      m.box(0x323d46,0,h/2,0,w,h,len,'d')
      for(const s of [0,1,2,3])m.at(0,0,0,s*pi/2,()=>{
        const width=s%2?len:w,z=(s%2?w:len)/2
        for(let f=0;f<t;f++){
          const b=f*3.48
          panes(m,0,b+.533,b+3.162,z+.054,width,Math.round(width/2.022),f%3===1)
          mould(m,0,b+.183,z-.022,width,.618,.238,s===2?steel:0x838587)
          if(m.near)range(4,-width/2+1,width/2-1,u=>mould(m,u,b+2.019,z+.102,.232,3.37,.168,0x272728))
        }
        mould(m,0,h,z-.015,width+.132,.19,.227,steel)
        if(m.near){
          mould(m,0,h+.954,z-.24,width,.069,.083,steel)
          range(10,-width/2,width/2,u=>m.box(steel,u,h+.512,z-.208,.058,.994,.066))
        }
      })
      m.box(alloy,0,h+.742,0,w*.623,1.485,len*.556,'d')
      if(m.near)range(6,-6,6,u=>m.drum(steel,u,h+1.645,-1,.674,.416,9))
    })
  }
}
function uzunside(F){
  const {m,w,l,r,h}=F
  retail(F,[['THE SPOT',17.6,'shoes',black,0xf3f2ea,{cap:.655,signH:1.086,doorAt:.17,bay:2.831}],
    ['ANGRY MONK',11.97,'cafe',0x19191c,cream,{frame:black,font:'narrow',space:.157,signH:.97,awning:0x1e1c20,project:true,short:'AM'}]],4.131,.045)
  const wide=w*.639,x=l+wide/2
  // Upper shop glazing, offset advertising screen and stainless mullions.
  for(let j=0;j<2;j++)panes(m,0,4.142+4.521*j,8.663+4.521*j,.051,w,13,true)
  for(const t of [4.27,13.027,16.175])mould(m,0,t,.079,w,.389,.411,steel)
  panes(m,0,13.254,h-.255,.171,w,17,true)
  mould(m,x,8.366,.173,wide,8.049,.257,0x292e31)
  for(let j=0;j<2;j++)panes(m,x,4.475+3.884*j,8.359+3.884*j,.462,wide-.398,7)
  truss(m,x-.451,14.97,.039,wide+1.411,4.197,9)
  truss(m,x,3.974,.178,wide,1.576,8)
  if(m.near){
    for(const u of [l+.12,l+wide,r-.134])mould(m,u,8.282,.034,.261,16.471,.473,black)
    range(6,l+.82,l+wide-.82,u=>mould(m,u,10.524,.606,.057,4.221,.062,alloy))
    ink(m,'THE SPOT',x,8.75,.739,9.251,1.074,0xe7e1d3,{slant:.09,lit:true,space:.004})
    ink(m,'RAJIĆEVA',r-5.452,14.443,.345,7.582,.677,cream,{font:'book',lit:true,space:.143})
    for(let j=0;j<4;j++){
      const u=r-2.395-j*2.293
      m.rod(brass,[u,3.383,.394],[u,2.722,.811],.024,5)
      m.lit(()=>m.ball(0xf3b976,u,2.61,.826,.198,.268,.198,8,5))
      for(const k of [-1,0,1])m.drum(0x754b34,u,2.61+.144*k,.826,k?.171:.212,.035,8)
    }
  }
  hotel(m,h)
}
function knezside(F){
  const {m,w,h}=F
  for(const [b,t]of [[0,4.01],[4.01,8.081],[8.081,12.51],[12.51,h]])panes(m,0,b,t,.094,w,16,b>8)
  retail(F,[['STARBUCKS',7.061,'cafe',0x163e35,cream,{frame:steel,doorAt:-.62}],
    ['',5.64,'hotel'],['',7.647,'hotel'],['',5.24,'hotel'],['',6.588,'fashion']],4.01,.186)
  for(const t of [3.988,8.368,13.227])mould(m,0,t,.114,w,.273,.863,black)
  truss(m,0,13.389,.133,w+.842,3.635,11)
  if(m.near){
    range(6,1.368-w/2,w/2-1.368,u=>{
      m.drum(steel,u,6.707,1.357,.183,13.475,8)
      m.box(black,u,12.662,.743,.208,.261,1.424)
      m.box(black,u,8.23,.649,.391,.528,1.464)
      m.rod(steel,[u-1,13,.219],[u,10.624,1.314],.042,5)
    })
    for(let j=0;j<19;j++){
      const u=(j-9)*1.645
      for(const t of [4.65,6.539,10.038]){
        if(t>8&&j>5&&j<11)continue
        m.lit(()=>m.wall(t>8?0xd3452b:0xeaca81,u,t,.227,1.068,.069))
        m.wall(alloy,u,t-.224,.212,1.068,.04)
      }
    }
    m.box(black,0,8.194,1.451,w,.994,.251)
    ink(m,'RAJIĆEVA',4.071,8.246,1.664,7.581,.611,cream,{font:'book',space:.165,lit:true})
    ink(m,'SHOPPING CENTER',11.112,8.185,1.663,5.69,.272,cream,{font:'book',space:.196,lit:true})
    ink(m,'MAMA SHELTER',-8.661,5.889,.401,6.553,.448,cream,{lit:true})
    for(const s of both)door(m,s*1.584,.009,.511,3.13,3.788,black)
    lampRow(m,0,7.583,1.076,w-.72,17)
  }
}
// Garage egress onto Kralja Petra. The drive ends just below the lintel.
// Keep the visible recess and the two collision jambs on the same plan.
function garage(m,t,g){
  const x=-406.86,z=-1086.22,street=g(x,z),ceiling=street+3.758
  const walls=t.loop.slice()
  walls.splice(11,1,...exit)
  m.dressed(()=>{
    m.plan(0x676869,walls,t.floor+t.b,ceiling,0x363437)
    m.plan(0x676869,t.loop,ceiling,t.top,0x636162)
  },7)
  m.at(x,street,z,-.9162362975,()=>{
    const h=t.top-street
    m.box(0x333637,0,3.802,-3.139,6.633,.149,6.427)
    m.box(steel,0,4.269,.073,6.944,1.124,.426)
    m.wall(0x212125,0,1.512,-6.19,6.542,4.235)
    for(const s of both)m.box(steel,s*3.332,1.922,.093,.273,4.431,.318)
    for(let j=0;j<2;j++){
      const b=5.001+(h-5.001)*j*.5
      panes(m,0,b,b+(h-5.001)*.5,.098,8.619,5,true)
      mould(m,0,b,.052,8.78,.352,.226,alloy)
    }
    if(!m.near)return
    ink(m,'IZLAZ',0,4.228,.37,2.942,.494,cream,{lit:true,space:.193})
    for(const s of both){
      const u=s*2.298
      m.rod(0xb32731,[u,4.229,.291],[u,4.229,.375],.341,18)
      m.lit(()=>m.wall(cream,u,4.229,.395,.508,.122))
      m.box(0x5f5b54,s*3.186,1.644,-3.041,.124,4.041,6.073)
      m.box(0xd7ad45,s*3.103,1.218,-3.041,.051,.254,6.073)
      for(const v of [-.38,-2.491,-4.837]){
        m.lit(()=>m.box(0xffedca,s*2.523,3.692,v,.762,.062,.164))
        m.box(0xb4af9a,s*3.124,.122,v,.245,.26,1.412)
      }
      m.box(black,s*3.098,1.94,-.11,.237,3.38,.101)
      range(6,.397,3.177,y=>m.wall(0xe7b648,s*3.098,y,.057,.256,.294))
    }
    for(let j=0;j<29;j++)m.wall(0x333036,0,j*.117,-6.162,6.368,.043)
    m.box(0xf3eee2,0,1.074,-5.865,6.541,.146,.102)
    range(7,-2.964,2.964,u=>m.wall(0xbc2c2a,u,1.074,-5.795,.41,.146))
  })
}
function mallReturn(F,arcade=false){
  const {m,w,h}=F
  let n=Math.max(2,Math.round(w/2.694))
  for(let f=0;f<4;f++){
    const t=h*f/4
    panes(m,0,t+.399,t+h/4,.072,w,n,!f||f===3)
    mould(m,0,t+.156,0,w,.469,.314,arcade?steel:0x919396)
  }
  if(m.near){
    range(n+1,-w/2,w/2,x=>mould(m,x,8.038,.106,.156,h,.151,steel))
    if(arcade){
      truss(m,0,4.227,.028,w,1.582,n)
      range(3,-w*.333,w*.333,x=>door(m,x,.031,.16,3.091,3.982,black))
    }
  }
}
export default function build(m){
  section(m,'rajiceva',(plot,g)=>{
    const a=plot(393276204,{h:15.436,c:biscuit,ref:3,end:4,finish:2,roof:0x5f574c})
    a.side(1,3,F=>stamen(F,5,[['ZAPPA BAR',7.971,'cafe',0x3a2622,cream,{font:'narrow',project:true,short:'Z'}],
      ['',2.791,'portal',biscuit,light,{number:'41'}],['ninomi',7.811,'fashion',0xc6b79b,iron,{font:'book',lit:false}]],false))
    a.side(3,4,F=>stamen(F,3,[['',3.992,'fashion',biscuit],['INGLOT',9.497,'beauty',black,light,{space:.167,awning:evergreen}]],true))
    a.side(9,11,F=>stamen(F,3,[['БИФЕ ИПЧЕ',8.225,'cafe',evergreen,cream,{awning:evergreen,project:true,short:'ИПЧЕ'}],['',3.224,'portal',plaster]],false))
    a.side(11,12,F=>stamen(F,3,[['',F.w,'cafe',evergreen,cream,{awning:evergreen}]],false))
    a.rear([0,5,6,7,12],4,3.475,2.817)
    const b=plot(393276203,{ref:2,h:9.884,c:plaster,finish:2})
    b.side(2,3,clubhouse)
    const t=plot(38575554,{ref:19,end:21,h:16.373,c:0x676869,manual:true})
    garage(m,t,g)
    t.side(19,21,uzunside)
    // The main doorway is on the recessed square, not the party wall
    // shared with the two-storey address at Knez Mihailova 52.
    t.side(3,5,knezside)
    t.side(18,19,F=>mallReturn(F,true))
    t.side(7,8,F=>{
      for(const y of [9.042,12.53]){
        panes(m,0,y,y+3.218,.117,F.w,16)
        mould(m,0,y-.127,0,F.w,.362,.302,steel)
      }
    })
    t.side(8,9,mallReturn)
    t.side(9,10,mallReturn)
    t.side(21,22,mallReturn)
    t.rear([0,1,2,5,6,12,14,15,16,17,22,23,24,25,26,27],4,3.736,2.509)
  })
}
