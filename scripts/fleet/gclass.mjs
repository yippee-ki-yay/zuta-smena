// Mercedes-AMG G 63, W465. Independently built from the dimensional drawing
// in the 2025 G-Class brochure, pp. 84–85, and the manufacturer's exterior views.
// https://g-class.mercedes-benz.com/en/g-class-suv
// https://static.oneweb.mercedes-benz.com/css-oom-assets/en-ab/pdf/mercedes-amg-g-class-owners-manual-supplement-march-2025-1.pdf
import {
  Model,PI,mix,sat,v,dx,dy,dz,signs,white,black,rubber,silver,shade,
  MATTE,BODY,GLASS,STEEL,BRAKE,PLATE,DRL,WINDSCREEN,REAR_GLASS,DOOR_GLASS,QUARTER_GLASS
} from './kit.mjs'
import {panel,front,back,sidePanel,topPanel,hull} from './coach.mjs'

const {sin,cos,max,min,abs}=Math
const chrome='d8dadb',alloy='a7abb0',graphite='373c42',piano='15161a',deep='08090b'
const AMG=23,G63=24,V8=25,REFLECTOR=40,TURN=41,MIRROR=42
const tau=PI*2

// 22-inch split-spoke AMG wheels, 295/40 tyres. Only wheel vertices
// carry an axle pivot. The red caliper stays fixed to the suspension.
function wheel(m,level,s,axle,r){
  const close=level===0,far=level===2
  const center=.8265,edge=center+.147
  const n=close?32:far?8:12
  const {at,lathe,disc}=panel(m,v(s*edge,r,axle),dz(-s),dy(),dx(s))
  const pt=(a,len,z)=>at(cos(a)*len,sin(a)*len,z)
  if(close){
    const cal=sidePanel(m,s*(edge-.045),s)
    cal.face(-s*axle-.194,r+.013,.005,.088,.229,.036,'b10d14',MATTE,3)
    cal.patch(-s*axle-.194,r+.013,.006,.012,.105,'ececec')
  }
  if(!far)m.pivot=[r,axle]
  if(far){
    lathe(0,0,[[r,-.238],[r,-.003],[.261,0]],n,black)
    disc(0,0,.002,.26,n,'757981',STEEL)
    return
  }
  if(!close){
    lathe(0,0,[[r,-.259],[r,-.032],[.27,0]],n,'191b1e')
    lathe(0,0,[[.277,.003],[.245,.001]],n,silver,STEEL)
    disc(0,0,-.002,.246,n,'393d42',STEEL)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      m.quad(pt(a-.17,.047,.004),pt(a+.17,.047,.004),pt(a+.064,.251,.004),pt(a-.064,.251,.004),alloy,dx(s),STEEL)
    }
    m.pivot=null
    return
  }
  lathe(0,0,[[.319,-.291],[r-.012,-.259],[r,-.227],[r,-.059],[r-.012,-.024],[.366,-.004],[.324,.002],[.282,-.005]],n,'202126')
  for(const d of [-.17,-.095])lathe(0,0,[[r+.001,d],[r+.001,d+.014]],n,deep)
  for(let i=0;i<38;i++){
    const a=i*tau/38
    m.quad(pt(a,r+.001,-.221),pt(a+.034,r+.001,-.22),pt(a+.084,r+.001,-.06),pt(a+.045,r+.001,-.06),
      '111216',v(0,sin(a),-s*cos(a)))
  }
  lathe(0,0,[[.352,.001],[.347,.002]],n,'323336')
  lathe(0,0,[[.319,.002],[.313,.002]],n,'323236')
  lathe(0,0,[[.286,-.007],[.28,.003],[.267,.006],[.262,-.065]],n,'45494e',STEEL)
  lathe(0,0,[[.283,.002],[.277,.007]],n,chrome,STEEL)
  disc(0,0,-.077,.267,n,deep)
  lathe(0,0,[[.234,-.069],[.216,-.066],[.11,-.066]],n,'777b7d',STEEL)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    disc(.19*cos(a),.19*sin(a),-.064,.006,4,'15171b')
  }
  for(let j=0;j<10;j++){
    const a=j*tau/10
    for(const k of signs){
      const root=a+k*.045,tip=a+k*.106
      const p=pt(root-.156,.060,.012),q=pt(root+.156,.060,.012)
      const l=pt(tip-.053,.269,.005),u=pt(tip+.053,.269,.005)
      m.quad(p,q,u,l,'525760',dx(s),STEEL)
      const hl=pt(tip-.024,.268,.006),hp=pt(root-.061,.061,.013)
      m.quad(p,hp,hl,l,'c5c9ce',dx(s),STEEL)
      m.quad(l,p,pt(root-.156,.06,-.014),pt(tip-.053,.269,-.025),graphite,dx(s))
    }
  }
  lathe(0,0,[[.094,-.008],[.084,.017],[.036,.023]],20,'494c52',STEEL)
  disc(0,0,.024,.040,16,'16181c')
  for(let i=0;i<5;i++)disc(.060*cos(tau*i/5),.060*sin(tau*i/5),.021,.0095,6,chrome,STEEL)
  for(let j=0;j<3;j++){
    const a=PI*.5+j*tau/3
    m.quad(pt(a,-.001,.031),pt(a+.69,.009,.031),pt(a,.034,.03),pt(a-.69,.009,.031),chrome,dx(s),STEEL)
  }
  m.pivot=null
}

