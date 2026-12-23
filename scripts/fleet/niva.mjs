/**
 * Three-door Lada Niva 1600, early VAZ-2121 with the high tailgate sill.
 * Axle centres from the 705 / 2200 / 835 mm VAZ dimension drawing. The
 * blade bumpers, vent windows and horizontal rear light clusters predate
 * the 21213. Dimensions and trim also follow the German 1986 Niva brochure.
 */
import { Model, PI, sin, cos, min, max, abs, sqrt, signs, shade, mix, sat, v, dx, dy, dz,
  wheel, white, silver, black, rubber, BODY, MATTE, STEEL, BRAKE, PLATE, MARKER,
  WINDSCREEN, REAR_GLASS, DOOR_GLASS, QUARTER_GLASS } from './kit.mjs'

const LADA=30,NIVA=31,OPTIC=40,INDICATOR=41,MIRROR=42
const bright='deded6',metal='a4a8a8', graphite='2b2d2f', gap='161718'
const arch=.412, lip=.033, front=-1.165, back=1.035
const A=-.664, B=.472, C=1.717, nose=-1.723, tail=C
const axles=[front,back]
const path=(n,a=0,b=1)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
const blend=(a,b,t)=>a.clone().lerp(b,t)
const sq=x=>x*x
const sideTop=z=>1.077+.033*sat((z-A)/(C-A))-.061*sat((A-z)/(A-nose))-.027*sat((z-1.68)/.037)
const rocker=z=>.312+.174*sat((front-z-.285)/.279)+.085*sat((z-back-.362)/.32)
const width=(y,z)=>.814-.051*sq(sat((.572-y)/.27))-.037*sq(sat((y-.886)/.204))
  -.061*sq(sat((abs(z)-1.616)/.106))+.003*(1-sq(sat(abs(z)/1.72)))
const side=(s,y,z,o=0)=>v(s*(width(y,z)+o),y,z)
const edge=(s,t)=>s<0?mix(A,-.197,t):mix(C,1.375,t)
const crown=(z)=>1.586+.018*sin(PI*sat((z+.197)/1.572))
function pillar(s,t,z,o=0){
  const h=mix(sideTop(z),crown(z),t)
  return v(s*(mix(width(sideTop(z),z),.659,t)+.011*sin(PI*t)+o),h,z)
}
function paneEnd(a,k,t,d=0){
  const z=edge(a,t),p=pillar(1,t,z)
  const bow=1-k*k
  return v(k*p.x,p.y+.024*bow+d*.4,z+a*(.034*bow+d))
}
function lid(k,t){
  const z=mix(nose,A,t),p=side(1,sideTop(z),z)
  const top=p.y+.024*(1-k*k)
  const swage=sat((abs(k)-.62)*19)*sat((.86-abs(k))*14)
  const y=top-.007*swage*sin(PI*t)
  return v(k*p.x,y,z-.034*(1-k*k))
}
function roof(k,t){
  const z=mix(edge(-1,1),edge(1,1),t)
  return v(.659*k,crown(z)+(.024+.012*sin(PI*t))*(1-k*k),z+.034*(1-k*k)*(2*t-1))
}

// Surface of revolution with independent axial and radial sections. The
// flat faces get Cartesian UVs for the single-reflector headlight atlas.
function spun(m,c,normal,x,y,rows,n,face,kind){
  const p=(a,q,d)=>c.clone().addScaledVector(normal,d).addScaledVector(x,cos(a)*q).addScaledVector(y,sin(a)*q)
  for(let j=1;j<rows.length;j++){
    const [r0,h0]=rows[j-1],[r,h,col,style]=rows[j]
    m.grid(n,1,(u,t)=>p(u*2*PI,mix(r0,r,t),mix(h0,h,t)),col,
      u=>normal.clone().multiplyScalar(r0-r).addScaledVector(x,cos(2*PI*u)*(h-h0))
        .addScaledVector(y,sin(2*PI*u)*(h-h0)),style)
  }
  if(!face)return
  const [r,h]=rows.at(-1)
  const start=m.vertex(p(0,0,h+(kind===OPTIC?.009:0)),face,kind,.5,.5)
  for(let i=0;i<n;i++){
    const a=2*PI*i/n
    m.vertex(p(a,r,h),face,kind,.5+.5*cos(a),.5+.5*sin(a))
    if(i)m.tri(start,start+i,start+i+1,normal)
  }
  m.tri(start,start+n,start+1,normal)
}

