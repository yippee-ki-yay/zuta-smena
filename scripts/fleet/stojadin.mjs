/**
 * Kragujevac five-door Zastava 101. The early 1.1-litre car has deep
 * glass, upright round lights, small steel wheels and the inclined fifth
 * door, not the boot of the related 128. Dimensions follow Automobil
 * revue's Zastava 101 retrospective (wheelbase 2449, track 1304/1320).
 */
import {Model,PI,mix,sat,abs,max,min,sin,cos,v,dx,dy,dz,signs,shade,
  white,black,rubber,silver,BODY,MATTE,STEEL,BRAKE,PLATE,MARKER,
  WINDSCREEN,REAR_GLASS,DOOR_GLASS,QUARTER_GLASS,wheel} from './kit.mjs'

const ZASTAVA=32,NUMBER=33,BEAM=40,TURN=41,MIRROR=42
const bright='e7e7df', rim='d7d6c9', gap='131415', iron='343434'
const nose=-1.783, tail=1.792, A=-.627, B=.283, C=1.668
const front=-1.186, back=1.263
const seq=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const join=(a,b,t)=>a.clone().lerp(b,t)
const levelAt=z=>.829+.068*sat((z-A)/(C-A))-.095*sat((A-z)/(A-nose))**1.65-.055*sat((z-C)/(tail-C))
const foot=z=>.189+.055*sat((abs(z)-1.43)/.35)
const breadth=(z,y)=>{
  const corner=sat((abs(z)-1.638)/.168)
  const returnLip=.033*sat((y-levelAt(z)+.105)/.105)**2
  return .773+.005*sin(PI*sat((z-nose)/(tail-nose)))-.064*sat((.467-y)/.269)**2-returnLip-.046*corner**3
}
const side=(s,z,y,extra=0)=>v(s*(breadth(z,y)+extra),y,z)
const roofEdge=(a,t)=>a<0?mix(A,-.178,t):mix(C,.967,t)
const gutter=z=>1.307+.026*sin(PI*sat((z+.178)/1.145))-.014*sat(z-.57)
function pillar(s,z,t,extra=0){
  const sill=levelAt(z),x=breadth(z,sill)
  return v(s*(mix(x,.614,t)+.015*sin(PI*t)+extra),mix(sill,gutter(z),t),z)
}
function screen(a,k,t,d=0){
  const z=roofEdge(a,t),p=pillar(1,z,t)
  return v(k*p.x,p.y+(.018+.01*t)*(1-k*k)+d*.6,z+a*((.048-.026*t)*(1-k*k)+d))
}
function roof(k,t){
  const z=mix(-.178,.967,t)
  return v(.614*k,gutter(z)+(.028+.013*sin(PI*t))*(1-k*k),z+.022*(1-k*k)*(2*t-1))
}
function hood(k,t,o=0){
  const z=mix(nose,A,t),y=levelAt(z)
  const ridges=.008*sat((abs(k)-.604)*28)*sat((.78-abs(k))*28)*sin(PI*t)
  return v(k*breadth(z,y),y+mix(.032,.018,t)*(1-k*k)-ridges+o,z-mix(.02,.048,t)*(1-k*k))
}

