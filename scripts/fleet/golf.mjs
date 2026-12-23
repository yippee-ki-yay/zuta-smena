// Early 1989 Golf II GTI, five-door, before the big bumper facelift.
// Original mesh. Dimensions and the five-rib, red-framed twin grille:
// https://www.volkswagen-newsroom.com/en/vehicle-data-golf-2-gti-profile-19503
// https://www.volkswagen-classic-parts.com/en_global/magazine/golf-mk2-gti.html
import {
  Model,PI,mix,sat,v,dx,dy,dz,signs,white,black,rubber,silver,shade,curve,
  MATTE,BODY,GLASS,STEEL,BRAKE,PLATE,WINDSCREEN,REAR_GLASS,DOOR_GLASS,QUARTER_GLASS
} from './kit.mjs'
import {panel,front,back,sidePanel,topPanel,hull} from './coach.mjs'

const {sin,cos,min,max,abs,sqrt}=Math
const GOLF=34,GTI=35,LAMP=40,TURN=41,MIRROR=42,DRIVING_LAMP=43
const bright='e0e4e1',alloy='a8acb1',charcoal='2b2c30',seal='17191e',crimson='c31e21',deep='0a0b0f'
const tau=2*PI

// The five lines of the VW monogram share raised bevels inside the hoop.
function monogram(m,p,x,y,z,r,n){
  p.disc(x,y,z,r,n,deep)
  if(n<11)return
  p.lathe(x,y,[[r,z],[.964*r,z+.039*r],[.825*r,z+.043*r]],n,bright,STEEL)
  for(const s of signs){
    const point=(u,t)=>p.at(x+s*r*u,y+r*t,z+r*.066)
    m.quad(point(.432,.736),point(.271,.808),point(-.024,.167),point(.08,.012),bright,dz(p.at(0,0).z),STEEL)
    m.quad(point(.797,.279),point(.698,.532),point(.304,-.503),point(.374,-.773),bright,dz(p.at(0,0).z),STEEL)
    m.quad(point(.018,-.035),point(-.003,-.306),point(.227,-.821),point(.368,-.766),bright,dz(p.at(0,0).z),STEEL)
  }
}

