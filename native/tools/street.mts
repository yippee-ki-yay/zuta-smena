// The people of the street, seen from a few steps away. They share head, hands
// and clothes with the taxi's rider (rider.mts) and get what only the street
// shows: haircuts, hats, hoods, shoes and bags. Everything is modelled finely
// and then drawn with fewer triangles, once for the nearest few and once for
// everybody else, so that both have the same outline.
import {ray,KIND,CUTS,LEFT_OUT,clothes,head,hands,hairline,skull,locks,straps} from './rider.mts'
import {Mesh,wrap,open,thin,slope,settle,smin,smax,ball,rod,dice,clamp,mix,ramp,add,sub,dot,len,unit,lerp,sin,cos,abs,min,max,exp,sqrt,hypot,atan2,sign,PI,cross,spline,type Corner,type Field,type V} from './shape.mts'

const ZIP=10,SHIRT=20,COLLAR=32
const HIPS=0,CHEST=1,HEAD=2,L_THIGH=3,L_FOOT=5,R_FOOT=8
const SKIN=0,TOP=6,TROUSERS=7,SHOE=8,SOLE=9,SLEEVE=11,HOODIE=13,PACK=14,BUCKLE=15,GLASSES=16,LENS=17,HAT=18,BAG=21,PHONE=22,BRIM=35,FOLD=36,TAG=26,DRAPE=31,SHOPPER=39,CUP=40,SCREEN=41,BELT=24,SCARF=34,BEARD=19
/** What the web game does not know. src/crowd/person.rs has the same list. */
const HOOD_UP=50,KERCHIEF=51,SMART=52,SMART_SOLE=53
/** The haircuts. Women have the first list, men the second. */
export const CUT={long:0,bob:1,curls:2,pixie:3,bun:4,tail:5,fringe:6,side:8,crop:9,swept:10,wavy:11,ring:12,thin:13,mop:14}

const fixed=(k:number)=>()=>[k,k,0] as [number,number,number]
type Rig=(p:V)=>[number,number,number]
interface Solid{f:Field;lo:V;hi:V;cell:number;part:number;rig:Rig;kind?:number;keep?:(p:V)=>boolean;mark?:(p:V)=>number[];bend?:(p:V)=>V;shade?:(p:V)=>number}
/** A soft solid, as part of somebody. */
function solid(mesh:Mesh,{f,lo,hi,cell,part,rig,kind=KIND.cloth,keep,mark,bend,shade}:Solid){
  const {points,index}=wrap(f,lo,hi,cell),base=mesh.corners.length
  for(const p of points){
    const n=unit(slope(f,p))
    mesh.put({p,n,rig:rig(p),part,kind,swell:n,shade:open(f,p,n,.4)*(shade?.(p)??1),mark:mark?.(p),bend:bend?[...bend(p),0]:undefined})
  }
  for(let i=0;i<index.length;i+=3){
    const t=[index[i],index[i+1],index[i+2]]
    if(!keep||t.some(k=>keep(points[k])))mesh.tri(base+t[0],base+t[1],base+t[2])
  }
}
const block=(p:V,c:V,h:V,r:number)=>{
  const q=[0,1,2].map(k=>abs(p[k]-c[k])-h[k]+r)
  return hypot(...q.map(v=>max(v,0)))+min(0,max(...q))-r
}
const ring=(p:V,c:V,rx:number,rz:number,r:number)=>{
  const x=p[0]-c[0],z=p[2]-c[2],a=atan2(x/rx,z/rz);return hypot(x-sin(a)*rx,z-cos(a)*rz,p[1]-c[1])-r
}
const about=(p:V)=>atan2(p[0],-p[2])
const lump=(p:V,k:number)=>sin(p[0]*k+1.3)*sin(p[1]*k*1.1+.4)*sin(p[2]*k+2.1)

