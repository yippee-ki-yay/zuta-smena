import {CURB,TILE,mix,random,type Heights} from '../geo'
import type {Lamp} from '../lighting'
import type {Builder,P} from '../mesh'
import type {Collider} from '../physics'
import {CHANNEL,END,START,bearing,bed,faceAt,gaps,passage,place,railTop,wing,type Gap} from './ground'
import {at} from './track'

// Bridges, walls and the tunnel mouth of the railway west of the station.
// Shapes and colours follow street photographs; sizes that a photograph cannot
// give are estimated from people, kerbs and cars beside them.

type Spot=[s:number,r:number]
interface Site {ox:number;oz:number;b:Builder;f:Builder;land:Heights;lamps:Lamp[];collide:(c:Collider)=>void}
const here=(t:Site,s:number,r=0)=>{const [x,z]=place(s,r);return x>=t.ox&&z>=t.oz&&x<t.ox+TILE&&z<t.oz+TILE}
/** Street level and bank level beside a wall. */
const street=(t:Site,s:number,r:number)=>{const [x,z]=place(s,r);return t.land.at(x,z,1)}
const bank=(t:Site,s:number,r:number)=>{const [x,z]=place(s,r);return t.land.at(x,z,2)+CURB}
const between=(a:Spot,b:Spot,t:number):Spot=>[mix(a[0],b[0],t),mix(a[1],b[1],t)]

interface Look {wall:number;groove:number;cap:number}
const GREY:Look={wall:0x9fa8ae,groove:0x7d868c,cap:0xc4c5bf}
const SAND:Look={wall:0xb0a89c,groove:0x90887f,cap:0xc6bba8}
const RAW:Look={wall:0xa3a8aa,groove:0xa3a8aa,cap:0x8d8c87}
/** A retaining wall with upright ribs between smooth ends. `into` is the
 * direction of the earth behind it along the line. */
function wall(t:Site,a:Spot,b:Spot,top:(p:Spot)=>number,look:Look,into:number,id:string,ribs=true){
  const [ax,az]=place(...a),[bx,bz]=place(...b),length=Math.hypot(bx-ax,bz-az)
  const end=ribs?.55:0,n=ribs?Math.round((length-2*end)/.25)|1:Math.ceil(length/2.5)
  const stops=[0,...Array.from({length:n+1},(_,i)=>(end+(length-2*end)*i/n)/length),1]
  for(let i=1;i<stops.length;i++){
    if(stops[i]-stops[i-1]<1e-6)continue
    const p=between(a,b,stops[i-1]),q=between(a,b,stops[i]),u=stops[i-1]*length,v=stops[i]*length
    const y=top(p),w=top(q),g=street(t,...p)-.4,h=street(t,...q)-.4
    t.b.quad(at(...p,g),at(...p,y),at(...q,w),at(...q,h),ribs&&i>1&&i<stops.length-1&&i%2?look.groove:look.wall,3,[u,0,v,y-g],.8)
  }
  // The coping, and the end of the wall at the foot of the bank.
  const steps=Math.max(1,Math.round(length/4))
  for(let i=0;i<steps;i++){
    const p=between(a,b,i/steps),q=between(a,b,(i+1)/steps),y=top(p),w=top(q)
    const p2:Spot=[p[0]+into*.45,p[1]],q2:Spot=[q[0]+into*.45,q[1]]
    t.b.quad(at(...p,y),at(...p2,y),at(...q2,w),at(...q,w),look.cap)
    t.b.quad(at(...p2,y),at(...p2,y-.9),at(...q2,w-.9),at(...q2,w),look.wall)
  }
  for(const e of [a,b])t.b.quad(at(...e,street(t,...e)-.4),at(...e,top(e)),at(e[0]+into*.45,e[1],top(e)),at(e[0]+into*.45,e[1],street(t,...e)-.4),look.wall)
  const foot=Math.min(street(t,...a),street(t,...b))
  t.collide({kind:'wall',id,x1:ax,z1:az,x2:bx,z2:bz,y:foot-.3,height:Math.max(top(a),top(b))-foot+1.2,thickness:.4})
}
/** Loose painted strokes: they read as tags without spelling anything. */
function tag(f:Builder,seed:number,p:(u:number,h:number)=>P,width:number,height:number,col:number,bold=.07){
  const rng=random(seed),letters=Math.max(2,Math.round(width/height/.75)),w=width/letters
  for(let l=0;l<letters;l++){
    let u=(l+.12)*w,h=rng()*height
    for(let j=0;j<4;j++){
      const v=(l+.08+rng()*.86)*w,k=j%2?rng()*height*.4:height*(.6+rng()*.4),d=Math.hypot(v-u,k-h)||1
      const x=-(k-h)/d*bold/2,y=(v-u)/d*bold/2
      f.quad(p(u+x,h+y),p(v+x,k+y),p(v-x,k-y),p(u-x,h-y),col)
      u=v;h=k
    }
  }
}