function rim(m,level,s,z,x,r){
  const near=!level,far=level===2
  const center=x+.092
  const plane=panel(m,v(s*center,r,z),dz(-s),dy(),dx(s))
  const {lathe,at,disc}=plane
  const count=near?28:far?8:12
  const pt=(a,r,h)=>at(cos(a)*r,sin(a)*r,h)
  if(near){
    // Stationary caliper, rotating disc and hub.
    plane.face(-.118,.008,-.029,.047,.113,.021,'773829',MATTE)
  }
  if(!far)m.pivot=[r,z]
  if(far){
    lathe(0,0,[[r,-.172],[r,-.024],[.189,0]],count,'1a1b1c')
    disc(0,0,.002,.188,count,'969999',STEEL)
    return
  }
  if(!near){
    lathe(0,0,[[r,-.174],[r,-.018],[.193,.002]],count,'1d1f24')
    lathe(0,0,[[.196,.001],[.158,.003]],count,'b8bcbc',STEEL)
    disc(0,0,-.001,.164,count,'606266',STEEL)
    for(let i=0;i<9;i++){
      const a=i*tau/9
      m.quad(pt(a-.18,.04,.003),pt(a+.18,.04,.003),pt(a+.12,.164,.004),pt(a-.113,.164,.004),silver,dx(s),STEEL)
    }
    m.pivot=null
    return
  }
  lathe(0,0,[[.208,-.184],[.262,-.173],[r,-.147],[r,-.044],[r-.013,-.013],
    [.252,.002],[.219,.005],[.193,-.003]],count,'252629')
  for(const d of [-.124,-.091,-.062])lathe(0,0,[[r+.001,d],[r+.001,d+.007]],count,deep)
  for(const radius of [.26,.225,.211])lathe(0,0,[[radius,.006],[radius-.003,.006]],count,'373839')
  for(let i=0;i<32;i++){
    const a=tau*i/32
    m.quad(pt(a,r+.001,-.148),pt(a+.044,r+.001,-.146),pt(a+.101,r+.001,-.046),pt(a+.062,r+.001,-.044),
      deep,v(0,sin(a),-s*cos(a)))
  }
  lathe(0,0,[[.197,-.004],[.193,.009],[.181,.01],[.171,-.005],[.165,-.012]],count,bright,STEEL)
  lathe(0,0,[[.166,-.012],[.162,-.034],[.159,-.061]],count,'52565a',STEEL)
  disc(0,0,-.066,.168,count,deep)
  disc(0,0,-.049,.143,count,'747779',STEEL)
  for(let j=0;j<15;j++){
    const angle=tau*j/15
    // Interlaced open cross-spokes and exposed perimeter fixings.
    for(const hand of signs){
      const a=angle+hand*.11,b=angle+hand*.386
      const dep=hand===1?.001:-.003
      const A=pt(a-.134,.051,.013+dep),B=pt(a+.131,.051,.013+dep)
      const C=pt(b+.033,.173,dep-.006),D=pt(b-.034,.173,dep-.006)
      m.quad(A,B,C,D,'c1c2bf',dx(s),STEEL)
      m.quad(A,D,pt(b-.034,.173,-.017),pt(a-.134,.052,-.01),'6b6c6f',v(s,sin(a),-s*cos(a)),STEEL)
      m.quad(A,pt(a-.06,.051,.014+dep),pt(b-.012,.174,dep-.005),D,'ebeced',dx(s),STEEL)
    }
    disc(.182*cos(angle),.182*sin(angle),.011,.004,5,'5f6264',STEEL)
  }
  lathe(0,0,[[.074,-.002],[.068,.010],[.059,.014],[.030,.011]],16,'bebfbb',STEEL)
  for(let i=0;i<4;i++)disc(.044*cos(i*PI/2),.044*sin(i*PI/2),.015,.008,8,charcoal,STEEL)
  disc(0,0,.014,.03,12,deep)
  for(const k of signs){
    m.quad(at(k*.012,.02,.016),at(k*.006,.022,.016),at(0,.002,.016),at(k*.004,.001,.016),bright,dx(s),STEEL)
    m.quad(at(k*.021,.009,.016),at(k*.017,.015,.016),at(k*.006,-.02,.016),at(k*.014,-.018,.016),bright,dx(s),STEEL)
    m.quad(at(0,0,.016),at(0,-.009,.016),at(k*.005,-.02,.016),at(k*.013,-.018,.016),bright,dx(s),STEEL)
  }
  m.pivot=null
}

// The belt line rises toward the hatch. Wheel opening vertices are shared
// by the lower body and arch trims, leaving real space above each tyre.
const noseZ=-1.813,tailZ=1.787
const sill=.186,frontFoot=-.817,rearFoot=1.835,frontHeader=-.215,rearHeader=1.482
const belt=z=>curve(z,[[noseZ,.756],[frontFoot,.837],[.28,.851],[rearFoot,.879]])
const flankWidth=(y,z)=>{
  const end=sat(max((-.985-z)/.89,(z-1.06)/.786))
  return .803-.033*end**2-.047*sat((.43-y)/.239)**2-.033*sat((y-belt(z)+.091)/.091)**2
}
const flank=(s,y,z,d=0)=>v(s*(flankWidth(y,z)+d),y,z)
const archRadius=.341
function arch(m,level,s,axle,r){
  const near=!level,far=level===2,n=near?17:far?5:8
  const sample=(u,d)=>{
    const rad=archRadius+d
    return [axle-rad*cos(PI*u),r+rad*sin(PI*u)]
  }
  const row=[[axle-archRadius,sill]]
  for(let i=0;i<=n;i++)row.push(sample(i/n,0))
  row.push([axle+archRadius,sill])
  if(!far){
    m.grid(n+2,1,(u,t,i)=>{
      const [z,y]=row[i]
      return v(s*mix(.567,.812,t),y,z)
    },deep,(u)=>v(0,-sin(u*PI),cos(u*PI)))
    m.grid(n,1,(u,t,_i)=>{
      const [z,y]=sample(u,0)
      return v(.567*s,mix(sill,y,t),z)
    },black,dx(s))
  }
  const profile=near?[[.798,-.01],[.829,-.006],[.832,.016],[.824,.046],[.793,.053]]:
    far?[[.824,.002],[.794,.049]]:[[.83,0],[.826,.039],[.795,.05]]
  m.grid(n+2,profile.length-1,(_u,_t,i,j)=>{
    const [x,d]=profile[j],u=sat((i-1)/n)
    const [z,y]=sample(u,d)
    return v(s*(x-(i===0||i===n+2?.024:0)),i===0||i===n+2?sill:y,z)
  },'252529',(u,_t,_i,j)=>{
    const e=profile[j-1][0]-profile[j][0]
    return v(s*.034,e*sin(PI*u),-e*cos(PI*u))
  })
  if(near){
    m.grid(n,1,(u,t)=>{
      const [z,y]=sample(u,t*.006+.036)
      return v(.83*s,y,z)
    },'37383a',dx(s))
    m.box(s*.727,.195,axle+.362,.157,.15,.022,black)
  }
  return row
}