// ---- hair -----------------------------------------------------------------------
type Cut={
  /** Above zero where hair grows, 1 a few centimetres inside. */
  grows:(p:V,a:number)=>number
  thick:(p:V,a:number)=>number
  more?:Field
  /** Where a lock runs from a place. */
  way:(p:V)=>V
  count:number;long:number;wide:number;loose?:number;low?:number;rough?:number
}
const above=(female:boolean,lift=0,temple=0)=>(p:V,a:number)=>{const u=abs(a);return (p[1]-hairline(a,female)-lift-temple*exp(-(((u-.62)/.2)**2)))/.03}
const face=(p:V)=>ramp(-.03,-.075,p[2])
function cuts(female:boolean):Record<number,Cut>{
  const part=-.018,down:V=[0,-1,0]
  /** From a parting down to both sides and behind the temples. */
  const fall=(p:V):V=>{
    const s=p[0]>part?1:-1,out=ramp(1.72,1.755,p[1])
    return unit([s*(.25+1.7*out),-1+.5*out,(p[1]>1.6&&p[1]<1.735?1.1*face(p):0)+.1*out+.05])
  }
  const crown=(p:V):V=>unit([p[0]*9,-.5-4*max(0,1.75-p[1]),(p[2]-.03)*9])
  /** A mass of hair round the back and sides of head and neck, down to `low`. */
  const curtain=(low:number,wide:number,deep:number,lift=0):Field=>p=>{
    const [x,y,z]=p,t=clamp((1.68-y)/(1.68-low)),rx=mix(.0865,wide,t),rz=mix(.103,.085+deep,t),cz=mix(.006,.03+deep*.6,t)
    const q=hypot(x/rx,(z-cz)/rz),tube=(q-1)*min(rx,rz)*.9
    // It opens for the face and lies behind the shoulders' front.
    const open=-.058+.038*ramp(1.70,1.6,y)+.03*ramp(1.56,1.46,y)
    const u=smax(tube,open-z,.02),hollow=-(hypot(x/(rx-.022),(z-cz+.03)/(rz-.0))-1)*min(rx,rz)
    return smax(smax(smax(u,low+.012*sin(x*55)+.008*sin(z*70)-y,.02),y-1.70,.05),smax(hollow,z-.03,.02),.02)
  }
  if(female)return {
    [CUT.long]:{grows:above(true),thick:p=>.0065+.0065*ramp(1.66,1.74,p[1]),more:curtain(1.385,.098,.022),way:fall,count:130,long:.15,wide:.012,loose:.004,low:1.385},
    [CUT.bob]:{grows:above(true),thick:p=>.008+.008*ramp(1.66,1.74,p[1]),more:curtain(1.535,.103,.012),way:p=>p[1]<1.58?unit([-p[0]*6,-1,.25]):fall(p),count:110,long:.11,wide:.012,loose:.003,low:1.535},
    [CUT.curls]:{grows:above(true),thick:p=>.017+.012*ramp(1.66,1.74,p[1]),more:curtain(1.45,.118,.036),way:p=>unit([2.2*sin(p[1]*95+p[2]*60),-1,2.2*cos(p[1]*80+p[0]*70)]),count:170,long:.07,wide:.0085,loose:.012,low:1.435,rough:.0065},
    [CUT.pixie]:{grows:above(true,-.004),thick:p=>.007+.011*ramp(1.64,1.73,p[1]),way:p=>p[2]<-.02&&p[1]>1.69?unit([1.1,-.5,-.35]):crown(p),count:120,long:.055,wide:.0095,loose:.004},
    [CUT.bun]:{grows:above(true),thick:p=>.004+.006*ramp(1.66,1.74,p[1]),more:p=>ball(p,[0,1.665,.123],[.037,.035,.031])+.0016*sin(atan2(p[0],p[1]-1.665)*3+hypot(p[0],p[1]-1.665)*240),way:p=>unit(sub([0,1.668,.11],p)),count:90,long:.07,wide:.007},
    [CUT.tail]:{grows:above(true),thick:p=>.0045+.0065*ramp(1.66,1.74,p[1]),
      more:p=>{let d=9;const k:V[]=[[0,1.70,.105],[.003,1.69,.138],[.008,1.62,.158],[.012,1.53,.158],[.010,1.44,.150],[.006,1.385,.143]],r=[.014,.021,.029,.028,.02,.006];for(let i=1;i<k.length;i++)d=smin(d,rod(p,k[i-1],k[i],r[i-1],r[i]),.02);return d},
      way:p=>p[2]>.118?unit([.1*sin(p[1]*40),-1,-.05]):unit(sub([0,1.70,.11],p)),count:110,long:.09,wide:.008,low:1.385},
    [CUT.fringe]:{grows:(p,a)=>max(above(true)(p,a),min((p[1]-1.672)/.02,(1.0-abs(a))/.2)),thick:p=>.0075+.0065*ramp(1.66,1.74,p[1]),more:curtain(1.44,.098,.016),way:p=>face(p)>.3&&p[1]>1.66?unit([p[0]*3,-1,-.2]):unit([p[0]*8,-1+.6*ramp(1.72,1.765,p[1]),p[2]*6*ramp(1.7,1.76,p[1])]),count:130,long:.12,wide:.0105,loose:.003,low:1.44},
  }
  return {
    [CUT.side]:{grows:above(false),thick:p=>mix(.004,.0155,ramp(1.665,1.735,p[1])),way:p=>p[1]>1.69?unit([.9,-.2,p[2]<-.03?-.35:.35]):unit([0,-1,.45]),count:120,long:.045,wide:.0095,loose:.002},
    [CUT.crop]:{grows:above(false,0,.006),thick:p=>mix(.0022,.0055,ramp(1.665,1.735,p[1])),way:crown,count:50,long:.02,wide:.007},
    [CUT.swept]:{grows:above(false,.002,.008),thick:p=>mix(.0024,.017+.007*ramp(.03,-.07,p[2]),ramp(1.672,1.75,p[1])),way:p=>p[1]>1.69?unit([.3,p[2]<-.055?.9:-.1,.9]):unit([0,-1,.4]),count:110,long:.06,wide:.0095,loose:.003},
    [CUT.wavy]:{grows:above(false),thick:p=>mix(.007,.022,ramp(1.655,1.735,p[1])),way:p=>unit([1.6*sin(p[2]*90+p[1]*60),-.5,1.6*cos(p[0]*85+p[1]*50)]),count:170,long:.042,wide:.0075,loose:.008,rough:.0055},
    // Only a ring is left of it.
    [CUT.ring]:{grows:(p,a)=>min(above(false)(p,a),(1.692-.02*ramp(1.9,2.8,abs(a))-p[1])/.022,(abs(a)-1.05)/.2),thick:()=>.0042,way:p=>unit([0,-1,.5]),count:60,long:.026,wide:.007},
    [CUT.thin]:{grows:above(false,.016,.022),thick:p=>mix(.0035,.008,ramp(1.665,1.735,p[1])),way:p=>p[1]>1.69?unit([.35,-.1,.9]):unit([0,-1,.45]),count:80,long:.04,wide:.008},
    [CUT.mop]:{grows:(p,a)=>max(above(false)(p,a),min((p[1]-1.683)/.02,(.8-abs(a))/.2)),thick:p=>mix(.0115,.018,ramp(1.655,1.735,p[1])),more:curtain(1.535,.097,.008),way:p=>p[2]<-.02&&p[1]>1.66?unit([p[0]*5+.35,-1,-.15]):unit([p[0]*5,-1+.6*ramp(1.72,1.765,p[1]),p[2]*5]),count:130,long:.08,wide:.0105,loose:.004,low:1.535},
  }
}
function haircuts(female:boolean,f:Field){
  const out:Mesh[]=[],all=cuts(female)
  for(const key of Object.keys(all)){
    const k=+key,c=all[k],mesh=new Mesh(),cards=new Mesh(),low=c.low??1.53
    const shell:Field=p=>{const g=c.grows(p,about(p));return f(p)-c.thick(p,about(p))*ramp(0,.7,g)+.006*ramp(.06,-.3,g)+(c.rough?c.rough*lump(p,150):0)*ramp(.2,.9,g)}
    const hull:Field=c.more?p=>smin(shell(p),c.more!(p)+(c.rough?c.rough*lump(p,140)*ramp(low,low+.07,p[1]):0),.02):shell
    const rig:Rig=p=>p[1]<1.5?[HEAD,CHEST,.75*ramp(1.52,1.42,p[1])]:[HEAD,HEAD,0]
    const press=(p:V):V=>p[1]>1.6?sub(settle(f,p,8),p):[0,0,0]
    const inside=(p:V)=>max(c.grows(p,about(p)),c.more?ramp(.012,-.002,c.more(p))*ramp(.003,.008,f(p))*2:-1)
    const grooves=(p:V)=>.9+.1*sin(p[0]*210+p[2]*170+4*sin(p[1]*18))
    solid(mesh,{f:hull,lo:[-.15,low-.03,-.14],hi:[.15,1.82,.2],cell:.0046,part:CUTS+k,rig,kind:KIND.hull,keep:p=>inside(p)>-.12,mark:p=>[clamp(inside(p),-1,1),0,0,0],bend:press,
      shade:p=>mix(.62,1,ramp(low,low+.1,p[1]))*grooves(p)*mix(.75,1,ramp(0,.6,inside(p)))})
    // Locks lie on it like tiles, and hang over its hem.
    const rng=dice(9001+k*77+(female?1:0)),lay=locks(cards,f,hull,rng)
    const seat=mesh.corners.filter(q=>q.mark![0]>.12)
    for(let i=0;i<c.count;i++){
      // Of a few places the one farthest from all others so far.
      const q=seat[Math.floor(rng()*seat.length)],t=i/c.count
      lay(q.p,CUTS+k,c.long*(.7+.6*rng()),c.wide*(.75+.5*rng()),.35+.65*rng(),(p)=>{const w=c.way(p);return unit(add(w,[sin(i*2.4+p[1]*40),0,cos(i*1.7+p[1]*36)],.13))},.0006+.0016*rng(),7,(c.loose??.0015)*rng(),.6)
    }
    // None of them in the face.
    for(let i=0;i<cards.index.length;i+=12*7){
      const own=cards.index.slice(i,i+12*7)
      if(own.some(v=>{const p=cards.corners[v].p;return p[2]<-.055&&p[1]<1.668&&abs(p[0])<.064||c.grows(p,about(p))<-.35&&p[2]<-.02&&p[1]>1.5}))cards.index.fill(0,i,i+12*7)
    }
    cards.index=cards.index.filter((_,i,l)=>{const k=i-i%3;return l[k]!==l[k+1]})
    const from=mesh.corners.length;for(const q of cards.corners)mesh.put({...q,shade:min(1,(q.shade??1)*1.06)})
    out.push(mesh);(mesh as any).cards=from;(mesh as any).extra=cards.index.map(i=>i+from)
  }
  return out
}