const DEPTH=1.9,OUT=5.25
/** The deck: two box beams under a slab, with an overhanging pale fascia. */
function deck(t:Site,g:Gap,look:{fascia:number;beam:number}){
  const spans=6,S=(k:number,r:number,over=0)=>{
    const a=faceAt(g.a,r)-over,b=faceAt(g.b,r)+over
    return a+(b-a)*k
  }
  const strip=(r:number,h:number,q:number,v:number,col:number,over=0,ao=1)=>{
    for(let i=0;i<spans;i++){
      const s=S(i/spans,r,over),e=S((i+1)/spans,r,over),m=S(i/spans,q,over),n=S((i+1)/spans,q,over)
      t.b.quad(at(s,r,railTop(s)+h),at(m,q,railTop(m)+v),at(n,q,railTop(n)+v),at(e,r,railTop(e)+h),col,3,[s,0,e,Math.hypot(q-r,v-h)],ao)
    }
  }
  strip(-4.95,-.5,4.95,-.5,look.beam)
  for(const k of [-1,1]){
    strip(k*OUT,-1,k*OUT,.25,look.fascia,1.4)
    strip(k*OUT,.25,k*4.95,.25,look.fascia,1.4)
    strip(k*4.95,.25,k*4.95,-.5,look.fascia,1.4)
    strip(k*OUT,-1,k*4.05,-1,look.fascia,1.4,.7)
    strip(k*4.05,-1,k*4.05,-DEPTH,look.beam,0,.8)
    strip(k*4.05,-DEPTH,k*.3,-DEPTH,look.beam,0,.7)
    strip(k*.3,-DEPTH,k*.3,-.7,look.beam,0,.5)
    for(const e of [0,1]){
      const s=S(e,k*OUT,1.4),m=S(e,k*4.95,1.4),y=railTop(s)
      t.b.quad(at(s,k*OUT,y-1),at(s,k*OUT,y+.25),at(m,k*4.95,y+.25),at(m,k*4.95,y-1),look.fascia)
    }
    // Joints between the cast panels.
    const from=S(0,k*OUT,1.4),to=S(1,k*OUT,1.4),n=Math.round((to-from)/1.05)
    for(let i=1;i<n;i++){
      const s=mix(from,to,i/n),y=railTop(s)
      t.f.quad(at(s-.012,k*(OUT+.012),y-1),at(s-.012,k*(OUT+.012),y+.25),at(s+.012,k*(OUT+.012),y+.25),at(s+.012,k*(OUT+.012),y-1),0xa5a59f)
    }
    parapet(t,from,to,k)
  }
  strip(-.3,-.7,.3,-.7,0x4b4d4b)
}
const WHITE=0xe6e8e4
/** White bar railing, with mesh screens behind it above the lanes. */
function parapet(t:Site,from:number,to:number,k:number){
  const r=k*5.17,line=(s:number,h:number,o=0)=>at(s,r-k*o,railTop(s)+.25+h)
  const bays=Math.round((to-from)/2.1)
  for(let i=0;i<bays;i++){
    const s=mix(from,to,i/bays),e=mix(from,to,(i+1)/bays)
    for(const h of [.1,.75])t.b.quad(line(s,h-.025),line(s,h+.025),line(e,h+.025),line(e,h-.025),WHITE)
    t.b.quad(line(s-.03,0),line(s-.03,.78),line(s+.03,.78),line(s+.03,0),WHITE)
    for(let j=1;j<12;j++){const d=mix(s,e,j/12);t.f.quad(line(d-.011,.1),line(d-.011,.75),line(d+.011,.75),line(d+.011,.1),WHITE)}
  }
  const panel=1.35,total=22*panel+2.7,start=(from+to-total)/2
  for(let i=0;i<22;i++){
    const s=start+i*panel+(i>=(k<0?10:12)?2.7:0),e=s+panel
    if(i===0||i===(k<0?10:12))t.b.quad(line(s-.03,0,.16),line(s-.03,1.92,.16),line(s+.03,1.92,.16),line(s+.03,0,.16),WHITE)
    t.b.quad(line(e-.03,0,.16),line(e-.03,1.92,.16),line(e+.03,1.92,.16),line(e+.03,0,.16),WHITE)
    for(const h of [.06,1.88])t.b.quad(line(s,h-.025,.16),line(s,h+.025,.16),line(e,h+.025,.16),line(e,h-.025,.16),WHITE)
    for(let j=1;j<8;j++){const d=mix(s,e,j/8);t.f.quad(line(d-.007,.06,.16),line(d-.007,1.88,.16),line(d+.007,1.88,.16),line(d+.007,.06,.16),WHITE)}
    for(let j=1;j<9;j++){const h=.06+j*.202;t.f.quad(line(s,h-.007,.16),line(s,h+.007,.16),line(e,h+.007,.16),line(e,h-.007,.16),WHITE)}
  }
}
/** Both ends of a bridge: the abutment and its two splayed wing walls. */
function ends(t:Site,g:Gap,look:Look,name:string,ribs=true){
  for(const [i,face] of [g.a,g.b].entries()){
    const into=i?1:-1,front=(r:number):Spot=>[faceAt(face,r),r]
    wall(t,front(-g.half),front(g.half),([s])=>railTop(s)-.52,look,into,name+i,ribs)
    for(const k of [-1,1]){
      const [a,b]=wing(g,face,k)
      wall(t,a,b,([s,r])=>{
        const u=s+into*.3
        return Math.max(street(t,s,r)+.9,Math.min(railTop(s)-.55,bank(t,u,r)+.3))
      },look,into,name+i+k,ribs)
    }
  }
}
function pier(t:Site,s:number,r:number,yaw:number,w:number,l:number,round:boolean,look:Look,id:string){
  const [x,z]=place(s,r),foot=t.land.at(x,z,1)-.3,top=railTop(s)-DEPTH,ux=Math.sin(yaw),uz=-Math.cos(yaw)
  const p=(u:number,v:number,y:number):P=>[x+ux*u-uz*v,y,z+uz*u+ux*v]
  // Outline, seen from above: ribbed long sides and smooth ends.
  const ring:[number,number][]=[],h=w/2,m=l/2-(round?h:0)
  for(const k of [1,-1]){
    for(let j=0;j<=8;j++)ring.push([k*(m-.12)*(1-j/4)*(round?1:.93),k*-h])
    if(round)for(let j=1;j<6;j++){const a=Math.PI*j/6;ring.push([-k*(m+Math.sin(a)*h),-k*Math.cos(a)*h])}
    else ring.push([-k*m,-k*h])
  }
  if(!round)ring.push([m,-h])
  ring.forEach(([u,v],i)=>{
    const [c,d]=ring[(i+1)%ring.length],long=Math.abs(v-d)<.01
    if(Math.hypot(c-u,d-v)<.01)return
    t.b.quad(p(u,v,foot),p(u,v,top),p(c,d,top),p(c,d,foot),long&&i%2?look.groove:look.wall,3,[0,0,Math.hypot(c-u,d-v),top-foot],.8)
  })
  t.collide({kind:'box',id,x,y:foot,z,width:w,length:l,height:top-foot,heading:yaw})
}