// Rolled rectangular lens or trim, a rounded edge with a shallow bevel.
function bezel(m,a,x,y,z,w,h,depth,r,col,kind=MATTE){
  const ring=[]
  for(let i=0;i<4;i++)for(const u of [0,.33,.67,1]){
    const t=(i+u)*PI*.5
    ring.push([cos(t),sin(t),i===0||i===3?1:-1,i<2?1:-1])
  }
  ring.push(ring[0])
  function point(i,d,pad=0){
    const [u,t,s,b]=ring[i]
    return v(x+s*(w*.5-r)+(r-pad)*u,y+b*(h*.5-r)+(r-pad)*t,z+a*d)
  }
  const lip=min(depth*.46,r*.55)
  m.grid(16,2,(u,t,i,j)=>point(i,[0,depth-lip,depth][j],j===2?lip:0),col,
    (u,t)=>v(cos(2*PI*u),sin(2*PI*u),a*t),kind)
  const center=m.vertex(v(x,y,z+a*depth),col,kind,.5,.5)
  for(let i=0;i<=16;i++){
    const p=point(i,depth,lip)
    m.vertex(p,col,kind,.5+a*(p.x-x)/w,.5+(p.y-y)/h)
    if(i)m.tri(center,center+i,center+i+1,dz(a))
  }
}

function offroadWheel(m,s,z,r){
  // Pressed 16-inch rim, hub cone, eight vent apertures and five lugs.
  const hub=v(s*(z===front?.715:.7),r,z)
  m.pivot=[r,z]
  const pt=(a,q,d)=>hub.clone().add(v(s*d,q*cos(a),q*sin(a)))
  spun(m,hub,dx(s),dy(),dz(),[
    [.146,-.094],[.264,-.095,'1c1d1e'],[.312,-.078,'252629'],[.332,-.062,'222327'],
    [.333,.066,'333335'],[.313,.085,'2e3032'],[.271,.091,'202224'],[.248,.09,'27282c'],
    [.233,.086,'191a1d'],[.215,.079,'252629'],[.215,.083,'b8b9af',STEEL],
    [.205,.088,'d7d7cc',STEEL],[.193,.082,'eeeee2',STEEL],[.187,.066,'676b6b',STEEL],
    [.155,.05,'cdcfc5',STEEL],[.134,.068,'e2e0d7',STEEL],[.092,.069,'cfcec8',STEEL],
    [.082,.063,'969792',STEEL],[.049,.063,'ddded8',STEEL],[.045,.084,rubber],
    [.037,z===front?.118:.103,metal,STEEL],[.033,z===front?.124:.11,'595958',STEEL]
  ],24,'4f5051',STEEL)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    m.grid(5,1,(u,t)=>{
      const edge=.007*sat((abs(2*u-1)-.62)*2.7)
      return pt(a+.357*(u-.5),mix(.145+edge,.177-edge,t),.067)
    },'141619',dx(s))
  }
  for(let i=0;i<5;i++){
    const c=pt((i+.5)*2*PI/5,.07,.063)
    spun(m,c,dx(s),dy(),dz(),[[.014,0],[.013,.014,'727473',STEEL],[.011,.017,'dedfda',STEEL]],6,'9b9b92',STEEL)
  }
  // Chunky staggered tread. The raised outer shoulders remain visible
  // outside the arch and the alternating gaps carry through wheel rotation.
  for(let j=0;j<30;j++)for(const face of signs){
    const a=(j+(face<0?.34:0))*2*PI/30
    const point=(u,t,d)=>{
      const reach=face*(.004+t*.062)
      return pt(a+.116*u+.045*t,r-d-.005*t*t,reach)
    }
    m.grid(1,1,(u,t)=>point(u,t,0),'313337',v(0,cos(a),sin(a)))
    for(const i of [0,1])m.grid(1,1,(u,t)=>point(i,t,u*.014),i?'1c1c20':'242426',
      v(0,(1-2*i)*sin(a),(2*i-1)*cos(a)))
    m.grid(1,1,(u,t)=>point(u,1+.16*t,.028*t),'24262a',dx(s*face))
  }
  m.pivot=null
}