function body(m,level,axles,r){
  const near=!level,far=level===2
  for(const s of signs){
    const rows=[[noseZ,sill]]
    for(let k=0;k<2;k++){
      const axle=axles[k]
      rows.push(...arch(m,level,s,axle,r))
      rim(m,level,s,axle,k?.711:.7135,r)
      if(!k)for(const z of [-.817,-.092,.244,.731])rows.push([z,sill])
    }
    rows.push([tailZ,sill])
    const bands=near?[0,.102,.266,.494,.599,.884,.941,1]:far?[0,1]:[0,.48,.911,1]
    m.grid(rows.length-1,bands.length-1,(_u,_t,i,j)=>{
      const [z,start]=rows[i]
      const y=max(start,mix(sill,belt(z),bands[j]))
      return flank(s,y,z,near&&j===5?.004:0)
    },(_u,t)=>shade(white,.72+.28*sat(t*1.6)),dx(s),BODY)
    for(const k of signs){
      const z=k<0?noseZ:tailZ
      m.grid(near?5:1,bands.length-1,(u,_t,_i,j)=>{
        const y=mix(sill,belt(z),bands[j])
        const p=flank(s,y,z)
        p.x-=s*(1-cos(PI*u*.5))*.086
        p.z+=k*.085*sin(PI*u*.5)
        return p
      },white,u=>v(cos(PI*u*.5)*s,0,sin(PI*u*.5)*k),BODY)
    }
    const middle=sidePanel(m,.806*s,s)
    // Continuous black and red GTI rub strips and tied-in arch trim.
    const strips=far?[[-.872,1.008]]:[[-.881,-.783],[-.779,.211],[.221,1.015]]
    for(const [l,h] of strips){
      const width=h-l-.002,center=-s*(l+h)*.5
      middle.face(center,.476,.009,width,.066,near?.009:0,'232529')
      if(!far)middle.patch(center,.489,.012,width-.005,.008,crimson)
      if(near){
        middle.rim(center,.476,-.009,width+.01,.081,.016,.007,.018,rubber)
        middle.patch(center,.502,.014,width-.011,.005,'3d3e40')
      }
    }
    const lower=sidePanel(m,.764*s,s)
    lower.patch(-s*.043,.212,.028,1.813,.055,charcoal)
    if(far)continue
    m.box(s*.771,.194,.044,.044,.054,1.81,'1d2025')
    if(near){
      for(const y of [.194,.214])lower.patch(-s*.044,y,.031,1.801,.004,'414245')
      // The rear shut line jogs forward to meet the moulded arch.
      for(let k=0;k<3;k++){
        const x=[-.771,.215,1.094][k]
        m.grid(1,18,(u,t)=>{
          const y=mix(.234,belt(x),t)
          let z=x
          if(k===0)z-=.044*sin(PI*t)
          if(k===2)z=min(x,axles[1]-sqrt(max(0,.409**2-(y-r)**2))-.025)
          return flank(s,y,z+.0065*(u-.5),.006)
        },'1b1f21',dx(s))
      }
      const frontWing=(z,y)=>flank(s,y,z,.008)
      m.rod(frontWing(-1.702,.658),frontWing(-1.581,.67),.013,black,MATTE,.035)
      m.rod(flank(s,.658,-1.697,.018),flank(s,.669,-1.591,.018),.008,'c97618',TURN,.025)
      if(s===1){
        const c=sidePanel(m,.804,1)
        c.lathe(-1.491,.731,[[.065,.002],[.058,.005]],21,charcoal)
        c.disc(-1.491,.731,.006,.059,21,white,BODY)
      }
    }
    for(const z of [.062,.922]){
      const y=belt(z)-.101,x=-s*z
      middle.face(x,y,.002,.196,.048,near?.012:0,seal)
      if(near){
        middle.rim(x,y,-.007,.202,.056,.014,.008,.013,'292c32')
        middle.face(x+s*.016,y+.006,.019,.124,.025,.006,charcoal)
        middle.patch(x+s*.016,y+.013,.022,.121,.005,alloy,STEEL)
        middle.disc(x-s*.074,y,.014,.011,8,'979da2',STEEL)
        middle.patch(x-s*.074,y,.015,.002,.014,deep)
      }
    }
  }
  if(!far){
    m.box(0,.209,.028,1.146,.124,3.674,'18191e')
    m.box(0,.236,.076,1.521,.078,1.796,'202126')
  }
  // Bonnet, front wing seam and rain scuttle ahead of the windshield.
  const hood=(u,t,raise=0)=>{
    const a=2*u-1,z=mix(-1.85,frontFoot,t)
    const y=belt(z)+.028*(1-a*a)+.012*sin(PI*t)+raise
    return v(a*flankWidth(belt(z),z),y,z-.05*(1-a*a)*(1-t))
  }
  m.grid(near?18:far?4:7,near?6:far?1:2,(u,t)=>hood(u,t),white,dy(),BODY)
  m.grid(near?14:far?3:5,1,(u,t)=>hood(u,0).lerp(v((2*u-1)*.762,.743,-1.906),t),
    white,v(0,1,-1),BODY)
  if(!far){
    for(const s of signs){
      const u=s<0?.043:.957
      m.grid(1,near?6:2,(q,t)=>hood(u+.004*q,t,.003),'303135',dy())
      if(near){
        m.grid(1,5,(q,t)=>hood(u-.112*s+.012*q,t,.004),'e8e9e9',dy(),BODY)
        m.box(.368*s,.857,-.963,.034,.013,.019,rubber)
      }
    }
    m.grid(near?14:5,1,(u,t)=>hood(.073+u*.854,.931+t*.063,.004),charcoal,dy())
    if(near){
      for(let i=0;i<35;i++){
        const u=.091+.0236*i
        m.grid(1,1,(j,t)=>hood(u+j*.011,.944+.033*t,.008),deep,dy())
      }
      const mast=hood(.019,.692,.009)
      m.rod(mast,mast.clone().add(v(-.039,.554,.143)),.0067,silver,STEEL)
      m.box(mast.x,mast.y,mast.z,.036,.027,.047,black)
    }
  }
}

