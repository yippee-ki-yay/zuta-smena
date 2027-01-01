// The taxi's own rider, seen from the next seat. One body a sex, in the same
// standing pose and with the same bones and garments as the street's people, so
// the same wardrobe fits. The clothes come from src/people/model.ts, drawn much
// finer. Head, hands and hair are modelled here.
import * as T from 'three'
import {Body,torso,leg,arm,face} from '../../src/people/model.ts'

// The numbers of src/people/model.ts, whose names vanish when it is compiled.
const HIPS=0,CHEST=1,HEAD=2,L_THIGH=3,L_BICEP=9,L_HAND=13
const SKIN=0,NOSE=1,HAIR=3,TOP=6,TROUSERS=7,SLEEVE=11,LONG_HAIR=27,TIED_HAIR=28,BEARD=19,SHIRT=20,COLLAR=32,CUFF=38,LAPEL=33,HOODIE=13,BELT=24
/** Worn or carried in the street only, or modelled better below. */
const LEFT_OUT=new Set([SKIN,NOSE,2,HAIR,4,5,LONG_HAIR,TIED_HAIR,BEARD,42,14,15,21,22,26,31,39,40,41,44,45])
/** What the shader does with a corner. */
export const KIND={cloth:0,hand:1,head:2,strand:3,belt:4,veil:5,cap:6,ear:7,bun:8}

const {sin,cos,abs,min,max,exp,sqrt,PI,hypot,atan2,sign}=Math
type V=[number,number,number]
const clamp=(v:number,a=0,b=1)=>min(b,max(a,v)),mix=(a:number,b:number,t:number)=>a+(b-a)*t
const ramp=(a:number,b:number,v:number)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const add=(a:V,b:V,k=1):V=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const sub=(a:V,b:V):V=>add(a,b,-1),dot=(a:V,b:V)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=(a:V)=>hypot(...a)
const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a:V):V=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
const lerp=(a:V,b:V,t:number):V=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const turn=(v:V,axis:V,angle:number):V=>{
  const c=cos(angle),s=sin(angle),k=dot(axis,v)*(1-c),x=cross(axis,v)
  return [v[0]*c+x[0]*s+axis[0]*k,v[1]*c+x[1]*s+axis[1]*k,v[2]*c+x[2]*s+axis[2]*k]
}
/** Through every key, smoothly. */
function spline(keys:number[][],t:number){
  const n=keys.length-1,f=clamp(t)*n,i=min(n-1,Math.floor(f)),u=f-i
  const at=(k:number)=>keys[clamp(k,0,n)]
  return keys[0].map((_,c)=>{
    const [a,b,d,e]=[at(i-1)[c],at(i)[c],at(i+1)[c],at(i+2)[c]]
    return .5*(2*b+(d-a)*u+(2*a-5*b+4*d-e)*u*u+(3*b-a-3*d+e)*u*u*u)
  })
}
function dice(seed:number){let s=seed>>>0;return ()=>{s=(s+0x6d2b79f5)>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}

// ---- distances, in metres, below zero inside --------------------------------
type Field=(p:V)=>number
const smin=(a:number,b:number,k:number)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25}
const smax=(a:number,b:number,k:number)=>-smin(-a,-b,k)
const ball=(p:V,c:V,r:V)=>{
  const q:V=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]],k=len(q)
  const g=hypot(q[0]/r[0],q[1]/r[1],q[2]/r[2])
  return g<1e-9?-min(...r):k*(k-1)/g
}
const rod=(p:V,a:V,b:V,ra:number,rb=ra)=>{
  const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d))
  return len(sub(p,add(a,d,t)))-mix(ra,rb,t)
}
function slope(f:Field,p:V,e=5e-4):V{
  const d=(k:number)=>{const a=[...p] as V,b=[...p] as V;a[k]+=e;b[k]-=e;return (f(a)-f(b))/(2*e)}
  return [d(0),d(1),d(2)]
}
/** Move a point onto the surface. */
function settle(f:Field,start:V,steps=5,reach=1):V{
  let p=start
  for(let i=0;i<steps;i++){const g=slope(f,p),q=dot(g,g);if(q<1e-6)break;p=add(p,g,-clamp(f(p)/q,-.006,.006)*reach)}
  return p
}

// ---- the mesh: 52 bytes a corner --------------------------------------------
// Position, normal and kind, rig, swell and shade, bend, mark.
interface Corner{p:V;n:V;rig:[number,number,number];part:number;kind:number;swell?:V;shade?:number;bend?:number[];mark?:number[]}
export class Mesh{
  corners:Corner[]=[]
  index:number[]=[]
  put(c:Corner){return this.corners.push(c)-1}
  tri(a:number,b:number,c:number,flip=false){if(flip)this.index.push(a,c,b);else this.index.push(a,b,c)}
  /** Rows of corners that run around and close, or not. Faces look away from
   * the axis when a row runs from the front to +x and rows climb. */
  weave(rows:number[][],closed=true,flip=false){
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j],n=a.length
      for(let i=0;i<(closed?n:n-1);i++){const k=(i+1)%n;this.tri(a[i],b[i],b[k],flip);this.tri(a[i],b[k],a[k],flip)}
    }
  }
  /** Normals of the faces around each corner, for a range of them. */
  smooth(from=0,to=this.corners.length){
    const sum=new Map<number,V>()
    for(let i=0;i<this.index.length;i+=3){
      const [a,b,c]=[0,1,2].map(k=>this.index[i+k])
      if(a<from||a>=to)continue
      const [p,q,r]=[a,b,c].map(k=>this.corners[k].p),n=cross(sub(q,p),sub(r,p))
      for(const k of [a,b,c])sum.set(k,add(sum.get(k)??[0,0,0],n))
    }
    for(const [k,n] of sum)this.corners[k].n=unit(n)
  }
  bytes(){
    const b=Buffer.alloc(this.corners.length*52)
    const small=(v:number)=>clamp(Math.round(v*127),-127,127),fine=(v:number)=>clamp(Math.round(v*32767),-32767,32767)
    this.corners.forEach((c,i)=>{
      const o=i*52
      c.p.forEach((v,k)=>b.writeFloatLE(v,o+k*4))
      ;[...c.n,c.kind/16].forEach((v,k)=>b.writeInt16LE(fine(v),o+12+k*2))
      ;[c.rig[0],c.rig[1],Math.round(clamp(c.rig[2])*255),c.part].forEach((v,k)=>b.writeUInt8(v,o+20+k))
      ;[...(c.swell??[0,0,0]),c.shade??1].forEach((v,k)=>b.writeInt8(small(v),o+24+k))
      ;(c.bend??[0,0,0,0]).forEach((v,k)=>b.writeFloatLE(v,o+28+k*4))
      ;(c.mark??[0,0,0,0]).forEach((v,k)=>b.writeInt16LE(fine(v),o+44+k*2))
    })
    return b
  }
}