// Stepped dish for the chrome hub, bolts, filler cap and the main beam.
function turn(m,c,n,x,y,profile,sides,color,kind){
  const pos=(a,r,z)=>c.clone().addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a)).addScaledVector(n,z)
  for(let i=1;i<profile.length;i++){
    const [ra,za]=profile[i-1],[r,z,tint,mat]=profile[i]
    m.grid(sides,1,(u,t)=>pos(2*PI*u,mix(ra,r,t),mix(za,z,t)),tint,
      u=>n.clone().multiplyScalar(ra-r).addScaledVector(x,cos(PI*2*u)*(z-za))
        .addScaledVector(y,sin(PI*2*u)*(z-za)),mat)
  }
  if(!color)return
  const [r,z]=profile.at(-1)
  const center=m.vertex(pos(0,0,z+(kind===BEAM?.009:0)),color,kind,.5,.5)
  for(let j=0;j<sides;j++){
    const a=2*PI*j/sides
    m.vertex(pos(a,r,z),color,kind,.5+.5*cos(a),.5+.5*sin(a))
    if(j)m.tri(center,center+j,center+j+1,n)
  }
  m.tri(center,center+sides,center+1,n)
}
function wheels(m,s,z,r){
  m.pivot=[r,z]
  const c=v(s*(z===front?.652:.66),r,z)
  const p=(a,h,d)=>c.clone().add(v(s*d,cos(a)*h,sin(a)*h))
  turn(m,c,dx(s),dy(),dz(),[
    [.12,-.073],[.245,-.071,'191a1e'],[.274,-.057,'24262a'],[r,-.044,'353639'],
    [r,.044,'353639'],[.276,.058,'26272a'],[.252,.07,'1e2024'],[.227,.075,'2d2d2d'],
    [.217,.075,'1b1c20'],[.203,.072,'292a2b'],[.178,.064,'17181a'],[.173,.073,rim,STEEL],
    [.165,.074,bright,STEEL],[.153,.067,'938f84',STEEL],[.14,.046,'6b6a66',STEEL],
    [.124,.052,'bcbdb6',STEEL],[.102,.067,rim,STEEL],[.093,.074,bright,STEEL],
    [.081,.075,'161719'],[.075,.078,bright,STEEL],[.066,.084,bright,STEEL],
    [.047,.09,bright,STEEL],[.027,.093,bright,STEEL],[.022,.094,'594444',STEEL]
  ],24,'852327',STEEL)
  // Bent steel around each of the radial cooling slots.
  for(let i=0;i<12;i++){
    const a=PI*i/6
    m.grid(4,2,(u,t)=>p(a+.32*(u-.5),.115+.03*t+.004*abs(u-.5),.066-.011*t),
      (u,t)=>t<.51?'18191a':'333435',dx(s))
    m.grid(3,1,(u,t)=>p(a+.317*(u-.5),.114+.005*t,.066+t*.001),bright,dx(s),STEEL)
  }
  for(let i=0;i<4;i++)turn(m,p(.23+PI*i/2,.092,.071),dx(s),dy(),dz(),
    [[.01,0],[.009,.01,'757473',STEEL]],6,'a1a19a',STEEL)
  for(const t of [-1,0,1]){
    m.grid(24,1,(u,q)=>p(u*2*PI,r+.0004,(q-.5)*.004+t*.027),'1b1b1e',u=>v(0,cos(PI*2*u),sin(PI*2*u)))
  }
  const face=(x,y)=>c.clone().add(v(.095*s,y,-x*s))
  for(const e of signs)m.rod(face(-.011,.011*e),face(.011,.011*e),.003,bright,STEEL)
  m.rod(face(.011,.011),face(-.011,-.011),.003,bright,STEEL)
  m.pivot=null
}