// Slightly bowed side glass, rubber gaskets and dark rain channels. The
// tapered rear side-light is set into the rear door, ahead of the broad C pillar.
function cabin(m,level){
  const near=!level,far=level===2
  const arch=t=>mix(frontFoot,frontHeader,t)
  const end=t=>mix(rearFoot,rearHeader,t)
  const roofY=u=>1.346+.036*sin(PI*u)
  function side(s,u,t,d=0){
    const foot=mix(frontFoot,rearFoot,u)
    const x=mix(flankWidth(belt(foot),foot),.619,t)+.023*sin(t*PI)
    return v(s*(x+d),mix(belt(foot),roofY(u),t),mix(arch(t),end(t),u))
  }
  const windshield=(s,u,t,d=0)=>{
    const b=side(1,s<0?0:1,t)
    const k=s*(2*u-1),f=1-k*k
    return v(k*b.x,b.y+f*(.025+.006*t)+d*.43,b.z+s*(f*(s<0?.081:.048)+d))
  }
  const roof=(u,t,d=0)=>{
    const k=2*u-1,f=1-k*k
    return v(.619*k,roofY(t)+.024*f+d,mix(frontHeader,rearHeader,t)+f*mix(-.081,.048,t))
  }
  m.grid(near?12:far?3:6,near?9:far?2:4,(u,t)=>roof(u,t),white,dy(),BODY)
  // Painted lower return between the sloping glass and the upright hatch.
  m.grid(near?12:far?3:6,1,(u,t)=>windshield(1,u,0).lerp(v((2*u-1)*.716,.87,1.873),t),
    white,v(0,1,1),BODY)
  for(const s of signs){
    const normal=v(0,s<0?.81:.47,s)
    m.grid(near?12:far?4:6,near?4:1,(u,t)=>windshield(s,u,t),white,normal,BODY)
    if(!far)m.grid(near?9:5,near?4:2,(u,t)=>windshield(s,mix(.024,.976,u),mix(.021,.938,t),.008),seal,normal)
    m.grid(near?10:far?3:6,near?5:far?1:2,
      (u,t)=>windshield(s,mix(.041,.959,u),mix(.07,.906,t),far?.023:.017+.008*sin(u*PI)*sin(t*PI)),
      white,normal,s<0?WINDSCREEN:REAR_GLASS)
    m.grid(near?10:far?2:5,near?5:far?1:2,(u,t)=>side(s,u,t),white,dx(s),BODY)
    const windows=[[.033,.365,.023,.26,DOOR_GLASS],[.425,.744,.317,.773,QUARTER_GLASS]]
    for(const [l0,r0,l1,r1,kind] of windows){
      for(const trim of far?[0]:[1,0]){
        m.grid(near?6:far?1:3,near?5:far?1:2,(u,t)=>{
          const h=mix(.058-.034*trim,.888+.046*trim,t)
          const left=mix(l0,l1,t)-.009*trim
          const right=mix(r0,r1,t)+.009*trim
          const corner=near?.011*max(0,abs(2*t-1)-.39):0
          const d=far?.024:trim?.006:.014+.008*sin(u*PI)*sin(t*PI)
          return side(s,mix(left+corner,right-corner,u),h,d)
        },trim?black:white,dx(s),trim?MATTE:kind)
      }
    }
    if(far)continue
    m.grid(1,3,(u,t)=>side(s,mix(.358-.10*t,.434-.109*t,u),.022+.91*t,.005),'202228',dx(s))
    m.grid(1,3,(u,t)=>side(s,.672+.009*u+.013*t,.048+t*.853,.026),seal,dx(s))
    m.grid(6,1,(u,t)=>side(s,mix(.031,.764,u),.015+.018*t,.017),'222425',dx(s))
    if(near){
      for(const x of [.008,.393,.722]){
        const finish=x===.008?.025:x===.393?.284:.798
        m.grid(1,8,(u,t)=>side(s,mix(x,finish,t)+.0026*u,t,.009),seal,dx(s))
      }
      m.grid(9,1,(u,t)=>side(s,u,.966+.018*t,.009),'191b1f',dx(s))
      m.grid(9,1,(u,t)=>side(s,u,.979+.009*t,.012),'4b4d4e',dx(s))
      m.grid(1,6,(u,t)=>side(s,.923+u*.049,.285+t*.526,.009),'16191c',dx(s))
      for(let j=0;j<12;j++){
        m.grid(1,1,(u,t)=>side(s,.926+.044*u,.298+j*.042+.015*t,.016),'56595a',dx(s))
      }
      if(s<0){
        for(const q of [.32,.749]){
          m.rod(windshield(-1,q,.046,.025),windshield(-1,q+.102,.119,.03),.014,rubber)
          m.rod(windshield(-1,q-.137,.095,.036),windshield(-1,q+.203,.123,.033),.015,black)
        }
      }else{
        m.rod(windshield(1,.345,.046,.028),windshield(1,.481,.121,.03),.019,charcoal)
        m.rod(windshield(1,.332,.112,.036),windshield(1,.676,.135,.035),.018,black)
      }
    }
    // Rectangular stalk-mounted mirrors. The narrow housings sit just
    // ahead of the front panes on the post-1987 doors.
    const stem=side(s,.061,.112,.011)
    m.rod(stem,stem.clone().add(v(.122*s,.044,-.026)),.047,charcoal,MATTE,.041)
    const shell=panel(m,stem.clone().add(v(s*.122,.057,-.039)),v(.98,0,.198*s),dy(),v(-s*.198,0,.98))
    if(near){
      shell.rim(0,0,-.068,.171,.102,.026,-.011,.073,'1b1d21',MATTE,3)
      shell.rim(0,0,.005,.193,.124,.034,.007,.009,'323436',MATTE,3)
      shell.face(0,0,.014,.183,.114,.03,seal)
      shell.face(0,0,.017,.156,.09,.019,'8b9eae',MIRROR)
      const out=panel(m,stem.clone().add(v(s*.122,.057,-.039)),v(-.98,0,-.198*s),dy(),v(s*.198,0,-.98))
      out.face(0,0,.069,.17,.101,.026,charcoal)
    }else m.box(stem.x+s*.126,stem.y+.055,stem.z-.083,.157,.098,.088,rubber)
  }
  if(!far){
    const edge=(u,t)=>windshield(1,u,.946+.013*t,.017+.106*t)
    m.grid(10,1,edge,rubber,dy())
    m.grid(10,1,(u,t)=>edge(u,1).add(v(0,-.034*t,0)),seal,dz(1))
    if(near){
      for(const s of signs)m.grid(4,1,(u,t)=>edge(s===1?1:0,u).add(v(0,-.03*t,0)),seal,dx(s))
      m.grid(8,4,(u,t)=>roof(.153+.694*u,.121+.369*t,.003),charcoal,dy())
      m.grid(8,4,(u,t)=>roof(.166+.668*u,.129+.355*t,.005),white,dy(),BODY)
    }
  }
}

