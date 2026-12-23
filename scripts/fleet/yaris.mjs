// European XP130 five-door, 2017. Longitudinal hard points from the
// Toyota Europe 2017 Yaris technical sheet, body sections drawn in metres.
import {Model,wheel,v,dx,dy,dz,PI,abs,sin,cos,max,min,mix,sat,curve,signs,
  white,black,rubber,shade,MATTE,BODY,STEEL,BRAKE,PLATE,
  DRL,WINDSCREEN,REAR_GLASS,DOOR_GLASS,QUARTER_GLASS} from './kit.mjs'

const YARIS=26,PROJECTOR=40,TURN=41,MIRROR=42
const ink='161922',chrome='d9dbdd',dark='252833',lip='41454d'
const at=(z,a,b)=>sat((z-a)/(b-a))
const profile=points=>z=>curve(z,points)
const edgeHeight=profile([[-1.745,.798],[-1.54,.841],[-1.28,.873],[-.965,.879],[-.63,.876],[.09,.899],[.72,.935],[1.27,.991],[1.52,1.028],[1.748,1.034]])
const nose=profile([[.143,.075],[.225,.029],[.34,.009],[.448,.005],[.557,.014],[.664,.027],[.72,.046],[.85,.091]])
const tail=profile([[.151,.121],[.227,.06],[.362,.008],[.45,.007],[.516,.033],[.586,.084],[.81,.084],[.92,.094],[1.05,.142]])