// ---- hats and hoods ---------------------------------------------------------------
function hats(mesh:Mesh,female:boolean,f:Field){
  const dome:Field=p=>smax(smin(f(p)-.0115,ball(p,[0,1.702,.016],[.086,.072,.102]),.02),1.668+.03*max(0,-p[2]-.02)-p[1],.006)
  solid(mesh,{f:dome,lo:[-.12,1.64,-.14],hi:[.12,1.82,.15],cell:.0045,part:HAT,rig:fixed(HEAD)})
  // A peak, bent down at its sides.
  const peak:Field=p=>{
    const y=1.682-4.2*p[0]**2+.16*(p[2]+.1),plan=hypot(p[0]/.073,(p[2]+.088)/.088)-1
    return smax(smax(abs(p[1]-y)-.003,plan*.06,.004),p[2]+.088,.004)
  }
  solid(mesh,{f:peak,lo:[-.09,1.62,-.2],hi:[.09,1.70,-.07],cell:.0034,part:BRIM,rig:fixed(HEAD)})
  const roll:Field=p=>{
    const y=1.690,d=dome([p[0],1.70,p[2]])
    return smax(abs(d-.0022)-.0038,abs(p[1]-y)-.0215,.006)+.0012*sin(about(p)*3+p[1]*20)
  }
  solid(mesh,{f:roll,lo:[-.13,1.655,-.15],hi:[.13,1.725,.15],cell:.0042,part:FOLD,rig:fixed(HEAD)})

  // A hood that lies on the back, and the same hood up.
  const lying:Field=p=>{
    const a=atan2(p[0],p[2]),front=ramp(1.9,3.0,abs(a)),c:V=[0,1.462-.052*front+.016*ramp(1.2,.2,abs(a)),.006]
    const collar=ring(p,c,.088-.012*front,.084+.004*front,.0165-.004*front)
    const pouch=ball(p,[0,1.425,.112],[.098,.066,.04])
    const d=smin(collar,pouch,.03)
    return smax(d,-ball(p,[0,1.497,.078],[.06,.04,.036]),.014)+.0022*sin(p[0]*70+p[1]*50)*ramp(.02,.08,p[2])
  }
  solid(mesh,{f:lying,lo:[-.15,1.33,-.13],hi:[.15,1.53,.18],cell:.0045,part:HOODIE,rig:fixed(CHEST)})
  // Two halves sewn from the brow to the neck, with room over the crown, slack
  // behind, and a turned rim round the face with a cord in it.
  const loose:Field=p=>{
    const a=atan2(p[0],p[2]),y=p[1]
    let d=smin(ball(p,[0,1.676,.020],[.107,.126,.136]),ball(p,[0,1.738,.118],[.030,.034,.040]),.075)
    d=smin(d,ball(p,[0,1.575,.014],[.097,.1,.112]),.05)
    d=smin(d,ball(p,[0,1.468,.014],[.117,.047,.108]),.045)
    // It sinks onto the collar in folds that run round the neck and up behind.
    const neck=exp(-(((y-1.522)/.036)**2))*ramp(-.10,-.04,p[2])
    const slack=exp(-(((y-1.60)/.06)**2))*ramp(.0,.08,p[2])
    return d-.0045*neck*sin(y*175+1.6*cos(a*1.5)+.8*sin(a*3))-.0035*slack*sin(y*88-abs(p[0])*62+1)-.0025*exp(-((p[0]/.007)**2))*ramp(1.52,1.6,y)*ramp(-.1,-.07,p[2])
  }
  /** Above zero where the face looks out. */
  const face_:Field=p=>smax(-.088+.018*exp(-(((p[1]-1.625)/.05)**2))-p[2],-ball(p,[0,1.598,-.165],[.066,.092,.118]),.02)
  const up:Field=p=>{
    const e=loose(p),out=face_(p)
    return smin(smax(abs(e+.0045)-.0045,out,.006),hypot(e+.0035,out+.007)-.0078,.005)
  }
  // Of its inside only what can be seen past the face is kept.
  solid(mesh,{f:up,lo:[-.14,1.42,-.15],hi:[.14,1.82,.19],cell:.0046,part:HOOD_UP,rig:p=>[HEAD,CHEST,ramp(1.60,1.48,p[1])],
    keep:p=>loose(p)>-.0045||face_(p)>-mix(.03,.12,ramp(1.57,1.64,p[1]))&&p[1]>1.55,shade:p=>loose(p)<-.0045?.5:1-.28*exp(-(((face_(p)+.0165)/.003)**2))})
  // A scarf over the head, tied under the chin.
  const cloth:Field=p=>{
    const a=abs(about(p)),[x,y,z]=p
    const e=smin(f(p)-.0125,ball(p,[0,1.56,.045],[.07,.1,.055]),.03)+.0012*sin(a*14+y*30)
    const edge=mix(1.712,1.60,ramp(.15,1.25,a))-.11*ramp(1.15,1.5,a),back=1.475+.03*abs(x)/.08
    let d=smax(smax(smax(e,-(e+.0085),.003),edge-y-.0,.008),back-y,.008)
    d=smax(d,-(z+.055+(y-1.6)*.1)*(y<1.6?1:0)-(y<1.6?0:9),.008)
    // The band under the jaw, the knot and two ends.
    for(const s of [-1,1]){
      d=smin(d,rod(p,[s*.078,1.60,-.022],[s*.045,1.525,-.058],.008,.007),.016)
      d=smin(d,rod(p,[s*.045,1.525,-.058],[0,1.5,-.078],.007,.0075),.01)
      d=smin(d,smax(rod(p,[s*.004,1.497,-.084],[s*.032,1.43,-.118],.007,.017),abs(z+.084+(1.497-y)*.5)-.0045,.006),.006)
    }
    return smin(d,ball(p,[0,1.5,-.084],[.0125,.0115,.0105]),.006)
  }
  solid(mesh,{f:cloth,lo:[-.12,1.40,-.15],hi:[.12,1.81,.15],cell:.0048,part:KERCHIEF,rig:p=>[HEAD,CHEST,.8*ramp(1.52,1.43,p[1])]})
}