function body(m,level,r){
  const near=level===0,far=level===2
  const g=near?20:far?4:7
  for(const s of signs){
    // The wheel opening blends smoothly into the long shoulder line.
    const lands=(near?[nose,-1.76,-1.69,-1.617,-.735,A,-.317,.028,B,.566,.814,1.635,C,1.744,tail]:
      far?[nose,A,tail]:[nose,-1.697,A,B,.785,C,tail]).map(q=>[q,foot(q)])
    for(const axle of [front,back]){
      const n=near?24:far?4:8
      // Flatter than a semicircle at the top and slightly tucked below
      // the hub line, as on the first-series punched wheel opening.
      const opening=(u,d=0,extra=0)=>{
        const c=cos(PI*u),w=sin(PI*u)
        const z=axle-(.342+d)*Math.sign(c)*abs(c)**.906
        const y=r+(.337+d-(axle===back?.015:0))*w**.892
        return side(s,z,y,extra)
      }
      for(const t of seq(n)){
        const p=opening(t)
        lands.push([p.z,p.y])
      }
      for(const z of [axle-.342,axle+.342])lands.push([z,foot(z)])
      if(!far){
        m.grid(n,1,(u,t)=>{
          const p=opening(u)
          p.x=mix(.51*s,p.x,t)
          return p
        },'171719',u=>v(0,-sin(PI*u),cos(PI*u)))
        m.grid(n,1,(u,t)=>{
          const p=opening(u)
          return v(.526*s,mix(.23,p.y,t),p.z)
        },'101114',dx(s))
        const bands=near?[[0,-.019],[0,.015],[.008,.017],[.023,.008],[.029,0]]:[[0,.017],[.029,0]]
        m.grid(n,bands.length-1,(u,t,i,j)=>opening(u,bands[j][0],bands[j][1]),
          (u,t)=>shade(white,.75+.25*sat(t*3)),dx(s),BODY)
      }
      if(near)wheels(m,s,axle,r)
      else wheel(m,level,s,axle,.735,r,7)
    }
    lands.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    const ys=near?[.19,.217,.259,.303,.331,.347,.386,.522,.633,.671,.688,.703,.715,.739,.776,.802,.851,.9]:
      far?[.19,.9]:[.19,.577,.9]
    m.grid(lands.length-1,ys.length-1,(u,t,i,j)=>{
      const [z,b]=lands[i]
      const y=min(levelAt(z),max(b,ys[j]))
      return side(s,z,y,near&&j===10?.008:near&&j===11?-.002:0)
    },(u,t)=>shade(white,.68+.32*sat(t*2.7)),dx(s),BODY)
    if(!far){
      m.grid(near?22:6,1,(u,t)=>side(s,mix(-1.71,1.704,u),.684+.012*t,.012),silver,dx(s),STEEL)
      m.grid(8,1,(u,t)=>side(s,mix(-.804,.878,u),.205+.019*t,.007),'474446',dx(s))
    }
    const z=s<0?nose:tail
    m.grid(g,near?13:far?1:3,(u,t)=>{
      const y=mix(foot(z),levelAt(z),t),k=2*u-1
      return v(k*breadth(z,y),y+.032*t*(1-k*k),z+s*.02*(1-k*k))
    },(u,t)=>shade(white,.72+.28*sat(t*2)),dz(s),BODY)
  }
  m.grid(g,near?18:far?1:3,(u,t)=>hood(2*u-1,t),white,dy(),BODY)
  m.grid(g,near?13:far?2:4,(u,t)=>roof(2*u-1,t),white,dy(),BODY)
  // Short rolled lip from the lower rear window to the lamp panel.
  m.grid(g,near?6:1,(u,t)=>{
    const k=2*u-1,y=levelAt(tail)
    return join(screen(1,k,0),v(k*breadth(tail,y),y+.032*(1-k*k),tail+.02*(1-k*k)),t)
  },white,v(0,1,.54),BODY)
  m.box(0,.208,0,1.124,.115,3.229,'141417')
  if(!far)for(const z of [front,back])m.box(0,.247,z,1.27,.071,.087,'202123')
}