function omladinskih(t:Site){
  const g=gaps.omladinskih,s=957
  if(!here(t,s))return
  deck(t,g,{fascia:0xdfe5ea,beam:0x7f898e})
  ends(t,g,GREY,'omladinskih')
  for(const r of [-2.3,2.3])pier(t,s,r,bearing(s)+Math.PI/2,1.1,2.2,false,GREY,'omladinskih-pier'+r)
  const y=street(t,s,-9)
  const [a,b]=wing(g,g.b,-1),on=(f:number,h0:number)=>(u:number,h:number):P=>{const q=between(a,b,f+u/14);return at(q[0]-.03,q[1],y+h0+h)}
  tag(t.f,51,on(.12,.9),2.6,.8,0x2b2c2e);tag(t.f,52,on(.36,1.1),1.7,.6,0x33343a);tag(t.f,53,on(.52,.7),1.5,.5,0x9c3b34)
  const [c,d]=wing(g,g.a,1),far=(u:number,h:number):P=>{const q=between(c,d,.2+u/14);return at(q[0]+.03,q[1],y+1+h)}
  tag(t.f,54,far,2.4,.7,0x2d3140)
}
function tosin(t:Site){
  const g=gaps.tosin,s=1740.1
  if(!here(t,s))return
  deck(t,g,{fascia:0xd8cfbe,beam:0x9b9183})
  ends(t,g,SAND,'tosin')
  for(const r of [-2.4,2.4])pier(t,s+.63*r,r,bearing(s)+Math.PI/2-Math.atan(.63),1.2,2.4,true,{wall:0xa69d88,groove:0x8b826f,cap:0},'tosin-pier'+r)
  const y=street(t,1722,0),on=(from:number,h0:number)=>(u:number,h:number):P=>{const r=from+u;return at(faceAt(g.a,r)+.03,r,y+h0+h)}
  tag(t.f,61,on(-3.6,.8),4.6,1.5,0xe9e6dd,.13);tag(t.f,62,on(1.8,1),2.2,.7,0x30313a)
}