// ---- shoes --------------------------------------------------------------------------
function shoes(mesh:Mesh,female:boolean){
  const k=female?.92:1
  for(const s of [-1,1]){
    const x0=s*(female?.088:.082),foot=s<0?L_FOOT:R_FOOT
    // In the foot's own frame: outward, up, towards the heel.
    const own=(p:V):V=>[(p[0]-x0)*s/k,p[1],(p[2])/k]
    const half=(z:number,slim:number)=>{const t=clamp((.078-z)/.285);return (mix(.031,.0335,ramp(0,.3,t))+.0135*ramp(.3,.68,t))*slim*sqrt(max(0,1-(2*t-1)**6))*(1-.28*ramp(.78,1,t))}
    const bow=(z:number)=>.009*ramp(-.02,-.15,z)-.012*ramp(-.14,-.21,z)
    const plan=(x:number,z:number,slim:number)=>max(abs(x-bow(z))-half(z,slim),abs(z+.0645)-.1425)*.85
    const lift=(z:number)=>.014*ramp(-.13,-.21,z)**1.3
    const ankle:Field=p=>hypot(p[0]/.036,(p[2]-.006)/.049)-1
    const upper=(slim:number,tall:number,low:number):Field=>q=>{
      const p=own(q),y=p[1]-lift(p[2]),neat=slim<1
      let d=ball([p[0]-bow(p[2]),y,p[2]],[.002,neat?.02:.026,neat?-.134:-.128],neat?[.038,.030,.078]:[.0455,.04,.078])
      d=smin(d,rod([p[0],y,p[2]],[.002,.04,-.1],[0,.083,-.022],.030*slim,.036*slim),.035)
      d=smin(d,ball([p[0],y,p[2]],[0,.05,.03],[.037*slim,.062,.046]),.025)
      d=smin(d,rod([p[0],y,p[2]],[0,.05,.006],[0,tall,.006],.038,.040*slim),.02)
      // The opening round the ankle, higher behind.
      d=smax(d,y-tall-.014*ramp(.0,.045,p[2])+.0,.006)
      d=smax(d,-max(ankle(p)*.03,(tall-.022)-y),.005)
      return smax(d,low-y,.004)
    }
    const base=(slim:number,thick:number,out:number,heel:number):Field=>q=>{
      const p=own(q),y=p[1]-lift(p[2])
      let d=smax(plan(p[0],p[2],slim)-out,abs(y-thick/2-.002)-thick/2,.005)
      if(heel)d=smax(d,-smax(y-thick+.006,abs(p[2]+.0)-.03-.0,.006),.004)
      return d
    }
    const lo:V=[x0-.075,-.004,-.225],hi:V=[x0+.075,.14,.10],rig=fixed(foot)
    solid(mesh,{f:upper(1,.098,.024),lo,hi,cell:.0036,part:SHOE,rig})
    solid(mesh,{f:base(1.04,.03,.0015,0),lo,hi,cell:.0036,part:SOLE,rig,shade:p=>mix(.7,1,ramp(.002,.016,p[1]))})
    solid(mesh,{f:upper(.93,.086,.014),lo,hi,cell:.0036,part:SMART,rig})
    solid(mesh,{f:base(.95,.019,.001,1),lo,hi,cell:.0036,part:SMART_SOLE,rig})
    // Laces, in the colour of the sole.
    const up=upper(1,.098,.024)
    for(let i=0;i<5;i++){
      const z=-.108+i*.0155
      const line:V[]=[-1,-.5,0,.5,1].map(u=>settle(up,[x0+u*.019*k,.12,(z+.004*u*(i%2?1:-1))*k],14))
      const lace:Field=p=>{let d=9;for(let j=1;j<5;j++)d=min(d,rod(p,line[j-1],line[j],.0024));return d}
      solid(mesh,{f:lace,lo:[x0-.03,.03,z*k-.014],hi:[x0+.03,.14,z*k+.014],cell:.0021,part:SOLE,rig,shade:()=>.97})
    }
  }
}