function glazing(m,level){
  const near=level===0,far=level===2
  function pane(surface,normal,kind){
    const H=near?10:far?1:2,W=near?12:far?2:4,base=near?.007:.021
    function at(u,t,trim,offset){
      const x=.032*sat((abs(t-.5)-.35)*6.7)**2-trim
      return surface(mix(x,1-x,u),mix(-trim*1.75,1+trim*1.75,t),offset)
    }
    m.grid(W,H,(u,t)=>at(u,t,0,base),white,normal,kind)
    if(far)return
    const trim=near?[[0,0],[.012,.005,black],[.018,.006,bright,STEEL],[.022,.004,iron],[.029,-.008,black]]:
      [[0,0],[.021,0,black]]
    for(let edge=0;edge<4;edge++)for(let i=1;i<trim.length;i++){
      const [d0,h0]=trim[i-1],[d,h,col,mat]=trim[i]
      m.grid(edge<2?W:H,1,(u,t)=>at(edge<2?u:edge-2,edge<2?edge:u,mix(d0,d,t),base+mix(h0,h,t)),
        col,normal,mat)
    }
  }
  for(const s of signs){
    const rear=s>0
    const hint=v(0,rear?1.3:.7,s)
    m.grid(near?18:far?3:6,near?9:far?1:3,(u,t)=>screen(s,u*2-1,t),white,hint,BODY)
    pane((u,t,d)=>screen(s,(u*2-1)*s*(rear?.884:.916),mix(rear?.178:.092,.901,t),d),
      hint,rear?REAR_GLASS:WINDSCREEN)
    const sideAt=(u,t,d=0)=>pillar(s,mix(roofEdge(-1,t),roofEdge(1,t),u),t,d)
    m.grid(near?18:far?3:8,near?9:far?1:3,(u,t)=>sideAt(u,t),white,dx(s),BODY)
    for(const door of [true,false]){
      pane((u,t,d)=>{
        const f=mix(.085,.903,t)
        const z0=door?roofEdge(-1,f)+.055:B+.054
        const z1=door?B-.047:mix(1.153,.834,f)-.042*f**5
        return pillar(s,mix(z0,z1,u),f,d)
      },dx(s),door?DOOR_GLASS:QUARTER_GLASS)
    }
    if(far)continue
    for(const post of [-.109,.718]){
      m.grid(1,near?8:2,(u,t)=>pillar(s,post+.019*u,mix(.072,.916,t),.026),rubber,dx(s))
      if(near)m.grid(1,8,(u,t)=>pillar(s,post+.01*u,mix(.072,.916,t),.027),bright,dx(s),STEEL)
    }
    m.grid(near?18:6,1,(u,t)=>sideAt(u,.97+.03*t,.012),bright,dx(s),STEEL)
    m.grid(near?14:5,1,(u,t)=>sideAt(mix(.021,.82,u),.017+.032*t,.009),silver,dx(s),STEEL)
    // Distinctive dark extraction grille on the inclined rear pillar.
    const cPost=(u,t,o)=>pillar(s,mix(1.199,1.424-.107*t,u)-.184*t,.205+.49*t,o)
    m.grid(2,3,(u,t)=>cPost(u,t,.014),iron,dx(s))
    if(near)for(let j=0;j<8;j++){
      m.grid(1,1,(u,t)=>cPost(.062+u*.882,.047+j*.114+t*.067,.018),black,dx(s))
    }
  }
}

function doors(m,level){
  if(level===2)return
  for(const s of signs){
    for(const z of [A+.014,B,1.216]){
      // The rear door wraps under the B-pillar, then runs back above the
      // wheel. Keep its shut line and both bright handles on the skin.
      const cut=q=>z>1?z-.331*sat((.646-q)/.206)**.59:z
      const last=levelAt(z)
      m.grid(1,level===0?19:5,(u,t)=>{
        const y=mix(.235,last,t)
        return side(s,cut(y)+.006*u,y,level===0?.009:.015)
      },gap,dx(s))
      if(level===1){
        if(z>A+.02)m.box(.771*s,last-.082,z-.139,.013,.025,.147,bright,STEEL)
        continue
      }
      m.grid(1,9,(u,t)=>{
        const q=z<0?roofEdge(-1,t)+.014:z>1?mix(z,.848,t):z
        return pillar(s,q+.006*u,t,.009)
      },gap,dx(s))
      if(z<0)continue
      const x=z-.139,h=levelAt(x)-.078,p=side(s,x,h,.011)
      m.box(p.x,p.y,p.z,.011,.042,.164,iron)
      m.box(p.x+s*.007,p.y+.005,p.z,.014,.029,.15,bright,STEEL)
      m.box(p.x+s*.015,p.y-.002,p.z,.007,.018,.13,black)
      m.box(p.x+s*.022,p.y+.011,p.z,.015,.013,.138,bright,STEEL)
      if(z===B)turn(m,side(s,x+.047,h-.056,.011),dx(s),dy(),dz(),[[.014,0],[.012,.006,bright,STEEL]],9,'615951',STEEL)
    }
    if(level===1)continue
    m.grid(11,1,(u,t)=>side(s,mix(A+.011,.89,u),.234+t*.006,.008),gap,dx(s))
    const mount=side(s,-.428,.792,.026)
    const mirror=v(.819*s,.948,-.377)
    m.rod(mount,mirror,.018,silver,STEEL)
    m.box(mount.x,mount.y,mount.z,.023,.041,.063,bright,STEEL)
    turn(m,mirror,v(.202*s,0,.979),v(.979,0,-.202*s),dy(),
      [[0,-.032],[.044,-.026,bright,STEEL],[.056,-.009,bright,STEEL],[.057,.007,bright,STEEL],[.051,.009,black]],
      16,'b3c7d1',MIRROR)
    turn(m,side(s,-1.582,.561,.003),dx(s),dy(),dz(),[[.021,0],[.021,.008,silver,STEEL],[.017,.01,iron]],13,'ef881e',TURN)
    if(s===1){
      turn(m,side(s,1.462,.732,.005),dx(s),dy(),dz(),[[.048,0],[.046,.008,gap],[.039,.013,bright,STEEL]],16,'868889',STEEL)
    }
    m.grid(1,20,(u,t)=>hood(s*(.814+.008*u),mix(.006,.984,t),.004),gap,dy())
    for(let i=0;i<15;i++){
      const k=.139+i*.029
      m.grid(1,4,(u,t)=>hood(s*(k+u*.012),.845+.081*t,.003),gap,dy())
    }
    const arm=screen(-1,s*.39-.148,.024,.02)
    const tip=u=>screen(-1,s*.375+.29*u,.162-.058*u,.026)
    m.rod(arm,tip(0),.011,silver,STEEL)
    m.grid(7,1,(u,t)=>tip(2*u-1).addScaledVector(dy(),.011*t),gap,dz(-1))
    m.grid(1,12,(u,t)=>screen(1,s*(.937+.007*u),t,.005),gap,dz(1))
    m.grid(1,5,(u,t)=>v(s*(.669+.005*u),.708+t*.138,1.799),gap,dz(1))
  }
  if(level!==0)return
  m.grid(19,1,(u,t)=>hood(.814*(u*2-1),.98+.005*t,.005),gap,dy())
  m.grid(19,1,(u,t)=>v((u-.5)*1.345,.707+t*.005,1.816-.018*(u*2-1)**2),gap,dz(1))
}

