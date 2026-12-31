/** Near-only running gear and trim for the original civilian fleet.
 * All dimensions in metres. The intermediate and distant meshes use the
 * lighter surfaces in build.mjs and the original low-poly wheel from kit. */
import {Model,PI,sin,cos,abs,sqrt,min,max,mix,sat,curve,shade,white,black,silver,rubber,v,dx,dy,dz,signs,
  MATTE,BODY,GLASS,STEEL,BRAKE,MARKER,DRL,PLATE,BUSFRONT,BUSNUMBER,BUSID,BUSWINDOW,BUSDOOR,CREST,TAXI} from './kit.mjs'

const PROJECTOR=40,INDICATOR=41,MIRROR=42,REFLECTOR=43
const dark='101216',trim='303339',alloy='cdd2d5',gasket='1c1d21',anthracite='43464a'
const tau=2*PI

// A rounded aperture on a curved surface. p(x,y,d) maps a local metric
// coordinate and outward relief into the bodywork. The cap has planar UVs
// so lamps, number plates and glass remain legible across the bevel.
function shell(m,p,N,w,h,r,profile,col,kind=MATTE,quality=3){
  const circle=r*2>=w&&r*2>=h
  const n=4*(quality+(circle?0:1))
  const outline=[]
  for(let i=0;i<n;i++){
    const corner=Math.floor(i/(quality+1)),k=circle?i/n:(corner+i%(quality+1)/quality)*.25
    const x=circle?cos(k*tau):((corner===0||corner===3?1:-1)*(w*.5-r)+r*cos(k*tau))*2/w
    const y=circle?sin(k*tau):((corner<2?1:-1)*(h*.5-r)+r*sin(k*tau))*2/h
    outline.push([x,y])
  }
  const point=(i,[scale,depth])=>{
    const [x,y]=outline[i%n]
    return p(x*w*.5*scale,y*h*.5*scale,depth)
  }
  for(let j=1;j<profile.length;j++){
    const [,,tint,mat]=profile[j],prev=profile[j-1],next=profile[j]
    const center=p(0,0,prev[1])
    m.grid(n,1,(u,t,i)=>point(i,t?next:prev),tint,(u,t,i)=>{
      const away=point(i,prev).sub(center)
      return away.addScaledVector(N,-away.dot(N)+Math.sign(prev[0]-next[0])*.003)
    },mat)
  }
  if(col===null)return
  const last=profile.at(-1),center=m.vertex(p(0,0,last[1]),col,kind,.5,.5)
  const rim=outline.map(([x,y],i)=>m.vertex(point(i,last),col,kind,.5+.5*x,.5+.5*y))
  for(let i=0;i<n;i++)m.tri(center,rim[i],rim[(i+1)%n],N)
}
function pad(m,p,N,w,h,r,d,col,kind=MATTE,quality=2){
  shell(m,p,N,w,h,r,[[1,0],[.96,d,col,kind]],col,kind,quality)
}
function patch(m,p,N,w,h,r,col,kind=MATTE,quality=2){
  shell(m,p,N,w,h,r,[[1,0]],col,kind,quality)
}
function optic(m,p,N,r,on=true){
  shell(m,p,N,2*r,2*r,r,[[1,0],[.963,.009,'4c545c',STEEL],[.825,.012,'e2e6ec',STEEL],
    [.79,.008,'313c49',STEEL]],on?'f8fafb':'bcc3cb',on?PROJECTOR:REFLECTOR,5)
}
const at=(p,x,y,z)=>(u,t,d)=>p(x+u,y+t,z+d)

// Different pressed wheels for vans, classics and the bus. Passenger alloys
// have a brake disc behind the spokes and a fixed caliper. Wheel data carries
// only an axle pivot, so all finish detail is geometry rather than texture.
export function closeWheel(m,type,s,z,side,r){
  const bus=type===4,steel=bus||type>=6,dual=bus&&z>0
  const taxi=type===3,sedan=type===1,classic=type===7
  const outer=side-(bus?.015:.009),n=bus?32:28
  const point=(a,d,k)=>v(s*(outer+d*r),r+r*k*cos(a),z+r*k*sin(a))
  const normal=dx(s)
  const lip=bus?.618:classic?.626:type===6?.664:.696
  m.pivot=[r,z]
  function lathe(x0,k0,x1,k1,color,kind=MATTE,segments=n){
    m.grid(segments,1,(u,t)=>point(u*tau,mix(x0,x1,t),mix(k0,k1,t)),color,
      u=>v(s*(k0-k1),(x1-x0)*cos(tau*u),(x1-x0)*sin(tau*u)),kind)
  }
  function profile(lines){
    for(let i=1;i<lines.length;i++){
      const [x0,k0]=lines[i-1],[x1,k1,col,mat,segments]=lines[i]
      lathe(x0,k0,x1,k1,col,mat,segments)
    }
  }
  profile([[-.61,.79],[-.575,.947,'1c1e20'],[-.49,.998,'323338'],[-.078,1,'2d3034'],
    [-.015,.962,'212427'],[.008,.9,'17191d'],[.003,.86,'303338'],[.009,.844,'1c1e22'],
    [-.008,lip+.035,'202125'],[-.017,lip,'37393b'],[.005,lip-.014,'e1e4e4',STEEL],
    [.01,lip-.047,steel?'95999b':'c3c6c5',STEEL],[-.06,lip-.074,'595d61',STEEL]])
  if(dual)profile([[-1.21,.72],[-1.15,.93,rubber],[-1.10,.998,'1f2023'],[-.71,1,'292b2e'],[-.63,.86,'141519']])
  if(steel){
    const hub=dual?-.104:bus?.038:.016
    const color=bus?'a6a8aa':classic?'c3c2bb':'afb3b6'
    profile([[-.06,lip-.074],[-.092,lip-.089,'8f9393',STEEL],[hub-.028,.334,color,STEEL],
      [hub,.282,'828486',STEEL],[hub,.137,color,STEEL],[hub+.01,0,'525759',STEEL]])
    const holes=bus?10:classic?8:12,bolts=bus?10:classic?4:5
    const k=(lip-.089+.334)*.5,depth=(-.092+hub-.028)*.5
    for(let i=0;i<holes;i++){
      const a=i*tau/holes
      const cut=(x,y,d)=>point(a+x/(k*r),depth+d/r+(hub+.064)*y/((.334-lip+.089)*r),k+y/r)
      const size=r*(lip-.089-.334)*.75,width=(bus?.169:.151)*r
      shell(m,cut,normal,width,size,size*.47,[[1,.005],[.82,.002,'5f6466',STEEL]],dark,MATTE,2)
    }
    for(let i=0;i<bolts;i++){
      const a=(i+.5)*tau/bolts,p=point(a,hub,.222)
      const lug=(x,y,d)=>p.clone().add(v(s*d,x,y))
      pad(m,lug,normal,.083*r,.083*r,.042*r,.037*r,'575d61',STEEL)
    }
    profile([[hub,.171],[hub+.038,.142,'999c9e',STEEL],[hub+(dual?.102:.054),.134,'85898b',STEEL],
      [hub+(dual?.107:.061),.112,'c0c1bf',STEEL],[hub+(dual?.108:.064),0,bus?'676b6e':'33363c',STEEL]])
  }else{
    profile([[-.06,lip-.074],[-.162,.591,'373b42',STEEL],[-.16,.532,'14171d'],[-.12,.513,'7d7d7d',STEEL],
      [-.12,.37,'777977',STEEL],[-.098,.318,'414347',STEEL],[-.1,.12,'303436',STEEL]])
    m.pivot=null
    m.box(s*(outer-r*.079),r,z+r*.411,r*.074,r*.388,r*.142,'5e6161',STEEL)
    m.pivot=[r,z]
    const count=sedan?7:taxi?10:type===2?6:5
    for(let i=0;i<count;i++){
      const a=i*tau/count
      const pairs=type===5||sedan||type===2?signs:[0]
      for(const j of pairs){
        const p=(u,t,d)=>{
          const spoke=j===0?taxi?.129:.219:.10
          const angle=a+j*mix(.055,.145,t)+u*spoke*mix(1,taxi?.44:.67,t)+(type===0?.11*t:0)
          return point(angle,mix(.019,.005,t)+.026*sin(PI*t)+d,mix(.17,.651,t))
        }
        m.grid(2,3,(u,t)=>p(2*u-1,t,.009*sin(u*PI)),'d6d9d9',normal,STEEL)
        for(const side of signs){
          m.grid(1,3,(u,t)=>p(side*(1+u*.13),t,-.072*u),u=>u>.5?'484e53':'8c9398',
            v(s*.25,-side*sin(a),side*cos(a)),STEEL)
        }
      }
    }
    profile([[-.086,.246],[.024,.199,'777b7c',STEEL],[.029,.113,alloy,STEEL],
      [.037,.1,'7c828b',STEEL],[.038,0,gasket]])
    for(let i=0;i<5;i++){
      const p=point(i*tau/5,.032,.159)
      patch(m,(x,y,d)=>p.clone().add(v(s*d,x,y)),normal,.055*r,.055*r,.028*r,'464a50')
    }
    for(const d of signs)m.rod(point(0,.046,.038),point(d*2.52,.046,.068),.009,silver,STEEL)
  }
  m.pivot=null
}