// ---- bags, and what a hand holds ------------------------------------------------------
function luggage(mesh:Mesh,female:boolean,cloth:number[]){
  const back:Field=p=>{
    const t=ramp(1.1,1.43,p[1]),q:V=[p[0]/mix(1,.84,t),p[1],p[2]+.018*t]
    let d=block(q,[0,1.215,.176],[.142,.205,.07],.05)-.004*sin(p[1]*30+p[0]*9)*.4
    d=smin(d,block(q,[0,1.125,.248],[.108,.095,.03],.026),.008)
    for(const s of [-1,1])d=smin(d,block(q,[s*.148,1.115,.17],[.014,.06,.05],.014),.01)
    return d
  }
  solid(mesh,{f:back,lo:[-.19,.98,.08],hi:[.19,1.46,.31],cell:.0075,part:PACK,rig:fixed(CHEST)})
  const loop:Field=p=>{const x=p[0]/.03,y=1.425+.022*sqrt(max(0,1-x*x));return max(hypot(p[1]-y,p[2]-.145)-.0045,abs(p[0])-.03)}
  solid(mesh,{f:loop,lo:[-.04,1.41,.13],hi:[.04,1.46,.16],cell:.004,part:PACK,rig:fixed(CHEST)})
  for(const s of [-1,1]){
    // Over the shoulder and under the arm, round to the bottom of the pack.
    const way=[
      // Where it runs, and which way is out of the body there.
      [.092,1.36,.03,0,.45,.9],[.096,1.40,.03,0,.85,.5],[.099,1.42,.02,.05,1,0],[.103,1.40,.0,.05,.8,-.6],[.108,1.35,0,.1,.25,-1],
      [.115,1.28,0,.2,0,-1],[.112,1.215,0,.5,0,-.87],[.07,1.165,0,.9,0,-.44],[.05,1.13,.01,1,0,.1],[.05,1.10,.02,.85,0,.52],[.06,1.08,.02,.6,0,.8],
    ]
    straps(mesh,cloth,PACK,KIND.strap,.0195)(56,.0095,t=>{
      const at=(t:number)=>{const k=spline(way,t),out=unit([k[3]*s,k[4],k[5]]),p:V=[k[0]*s,k[1],k[2]],hit=ray(mesh.ribs!,mesh.ribs!.index,add(p,out,.5),[-out[0],-out[1],-out[2]]);return {p:hit?.p??p,out}}
      const {p,out}=at(t),go=sub(at(min(1,t+.03)).p,at(max(0,t-.03)).p)
      return {at:p,out,side:unit(cross(go,out))}
    },[])
  }
  const q:Field=p=>{
    const y=p[1],w=mix(.128,.105,ramp(.9,1.08,y))
    let d=block([p[0]-.2+.03*ramp(1.0,1.1,y),y,p[2]],[0,.985,.012],[.034,.088,w],.03)
    return smin(d,block(p,[.236,1.005,.012],[.01,.062,w-.008],.009),.004)
  }
  // Behind the hip, out of the way of the arm.
  solid(mesh,{f:p=>q([p[0]+.012,p[1],p[2]-.075]),lo:[.12,.87,-.075],hi:[.27,1.10,.245],cell:.006,part:BAG,rig:p=>[HIPS,CHEST,ramp(.97,1.24,p[1])]})
  // Its strap, across the chest and the back to the other shoulder.
  const way=(front:number)=>(t:number)=>({at:[mix(.17,-.098,t),mix(1.06,1.452,t),0] as V,out:unit([mix(.55,-.12,ramp(0,.8,t)),.95*ramp(.72,1,t),-front]) as V,side:unit([.8,.55,0]) as V})
  for(const front of [1,-1])straps(mesh,cloth,BAG,KIND.strap,.0095)(30,.0075,way(front),[])
  // A telephone with rounded corners lies in the right hand.
  const x=female?.205:.221
  solid(mesh,{f:p=>block(p,[x-.0145,.744,-.079],[.0042,.075,.0365],.004)+0*p[0],lo:[x-.03,.66,-.125],hi:[x,.83,-.035],cell:.0031,part:PHONE,rig:fixed(12)})
}

