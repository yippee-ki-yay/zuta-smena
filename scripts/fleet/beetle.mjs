/**
 * Type 1 1200, European saloon with sloping headlights and blade bumpers.
 * Dimensions: Volkswagen Newsroom, Beetle 1200 / 1200 L, Typ 11.
 * The four wings are separate pressings, just as on the air-cooled car.
 * Every coordinate belongs to the mesh. No external model or photographs.
 */
import { Model, PI, abs, sqrt, cos, sin, max, min, mix, sat, v, dx, dy, dz, signs, shade,
  white, black, rubber, silver, BODY, STEEL, MATTE, BRAKE, PLATE,
  WINDSCREEN, REAR_GLASS, DOOR_GLASS, QUARTER_GLASS, wheel } from './kit.mjs'

const chrome='ebede7', seam='252327', ivory='e8e3ce'
const F=-1.224, R=1.176, front=-.705, rear=1.324
const point=(a,b,t)=>a.clone().lerp(b,t)
const range=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const crown=k=>1-k*k

// Each station describes centre-line height, shoulder height and half beam.
// Dense stations at the ends roll the panel under the luggage/engine lids.
const stations=[
  [-1.918,.43,.37,.273],[-1.905,.514,.418,.332],[-1.862,.601,.464,.388],
  [-1.79,.697,.529,.416],[-1.695,.773,.577,.428],[-1.57,.836,.63,.437],
  [-1.395,.898,.677,.454],[-1.209,.939,.709,.468],[-1.046,.96,.753,.501],
  [-.906,.972,.805,.545],[-.802,.984,.871,.593],[front,.99,.951,.626],
  [-.443,.993,.954,.642],[.04,.994,.957,.646],[.37,.991,.955,.645],
  [.603,.984,.95,.635],[.806,.974,.925,.603],[1.027,.952,.884,.559],
  [1.217,.938,.831,.524],[rear,.927,.798,.49],[1.44,.886,.724,.463],
  [1.577,.821,.651,.436],[1.725,.717,.568,.407],[1.837,.596,.451,.361],
  [1.891,.472,.39,.317],[1.911,.35,.335,.258]
]
const first=stations.findIndex(a=>a[0]===front),last=stations.findIndex(a=>a[0]===rear)
function shell(z){
  let i=1
  while(i<stations.length-1&&stations[i][0]<z)i++
  const a=stations[i-1],b=stations[i]
  const t=sat((z-a[0])/(b[0]-a[0]))
  return a.map((x,j)=>mix(x,b[j],t))
}
const deck=(k,z,extra=0)=>{
  const [,y,e,x]=shell(z)
  return v(k*x,mix(e,y,crown(k)*(.96+.04*k*k))+extra,z)
}
function flank(s,y,z,offset=0){
  const [,,e,x]=shell(z), h=sat((y-.206)/(e-.206))
  const well=sat(1.4-abs(z-(z<0?F:R))*3.1)
  const pinch=.088*(1-h)**2+.027*h**8+.05*well*(1-h)
  return v((x+.027-pinch+offset)*s,y,z)
}
function upper(s,z,t,push=0) {
  const [,,e,x]=shell(z),u=sat((z-front)/(rear-front))
  const base=x
  const cap=mix(.504,.523,sin(PI*u))
  const y=mix(e,1.274+.112*sin(PI*u)-.204*u**4,t)
  return v(s*(mix(base,cap,t)+.026*sin(PI*t)+push),y,z)
}
const endZ=(a,t)=>a<0?mix(front,-.403,t)-.047*sin(PI*t):mix(rear,.821,t)+.035*sin(PI*t)
const side=(s,u,t,push=0)=>upper(s,mix(endZ(-1,t),endZ(1,t),u),t,push)
function screen(a,k,t,push=0){
  const z=endZ(a,t),e=upper(1,z,t)
  const lift=a<0?mix(.039,.073,t):mix(.129,.125,t)
  return v(e.x*k,e.y+lift*crown(k)+push*.50,z+a*(push+.023*sin(t*PI)*crown(k)))
}
function roof(k,u){
  const z=mix(-.403,.821,u),p=upper(1,z,1)
  const lift=mix(.073,.125,u)+.013*sin(u*PI)
  return v(k*p.x,p.y+lift*crown(k)+.011*(1-k**12)*sin(u*PI),z)
}