// Service lettering is cut from vinyl. Keep it separate from the route and
// inventory panels, which change per bus in the material.
function gsp(m,p,N,h,col){
  const stroke=(x,y,w,t)=>m.grid(1,1,(u,v)=>p((x+u*w-1.36)*h,(y+v*t-.5)*h,0),col,N)
  for(const x of [0,.93,1.89]){
    stroke(x,0,.174,1)
    stroke(x,.825,.759,.175)
  }
  stroke(.93,0,.759,.175)
  stroke(2.48,0,.169,1)
}
function access(m,p,N,d){
  patch(m,p,N,d,d,d*.13,'1e5689')
  patch(m,at(p,-.085*d,.292*d,.002),N,.185*d,.185*d,.093*d,white)
  const q=(x,y)=>p(x*d,y*d,.003)
  m.grid(12,1,(u,t)=>q(-.109+(.204+t*.066)*cos((.78+u*1.17)*PI),
    -.104+(.204+t*.066)*sin((.78+u*1.17)*PI)),white,N)
  for(const [x1,y1,x2,y2] of [[-.079,.201,-.061,-.056],[-.063,.102,.131,.102],[-.062,-.03,.157,-.03],[.157,-.03,.266,-.253],[.261,-.25,.351,-.23]]){
    m.rod(q(x1,y1),q(x2,y2),.061*d,white)
  }
}

/** Three-door low-floor city coach. The crown of the glazing, the rounded
 * corners and the returning bumper all use the same section measurements. */