// Painted arch eyebrows have a broad horizontal crown and chamfered
// outside lip. The tyre remains recessed from the outermost edge.
function arches(m,level,s,axle,r){
  const near=!level,far=level===2,n=near?22:far?5:7
  const bulb=(u,offset=0)=>{
    const a=PI*u
    const q=.468+offset
    const y=r+q*sin(a)
    return [axle-q*cos(a),y]
  }
  const arc=Array.from({length:n+1},(_,i)=>bulb(i/n))
  if(!far){
    m.grid(n,1,(u,t)=>{
      const [z,y]=bulb(u)
      return v(s*mix(.612,.978,t),y,z)
    },'141619',u=>v(0,-sin(PI*u),cos(PI*u)))
    if(near)m.grid(n,1,(u,t)=>{
      const [z,y]=bulb(u)
      return v(s*.612,mix(.372,y,t),z)
    },'141519',dx(s))
  }
  const bands=near?[[.985,-.015],[.992,.004],[.987,.043],[.962,.065],[.853,.079]]:
    far?[[.98,0],[.864,.076]]:[[.987,-.005],[.985,.049],[.859,.076]]
  m.grid(n,bands.length-1,(u,_t,_i,j)=>{
    const [x,offset]=bands[j]
    const [z,y]=bulb(u,offset)
    return v(s*x,y,z)
  },white,(u,_t,_i,j)=>{
    const d=bands[j-1][0]-bands[j][0]
    return v(.07*s,sin(PI*u)*d,-cos(PI*u)*d)
  },BODY)
  if(near){
    m.grid(n,1,(u,t)=>{
      const [z,y]=bulb(u,-.024+.015*t)
      return v(s*(.986+.002*t),y,z)
    },'252628',dx(s))
    for(const dir of signs){
      const z=axle+.494*dir
      m.box(.906*s,.381,z,.145,.057,.082,'161719')
      if(dir>0)m.box(.862*s,.313,z+.022,.199,.147,.023,'18191c')
    }
  }
  return arc
}

