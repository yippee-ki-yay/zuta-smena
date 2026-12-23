// Audi Q3 F3, five-door 35 TFSI. The 896/2680/908 mm package and
// track dimensions follow Audi's 2018 exterior dimension drawing.
import {Model,wheel,v,dx,dy,dz,PI,sin,cos,abs,min,max,mix,sat,curve,signs,
  white,black,rubber,shade,MATTE,BODY,STEEL,BRAKE,DRL,PLATE,
  WINDSCREEN,REAR_GLASS,DOOR_GLASS,QUARTER_GLASS} from './kit.mjs'

const Q3=27,TFSI=28,PROJECTOR=40,TURN=41,MIRROR=42
const gloss='10131a',metal='a8aaa9',alloy='d6d9d7',silver='edece7',cladding='2e3032'
const profile=pts=>x=>curve(x,pts)
const bell=t=>Math.exp(-t*t)
const ramp=(p,a,b)=>sat((p-a)/(b-a))
const shoulder=profile([[-2.032,.931],[-1.827,.971],[-1.474,1.004],[-1.157,1.01],
  [-.917,1.001],[-.61,.992],[-.2,.995],[.44,1.012],[.916,1.034],
  [1.284,1.068],[1.61,1.103],[1.811,1.113],[2.038,1.105]])
const sections=[
  [[.193,.107],[.258,.048],[.31,.036],[.391,.033],[.502,.015],[.599,.009],
    [.704,.016],[.777,.024],[.826,.043],[.89,.071],[.931,.083]],
  [[.193,.121],[.257,.091],[.329,.032],[.405,.01],[.495,.019],[.53,.043],
    [.57,.086],[.697,.094],[.855,.099],[.94,.108],[1.019,.122],[1.105,.131]]
]