export function closeBus(dim,style){
  const m=new Model(),w=dim.width*.5,L=dim.length*.5,r=dim.radius
  const base=.267,top=2.996,sill=1.112,arch=.591
  const axles=[-3.30,2.56],z0=-L+.236,z1=L-.236
  const doors=[[-5.49,-4.198],[-1.30,.049],[3.79,5.06]]
  const roofWhite=style===2?'232c38':style===1?'f2deb7':'e2e0d9'
  const shape=[[base,.067],[.324,.024],[.409,.003],[.648,0],[1.112,.005],[2.22,.008],
    [2.695,.024],[2.789,.031],[2.929,.052],[2.976,.091],[top,.135]]
  const width=y=>w-curve(y,shape)
  for(const s of signs){
    const wall=(q,y,d=0)=>v(s*(width(y)+d),y,q)
    const panel=(a,b,y0,y1,d,col,kind=MATTE,n=1,h=1)=>{
      m.grid(n,h,(u,t)=>wall(mix(a,b,s===1?1-u:u),mix(y0,y1,t),d),col,dx(s),kind)
    }
    const sub=(a,b,y0,y1,d,col,kind=MATTE)=>{
      const bands=[y0,...shape.map(k=>k[0]).filter(y=>y>y0&&y<y1),y1]
      m.grid(1,bands.length-1,(u,t,i,j)=>wall(u?a:b,bands[j],d),col,dx(s),kind)
    }
    // The lower skirt has actual wheel openings and returned rubber lips.
    let start=z0
    for(const axle of axles){
      sub(start,axle-arch,base,sill,0,white,BODY)
      start=axle+arch
      m.grid(24,1,(u,t)=>wall(axle-arch*cos(u*PI),mix(r+.559*sin(u*PI),sill,t)),
        white,dx(s),BODY)
      m.grid(24,1,(u,t)=>wall(axle-arch*cos(u*PI),mix(base,r+.559*sin(u*PI),t),-.358),dark,dx(s))
      m.grid(24,1,(u,t)=>wall(axle-arch*cos(u*PI),r+.559*sin(u*PI),-.37*t),rubber,
        u=>v(0,-sin(u*PI),cos(u*PI)))
      for(const [dr,dep,col] of [[.052,.005,anthracite],[.038,.011,gasket]]){
        m.grid(24,1,(u,t)=>wall(axle-(arch+dr*t)*cos(u*PI),r+(.559+dr*t)*sin(u*PI),dep),col,dx(s))
        for(const side of signs)sub(axle+side*arch,axle+side*(arch+dr),base,r,dep,col)
      }
      m.box(s*(w-.167),.346,axle+arch+.038,.275,.44,.029,'15171a')
      closeWheel(m,4,s,axle,w-.041,r)
    }
    sub(start,z1,base,sill,0,white,BODY)
    sub(z0,z1,sill,2.755,0,'16191e')
    sub(z0,z1,2.755,2.841,0,white,BODY)
    sub(z0,z1,2.841,top,0,roofWhite)
    sub(z0,z1,2.74,2.768,.009,'343434')
    sub(z0,z1,2.838,2.856,.008,silver,STEEL)
    panel(z0,z1,1.077,1.116,.012,style===2?'60d8d1':'e8e6dd')
    if(style===1)sub(z0,z1,1.145,1.367,.027,roofWhite)
    panel(z0,z1,1.116,1.143,.014,gasket)
    const windows=s>0?[[-4.152,-2.836],[-2.793,-1.355],[.099,1.707],[1.76,3.73],[5.113,5.65]]:
      [[-5.69,-4.023],[-3.968,-2.106],[-2.049,-.188],[-.13,1.779],[1.829,3.731],[3.791,5.686]]
    for(const [i,[a,b]] of windows.entries()){
      const mid=(a+b)*.5
      panel(a,b,1.148,2.704,.009,white,BUSWINDOW,1,4)
      for(const q of [a,b])sub(q-.009,q+.009,1.143,2.724,.014,'333438')
      if(style===1&&b-a>.7)panel(mid-.039,mid+.039,1.15,2.71,.016,gasket)
      if(style!==2&&b-a>.7){
        panel(a+.012,b-.012,2.285,2.343,.018,gasket)
        panel(a+.012,b-.012,2.322,2.338,.021,'92999b',STEEL)
        panel(mid-.013,mid+.013,2.329,2.704,.018,black)
        for(const q of [mid-.09,mid+.09])m.box(s*(width(2.463)+.021),2.463,q,.027,.112,.02,'111318')
        if(i%2===0){
          // Break-glass marker at the top corner.
          panel(a+.039,a+.201,2.618,2.675,.023,'edf0dc')
          panel(a+.049,a+.193,2.631,2.664,.026,'456456')
        }
      }
    }
    // Sill guards, service doors, quarter-turn locks and marker pods.
    const panels=s>0?[[z0,-5.495],[-4.193,-3.951],[-2.662,-1.318],[.069,1.053],[1.06,1.924],[3.202,3.765],[5.081,z1]]:
      [[z0,-5.155],[-5.144,-3.956],[-2.67,-1.487],[-1.478,-.203],[-.194,1.05],[1.059,1.909],[3.191,3.892],[3.9,z1]]
    for(const [a,b] of panels){
      sub(a,b,.293,.345,.012,trim)
      sub(a,b,.345,.356,.013,'929496',STEEL)
      panel(a,b,1.002,1.013,.012,'431718')
      for(const q of [a,b])sub(q,q+.008,.353,1.073,.01,'361e21')
      if(b-a>.48){
        for(const q of [a+.113,b-.113]){
          pad(m,at(wall,q,.908,.008),dx(s),.073,.033,.012,.01,'5c5350',STEEL,1)
          m.box(s*(w+.018),.915,q,.008,.007,.052,'19191c')
        }
      }
    }
    for(const q of [-3.998,-2.52,1.58,3.379,s>0?5.443:5.666]){
      const marker=at(wall,q,.507,.008)
      pad(m,marker,dx(s),.161,.076,.029,.013,trim)
      patch(m,at(marker,0,.002,.015),dx(s),.126,.046,.022,'eb8617',MARKER)
    }
    if(s===1){
      for(const [i,[a,b]] of doors.entries()){
        sub(a,b,.278,2.756,.023,dark)
        const mid=(a+b)*.5
        for(const j of signs){
          const q=mid+j*(b-a)*.25,half=(b-a)*.25
          sub(q-half+.014,q+half-.014,.322,2.638,.03,trim)
          panel(q-half+.049,q+half-.049,.431,2.566,.04,white,BUSDOOR,1,7)
          panel(q-half+.045,q+half-.045,.371,.406,.045,'e8b532')
          for(const z of [q-half+.043,q+half-.043])sub(z-.008,z+.008,.365,2.596,.048,'16191d')
          for(const y of [.543,1.132,2.263]){
            m.box(w+.051,y,q+j*(half-.03),.041,.11,.038,'37393b')
          }
          panel(q-.085,q+.085,1.36,1.397,.05,'f0eee4')
          panel(q-.085,q+.085,1.344,1.362,.05,i===1?'14759e':'bc3637')
        }
        sub(a,b,.273,.303,.065,'747576',STEEL)
        const button=at(wall,b+.065,1.11,.018)
        pad(m,button,dx(s),.095,.148,.039,.038,'dfb02f')
        patch(m,at(button,0,0,.04),dx(s),.055,.055,.028,'507851')
        m.box(w+.018,2.667,mid,.054,.058,.286,'d5d2ba')
        if(i===1)access(m,at(wall,b+.197,1.303,.043),dx(s),.197)
      }
      panel(-4.077,-2.873,1.862,2.182,.036,dark)
      panel(-4.041,-2.91,1.886,2.156,.045,white,BUSFRONT)
      panel(5.184,5.667,.643,.8,.023,white,BUSID)
    }else{
      panel(3.967,5.581,.41,.86,.013,dark)
      for(let i=0;i<9;i++){
        const y=.423+i*.048
        m.grid(1,1,(u,t)=>wall(mix(3.99,5.564,u),y+.027*t,.043-.022*t),'696b6f',dx(s),STEEL)
      }
      for(const q of [4.287,4.818,5.347])sub(q-.007,q+.007,.422,.84,.044,trim)
      panel(3.304,3.767,.633,.793,.02,white,BUSID)
      // Driver's sliding quarter and rear engine intake.
      sub(-4.962,-4.922,1.142,2.716,.023,black)
      sub(-5.686,-4.053,1.755,1.787,.024,black)
      panel(5.146,5.66,1.176,2.676,.031,dark)
      for(let i=0;i<25;i++){
        const y=1.189+i*.059
        panel(5.163,5.65,y,y+.026,.048,'505359',STEEL)
      }
    }
    const q=s>0?.388:-.922
    panel(q-.132,q+.132,.606,.886,.024,white,CREST)
    gsp(m,(u,y,d)=>wall(q+.356-s*u,.756+y,.025+d),dx(s),.123,'f4eedf')
  }
  m.box(0,.327,0,1.847,.179,11.48,'17181b')
  busEnds(m,{L,w,width,z0,z1,shape,style})
  busRoof(m,style)
  return m
}