/** The new underpass for Bulevar umetnosti. Its concrete is finished; there
 * is no street yet, so a fence closes the site. */
function umetnosti(t:Site){
  const g=gaps.umetnosti,s=564
  const fence=([p,q]:[Spot,Spot],id:string)=>{
    const [ax,az]=place(...p),[bx,bz]=place(...q),n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/3.5))
    for(let i=0;i<n;i++){
      const a=between(p,q,i/n),b=between(p,q,(i+1)/n)
      if(!here(t,...between(a,b,.5)))continue
      const y=(u:Spot)=>{const [x,z]=place(...u);return t.land.at(x,z)+CURB}
      const l=(k:number,h:number):P=>{const u=between(a,b,k);return at(...u,mix(y(a),y(b),k)+h)}
      for(const k of [.01,.99])t.b.quad(l(k-.008,0),l(k-.008,2.05),l(k+.008,2.05),l(k+.008,0),0xaeb3b3,14)
      for(const h of [.18,1.1,2])t.b.quad(l(.01,h-.02),l(.01,h+.02),l(.99,h+.02),l(.99,h-.02),0xaeb3b3,14)
      for(let j=1;j<14;j++)t.f.quad(l(j/14-.0015,.18),l(j/14-.0015,2),l(j/14+.0015,2),l(j/14+.0015,.18),0xaeb3b3,14)
      const [x,z]=place(...a);t.f.box(x,y(a)+.07,z,.7,.14,.24,0x8f8d86,bearing(a[0]))
    }
    if(here(t,...between(p,q,.5)))t.collide({kind:'wall',id,x1:ax,z1:az,x2:bx,z2:bz,y:street(t,...p)-.3,height:2.5,thickness:.1})
  }
  for(const k of [-1,1]){
    const r=k*28.5
    fence([[536,r],[594,r]],'umetnosti-fence'+k)
    fence([[536,r],[536,k*22]],'umetnosti-fence-a'+k)
    fence([[594,r],[594,k*22]],'umetnosti-fence-b'+k)
    // Water-filled barriers across the way in.
    for(let i=0;i<7;i++){
      const d=556+i*2.1,q=k*30.2
      if(!here(t,d,q))continue
      const [x,z]=place(d,q),y=t.land.at(x,z)+CURB,a=bearing(d),col=i%2?0xc98f92:0xe9e9e6
      t.b.box(x,y+.2,z,.5,.4,1.95,col,a);t.b.box(x,y+.58,z,.22,.44,1.95,col,a,0,false)
    }
  }
  if(!here(t,s))return
  ends(t,g,RAW,'umetnosti',false)
  const soffit=railTop(s)-2.45,top=bed(s)+CURB,h=g.half
  const quad=(a:P,b:P,c:P,d:P,col:number,u:number,v:number,ao=1)=>t.b.quad(a,b,c,d,col,3,[0,0,u,v],ao)
  // Earth over the slab, the slab itself, and its stepped edge.
  for(let i=0;i<4;i++){
    const a=mix(g.a[0],g.b[0],i/4),b=a+10
    for(const k of [-1,1])t.b.quad(at(a,0,bed(a)+CURB),at(a,k*h,bed(a)+CURB),at(b,k*h,bed(b)+CURB),at(b,0,bed(b)+CURB),0x9c8a6a)
    quad(at(a,-h,soffit),at(b,-h,soffit),at(b,h,soffit),at(a,h,soffit),0x9d9c96,10,26,.75)
    for(const k of [-1,1]){
      const e=k*(h+.35),c=top+.62
      quad(at(a,k*h,soffit),at(a,k*h,top-.15),at(b,k*h,top-.15),at(b,k*h,soffit),0xa3a8aa,10,1.4)
      quad(at(a,e,top-.15),at(a,e,c),at(b,e,c),at(b,e,top-.15),0x9a9993,10,.8)
      quad(at(a,k*h,top-.15),at(a,e,top-.15),at(b,e,top-.15),at(b,k*h,top-.15),0x8d8c87,10,.35)
      quad(at(a,e,c),at(a,k*(h-.05),c),at(b,k*(h-.05),c),at(b,e,c),0x7f7e79,10,.4)
      quad(at(a,k*(h-.05),c),at(a,k*(h-.05),top-.1),at(b,k*(h-.05),top-.1),at(b,k*(h-.05),c),0x9a9993,10,.7)
    }
  }
  for(const [i,m] of [550.55,564.15,577.75].entries()){
    const y=street(t,m,0)-.3
    for(const o of [-.55,.55]){
      quad(at(m+o,-h,y),at(m+o,-h,soffit),at(m+o,h,soffit),at(m+o,h,y),0xa3a8aa,26,soffit-y,.8)
      // Narrow openings along the wall.
      for(let r=-11.25;r<12;r+=1.5){
        const c=m+o*1.02,q=y+2.55
        t.b.quad(at(c,r-.17,q),at(c,r-.17,q+1),at(c,r+.17,q+1),at(c,r+.17,q),0x343432)
      }
    }
    for(const k of [-1,1])quad(at(m-.55,k*h,y),at(m-.55,k*h,soffit),at(m+.55,k*h,soffit),at(m+.55,k*h,y),0xb0afa9,1.1,soffit-y)
    const [ax,az]=place(m,-h),[bx,bz]=place(m,h)
    t.collide({kind:'wall',id:'umetnosti-wall'+i,x1:ax,z1:az,x2:bx,z2:bz,y,height:soffit-y,thickness:1.1})
  }
  // The site cabin.
  const [x,z]=place(541,26.5),y=t.land.at(x,z)+CURB
  t.b.box(x,y+1.35,z,2.4,2.5,6,0x3f6d96,bearing(541));t.b.box(x,y+2.66,z,2.55,.12,6.15,0xd8dad7,bearing(541))
  t.collide({kind:'box',id:'umetnosti-cabin',x,y,z,width:2.4,length:6,height:2.6,heading:bearing(541)})
}