function shell(m,level,r){
  const near=level===0,far=level===2
  for(const s of signs){
    const stations=[]
    function base(q){
      let y=rocker(q)
      for(const axle of axles){
        const d=abs(q-axle)
        if(d<=arch+.00001)y=max(y,r+sqrt(max(0,arch*arch-d*d)))
      }
      stations.push([q,y])
    }
    for(const q of near?[nose,-1.7,-1.67,-1.623,A,-.52,-.187,.04,.435,.556,1.58,1.63,1.694,tail]:
      far?[nose,A,B,tail]:[nose,-1.657,A,B,1.61,tail])base(q)
    for(const axle of axles){
      const n=near?24:far?4:8
      const archAt=(angle,rad,delta)=>{
        const y=r+rad*sin(angle),z=axle-rad*cos(angle)
        return side(s,y,z,delta)
      }
      const arc=path(n,0,PI).map(a=>archAt(a,arch,0))
      for(const p of arc)stations.push([p.z,p.y])
      for(const z of [axle-arch,axle+arch])stations.push([z,rocker(z)])
      if(!far){
        m.grid(n,1,(u,t,i)=>blend(arc[i],v(s*.536,arc[i].y,arc[i].z),t),'171718',
          u=>v(0,-sin(PI*u),cos(PI*u)))
        m.grid(n,1,(u,t,i)=>v(s*.549,mix(.305,arc[i].y,t),arc[i].z),'121417',dx(s))
        const bands=near?[[0,.024],[.005,.026],[.014,.024],[.027,.013],[lip,.001]]:[[0,.02],[lip,.002]]
        m.grid(n,bands.length-1,(u,t,i,j)=>archAt(PI*u,arch+bands[j][0],bands[j][1]),
          (u,t)=>shade(white,.88+.12*t),dx(s),BODY)
        if(near){
          m.grid(n,1,(u,t)=>archAt(PI*u,arch-.005*t,.024-.012*t),graphite,dx(s))
          m.grid(n,1,(u,t)=>archAt(PI*u,arch,.024-.041*t),'13151a',
            u=>v(0,-sin(PI*u),cos(PI*u)))
          // Flexible mudguards behind the four wheel pockets.
          m.grid(3,3,(u,t)=>v(s*(.602+.201*u),.165+t*.235,axle+.413+.061*(1-t)**2),rubber,dz(1))
          m.box(s*.703,.338,axle+.429,.205,.033,.022,graphite)
        }
      }
      if(near)offroadWheel(m,s,axle,r)
      else wheel(m,level,s,axle,.817,r,7)
    }
    stations.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
    const rails=near?[.30,.346,.379,.429,.48,.525,.599,.665,.746,.792,.812,.835,.866,.922,.946,.963,.978,1.002,1.035,1.11]:
      far?[.30,1.11]:[.30,.772,.963,1.11]
    m.grid(stations.length-1,rails.length-1,(u,t,i,j)=>{
      const [z,bottom]=stations[i],y=max(bottom,min(rails[j],sideTop(z)))
      const edge=near&&j===15?.007:near&&j===16?-.004:0
      return side(s,y,z,edge)
    },(u,t)=>shade(white,.72+.28*sat(2.26*t)),dx(s),BODY)
    // Join the ends of the wings to the bonnet. The coarse LOD has
    // fewer arch points than the deck and still needs the folded return.
    const seam=stations.filter(([z])=>z<=A)
    m.grid(seam.length-1,1,(u,t,i)=>{
      const z=seam[i][0],p=side(s,sideTop(z),z)
      const upper=lid(s,(z-nose)/(A-nose))
      return t?upper.add(v(-s*.035,-.004,0)):p
    },white,dy(),BODY)
    if(!far){
      const z0=front+arch+.026,z1=back-arch-.023
      m.grid(7,1,(u,t)=>side(s,.348+.021*t,mix(z0,z1,u),.012),rubber,dx(s))
      m.grid(6,1,(u,t)=>side(s,.361+.006*t,mix(z0,z1,u),.015),silver,dx(s),STEEL)
      m.grid(10,near?3:1,(u,t)=>side(s,.795+.034*t,mix(-1.606,1.59,u),
        .006+.008*sat(sin(PI*t))),graphite,dx(s))
    }
  }
  // Sheet metal across each end. Follow the same shoulder and return
  // curves as the flanks so the corners stay closed in the repair views.
  for(const a of signs){
    const z=a<0?nose:tail
    m.grid(near?22:far?3:8,near?16:far?1:4,(u,t)=>{
      const k=2*u-1,y=mix(rocker(z),sideTop(z),t),x=width(y,z)
      return v(k*x,y+t*.024*(1-k*k),z+a*.034*(1-k*k))
    },(u,t)=>shade(white,.66+.34*sat(1.8*t)),dz(a),BODY)
  }
  const rows=near?24:far?3:8
  m.grid(rows,near?12:far?1:3,(u,t)=>lid(2*u-1,t),white,dy(),BODY)
  m.grid(rows,near?14:far?2:3,(u,t)=>roof(2*u-1,t),white,dy(),BODY)
  m.box(0,.329,.02,1.205,.129,2.944,'151517')
}