// ---- clothes ------------------------------------------------------------------
/** Smooth cloth bends over a longer stretch than the street's few rings allow. */
function bind(part:number,p:V,own:[number,number,number]):[number,number,number]{
  const [x,y]=p,s=x<0?0:2,limb=own[0]
  if(limb===HEAD||limb===CHEST&&own[1]===HEAD)return own
  if(limb>=L_BICEP||own[1]>=L_BICEP){
    const A=L_BICEP+s,B=A+1
    if(y<.905)return [B,L_HAND+s/2,part===SKIN?ramp(.875,.84,y):0]
    if(y<1.25)return [B,A,ramp(1.055,1.185,y)]
    return [A,CHEST,shoulder(p)]
  }
  if(limb>=L_THIGH||own[1]>=L_THIGH){
    const a=L_THIGH+(x<0?0:3)
    if(y>.72)return [a,HIPS,ramp(.845,.985,y)]
    if(y>.2)return [a+1,a,ramp(.435,.585,y)]
    return [a+2,a+1,own[0]===own[1]?0:ramp(.06,.14,y)]
  }
  if(y>1.3&&abs(x)>.09&&(part===TOP||part===SHIRT)){const c=mix(1,collar(p),ramp(1.335,1.395,y));return [CHEST,L_BICEP+s,1-c]}
  return [HIPS,CHEST,ramp(.97,1.3,y)]
}
/** How much of a point follows the chest and not the arm. The same for the
 * body and the sleeve where they meet, or they would part. */
const collar=([x,y]:V)=>max(1-ramp(.112,.2,abs(x)),.92*ramp(1.375,1.43,y))
const shoulder=(p:V)=>mix(0,collar(p),ramp(1.335,1.395,p[1]))
const ridge=(v:number)=>{const s=.5+.5*sin(v);return s*s*s}
/** Folds that are there in any pose, metres outward. */
function folds(part:number,p:V,a:number){
  const [x,y]=p,s=sign(x)
  if(part===TROUSERS){
    const knee=exp(-(((y-.5)/.09)**2)),ankle=exp(-(((y-.15)/.07)**2)),hip=exp(-(((y-.86)/.06)**2))
    return (.0042*knee+.0015)*(ridge(y*96+2.1*sin(a+s)+.8*sin(a*3))-.3)+.0044*ankle*(ridge(y*150+1.3*sin(a*2+s))-.3)+.003*hip*(ridge(y*80-a*3*s)-.3)
  }
  if(abs(x)>.17){
    const elbow=exp(-(((y-1.115)/.075)**2)),wrist=exp(-(((y-.93)/.05)**2)),arm=ramp(1.4,1.3,y)
    return arm*((.0042*elbow+.0011)*(ridge(y*120+1.9*sin(a*s+.5)+.7*sin(a*3))-.3)+.0034*wrist*(ridge(y*165+1.2*sin(a*2))-.3)+.002*(ridge(y*46+a*2*s)-.3))
  }
  const waist=ramp(1.22,1.05,y)*ramp(.91,.95,y),pit=exp(-(((abs(x)-.15)/.045)**2+((y-1.33)/.07)**2))
  const back=ramp(-.02,.05,p[2])
  return .0052*waist*(ridge(y*88+1.6*sin(a*2)+1.1*cos(a*5))-.3)+.0016*pit*(ridge((y-1.3)*45+abs(x)*55)-.3)
    +.0026*back*ramp(1.0,1.1,y)*ramp(1.44,1.3,y)*(ridge(y*41+4*cos(a*2))-.3)
}
class Fine extends Body{
  shadeOf:number[]=[]
  constructor(public allow:(slot:number)=>boolean){super(0)}
  override loft(p:any[],slot:number,skin:any,segments=12,edit?:any){
    if(!this.allow(slot))return
    // Blocks stay blocks.
    if(segments===4)return super.loft(p,slot,skin,segments,edit)
    const big=slot===TOP||slot===TROUSERS||slot===SLEEVE,rows=big?3:2,around=big?2:1.5
    const full=p.map(([y,r,d,x=0,z=0,ao=1]:number[])=>[y,r,d,x,z,ao]),dense:any[]=[]
    const n=(full.length-1)*rows
    for(let i=0;i<=n;i++){const v=spline(full,i/n);v[1]=max(v[1],.001);v[2]=max(v[2],.001);dense.push(v)}
    super.loft(dense,slot,skin,Math.round(segments*around),edit&&((x:number,y:number,z:number,a:number,j:number)=>edit(x,y,z,a,j/rows)))
  }
}
/** How far outside an upright body a point is, by its rows of half widths. */
const upright=(rows:number[][]):Field=>([x,y,z])=>{
  let i=1;while(i<rows.length-1&&rows[i][0]<y)i++
  const a=rows[i-1],b=rows[i],t=clamp((y-a[0])/(b[0]-a[0])),[r,d,cx,cz]=[1,2,3,4].map(k=>mix(a[k]??0,b[k]??0,t))
  const k=hypot((x-cx)/r,(z-cz)/d)
  return max((k-1)*min(r,d)*(.55+.45*k/max(k,1)),y-rows[rows.length-1][0])
}
function clothes(mesh:Mesh,female:boolean){
  const from=mesh.corners.length
  const body=new Fine(slot=>!LEFT_OUT.has(slot))
  torso(body,female);face(body,female)
  for(const s of [-1,1]){leg(body,s,female);arm(body,s,female)}
  // Bare forearms, the hands come later.
  const bare=new Fine(slot=>slot===SKIN)
  for(const s of [-1,1])arm(bare,s,female)
  const w=female?.8:.93,x0=female?.205:.221
  // The shoulder is one piece of cloth: body and sleeve both lie on the
  // surface that flows from one to the other.
  const trunk=upright(female?
    [[1.22,.15,.113],[1.3,.16,.116],[1.345,.162,.112],[1.392,.162,.104,0,.002],[1.424,.151,.094,0,.005],[1.447,.124,.082,0,.008],[1.468,.091,.071,0,.007],[1.487,.067,.062,0,.006]]:
    [[1.22,.171,.122],[1.32,.179,.123],[1.365,.182,.12],[1.402,.18,.112,0,.003],[1.43,.166,.1,0,.007],[1.452,.136,.085,0,.01],[1.471,.099,.074,0,.008],[1.488,.073,.065,0,.006]])
  const limb=upright([[1.117,.051*w,.058*w,x0,.015],[1.208,.054*w,.061*w,x0*.986,.011],[1.254,.056*w,.065*w,x0*.968,.004],[1.346,.055*w,.067*w,x0*.922,.001],[1.39,.054*w,.066*w,x0*.866,.002],[1.417,.044*w,.057*w,x0*.8,.004],[1.431,.016*w,.026*w,x0*.72,.006]])
  const shoulders:Field=([x,y,z])=>{const q:V=[abs(x),y,z];return smin(trunk(q),limb(q),.002+.05*ramp(1.31,1.4,y))}
  for(const [b,hands] of [[body,false],[bare,true]] as const){
    const base=mesh.corners.length,v=b.vertices,loose=new Set<number>(),ends=new Map<number,number>()
    for(let i=0;i<b.shade.length;i++){const k=b.rig[i*4+3];ends.set(k,max(ends.get(k)??0,v[i*3+1]))}
    for(let i=0;i<b.shade.length;i++){
      let p:V=[v[i*3],v[i*3+1],v[i*3+2]]
      const part=b.rig[i*4+3],own=[b.rig[i*4],b.rig[i*4+1],b.rig[i*4+2]] as [number,number,number]
      // The street's hands and the flat end of its arm.
      if(hands&&(own[0]===own[1]||p[1]<.872))loose.add(i)
      if(part===TOP&&p[1]>1.3&&p[1]<1.452&&abs(p[0])>.1){
        // The end of the sleeve stays tucked in under the body's cloth.
        const k=ramp(1.3,1.37,p[1])*ramp(.1,.125,abs(p[0]))*ramp(1.452,1.44,p[1])*(own[0]>=L_BICEP?ramp(0,.012,trunk(p)):1)
        if(shoulders(p)>-.03)p=lerp(p,settle(shoulders,p,8),k)
        // What is under the body's cloth goes deep enough never to show.
        const deep=(q:V)=>trunk([abs(q[0]),q[1],q[2]])
        if(own[0]>=L_BICEP&&deep(p)<.002)for(let n=0;n<4&&deep(p)>-.014;n++)p=add(p,slope(deep,p),-.5*(deep(p)+.016))
      }
      // The lower sleeve reaches a little way up inside the upper one, so that
      // no light shows through the elbow.
      if(part===SLEEVE&&p[1]>ends.get(part)!-.002){const s=sign(p[0]);p=[s*x0+(p[0]-s*x0)*.93,p[1]+.014,p[2]*.93]}
      const kind=KIND.cloth,rig=bind(part,p,own)
      mesh.put({p,n:[0,1,0],rig,part,kind,shade:part===SLEEVE?.99-.2*max(0,(x0-abs(p[0]))/.05):b.shade[i]/255})
    }
    for(let i=0;i<b.indices.length;i+=3){
      const t=[b.indices[i],b.indices[i+1],b.indices[i+2]]
      if(!t.some(k=>loose.has(k)))mesh.tri(base+t[0],base+t[1],base+t[2])
    }
    mesh.smooth(base)
    // Folds push out along the smooth surface.
    for(let i=0;i<b.shade.length;i++){
      const k=b.seams.get(i)??i,c=mesh.corners[base+i],wall=mesh.corners[base+k]
      if(hands)continue
      if(c.part===TOP||c.part===TROUSERS||c.part===SLEEVE||c.part===CUFF){
        const cx=c.part===TROUSERS||abs(c.p[0])>.17?sign(c.p[0])*(c.part===TROUSERS?.085:x0):0
        const a=atan2(c.p[0]-cx,-c.p[2]),f=folds(c.part,c.p,a)
        c.bend=[0,0,0,0];c.swell=wall.n
        ;(c as any).push=f*ramp(.07,.02,0)
      }
    }
    for(let i=0;i<b.shade.length;i++){
      const c:any=mesh.corners[base+i]
      if(c.push===undefined)continue
      c.p=add(c.p,mesh.corners[base+(b.seams.get(i)??i)].n,c.push)
      c.shade=clamp(c.shade*(1+c.push*38));delete c.push
    }
    mesh.smooth(base)
    for(let i=0;i<b.shade.length;i++)mesh.corners[base+i].swell=mesh.corners[base+(b.seams.get(i)??i)].n
  }
  return from
}