export function yaris(level,dim){
  const m=new Model(),near=level===0,far=level===2
  const L=dim.length/2,W=dim.width/2,R=dim.radius,H=dim.height
  const front=-L+.81,rear=L-.625,zf=-1.745,zr=1.748,base=.148
  const A=-.966,C=zr,roofA=-.13,roofC=1.348
  const nx=near?32:far?6:10
  const path=(n,point,width,color=ink,kind=MATTE)=>{
    let a=point(0)
    for(let i=1;i<=n;i++){
      const b=point(i/n)
      m.rod(a,b,width,color,kind)
      a=b
    }
  }
  // A taut shoulder flows down into the door crease, rolling under at
  // the sill. Wheel lips and the lower character line share this surface.
  function width(z,y){
    const arc=Math.min(abs(z-front),abs(z-rear))
    const high=edgeHeight(z),side=at(y,.19,high)
    const swell=.019*sat(1-arc/.608)**2
    const breakLine=.012*Math.exp(-(((high-y-.099)/.055)**2))
    const waist=.026*Math.exp(-(((y-.348-.13*at(z,-.7,1.07))/.129)**2))
    const indent=.057*(1-at(y,base,.43))**2
    const ends=.057*at(z,-1.44,zf)**2+.047*at(z,1.48,zr)**2
    return W-.022+swell+breakLine-waist-indent-ends-.041*side**5
  }
  const side=(s,z,y,d=0)=>v(s*(width(z,y)+d),y,z)
  const roofWidth=u=>.627+.022*sin(PI*u)-.017*u
  const roofY=u=>H-.039-.105*(1-u)**3-.053*u**4
  const edge=(s,t)=>s<0?mix(A,roofA,t)-.065*sin(PI*t):mix(C,roofC,t)+.052*sin(PI*t)
  function upper(s,u,t,d=0){
    const foot=mix(A,C,u),h=edgeHeight(foot)
    return v(s*(mix(width(foot,h),roofWidth(u),t)+.022*sin(PI*t)+d),
      mix(h,roofY(u),t)+.013*sin(PI*t),mix(edge(-1,t),edge(1,t),u))
  }
  const post=(s,z,t,d=0)=>upper(s,at(z,edge(-1,t),edge(1,t)),t,d)
  function screen(s,x,t,d=0){
    const p=upper(1,s<0?0:1,t),f=1-x*x
    return v(x*p.x,p.y+f*mix(.032,.039,t)+d*.58,p.z+s*(f*(s<0?.102:.061)+d))
  }
  function roof(x,t,d=0){
    const f=1-x*x
    return v(roofWidth(t)*x,roofY(t)+.039*f+d,mix(roofA,roofC,t)+f*mix(-.102,.061,t))
  }
  m.grid(nx,near?15:far?2:4,(u,t)=>roof(2*u-1,t),white,dy(),BODY)
  for(const s of signs){
    const normal=v(0,.63,s)
    m.grid(nx,near?8:far?1:2,(u,t)=>screen(s,2*u-1,t),white,normal,BODY)
    if(!far)m.grid(nx,near?8:2,(u,t)=>screen(s,(2*u-1)*(.974-.026*t**5),mix(.019,.955,t),.009),black,normal)
    m.grid(nx,near?8:far?1:2,(u,t)=>screen(s,s*(2*u-1)*(.942-.035*t**5),mix(.072,.91,t),far?.026:.014),
      (u,t)=>shade(white,.85+.15*t),normal,s<0?WINDSCREEN:REAR_GLASS)
    if(near){
      for(const w of s<0?[-.45,.38]:[.05]){
        const bend=w+(s<0?.128:.197)
        m.rod(screen(s,w,.052,.016),screen(s,bend,.135,.024),.013,black)
        path(5,t=>screen(s,bend+(t-.5)*.68,.135+.036*t,.027),.012,rubber)
      }
      path(12,t=>roof(s*.867,t,.004),.014,dark)
    }
    // Body-coloured pressings around both side glasses. Z-based door cuts
    // keep the B pillars near-vertical despite the swept windscreen.
    m.grid(near?16:far?3:6,near?9:far?1:3,(u,t)=>upper(s,u,t),white,dx(s),BODY)
    const pillar=t=>.337+.028*t
    const glassA=t=>edge(-1,t)+.096+.038*t**4
    const glassC=t=>1.41-.211*t-.041*t**4
    if(!far)m.grid(near?13:5,near?5:2,(u,t)=>{
      const f=.011+.914*t
      return post(s,mix(glassA(f)-.037,glassC(f)+.041,u),f,.011)
    },ink,dx(s))
    for(const back of [false,true]){
      m.grid(near?9:far?1:3,near?6:far?1:2,(u,t)=>{
        const f=.042+.836*t+.069*back*(1-t)*u*(1-u)
        const a=back?pillar(f)+.062:glassA(f)
        const b=back?glassC(f):pillar(f)-.065
        const z=mix(a,b,s>0?1-u:u)
        return post(s,z,f,.018)
      },white,dx(s),back?QUARTER_GLASS:DOOR_GLASS)
    }
    if(near){
      path(9,t=>post(s,pillar(t),t,.021),.008,'343537')
      path(12,u=>post(s,mix(glassA(.019),glassC(.019),u),.019,.019),.014,'575b5b',STEEL)
      // Short forward fixed light at the base of the A pillar.
      path(5,t=>post(s,-.591+.026*t,.039+.291*t,.024),.023,dark)
      m.quad(post(s,-.86,.039,.024),post(s,-.615,.036,.024),post(s,-.617,.137,.024),
        post(s,-.748,.15,.025),ink,dx(s))
    }
  }
  // Rear wiper spoiler, stop strip, high roof aerial.
  if(!far){
    const lipPoint=(x,d,top)=>{
      const a=screen(1,x,.982)
      return v(a.x,a.y+.019+top*.025-.041*d*d,a.z+.144*d-.037*x*x*d)
    }
    const n=near?20:6
    m.grid(n,near?4:1,(u,t)=>lipPoint(u*2-1,t,1),white,dy(),BODY)
    m.grid(n,1,(u,t)=>lipPoint(u*2-1,1,t),white,dz(),BODY)
    m.grid(n,1,(u,t)=>lipPoint(u*2-1,t,0),ink,dy(-1))
    m.grid(near?6:2,1,(u,t)=>lipPoint((u*2-1)*.26,1.014,t),white,dz(),BRAKE)
    if(near){
      for(const s of signs)m.quad(lipPoint(s,0,0),lipPoint(s,1,0),lipPoint(s,1,1),lipPoint(s,0,1),white,dx(s),BODY)
      m.box(0,1.474,1.121,.05,.032,.078,ink)
      m.rod(v(0,1.48,1.13),v(0,1.58,1.256),.009,rubber)
    }
  }

  // Each opening is cut from the painted panels. Fill the depth with a
  // curved wheelhouse so the front and rear tyres can move independently.
  const opening=(z,n)=>{
    const list=[[z-R-.052,base]]
    for(let i=0;i<=n;i++){
      const a=i*PI/n
      list.push([z-(R+.04)*cos(a),R+(R+.044)*sin(a)])
    }
    list.push([z+R+.052,base])
    return list
  }
  const slices=(a,b,n)=>Array.from({length:n},(_,i)=>[mix(a,b,i/n),base])
  const cut=near?21:far?4:6
  const archA=opening(front,cut),archB=opening(rear,cut)
  const sections=[...slices(zf,archA[0][0],near?5:1),...archA,
    ...slices(archA.at(-1)[0],archB[0][0],near?16:far?1:4).slice(1),...archB,
    ...slices(archB.at(-1)[0],zr,near?2:1).slice(1),[zr,base]]
  for(const s of signs){
    m.grid(sections.length-1,near?13:far?2:4,(u,t,i)=>{
      const [z,bottom]=sections[i]
      const y=mix(bottom,edgeHeight(z),t)
      return side(s,z,y)
    },(u,t)=>shade(white,.86+.14*sat(t*3)),dx(s),BODY)
    for(const [axle,list] of [[front,archA],[rear,archB]]){
      wheel(m,level,s,axle,W-.008,R,11)
      if(far)continue
      if(!near){
        m.pivot=[R,axle]
        const p=(a,r)=>v(s*(W-.012),R+cos(a)*r,axle+sin(a)*r)
        for(let j=0;j<5;j++){
          const a=j*2*PI/5
          m.quad(p(a-.44,.043),p(a+.44,.043),p(a+.177,.19),p(a-.138,.19),'a6a7a3',dx(s),STEEL)
        }
        m.pivot=null
      }
      const wheelEdge=(i,drop,offset=0)=>{
        const [z,y]=list[i],f=1+drop/(R+.04)
        return side(s,axle+(z-axle)*f,y<R?y:R+(y-R)*f,offset)
      }
      m.grid(list.length-1,1,(u,t,i)=>wheelEdge(i,0,-t*.174),rubber,
        u=>v(s*.27,-sin(u*PI),cos(u*PI)))
      m.grid(list.length-1,1,(u,t,i)=>wheelEdge(i,0,-.163).lerp(v(s*.60,R,axle),t),black,dx(s))
      if(near){
        m.grid(list.length-1,2,(u,t,i)=>wheelEdge(i,t*.038,.002+.008*(1-t)),white,dx(s),BODY)
        // Distinct machined hub, five recessed lug nuts and a second rim step.
        m.pivot=[R,axle]
        const spoke=(a,r,d)=>v(s*(W-.018+d),R+cos(a)*r,axle+sin(a)*r)
        m.grid(30,1,(u,t)=>spoke(u*2*PI,.192+.016*t,.012-t*.003),'dfdfdd',dx(s),STEEL)
        m.grid(20,1,(u,t)=>spoke(u*2*PI,.029*t,.013),lip,dx(s),STEEL)
        m.grid(20,1,(u,t)=>spoke(u*2*PI,.024+.004*t,.014),chrome,dx(s),STEEL)
        for(let i=0;i<5;i++){
          const a=(i+.5)*PI*.4
          m.grid(5,1,(u,t)=>{
            const p=spoke(a,.041,.013)
            return p.add(v(0,cos(u*2*PI)*t*.006,sin(u*2*PI)*t*.006))
          },lip,dx(s),STEEL)
        }
        m.pivot=null
      }
    }
    if(!far){
      const skirt=(z,y,d=0)=>side(s,z,y,d)
      m.grid(near?12:4,1,(u,t)=>skirt(mix(-.801,.983,u),.147+.046*t,.009+.006*t),'dbdee1',dx(s),BODY)
      m.grid(near?12:3,1,(u,t)=>skirt(mix(-.775,.962,u),.138+.009*t,.008),black,dx(s))
    }
    if(near){
      // Door shuts rise above the rear wheel in a double curve. Draping
      // onto the actual flare keeps handles and cutlines attached.
      const marks=[
        [[.177,-.754],[.393,-.754],[.58,-.744],[.713,-.741],[.877,-.873]],
        [[.178,.29],[.39,.318],[.724,.327],[.907,.338]],
        [[.179,.928],[.348,.968],[.513,1.019],[.625,1.121],[.693,1.254],[.708,1.335],[.734,1.374],[.872,1.405],[1.006,1.425]]
      ]
      for(const mark of marks){
        path(21,t=>{
          const y=mix(mark[0][0],mark.at(-1)[0],t)
          return side(s,curve(y,mark),y,.0043)
        },.006,'39373a')
      }
      for(const z of [.141,1.179]){
        const h=edgeHeight(z)-.09
        const hand=(u,t,d=0)=>{
          const q=2*u-1
          return side(s,z+.077*q,h+.007*q+.027*(t-.5)*(1-q**6),d)
        }
        m.grid(8,2,(u,t)=>hand(u,t,.007),dark,dx(s))
        m.grid(9,4,(u,t)=>hand(u,t,.012+.015*sin(PI*t)*sin(PI*u)),white,dx(s),BODY)
        path(4,t=>hand(.788,t,.022),.004,'454441')
      }
      if(s===-1)path(21,t=>{
        const a=2*PI*t
        return side(s,1.502+.072*cos(a),.806+.071*sin(a),.004)
      },.005,dark)
    }
    if(!far){
      // Folding mirrors with painted caps, underside, glass and turn strip.
      const neck=post(s,-.585,.119,.007)
      m.rod(neck,v(s*.889,.971,-.552),.047,black,MATTE,.043)
      const pod=(a,t,off=0)=>v(s*(.903+.103*cos(a)*sin(t)),1.004+.068*sin(a)*sin(t),
        -.562+.096*cos(t)+off)
      const segments=near?16:6
      for(const q of signs){
        m.grid(segments,near?5:1,(u,t)=>pod(u*q*PI,mix(.98,PI,t)),q>0?white:ink,
          (u,t)=>v(s*cos(u*q*PI),sin(u*q*PI),cos(mix(.98,PI,t))),q>0?BODY:MATTE)
      }
      m.grid(segments,1,(u,t)=>pod(u*2*PI,.98,.004).lerp(v(s*.903,1.004,-.506),t),'94a6af',dz(),MIRROR)
      if(near)path(6,t=>pod(.06,mix(1.48,2.379,t),-.003),.009,'d7d3b8',TURN)
    }
  }
  m.quad(v(-.63,.152,zf),v(-.63,.152,zr),v(.63,.152,zr),v(.63,.152,zf),black,dy(-1))

  // Narrow end caps are continuous with both wings and crowned decks.
  // Normalised width q runs from -1 to +1, independent of the taper.
  function face(s,q,y,d=0){
    const z=s<0?zf:zr,offset=s<0?nose(y):tail(y)
    // Rotate the displacement into the wing at each corner rather than
    // leaving a separate layer of trim suspended ahead of the bumper.
    const corner=abs(q)**5,depth=d*(near?.384:far?.58:.67)
    return v(q*(width(z,y)+corner*depth),y,s*(mix(L-offset,abs(z),abs(q)**3.28)+depth*(1-corner)))
  }
  function lid(s,q,t){
    const z=s<0?zf:zr,tip=face(s,q,edgeHeight(z))
    const p=tip.lerp(screen(s,q,0),t)
    const h=mix(z,s<0?A:C,t)
    p.x=q*width(h,edgeHeight(h))
    const ridge=Math.exp(-(((abs(q)-.7-.095*t)/.063)**2))
    p.y+=(s<0?.032+.018*ridge:.004)*(1-q*q)*sin(PI*t)
    return p
  }
  const inset=near?.009:far?.055:.026
  const patch=(s,cols,rows,q,y,d,col,kind=MATTE)=>{
    m.grid(cols,rows,(u,t)=>face(s,q(u,t),y(u,t),inset+d),col,dz(s),kind)
  }
  const panel=(s,x0,x1,y0,y1,d,col,kind=MATTE,n=near?8:2)=>{
    patch(s,n,1,(u,t)=>mix(x0,x1,s>0?u:1-u),(u,t)=>mix(y0,y1,t),d,col,kind)
  }
  function badge(s,y){
    if(far)return
    const point=(x,h,d)=>face(s,x,y+h,inset+d)
    const w=s===1?.083:.106,h=s===1?.041:.054
    m.grid(near?24:8,1,(u,t)=>point(w*t*cos(2*PI*u),h*t*sin(2*PI*u),.036),ink,dz(s))
    for(const [rx,ry,dy] of near?[[1,1,0],[.278,.847,-.019],[.785,.407,.387]]:[[1,1,0]]){
      m.grid(near?24:8,1,(u,t)=>{
        const a=u*2*PI
        return point((rx*w-.009*t)*cos(a),dy*h+(ry*h-.006*t)*sin(a),.038+.002*t)
      },chrome,dz(s),STEEL)
    }
  }
  for(const s of signs){
    const high=edgeHeight(s<0?zf:zr)
    const cuts=s<0?[base,.185,.225,.286,.34,.448,.557,.595,.664,.72,.761,high]:
      [base,.227,.31,.362,.45,.516,.586,.71,.81,.92,.97,high]
    m.grid(nx,near?cuts.length-1:far?2:4,(u,t,i,j)=>face(s,u*2-1,near?cuts[j]:mix(base,high,t)),white,dz(s),BODY)
    m.grid(nx,near?10:far?1:2,(u,t)=>lid(s,u*2-1,t),white,dy(),BODY)
    if(near&&s<0){
      path(25,t=>lid(-1,mix(-.958,.958,t),.027),.005,'353439')
      for(const b of signs)path(10,t=>lid(-1,b*mix(.958,.989,t),mix(.027,.993,t)),.005,'313033')
    }
  }
  // The lower intake is pinched in beneath the central Toyota ellipse.
  // Black bars pick up light only along the rounded edge of each louvre.
  const grille=(t)=>.721-.347*t*t-.089*(1-t)**9
  patch(-1,near?20:far?4:7,near?9:far?1:2,(u,t)=>(u*2-1)*grille(t),(u,t)=>.212+.361*t,inset*.31,ink)
  if(!far){
    for(let k=0;k<(near?10:5);k++){
      const f=(k+.52)/(near?10:5)
      const w=grille(f)-.035,y=.214+.348*f
      panel(-1,-w,w,y,y+.009,.016,'434547',STEEL,near?14:4)
    }
    if(near){
      for(const a of signs){
        path(12,t=>face(-1,a*grille(t),.212+.361*t,.018),.017,lip,STEEL)
        path(8,t=>face(-1,a*mix(.006,.636,t),.202+.006*t,.02),.016,dark)
      }
      for(let j=-5;j<=5;j++){
        const h=abs(j)===5?.407:.545
        path(5,t=>face(-1,j*.116,mix(.222,h,t),.022),.009,'252729')
      }
    }
  }
  patch(-1,near?20:far?3:6,1,(u,t)=>mix(-.376,.376,u),
    (u,t)=>mix(.611,.704,t)+mix(.031,.011,t)*abs(2*u-1),.009,ink)
  if(near)for(const a of signs){
    path(11,t=>face(-1,a*(.11+.25*t),.641+.051*t,.027),.009,chrome,STEEL)
  }
  badge(-1,.677)
  // Face-specific optics with forked DRLs, circular projectors and a
  // separate amber signal at the outer corner of each lamp housing.
  function lamp(s,a,u,t,d){
    const x=s<0?.349+.651*u:.286+.714*u
    const low=s<0?.656-.057*sin(PI*u)+.036*u**4:.913-.079*sin(PI*u)-.039*u
    const high=s<0?.72+.064*u+.015*sin(PI*u):.956+.067*u
    return face(s,a*x,mix(low,high,t),inset+d)
  }
  const disc=(s,a,y,rx,ry,d,color,kind)=>{
    // A gridded lens with a circular silhouette keeps UV0 available to the
    // projector texture, unlike a polar disc which pinches the reflector.
    const n=near?7:2
    m.grid(n,n,(u,t)=>{
      const x=2*u-1,z=2*t-1
      return face(s,a+s*rx*x*Math.sqrt(1-z*z*.5),y+ry*z*Math.sqrt(1-x*x*.5),inset+d)
    },color,dz(s),kind)
  }
  for(const a of signs){
    const n=near?15:far?2:4
    for(const s of signs){
      const l=(u,t,d)=>lamp(s,a,u,t,d)
      if(!far)m.grid(n,2,(u,t)=>l(u,mix(-.074,1.072,t),.011),s<0?black:'3a0b14',dz(s))
      if(s<0){
        m.grid(n,1,(u,t)=>l(u,t,.017),'515862',dz(-1),STEEL)
        if(!far){
          disc(-1,a*.617,.688,.109,.064,.024,ink,MATTE)
          disc(-1,a*.617,.688,.085,.053,.029,white,PROJECTOR)
          m.grid(n,1,(u,t)=>l(u,.778+.113*t,.036),'ebf3ff',dz(-1),DRL)
          m.grid(near?8:2,1,(u,t)=>l(.736+.194*u,.225+.157*u+(.412-.177*u)*t,.045),
            (u,t,i)=>i%2?'858686':'c8c3bd',dz(-1),TURN)
          if(near){
            m.grid(11,1,(u,t)=>l(.064+.571*u,.13+.081*t+.371*(1-u)**5,.037),
              'ecf3ff',dz(-1),DRL)
            // Painted cheeks arch down around recessed fog lights.
            patch(-1,10,6,(u,t)=>a*(.736+.179*u+.056*(1-t)**2-.013*sin(t*PI)),
              (u,t)=>.244+.245*t-.044*u-(1-t)*.022*sin(PI*u),.019,ink)
            disc(-1,a*.833,.319,.082,.056,.027,lip,STEEL)
            disc(-1,a*.833,.319,.069,.046,.034,'0d1216',MATTE)
            disc(-1,a*.833,.319,.055,.04,.041,'c4cfda',STEEL)
            path(9,t=>face(-1,a*(.717+.049*(1-t)**2),.25+.219*t,.045),.012,'8f939a',STEEL)
          }
        }else m.grid(1,1,(u,t)=>l(.17+.487*u,.214+.591*t,.034),white,dz(-1),PROJECTOR)
      }else{
        m.grid(n,2,(u,t)=>l(a<0?1-u:u,t,.021),'cb111b',dz(),BRAKE)
        if(!far){
          m.grid(n,1,(u,t)=>l(.201+.72*u,.379-.071*sin(PI*u)+(.129+.148*sin(PI*u))*t,.031),'dfd8d1',dz(),TURN)
          m.grid(n,1,(u,t)=>l(.045+.9*u,.706+.157*t,.037),'f53434',dz(),BRAKE)
          if(near)path(3,t=>l(.445,t,.047),.006,'500b13')
        }
      }
    }
    if(near){
      // The back lamps wrap around the corner, over the rear wheel arch.
      m.grid(9,2,(u,t)=>side(a,zr-.238*u,mix(.875+.106*u,1.023-.042*u,t),.011-.007*u),
        'bb1117',dx(a),BRAKE)
      const corner=(u,t,d)=>side(a,zf+.248*u,mix(.692+.119*u,.784+.027*u,t),d-.005*u)
      m.grid(8,2,(u,t)=>corner(u,t,.01),black,dx(a))
      m.grid(7,1,(u,t)=>corner(u*.9,.23+.54*t,.015),'afb2ae',dx(a),TURN)
      m.grid(7,1,(u,t)=>corner(u*.81,.78+.106*t,.016),'e0e6ed',dx(a),DRL)
    }
    if(!far)panel(1,a*.695,a*.928,.338,.38,.009,'9e1b24')
  }
  // The hatch step, licence recess and upper and lower edges of the valance.
  if(!far){
    panel(1,-.782,.782,.488,.503,.007,lip)
    panel(1,-.697,.697,.188,.275,.014,'303135')
    for(const a of signs)if(near){
      path(10,t=>face(1,a*(.678+.102*t),.49+.348*t,.017),.006,'352c31')
      path(10,t=>face(1,a*mix(.14,.78,t),.729+.063*t,.014),.012,'e5e6e8',BODY)
    }
    if(near){
      panel(1,-.646,-.434,.694,.733,.023,white,YARIS)
      m.box(0,.738,L-.08,.184,.018,.021,ink)
      const exhaust=(u,r,d)=>v(.43+.042*r*cos(2*PI*u),.184+.031*r*sin(2*PI*u),L-.089+d)
      m.grid(18,1,(u,t)=>exhaust(u,1,-.102*(1-t)),dark,u=>v(cos(u*2*PI),sin(u*2*PI),0),STEEL)
      m.grid(18,1,(u,t)=>exhaust(u,1-.18*t,0),chrome,dz(),STEEL)
      m.grid(18,1,(u,t)=>exhaust(u,.82*t,0),black,dz())
    }
  }
  badge(1,.877)
  for(const s of signs){
    const y=s<0?.442:.636,z=s<0?-L-.019:L-.052
    if(!far)m.box(0,y,z-s*.024,.546,.127,.044,black)
    const p=(x,h)=>v(s*x,y+h,z)
    m.quad(p(-.26,-.054),p(.26,-.054),p(.26,.054),p(-.26,.054),white,dz(s),PLATE)
  }
  return m
}