// Straight sided Volkswagen monogram carried by the hub caps and bonnet.
function badge(m,center,horizontal,vertical,r){
  const axis=horizontal.clone().cross(vertical).normalize()
  const q=(x,y,z=0)=>center.clone().addScaledVector(horizontal,r*x).addScaledVector(vertical,r*y).addScaledVector(axis,z*r)
  const circ=(u,d,h)=>q(cos(2*PI*u)*d,sin(2*PI*u)*d,h)
  m.grid(18,1,(u,t)=>circ(u,t,0),black,axis)
  m.grid(18,1,(u,t)=>circ(u,.84+t*.16,.04),chrome,axis,STEEL)
  function stroke(x1,y1,x2,y2){
    const l=Math.hypot(x2-x1,y2-y1),a=(y2-y1)*.075/l,b=(x1-x2)*.075/l
    m.quad(q(x1+a,y1+b,.05),q(x1-a,y1-b,.05),q(x2-a,y2-b,.05),q(x2+a,y2+b,.05),chrome,axis,STEEL)
  }
  for(const s of signs){
    stroke(s*.383,.794,0,.045)
    stroke(s*.796,.376,s*.341,-.763)
    stroke(s*.341,-.763,0,-.102)
  }
}

function pressedWheel(m,s,z,r){
  m.pivot=[r,z]
  const q=(a,x,h)=>v(x*s,r+h*cos(a),z+h*sin(a))
  // Surface of revolution. The highlights travel over a convex hub cap.
  const bands=[
    [.557,.16,'18181c'],[.557,.257,'18181c'],[.572,.301,'25262a'],[.588,r,'33353a'],
    [.705,r,'383a3c'],[.718,.308,'1e1d22'],[.729,.281,'262626'],[.732,.266,'1e2024'],
    [.733,.26,ivory],[.732,.244,ivory],[.728,.239,'232529'],[.721,.203,'28282a'],
    [.724,.203,chrome,STEEL],[.731,.19,ivory],[.721,.177,ivory],[.712,.149,'a29b89'],
    [.720,.127,'ddd5c0'],[.728,.119,'423c32'],[.732,.112,'665e56',STEEL],
    [.743,.108,chrome,STEEL],[.752,.096,chrome,STEEL],[.761,.068,chrome,STEEL],
    [.766,.031,chrome,STEEL],[.767,0,chrome,STEEL]
  ]
  for(let i=1;i<bands.length;i++){
    const [x,y,col,kind]=bands[i],[a,b]=bands[i-1]
    m.grid(24,1,(u,t)=>q(2*PI*u,mix(a,x,t),mix(b,y,t)),col,
      u=>v(s*(b-y),cos(2*PI*u)*(x-a),sin(2*PI*u)*(x-a)),kind)
  }
  for(let i=0;i<10;i++){
    const a=PI*i/5
    m.grid(3,1,(u,t)=>q(a+.233*(u-.5),.722,mix(.141,.165,t)),black,dx(s))
  }
  badge(m,v(.768*s,r,z),dz(-s),dy(),.029)
  m.pivot=null
}