function busEnds(m,{L,w,width,z0,z1,shape,style}){
  for(const s of signs){
    const front=s<0,N=dz(s),bow=front?(style===1?.035:style===2?.143:.096):.043
    const face=(x,y,d=0)=>{
      const u=x/w,a=abs(u),corner=sat((a-.825)/.175)
      const rake=(front?.073:.023)*sat((y-1.15)/1.86)**2+.044*sat((.49-y)/.225)
      const retreat=rake+(bow-rake*.61)*u*u
      const z=mix(L-retreat,front?-z0:z1,1-sqrt(1-corner*corner))
      return v(s*u*width(y),y,s*z).add(v(.94*s*u*corner*d,0,s*d*(1-.54*corner)))
    }
    const panel=(a,b,y0,y1,d,col,kind=MATTE,n=1,h=1)=>{
      m.grid(n,h,(u,t)=>face(mix(a,b,u),mix(y0,y1,t),d),col,N,kind)
    }
    const xs=[0,.18,.37,.56,.726,.883,1.011,1.088,1.162,1.212,1.246,1.267,1.275]
    const samples=[...xs.slice(1).reverse().map(x=>-x),...xs]
    const band=(bottom,top,d,col,kind=MATTE)=>{
      const ys=[bottom,...shape.map(row=>row[0]).filter(y=>y>bottom&&y<top),top]
      m.grid(samples.length-1,ys.length-1,(u,t,i,j)=>face(samples[i],ys[j],d),col,N,kind)
    }
    band(.267,1.057,0,white,BODY)
    band(1.057,2.755,0,dark)
    band(2.755,2.841,0,white,BODY)
    band(2.841,2.996,0,style===2?'232c38':style===1?'f2deb7':'e2e0d9')
    band(.277,.323,.012,trim)
    band(.327,.414,.019,gasket)
    band(.402,.417,.021,'7d8389',STEEL)
    band(2.837,2.854,.009,silver,STEEL)
    panel(-1.176,1.176,1.08,2.693,.011,'182127',MATTE,18,5)
    m.grid(24,6,(u,t)=>{
      const k=2*u-1
      return face(k*(1.151-.047*(2*t-1)**8),mix(front?1.102:1.364,front?2.25:2.665,t)+.029*k*k,.023)
    },(u,t)=>shade('536576',.53+.44*t),N,GLASS)
    if(front){
      panel(-1.132,1.132,2.29,2.705,.019,'101116',MATTE,16,3)
      panel(-1.02,1.02,2.34,2.656,.027,white,BUSFRONT,14,2)
      panel(-1.123,1.123,1.077,1.162,.034,'18242c',MATTE,16)
      // Low-contrast silhouettes under the reflected sky. The bus has an
      // upright screen and uses its own dashboard and entrance rail layout.
      for(const x of [-.893,-.214,.216,1.004]){
        panel(x-.016,x+.016,1.177,2.246,.031,x<0?'544f40':'253039',GLASS,1,6)
      }
      panel(-.888,-.214,1.715,1.746,.032,'4d4d42',GLASS,6)
      panel(-.214,.216,1.23,2.246,.032,'344756',GLASS,4,6)
      patch(m,at(face,-.212,1.539,.036),N,.107,.172,.026,'27313a',GLASS)
      patch(m,at(face,-.212,1.566,.039),N,.075,.073,.014,'4a5558',GLASS)
      patch(m,at(face,.664,1.559,.031),N,.411,.419,.094,'24313d',GLASS,5)
      // A seated silhouette in the same muted palette as the side windows.
      // The profile rows follow the glass normal so reflections stay continuous.
      const silhouette=(rows,d,c)=>{
        m.grid(4,rows.length-1,(u,t,i,j)=>{
          const [y,x,r]=rows[j]
          return face(x+(2*u-1)*r,y,d)
        },(u,t)=>shade(c,.73+.23*sin(u*PI)+.04*t),N,GLASS)
      }
      silhouette([[1.32,.65,.28],[1.51,.65,.23],[1.579,.65,.205],[1.617,.65,.156],
        [1.66,.65,.068]],.034,'304254')
      silhouette([[1.578,.65,.007],[1.638,.65,.053],[1.734,.65,.049]],.036,'47423f')
      silhouette([[1.679,.641,.029],[1.708,.644,.065],[1.773,.648,.089],
        [1.864,.65,.091],[1.914,.649,.066],[1.933,.649,.023]],.038,'625247')
      silhouette([[1.871,.646,.012],[1.883,.65,.097],[1.917,.651,.087],[1.947,.656,.057],
        [1.955,.661,.025]],.039,'242c34')
      for(const j of signs){
        patch(m,at(face,.65+.092*j,1.856,.04),N,.022,.084,.011,'242c34',GLASS)
        patch(m,at(face,.65+.038*j,1.816,.041),N,.049,.014,.007,'2a3034',GLASS)
      }
      patch(m,at(face,.642,1.735,.041),N,.049,.008,.004,'3a3332',GLASS)
      m.grid(1,1,(u,t)=>face(.498+.026*u+.315*t,1.34+.257*t,.039),'202935',N,GLASS)
      m.grid(16,1,(u,t)=>face(.65+(.21+.018*t)*cos(PI*u),1.389+(.102+.019*t)*sin(PI*u),.043),
        '1a2730',N,GLASS)
      m.grid(14,2,(u,t)=>face(-.015+1.123*u,1.109+.267*t-.024*abs(2*u-1)**6,.046),
        (u,t)=>shade('26343d',.76+.23*t),N,GLASS)
      for(const j of signs)patch(m,at(face,.65+.181*j,1.44,.045),N,.069,.064,.027,'51493f',GLASS)
      panel(-.746,.746,.984,1.083,.014,dark,MATTE,14)
      for(let i=0;i<3;i++)panel(-.713,.713,1.002+.026*i,1.012+.026*i,.022,'4a4847',STEEL,10)
      // Two differently parked pantograph wipers and their pivots.
      for(const side of signs){
        const x=side*.565
        for(const dx of [-.038,.038]){
          const a=face(x+dx,1.086,.052),b=face(x+.155+dx,1.567,.071)
          m.rod(a,b,.019,black)
          pad(m,at(face,x+dx,1.086,.034),N,.052,.052,.026,.032,gasket)
        }
        for(let j=0;j<5;j++){
          const blade=t=>face(x-.25+.822*t,1.393+.364*t,.077)
          m.rod(blade(j/5),blade((j+1)/5),.031,gasket)
        }
      }
      access(m,at(face,-.981,1.292,.04),N,.213)
      panel(-.415,-.063,1.204,1.329,.042,white,BUSID,4)
      if(style===1){
        panel(-.63,.63,.635,.969,.014,trim,MATTE,12)
        for(let i=0;i<5;i++)panel(-.62,.62,.649+i*.066,.666+i*.066,.021,silver,STEEL,12)
        panel(-.044,.044,1.171,2.275,.054,gasket)
      }else if(style===2){
        band(.574,1.069,.013,dark)
        panel(-1.145,1.145,.93,.958,.036,'7ee8e2',DRL,18)
      }
      gsp(m,at(face,0,.796,.032),N,.123,alloy)
      for(const side of signs){
        const x=side*.922
        // Swept, black twin-optic bezels. The outer projector is the dipped beam.
        const lens=(u,y,d)=>face(x+u,.664+y+side*u*(style===1?0:style===2?-.26:.211),.02+d)
        shell(m,lens,N,.506,style===2?.318:.358,style===1?.019:.079,[[1,0],[.974,.02,trim],[.923,.032,'595e63',STEEL]],dark)
        for(const j of signs){
          optic(m,at(lens,j*side*.104,.008,.042),N,j>0?.099:.079,j>0)
        }
        m.grid(4,1,(u,t)=>lens(side*(u-.5)*.361,-.12+.017*t,.055),'d8e6f0',N,DRL)
        patch(m,at(lens,.099*side,.129,.049),N,.178,.037,.017,'d38935',INDICATOR)
        const fog=at(face,.694*side,.374,.036)
        pad(m,fog,N,.155,.077,.023,.014,'444649')
        patch(m,at(fog,0,0,.02),N,.127,.055,.023,'d0d5ce',REFLECTOR)
        const x0=side*1.158,x1=side*1.396
        const bracket=face(x0,2.594,.025),elbow=v(-x1,2.676,-L-.051),stem=v(-x1-side*.044,2.377,-L-.147)
        m.rod(bracket,elbow,.074,trim)
        m.rod(elbow,stem,.053,trim)
        const housing=(u,y,d)=>v(stem.x+u,2.128+y,stem.z+d+u*side*.214)
        shell(m,housing,dz(),.254,.583,.055,[[.714,-.111],[.95,-.085,'32353b'],[1,-.012,'2d3034'],[.96,.005,gasket]],dark)
        patch(m,at(housing,0,.068,.011),dz(),.211,.39,.026,'aec0ca',MIRROR,3)
        patch(m,at(housing,0,-.194,.013),dz(),.212,.107,.024,'96a9b7',MIRROR)
        pad(m,(u,y,d)=>housing(-u,y,-.095-d),dz(-1),.214,.511,.06,.039,trim)
      }
    }else{
      panel(-.482,.482,2.234,2.694,.036,dark,MATTE,6,2)
      panel(-.32,.32,2.279,2.64,.044,white,BUSNUMBER,6,2)
      panel(-1.154,1.154,1.055,1.368,.024,white,BODY,20)
      panel(.575,1.018,1.467,1.63,.048,white,BUSID,3)
      panel(-.853,-.674,1.409,1.584,.048,white,CREST)
      gsp(m,at(face,-.449,1.5,.056),N,.116,'deded7')
      // The engine cover has its own hinges, finned return, pull latches
      // and a lower removable section around the towing eye.
      panel(-.825,.825,.631,1.287,.039,dark,MATTE,10)
      for(let i=0;i<11;i++){
        const y=.642+i*.057
        m.grid(10,1,(u,t)=>face(1.616*(u-.5),y+.031*t,.065-.018*t),'6a6c71',N,STEEL)
      }
      for(const q of [-.498,0,.498])panel(q-.009,q+.009,.642,1.267,.066,'424447',STEEL)
      panel(-.876,.876,1.332,1.343,.043,gasket,MATTE,14)
      for(const side of signs){
        const x=1.002*side
        panel(.859*side,.87*side,.43,1.343,.039,'381b1c')
        pad(m,at(face,side*.525,1.311,.049),N,.142,.036,.013,.012,'767779',STEEL)
        pad(m,at(face,side*.536,.562,.012),N,.117,.054,.014,.013,trim)
        const group=at(face,x,.856,.027)
        pad(m,group,N,.22,.808,.08,.031,'321618')
        for(let j=0;j<4;j++){
          const y=j*.181-.271
          const lamp=at(group,0,y,.042)
          const kind=[REFLECTOR,BRAKE,BRAKE,INDICATOR][j]
          shell(m,lamp,N,.159,.16,.0795,[[1,0],[.91,.012,trim],[.857,.016,'b4aea4',STEEL]],
            ['dfe3e3','dc1f12','ec1811','e58122'][j],kind,3)
        }
        patch(m,at(face,side*.748,.363,.032),N,.179,.046,.021,'9f0912')
      }
      panel(-.358,.358,2.772,2.821,.023,'fa1f14',BRAKE,5)
    }
    const plate=at(face,0,.52,.025)
    pad(m,plate,N,.575,.156,.019,.019,dark)
    panel(-.26,.26,.465,.575,.055,white,PLATE,5)
    for(const side of signs){
      const x=.961*side
      pad(m,at(face,x,2.899,.014),N,.213,.079,.034,.018,trim)
      patch(m,at(face,x,2.899,.037),N,.178,.049,.021,front?'ebe6d1':'f31617',front?DRL:BRAKE)
    }
  }
}