function bumpers(m,level){
  const near=!level,far=level===2
  for(const s of signs){
    const top=s<0?.469:.536
    const low=top-.164,center=(top+low)*.5
    const edge=s<0?-1.547:1.658
    const section=(y,w,depth)=>[y,w,s<0?-depth:edge,s<0?edge:depth,.119]
    hull(m,near?[section(low,.803,1.963),section(low+.021,.817,1.982),
      section(center,.82,1.99),section(top-.018,.817,1.986),section(top,.792,1.971)]:
      [section(low,.81,1.974),section(top,.81,1.974)],near?4:1,'25272a',MATTE,true,!far)
    const f=s===1?back(m,1.991):front(m,-1.991)
    if(!far){
      f.patch(0,top-.042,.001,1.407,.009,crimson)
      if(near){
        f.patch(0,low+.032,.001,1.407,.004,black)
        f.patch(0,top-.027,.001,1.414,.007,'383839')
      }
      for(const side of signs){
        const flank=sidePanel(m,side*.82,side)
        const toe=s<0?-1.874:1.874
        flank.patch(-side*(toe+edge+s*.078)*.5,top-.042,.002,abs(edge-toe)-.077,.009,crimson)
        if(near){
          m.grid(6,1,(u,t)=>v((.701+.122*cos(u*PI/2))*side,top-.047+t*.01,s*(1.87+.122*sin(u*PI/2))),
            crimson,u=>v(side*cos(u*PI/2),0,s*sin(u*PI/2)))
          m.box(side*.815,center+.011,edge,.018,.12,.029,'1b1c1f')
        }
      }
    }
    if(s===1)continue
    for(const side of signs){
      const x=.572*side
      if(!far)f.face(x,.372,.002,.237,.077,near?.012:0,deep)
      f.face(x,.372,.005,.212,.061,near?.008:0,'d77816',TURN)
      if(near){
        for(let i=0;i<15;i++)f.patch(x+(i-7)*.013,.372,.006,.003,.056,'e99d47',TURN)
        f.patch(x,.386,.009,.195,.005,'efaf48',TURN)
        for(const k of signs)f.disc(x+.093*k,.371,.009,.0056,8,'646356',STEEL)
      }
    }
  }
}