// ---- the head -------------------------------------------------------------------
export const SEAM=1.5655
function skull(female:boolean):Field{
  const m=female?0:1
  return p0=>{
    const p:V=[abs(p0[0]),p0[1],p0[2]],[x,y,z]=p
    let d=ball(p,[0,1.676,.006],[.0745+.0015*m,.0905,.0925])
    d=smin(d,ball(p,[0,1.622,-.02],[.0595+.003*m,.082,.07]),.03)
    // Jaw and chin.
    d=smin(d,rod(p,[.038+.009*m,1.574,-.01],[.012+.004*m,1.543,-.07],.0165+.002*m,.0155+.0015*m),.034)
    d=smin(d,ball(p,[0,1.5345,-.0805-.002*m],[.0165+.004*m,.0135+.0015*m,.0135]),.02)
    // Flesh of the cheeks, the bone above, and what holds the teeth.
    d=smin(d,ball(p,[.033+.002*m,1.59,-.05],[.0265,.034,.0325]),.03)
    d=smin(d,ball(p,[.045,1.6155,-.0605],[.0185,.0125,.0175]),.026)
    d=smin(d,ball(p,[0,1.5815,-.073],[.031,.0285,.0265]),.022)
    // Brow and temples.
    d=smin(d,rod(p,[.012,1.6555,-.0845],[.044,1.6595,-.069],.0062+.0022*m,.0055+.0015*m),.022)
    d=smax(d,-ball(p,[.099,1.68,-.06],[.022,.03,.032]),.03)
    d=smax(d,-ball(p,[0,1.5475,-.1075],[.0165,.0042,.0065]),.011)
    // Eyes: a hollow, and in it the lids over the ball.
    d=smax(d,-ball(p,[.0315,1.6405,-.1045],[.0185,.0115,.0118]),.02)
    d=smin(d,ball(p,[.031,1.638,-.0795],[.0165,.0122,.0133]),.0085)
    // Nose: bridge, tip, wings, nostrils.
    d=smin(d,rod(p,[0,1.65,-.0915],[0,1.6045,-.1095-.0025*m],.0058+.0012*m,.0076+.001*m),.018)
    d=smin(d,ball(p,[0,1.601,-.1115-.0025*m],[.0088+.001*m,.0079,.0088]),.009)
    d=smin(d,ball(p,[.0102+.001*m,1.5985,-.103],[.0066,.0062,.0098]),.007)
    d=smax(d,-ball(p,[.006,1.59,-.1095],[.0034,.0026,.0055]),.004)
    // The groove under the nose, then the lips.
    d=smax(d,-ball(p,[0,1.5805,-.1075],[.0027,.0075,.0045]),.005)
    const full=female?1.16:.9
    d=smin(d,ball(p,[.0062,1.5702,-.0915],[.0172,.0058*full,.0118+.0009*full]),.0048)
    d=smin(d,ball(p,[0,1.5598,-.09],[.0205,.0069*full,.0117+.001*full]),.0048)
    // Neck, with the two cords down to the collarbones.
    d=smin(d,rod(p,[0,1.42,.014],[0,1.585,.014],.0425+.0085*m,.0445+.0085*m),.018)
    d=smin(d,rod(p,[.012,1.445,-.027-.006*m],[.046+.004*m,1.565,.014],.0075,.009),.02)
    d=smin(d,ball(p,[0,1.425,.008],[.088,.032,.07]),.03)
    if(m)d=smin(d,ball(p,[0,1.5,-.0395],[.0075,.011,.0075]),.014)
    return d
  }
}
/** Height of the hairline around the head, from the brow (0) to the nape. */
function hairline(a:number,female:boolean){
  const f=female?0:.004
  const keys=[[0,1.7165+f],[.35,1.7155+f],[.62,1.707+f*2.5],[.9,1.688+f],[1.12,1.661],[1.32,1.625],[1.44,1.621],[1.56,1.6365],[1.78,1.63],[2.0,1.596],[2.4,1.567],[PI,1.557]]
  const t=min(PI,abs(a));let i=1;while(i<keys.length-1&&keys[i][0]<t)i++
  const [u,p]=keys[i-1],[v,q]=keys[i];return mix(p,q,ramp(u,v,t))
}
function shadeOf(f:Field,p:V,n:V){
  let s=0
  for(const d of [.002,.005,.01,.018,.03])s+=max(0,d-f(add(p,n,d)))*.016/d/d**.15
  return clamp(1-s*9.5,.35)
}
/** How far the jaw carries a point of the face, 0 to 1. */
function jaw([x,y,z]:V){
  const u=abs(x),open=sqrt(max(0,1-(u/.0235)**2)),below=SEAM+3*min(u,.03)**2-y
  const side=ramp(.082,.03,u)*ramp(.01,-.04,z)*ramp(1.485,1.515,y)
  return below<0?-.1*side*ramp(.014,0,-below)*open:side*mix(open,1,ramp(.0005,.014,below))
}
const drop=(k:number):V=>[0,-.0135*k,.0035*k]
function head(mesh:Mesh,female:boolean){
  const f=skull(female),front=(p:V)=>ramp(.02,-.05,p[2])
  // Columns crowd towards the face.
  const columns=92,turns=Array.from({length:columns},(_,i)=>{const t=i/columns*2-1;return PI*(.43*t+.57*t**3)})
  type Row=[y:number,rise:number,lip?:number]
  const rows:Row[]=[]
  for(let i=0;i<=24;i++)rows.push([1.53+.0125*i/24,-1.09*(1-i/24)**1.12])
  // Lids, lips and nose need the closest rows.
  for(let y=1.5442;y<SEAM-.0008;y+=.0018)rows.push([y,0])
  for(let i=0;i<=7;i++)rows.push([SEAM,0,i/7])
  for(let y=SEAM+.0013;y<1.604;y+=.0017)rows.push([y,0])
  for(let y=1.605;y<1.6225;y+=.0026)rows.push([y,0])
  for(let y=1.6235;y<1.664;y+=.0017)rows.push([y,0])
  for(let y=1.666;y<1.682;y+=.0038)rows.push([y,0])
  for(let i=1;i<=17;i++)rows.push([1.682,i/17*(PI/2-.02)])
  const grid:number[][]=[],at:V[][]=[]
  for(const [y0,rise] of rows)at.push(turns.map(a=>{
    const dir:V=[sin(a)*cos(rise),sin(rise),-cos(a)*cos(rise)],near=exp(-(((y0-SEAM)/.012)**2))
    let y=y0,p:V=[0,y,0],t=.01
    for(let pass=0;pass<2;pass++){
      // From outside in, to the outermost surface.
      t=.17
      const o:V=[0,y,-.02*ramp(1.566,1.54,y0)+.03*max(0,-rise)]
      for(let i=0;i<70;i++){const d=f(add(o,dir,t));if(d<2e-5)break;t-=max(d*.62,1e-5)}
      // Under the collar nobody sees where the neck ends.
      if(rise<0)t=min(t,(y-1.39)/-dir[1])
      p=add(o,dir,t)
      // Rows follow the line between the lips.
      if(near>.02&&!pass)y=y0+near*3*min(abs(p[0]),.03)**2*(p[2]<0?1:0)
      else break
    }
    return p
  }))
  // Rays graze the sides of the nose. Spread the corners evenly over it.
  for(let pass=0;pass<14;pass++){
    const old=at.map(l=>l.slice())
    for(let j=2;j<rows.length-2;j++){
      if([-1,0,1].some(k=>rows[j+k][2]!==undefined))continue
      for(let i=0;i<columns;i++){
        const p=old[j][i],w=.6*ramp(.034,.022,abs(p[0]))*ramp(-.075,-.085,p[2])*ramp(1.573,1.58,p[1])*ramp(1.662,1.65,p[1])
        if(w<=0)continue
        let m:V=[0,0,0];for(const q of [old[j-1][i],old[j+1][i],old[j][(i+1)%columns],old[j][(i+columns-1)%columns]])m=add(m,q,.25)
        at[j][i]=settle(f,lerp(p,m,w),2)
      }
    }
  }
  rows.forEach(([,,lip],j)=>{
    const line:number[]=[]
    for(let p of at[j]){
      const n=unit(slope(f,p)),shade=shadeOf(f,p,n)
      let bend=drop(jaw(p)),mark=[0,0,0,0]
      if(lip!==undefined){
        // The strip between the lips is closed in the standing pose. The jaw
        // pulls it open into the hollow of the mouth.
        const open=sqrt(max(0,1-(abs(p[0])/.0235)**2))*(p[2]<0?1:0),deep=sin(PI*clamp(lip))**.35
        p=[p[0],p[1]+(lip-.5)*.0005,p[2]]
        bend=add(drop((1-lip)*open),[0,0,.016*deep*open])
        mark=[1-lip,abs(p[0])/.0235*open+(1-open),open>0?1:0,0]
      }
      mark[3]=clamp((p[1]-hairline(atan2(p[0],-p[2]),female))/.06,-1,1)
      line.push(mesh.put({p,n,rig:blendNeck(p),part:SKIN,kind:KIND.head,shade,bend:[...bend,0],mark}))
    }
    grid.push(line)
  })
  mesh.weave(grid)
  const last=grid[grid.length-1],top:V=[0,0,0]
  top[1]=1.77;const p=settle(f,top,20),pole=mesh.put({p,n:[0,1,0],rig:[HEAD,HEAD,0],part:SKIN,kind:KIND.head,mark:[0,0,0,1]})
  last.forEach((k,i)=>mesh.tri(k,pole,last[(i+1)%last.length]))
  // Short hair lies on the same grid, a little above the skin. So does a beard.
  const shell=(part:number,thick:(p:V,a:number)=>number,inside:(p:V,a:number)=>number)=>{
    const sheet=grid.map((line,j)=>line.map((k,i)=>{
      const c=mesh.corners[k],p=at[j][i],a=atan2(p[0],-p[2]),d=inside(p,a)
      if(rows[j][2]!==undefined&&abs(p[0])<.03&&p[2]<0||d<-.25)return -1
      const q=add(p,c.n,thick(p,a)*ramp(-.1,.5,d)+.0004)
      return mesh.put({p:q,n:c.n,rig:c.rig,part,kind:KIND.cap,shade:.62+.38*ramp(0,.5,d),bend:[...(part===BEARD?c.bend!.slice(0,3):sub(p,q)),0],mark:[clamp(d),part===BEARD?1:0,0,0]})
    }))
    const first=mesh.index.length
    for(let j=1;j<sheet.length;j++)for(let i=0;i<columns;i++){
      const k=(i+1)%columns,q=[sheet[j-1][i],sheet[j][i],sheet[j][k],sheet[j-1][k]]
      if(min(...q)>=0){mesh.tri(q[0],q[1],q[2]);mesh.tri(q[0],q[2],q[3])}
    }
    if(part!==BEARD){
      const pp=add(p,[0,thick(p,0),0]),e=mesh.put({p:pp,n:[0,1,0],rig:[HEAD,HEAD,0],part,kind:KIND.cap,mark:[1,0,0,0],bend:[...sub(p,pp),0]}),l=sheet[sheet.length-1]
      l.forEach((k,i)=>mesh.tri(k,e,l[(i+1)%l.length]))
    }
    return first
  }
  const puffed=(p:V,a:number)=>female?.004+.005*ramp(1.66,1.73,p[1]):mix(.0022,.0105,ramp(1.66,1.735,p[1]))
  shell(HAIR,puffed,(p,a)=>(p[1]-hairline(a,female))/.03)
  if(!female)shell(BEARD,(p)=>.0042+.0035*exp(-(((p[1]-1.53)/.02)**2)),(p,a)=>{
    // Cheeks down to the throat, and around the mouth.
    const u=abs(a),edge=mix(1.5775,1.632,ramp(.42,1.3,u)),low=mix(1.513,1.548,ramp(.5,1.6,u))
    const mouth=hypot(p[0]/.026,(p[1]-SEAM)/.0095)-1
    const lip=p[1]>SEAM&&abs(p[0])<.03?ramp(1.589,1.584,p[1])*2-1:1
    return min((edge-p[1])/.014+(p[1]>SEAM&&abs(p[0])<.034?1.4:0),(p[1]-low)/.012,mouth*2.2,(1.42-u)/.1,lip*1.2)
  })
  ears(mesh,f)
  return {f,puffed}
}
const blendNeck=(p:V):[number,number,number]=>[CHEST,HEAD,ramp(1.47,1.56,p[1]-.25*min(0,p[2]+.03))]
function ears(mesh:Mesh,skull:Field){
  for(const s of [-1,1]){
    const rings=17,n=34,rows:number[][]=[],from=mesh.corners.length
    const middle=settle(skull,[s*.08,1.607,.006],12)
    const out=unit([s,.04,-.42]),up=unit(sub([0,1,.16],[out[0]*dot([0,1,.16],out),out[1]*dot([0,1,.16],out),out[2]*dot([0,1,.16],out)])),back=unit(cross(out,up)).map(v=>v*s*-1) as V
    for(let j=0;j<=rings;j++){
      const row:number[]=[],t=j/rings
      for(let i=0;i<n;i++){
        const a=i/n*2*PI,c=cos(a),q=sin(a)
        // From the hollow out to the rim, over it and back to the head.
        const rho=t<.8?t/.8:1-.35*((t-.8)/.2),over=max(0,(t-.8)/.2)
        const lobe=exp(-((a-PI)**2)/.25)
        const h=.0305-.002*lobe,w=.0185*(1-.28*lobe)*(1+.1*c)
        const y=c*h*rho,z=q*w*rho
        const front=ramp(.2,-.9,q)
        const helix=.0062*exp(-(((rho-.9)/.1)**2))*(1-.8*lobe)*(1-.6*front)
        const inner=.0052*exp(-(((rho-.55)/.13)**2))*ramp(-.3,.5,q)*(1-lobe)
        const concha=-.0062*exp(-((y+.002)**2)/.00011-((z+.003)**2)/.00006)
        const tragus=.0052*exp(-((y+.0035)**2)/.00003-((z+.0125)**2)/.000022)
        const lift=.007+.0085*ramp(-.9,.9,q)*rho+(helix+inner)*(1-over)+concha+tragus+.0022*lobe*(rho<.9?1:0)-over*.013
        const p=add(add(add(middle,up,y),back,z),out,lift-.0035)
        row.push(mesh.put({p,n:out,rig:[HEAD,HEAD,0],part:SKIN,kind:KIND.ear,shade:clamp(.95+(lift-.012)*34,.35),mark:[0,0,0,-1]}))
      }
      rows.push(row)
    }
    mesh.weave(rows,true,s>0)
    mesh.smooth(from)
  }
}