// The older split-screen body has a rear A/C unit and three separate vents.
// The electric body carries a long battery enclosure with twin cooling grilles.
export function busPods(m,style,level){
  const classic=style===1
  const z=classic?3.54:0, length=classic?3.21:9.68
  m.box(0,3.045,z,2.17,.137,length,'282e36')
  m.box(0,3.154,z,2.09,.152,length-.12,classic?'e5d9c2':'485b68')
  if(classic){
    for(const q of [-4.47,-2.06,.35])m.box(0,3.077,q,1.26,.162,.79,'ddd5c3')
  }else{
    for(const side of signs)m.box(side*1.108,3.09,0,.126,.236,10.26,'222a35')
  }
  if(level===2)return
  for(const q of classic?[z]:[-3.46,3.46]){
    m.box(0,3.231,q,1.82,.017,1.87,'21262c')
    for(let i=0;i<(level?6:16);i++)
      m.box(0,3.248,q-.85+i*(level?.34:.113),1.78,.022,.046,'788188')
  }
}

function busRoof(m,style){
  const roof='e1e1de'
  m.box(0,2.964,0,2.277,.064,11.514,roof)
  for(const side of signs){
    const edge=(u,t)=>{
      const k=(2*u-1)*1.14
      return v(k,2.996,side*(5.749+t*(.163-.129*abs(k/1.14)**3)))
    }
    m.grid(20,1,edge,roof,dy())
  }
  if(style)return busPods(m,style,0)
  for(const q of [-4.049,4.467]){
    const p=(x,y,d)=>v(x,2.992+d,q+y)
    shell(m,p,dy(),1.056,1.014,.13,[[1,0],[.984,.026,'454648'],[.934,.042,'afb2b1'],
      [.909,.078,'d0ceca'],[.87,.087,roof]],roof)
    for(const s of signs)m.box(s*.325,3.087,q+.393,.142,.031,.047,'9d9c99',STEEL)
  }
  const unit=(x,y,d)=>v(x,2.991+d,.491+y)
  shell(m,unit,dy(),1.997,6.355,.222,[[1,0],[.983,.035,'6e6f70'],[.966,.182,'c6c6c4'],
    [.931,.219,'e4e4df'],[.88,.226,roof]],roof)
  for(const s of signs){
    for(let i=0;i<39;i++){
      m.box(s*.844,3.222,-2.071+.132*i,.094,.012,.062,'54565a')
    }
  }
  for(const z of [-.8,.806])m.box(0,3.219,z,1.756,.007,.016,'82817e')
  for(const z of [-1.55,.038,1.642,2.677]){
    const fan=(x,y,d)=>v(x,3.22+d,z+y)
    const radius=z>2.5?.361:.574
    patch(m,fan,dy(),2*radius,2*radius,radius,'292c30',MATTE,7)
    for(let i=0;i<4;i++){
      const a=(.22+i*.218)*radius
      m.grid(24,1,(u,t)=>fan((a+t*.013)*sin(u*tau),(a+t*.013)*cos(u*tau),.004),'878888',dy())
    }
    for(let j=0;j<6;j++){
      const a=j*PI/6,p=k=>fan(k*radius*cos(a),k*radius*sin(a),.008)
      m.rod(p(-1),p(1),.012,'848789')
    }
    patch(m,at(fan,0,0,.014),dy(),.165,.165,.083,'77777a',STEEL,4)
  }
}