function grille(m,level){
  const near=!level,far=level===2
  const base=front(m,-1.914)
  const h=.608
  // The black grille cuts back into the wings. The red insert follows
  // all four radiused corners and five individual black horizontal ribs.
  base.patch(0,.48,-.02,1.454,.535,white,BODY)
  base.face(0,h,.002,1.502,.265,near?.037:0,deep)
  if(!far){
    base.rim(0,h,-.082,1.535,.263,.038,.017,.087,'181a1d',MATTE,near?5:1)
    base.rim(0,h,.006,1.477,.245,.037,.008,.016,'292a2d',MATTE,near?4:1)
    base.rim(0,h,.023,1.464,.234,.028,.009,.002,'ed2125',MATTE,near?5:1)
    for(let j=-2;j<=2;j++){
      const y=h+.040*j
      base.patch(0,y,.012,1.419,.021,'313337')
      if(near){
        base.patch(0,y+.009,.014,1.407,.005,'626366')
        base.patch(0,y-.008,.015,1.407,.006,'1f2022')
      }
    }
    if(near)for(let j=0;j<17;j++)base.patch((j-8)*.081,h,.007,.005,.214,'303236')
    base.patch(-.183,.616,.026,.136,.048,white,GTI)
  }else{
    base.patch(0,h+.11,.006,1.429,.015,crimson)
    base.patch(0,h-.106,.006,1.429,.013,crimson)
  }
  monogram(m,base,0,h,.029,.075,near?26:far?8:12)
  for(const s of signs){
    for(const outer of [true,false]){
      const x=s*(outer?.588:.359),r=outer?.099:.081
      const count=near?32:far?7:12
      if(!far){
        base.disc(x,h,.015,r+.012,count,'17191c')
        base.lathe(x,h,[[r+.013,.013],[r+.009,.029],[r,.032]],count,'232429')
        if(near){
          base.lathe(x,h,[[r,.028],[r-.004,.035],[r-.008,.034]],count,'acb0b1',STEEL)
          base.lathe(x,h,[[r-.009,.034],[r-.012,.032]],count,'42464a')
          for(const angle of [.27,2.4,4.39]){
            const a=r+.006
            base.disc(x+a*cos(angle),h+a*sin(angle),.033,.0035,6,alloy,STEEL)
          }
        }
      }
      base.disc(x,h,.035,r-.009,count,outer?'f8eee2':'d2d5ce',outer?LAMP:DRIVING_LAMP,near?.014:0)
      if(near){
        const R=r-.010
        for(let j=-7;j<=7;j++){
          const dx=j*R/8,limit=sqrt(R*R-dx*dx)
          m.grid(1,6,(u,t)=>{
            const a=dx+.0018*(u-.5),b=limit*(t*2-1)
            return base.at(x+a,h+b,.037+.014*(1-Math.hypot(a,b)/R))
          },j%3?'a8a998':'e2dfd1',dz(-1),STEEL)
        }
      }
    }
  }
  // Narrow bumper, black lip and the channel below the radiator.
  const low=front(m,-1.911)
  low.patch(0,.238,0,1.525,.144,white,BODY)
  if(!far){
    low.face(0,.224,.009,1.326,.073,near?.013:0,deep)
    if(near){
      for(let j=-11;j<=11;j++)low.patch(j*.054,.223,.012,.009,.071,'393b3f')
      low.patch(0,.224,.014,1.288,.008,charcoal)
    }
    for(const s of signs){
      low.face(s*.532,.234,.016,.181,.062,near?.008:0,'565c60',STEEL)
      if(near){
        for(let j=-5;j<=5;j++)low.patch(s*.532+j*.013,.235,.018,.005,.047,'aeb1b0',STEEL)
        low.patch(s*.532,.248,.021,.167,.006,'e1e0d2',STEEL)
      }
    }
  }
  const holder=front(m,-1.986)
  holder.face(0,.327,.009,.552,.136,near?.009:0,seal)
  holder.patch(0,.327,.013,.521,.11,white,PLATE)
  if(near){
    m.box(0,.296,-1.964,.537,.074,.060,seal)
    base.face(0,.739,.001,1.368,.011,.005,'37373e')
    hull(m,[[.162,.759,-1.909,-1.597,.099],[.208,.765,-1.905,-1.595,.104],
      [.295,.766,-1.903,-1.559,.107]],4,white,BODY)
  }
  if(near)hull(m,[[.119,.768,-1.939,-1.552,.164],[.136,.776,-1.948,-1.544,.16],
    [.183,.777,-1.924,-1.545,.137]],5,'1a1c20',MATTE,true,true)
  else m.box(0,.152,-1.754,1.533,.069,.338,'1a1c20')
}