export function beetle(level,dim){
  const m=new Model(), near=level===0, far=level===2, r=dim.radius
  const n=near?18:far?4:6, glassN=near?10:far?2:5
  const coarse=far?[0,3,7,11,14,17,19,22,25]:[0,2,4,6,8,10,11,13,15,17,19,21,23,25]
  const rows=near?stations.map(p=>p[0]):coarse.map(i=>stations[i][0])
  const cuts=near?[.207,.24,.31,.45,.55,.69,.786,.824,.849,.88,.911,.935,1]:far?[.207,1]:[.207,.5,.832,1]
  for(const s of signs){
    m.grid(rows.length-1,cuts.length-1,(u,t,i,j)=>{
      const z=rows[i],e=shell(z)[2], y=min(e,j===cuts.length-1?e:cuts[j])
      return flank(s,y,z)
    },(u,t)=>shade(white,.72+.28*sat(t*2.8)),dx(s),BODY)
    const list=s<0?rows.filter(z=>z<=front):rows.filter(z=>z>=rear)
    m.grid(n,list.length-1,(u,t,i,j)=>deck(2*u-1,list[j]),white,v(0,1,s*.5),BODY)
    const z=s<0?rows[0]:rows.at(-1)
    m.grid(far?2:8,1,(u,t)=>{
      const k=u*2-1,p=deck(k,z)
      return point(flank(1,.207,z).multiply(v(k,1,1)),p,t)
    },'c6c6c6',dz(s),BODY)
    if(near)for(const q of signs){
      m.grid(1,10,(u,t)=>point(point(flank(q,.207,z),deck(q,z),t),
        flank(q,mix(.207,shell(z)[2],t),z),u),'bebebe',dz(s),BODY)
    }
    m.grid(n,near?9:far?1:3,(u,t)=>screen(s,u*2-1,t),white,v(0,.5,s),BODY)
    m.grid(near?20:far?4:8,near?9:far?1:3,(u,t)=>side(s,u,t),white,dx(s),BODY)
  }
  m.grid(n,near?15:far?2:5,(u,t)=>roof(u*2-1,t),white,dy(),BODY)
  m.box(0,.206,0,1.053,.081,2.99,'121316')

  // Raised gasket and reveal follow the same curved substrate as the
  // window. The quarter-light tapers in both directions at the C pillar.
  function pane(map,hint,kind){
    const offset=far?.058:near?.006:.024
    const W=near?12:far?2:4,H=near?10:far?1:2
    function surface(u,t,d,lip){
      const c=.034*sat((abs(2*t-1)-.66)*3)**2
      return map(mix(c-d,1-c+d,u),mix(-d,1+d,t),lip)
    }
    m.grid(W,H,(u,t)=>surface(u,t,0,offset),white,hint,kind)
    if(far)return
    const trim=(u,t,edge,start,end,l1,l2)=>{
      const face=(x,y)=>surface(x,y,mix(start,end,t),offset+mix(l1,l2,t))
      return edge===0?face(u,0):edge===1?face(u,1):edge===2?face(0,u):face(1,u)
    }
    for(let e=0;e<4;e++){
      const steps=e<2?W:H
      m.grid(steps,1,(u,t)=>trim(u,t,e,0,.024,.002,.002),black,hint)
      if(near){
        m.grid(steps,1,(u,t)=>trim(u,t,e,.012,.019,.004,.004),silver,hint,STEEL)
        m.grid(steps,1,(u,t)=>trim(u,t,e,.024,.032,.002,-.007),rubber,hint)
      }
    }
  }
  for(const s of signs){
    const wind=s<0
    pane((u,t,o)=>screen(s,s*(u*2-1)*(wind?.921:.822),mix(wind?.085:.162,wind?.902:.868,t),o),
      v(0,.5,s),wind?WINDSCREEN:REAR_GLASS)
    const door=(u,t,o)=>{
      const f=mix(.079,.909,t), z=mix(endZ(-1,f)+.058,.293,u)
      return upper(s,z,f,o)
    }
    const aft=(u,t,o)=>{
      const f=mix(.087,.893,t), z=mix(.369,endZ(1,f)-.158-.153*(1-t)**6-.043*t**3,u)
      return upper(s,z,f,o)
    }
    pane(door,dx(s),DOOR_GLASS)
    pane(aft,dx(s),QUARTER_GLASS)
    if(!far){
      m.grid(1,glassN,(u,t)=>upper(s,-.371+.02*u,mix(.079,.909,t),near?.018:.032),silver,dx(s),STEEL)
      m.grid(near?20:6,1,(u,t)=>side(s,u,1-.023*t,.004),chrome,dx(s),STEEL)
    }
  }

  // Broad crescents pressed around each wheel. The front wing is longer
  // and carries a raked headlamp. The rear narrows into the engine apron.
  for(const s of signs)for(const axle of [F,R]){
    const frontWing=axle===F, a=frontWing?-1:1
    const wing=frontWing?
      [[-.651,.365,.562],[-.624,.501,.641],[-.55,.655,.701],[-.469,.772,.728],[-.389,.815,.751],
        [-.246,.851,.764],[-.075,.855,.77],[.111,.821,.767],[.268,.754,.759],
        [.394,.618,.742],[.49,.421,.724],[.555,.264,.701]]:
      [[-.584,.253,.708],[-.503,.419,.723],[-.402,.581,.741],[-.263,.716,.761],
        [-.117,.78,.769],[.053,.797,.77],[.219,.774,.764],[.367,.702,.754],
        [.526,.595,.726],[.637,.44,.677],[.668,.285,.562]]
    const aR=r+.061
    const within=range(near?18:far?4:7,0,PI).map(t=>-aR*cos(t))
    const ext=wing.map(b=>b[0]).filter(q=>abs(q)>aR)
    const sections=[...(near?ext:far?[ext[0],ext.at(-1)]:[ext[0],ext[1],ext.at(-2),ext.at(-1)]),
      ...within,...(near?wing.map(b=>b[0]).filter(q=>abs(q)<=aR):[])].sort((a,b)=>a-b)
    if(near&&frontWing){
      sections.push(...range(20,-.645,-.392))
      sections.sort((a,b)=>a-b)
    }
    const bands=near?(frontWing?24:16):far?3:5
    function wingAt(q,t){
      let j=1
      while(j<wing.length-1&&q>wing[j][0])j++
      const [startZ,ya,xa]=wing[j-1],[b,yb,xb]=wing[j]
      const f=sat((q-startZ)/(b-startZ)), y=mix(ya,yb,f),outer=mix(xa,xb,f)
      const start=abs(q)>aR?.226:r+sqrt(max(0,aR*aR-q*q))
      const crest=min(outer-.037,.579-.016*abs(q))
      const angle=(t-.36)*PI/.64*.5, high=angle>0
      const x=crest+(high?outer-crest:.308)*sin(angle)
      const height=y-(high?y-start:(far?.61:.295))*(1-cos(angle))
      const p=v(x*s,height,axle+q)
      // Press a flared seat into the wing, normal to the early slanted
      // lamp. Keep the metal flush with the circular bezel all around.
      if(near&&frontWing&&q<-.36){
        const h=p.y-.661,l=p.z+1.781
        const d=.566*h-.824*l
        const radius=Math.hypot((x-.573)/.114,(h*.824+l*.566)/.128)
        const reach=sat((1.52-radius)*2.3)*sat((d+.18)*18)
        const seat=-.017-.185*max(0,radius-1)**1.6
        const lift=(seat-d)*reach*reach*(3-2*reach)
        p.y+=.566*lift
        p.z-=.824*lift
      }
      return p
    }
    const out=(u,t)=>v(s*(t-.36),1-t,.6*(2*u-1))
    m.grid(sections.length-1,bands,(u,t,i)=>wingAt(sections[i],t),
      (u,t)=>shade(white,.83+.17*sat((1-t)*3)),out,BODY)
    if(!far){
      m.grid(sections.length-1,1,(u,t,i)=>{
        const p=wingAt(sections[i],1)
        return v(mix(p.x,s*.45,t),p.y,p.z)
      },'1d1c20',(u,t,i)=>v(0,-1,-(sections[i-1]+sections[i])*2))
      m.grid(sections.length-1,1,(u,t,i)=>{
        const p=wingAt(sections[i],1),x=max(.544,abs(flank(s,p.y,p.z).x)+.029)
        return v(s*x,mix(.205,p.y,t),p.z)
      },'131317',dx(s))
      if(near){
        // A narrow welt follows the actual intersection between each wing
        // and the parent shell, including the bowed flanks by the door.
        function meeting(q) {
          let lo=0, hi=.41
          for(let i=0;i<12;i++){
            const t=(lo+hi)*.5, p=wingAt(q,t), x=abs(p.x)
            const [,,e,w]=shell(p.z)
            const inside=p.y<e?x<abs(flank(s,p.y,p.z).x):x<w&&p.y<deck(x/w,p.z).y
            if(inside)lo=t
            else hi=t
          }
          return hi
        }
        const track=sections.map(meeting)
        m.grid(sections.length-1,1,(u,t,i)=>{
          const low=track[i]<.003
          const p=wingAt(sections[i],track[i]+(low?0:t*.009))
          p.y+=low?-.002:.001
          return p
        },'424342',v(s*.67,1,0))
        m.grid(sections.length-1,1,(u,t,i)=>{
          const p=wingAt(sections[i],1)
          return v(p.x+s*.002,p.y+t*.012,p.z)
        },'e6e6e5',dx(s),BODY)
        // Seal the two cut ends against the apron and running board.
        for(const i of [0,sections.length-1])m.grid(bands,1,(u,t)=>{
          const p=wingAt(sections[i],u)
          return v(p.x,mix(.217,p.y,t),p.z)
        },'b9b9b6',dz(i===0?-1:1),BODY)
      }
    }
    if(near)pressedWheel(m,s,axle,r)
    else wheel(m,level,s,axle,.744,r,7)
  }
  for(const s of signs){
    if(!far){
      m.box(s*.624,.238,-.019,.197,.057,1.55,'262729')
      m.box(s*.723,.239,-.019,.008,.018,1.539,chrome,STEEL)
      if(near)for(const xx of [.609,.638,.668,.698])m.box(s*xx,.268,-.019,.012,.005,1.463,'121215')
    }
  }
  fittings(m,level,dim)
  return m
}