// Dark recessed mesh with the original-style framed Z in the centre.
function grille(m,near,far){
  m.box(0,.582,-1.784,1.432,.223,.057,'15161a')
  if(near){
    // Expanded metal diamond pattern behind the bright grille blade.
    const surface=(u,t)=>v((u-.5)*.956,.492+t*.18,-1.817)
    for(let i=-5;i<28;i++)for(const lean of signs){
      const x=i*.036
      const a=max(0,-x/.18),b=min(1,(.956-x)/.18)
      if(b<=a)continue
      m.grid(1,1,(u,t)=>{
        const f=mix(a,b,t)
        return surface((x+.18*f+.004*u)/.956,lean>0?f:1-f)
      },'757572',dz(-1),STEEL)
    }
    for(const t of [-1,0,1]){
      m.box(0,.582+.108*t,-1.822,t?1.412:1.02,t?.011:.018,.011,bright,STEEL)
    }
    for(const s of signs){
      m.box(s*.71,.584,-1.819,.012,.222,.01,bright,STEEL)
      m.box(s*.485,.584,-1.821,.013,.217,.011,'292c2b')
    }
    m.box(0,.585,-1.83,.116,.111,.014,bright,STEEL)
    m.box(0,.585,-1.839,.099,.095,.008,'162538')
    const p=(x,y)=>v(x,.585+y,-1.846)
    for(const k of signs)m.rod(p(-.03,k*.029),p(.03,k*.029),.009,bright,STEEL)
    m.rod(p(-.024,.024),p(.024,-.024),.009,bright,STEEL)
  }else{
    m.grid(1,1,(u,t)=>v((u-.5)*.998,.576+.014*t,-1.816),silver,dz(-1),STEEL)
    m.grid(1,1,(u,t)=>v((u-.5)*.105,.539+.096*t,-1.821),'354673',dz(-1),STEEL)
  }
  for(const s of signs){
    const bands=near?[[.111,0],[.106,.011,black],[.103,.017,bright,STEEL],[.097,.02,bright,STEEL],
      [.091,.017,iron],[.086,.019,bright,STEEL]]:far?[[.089,.017]]:[[.105,0],[.091,.017,silver,STEEL]]
    turn(m,v(s*.595,.584,-1.817),dz(-1),dx(-1),dy(),bands,near?30:far?7:10,white,BEAM)
    if(near){
      m.box(.567*s,.31,-1.77,.217,.079,.085,'282a2c')
      m.box(.567*s,.31,-1.814,.204,.068,.007,bright,STEEL)
      for(const t of signs)m.grid(10,2,(u,q,i)=>v(s*(.567+t*.05)+.093*(u-.5),.285+.05*q,-1.824-.001*(i%2)),
        t<0?'f2e4c7':'f08513',dz(-1),t<0?MARKER:TURN)
    }else m.grid(1,1,(u,t)=>v(s*(.496+.163*u),.283+.056*t,-1.816),'f08513',dz(-1),TURN)
  }
}