// Repeat the round badge insert on the boot, radiator and wheel caps.
function emblem(m,p,N,d){
  shell(m,p,N,d,d,d*.5,[[1,0],[.949,.008,'8f9497',STEEL],[.869,.011,'f2f4f4',STEEL],
    [.811,.009,'5a5e66',STEEL]],'182535',STEEL,5)
  for(const s of signs){
    m.rod(p(0,d*.27,.014),p(s*d*.243,-d*.209,.014),d*.083,'e8eced',STEEL)
    m.rod(p(0,d*.081,.014),p(s*d*.133,-d*.192,.014),d*.048,silver,STEEL)
  }
}

/** Metric coordinates across each fascia, independent of taper at its
 * ends. Follow the same curved bumper as the plate and the painted shell. */
export function closeFascia(m,type,s,w,high,rocker,end,plateY){
  const front=s<0,N=dz(s),classic=type===7,van=type===6,suv=type===2
  const saloon=type===1||type===3,estate=type===5
  const face=(x,y,d=0)=>end(s,s*x/w,y,d)
  function panel(a,b,y0,y1,d,col,kind=MATTE,n=4,taper=0){
    // Long vertical apertures cross the convex bumper at y=.34. Sample
    // that curve so the grille never cuts through the colour coat.
    m.grid(n,max(1,Math.ceil(abs(y1-y0)/.062)),(u,t)=>face(mix(a+taper*(1-t),b-taper*(1-t),u),mix(y0,y1,t),d),col,N,kind)
  }
  // Surrounds sit just under the existing UV-mapped number plates.
  const bracket=at(face,0,plateY,.008)
  pad(m,bracket,N,.579,.159,.022,.018,gasket)
  for(const j of signs){
    const p=at(face,j*.28,plateY,.027)
    patch(m,p,N,.011,.011,.006,silver,STEEL)
  }
  if(front){
    const gw=(saloon?.421:suv?.487:van?.495:classic?.509:estate?.45:.407)*w
    const top=high-(van?.083:classic?.059:.049)
    const bottom=max(.482,top-(suv?.231:van?.238:classic?.153:.162)),height=top-bottom
    const grille=(x,y,d)=>face(x*(1+(.5-y/height)*(classic?-.024:suv?-.09:-.158)),
      (bottom+top)*.5+y+.012*(x/gw)**2,d+.015)
    shell(m,grille,N,gw*2,height,classic?.018:.039,
      [[1,0],[.979,.014,gasket],[.949,.02,classic?'7d7c7a':silver,STEEL],[.902,.016,'70787d',STEEL]],dark)
    m.grid(12,4,(u,t)=>grille((u-.5)*1.807*gw,(t-.5)*.89*height,.017),dark,N)
    // Three grille families use different upright ribs and cross bars.
    const vertical=suv||saloon
    const divisions=suv?7:saloon?16:van?4:classic?5:3
    for(let i=0;i<divisions;i++){
      const k=2*(i+.5)/divisions-1
      if(vertical){
        const x=k*gw*.89,gap=suv?.031:.011
        m.grid(2,2,(u,t)=>grille(x+(u-.5)*gap,(t-.5)*height*.885,.019+.012*sin(PI*u)),
          (u)=>u>.5?'474a4d':suv?'b5b7b8':'808583',N,STEEL)
      }else{
        const y=k*height*.435
        m.grid(10,2,(u,t)=>grille((2*u-1)*gw*.89,y+(t-.5)*(classic?.01:.021),.019+.011*sin(t*PI)),
          (u,t)=>t<.5?'484e53':i===divisions-1?'cccfd2':'777b7d',N,STEEL)
      }
    }
    if(!vertical){
      for(let i=-5;i<6;i++)m.grid(1,1,(u,t)=>grille(i*gw*.144+.004*u,(t-.5)*height*.86,.017),'292e33',N)
    }else if(!suv){
      for(let j=-1;j<=1;j++)panel(-gw*.828,gw*.828,bottom+height*(.5+j*.228),bottom+height*(.5+j*.228)+.006,.032,trim)
    }
    emblem(m,at(face,0,top-.041,.052),N,classic?.079:.106)
    // The lower grille is recessed behind an individual set of horizontal
    // blades. The number plate bridges these blades rather than cutting them.
    const lower=rocker+.074,upper=classic?.43:.459,slot=(van?.622:.603)*w
    panel(-slot,slot,lower,upper,.011,dark,MATTE,16,-.026)
    for(let i=0;i<4;i++){
      const y=mix(lower,upper,(i+.55)/4)
      const radius=slot+.022*(1-i/4)
      panel(-radius,radius,y,y+.009,.018,'444849',STEEL,12)
    }
    for(let i=-5;i<=5;i++){
      const x=i*slot*.17
      panel(x-.004,x+.004,lower,upper,.016,trim,MATTE,1)
    }
    panel(-slot-.021,slot+.021,lower-.012,lower+.002,.021,classic?rubber:silver,classic?MATTE:STEEL,16)
    if(classic||van){
      panel(-.984*w,.984*w,.454,.49,.018,trim,MATTE,22)
      panel(-.982*w,.982*w,.486,.495,.021,'6c7071',STEEL,22)
    }
    for(const side of signs){
      const span=w*.958-gw-.011,H=classic?.147:suv?.18:van?.226:.147
      const mid=gw+.011+span*.5,Y=top-.5*H-(suv?.019:.009)
      const lamp=(x,y,d)=>face(side*mid+x*(.96+y/H*.076)+side*y*(classic?.021:.132),
        Y+y+side*x*(classic?.024:van?.21:saloon?.135:.169),d+.012)
      shell(m,lamp,N,span,H,classic?.017:.036,[[1,0],[.987,.01,gasket],[.945,.016,'93989b',STEEL],
        [.91,.018,'32373b',STEEL]],classic?'878d93':'303741',STEEL)
      const radius=min(H*.381,span*.193)
      const inner=side*(-span*.242),outer=side*.127*span
      optic(m,at(lamp,outer,.005,.022),N,radius,true)
      optic(m,at(lamp,inner,.006,.022),N,radius*.836,false)
      const blinker=at(lamp,side*span*.383,.005,.026)
      patch(m,blinker,N,span*.091,H*.624,.01,classic?'ea8a18':'ac7c40',INDICATOR)
      for(const i of [-1,0,1])patch(m,at(blinker,0,i*H*.174,.003),N,span*.083,.006,.002,'c9a76c',INDICATOR)
      if(!classic){
        m.grid(8,1,(u,t)=>lamp(side*span*(u*.78-.408),(-.398+t*.096+.104*u**5)*H,.029),'e5f3fa',N,DRL)
        m.grid(1,1,(u,t)=>lamp(side*span*(.362+.024*u),(-.31+t*.283)*H,.032),'edf4f4',N,DRL)
      }
      // Fog lamp and ventilated outboard corner.
      const fog=(x,y,d)=>face(side*.788*w+x+side*y*.18,(upper+lower)*.5+y,.012+d)
      shell(m,fog,N,w*.267,(upper-lower)*.88,.034,[[1,0],[.957,.014,trim],[.9,.017,'494b4c',STEEL]],dark)
      if(saloon||estate){
        for(let i=-1;i<=1;i++)m.grid(4,1,(u,t)=>fog((u-.5)*w*.21,i*.033+t*.012,.024),
          i===0?'bfc9cd':'454649',N,i===0?REFLECTOR:STEEL)
      }else optic(m,at(fog,0,0,.027),N,min(.056,(upper-lower)*.29),false)
      if(!classic){
        for(const k of [.424,.936]){
          const p=at(face,side*w*k,.481,.008)
          patch(m,p,N,.024,.024,.012,gasket)
          patch(m,at(p,0,0,.003),N,.019,.019,.01,'cfd0d0',BODY)
        }
      }
    }
  }else{
    const seam=van?.42:classic?.365:.468
    const lampY=high-(van?.295:classic?.186:.136)
    const cut=van?.795:.461
    panel(-w*(van?.831:.701),w*(van?.831:.701),seam-.008,seam,.016,'222428',MATTE,18)
    panel(-w*.963,w*.963,.338,.379,.024,classic||van?trim:'8a8c8b',classic||van?MATTE:STEEL,24)
    panel(-w*.97,w*.97,.332,.343,.027,dark,MATTE,24)
    if(van){
      panel(-.006,.006,seam,high,.023,black)
      pad(m,at(face,-.079,.768,.018),N,.116,.062,.012,.021,gasket)
    }
    const logoY=van?high-.125:high-.086
    emblem(m,at(face,0,logoY,.032),N,classic?.078:.098)
    if(logoY-plateY>.171){
      panel(-.216,.216,plateY+.088,plateY+.111,.032,van?rubber:silver,van?MATTE:STEEL,8)
      for(const j of signs)panel(j*.158-.033,j*.158+.033,plateY+.081,plateY+.09,.037,'c4c5c1',STEEL)
    }
    for(const side of signs){
      const x=side*cut*w
      m.grid(1,10,(u,t)=>face(x+side*(.006*u-.035*(1-t)**4),mix(seam,lampY+.016,t),.018),gasket,N)
      if(!van){
        const center=side*.719*w,W=.493*w,H=classic?.161:suv?.19:type===0?.165:.137
        const lamp=(u,t,d)=>face(center+u+side*t*(suv?.252:.087),
          lampY+t+side*u*(classic?.027:suv?.071:.151)-(suv?.032:type===0?.014:0),.018+d)
        shell(m,lamp,N,W,H,.022,[[1,0],[.972,.01,'340c11'],[.927,.017,'681317',STEEL]],'fb1c18',BRAKE)
        if(classic){
          for(const [u,col,kind] of [[.271,'ce6f17',INDICATOR],[-.343,'afaca5',STEEL]]){
            patch(m,at(lamp,side*W*u,.014,.026),N,.194*W,.083,.008,col,kind)
          }
          m.grid(8,1,(u,t)=>lamp((u-.5)*W*.873,-.035+.005*t,.03),gasket,N)
        }else{
          const tail=suv||type===0
          m.grid(10,1,(u,t)=>lamp(side*(u-.5)*W*(tail?.705:.885),(-.323+.238*t+.061*u)*H,.026),'581219',N)
          for(let j=0;j<(tail?7:8);j++){
            const p=at(lamp,side*W*(j*.105-(tail?.308:.36)),-.17*H,.03)
            patch(m,p,N,W*.094,.022,.004,j<3?'c1c3bf':'c68648',j<3?STEEL:INDICATOR,1)
          }
          for(const k of [.142,.281])m.grid(9,1,(u,t)=>lamp(side*(u-.5)*W*.876,H*(k+.069*t),.025),'ff3731',N,BRAKE)
          if(tail)m.grid(1,1,(u,t)=>lamp(side*W*(.356+u*.074),H*(t*.613-.288),.028),'f63b2d',N,BRAKE)
          m.grid(1,1,(u,t)=>lamp(side*W*(-.249+.011*u),(t-.5)*H*.941,.031),'440f15',N)
        }
      }else{
        const lamp=at(face,side*.894*w,.774,.018)
        pad(m,lamp,N,w*.171,.592,.034,.012,'39151a')
        for(let i=0;i<4;i++){
          const p=at(lamp,0,.136*(i-1.5),.021)
          patch(m,p,N,.138*w,.129,.022,['dc1b16','c4c6c4','ea8e22','f32c23'][i],
            [BRAKE,REFLECTOR,INDICATOR,BRAKE][i])
        }
      }
      patch(m,at(face,side*.767*w,.291,.024),N,.159,.033,.014,'b91c1f')
      if(rocker<.188&&(side<0||estate)){
        const tube=at(face,side*.587*w,rocker+.052,.018)
        shell(m,tube,N,.122,.071,.03,[[1,0],[.926,.036,'767a7e',STEEL],[.822,.044,alloy,STEEL],
          [.754,.026,'4a4b4a',STEEL]],dark)
      }
      if(!classic&&!van)for(const k of [.32,.864]){
        const p=at(face,side*w*k,.419,.009)
        patch(m,p,N,.026,.026,.013,trim)
        patch(m,at(p,0,0,.003),N,.02,.02,.01,'d9dbdd',BODY)
      }
    }
  }
}