// Surface IDs shared by the fleet's lettering and optical atlas.
const SCRIPT=29, OPTIC=40, AMBER=41, MIRROR=42

// A raked reflector and its stepped bezel. Assign UV in the plane of the
// lens, rather than winding the atlas in polar coordinates around the bulb.
function pod(m,center,axis,right,up,rx,ry,steps,profile,face,kind) {
  const at=(x,y,d)=>center.clone().addScaledVector(right,x*rx).addScaledVector(up,y*ry).addScaledVector(axis,d)
  const ring=(a,r,d)=>at(cos(a)*r,sin(a)*r,d)
  for(let j=1;j<profile.length;j++){
    const [r,d,col,style]=profile[j],[r0,d0]=profile[j-1]
    m.grid(steps,1,(u,t)=>ring(2*PI*u,mix(r0,r,t),mix(d0,d,t)),col,
      u=>axis.clone().multiplyScalar((r0-r)*rx).addScaledVector(right,cos(2*PI*u)*(d-d0))
        .addScaledVector(up,sin(2*PI*u)*(d-d0)),style)
  }
  const [r,d]=profile.at(-1)
  const apex=m.vertex(at(0,0,d+.009),face,kind,.5,.5)
  for(let i=0;i<steps;i++){
    const a=2*PI*i/steps
    m.vertex(ring(a,r,d),face,kind,.5+.5*cos(a),.5+.5*sin(a))
    if(i)m.tri(apex,apex+i,apex+i+1,axis)
  }
  m.tri(apex,apex+steps,apex+1,axis)
}