/** Normals of corners that have been moved, from the faces round them. */
function relight(mesh:Mesh,list:number[]){
  const sum=new Map(list.map(k=>[k,[0,0,0] as V]))
  for(let i=0;i<mesh.index.length;i+=3){
    const t=[0,1,2].map(k=>mesh.index[i+k]);if(!t.some(k=>sum.has(k)))continue
    const [p,q,r]=t.map(k=>mesh.corners[k].p),n=cross(sub(q,p),sub(r,p))
    for(const k of t)if(sum.has(k))sum.set(k,add(sum.get(k)!,n))
  }
  for(const [k,n] of sum){const c=mesh.corners[k];if(len(n)>0)c.n=c.swell=unit(n)}
}
/** Cloth hangs across the chest from side to side, and falls from it. */
function bust(mesh:Mesh){
  const more=(p:V)=>{
    const u=abs(p[0]),y=p[1]-1.292,x=exp(-(((u-.064)/.05)**2)),h=exp(-((y/.052)**2))
    return .031*clamp(-p[2]/.1)*(mix(x,1,u<.064?.72:0)*(y<0?exp(-((y/.095)**2)):h)-x*h)
  }
  const moved:number[]=[]
  for(const m of [mesh,mesh.ribs!])m.corners.forEach((c,i)=>{
    if(![TOP,ZIP,SCARF].includes(c.part)||c.p[2]>-.03||c.rig[0]>=9)return
    const k=more(c.p);if(k<1e-5)return
    c.p=[c.p[0],c.p[1],c.p[2]-k];if(m===mesh&&c.part===TOP)moved.push(i)
  })
  relight(mesh,moved)
}
/** A rolled rib round the neck of the top. Shirt and collar come up from inside
 * it, so that two sheets never cross where one can see it. */
