// City courier hybrid. Same frame of reference as the rider rig: right X,
// up Y, forward -Z. Leave the crank arms and pedals free to animate.
import {Model,v,dx,dy,dz,PI,sin,cos,abs,mix,signs,white,black,silver,rubber,
  MATTE,BODY,STEEL,BRAKE,DRL,MARKER} from './kit.mjs'

const tau=PI*2,ink='171a1d',graphite='40474b',alloy='a4aaae',hiVis='ffbd1c'
const point=(a,b,k)=>a.clone().lerp(b,k)

export function bicycle(level,dim){
  const m=new Model(),near=level===0,far=level===2
  const R=dim.radius,rear=dim.length*.5-R,front=-rear
  const axle=v(0,.30,.104),seat=v(0,.767,.2),head=v(0,.876,-.352),crown=v(0,.731,-.403)
  const sides=near?10:far?3:5

  // Tube frames are tapered in their own local coordinates. Squashing
  // the down tube along X gives the oval section of a hydroformed frame.
  function tube(a,b,r,color,kind=MATTE,n=sides,end=r,aspect=1,cap=false){
    const axis=b.clone().sub(a).normalize()
    const normal=(abs(axis.x)<.89?dx():dy()).cross(axis).normalize()
    const other=axis.clone().cross(normal)
    const dir=(u,h=1)=>normal.clone().multiplyScalar(cos(u*tau)).addScaledVector(other,sin(u*tau)*h)
    m.grid(n,1,(u,t)=>point(a,b,t).addScaledVector(dir(u,aspect),mix(r,end,t)),
      color,u=>dir(u,1/aspect),kind)
    if(cap&&!far)for(const s of signs){
      const center=s<0?a:b
      m.grid(n,1,(u,t)=>center.clone().addScaledVector(dir(u,aspect),t*(s<0?r:end)),color,
        axis.clone().multiplyScalar(s),kind)
    }
  }
  const crossbar=(p,w,r,color,kind=MATTE,n=sides)=>tube(
    v(p.x-w,p.y,p.z),v(p.x+w,p.y,p.z),r,color,kind,n,r,1,true)
  function wire(points,r,color=ink,kind=MATTE,n=near?5:3){
    for(let j=1;j<points.length;j++)tube(points[j-1],points[j],r,color,kind,n)
  }
  const cable=(a,b,c,d,r=.003)=>{
    const line=[]
    for(let i=0;i<=13;i++){
      const t=i/13,q=1-t
      line.push(a.clone().multiplyScalar(q*q*q).addScaledVector(b,3*t*q*q).addScaledVector(c,3*t*t*q).addScaledVector(d,t*t*t))
    }
    wire(line,r,ink,MATTE,4)
  }
  const radial=(p,x,r,t)=>v(p.x+x,p.y+r*cos(t),p.z+r*sin(t))
  function annulus(p,x0,r0,x1,r1,color,kind=MATTE,n=near?36:far?12:18){
    m.grid(n,1,(u,t)=>radial(p,mix(x0,x1,t),mix(r0,r1,t),u*tau),color,
      u=>v(r0-r1,(x1-x0)*cos(u*tau),(x1-x0)*sin(u*tau)),kind)
  }

  // All rotating parts share the tyre pivot, including brake discs, valve
  // stems, reflective spoke inserts and the freehub on the drive side.
  for(const z of [front,rear]){
    const p=v(0,R,z)
    m.pivot=[R,z]
    const count=near?44:far?12:20
    const tire=near?[
      [-.014,R-.032],[-.021,R-.024],[-.021,R-.02],[-.02,R-.013],[-.013,R-.004],
      [-.008,R-.0015],[0,R],[.008,R-.0015],[.013,R-.004],[.02,R-.013],
      [.021,R-.02],[.021,R-.024],[.014,R-.032]
    ]:far?[[-.023,R-.043],[-.022,R],[.022,R],[.023,R-.043]]:[
      [-.014,R-.038],[-.022,R-.018],[0,R],[.022,R-.018],[.014,R-.038]
    ]
    for(let j=1;j<tire.length;j++){
      const reflector=near&&(j===2||j===11)
      const dark=near&&j>=4&&j<=9?'2a2b2d':ink
      annulus(p,...tire[j-1],...tire[j],reflector?'c7c8bd':dark,MATTE,count)
    }
    if(!far){
      for(const s of signs){
        annulus(p,s*.014,R-.032,s*.015,R-.038,'73787d',STEEL,count)
        annulus(p,s*.015,R-.038,s*.009,R-.052,'303339',STEEL,count)
      }
      annulus(p,.009,R-.052,-.009,R-.052,graphite,STEEL,count)
    }
    if(near){
      // Stagger the two rows of shallower tread next to the slick centre.
      for(const s of signs)for(let j=0;j<52;j++){
        const a=tau*(j+(s<0?.5:0))/52
        m.quad(radial(p,.004*s,R-.0001,a),radial(p,.004*s,R-.0001,a+.021),
          radial(p,.015*s,R-.0047,a+.069),radial(p,.015*s,R-.0047,a+.042),
          '131619',v(s*.28,cos(a),sin(a)))
      }
      const a=.36
      tube(radial(p,0,R-.052,a),radial(p,0,R-.075,a),.0038,silver,STEEL,5)
      tube(radial(p,0,R-.072,a),radial(p,0,R-.081,a),.0045,ink,MATTE,5)
    }
    // Three-cross lacing on narrow hub flanges. Keep a few broader spokes
    // at distance so the wheels still read in motion at small screen sizes.
    const n=near?32:far?6:12
    for(let j=0;j<n;j++){
      const s=j%2?1:-1
      const a=j*tau/n,h=a+(j%4<2?-1:1)*(near?.97:.48)
      const from=radial(p,s*.027,near?.02:.012,h)
      const to=radial(p,s*.002,R-(far?.034:.05),a)
      if(near){
        tube(from,to,.00128,'878c8c',STEEL,4)
        tube(point(from,to,.961),to,.0024,alloy,STEEL,4)
      }else{
        const r=far?.004:.0024
        for(const x of signs)m.quad(radial(from,0,r,a+PI/2),radial(to,0,r,a+PI/2),
          radial(to,0,r,a-PI/2),radial(from,0,r,a-PI/2),'737a7c',dx(x),STEEL)
      }
    }
    crossbar(p,.042,.014,graphite,STEEL,near?14:far?4:7)
    if(!far){
      for(const s of signs){
        crossbar(radial(p,.027*s,0,0),.0026,.023,'666b70',STEEL,near?14:6)
        const t=s<0?.7:PI+.7
        const a=radial(p,.003*s,.218,t)
        m.rod(radial(a,0,.034,t-PI/2),radial(a,0,.034,t+PI/2),.012,'eb8b15',MARKER,.008)
      }
    }
    if(near){
      // A machined six-arm rotor on the left of each hub.
      const brake=(a,r)=>radial(p,-.04,r,a)
      for(const s of signs)annulus(p,-.04+s*.001,.064,-.04+s*.001,.08,'b5b8b9',STEEL)
      annulus(p,-.041,.08,-.039,.08,'7b8286',STEEL)
      for(let k=0;k<6;k++){
        const a=k*tau/6
        for(const s of signs)m.quad(brake(a,.014),brake(a+.51,.014),brake(a+.69,.065),
          brake(a+.542,.065),graphite,dx(s),STEEL)
        for(let j=0;j<3;j++){
          const f=a+j*.313
          const cut=radial(p,-.0419,.072,f)
          m.grid(6,1,(u,t)=>radial(cut,0,.0036*t,u*tau),black,dx(-1))
        }
      }
    }
    m.pivot=null
  }


  // Main triangle and the two slender stays on each side. The rear tyre
  // goes between the stays, with space for the cassette and hydraulic hose.
  tube(axle,seat,.021,white,BODY,sides,.018)
  tube(head,seat,.022,white,BODY,sides,.015,.85)
  tube(axle,crown,.032,white,BODY,sides,.026,.76)
  tube(crown,head,.026,white,BODY,sides,.023)
  crossbar(axle,.039,.033,graphite,STEEL,near?14:5)
  for(const s of signs){
    const dropout=v(s*.063,R,rear)
    const a=v(s*.044,.313,.235),b=v(s*.043,.645,.302)
    tube(v(s*.023,axle.y,axle.z),a,.012,white,BODY,sides,.011)
    tube(a,dropout,.011,white,BODY,sides,.008)
    tube(v(s*.009,.74,.195),b,.008,white,BODY)
    tube(b,dropout,.008,white,BODY,sides,.007)
    // Swept fork blades and contrasting fork crown.
    const toe=v(s*.054,R,front),elbow=v(s*.044,.447,-.503)
    const fork=v(.042*s,.697,-.421)
    tube(toe,elbow,.014,ink,MATTE,sides,.016)
    tube(elbow,fork,.016,ink,MATTE,sides,.019)
    tube(fork,crown,.019,graphite,MATTE,sides,.022)
    if(near){
      for(const q of [toe,dropout]){
        crossbar(q,.009,.013,ink,STEEL)
        crossbar(q,.012,.0075,alloy,STEEL,6)
      }
      const l=point(elbow,fork,.783)
      tube(l,point(elbow,fork,.862),.0192,hiVis)
      // Short reflective frame chevrons, separate from the paint channel.
      for(let j=0;j<3;j++){
        const t=.55+j*.058
        const p=(along,h)=>{
          const q=point(axle,crown,along)
          return q.add(v(s*.0229,h*.012,h*.01))
        }
        m.quad(p(t,-1),p(t+.028,-1),p(t+.049,1),p(t+.02,1),ink,dx(s))
      }
    }
  }
  if(near){
    tube(point(head,seat,.248),point(head,seat,.317),.0215,graphite,MATTE,sides,.0215,.87)
    for(const [y,z] of [[R+.071,front+.026],[R+.065,rear-.033]]){
      m.box(-.048,y,z,.03,.054,.039,ink)
      m.box(-.064,y+.008,z,.008,.018,.021,alloy,STEEL)
    }
    cable(v(-.053,.446,-.515),v(-.076,.577,-.482),v(-.082,.66,-.502),v(-.018,.802,-.393))
    cable(v(-.048,.427,.513),v(-.049,.505,.391),v(-.054,.645,.305),v(-.021,.717,.184))
    wire([v(-.021,.717,.184),v(-.024,.84,-.337),v(-.017,.851,-.363)],.003,ink,MATTE,4)
    // A refill bottle and stainless cage on the forward face of the seat
    // tube. Keep both inside the width swept by the rider's crank arms.
    const bottle=(t,x=0,z=0)=>v(x,.425+t*.229,.073+t*.047+z)
    const rings=[
      [0,.028],[.041,.034],[.303,.034],[.351,.032],[.407,.032],[.449,.034],
      [.671,.034],[.719,.029],[.79,.026],[.826,.03],[.886,.03],[.93,.009],[1,.008]
    ]
    for(let j=1;j<rings.length;j++){
      const [start,a]=rings[j-1],[end,b]=rings[j]
      tube(bottle(start),bottle(end),a,j>8?ink:j===4||j===7?hiVis:'899799',MATTE,16,b,1,j===rings.length-1)
    }
    for(const s of signs){
      wire([bottle(.12,0,.051),bottle(.002,.017*s,.029),bottle(.036,.034*s,-.005),
        bottle(.49,.034*s,-.009),bottle(.672,.024*s,.022),bottle(.71,0,.049)],.0025,alloy,STEEL,6)
    }
  }

  // The stationary guard and chainline stay within the animated crank
  // clearance. The rider owns the two pedals, cranks and their rotation.
  const drive=v(.055,axle.y,axle.z),hub=v(.055,R,rear)
  if(far){
    annulus(drive,0,.091,0,0,graphite)
    annulus(drive,0,0,0,.091,graphite)
    tube(radial(drive,0,.089,0),radial(hub,0,.041,0),.005,ink)
  }else{
    for(const s of signs){
      const k=s*.0024
      annulus(drive,k,s>0?.087:.063,k,s>0?.063:.087,graphite,STEEL)
      annulus(hub,k,s>0?.044:0,k,s>0?0:.044,'777979',STEEL,near?24:8)
    }
    annulus(drive,-.0024,.087,.0024,.087,alloy,STEEL)
    for(let i=0;i<5;i++){
      const a=i*tau/5
      for(const s of signs){
        const p=(t,r)=>radial(drive,s*.002,r,t+a)
        m.quad(p(-.36,.014),p(.36,.014),p(.293,.066),p(.049,.066),ink,dx(s))
      }
      if(near)crossbar(radial(drive,0,.069,a),.004,.004,alloy,STEEL,6)
    }
    if(near){
      for(let i=0;i<42;i++){
        const t=i*tau/42
        for(const s of signs)m.quad(radial(drive,.0022*s,.085,t),radial(drive,.0022*s,.085,t+.102),
          radial(drive,.0022*s,.091,t+.082),radial(drive,.0022*s,.091,t+.021),alloy,dx(s),STEEL)
      }
      for(let i=0;i<7;i++){
        const p=radial(hub,-.022+i*.0042,0,0)
        const r=.064-.0052*i
        annulus(p,.001,r,.001,.019,i%2?'5c6162':'9da0a0',STEEL,18)
        annulus(p,-.001,r,.001,r,graphite,STEEL,18)
      }
    }
    const upper=v(.055,.277,.572),lower=v(.055,.204,.52)
    for(const q of [upper,lower])crossbar(q,.0048,.017,graphite,STEEL,near?12:6)
    const chain=[]
    for(let i=0;i<=16;i++)chain.push(radial(drive,0,.089,-PI+i*PI/16))
    for(let i=0;i<=8;i++)chain.push(radial(hub,0,.043,i*PI/14))
    chain.push(v(.055,.274,.589),v(.055,.211,.538),v(.055,.187,.517),chain[0])
    wire(chain,.0046,'343637',STEEL,near?5:3)
    if(near){
      // Alternating chain side plates are visible against the darker stays.
      for(const [a,b] of [[chain[16],chain[17]],[chain.at(-2),chain[0]]]){
        for(let j=0;j<17;j++){
          const q=point(a,b,(j+.14)/17),w=point(a,b,(j+.74)/17)
          const p=(u,t)=>u.clone().add(v(.0048,.0034*t,0))
          m.quad(p(q,-1),p(q,1),p(w,1),p(w,-1),alloy,dx(),STEEL)
        }
      }
      m.rod(v(.068,R,rear),v(.063,.28,.576),.018,graphite,STEEL)
      m.rod(v(.064,.277,.572),v(.064,.204,.52),.011,alloy,STEEL)
      cable(v(.064,.279,.58),v(.113,.392,.658),v(.087,.431,.551),v(.058,.385,.495))
    }
  }

  // Seat post, adjuster, tubular saddle rails and a tapered padded saddle.
  const clamp=v(0,near?.851:.881,.221)
  tube(seat,clamp,.0135,graphite,STEEL)
  if(near){
    tube(point(seat,axle,.022),point(seat,clamp,.117),.022,ink,STEEL)
    crossbar(seat,.027,.0058,alloy,STEEL,6)
    crossbar(clamp,.021,.011,graphite,STEEL)
    for(const s of signs)wire([v(s*.013,.868,.143),v(s*.016,.851,.201),v(s*.016,.852,.26),
      v(s*.035,.871,.297)],.0043,alloy,STEEL,5)
  }
  const saddle=[
    [.097,.007,.882,.889],[.107,.021,.87,.893],[.17,.024,.868,.894],
    [.203,.032,.865,.897],[.226,.047,.864,.902],[.252,.064,.865,.905],
    [.287,.073,.87,.913],[.321,.061,.878,.917],[.337,.018,.885,.91]
  ]
  const rows=near?saddle:far?[saddle[0],saddle[4],saddle[7]]:saddle.filter((_,j)=>j%2===0)
  const section=(u,i)=>{
    const [z,w,base,top]=rows[i],a=u*tau
    return v(cos(a)*w,mix(base,top,.5+.5*sin(a)),z)
  }
  m.grid(near?16:far?4:8,rows.length-1,(u,t,i,j)=>section(u,j),
    u=>u<.5?rubber:ink,u=>v(cos(u*tau),sin(u*tau),0))
  if(!far)for(const s of signs){
    const i=s<0?0:rows.length-1
    m.grid(near?16:6,1,(u,t)=>section(u,i).lerp(v(0,(rows[i][2]+rows[i][3])*.5,rows[i][0]),t),ink,dz(s))
  }
  if(near)for(const s of signs)wire(rows.map(([z,w,base,top])=>v(s*(w+.001),mix(base,top,.53),z)),
    .0017,'727476',MATTE,4)

  // Riser bar with the grip centres at +/-275,1050,-398 mm. The yoke,
  // external brake housings and bell sit inboard of the rider's hands.
  const steerer=v(0,.945,-.334),stem=v(0,1.014,-.447)
  tube(head,steerer,.017,graphite,STEEL)
  tube(steerer,stem,.019,ink,MATTE,sides,.015)
  crossbar(stem,.033,.021,graphite,STEEL)
  for(const s of signs){
    const handle=x=>v(s*x,1.05,-.398+.16*(x-.275))
    wire([stem,v(s*.084,1.014,-.443),v(s*.16,1.044,-.423),handle(.23)],.0118,graphite,STEEL,sides)
    tube(handle(.2316),handle(.3184),.0163,rubber,MATTE,sides,.0163,1,true)
    if(!far){
      tube(handle(.212),handle(.232),.019,ink,STEEL,sides,.018,1,true)
      const lever=v(.197*s,1.035,-.456)
      wire([handle(.216),lever,v(.252*s,1.024,-.467),v(.309*s,1.021,-.457)],.006,alloy,STEEL)
      if(near){
        m.box(s*.197,1.044,-.438,.03,.031,.032,ink)
        for(let j=0;j<9;j++)tube(handle(.234+j*.0096),handle(.237+j*.0096),.017,graphite,MATTE,8)
        cable(lever,v(.177*s,1.017,-.588),v(.064*s,.764,-.551),
          v(s*.018,.813,-.388),.0036)
        tube(handle(.314),handle(.3184),.0174,ink,STEEL,8,.0174,1,true)
      }
    }
  }
  if(near){
    tube(v(-.135,1.043,-.426),v(-.135,1.066,-.426),.007,ink)
    tube(v(-.135,1.066,-.426),v(-.135,1.083,-.426),.019,graphite,STEEL,10,.012,1,true)
    for(let i=0;i<4;i++)tube(point(head,steerer,.09+i*.173),point(head,steerer,.23+i*.173),.019,ink)
  }

  // Curved full-coverage guards, wire stays and a short commuter rack.
  if(!far){
    for(const z of [front,rear]){
      const p=v(0,R,z)
      const guard=(u,t)=>{
        const a=mix(z===rear?-1.33:-.839,z===rear?1.231:1.168,t)
        return radial(p,.027*(u*2-1),R+.014-.009*(2*u-1)**2,a)
      }
      m.grid(near?5:2,near?28:10,guard,ink,(u,t)=>{
        const q=guard(u,t)
        return v(.73*(u*2-1),q.y-p.y,q.z-p.z)
      })
      if(near){
        for(const s of signs){
          const points=[]
          for(let i=0;i<=19;i++)points.push(guard(s>0?1:0,i/19))
          wire(points,.0025,'46494c',STEEL,4)
          for(const u of [.15,.86])tube(v(s*.052,R,z),guard(s>0?1:0,u),.0026,alloy,STEEL,4)
        }
      }
    }
    for(const s of signs){
      const a=v(s*.064,.754,.348),b=v(s*.064,.754,.858)
      tube(a,b,.006,graphite,STEEL)
      tube(v(s*.065,R,rear),point(a,b,.88),.0052,ink,STEEL)
      tube(a,v(s*.021,.722,.201),.005,ink,STEEL)
      if(near){
        tube(v(s*.065,R,rear),point(a,b,.44),.0049,ink,STEEL)
      }
    }
    for(const z of near?[.35,.446,.545,.677,.791,.858]:[.35,.858])crossbar(v(0,.754,z),.066,.005,ink,STEEL,5)
  }else{
    wire([seat,v(0,.754,.87),v(0,R,rear)],.008,ink)
    tube(v(0,.83,-.371),v(0,.831,-.455),.024,ink)
  }
  // Battery front and rear lamps.
  if(!far){
    m.box(0,.745,.857,.093,.042,.024,black)
    m.box(0,.831,-.422,.066,.062,.057,ink)
    tube(v(0,.827,-.371),v(0,.83,-.42),.009,graphite,STEEL)
    if(near){
      for(const s of signs)m.box(s*.046,.742,.857,.006,.028,.016,silver,STEEL)
      m.grid(16,1,(u,t)=>v(cos(tau*u)*t*.029,.832+sin(tau*u)*t*.026,-.452),alloy,dz(-1),STEEL)
    }
  }
  m.quad(v(.021,.815,-.454),v(-.021,.815,-.454),v(-.021,.848,-.454),v(.021,.848,-.454),white,dz(-1),DRL)
  m.quad(v(-.04,.731,.87),v(.04,.731,.87),v(.04,.757,.87),v(-.04,.757,.87),'e52220',dz(),BRAKE)
  return m
}