function lower(m,level,axles,r){
  const near=!level,far=level===2
  const a=-2.235,b=2.055
  const floor=.405
  const flank=(s,y,z,depth=0)=>v(s*(.86-.019*sat((.52-y)/.117)-.011*sat((y-1.10)/.112)+depth),y,z)
  for(const s of signs){
    const outline=[[a,floor]]
    for(const axle of axles){
      const arc=arches(m,level,s,axle,r)
      outline.push(...arc)
      if(near)outline.push([axle+.537,floor])
      wheel(m,level,s,axle,r)
    }
    outline.push([b,floor])
    const heights=near?[floor,.445,.524,.892,1.035,1.094,1.209]:far?[floor,1.209]:[floor,.543,1.209]
    m.grid(outline.length-1,heights.length-1,(_u,_t,i,j)=>{
      const [z,y]=outline[i]
      return flank(s,max(y,heights[j]),z)
    },(_u,t)=>shade(white,.78+.22*sat(t*1.8)),dx(s),BODY)
    // Body ends turn into the grille mask and tailgate shoulders.
    for(const dir of signs){
      const z=dir===1?b:a
      const arc=near?5:1
      m.grid(arc,heights.length-1,(u,_t,_i,j)=>{
        const h=heights[j],p=flank(s,h,z)
        p.x-=s*.092*(1-cos(PI*u/2));p.z+=dir*.088*sin(PI*u/2)
        return p
      },white,u=>v(s*cos(PI*u/2),0,dir*sin(PI*u/2)),BODY)
    }
    if(far){
      const side=sidePanel(m,.862*s,s)
      side.patch(0,1.054,0,4.22,.052,piano)
      side.patch(0,.415,.101,1.99,.07,rubber)
      continue
    }
    // Rubber side rub rail and polished inlay. Each section terminates
    // at an exposed hinge or actual door shut line.
    const rail=sidePanel(m,.861*s,s)
    const seams=[-2.18,-.934,.242,1.223,2.034]
    for(let k=0;k<seams.length-1;k++){
      const center=-s*(seams[k]+seams[k+1])*.5
      const span=seams[k+1]-seams[k]-.023
      rail.face(center,1.045,.014,span,.060,near?.014:0,black)
      rail.patch(center,1.052,.017,span-.033,.013,alloy,STEEL)
      if(near){
        rail.rim(center,1.045,-.004,span+.012,.072,.022,.008,.017,rubber)
        rail.patch(center,1.030,.018,span-.042,.006,'31343b')
      }
    }
    if(near){
      // The rear door sweeps around the arch instead of cutting the tyre.
      for(let k=1;k<=3;k++){
        const top=seams[k]
        m.grid(1,13,(u,t)=>{
          let z=top
          const y=mix(.429,1.217,t)
          if(k===3)z=min(z,axles[1]-.027-Math.sqrt(max(0,.567**2-(y-r)**2)))
          return flank(s,y,z+.008*(u-.5),.004)
        },'23252b',dx(s))
      }
      rail.patch(-.06*s,.519,.001,1.87,.008,'23252b')
      for(const cut of [-.934,.242]){
        for(const y of [.696,1.114]){
          m.box(.87*s,y,cut,.026,.057,.073,'393c40',STEEL)
          m.box(.878*s,y,cut-.014,.031,.066,.021,'e4e4e4',BODY)
          m.box(.885*s,y,cut+.019,.014,.043,.043,white,BODY)
        }
      }
      rail.patch(1.146*s,1.129,.004,.212,.044,white,V8)
      const forward=sidePanel(m,.864*s,s)
      for(let j=0;j<6;j++){
        const z=-1.915+j*.031
        forward.patch(-s*z,1.138,.002,.016,.069,'26272a')
        forward.patch(-s*z,1.165,.003,.014,.003,'65666b',STEEL)
      }
      if(s>0){
        rail.rim(-1.785,1.116,.004,.191,.143,.028,.007,.002,rubber)
      }
    }
    for(const z of [.085,1.037]){
      const x=-s*z
      rail.face(x,1.136,.006,.205,.059,near?.022:0,'202023')
      if(near){
        rail.face(x,1.144,.026,.168,.024,.009,'727679',STEEL)
        rail.face(x,1.139,.028,.161,.015,.005,'373a3c')
        rail.disc(x-s*.078,1.137,.033,.012,9,silver,STEEL)
      }
    }
    const step=(x,y,z)=>v(s*x,y,z)
    m.box(s*.904,.407,-.109,.156,.081,1.925,graphite)
    rail.patch(.109*s,.412,.124,1.955,.041,chrome,STEEL)
    if(near){
      for(let i=0;i<5;i++){
        const x=.875+i*.023
        m.rod(step(x,.453,-1.059),step(x,.453,.84),.011,rubber)
      }
      // Two polished side exits immediately ahead of each rear tyre.
      for(const z of [.457,.613]){
        const pipe=panel(m,step(.992,.313,z),dz(-s),dy(),dx(s))
        pipe.lathe(0,0,[[.056,-.249],[.058,-.004],[.055,.006],[.046,.006],[.045,-.025]],16,chrome,STEEL)
        pipe.disc(0,0,-.026,.045,16,deep)
      }
    }
  }
  // End faces and the uninterrupted sill shadow behind the wheel wells.
  for(const [s,z] of [[-1,a-.088],[1,b+.088]]){
    const f=s<0?front(m,z):back(m,z)
    f.patch(0,.804,0,1.537,.81,white,BODY)
  }
  if(!far){
    m.box(0,.342,-.04,1.264,.158,4.068,'18191b')
    m.box(0,.411,-.04,1.695,.026,1.952,'212225')
  }
  // Upper fenders flank the separate bonnet.
  const top=topPanel(m,1.209)
  top.patch(0,.113,0,1.704,4.305,white,BODY)
  top.patch(0,2.268,0,1.55,.11,white,BODY)
  const n=near?3:1
  hull(m,far?[[1.209,.649,-2.324,-.95,.036],[1.315,.625,-2.292,-.95,.046]]:
     [[1.207,.657,-2.33,-.94,.037],[1.223,.655,-2.336,-.94,.048],[1.267,.620,-2.314,-.94,.053]],n)
  if(!far){
    m.grid(near?10:4,near?5:1,(u,t)=>{
      const x=(2*u-1)*.619
      const y=1.267+.049*t+.029*sin(u*PI)
      return v(x,y,mix(-2.297,-.932,t))
    },white,dy(),BODY)
    for(const s of signs){
      m.rod(v(s*.662,1.213,-2.27),v(s*.662,1.213,-1.032),.008,'25272b')
      if(near){
        const ridge=(t,x)=>v((.41+x)*s,1.284+.049*t,mix(-2.202,-1.067,t))
        m.rod(ridge(0,0),ridge(1,0),.022,'f3f3f3',BODY,.010)
      }
    }
  }
}