/** The foot tunnel at the halt, with stairs up the bank beside each mouth. */
function subway(t:Site){
  const {south,north,half,face,reach}=passage,mid=(south+north)/2
  if(!here(t,mid))return
  const col=0xd9d8d1,s=(r:number)=>r<0?south:north
  const floor=street(t,mid,0)+CURB,roof=floor+2.6
  for(const k of [-half,half])t.b.quad(at(south+k,-face,floor-.2),at(south+k,-face,roof),at(north+k,face,roof),at(north+k,face,floor-.2),0xbdbcb5,3,[0,0,21,2.8],.7)
  t.b.quad(at(south-half,-face,roof),at(south+half,-face,roof),at(north+half,face,roof),at(north-half,face,roof),0x9a9993,3,[0,0,4,21],.7)
  t.b.quad(at(south-half,-face,floor),at(north-half,face,floor),at(north+half,face,floor),at(south+half,-face,floor),0x8f8e88,2,[0,0,21,4],.8)
  for(const r of [-5,5]){
    const c=mix(south,north,(r+face)/(2*face)),[x,z]=place(c,r)
    t.b.quad(at(c-.5,r-.1,roof-.03),at(c+.5,r-.1,roof-.03),at(c+.5,r+.1,roof-.03),at(c-.5,r+.1,roof-.03),0xfff1d6,12)
    t.lamps.push({x,y:roof-.1,z,warm:false,reach:6})
  }
  for(const k of [-1,1]){
    const c=s(k),r=k*face,over=bank(t,c,r)+.35
    // The headwall round the opening, then the walls that hold the slope.
    t.b.quad(at(c-half,r,roof),at(c-half,r,over),at(c+half,r,over),at(c+half,r,roof),col,3,[0,0,4,over-roof])
    t.b.quad(at(c-half,r,over),at(c-half,r-k*.35,over),at(c+half,r-k*.35,over),at(c+half,r,over),col)
    const [ax,az]=place(c-half,r),[bx,bz]=place(c+half,r)
    t.collide({kind:'wall',id:'subway'+k,x1:ax,z1:az,x2:bx,z2:bz,y:floor-.4,height:over-floor+1.2,thickness:.4})
    for(const side of [-1,1]){
      let far=face
      while(far<reach&&bank(t,c+side*2.4,k*far)>floor+.35)far+=.5
      wall(t,[c+side*half,r],[c+side*half,k*far],([p,q])=>Math.max(floor+.9,bank(t,p+side*.3,q)+.3),{wall:col,groove:col,cap:0xe5e4dd},side,'subway'+k+side,false)
    }
    stairs(t,c+k*4.4,k)
  }
}
function stairs(t:Site,s:number,k:number){
  const top=railTop(s)+.5,from=7.6
  let toe=from
  while(toe<24&&bank(t,s,k*toe)>street(t,s,k*toe)+CURB+.05)toe+=.25
  const foot=street(t,s,k*toe)+CURB,n=Math.round((top-foot)/.32),p=(r:number,d:number,y:number)=>at(s+d,k*r,y)
  // Two real steps are drawn as one: nobody comes nearer than the pavement.
  for(let i=0;i<n;i++){
    const r=mix(from,toe+.4,i/n),e=mix(from,toe+.4,(i+1)/n),y=mix(top,foot,i/n),w=mix(top,foot,(i+1)/n)
    t.f.quad(p(r,-1.1,y),p(e,-1.1,y),p(e,1.1,y),p(r,1.1,y),0xc3c1b8)
    t.f.quad(p(e,-1.1,y),p(e,-1.1,w),p(e,1.1,w),p(e,1.1,y),0x96948c)
  }
  for(const d of [-1.2,1.2]){
    const a=p(from,d,top+.95),b=p(toe+.4,d,foot+.95)
    t.b.tube(a,b,.03,0x9da3a2,4)
    t.b.quad(p(from,d,top-1),p(from,d,top+.1),p(toe+.4,d,foot+.1),p(toe+.4,d,foot-.6),0xb3b1a8)
    for(let i=0;i<=5;i++){const q=(h:number)=>p(mix(from,toe+.4,i/5),d,mix(top,foot,i/5)+h);t.f.tube(q(0),q(.95),.025,0x9da3a2,4)}
  }
}