// ---- hands ------------------------------------------------------------------------
function hands(mesh:Mesh,female:boolean){
  const size=female?.9:1,slim=female?.9:1
  // In the hand's own frame: k out of the back of the hand, d towards the
  // fingertips, z towards the little finger. It hangs beside the thigh.
  const palm=(p:V)=>{
    const [k,d,z]=p
    const t=clamp(d/.088),hw=mix(.0255,.0385,ramp(0,.62,t))*mix(1,.95,ramp(.8,1,t)),ht=mix(.0195,.0135,ramp(.1,.9,t))*slim
    const q=(abs(k/ht)**2.5+abs((z+.001)/(hw*slim))**2.5)**(1/2.5)
    return max((q-1)*ht*.8,d-.08+.011*ramp(.008,.03,z))
  }
  const names=[[-.0292,.0785,.0735,.0086],[-.0098,.0815,.0805,.0089],[.0094,.0785,.0745,.0084],[.0273,.0705,.0595,.0074]]
  const shares=[0,.47,.77,1],still=[.16,.3,.2],shut=[1.05,1.35,.75]
  interface Finger{line:V[];closed:V[];angle:number[];closedAngle:number[];r:number;long:number}
  const chain=(z:number,d:number,long:number,bends:number[],fan:number)=>{
    const points:V[]=[],angles:number[]=[];let p:V=[.001,d-.014,z],a=0
    const steps=22
    for(let i=0;i<=steps;i++){
      const s=i/steps
      points.push(p)
      // Each joint turns over a short stretch.
      a=bends.reduce((sum,b,j)=>sum+b*ramp([.13,.47,.77][j]-.07,[.13,.47,.77][j]+.07,s),0)
      angles.push(a)
      p=add(p,[-sin(a),cos(a)*cos(fan),sin(fan)*cos(a)],(long+.014)/steps)
    }
    return {points,angles}
  }
  const fingers:Finger[]=names.map(([z,d,long,r],j)=>{
    const fan=(z+.001)*2.6,a=chain(z,d,long,still.map(v=>v*(1+j*.13)),fan),b=chain(z,d,long,shut,fan*.3)
    return {line:a.points,closed:b.points,angle:a.angles,closedAngle:b.angles,r:r*slim*1.06,long}
  })
  const radius=(f:Finger,s:number)=>{
    const joint=1+.075*(exp(-(((s-.47)/.05)**2))+.7*exp(-(((s-.77)/.045)**2)))
    return f.r*mix(1.12,.84,s)*joint*sqrt(max(.0004,1-max(0,(s-.9)/.1)**2.4))
  }
  const near=(line:V[],p:V)=>{let d=9;for(let i=1;i<line.length;i++){d=min(d,len(sub(p,lerp(line[i-1],line[i],clamp(dot(sub(p,line[i-1]),sub(line[i],line[i-1]))/dot(sub(line[i],line[i-1]),sub(line[i],line[i-1])))))))}return d}
  const thumbLine:V[]=Array.from({length:19},(_,i)=>spline([[-.004,.012,-.016],[-.009,.03,-.03],[-.0135,.05,-.0435],[-.0175,.068,-.0525],[-.0215,.085,-.0565],[-.026,.1005,-.0575]],i/18) as V)
  const thumbShut:V[]=Array.from({length:19},(_,i)=>spline([[-.004,.012,-.016],[-.01,.03,-.029],[-.018,.049,-.0395],[-.0285,.064,-.0405],[-.0375,.0745,-.03],[-.041,.0815,-.0155]],i/18) as V)
  const thumb=(s:number)=>(.0118*(1-.26*s)*(1+.06*exp(-(((s-.66)/.07)**2))))*slim*sqrt(max(.0004,1-max(0,(s-.9)/.1)**2.4))
  const field:Field=p=>{
    let d=palm(p)
    // The ball of the thumb, the heel, and the knuckles on the back.
    d=smin(d,ball(p,[-.0085,.033,-.0215],[.0125*slim,.027,.0145]),.014)
    d=smin(d,ball(p,[-.0075,.034,.018],[.011*slim,.028,.013]),.012)
    for(const [z,at,,r] of names)d=smin(d,ball(p,[.0062*slim,at-.006,z],[.0078*slim,.0105,r*.92]),.007)
    for(const f of fingers)d=smin(d,near(f.line.slice(0,8),p)-f.r*1.06,.0055)
    d=smin(d,near(thumbLine.slice(0,9),p)-.0112*slim,.011)
    // Into the wrist and the forearm, which is as thick as the bare arm.
    const w=ramp(.02,-.03,p[1]),thin=1-.55*ramp(-.005,.06,p[1]),q=hypot(p[0]/mix(.0188,.0285,w),(p[2]-.002*w)/mix(.0255,.0345,w))/thin
    return smin(d,max((q-1)*.02*thin,p[1]-.06),.012)
  }
  for(const s of [-1,1]){
    const x0=s*(female?.205:.221),b=L_HAND+(s<0?0:1),flip=s<0
    const place=([k,d,z]:V):V=>[x0+s*k*size,.85-d*size,-.057+z*size]
    const wayOut=([k,d,z]:V):V=>[s*k,-d,z]
    const put=(p:V,shut:V,angle:number,mark:number[],lie:number)=>{
      const q=lie>0?lerp(p,settle(field,p,7),lie):p,at=place(q),n=wayOut(unit(slope(field,q)))
      const go=sub(place(add(q,sub(shut,p))),at)
      const rig:[number,number,number]=[L_BICEP+1+(s<0?0:2),b,1-ramp(.845,.882,at[1])]
      return mesh.put({p:at,n,rig,part:SKIN,kind:KIND.hand,shade:clamp(.35+.65*shadeOf(field,q,unit(slope(field,q)))),bend:[...go,-s*angle],mark})
    }
    // Palm and wrist.
    const m=40,rows:number[][]=[]
    const from=mesh.corners.length
    const spots:V[][]=[]
    for(let j=0;j<=26;j++){
      const d=j<25?mix(-.032,.0815,j/24):.0825,tight=j>=24?[.8,.4,.03][j-24]:1
      spots.push(Array.from({length:m},(_,i)=>{
        const a=i/m*2*PI,dir:V=[cos(a),0,sin(a)],o:V=[0,min(d,.081),-.002]
        let t=.07
        for(let n=0;n<60;n++){const v=field(add(o,dir,t));if(v<2e-5)break;t-=max(v*.7,1e-5)}
        const p=add(o,dir,t*tight);p[1]=d;return p
      }))
    }
    // Even out the corners between the fingers and at the thumb.
    for(let pass=0;pass<10;pass++){
      const old=spots.map(l=>l.slice())
      for(let j=6;j<24;j++)for(let i=0;i<m;i++){
        let c:V=[0,0,0];for(const q of [old[j-1][i],old[j+1][i],old[j][(i+1)%m],old[j][(i+m-1)%m]])c=add(c,q,.25)
        spots[j][i]=settle(field,lerp(old[j][i],c,.5),2)
      }
    }
    for(const line of spots)rows.push(line.map(p=>put(p,p,0,[0,0,0,0],0)))
    // Rows go down here, so the faces turn the other way round.
    mesh.weave(rows,true,!flip)
    const digit=(line:V[],closed:V[],radiusAt:(s:number)=>number,long:number,angle:(i:number)=>number,out:(i:number)=>V,outShut:(i:number)=>V,wide:number)=>{
      const n=16,rings:number[][]=[],l=line.length-1,start=mesh.corners.length
      for(let i=0;i<=l;i++){
        const u=i/l,row:number[]=[]
        const along=(w:V[],i:number)=>unit(sub(w[min(l,i+1)],w[max(0,i-1)]))
        const [t,tc]=[along(line,i),along(closed,i)]
        const o=out(i),side=unit(cross(t,o)),oc=outShut(i),sc=unit(cross(tc,oc))
        const r=max(radiusAt(u),.0003)
        for(let k=0;k<n;k++){
          const a=k/n*2*PI,c=cos(a),q=sin(a)
          // Pads below are fuller, nails above flatter.
          const flat=c>0?1-.1*ramp(.7,.9,u):1+.06*ramp(.75,.9,u)
          const p=add(add(line[i],o,c*r*flat),side,q*r*wide),z=add(add(closed[i],oc,c*r*flat),sc,q*r*wide)
          const nail=(u-.845)/.13
          const lie=ramp(.36,.2,u)
          const e=put(p,z,angle(i),[clamp(q*1.28,-1,1),clamp(nail,-1,1),clamp(c,-1,1),u],lie)
          if(lie<1){const corner=mesh.corners[e],own=unit(add(add([0,0,0],o,c),side,q));corner.n=unit(lerp(wayOut(own),corner.n,lie));corner.shade=clamp(.82+.18*c+.1*u)}
          row.push(e)
        }
        rings.push(row)
      }
      mesh.weave(rings,true,!flip)
      const tip=mesh.corners[rings[l][0]],e=mesh.put({...tip,p:place(line[l]),n:wayOut(unit(sub(line[l],line[l-1]))),mark:[0,1,0,1],bend:[...sub(place(closed[l]),place(line[l])),-s*angle(l)]})
      rings[l].forEach((k,i)=>mesh.tri(k,rings[l][(i+1)%n],e,flip))
    }
    for(const f of fingers)digit(f.line,f.closed,u=>radius(f,u),f.long,i=>f.closedAngle[i]-f.angle[i],i=>[cos(f.angle[i]),sin(f.angle[i]),0],i=>[cos(f.closedAngle[i]),sin(f.closedAngle[i]),0],.97)
    digit(thumbLine,thumbShut,thumb,.1,()=>0,i=>unit([.72,.1,-.69]),i=>unit(lerp([.72,.1,-.69],[-.1,.45,-.9],ramp(4,14,i))),1.02)
  }
}