function cabin(m,level){
  const near=level===0,far=level===2
  // Each opening has its own curved gasket and bright retaining strip.
  // Use the same surface function at every inset so the seams stay closed.
  function window(surface,normal,kind,aspect){
    const w=near?12:far?2:5,h=near?10:far?1:3
    const d=near?.006:far?.028:.012
    function at(u,t,trim,o){
      const corner=.036*(sat((abs(t*2-1)-.69)/.31)**2)
      return surface(mix((corner-trim)/aspect,1-(corner-trim)/aspect,u),mix(-2*trim,1+2*trim,t),o)
    }
    m.grid(w,h,(u,t)=>at(u,t,0,d),white,normal,kind)
    if(far)return
    const styles=near?[[0,d],[.009,d+.006,black],[.014,d+.007,silver,STEEL],
      [.021,d+.005,graphite],[.027,-.002,black]]:[[0,d],[.025,d+.001,black]]
    for(let i=0;i<4;i++){
      for(let j=1;j<styles.length;j++){
        const [a,x]=styles[j-1],[b,y,tint,kind]=styles[j]
        m.grid(i<2?w:h,1,(u,t)=>{
          const q=i<2?u:i-2,f=i<2?i:u
          return at(q,f,mix(a,b,t),mix(x,y,t))
        },tint,normal,kind)
      }
    }
  }
  for(const s of signs){
    const ahead=s<0
    const n=v(0,.62,s)
    m.grid(near?16:far?2:5,near?8:far?1:2,(u,t)=>paneEnd(s,2*u-1,t),white,n,BODY)
    window((u,t,o)=>paneEnd(s,s*(2*u-1)*(ahead?.915:.887),mix(.104,.9,t),o),n,
      ahead?WINDSCREEN:REAR_GLASS,1.33)
    m.grid(near?22:far?3:7,near?9:far?1:3,(u,t)=>pillar(s,t,mix(edge(-1,t),edge(1,t),u)),
      white,dx(s),BODY)
    for(const door of [true,false]){
      window((u,t,o)=>{
        const f=mix(.091,.9,t)
        const start=door?edge(-1,f)+.066:B+.06
        const end=door?B-.059:edge(1,f)-.205
        return pillar(s,f,mix(start,end,u),o)
      },dx(s),door?DOOR_GLASS:QUARTER_GLASS,door?.891:.909)
    }
    if(far)continue
    // Separate triangular vent glass in the door and slider in the rear.
    for(const z of [-.117,.984]){
      m.grid(1,near?6:2,(u,t)=>pillar(s,mix(.088,.913,t),z+u*.024,near?.021:.031),graphite,dx(s))
      if(near)m.grid(1,6,(u,t)=>pillar(s,mix(.088,.913,t),z+.008*u,.022),bright,dx(s),STEEL)
    }
    m.grid(near?16:5,1,(u,t)=>pillar(s,.988+.012*t,mix(-.203,1.39,u),.013),silver,dx(s),STEEL)
    // C-pillar extraction grille and the body-coloured roof gutter.
    const vent=(u,t,d)=>pillar(s,.54+.32*t,edge(1,.54+.32*t)-.164+.117*u,d)
    m.grid(2,2,(u,t)=>vent(u,t,.011),'111317',dx(s))
    if(!near){
      m.box(s*.844,1.186,-.346,.166,.107,.061,graphite)
      m.rod(side(s,1.06,-.265),v(s*.824,1.187,-.346),.03,black)
      continue
    }
    for(let j=0;j<7;j++)m.grid(1,1,(u,t)=>vent(.073+.854*u,.052+j*.131+t*.057,.016),graphite,dx(s))
    m.grid(12,1,(u,t)=>pillar(s,.978+.018*t,mix(-.204,1.385,u),.009),white,dx(s),BODY)
    for(const door of [true,false]){
      const z=door?A+.007:B
      m.grid(1,16,(u,t)=>{
        const y=mix(.366,sideTop(z),t)
        return side(s,y,z+.006*u+.014*sat((.436-y)/.05),.011)
      },gap,dx(s))
      m.grid(1,12,(u,t)=>pillar(s,t,(door?edge(-1,t)+.01:B)+u*.006,.009),gap,dx(s))
    }
    m.grid(8,1,(u,t)=>side(s,.376+.005*t,mix(A+.015,B+.012,u),.007),gap,dx(s))
    m.grid(8,1,(u,t)=>side(s,sideTop(mix(A+.018,B,u))-.017+.014*t,mix(A+.018,B,u),.007),bright,dx(s),STEEL)
    // Pressed latch recess, barrel and bright handle.
    const p=side(s,.99,.315,.013)
    m.box(p.x,p.y,p.z,.011,.048,.169,black)
    m.box(p.x+s*.006,p.y+.009,p.z,.018,.019,.16,bright,STEEL)
    spun(m,side(s,.932,.373,.009),dx(s),dy(),dz(),[[.016,0],[.013,.008,bright,STEEL]],9,'444448',STEEL)
    // Small square external mirror. Pressed cap, inset glass and boot.
    const mount=side(s,1.062,-.284,.008)
    const center=v(s*.842,1.198,-.353)
    m.box(mount.x,mount.y,mount.z,.046,.047,.094,rubber)
    m.rod(mount,center,.029,graphite)
    bezel(m,-1,center.x,center.y,center.z-.021,.164,.115,.025,.021,graphite)
    bezel(m,1,center.x,center.y,center.z-.033,.164,.115,.067,.021,graphite)
    m.grid(5,3,(u,t)=>v(center.x+(u-.5)*.139,center.y+(t-.5)*.094,center.z+.038-.003*sq(u*2-1)),
      'b5c7d0',dz(1),MIRROR)
    m.box(s*.833,.894,-.846,.014,.037,.103,rubber)
    m.box(s*.843,.894,-.846,.011,.028,.087,'db7421',INDICATOR)
    if(s===1){
      // The filler lives behind a stamped square on the right quarter.
      for(const q of [0,1]){
        m.grid(1,4,(u,t)=>side(s,mix(.881,1.016,t),1.303+.146*q+.005*u,.009),gap,dx(s))
        m.grid(4,1,(u,t)=>side(s,.881+.135*q+.005*t,1.303+.146*u,.009),gap,dx(s))
      }
    }
  }
  if(!near)return
  for(const s of signs){
    // Bonnet return seam, raised centre press and the pair of air slots.
    m.grid(1,18,(u,t)=>lid(s*(.882+u*.009),t).addScaledVector(dy(),.003),gap,dy())
    m.grid(1,14,(u,t)=>lid(s*(.652+u*.009),t).addScaledVector(dy(),.002),silver,dy(),STEEL)
    for(let j=0;j<17;j++){
      const k=s*(.115+j*.025)
      m.grid(1,3,(u,t)=>lid(k+s*u*.013,.816+.088*t).addScaledVector(dy(),.004),gap,dy())
    }
    const pivot=paneEnd(-1,s*.265,.068,.024)
    const wiper=u=>paneEnd(-1,s*.353+u*.304,.162-.055*u,.025)
    m.rod(pivot,wiper(0),.012,graphite)
    m.grid(6,1,(u,t)=>wiper(u*2-1).addScaledVector(dy(),t*.014),black,dz(-1))
    spun(m,lid(s*.46,.753),dy(),dx(),dz(),[[.011,-.003],[.007,.01,rubber]],7,graphite,MATTE)
    m.grid(1,12,(u,t)=>paneEnd(1,s*(.935+u*.008),t,.009),gap,dz(1))
    m.grid(1,6,(u,t)=>v(s*(.671+u*.006),mix(.868,1.091,t),1.734),'111116',dz(1))
    m.box(.428*s,1.58,1.423,.081,.028,.066,graphite)
  }
  const rearWiper=u=>paneEnd(1,.067+.47*u,.136+.054*u,.023)
  m.rod(paneEnd(1,-.248,.04,.026),rearWiper(0),.014,rubber)
  m.grid(8,1,(u,t)=>rearWiper(u*2-1).addScaledVector(dy(),t*.013),black,dz(1))
  m.grid(18,1,(u,t)=>v((u-.5)*1.345,.864+t*.008,1.754-.023*(u*2-1)**2),gap,dz(1))
  for(const [x,w,kind] of [[-.47,.18,LADA],[.435,.265,NIVA]]){
    m.box(x,.958,1.746,w+.009,.055,.019,'1b1c1d')
    m.grid(1,1,(u,t)=>v(x+w*(u-.5),.937+t*.042,1.76),white,dz(1),kind)
  }
  m.box(0,.946,1.769,.17,.041,.054,rubber)
  m.box(0,.957,1.798,.156,.012,.008,metal,STEEL)
}