function fittings(m,level,dim){
  const near=level===0,far=level===2
  for(const a of signs){
    const frontEnd=a<0
    const theta=frontEnd?.602:.55
    const normal=v(0,sin(theta),a*cos(theta))
    const up=v(0,cos(theta),-a*sin(theta)),right=dx(a)
    for(const s of signs){
      const p=frontEnd?v(s*.573,.661,-1.781):v(s*.574,.562,1.774)
      const rx=frontEnd?.114:.071,ry=frontEnd?.128:.1
      const bands=near?
        [[1.365,-.158],[1.27,-.068,white,BODY],[1.18,-.043,white,BODY],[1.07,-.023,white,BODY],[1,-.012,'242328'],
         [.99,.002,chrome,STEEL],[.938,.012,chrome,STEEL],[.883,.014,chrome,STEEL],[.843,.009,'514c41',STEEL],
         [.815,.01,frontEnd?chrome:'930f13',frontEnd?STEEL:MATTE]]:
        far?[[1.22,-.24],[1,0,white,BODY]]:[[1.23,-.17],[1,-.01,white,BODY],[.84,0,chrome,STEEL]]
      if(near&&frontEnd)bands.splice(0,3,[1.11,-.068])
      pod(m,p,normal,right,up,rx,ry,near?26:far?6:9,bands,white,frontEnd?OPTIC:BRAKE)
      if(near){
        if(frontEnd){
          // The little orange direction indicators sit in chromed cowls
          // on each front wing, separate from the sloping headlamp glass.
          pod(m,v(.584*s,.857,-1.429),v(0,.16,-.987),right,v(0,.987,.16),.042,.028,12,
            [[.082,-.185],[.69,-.119,chrome,STEEL],[1,-.024,chrome,STEEL],[1,0,chrome,STEEL],
              [.893,.004,black]],'f1871c',AMBER)
          m.box(.58*s,.836,-1.385,.079,.016,.099,rubber)
        }else{
          const q=(u,t)=>p.clone().addScaledVector(right,(u-.5)*.093)
            .addScaledVector(up,.025+.032*t).addScaledVector(normal,.026)
          m.grid(4,1,q,'e37e18',normal,AMBER)
          m.rod(q(.01,0),q(.99,0),.005,silver,STEEL)
        }
      }
    }

    // Curved rolled-steel blade, with separate brackets and overriders.
    const H=frontEnd?.397:.415
    const bumper=(k,t)=>{
      const q=abs(k)
      return v(k*.733,H+t*.055,a*(1.991-.062*k*k-.13*q**10-.013*t*t))
    }
    if(far)m.box(0,H,1.968*a,1.423,.095,.051,silver,STEEL)
    else {
      m.grid(near?32:8,near?6:1,(u,t)=>bumper(2*u-1,2*t-1),chrome,
        u=>v((u-.5)*.59,0,a),STEEL)
      if(near){
        m.grid(32,1,(u,t)=>bumper(2*u-1,t*2-1).addScaledVector(dz(-a),.037),'82786b',dz(-a),STEEL)
        for(const s of signs){
          m.grid(32,1,(u,t)=>bumper(2*u-1,s).addScaledVector(dz(-a),t*.037),chrome,dy(s),STEEL)
          m.grid(6,1,(u,t)=>bumper(s,2*u-1).addScaledVector(dz(-a),t*.037),chrome,dx(s),STEEL)
          for(const x of [0,1])m.box(s*(.303+.201*x),H,1.987*a,.018,.019,.012,'7a7b80',STEEL)
          m.rod(v(s*.406,H,a*1.698),v(s*.406,H,a*1.963),.047,black,MATTE,.069)
          const yH=frontEnd?.102:.117
          const guard=(u,t,d)=>{
            const f=t*2-1, w=.025-.007*f*f
            return v(s*.409+w*(2*u-1),H+yH*f,a*(2.034-.041*f*f-d))
          }
          m.grid(3,8,(u,t)=>guard(u,t,.005*(u*2-1)**2),chrome,dz(a),STEEL)
          for(const k of [0,1])m.grid(1,8,(u,t)=>guard(k,t,.005+.058*u),chrome,dx(k*2-1),STEEL)
          for(const e of [0,1])m.grid(1,1,(u,t)=>guard(u,e,.005+t*.058),chrome,dy(2*e-1),STEEL)
          if(!frontEnd)pod(m,v(s*.214,.265,1.969),dz(1),dx(),dy(),.023,.023,14,
            [[1,-.19],[1,0,chrome,STEEL],[.81,.003,chrome,STEEL]],'0d0c0e',MATTE)
        }
      }
    }
    if(far)continue
    const plate=(u,t,d=0)=>frontEnd?v(-.513*(u-.5),.23+.114*t,-2.018-d):
      v(.508*(u-.5),.531+.101*t,1.903-.056*t+d)
    m.grid(1,1,(u,t)=>plate(u,t),white,dz(a),PLATE)
    if(!near)continue
    m.grid(1,1,(u,t)=>plate(-.021+1.042*u,-.064+1.128*t,-.005),black,dz(a))
    for(const k of [0,1]){
      m.grid(1,1,(u,t)=>plate(k-.025*u*(1-2*k),t,-u*.029),rubber,dx(a*(k*2-1)))
      m.grid(1,1,(u,t)=>plate(u,k,t*-.034),black,dy(k*2-1))
    }

    // Draw the luggage and engine lid seams directly along the pressings.
    for(const s of signs){
      const start=frontEnd?-1.897:1.89,end=frontEnd?-.744:1.461
      const edge=t=>s*mix(frontEnd?.536:.62,.874,1-(1-t)**3)
      const line=(t,k=0)=>deck(edge(t)+k,mix(start,end,t),.006)
      m.grid(1,40,(u,t)=>line(t,(u-.5)*.014),seam,v(0,1,a))
      for(const k of [0,1])m.grid(14,1,(u,t)=>deck(s*u*abs(edge(k)),mix(start,end,k)+.007*t,.005),
        seam,v(0,1,a))
      if(frontEnd){
        m.grid(1,26,(u,t)=>deck(s*(.15+.46*t+.085*sin(PI*t))+.013*u,mix(-1.844,-.754,t),.003),
          'eeeeed',dy(),BODY)
        // Twin horn grilles flank the tip of the bonnet.
        for(let j=0;j<6;j++){
          const x=s*(.271+j*.012)
          m.rod(v(x,.459,-1.896),v(x,.507,-1.867),.006,'363638')
        }
      }
    }
    if(frontEnd){
      m.grid(1,23,(u,t)=>deck((2*u-1)*.014,mix(-1.867,-.765,t),.006),chrome,dy(),STEEL)
      badge(m,deck(0,-.868,.012),dx(),v(0,-.076,-.997),.047)
      const pull=q=>deck(0,mix(-1.894,-1.843,q),.007+.03*sin(PI*q))
      for(let i=0;i<6;i++)m.rod(pull(i/6),pull((i+1)/6),.017,chrome,STEEL)
      // Two thin wipers lie on the front pane and follow its curvature.
      for(const s of signs){
        const root=screen(-1,s*.51,.047,.018)
        const wipe=(k)=>screen(-1,s*.35+.365*k,.145-.042*k,.028)
        m.rod(root,wipe(0),.01,rubber)
        m.grid(7,1,(u,t)=>wipe(u*2-1).addScaledVector(dy(),.01*t),rubber,dz(-1))
      }
    }else{
      // Period engine cooling louvers and the bonnet-style plate light.
      for(let i=0;i<36;i++){
        const x=(i-17.5)*.041
        m.grid(1,4,(u,t)=>deck(x+.021*u,1.329+.109*t,.005),'202427',v(0,1,1))
      }
      pod(m,v(0,.667,1.843),v(0,.473,.881),dx(),v(0,.881,-.473),.108,.046,16,
        [[.53,-.093],[1,-.024,white,BODY],[.966,0,white,BODY],[.64,.017,white,BODY]],'eae9e7',BODY)
      m.grid(9,2,(u,t)=>deck((u-.5)*.584,mix(1.606,1.551,t),.009),white,v(0,.79,.613),SCRIPT)
      m.rod(v(0,.474,1.913),v(0,.537,1.918),.021,chrome,STEEL)
    }
  }
  if(!near)return
  for(const s of signs){
    // Coachline, door gaps, striker and handle.
    m.grid(28,1,(u,t)=>flank(s,.89+t*.013,mix(-.778,.877,u),.005),chrome,dx(s),STEEL)
    for(const z of [-.698,.328]){
      const base=(u,t)=>flank(s,mix(.261,.95,t),z+u*.005,.005)
      m.grid(1,16,base,seam,dx(s))
      m.grid(1,10,(u,t)=>upper(s,(z<0?endZ(-1,t)+.012:z)+.005*u,t,.005),seam,dx(s))
    }
    m.grid(8,1,(u,t)=>flank(s,.264+.005*t,mix(-.696,.33,u),.004),seam,dx(s))
    for(const h of [.338,.811])m.box(s*.653,h,-.69,.03,.055,.029,silver,STEEL)
    const c=flank(s,.839,.203,.026)
    m.box(c.x,c.y-.009,c.z,.009,.035,.111,'292927')
    m.rod(c.clone().addScaledVector(dz(),-.067),c.clone().addScaledVector(dz(),.067),.018,chrome,STEEL)
    for(const t of signs)m.rod(c.clone().addScaledVector(dz(),.055*t),
      c.clone().addScaledVector(dz(),.055*t).addScaledVector(dx(-s),.029),.017,chrome,STEEL)
    const mirror=v(.774*s,1.033,-.578)
    m.rod(flank(s,.914,-.62),mirror,.018,chrome,STEEL)
    pod(m,mirror,v(s*.253,0,.967),v(.967,0,-s*.253),dy(),.074,.067,21,
      [[0,-.041],[.65,-.035,chrome,STEEL],[.977,-.016,chrome,STEEL],[1,0,chrome,STEEL],
        [.944,.007,chrome,STEEL],[.901,.003,black]],'a0b5c5',MIRROR)
  }
}