function tail(m,level){
  const near=!level,far=level===2
  const f=back(m,1.884)
  const y=.652
  f.patch(0,.535,-.012,1.433,.672,white,BODY)
  f.face(0,.655,.003,.748,.212,near?.012:0,'a3a4a6',BODY)
  f.face(0,.652,.016,.551,.137,near?.008:0,black)
  f.patch(0,.654,.019,.52,.11,white,PLATE)
  if(!far){
    f.rim(0,.655,-.013,.773,.226,.022,.019,.017,'939497',BODY,near?4:1)
    f.face(0,.736,.022,.653,.044,near?.008:0,'222328')
    f.patch(0,.74,.024,.625,.004,'555659')
    f.patch(.524,.809,.013,.191,.064,white,GOLF)
    f.patch(.671,.807,.014,.097,.047,white,GTI)
    if(near){
      f.disc(.261,.736,.025,.014,14,silver,STEEL)
      f.patch(.261,.736,.026,.003,.015,black)
      for(const s of signs)f.patch(.211*s,.716,.023,.043,.009,'dfd9bb')
      f.patch(-.552,.807,.014,.209,.047,white,29)
    }
    monogram(m,f,0,.813,.015,.051,near?21:12)
  }
  for(const s of signs){
    const p=panel(m,v(.579*s,y,1.904),v(.993,0,-.115*s),dy(),v(.115*s,0,.993))
    p.face(0,0,0,.362,.207,near?.017:0,black)
    const red='ba1a1d'
    p.face(0,-.041,.005,.344,.096,near?.012:0,red,BRAKE)
    p.face(.089*s,.053,.006,.166,.074,near?.007:0,'b6671e',TURN)
    p.face(-.086*s,.053,.006,.164,.074,near?.007:0,'6a6765',STEEL)
    if(near){
      p.rim(0,0,-.052,.377,.213,.022,.008,.059,rubber,MATTE,3)
      p.rim(0,0,.006,.365,.207,.016,.007,.003,'333437')
      for(let i=0;i<16;i++){
        const x=(i+.5)*.010
        p.patch(x*s,.051,.009,.002,.066,'f4a143',TURN)
        p.patch(-x*s,.052,.009,.002,.064,'a6a5a0',STEEL)
      }
      for(let i=-3;i<=3;i++){
        p.patch(0,.052+i*.009,.010,.332,.002,'4e4044')
      }
      p.patch(.107*s,-.037,.008,.008,.083,'541017')
      p.patch(-.082*s,-.037,.008,.006,.083,'641319')
      // The lamp housing wraps around the rear quarter.
      const side=sidePanel(m,s*.787,s)
      side.patch(-s*1.804,.646,.011,.096,.184,black)
      side.patch(-s*1.801,.608,.013,.086,.089,red,BRAKE)
      side.patch(-s*1.801,.697,.013,.084,.060,'b05c1d',TURN)
      f.patch(.694*s,.807,.001,.006,.103,'2c2d32')
      const corner=(q,t)=>p.at(s*.18,t,0).lerp(v(s*.801,y+t,1.846),q)
      m.grid(3,1,(q,t)=>corner(q,.012+.076*t),'a55617',v(s,0,1),TURN)
      m.grid(3,1,(q,t)=>corner(q,-.091+.097*t),red,v(s,0,1),BRAKE)
    }
  }
  if(!far){
    if(near){
      hull(m,[[.174,.704,1.653,1.865,.081],[.207,.746,1.642,1.899,.086]],4,'202125',MATTE)
      m.box(-.534,.265,1.895,.183,.052,.051,rubber)
    }
    const p=back(m,1.916)
    p.face(-.534,.265,.003,.177,.047,.009,'1c1c20')
    p.face(-.534,.265,.005,.153,.035,.006,'7d1520')
    const pipe=panel(m,v(-.515,.165,1.901),dx(),v(0,.968,.251),v(0,-.251,.968))
    for(const k of signs){
      if(near)pipe.lathe(.054*k,0,[[.038,-.24],[.038,.056],[.032,.061]],16,'858681',STEEL)
      pipe.disc(.054*k,0,.057,.032,near?16:7,deep)
    }
  }
}

export function golf(level,dim){
  const m=new Model()
  const front=-dim.length/2+.782
  body(m,level,[front,front+2.475],dim.radius)
  cabin(m,level)
  bumpers(m,level)
  grille(m,level)
  tail(m,level)
  return m
}