/** Where the line enters the hill. */
function portal(t:Site){
  if(!here(t,END))return
  const y=railTop(END),floor=bed(END),W=CHANNEL,col=0xa7a59c
  const crown=(r:number)=>Math.max(y+7.7,bank(t,END+1,r)+.4)
  // A flat arch: upright sides to 4 m, then half an ellipse.
  const arch:[number,number][]=[[-4.9,floor],[-4.9,y+4]]
  for(let j=1;j<10;j++){const a=Math.PI*(1-j/10);arch.push([4.9*Math.cos(a),y+4+2.7*Math.sin(a)])}
  arch.push([4.9,y+4],[4.9,floor])
  const s=END-.05
  for(let i=1;i<arch.length;i++){
    const [r,h]=arch[i-1],[q,v]=arch[i]
    if(q-r>.01)t.b.quad(at(s,r,h),at(s,r,crown(r)),at(s,q,crown(q)),at(s,q,v),col,3,[r,h,q,crown(q)])
    // Lining, black at its far end, and a proud ring round the mouth.
    t.b.quad(at(s,r,h),at(s,q,v),at(END+7.4,q,v),at(END+7.4,r,h),0x55534e,3,[0,0,3,7],.8)
    const o=(p:[number,number]):[number,number]=>[p[0]*1.1,p[1]>y+4?y+4+(p[1]-y-4)*1.18:p[1]]
    const [a,b]=o(arch[i-1]),[c,d]=o(arch[i])
    t.b.quad(at(s-.12,r,h),at(s-.12,a,b),at(s-.12,c,d),at(s-.12,q,v),0xc3c1b8)
  }
  t.b.quad(at(END+7.4,-5,floor),at(END+7.4,-5,y+7),at(END+7.4,5,y+7),at(END+7.4,5,floor),0x0b0b0c)
  for(const k of [-1,1]){
    // The front continues into the slope beside the channel.
    for(const [r,q] of [[4.9,W],[W,8],[8,10.5]]){
      const g=r<W?floor:Math.min(bank(t,END-.5,k*r),bank(t,END-.5,k*q))-.6
      t.b.quad(at(s,k*r,g),at(s,k*r,crown(k*r)),at(s,k*q,crown(k*q)),at(s,k*q,g),col,3,[r,g,q,crown(k*q)])
    }
    const n=6
    for(let i=0;i<n;i++){
      const a=END-14+14*i/n,b=END-14+14*(i+1)/n,u=bank(t,a,k*(W+.4))+.35,v=bank(t,b,k*(W+.4))+.35
      t.b.quad(at(a,k*W,floor-.3),at(a,k*W,u),at(b,k*W,v),at(b,k*W,floor-.3),col,3,[a,0,b,u-floor],.8)
      t.b.quad(at(a,k*W,u),at(a,k*(W+.45),u),at(b,k*(W+.45),v),at(b,k*W,v),0xc3c1b8)
      t.b.quad(at(a,k*(W+.45),u),at(a,k*(W+.45),u-.8),at(b,k*(W+.45),v-.8),at(b,k*(W+.45),v),col)
    }
    const u=bank(t,END-14,k*(W+.4))+.35
    t.b.quad(at(END-14,k*W,floor-.3),at(END-14,k*W,u),at(END-14,k*(W+.45),u),at(END-14,k*(W+.45),floor-.3),col)
    const [ax,az]=place(END-14,k*(W+.2)),[bx,bz]=place(END,k*(W+.2))
    t.collide({kind:'wall',id:'tunnel-side'+k,x1:ax,z1:az,x2:bx,z2:bz,y:floor-.3,height:10,thickness:.4})
  }
  // The coping of the front, and the end of the line for a car.
  for(let r=-10.5;r<10.5;r+=1.5)t.b.quad(at(s-.12,r,crown(r)),at(END+.5,r,crown(r)),at(END+.5,r+1.5,crown(r+1.5)),at(s-.12,r+1.5,crown(r+1.5)),0xc3c1b8)
  const [ax,az]=place(END+.3,-11),[bx,bz]=place(END+.3,11)
  t.collide({kind:'wall',id:'tunnel-mouth',x1:ax,z1:az,x2:bx,z2:bz,y:floor-.3,height:12,thickness:.5})
}
/** The bank starts at the abutment of the station viaduct and is a little
 * wider, so a wall on each side holds its corners. */
function shoulders(t:Site){
  if(!here(t,START))return
  for(const [k,from] of [[1,31.6],[-1,25.1]]){
    let toe=from
    while(toe<48&&bank(t,START+.5,k*toe)>street(t,START-.5,k*toe)+CURB+.4)toe+=.5
    wall(t,[START-.03,k*from],[START-.03,k*toe],([,r])=>bank(t,START+.5,r)+.3,GREY,1,'station-end'+k,false)
  }
}
export function bridges(ox:number,oz:number,b:Builder,f:Builder,land:Heights,lamps:Lamp[],collide:(c:Collider)=>void){
  const t={ox,oz,b,f,land,lamps,collide}
  shoulders(t);umetnosti(t);omladinskih(t);subway(t);tosin(t);portal(t)
}