// ---- hair -------------------------------------------------------------------------
/** Flat locks, each of a dozen hairs that the shader cuts out of it. */
function hair(mesh:Mesh,female:boolean,f:Field){
  const rng=dice(female?7719:4421)
  // Neck, shoulders and chest, which long hair lies on.
  const body:Field=p=>smin(f(p),min(ball(p,[0,1.37,.012],[.185,.088,.105]),ball(p,[0,1.25,.0],[.17,.2,.118])),.02)
  const lock=(root:V,part:number,long:number,wide:number,layer:number,way:(p:V,v:number)=>V,lift:number,steps=14,loose=0)=>{
    let p=settle(f,root,12)
    const scalp=p,path:V[]=[],outs:V[]=[],step=long/steps
    let last:V=[0,0,0]
    for(let i=0;i<=steps;i++){
      const v=i/steps,n=unit(slope(body,p)),high=lift*ramp(0,.16,v)+.0008+loose*v*v
      // Stay above whatever is below.
      const d=body(p),far=high+.003+.07*ramp(1.668,1.615,p[1])
      if(d<high)p=add(p,n,high-d);else if(d>far)p=add(p,n,(far-d)*.9)
      path.push(p);outs.push(n)
      let w=way(p,v);w=unit(add(w,n,-dot(w,n)*(p[1]>1.6||body(p)<high+.004?1:0)))
      w=i?unit(lerp(last,w,.6)):w;last=w
      p=add(p,w,step)
    }
    const seed=rng()*2-1,rows:number[][]=[],head:[number,number,number]=[HEAD,HEAD,0]
    for(let i=0;i<=steps;i++){
      const v=i/steps,t=unit(sub(path[min(steps,i+1)],path[max(0,i-1)]))
      const side=unit(cross(t,outs[i])),w=wide*(.7+.5*sin(PI*min(1,v*1.25)))*(1-.45*v*v),row:number[]=[]
      for(const u of [-1,0,1]){
        const q=add(add(path[i],side,u*w),outs[i],u?-.16*w:0),n=unit(add(outs[i],side,u*.55))
        const low=q[1]<1.5&&part===LONG_HAIR?[HEAD,CHEST,.75*ramp(1.52,1.42,q[1])] as [number,number,number]:head
        const s=settle(f,q,6),flat=q[1]>1.6?sub(s,q):[0,0,0]
        row.push(mesh.put({p:q,n,rig:low,part,kind:KIND.strand,shade:mix(.5,1,ramp(0,.3,v))*mix(.68,1,layer),bend:[...flat,0],mark:[u,v,seed,long/.4]}))
      }
      rows.push(row)
    }
    mesh.weave(rows,false)
    return scalp
  }
  const from=(a:number,y:number):V=>{const r=y>1.7?sqrt(max(0,1-((y-1.676)/.092)**2)):1;return [sin(a)*.08*r,y,.004-cos(a)*.097*r]}
  const down:V=[0,-1,0],wave=(p:V,a:number):V=>[.12*sin(p[1]*38+a),0,.1*cos(p[1]*31+a*2)]
  if(female){
    // A parting on the left. Hair falls from it to both sides, behind the
    // temples, then straight down with a soft wave.
    const part=-.018
    for(let layer=0;layer<3;layer++){
      const n=[46,44,34][layer]
      for(let i=0;i<n;i++){
        const t=(i+.3+.4*rng())/n,s=i%2?1:-1,z=mix(-.072,.075,t**.9),x=part+s*(.003+.004*rng())
        const top:V=[x,1.79,z],ph=rng()*6
        const fall=(p:V,v:number):V=>{
          const face=p[2]<-.03&&p[1]<1.735&&p[1]>1.6?ramp(-.03,-.075,p[2]):0
          const out=ramp(1.72,1.755,p[1])
          return unit(add(add([s*(.5+1.7*out),-1+.5*out,.08*(1-t)+1.1*face+.1*out],wave(p,ph),.8),[0,0,p[1]<1.56&&p[2]<.02?.35:0]))
        }
        lock(top,LONG_HAIR,mix(.43,.38,t)*(.9+.17*rng()),.0125+.005*rng(),layer/2,fall,.0075+.0045*layer,18,.004*rng())
      }
    }
    // From the crown over the back.
    for(let layer=0;layer<2;layer++)for(let i=0;i<26;i++){
      const a=PI+(i/25-.5)*3.1,ph=rng()*6
      lock([sin(a)*.03,1.79,.02-cos(a)*.035],LONG_HAIR,.4*(.88+.2*rng()),.0145,layer,(p)=>unit(add(add([sin(a)*.8*ramp(1.7,1.76,p[1]),-1+.7*ramp(1.72,1.765,p[1]),-cos(a)*ramp(1.69,1.765,p[1])],wave(p,ph),.8),[0,0,0])),.0095+.0055*layer,18,.005*rng())
    }
    // Combed back into a knot.
    const knot:V=[0,1.668,.108]
    for(let i=0;i<84;i++){
      const a=(i/84*2-1)*2.9,y=hairline(a,true)+.004+(i%3)*.016*rng(),root=from(a,y),to=len(sub(knot,root))
      lock(root,TIED_HAIR,to*1.16,.0105,.45+.5*rng(),(p,v)=>{const g=unit(sub(knot,p));return unit(add(g,[0,.75*(1-v)*ramp(1.75,1.69,p[1]),0]))},.0052+.002*(i%3)*.5,12)
    }
    const rows:number[][]=[],start=mesh.corners.length
    for(let j=0;j<=18;j++){
      const b=-PI/2+PI*j/18,row:number[]=[]
      for(let i=0;i<26;i++){
        const a=i/26*2*PI,tw=.0022*sin(a*3+b*4)+.0012*sin(a*7-b*5)
        const r=.031+tw,q:V=[sin(a)*cos(b)*r,sin(b)*(r-.002),-cos(a)*cos(b)*r*.84]
        row.push(mesh.put({p:add(add(knot,[0,.004,.018]),q),n:unit(q),rig:[HEAD,HEAD,0],part:TIED_HAIR,kind:KIND.bun,shade:.72+tw*90,mark:[a/PI-1,b,.3,0]}))
      }
      rows.push(row)
    }
    mesh.weave(rows);mesh.smooth(start)
    // The bride's veil, from the crown down the back.
    const veil:number[][]=[],v0=mesh.corners.length
    for(let j=0;j<=34;j++){
      const v=j/34,row:number[]=[]
      for(let i=0;i<=44;i++){
        const u=i/44*2-1,a=PI+u*mix(1.15,1.75,ramp(.1,.45,v))
        const y=1.772-.5*v,k=ramp(0,.2,v)
        let p:V=[sin(a)*mix(.02,.102,k)*(1+.5*ramp(.3,1,v)),y,.02-cos(a)*mix(.03,.105,k)*(1+.28*ramp(.35,1,v))]
        const fold=.006*ramp(.1,.5,v)*sin(u*19+1.5*sin(v*4))
        const g=unit(slope(body,p)),d=body(p),high=.019+.006*v+fold;if(d<high)p=add(p,g,high-d)
        else p=add(p,g,fold)
        row.push(mesh.put({p,n:g,rig:p[1]<1.5?[HEAD,CHEST,.8*ramp(1.52,1.4,p[1])]:[HEAD,HEAD,0],part:LONG_HAIR,kind:KIND.veil,mark:[u,v,0,0]}))
      }
      veil.push(row)
    }
    mesh.weave(veil,false,true);mesh.smooth(v0)
  }else{
    // Short, combed aside from a parting, and a longer top for some.
    for(let layer=0;layer<2;layer++)for(let i=0;i<88;i++){
      const a=(i*2.399963)%(2*PI)-PI,r=sqrt((i+.5)/88),y=1.779-.072*r*r
      const root:V=[sin(a)*.074*r,y,-.002-cos(a)*.088*r],ph=rng()*6
      lock(root,HAIR,.034+.012*rng(),.0095,.35+.6*layer,p=>unit([.75+.2*sin(ph),-.12,(p[2]<-.02?-.55:.5)+.2*cos(ph)]),.0085+.0025*layer,6,.002)
    }
    for(let i=0;i<70;i++){
      const a=(i/70*2-1)*PI,y=hairline(a,false)+.006+.045*rng()
      if(abs(a)<1)continue
      lock(from(a,y),HAIR,.03,.009,.4+.5*rng(),()=>unit([0,-1,.45]),.0028,5,.0006)
    }
    for(let i=0;i<64;i++){
      const u=i/64*2-1,back=(i*.618)%1
      lock([u*.052,1.775,mix(-.078,.03,back)],LONG_HAIR,.075+.03*rng(),.0115,.4+.6*rng(),(p,v)=>unit([.65,mix(.55,-.35,v),mix(-.35,.9,v)]),.0135+.005*rng(),9,.004)
    }
  }
}