export function closeMirror(m,type,s,p){
  const van=type===6,classic=type===7,paint=van||classic?rubber:'f5f5f5',kind=van||classic?MATTE:BODY
  m.rod(p.clone().add(v(-.014*s,-.018,0)),p.clone().add(v(.117*s,.017,-.042)),.045,rubber,MATTE,.061)
  const w=van?.189:.214,h=van?.262:.119
  const mirror=(x,y,d)=>p.clone().add(v(s*.164+x,.056+y,-.021+d-.235*s*x))
  // Forward shell is closed at the tip under the body-coloured cap.
  shell(m,mirror,dz(),w,h,.043,[[.046,-.105],[.38,-.098,paint,kind],[.733,-.081,paint,kind],
    [.938,-.056,paint,kind],[1,-.017,paint,kind],[.992,.004,gasket],[.91,.009,trim],[.865,.004,gasket]],'9ab0bc',MIRROR,5)
  patch(m,(x,y,d)=>mirror(-x,y,-.105-d),dz(-1),w*.054,h*.054,.002,paint,kind)
  if(!van&&!classic){
    m.grid(9,1,(u,t)=>{
      const a=u*1.602
      return mirror(.109*s*sin(a),-.015+.012*t,-.026-.085*cos(a))
    },'adb8ba',dz(-1),INDICATOR)
  }
  if(van){
    m.box(p.x+s*.165,p.y-.011,p.z-.012,.154,.012,.009,rubber)
    m.rod(p.clone().add(v(.029*s,-.109,.022)),p.clone().add(v(.139*s,-.05,-.061)),.025,black)
  }
}