function greenhouse(m,level){
  const near=!level,far=level===2
  const sill=1.204,header=1.896
  const tAt=y=>(y-sill)/(header-sill)
  const side=(s,y,z,d=0)=>v(s*(.849-.060*tAt(y)+d),y,z)
  const wind=(x,y,d=0)=>v(x,y,-1.036+.355*tAt(y)-d)
  const tail=(x,y,d=0)=>v(x,y,2.141-.041*tAt(y)+d)
  const n=near?4:1
  hull(m,[[sill,.849,-1.036,2.141,.066],[header,.789,-.681,2.100,.067]],n,white,BODY,false)
  hull(m,far?[[header,.8,-.692,2.11,.068],[1.972,.75,-.648,2.075,.073]]:
    [[1.887,.797,-.698,2.114,.077],[1.903,.792,-.694,2.11,.081],[1.944,.765,-.669,2.089,.094],
     [1.961,.713,-.638,2.053,.105]],n)
  if(!far){
    m.grid(near?12:4,near?8:2,(u,t)=>v((2*u-1)*.712,1.961+.018*sin(PI*u)*sin(PI*t),mix(-.621,2.034,t)),white,dy(),BODY)
    for(const s of signs){
      if(near)m.rod(v(s*.803,1.895,-.638),v(s*.803,1.895,2.049),.021,'222328',MATTE,.016)
      if(near){
        m.rod(v(s*.807,1.904,-.638),v(s*.807,1.904,2.049),.009,silver,STEEL,.005)
        for(const offset of [.28,.52]){
          const x=s*offset
          m.rod(v(x,1.975,.409),v(x,1.975,1.877),.024,'fafafa',BODY,.012)
        }
      }
    }
    if(near){
      const sun=topPanel(m,1.983)
      sun.face(0,.111,0,1.123,.653,.069,black)
      sun.face(0,.111,.002,1.09,.624,.056,'273039',GLASS)
    }
  }
  // Each pane has its own gasket, rolled corner and a tiny bow to the
  // glass. The body below is continuous at the pillars.
  function pane(point,normal,kind,wide=false){
    for(const gasket of far?[0]:[1,0]){
      const rows=near?[0,.033,.083,.34,.68,.932,.977,1]:[0,1]
      const nx=near?(wide?9:5):far?1:wide?4:2
      const start=m.verts.length
      m.grid(nx,rows.length-1,(u,_t,_i,j)=>{
        const t=rows[j]
        const corner=near?.026*sat((abs(t-.5)-.423)/.077)**2:0
        const x=mix(corner-gasket*.014,1-corner+gasket*.014,u)
        const y=mix(-gasket*.031,1+gasket*.031,t)
        return point(x,y,gasket?.006:.012+.009*sin(u*PI)*sin(t*PI))
      },gasket?black:(_u,t)=>shade(white,.78+.22*t),normal,gasket?MATTE:kind)
      if(!gasket)for(let i=start;i<m.verts.length;i++)m.verts[i].t=rows[Math.floor((i-start)/(nx+1))]
    }
  }
  pane((u,t,d)=>wind((.739-.046*t)*(1-2*u),mix(1.341,1.839,t),d),v(0,.54,-1),WINDSCREEN,true)
  pane((u,t,d)=>tail((2*u-1)*.66,mix(1.293,1.829,t),d),dz(1),REAR_GLASS,true)
  if(near){
    for(const anchor of [-.342,.313]){
      const a=wind(anchor,1.31,.052)
      const b=wind(anchor-.088,1.369,.036)
      m.rod(a,b,.021,'202127')
      m.rod(wind(anchor-.369,1.352,.037),wind(anchor+.178,1.376,.033),.017,black,MATTE,.018)
      m.box(a.x,a.y,a.z,.046,.028,.028,graphite)
    }
    m.rod(tail(-.396,1.274,.038),tail(-.293,1.332,.033),.022,'191a1b')
    m.rod(tail(-.555,1.327,.031),tail(-.067,1.337,.031),.017,black)
  }
  for(const s of signs){
    const doors=[[-.885,-.638,.171,.167,DOOR_GLASS],[.309,.302,1.149,1.146,QUARTER_GLASS],
      [1.275,1.27,2.013,1.99,QUARTER_GLASS]]
    for(const [a,b,c,d,kind] of doors){
      pane((u,t,depth)=>side(s,mix(1.288,1.829,t),mix(mix(a,b,t),mix(c,d,t),s===1?1-u:u),depth),dx(s),kind)
      if(near){
        m.rod(side(s,1.267,a,.011),side(s,1.267,c,.011),.017,graphite,MATTE,.009)
        m.rod(side(s,1.857,b,.009),side(s,1.857,d,.009),.014,rubber)
        m.rod(side(s,1.866,b,.008),side(s,1.866,d,.008),.009,alloy,STEEL,.004)
      }
    }
    if(!far){
      m.grid(1,1,(u,t)=>side(s,mix(1.206,1.881,t),mix(.181,.299,u),.009),piano,dx(s),STEEL)
      if(near){
        for(const z of [.242,1.223])m.rod(side(s,1.206,z,.012),side(s,1.883,z,.012),.008,black)
        m.rod(side(s,1.223,-.941,.016),side(s,1.87,-.606,.014),.012,black)
        m.rod(side(s,1.278,.954,.019),side(s,1.844,.953,.019),.018,piano)
        m.rod(side(s,1.212,-1.006,.003),side(s,1.215,2.033,.004),.010,'282b2e')
      }
      // A short pentagonal pedestal, two-tone pod and tilted mirror.
      const p=side(s,1.28,-.769,.016)
      m.rod(p,p.clone().add(v(s*.113,.048,-.034)),.056,rubber,MATTE,.053)
      if(near){
        const shell=panel(m,v(.979*s,1.372,-.785),v(.98,0,.20*s),dy(),v(-.20*s,0,.98))
        shell.rim(0,0,-.065,.189,.111,.05,-.022,.078,'ebedef',BODY,4)
        shell.face(0,0,-.066,.19,.111,.05,white,BODY,4)
        // Front of the pod faces incoming traffic.
        const nose=front(m,-.849)
        nose.face(-s*.978,1.373,.002,.189,.119,.049,'edeff1',BODY,4)
        nose.face(-s*.978,1.347,.008,.185,.011,.005,'eacb94',TURN)
        shell.rim(0,0,.01,.231,.154,.051,.008,.052,black,MATTE,4)
        shell.face(0,0,.062,.217,.143,.05,black,MATTE,4)
        shell.face(0,0,.065,.197,.127,.04,'a1b4c0',MIRROR,4)
      }else{
        m.box(.975*s,1.379,-.79,.205,.127,.121,white,BODY)
        back(m,-.727).patch(.975*s,1.379,.001,.184,.109,'748b97',MIRROR)
      }
    }
  }
}