/** The belt over shoulder and lap, where it lies in the car. */
function belt(mesh:Mesh){
  const shoulder=[[.625,1.069,.416],[.585,1.055,.3],[.53,1.035,.17],[.475,.985,.075],[.425,.915,.01],[.365,.83,-.028],[.285,.725,-.035],[.2,.635,-.005],[.147,.6,.035],[.12,.53,.1]]
  const lap=[[.15,.612,.04],[.205,.632,-.025],[.27,.645,-.058],[.35,.65,-.07],[.43,.645,-.06],[.5,.62,-.025],[.55,.56,.06],[.584,.445,.196]]
  for(const [knots,side] of [[shoulder,[-.019,.014,-.005]],[lap,[0,.022,-.008]]] as [number[][],V][]){
    const rows:number[][]=[],n=46,from=mesh.corners.length
    for(let i=0;i<=n;i++){
      const p=spline(knots,i/n) as V
      // It lies on a slim chest; the picture lets it out for coats and bellies.
      p[2]+=.05*Math.sin(PI*i/n)**.7
      rows.push([-1,-.9,0,.9,1].map(u=>mesh.put({p:add(add(p,side,u),[0,0,abs(u)===1?.0016:0]),n:[0,0,-1],rig:[0,0,0],part:14,kind:KIND.belt,mark:[u,i/n,0,0]})))
    }
    mesh.weave(rows,false,true);mesh.smooth(from)
  }
}

export function rider(female:boolean){
  const mesh=new Mesh()
  clothes(mesh,female)
  const marks:[string,number][]=[['clothes',mesh.index.length/3]]
  const {f}=head(mesh,female);marks.push(['head',mesh.index.length/3])
  hands(mesh,female);marks.push(['hands',mesh.index.length/3])
  hair(mesh,female,f);marks.push(['hair',mesh.index.length/3])
  belt(mesh)
  return {mesh,marks}
}