export function doorPull(m,type,s,flank,q,y){
  const p=(x,t,d)=>flank(s,y+t,q-s*x,d+.01)
  const work=type===6||type===7
  shell(m,p,dx(s),.178,.062,.031,[[1,0],[.913,.006,'a0a1a0',BODY]],'73716f',BODY,3)
  shell(m,at(p,0,.008,.009),dx(s),.177,.029,.012,
    [[1,0],[.969,.019,trim],[.913,.024,work?rubber:silver,work?MATTE:STEEL]],
    work?rubber:'dcdedf',work?MATTE:STEEL)
  patch(m,at(p,-.059,.008,.035),dx(s),.012,.012,.006,trim)
}

export function servicePanel(m,type,s,flank,frame,front,rear){
  if(s>0&&type!==6){
    const y=frame(rear)-.113,r=type===7?.061:.072
    const cap=(x,t,d)=>flank(s,y+t,rear-x,d+.012)
    m.grid(28,1,(u,t)=>cap((r-.004*t)*cos(u*tau),(r-.004*t)*sin(u*tau),.004),trim,dx(s))
  }
  if(type===6||type===7){
    const y=frame(front)-.106
    const pod=(x,t,d)=>flank(s,y+t,front+.121-s*x,d+.014)
    pad(m,pod,dx(s),.095,.043,.018,.009,gasket)
    patch(m,at(pod,0,0,.014),dx(s),.082,.031,.014,'ba6c1e',INDICATOR)
  }
}

export function closeTaxiSign(m,center){
  const roof=(x,y,d)=>center.clone().add(v(x,d,y))
  shell(m,roof,dy(),.55,.244,.061,[[1,-.012],[.998,.012,gasket],[.961,.024,'414247'],[.952,.032,black]],gasket)
  const milk='f7e8bc'
  shell(m,roof,dy(),.509,.214,.044,[[1,.033],[.986,.049,'e5d4ab'],[.822,.139,milk],[.783,.147,'fff0cf']],'eee2c5')
  for(const s of signs){
    const panel=(x,y,d)=>center.clone().add(v(s*x,y+.091,s*(.099-.185*y+d)))
    patch(m,panel,dz(s),.411,.097,.009,white,TAXI)
    for(const side of signs){
      m.grid(1,1,(u,t)=>panel(side*(.207+.003*u),.094*(t-.5),.002),'826b49',dz(s))
      m.box(.214*side,center.y+.015,center.z+s*.088,.041,.032,.021,'191b21')
    }
  }
}