function trim(m,level){
  const near=level===0,far=level===2
  grille(m,near,far)
  for(const a of signs){
    const head=a<0,H=head?.408:.409
    const beam=(u,t,d=0)=>{
      const k=2*u-1
      return v(k*.751,H+.104*(t-.5),a*(1.897-.027*k*k-.164*k**16-.015*(2*t-1)**2+d))
    }
    m.grid(near?36:far?4:10,near?6:1,(u,t)=>beam(u,t),bright,u=>v(u-.5,0,a),STEEL)
    if(!far)m.grid(near?34:8,1,(u,t)=>beam(u,.399+.202*t,near?.004:-.01),rubber,dz(a))
    if(near){
      for(const s of signs){
        m.grid(34,1,(u,t)=>beam(u,s<0?0:1,-.039*t),silver,dy(s),STEEL)
        m.grid(5,1,(u,t)=>beam(s<0?0:1,u,-.039*t),silver,dx(s),STEEL)
        const p=beam(.5+s*.265,.5)
        m.box(p.x,p.y,p.z-.071*a,.047,.057,.147,black)
        m.box(p.x,p.y,p.z+.009*a,.03,.132,.028,bright,STEEL)
        m.box(p.x,p.y,p.z+.024*a,.019,.117,.01,rubber)
      }
    }
    const y=head?.404:.583,z=head?-1.918:1.845
    if(near)m.box(0,y,z-.02*a,.532,.129,.039,'18191b')
    m.grid(1,1,(u,t)=>v(a*.511*(u-.5),y+.112*(t-.5),z),white,dz(a),PLATE)
  }
  // Rectangular early lights are inset in the high rear cross member.
  for(const s of signs){
    if(!far){
      m.box(s*.544,.589,1.781,.324,.148,.061,black)
      m.box(s*.544,.589,1.815,.311,.137,.008,bright,STEEL)
    }
    for(const [x,w,tint,kind] of [[.437,.088,'e3dfd3',STEEL],[.546,.12,white,BRAKE],[.655,.088,'e68422',TURN]]){
      m.grid(near?12:1,near?4:1,(u,t,i)=>v(s*x+w*(u-.5),.531+.112*t,1.823+(near?.002*(i%2)+.004*sin(t*PI):0)),
        tint,dz(1),kind)
    }
    if(!near)continue
    for(const x of [.485,.609])m.box(s*x,.586,1.826,.006,.122,.014,rubber)
    for(const y of [.551,.621])m.box(s*.431,y,1.832,.075,.004,.003,'b3b3ab',STEEL)
    for(const x of [.415,.672])turn(m,v(x*s,.588,1.832),dz(),dx(),dy(),[[.0035,0]],7,'676867',STEEL)
    m.box(s*.285,.589,1.811,.032,.087,.061,'26282b')
  }
  if(!near)return
  for(const [x,w,kind] of [[-.493,.205,ZASTAVA],[.518,.079,NUMBER]]){
    m.box(x,.771,1.806,w+.015,.043,.014,'1b1e21')
    m.grid(1,1,(u,t)=>v(x+w*(u-.5),.754+.034*t,1.815),white,dz(),kind)
  }
  m.box(0,.776,1.819,.117,.026,.032,bright,STEEL)
  turn(m,v(0,.76,1.837),dz(),dx(),dy(),[[.012,0]],10,'28292c',STEEL)
  turn(m,v(.429,.196,1.85),dz(),dx(),dy(),[[.024,-.322],[.024,.005,'878989',STEEL],[.02,.009,bright,STEEL]],15,black,MATTE)
}

export function stojadin(level,dim){
  const m=new Model()
  body(m,level,dim.radius)
  glazing(m,level)
  doors(m,level)
  trim(m,level)
  return m
}