function nose(m,level){
  const near=!level,far=level===2
  const f=front(m,-2.323)
  const n=near?4:1
  // AMG lower valance and the split polished underguard. The plate and
  // sensors sit ahead of the recessed outer cooling ducts.
  hull(m,near?[
    [.344,.790,-2.306,-2.073,.092],[.385,.886,-2.375,-2.045,.103],
    [.46,.922,-2.382,-2.037,.13],[.755,.922,-2.399,-2.037,.125],
    [.786,.906,-2.382,-2.055,.124]
  ]:[[.369,.901,-2.379,-2.076,.097],[.782,.901,-2.379,-2.076,.097]],n,white,BODY,true,!far)
  const mask=front(m,-2.401)
  const size=near?.059:0
  mask.face(0,.59,.001,1.157,.318,size,piano)
  if(!far){
    mask.rim(0,.584,-.012,1.187,.340,.056,.027,.022,graphite,STEEL,near?3:1)
    mask.face(0,.421,.016,1.216,.061,near?.027:0,'93999e',STEEL)
    mask.patch(0,.399,.018,1.12,.015,chrome,STEEL)
    if(near){
      mask.face(0,.370,-.038,1.134,.041,.015,'181b20')
      for(let i=0;i<21;i++)mask.patch((i-10)*.0502,.59,.006,.007,.254,'35383b')
      for(let j=0;j<6;j++)mask.patch(0,.471+.046*j,.007,1.054,.007,'43474c')
      for(const d of [.157,.256,.373,.472])for(const s of signs){
        mask.face(d*s,.418,.02,.044,.032,.006,'363a3d')
      }
    }
    mask.face(0,.616,.018,.558,.155,.017,black)
    mask.patch(0,.617,.035,.522,.112,white,PLATE)
  }
  for(const s of signs){
    if(far)continue
    const vent=panel(m,v(-s*.699,.579,-2.412),v(-.999,0,s*.043),dy(),v(-s*.043,0,-.999))
    vent.face(0,0,0,.248,.258,near?.043:0,'111518')
    if(near){
      vent.rim(0,0,0,.269,.275,.049,.012,.01,'393d40',STEEL)
      for(let j=-1;j<2;j++){
        vent.face(0,.063*j,.014,.221,.021,.008,graphite)
        vent.patch(0,.063*j+.006,.017,.181,.003,alloy,STEEL)
      }
      mask.disc(.572*s,.485,.018,.016,9,'30343a')
      mask.disc(.346*s,.692,.018,.013,8,graphite)
      mask.face(.777*s,.755,-.027,.147,.023,.009,alloy,STEEL)
    }
  }
  const height=.998
  // Panamericana grille. The taller outer corners are radiused. Individual
  // slats taper toward the bonnet and have a bright leading bevel.
  f.face(0,height,.014,1.098,.413,near?.044:0,deep)
  if(!far){
    f.rim(0,height,.011,1.108,.417,.057,.014,.029,'383a41',STEEL,n)
    f.rim(0,height,.039,1.085,.396,.049,.008,.004,'878b91',STEEL,n)
    if(near){
      for(let j=-7;j<=7;j++)f.patch(0,height+j*.023,.018,1.027,.005,'35393e')
      for(let j=0;j<19;j++)f.patch((j-9)*.054,height,.017,.005,.365,'292d33')
    }
    for(const s of signs)for(let j=0;j<8;j++){
      const x=s*(.039+.0641*j),r=.978-j*.002
      const base=h=>f.at(x*r*(1-.058*h),height+h*.181,.030)
      if(near){
        m.rod(base(-1),base(1),.021,'303237',STEEL,.027)
        const lo=base(-1),hi=base(1)
        lo.z-=.015;hi.z-=.015
        m.rod(lo,hi,.010,chrome,STEEL,.007)
      }else f.patch(x,height,.023,.014,.353,'b4b7bc',STEEL)
    }
  }
  if(!far){
    f.lathe(0,height,[[.166,.043],[.164,.055],[.15,.058]],near?36:12,piano,STEEL)
    f.star(0,height,.059,.152,near?36:12)
  }else f.disc(0,height,.037,.15,8,silver,STEEL)
  if(near){
    f.patch(-.319,1.011,.057,.119,.034,white,AMG)
    f.disc(0,.829,.065,.023,12,piano)
    f.disc(0,.829,.066,.013,12,'283c4d',GLASS)
    const hood=topPanel(m,1.303)
    hood.star(0,2.175,.003,.047,19)
  }
  for(const s of signs){
    const x=.699*s,y=1.013
    const count=near?36:far?8:12
    if(!far){
      if(near)f.rim(x,y,-.054,.32,.389,.046,.002,.065,'f1f1f1',BODY,n)
      f.face(x,y,.012,.316,.381,near?.054:0,'f1f1f1',BODY,n)
      if(near)f.rim(x,y,.013,.32,.389,.045,.007,.003,'28292c',MATTE,n)
      if(near)f.lathe(x,y,[[.157,.008],[.157,.026]],count,piano)
      f.disc(x,y,.024,.157,count,piano)
      f.lathe(x,y,[[.153,.024],[.149,.041],[.139,.047]],count,'575e63',STEEL)
      if(near){
        f.lathe(x,y,[[.141,.045],[.137,.052],[.131,.052]],count,chrome,STEEL)
        f.disc(x,y,.051,.134,count,'161b20',STEEL)
        f.lathe(x,y,[[.121,.054],[.109,.057]],count,'eff8ff',DRL)
        f.disc(x,y,.058,.099,27,'34495b',STEEL)
        f.disc(x,y,.062,.075,24,'b3c7e0',REFLECTOR,.012)
        f.lathe(x,y,[[.077,.061],[.074,.067]],24,'8f969b',STEEL)
        f.face(x,y-.020,.071,.193,.024,.008,'191d23')
        f.patch(x,y-.012,.077,.186,.006,'cad4dd',DRL)
        f.patch(x,y+.029,.078,.068,.009,'eaf3fc',DRL)
      }else{
        f.disc(x,y,.05,.126,count,'e5ecf3',DRL)
        f.disc(x,y,.051,.101,count,'788692',REFLECTOR)
      }
    }else f.disc(x,y,.026,.132,count,'bec9d2',REFLECTOR)
    // The wing-top indicators are intentionally above the bonnet line.
    if(!far){
      const mount=topPanel(m,1.215)
      mount.face(-s*.74,2.102,0,.126,.237,.032,black)
      m.box(-s*.74,1.228,-2.102,.121,.035,.202,black)
      if(near){
        const cap=panel(m,v(-s*.74,1.24,-2.103),dx(),dz(-1),dy())
        cap.rim(0,0,0,.109,.196,.035,.009,.04,'c7c7b6',TURN,4)
        cap.rim(0,0,.04,.091,.178,.026,.013,.012,'eeeae1',TURN,4)
        cap.face(0,0,.052,.065,.152,.013,'d9d7d1',TURN)
        for(const d of [-.05,-.023,.004,.031,.058])cap.patch(0,d,.053,.063,.003,'9c9b95',STEEL)
        f.face(x+s*.041,1.259,-.121,.099,.03,.012,'e1bf83',TURN)
      }else m.box(-s*.74,1.257,-2.101,.101,.058,.179,'dad6cc',TURN)
    }
  }
}