function neck(mesh:Mesh){
  const rim=mesh.rim!,cz=rim.reduce((s,c)=>s+c.p[2],0)/rim.length,turn=(p:V)=>atan2(p[0],-(p[2]-cz))
  const line=rim.map(c=>({a:turn(c.p),y:c.p[1],r:hypot(c.p[0],c.p[2]-cz)})).sort((a,b)=>a.a-b.a)
  const edge=(a:number)=>{
    let i=0;while(i<line.length&&line[i].a<a)i++
    const u=line[(i+line.length-1)%line.length],v=line[i%line.length],span=(v.a-u.a+2*PI)%(2*PI)||1,t=clamp(((a-u.a+2*PI)%(2*PI))/span)
    return {y:mix(u.y,v.y,t),r:mix(u.r,v.r,t)}
  }
  const moved:number[]=[]
  mesh.corners.forEach((c,i)=>{
    if(c.part!==SHIRT&&c.part!==COLLAR)return
    const e=edge(turn(c.p)),r=hypot(c.p[0],c.p[2]-cz),k=min(1,(e.r-.0052+1.1*max(0,c.p[1]-e.y-.001))/r)
    c.p=[c.p[0]*k,c.p[1],cz+(c.p[2]-cz)*k];moved.push(i)
  })
  relight(mesh,moved)
  const around=8,r=.0036,rows:number[][]=[]
  for(let j=0;j<=around;j++)rows.push(rim.map(c=>{
    const a=-j%around/around*2*PI,out=unit([c.p[0],0,c.p[2]-cz]),n=add(add([0,0,0],out,cos(a)),[0,1,0],-sin(a))
    return mesh.put({...c,p:add(add(c.p,out,-.0016),n,r),n,bend:undefined,shade:mix(.72,1,ramp(-1,.2,n[1]*.6+dot(n,out)))})
  }))
  mesh.weave(rows)
  const [a,b,c]=mesh.index.slice(-3).map(k=>mesh.corners[k])
  if(dot(cross(sub(b.p,a.p),sub(c.p,a.p)),a.n)<0){const k=mesh.index.length-rim.length*around*6;for(let i=k;i<mesh.index.length;i+=3)[mesh.index[i+1],mesh.index[i+2]]=[mesh.index[i+2],mesh.index[i+1]]}
}

/** Bare wrists: the forearm sinks into the hand, and the hand takes on the
 * forearm's shape and light before it ends, so that no edge shows. */
function join(mesh:Mesh,female:boolean,wrist:number){
  const size=female?.9:1
  const arm=(c:Corner)=>c.part===SKIN&&c.kind===KIND.cloth&&c.rig[0]>=9
  const axis=(p:V):V=>[sign(p[0])*(female?.205:.221),p[1],-.055]
  for(const c of mesh.corners.slice(0,wrist))if(arm(c)&&c.p[1]<.97){
    c.shade=mix(c.shade??1,.95,ramp(.97,.93,c.p[1]))
    const o=axis(c.p),x=(c.p[0]-o[0])/(.0285*size),z=(c.p[2]-o[2])/(.0345*size),k=1/hypot(x,z),t=ramp(.93,.90,c.p[1])
    c.p=[o[0]+(c.p[0]-o[0])*mix(1,k*.985,t),c.p[1],o[2]+(c.p[2]-o[2])*mix(1,k*.985,t)]
  }
  const skin:number[]=[];for(let i=0;i<mesh.index.length;i+=3)if(arm(mesh.corners[mesh.index[i]]))skin.push(...mesh.index.slice(i,i+3))
  for(const c of mesh.corners.slice(wrist)){
    c.shade=mix(c.shade??1,.95,ramp(.845,.9,c.p[1]))
    const t=ramp(.885,.912,c.p[1]);if(!t)continue
    const o=axis(c.p),d=unit([c.p[0]-o[0],0,c.p[2]-o[2]]),hit=ray(mesh,skin,o,d);if(!hit)continue
    c.p=lerp(c.p,add(hit.p,d,.0004-.0024*ramp(.914,.926,c.p[1])),t)
    c.n=unit(lerp(c.n,hit.n,t))
  }
}