// Early red vertical 'ladya' medallion with the stylised silver sailboat.
function emblem(m){
  bezel(m,-1,0,.741,-1.8,.075,.134,.015,.009,bright,STEEL)
  m.box(0,.743,-1.82,.063,.119,.009,'a22a24')
  const p=(x,y)=>v(x,.742+y,-1.827)
  function face(a,b,c,d){m.quad(p(...a),p(...b),p(...c),p(...d),bright,dz(-1),STEEL)}
  face([-.004,-.022],[.003,-.018],[.003,.049],[-.004,.043])
  face([-.018,.021],[-.002,.026],[-.002,.044],[-.018,.039])
  face([.005,-.014],[.023,-.009],[.023,.004],[.005,.036])
  face([-.024,-.015],[.027,-.015],[.018,-.031],[-.014,-.031])
  for(let i=0;i<3;i++)m.box(0,.706-i*.006,-1.827,.047,.003,.001,silver,STEEL)
}
function fittings(m,level){
  const near=level===0,far=level===2
  // Recessed black grille with a layered egg-crate insert between the pods.
  if(near){
    bezel(m,-1,0,.743,-1.678,1.493,.269,.098,.035,'25272a')
    bezel(m,-1,0,.741,-1.779,1.441,.231,.006,.022,'0c0d10')
    for(let j=0;j<11;j++){
      m.box(0,.638+j*.021,-1.795,.943,.009,.012,'313337')
      m.box(0,.642+j*.021,-1.801,.943,.001,.003,'565857')
    }
    for(let j=0;j<18;j++)m.box((j-8.5)*.051,.74,-1.789,.008,.218,.009,'29292a')
    for(const y of [.617,.867])m.box(0,y,-1.78,1.417,.008,.009,'4c4e4e')
    emblem(m)
  }else {
    m.box(0,.743,-1.747,1.477,.264,.084,'15161a')
    if(!far)for(let i=0;i<6;i++){
      m.grid(1,1,(u,t)=>v((u-.5)*.938,.647+.035*i+.012*t,-1.792),'363739',dz(-1))
    }
    m.grid(1,1,(u,t)=>v((u-.5)*.076,.678+t*.125,-1.794),'9c3130',dz(-1))
  }
  // Rolled front edge of the bonnet, just above the indicator recesses.
  if(near){
    m.grid(24,1,(u,t)=>lid(u*2-1,0).add(v(0,-.012*t,-.004)),white,dz(-1),BODY)
    m.grid(24,1,(u,t)=>lid(u*2-1,0).add(v(0,-.012-.005*t,-.003)),gap,dz(-1))
  }
  for(const s of signs){
    const head=v(.601*s,.742,-1.792)
    const rings=near?
      [[.122,-.023],[.121,-.003,'242527'],[.11,.004,black],[.106,.005,bright,STEEL],
        [.096,.009,silver,STEEL],[.091,.005,'383838'],[.088,.004,'c6bdb0',STEEL]]:
      far?[[.1,.012]]:[[.116,-.002],[.094,.01,silver,STEEL]]
    spun(m,head,dz(-1),dx(-1),dy(),rings,near?30:far?7:11,white,OPTIC)
    // Two-part side / parking lamps above the grille, a Niva signature.
    if(near){
      bezel(m,-1,s*.622,.94,-1.702,.227,.094,.055,.014,rubber)
      bezel(m,-1,s*.622,.94,-1.757,.215,.082,.004,.009,metal,STEEL)
      bezel(m,-1,s*.667,.94,-1.761,.111,.067,.009,.005,'f59027',INDICATOR)
      bezel(m,-1,s*.56,.94,-1.761,.092,.067,.009,.005,'eee6d4',MARKER)
      for(let j=0;j<16;j++){
        const x=.519+j*.013
        m.box(x*s,.94,-1.771,.002,.058,.002,x<.606?'c8c6b4':'bf5d10',x<.606?MARKER:INDICATOR)
      }
      for(const x of [.511,.72])spun(m,v(x*s,.94,-1.772),dz(-1),dx(-1),dy(),[[.004,0]],6,'5b5550',STEEL)
    }else{
      m.grid(1,1,(u,t)=>v(s*(.609+u*.101),.904+.067*t,-1.751),'f59027',dz(-1),INDICATOR)
      m.grid(1,1,(u,t)=>v(s*(.505+u*.101),.904+.067*t,-1.751),'eee6d4',dz(-1),MARKER)
    }
    const rearX=.535*s
    if(near){
      bezel(m,1,rearX,.714,1.676,.386,.15,.079,.012,'1e2021')
      bezel(m,1,rearX,.714,1.755,.368,.138,.007,.006,silver,STEEL)
      bezel(m,1,rearX,.714,1.762,.362,.131,.007,.006,black)
      for(const pos of [.369,.694])spun(m,v(s*pos,.714,1.784),dz(),dx(),dy(),[[.006,0]],7,'c9c7c5',STEEL)
    }
    for(const [x,w,c,style] of [[.408,.091,'d9d6c9',STEEL],[.533,.148,white,BRAKE],[.663,.098,'ed8322',INDICATOR]]){
      m.grid(near?12:1,near?5:1,(u,t,i)=>v(x*s+(u-.5)*w,.658+.113*t,
        1.77+(near?.004*(i%2)+.007*sin(PI*t):0)),c,dz(1),style)
      if(near){
        for(const y of [.68,.722,.752])m.box(s*x,y,1.781,w-.006,.002,.003,
          style===BRAKE?'c93833':style===INDICATOR?'c06016':'b6b6ba',style===BRAKE?MATTE:style)
      }
    }
  }
  for(const a of signs){
    const h=a<0?.514:.519
    m.box(0,h,a*1.792,1.612,.119,.115,bright,STEEL)
    if(!far)m.box(0,h,a*1.855,1.588,.041,.014,'242426')
    for(const s of signs){
      m.box(.778*s,h,a*1.766,.085,.128,.169,'26272b')
      if(near){
        bezel(m,a,.778*s,h,a*1.842,.087,.129,.028,.014,'27282a')
        m.box(.727*s,h+.057,1.786*a,.034,.014,.136,rubber)
        for(const y of [-.044,.044])m.box(.52*s,h+y,1.851*a,.416,.012,.007,metal,STEEL)
        m.rod(v(s*.432,h,a*1.515),v(s*.432,h,a*1.79),.071,black)
        for(const x of [.406,.651])spun(m,v(x*s,h,a*1.864),dz(a),dx(a),dy(),[[.008,0]],7,'aeb1b0',STEEL)
      }
    }
    const y=a<0?h:.712,z=a<0?-1.865:1.78
    m.grid(1,1,(u,t)=>v(a*(u-.5)*.516,y+.11*(t-.5),z),white,dz(a),PLATE)
    if(near){
      m.box(0,y,z-a*.014,.534,.127,.026,black)
      for(const x of [-.283,.283]){
        if(a>0)m.box(x,.72,1.757,.038,.106,.062,'1b1b1f')
        m.box(x,y,z,.014,.009,.009,metal,STEEL)
      }
    }
  }
}
function chassis(m,level){
  if(level===2)return
  for(const z of axles){
    m.box(0,.308,z,1.264,.058,.072,'161719')
    if(level===0){
      for(const s of signs){
        m.rod(v(.257*s,.302,z),v(.588*s,.4,z-.163),.044,'343538')
        m.box(.529*s,.281,z,.134,.056,.147,'222225')
        m.rod(v(.572*s,.252,z),v(.563*s,.582,z+.061),.042,'252525')
      }
      spun(m,v(0,.311,z),dx(),dy(),dz(),[[0,-.15],[.065,-.1,'1c1e23'],[.093,-.061,'3a393a'],
        [.089,.065,'292a2c'],[.052,.116,'242626'],[0,.154,'17191b']],12)
    }
  }
  if(level===0){
    m.rod(v(0,.314,front),v(0,.315,back),.083,'1a1a1a')
    m.box(0,.389,-1.598,.691,.058,.296,'49484a',STEEL)
    for(let i=0;i<7;i++)m.box((i-3)*.077,.388,-1.749,.023,.032,.007,black)
    m.box(-.323,.304,1.436,.211,.136,.424,'4c4a46',STEEL)
    spun(m,v(-.402,.294,1.797),dz(1),dx(),dy(),
      [[.03,-.18],[.031,.025,'6a6865',STEEL],[.024,.027,'d5cfc4',STEEL]],16,black,MATTE)
  }
}

export function niva(level,dim){
  const m=new Model()
  shell(m,level,dim.radius)
  cabin(m,level)
  fittings(m,level)
  chassis(m,level)
  return m
}