export function q3(level,dim){
  const m=new Model(),close=level===0,far=level===2
  const L=dim.length*.5,W=dim.width*.5,H=dim.height,R=dim.radius
  const axles=[-L+.896,L-.908]
  const front=-2.032,back=2.038,sill=.193
  const nx=close?32:far?6:8
  function rail(n,p,w,color,kind=MATTE,depth=w){
    let a=p(0)
    for(let i=1;i<=n;i++){
      const b=p(i/n)
      m.rod(a,b,w,color,kind,depth)
      a=b
    }
  }
  // A high, convex shoulder over the wheel centres, a second cutline at
  // handle height and a concave scallop below the rear door.
  function width(z,y){
    const arch=min(abs(z-axles[0]),abs(z-axles[1]))
    const swell=bell(arch/.522)
    const h=shoulder(z),f=sat((y-sill)/(h-sill))
    const ends=.053*ramp(z,-1.742,front)**2+.052*ramp(z,1.68,back)**2
    const crease=.011*bell((y-h+.112)/.037)+.021*bell((y-h+.162)/.081)*swell
    const scoop=.028*bell((y-.407-.067*ramp(z,-.77,.92))/.153)*(1-swell)
    return W-.045+.023*swell-ends+crease-scoop+.012*sin(f*PI)-.026*f**9-.044*(1-f)**6
  }
  const side=(s,z,y,d=0)=>v(s*(width(z,y)+d),y,z)
  // The A post sweeps up the scuttle. The rear glass is flanked by the
  // black spoiler extensions between the hatch and painted D posts.
  const footA=-1.031,footD=1.909,topA=-.249,topD=1.465
  const A=t=>mix(footA,topA,t)-.066*sin(t*PI)
  const D=t=>mix(footD,topD,t)+.022*sin(t*PI)
  const crown=u=>H-.048-.084*(1-u)**3-.061*u**3
  const gutter=u=>.671+.022*sin(u*PI)-.024*u
  function sideUpper(s,u,t,d=0){
    const z=mix(footA,footD,u),y=shoulder(z)
    const x=mix(width(z,y),gutter(u),t)+.019*sin(PI*t)
    return v(s*(x+d),mix(y,crown(u),t)+.013*sin(t*PI),mix(A(t),D(t),u))
  }
  const windowAt=(s,z,t,d=0)=>sideUpper(s,ramp(z,A(t),D(t)),t,d)
  function wind(s,q,t,d=0){
    const p=sideUpper(1,s===1?1:0,t)
    const f=1-q*q
    return v(q*p.x,p.y+.035*f+.68*d,p.z+s*(f*(s<0?.127:.069)+d))
  }
  const roof=(q,t,d=0)=>v(gutter(t)*q,crown(t)+.035*(1-q*q)+d,
    mix(topA,topD,t)+(1-q*q)*mix(-.127,.069,t))
  m.grid(nx,close?13:far?2:3,(u,t)=>roof(u*2-1,t),white,dy(),BODY)
  for(const s of signs){
    const norm=v(0,.7,s)
    m.grid(nx,close?7:far?1:2,(u,t)=>wind(s,u*2-1,t),white,norm,BODY)
    if(!far)m.grid(nx,close?7:1,(u,t)=>wind(s,(u*2-1)*(.967-.023*t**4),
      mix(.017,s>0?.994:.962,t),.008),gloss,norm)
    m.grid(nx,close?8:far?1:2,(u,t)=>wind(s,s*(u*2-1)*(.925-.016*t**4),
      mix(s===1?.092:.073,.909,t),far?.027:.014),white,norm,s<0?WINDSCREEN:REAR_GLASS)
    if(close){
      for(const [offset,span] of s<0?[[-.52,.657],[.264,.87]]:[[.34,.632]]){
        const end=offset+(s<0?.116:-.124)
        m.rod(wind(s,offset,.051,.019),wind(s,end,.139,.023),.013,rubber)
        rail(5,t=>wind(s,end+(t-.5)*span,.133+.021*t,.025),.015,gloss)
      }
    }
    m.grid(close?18:far?3:5,close?8:far?1:2,(u,t)=>sideUpper(s,u,t),white,dx(s),BODY)
    // A single continuous chrome surround, a wide black B pillar and a
    // shorter trapezoidal third light under the strongly angled rear post.
    const leading=f=>A(f)+.078+.043*f**5
    const trailing=f=>1.638-.357*f-.166*f**4
    const waist=f=>.044+.157*sat((f-.63)/.37)**2
    const sideFrame=(u,t,o)=>{
      const f=mix(waist(u)-o,.87+.021*sin(u*PI)+o,t)
      return windowAt(s,mix(leading(f)-.035-o,trailing(f)+.03+o,u),f,(close?.01:.014)-o*.15)
    }
    if(!far){
      if(close)m.grid(22,5,(u,t)=>sideFrame(u,t,.027),alloy,dx(s),STEEL)
      m.grid(close?20:6,close?4:2,(u,t)=>sideFrame(u,t,0),gloss,dx(s))
    }
    const lights=[
      [leading,t=>.248+.022*t,DOOR_GLASS],
      [t=>.371+.025*t,t=>1.048-.047*t,QUARTER_GLASS],
      [t=>1.115-.061*t,trailing,QUARTER_GLASS]
    ]
    if(far){
      m.grid(3,1,(u,t)=>{
        const f=mix(waist(u),.887,t)
        return windowAt(s,mix(leading(f),trailing(f),u),f,.014)
      },white,dx(s),DOOR_GLASS)
    }else for(const [left,right,layer] of lights){
      m.grid(close?8:2,close?5:2,(u,t)=>{
        const k=s>0?1-u:u
        const z0=mix(left(.09),right(.09),k)
        const p=ramp(z0,A(.09),1.663)
        const f=mix(.039+waist(p),.835+.022*sin(PI*p),t)
        return windowAt(s,mix(left(f),right(f),k),f,close?.017:.021)
      },white,dx(s),layer)
    }
    if(close){
      rail(6,t=>windowAt(s,.308+.021*t,t*.86+.034,.017),.007,cladding)
      rail(7,t=>windowAt(s,1.079-.054*t,t*.746+.129,.015),.008,cladding)
      // Low-profile roof rails with rubber seats.
      rail(12,t=>roof(s*.872,.042+.921*t,.023),.028,alloy,STEEL,.035)
      rail(12,t=>roof(s*.873,.031+.94*t,.009),.025,gloss,MATTE,.044)
      for(const z of [.088,.464,.922]){
        const a=roof(s*.871,z,.017)
        m.box(a.x,a.y,a.z,.048,.041,.105,metal,STEEL)
      }
    }
  }
  // Flared rear roof extension and its gloss black side fins.
  const wing=(q,u,t)=>{
    const p=wind(1,q,.981)
    return v(p.x*(1-.022*u),p.y+.005+.039*t-.024*u*u,p.z+.242*u-.039*q*q*u)
  }
  const n=close?20:far?3:6
  m.grid(n,close?5:1,(u,t)=>wing(u*2-1,t,1),white,dy(),BODY)
  m.grid(n,1,(u,t)=>wing(u*2-1,1,t),white,dz(),BODY)
  if(!far){
    m.grid(n,1,(u,t)=>wing(u*2-1,t,0),gloss,dy(-1))
    m.grid(8,1,(u,t)=>wing((u*2-1)*.37,1.017,.07+.78*t),'df1525',dz(),BRAKE)
    for(const s of signs){
      m.quad(wing(s,0,0),wing(s,1,0),wing(s,1,1),wing(s,0,1),white,dx(s),BODY)
      m.grid(close?7:2,1,(u,t)=>wind(1,s*.989,u,.008).lerp(wing(s,t,.06),u**2),gloss,dx(s))
    }
    if(close){
      for(const s of signs)m.grid(6,2,(u,t)=>{
        const p=roof(0,.712+u*.117,.003)
        return p.add(v(s*.032*(1-t*t),(.012+.073*sin(u*PI)**.82)*t,.021*t))
      },white,dx(s),BODY)
    }
  }

  // Geometry for each individual wheel opening. The bevel and dark arch
  // moulding sit between the outer painted lip and inner wheelhouse.
  const outline=(axle)=>{
    const n=close?20:far?4:6
    const a=[[axle-.453,sill,-1,0]]
    for(let i=0;i<=n;i++){
      const x=-cos(PI*i/n),y=sin(PI*i/n)
      a.push([axle+x*.441,R+y*.448,x,y])
    }
    a.push([axle+.453,sill,1,0])
    return a
  }
  const [nose,tail]=axles.map(outline)
  const between=(a,b,n)=>Array.from({length:n-1},(_,i)=>[mix(a,b,(i+1)/n),sill])
  const flank=[[front,sill],...between(front,nose[0][0],close?5:1),...nose,
    ...between(nose.at(-1)[0],tail[0][0],close?16:far?1:4),...tail,
    ...between(tail.at(-1)[0],back,close?5:1),[back,sill]]
  for(const s of signs){
    m.grid(flank.length-1,close?12:far?2:3,(u,t,i)=>{
      const [z,bottom]=flank[i]
      return side(s,z,mix(bottom,shoulder(z),t))
    },(u,t)=>shade(white,.8+.2*sat(4*t)),dx(s),BODY)
    for(const [idx,arch] of [nose,tail].entries()){
      const axle=axles[idx],ht=arch.length-1
      const rim=(i,d,h=0)=>{
        const [z,y,x0,y0]=arch[i]
        return side(s,z-d*x0,y-d*y0,h)
      }
      wheel(m,level,s,axle,W-.011,R,12)
      if(far)continue
      m.grid(ht,1,(u,t,i)=>rim(i,t*.048,.016),cladding,dx(s))
      m.grid(ht,1,(u,t,i)=>rim(i,.048,.016-.196*t),rubber,
        u=>v(.22*s,-sin(u*PI),cos(u*PI)))
      m.grid(ht,1,(u,t,i)=>rim(i,.048,-.18).lerp(v(s*.628,R,axle),t),black,dx(s))
      if(close){
        m.grid(ht,1,(u,t,i)=>rim(i,-.015*t,.018-.012*t),'434748',dx(s))
        m.grid(ht,1,(u,t,i)=>rim(i,-.023*t,.005),white,dx(s),BODY)
      }
      // V spokes with machined faces. All wheel features are baked with
      // the same pivot as the tyre, including lugs and floating centre caps.
      m.pivot=[R,axle]
      const radial=(a,r,d)=>v(s*(W-.021+d),R+cos(a)*r,axle+sin(a)*r)
      for(let j=0;j<5;j++){
        const angle=j*2*PI/5
        for(const split of [1,-1]){
          const foot=angle+split*.16,tip=angle+split*.242
          m.quad(radial(foot-.19,.061,.016),radial(foot+.19,.061,.016),
            radial(tip+.063,.244,.012),radial(tip-.063,.244,.012),alloy,dx(s),STEEL)
          if(close)for(const edge of signs){
            const a=foot+edge*.19,b=tip+edge*.063
            m.quad(radial(a,.061,.016),radial(b,.244,.012),
              radial(b+edge*.034,.245,-.004),radial(a+edge*.083,.059,.004),cladding,dx(s),STEEL)
          }
        }
        if(close)m.grid(6,1,(u,t)=>radial(angle+.62,.042,.016)
          .add(v(0,t*.008*cos(2*PI*u),t*.008*sin(2*PI*u))),gloss,dx(s))
      }
      if(close){
        for(const [start,end,col] of [[.231,.247,metal],[.247,.251,alloy],[.016,.033,gloss],[.032,.036,alloy]]){
          m.grid(32,1,(u,t)=>radial(u*2*PI,mix(start,end,t),.017),col,dx(s),STEEL)
        }
      }
      m.pivot=null
    }
    // Side sill protection and its bright aluminium insert.
    if(!far){
      const p=(u,y,d)=>side(s,mix(-.942,.93,u),y,d)
      m.grid(close?14:4,close?3:1,(u,t)=>p(u,.191+.111*t,.019),cladding,dx(s))
      m.grid(close?14:4,1,(u,t)=>p(u,.243+.029*t+.017*u,.025),metal,dx(s),STEEL)
    }
    if(close){
      const seams=[
        [[.295,-.83],[.571,-.826],[.864,-.811],[.996,-.937]],
        [[.295,.251],[.476,.281],[.737,.299],[1.005,.315]],
        [[.299,.857],[.512,.868],[.686,.937],[.77,1.029],[.848,1.061],[1.058,1.067]]
      ]
      for(const seam of seams)rail(19,t=>{
        const h=mix(seam[0][0],seam.at(-1)[0],t)
        return side(s,curve(h,seam),h,.003)
      },.0052,'303236')
      for(const z of [.092,.921]){
        const y=shoulder(z)-.106
        m.grid(8,4,(u,t)=>side(s,z+.167*(u-.5),y+.029*(2*t-1)*sin(PI*u)**.3,.006),gloss,dx(s))
        m.grid(8,3,(u,t)=>side(s,z+.168*(u-.5),y+.03*(t-.5)+.005*u,
          .009+.013*sin(PI*u)*sin(PI*t)),white,dx(s),BODY)
        rail(3,t=>side(s,z+.053,y-.013+.026*t,.019),.004,cladding)
      }
      if(s===1){
        const r=(x,y)=>side(s,1.489+.087*x,.93+.072*y,.003)
        rail(24,t=>{
          const a=2*PI*t
          const f=x=>Math.sign(x)*abs(x)**.43
          return r(f(cos(a)),f(sin(a)))
        },.005,'36363c')
      }
    }
    // Gloss mirror pedestal, bi-colour cap, smoked LED strip and glass.
    if(!far){
      const foot=windowAt(s,-.682,.117,.014)
      m.rod(foot,v(s*.899,1.115,-.638),.052,gloss,MATTE,.071)
      const rim=(u,t,d=0)=>{
        const x=cos(u*2*PI),y=sin(u*2*PI)
        return v(s*(.921+.0855*x*t),1.142+.071*y*t,-.609+.016*x*t+d)
      }
      const n=close?20:6
      for(const dir of signs){
        m.grid(n,close?6:2,(u,t)=>{
          const p=rim(dir*u*.5,sin(PI/2*t))
          p.z-=.143*cos(PI/2*t)
          return p
        },dir>0?white:gloss,(u,t)=>v(s*cos(u*PI),dir*sin(u*PI),t-1),dir>0?BODY:MATTE)
      }
      m.grid(n,1,(u,t)=>rim(u,.89+.11*t,.002),black,dz())
      m.grid(n,close?2:1,(u,t)=>rim(u,.89*t,.002),'abbac2',dz(),MIRROR)
      if(close)rail(6,u=>{
        const p=rim(0,u,.001)
        p.z-=.145*Math.sqrt(1-u*u)
        return p
      },.011,'aaa7a5',TURN)
    }
  }
  m.quad(v(-.704,sill,front),v(.704,sill,front),v(.704,sill,back),v(-.704,sill,back),black,dy(-1))


  const bumper=(s,q,y,d=0)=>{
    const z=s<0?front:back
    const depth=curve(y,sections[s<0?0:1])
    const end=abs(q)**4,corner=end*abs(q)
    return v(q*(width(z,y)+d*corner),y,s*(mix(L-depth,abs(z),end)+d*(1-corner)))
  }
  const end=(s,x,y,d=0)=>bumper(s,x/width(s<0?front:back,y),y,d)
  const bonnet=(s,q,t)=>{
    const z=s<0?front:back
    const p=bumper(s,q,shoulder(z)).lerp(wind(s,q,0),t)
    const j=mix(z,s<0?footA:footD,t)
    p.x=q*width(j,shoulder(j))
    const crease=bell((abs(q)-.54-.234*t)/.068)
    const dome=(1-q*q)*(s<0?.038:.007)+crease*(s<0?.019:0)
    p.y+=(dome+shoulder(j)-mix(shoulder(z),shoulder(s<0?footA:footD),t))*sin(t*PI)
    return p
  }
  for(const s of signs){
    const points=sections[s<0?0:1]
    m.grid(nx,close?points.length-1:far?2:4,(u,t,i,j)=>{
      const h=close?points[j][0]:mix(sill,points.at(-1)[0],t)
      return bumper(s,u*2-1,h)
    },white,dz(s),BODY)
    m.grid(nx,close?10:far?1:2,(u,t)=>bonnet(s,2*u-1,t),white,dy(),BODY)
    if(close&&s<0){
      rail(23,t=>bonnet(s,mix(-.937,.937,t),.016),.007,cladding)
      for(const a of signs)rail(12,t=>bonnet(s,mix(.937,.982,t)*a,mix(.016,.994,t)),.0057,cladding)
    }
  }
  const shift=close?.004:far?.036:.019
  function plate(s,y){
    const z=s<0?-L-.019:L-.063
    if(!far)m.box(0,y,z-s*.017,.548,.127,.031,gloss)
    const p=(u,t)=>v(s*u,y+t,z)
    m.quad(p(-.26,-.054),p(.26,-.054),p(.26,.054),p(-.26,.054),white,dz(s),PLATE)
  }
  function strip(s,a,b,y,h,d,col,kind=MATTE,n=close?10:2){
    m.grid(n,1,(u,t)=>end(s,mix(a,b,s<0?1-u:u),y+t*h,d+shift),col,dz(s),kind)
  }
  // Four physically modelled overlapping rings. Set the interleaving depth
  // of the loops independently to keep the crossings stable after packing.
  function badge(s,y){
    if(far)return
    const r=s<0?.049:.0395
    for(let j=0;j<4;j++){
      m.grid(close?24:9,close?2:1,(u,t)=>{
        const a=2*PI*u,dr=r-.009*t
        return end(s,(j-1.5)*(r*1.658)+cos(a)*dr,y+sin(a)*dr,
          (s<0?.037:.022)+shift+.002*(j%2)+.003*sin(t*PI))
      },silver,dz(s),STEEL)
    }
  }
  // Octagonal Singleframe. Each of the eight metallic blades is separated
  // from the dark radiator mesh and the thick bevel of the surround.
  const shape=[[.367,.417],[.458,.508],[.789,.536],[.894,.447]]
  const frame=(u,t,d,sz=0)=>{
    const y=mix(.367,.894,t),edge=curve(y,shape)
    return end(-1,(2*u-1)*(edge+sz),y+sz*(t*2-1),d+shift)
  }
  // Include every change in bumper depth in the inset. The lower valance
  // otherwise passes through the radiator when viewed straight on.
  const keys=close?[.367,.391,.458,.502,.599,.704,.777,.789,.826,.89,.894]:shape.map(p=>p[0])
  const yKeys=keys.map(y=>(y-.367)/(.894-.367))
  const rows=yKeys.length-1
  m.grid(close?22:far?3:7,rows,(u,t,i,j)=>frame(u,yKeys[j],.005),gloss,dz(-1))
  if(far){
    for(const a of signs){
      m.grid(rows,1,(u,t,i)=>frame(a>0?1:0,yKeys[i],.022,.023-.037*t),metal,dz(-1),STEEL)
      m.grid(3,1,(u,t)=>frame(u,a>0?1:0,.021,.025-.04*t),metal,dz(-1),STEEL)
    }
  }else{
    for(const a of signs){
      m.grid(rows,1,(u,t,i)=>frame(a>0?1:0,yKeys[i],.017,.019-.022*t),alloy,dz(-1),STEEL)
      m.grid(close?14:3,1,(u,t)=>frame(u,a>0?1:0,.018,.018-.029*t),alloy,dz(-1),STEEL)
      if(close){
        m.grid(rows,1,(u,t,i)=>frame(a>0?1:0,yKeys[i],.014-.009*t,-.005-.007*t),cladding,dz(-1),STEEL)
        m.grid(14,1,(u,t)=>frame(u,a>0?1:0,.015-.01*t,-.012-.006*t),metal,dz(-1),STEEL)
      }
    }
    for(let j=0;j<8;j++){
      const x=(j-3.5)*.117
      const blade=(u,t,d)=>end(-1,x*(.968+.054*t)+u,mix(.383,.875,t),shift+d)
      m.grid(1,close?10:2,(u,t)=>blade(.033*(u-.5),t,.014),'363942',dz(-1))
      m.grid(1,close?10:2,(u,t)=>blade(.007*(u-.5),t,.021),metal,dz(-1),STEEL)
    }
    if(close){
      for(let k=0;k<10;k++){
        const y=.395+.049*k,w=curve(y,shape)-.021
        strip(-1,-w,w,y,.008,.01,'49494b',MATTE,16)
      }
    }
    badge(-1,.748)
  }
  plate(-1,.557)
  if(!far){
    // Sculpted splitter and two side air inlets.
    strip(-1,-.588,.588,.233,.063,.007,cladding)
    strip(-1,-.52,.52,.256,.023,.012,alloy,STEEL)
    for(const a of signs){
      const pocket=(u,t,d)=>{
        const q=mix(.613+.156*t,.941+.027*t,u)
        const h=mix(.321+.014*u,.592+.01*u,t)
        return bumper(-1,a*q,h,d+shift)
      }
      m.grid(close?12:3,close?5:1,(u,t)=>pocket(u,t,.007),gloss,dz(-1))
      m.grid(close?12:3,1,(u,t)=>pocket(u,.081*t,.014),metal,dz(-1),STEEL)
      if(close){
        for(let j=0;j<4;j++)m.grid(8,1,(u,t)=>pocket(u,.175+.196*j+.033*t,.012),cladding,dz(-1))
        rail(6,t=>pocket(.02,t,.023),.012,metal,STEEL)
        rail(6,u=>pocket(u,1,.015),.009,silver,STEEL)
      }
    }
  }
  // Segmented running lights follow the same inward-pointing wedge on
  // both ends. Side-specific signals are switched by the vehicle shader.
  for(const a of signs){
    for(const s of signs){
      const optic=(u,t,d)=>{
        const y=s<0?mix(.779+.027*u-.044*sin(PI*u),.877+.042*u,t):
          mix(.923+.009*u-.034*sin(PI*u),1.019+.046*u,t)
        const q=s<0?mix(.662+.028*(1-t),1,u):mix(.329+.038*t,1,u)
        return bumper(s,a*q,y,d+shift)
      }
      const n=close?11:far?2:3
      m.grid(n,2,(u,t)=>optic(u,t,.011),s<0?'161b21':'500917',dz(s))
      if(s<0){
        if(!far){
          for(const [x,w] of [[.21,.23],[.53,.269]]){
            m.grid(close?6:1,close?3:1,(u,t)=>optic(x+(u-.5)*w,.165+.51*t,.018),white,dz(-1),PROJECTOR)
          }
          m.grid(n,1,(u,t)=>optic(u,.741+.133*t,.021),white,dz(-1),DRL)
          m.grid(close?5:2,1,(u,t)=>optic(.773+.218*u,.197+.219*t,.018),'949695',dz(-1),TURN)
          if(close){
            m.grid(10,1,(u,t)=>optic(u,.017+.059*t,.019),silver,dz(-1),STEEL)
            for(let j=0;j<3;j++)m.grid(1,2,(u,t)=>optic(.626+.122*j+.06*u+.056*t,
              .569+.19*t,.024),'d5f1ff',dz(-1),DRL)
          }
        }else m.grid(2,1,(u,t)=>optic(.129+.66*u,.173+.643*t,.021),white,dz(-1),PROJECTOR)
      }else{
        m.grid(n,2,(u,t)=>optic(a<0?1-u:u,.034+.921*t,.018),'c72729',dz(),BRAKE)
        if(!far){
          m.grid(n,1,(u,t)=>optic(.062+.932*u,.469+.174*t,.023),'562026',dz(),TURN)
          m.grid(n,1,(u,t)=>optic(u,.767+.13*t,.028),'ff2629',dz(),BRAKE)
          if(close){
            for(let j=0;j<4;j++)m.grid(2,2,(u,t)=>optic(.096+.139*j+.071*u+.077*t,
              .238+.507*t,.029),'fe252b',dz(),BRAKE)
            rail(3,t=>optic(.395,t,.027),.006,'510a19')
          }
        }
      }
      if(close){
        const wing=(u,t,d)=>{
          const z=s<0?front+.237*u:back-.335*u
          const y=s<0?mix(.805+.108*u,.919-.006*u,t):mix(.932+.087*u,1.065-.046*u,t)
          return side(a,z,y,d)
        }
        m.grid(7,2,(u,t)=>wing(u,t,.013),s<0?gloss:'a21119',dx(a),s<0?MATTE:BRAKE)
        m.grid(6,1,(u,t)=>wing(u,.739+.132*t,.017),s<0?white:'ff2122',dx(a),s<0?DRL:BRAKE)
      }
    }
  }
  if(!far){
    // Hatch recess, rear script, aluminium lower trim and parking reflectors.
    strip(1,-.631,.631,.57,.012,.006,cladding)
    strip(1,-.622,.622,.831,.017,.013,'e2e4e7',BODY)
    strip(1,-.782,.782,.227,.118,.009,cladding)
    strip(1,-.53,.53,.259,.025,.015,alloy,STEEL)
    for(const a of signs){
      m.grid(close?9:2,1,(u,t)=>bumper(1,a*(.717+.245*u),.436+.021*u+.029*t,shift+.011),
        'a3131a',dz())
      if(close){
        rail(9,t=>end(1,a*mix(.612,.657,t),mix(.573,.927,t),.01),.006,'353638')
        const exhaust=(u,t,d)=>end(1,a*mix(.456+.027*(1-t),.713+.06*t,u),.255+.084*t,d)
        m.grid(10,3,(u,t)=>exhaust(u,t,.022),metal,dz(),STEEL)
        m.grid(9,2,(u,t)=>exhaust(.065+.87*u,.112+.754*t,.028),gloss,dz())
        for(let j=0;j<2;j++){
          const x=a*(.094+.222*j)
          rail(4,t=>end(1,x,.204+.043*t,.01),.028,cladding)
        }
      }
    }
    if(close){
      strip(1,-.604,-.46,.755,.044,.014,white,Q3)
      strip(1,.389,.596,.755,.042,.014,white,TFSI)
      strip(1,-.102,.102,.806,.013,.013,gloss)
    }
    badge(1,.946)
  }
  plate(1,.708)
  return m
}