// ---- a pair of eyes' worth of everything ------------------------------------------------
/** What is modelled above, or nobody wears any more. */
const OURS=new Set([...LEFT_OUT].filter(k=>![DRAPE,SHOPPER,CUP,SCREEN].includes(k)).concat([BELT,SHOE,SOLE,HAT,BRIM,FOLD,HOODIE,44,45]))
export const PARTS={SKIN,TOP,TROUSERS,SHOE,SOLE,SLEEVE,HAT,BRIM,FOLD,HOODIE,HOOD_UP,KERCHIEF,SMART,SMART_SOLE,PACK,BAG,PHONE,BEARD,GLASSES,LENS,DRAPE,SCARF}
export function street(female:boolean){
  const f=skull(female),all=new Mesh()
  const cloth=clothes(all,female,OURS)
  if(female)bust(all)
  neck(all)
  // The skirt's upper end is hidden, and its folds are coarse enough.
  head(all,female,false)
  // Badges lie flat.
  for(const c of all.corners)if(c.part===25&&c.kind===KIND.cloth){const hit=ray(all,cloth,[c.p[0],c.p[1],-.6],[0,0,1]);if(hit)c.p=[c.p[0],c.p[1],hit.p[2]-.0035+(c.p[2]>hit.p[2]-.001?.006:0)]}
  const wrist=all.corners.length;hands(all,female)
  join(all,female,wrist)
  hats(all,female,f)
  shoes(all,female)
  luggage(all,female,cloth)
  const groups=new Map<string,Mesh>()
  const split=(m:Mesh,index=m.index)=>{
    const renamed=new Map<number,number>()
    for(let i=0;i<index.length;i+=3){
      const c=m.corners[index[i]],key=(c.part===SLEEVE?TOP:c.part)+' '+c.kind;let g=groups.get(key);if(!g)groups.set(key,g=new Mesh())
      for(let k=0;k<3;k++){const a=index[i+k];let b=renamed.get(a);if(b===undefined)renamed.set(a,b=g.put(m.corners[a]));g.index.push(b)}
    }
  }
  split(all)
  for(const h of haircuts(female,f)){split(h);split(h,(h as any).extra)}
  return groups
}

// ---- how finely each is drawn -----------------------------------------------------------
/** Triangles for the nearest few and for everybody else, by garment and kind. */
const SHARE:Record<string,[number,number]>={
  '0 0':[460,60],'0 1':[2300,190],'0 2':[3600,460],'0 7':[440,56],'6 0':[4700,880],'7 0':[1700,360],'8 0':[1300,140],'9 0':[1800,130],
  '10 0':[90,20],'12 0':[60,16],'13 0':[700,120],'14 0':[700,100],'14 10':[1100,130],'21 10':[480,60],'15 0':[24,24],'16 0':[420,60],'17 0':[260,40],'18 0':[420,90],
  '19 6':[900,90],'20 0':[160,40],'21 0':[400,60],'22 0':[110,20],'23 0':[140,16],'25 0':[12,12],'26 0':[12,12],
  '31 0':[1000,190],'32 0':[520,80],'34 0':[520,90],'35 0':[640,90],'36 0':[460,90],'37 0':[420,90],'38 0':[300,64],'39 0':[84,48],'40 0':[200,40],'41 0':[12,12],
  '50 0':[2000,380],'51 0':[1500,210],'52 0':[760,120],'53 0':[460,90],
}
const care=(c:Corner)=>{
  if(c.part===BRIM)return 4
  // Where forearm and hand meet.
  if(c.part===SKIN&&c.rig[0]>=9&&c.p[1]>.88&&c.p[1]<.95)return 8
  // The hairline, above all over the face.
  if(c.kind===KIND.hull)return 1+(c.p[2]<-.02&&c.p[1]>1.6?7:1.5)*exp(-((c.mark![0]/.3)**2))
  // Hems are two sheets close together.
  if(c.part===TOP&&c.kind===KIND.cloth)return 1+7*(abs(c.p[0])>.165&&c.rig[0]>=9?ramp(1.25,1.24,c.p[1]):ramp(1.045,1.02,c.p[1]))
  if(c.part===SLEEVE)return 1+7*max(ramp(.95,.93,c.p[1]),ramp(1.205,1.212,c.p[1]))
  if(c.kind!==KIND.head)return 1
  const [x,y,z]=c.p;if(z>-.04||y<1.5)return y<1.5?.3:1
  const u=abs(x);return 1+5*exp(-(((u-.031)/.02)**2+((y-1.638)/.014)**2))+5*exp(-((u/.027)**2+((y-1.567)/.014)**2))+4*exp(-((u/.016)**2+((y-1.605)/.026)**2))+2*exp(-((u/.05)**2+((y-1.53)/.02)**2))
}
/** The two bodies of a sex: [near, far]. */
export function bodies(female:boolean){
  const groups=street(female),out=[new Mesh(),new Mesh()],list:string[]=[]
  for(const [key,m] of groups){
    const kind=Number(key.split(' ')[1]),hull=kind===KIND.hull,lock=kind===KIND.strand
    const want=hull?[1600,330]:lock?[1e9,0]:SHARE[key]??[400,60]
    // The simple one is made of the fine one.
    let t=m
    for(const k of [0,1]){
      if(!want[k])continue
      if(t.index.length/3>want[k])t=thin(t,want[k],care,k?1:.25)
      // The two sheets of a hood lie close: its light comes from what is left.
      if(key===HOOD_UP+' 0')relight(t,t.corners.map((_,i)=>i))
      const base=out[k].corners.length
      for(const c of t.corners)out[k].put(c)
      for(const i of t.index)out[k].index.push(base+i)
      if(!k)list.push(key+': '+t.index.length/3)
      else list[list.length-1]+=' / '+t.index.length/3
    }
  }
  return {near:out[0],far:out[1],list}
}
// Each sex takes a minute, so bake-crowd.mts has a process of its own for each.
if(process.send&&process.argv[2]==='--sex'){
  const {near,far,list}=bodies(process.argv[3]==='woman')
  process.send({near:{corners:near.corners,index:near.index},far:{corners:far.corners,index:far.index},list},()=>process.disconnect())
}