function rear(m,level){
  const near=!level,far=level===2,n=near?4:1
  const r=back(m,2.143)
  const bumper=back(m,2.266)
  hull(m,near?[
    [.343,.806,1.912,2.214,.079],[.394,.903,1.891,2.244,.119],[.522,.932,1.885,2.259,.122],
    [.703,.921,1.888,2.252,.115],[.732,.899,1.902,2.236,.111]
  ]:[[.362,.91,1.90,2.255,.102],[.725,.91,1.90,2.255,.102]],n,white,BODY,true,!far)
  bumper.face(0,.511,0,.732,.241,near?.043:0,piano)
  if(!far){
    bumper.face(0,.541,.009,.562,.15,.014,'28292c')
    bumper.patch(0,.54,.011,.518,.111,white,PLATE)
    bumper.face(0,.396,.009,1.075,.054,near?.016:0,alloy,STEEL)
    bumper.patch(0,.408,.012,1.014,.009,chrome,STEEL)
    if(near){
      for(let i=-4;i<=4;i++)bumper.patch(i*.106,.391,.012,.047,.021,'4a4d51',STEEL)
      m.box(0,.326,2.224,.157,.111,.102,black)
      bumper.face(0,.329,.018,.097,.089,.017,rubber)
      bumper.patch(0,.321,.021,.066,.011,silver,STEEL)
      for(const s of signs){
        bumper.disc(s*.44,.52,.005,.018,12,graphite)
        bumper.disc(s*.44,.52,.008,.013,12,'eeeeee',BODY)
      }
    }
    for(const s of signs){
      // Separate doors, rear hinge leaves, grab handle, step pads and
      // raised chrome lettering either side of the wheel carrier.
      if(near){
        m.rod(v(s*.713,.752,2.148),v(s*.713,1.208,2.148),.011,black)
        m.rod(v(s*.713,1.208,2.148),v(s*.708,1.884,2.107),.011,black)
      }
      r.patch(s*.594,1.159,.019,s===1?.180:.201,.049,white,s===1?G63:AMG)
      if(near){
        m.rod(v(s*.712,.737,2.132),v(s*.712,.775,2.132),.012,black)
        m.box(s*.69,.739,2.151,.322,.026,.149,rubber)
        m.box(s*.174,.723,2.187,.069,.065,.121,piano)
        bumper.face(s*.69,.414,-.024,.205,.046,.014,'6a1114')
        for(let i=0;i<4;i++)bumper.patch(s*(.623+i*.045),.413,-.022,.034,.023,'a51c21')
      }
    }
    r.patch(0,.759,.009,1.416,.009,'17181a')
    r.face(-.602,1.009,.005,.194,.058,.018,piano)
    r.patch(-.60,1.018,.029,.166,.018,'697178',STEEL)
    if(near)for(const y of [.878,1.262]){
      m.box(.712,y,2.141,.121,.064,.039,'e1e1e4',BODY)
      m.box(.715,y,2.164,.035,.08,.029,graphite)
    }
    r.face(0,1.855,-.020,.447,.044,.009,'15191c')
    r.patch(0,1.857,-.015,.398,.023,'ec3526',BRAKE)
  }
  for(const s of signs){
    const x=s*.682,y=.628
    const f=panel(m,v(x,y,2.262),v(.997,0,-s*.082),dy(),v(s*.082,0,.997))
    if(far){f.patch(0,0,.01,.301,.102,'dd3536',BRAKE);continue}
    f.face(0,0,0,.335,.137,near?.047:0,deep)
    f.face(0,0,.009,.309,.112,near?.038:0,'eb2d29',BRAKE)
    if(near){
      f.rim(0,0,.008,.318,.122,.037,.007,.006,'541722',STEEL,4)
      f.face(0,0,.016,.261,.046,.016,'701622')
      f.face(0,.008,.017,.188,.021,.008,'92958f',STEEL)
      f.patch(s*.12,.003,.018,.023,.038,'bf5756',TURN)
      f.patch(-.026*s,.008,.019,.122,.011,'f04637',BRAKE)
      f.face(.139*s,-.142,-.009,.072,.026,.004,black)
    }
  }
  // A full-depth polished spare cover. The face and raised three-point
  // star are aligned with the rear door, independent of wheel rotation.
  const z=1.138,N=near?52:far?11:16
  if(far){
    r.lathe(0,z,[[.431,0],[.424,.281]],N,silver,STEEL)
    r.disc(0,z,.281,.426,N,'28292b')
    return
  }
  if(near){
    r.lathe(0,z,[[.387,0],[.427,.031],[.439,.058]],N,piano)
    r.lathe(0,z,[[.439,.055],[.448,.072],[.448,.219],[.435,.248],[.413,.256]],N,chrome,STEEL)
    r.lathe(0,z,[[.414,.256],[.395,.262]],N,piano,STEEL)
  }else r.lathe(0,z,[[.434,0],[.445,.241],[.4,.259]],N,chrome,STEEL)
  r.disc(0,z,.261,.402,N,'1d1e22',GLASS,.008)
  if(near){
    r.lathe(0,z,[[.423,.251],[.414,.26]],N,white,STEEL)
    r.lathe(0,z,[[.381,.264],[.379,.264]],N,'63686a',STEEL)
    r.lathe(0,z,[[.187,.269],[.179,.27]],36,black)
  }
  r.star(0,z,.268,.162,near?36:12)
}

export function gclass(level,dim){
  const m=new Model()
  const axles=[-dim.length*.5+.887,-dim.length*.5+.887+2.890]
  lower(m,level,axles,dim.radius)
  greenhouse(m,level)
  nose(m,level)
  rear(m,level)
  return m
}
