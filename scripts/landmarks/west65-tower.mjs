// West 65 Tower. Two prisms share one long wall: the main one stands 155 m,
// the lower one in front of it stops ten storeys short. Their southeast ends
// lean back at different rates and cross about 69 m above the street, and
// both crowns climb towards that end. See west65.md for the camera fit.
import {frame,col,grade,world} from './west65-kit.mjs'
import {ink} from './inscriptions.mjs'
import {lerp} from './kit.mjs'

const base=5.2,storey=3.72,kink=base+28*storey
const V0=8.3,V1=28.74,W=3.4,wrap=12.4
const TOP=155,TOPW=147.4,LOW=118,LOWW=109.2
const mainEnd=h=>h<kink?42.95:lerp(42.95,37.2,(h-kink)/(TOP-kink))
const lowEnd=h=>lerp(52,37,h/LOW)
const crown=u=>lerp(TOPW,TOP,(u-W)/(37.2-W))
const lowCrown=u=>lerp(LOWW,LOW,u/37)
const back=0x17262d,trim=0x3b2f2b

// One glazed elevation. pt maps (s,h,out) to space with s running left to
// right as seen from outside. Panes stop at the raked edges L, R and at the
// sloping crown T, so every joint stays level or upright as built.
function curtain(m,pt,{w,L=()=>0,R=()=>w,T,from=0,seed=1,skip,open=[],corners=[1,1],bend}){
  const top=s=>T(s)
  // Dark frame behind the glass: the gaps between panes are the mullions.
  const hs=[from,...(bend&&bend>from?[bend]:[])]
  hs.forEach((h,i)=>{
    const t=hs[i+1]
    if(t)m.face(back,pt(L(h),h,0),pt(R(h),h,0),pt(R(t),t,0),pt(L(t),t,0))
    else {
      let l=LOW,r=LOW
      for(let k=0;k<9;k++){l=top(L(l));r=top(R(r))}
      m.face(back,pt(L(h),h,0),pt(R(h),h,0),pt(R(r),r,0),pt(L(l),l,0))
      m.face(trim,pt(L(l),l-.34,.16),pt(R(r),r-.34,.16),pt(R(r),r+.1,.16),pt(L(l),l+.1,.16))
      m.face(trim,pt(L(l),l+.1,.16),pt(R(r),r+.1,.16),pt(R(r),r+.1,-.4),pt(L(l),l+.1,-.4))
    }
  })
  const cuts=[0]
  if(m.near){
    // Two broad panes and a narrow opening one, repeated.
    const unit=[1.62,1.62,1.02],n=Math.max(1,Math.round(w/4.26)),k=w/(n*4.26)
    for(let i=0;i<n;i++)for(const d of unit)cuts.push(cuts.at(-1)+d*k)
  }else{const n=Math.max(1,Math.round(w/6.4));for(let i=1;i<=n;i++)cuts.push(w*i/n)}
  const rnd=(i,j)=>{let q=Math.imul(i*37+seed*911,0x1f123bb5)^Math.imul(j+71,0x5f356495);q=Math.imul(q^q>>>15,0x846ca68b);return((q^q>>>13)>>>0)/4294967296}
  const cell=(s0,s1,h0,h1,paint,gap,out=m.near?.17:.34)=>{
    const q=(s,h)=>{const a=L(h)+gap,b=R(h)-gap;return Math.max(a,Math.min(b,s))}
    const A=q(s0,h0),B=q(s1,h0),D=q(s0,h1),E=q(s1,h1)
    if(B-A<.12&&E-D<.12)return
    const y0=h0,ya=Math.min(h1,top(D)-.4),yb=Math.min(h1,top(E)-.4)
    if(ya-y0<.15&&yb-y0<.15)return
    m.face(paint,pt(A,y0,out),pt(B,y0,out),pt(E,Math.max(yb,y0+.02),out),pt(D,Math.max(ya,y0+.02),out))
  }
  const g=m.near?.066:0
  m.reflect(()=>{
    for(let j=-1;j<41;j++){
      const lobby=j<0,y=lobby?.12:base+storey*j,H=lobby?base-.12:storey
      if(y+H<from)continue
      const sill=lobby?0:.98
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1],b=cuts[i],mid=(a+b)/2
        if(b<L(y)&&b<L(y+H)||a>R(y)&&a>R(y+H)||top(mid)<y+.3)continue
        if(skip?.(a,b,y,y+H))continue
        const r=rnd(i,j),r2=rnd(i+400,j)
        // Spandrels are a shade deeper and never light up at night.
        const deep=.9+.2*r2
        if(sill)cell(a+g,b-g,y+g,y+sill-g,col(34*deep,96*deep,124*deep),g)
        if(open.some(([p,q,n])=>j===n&&mid>p&&mid<q)){
          // Recessed loggia with a glass rail.
          m.kind=0
          cell(a-.01,b+.01,y+sill,y+H-.1,0x11181c,0,m.near?.08:.4)
          m.kind=1
          if(m.near)cell(a+g,b-g,y+sill,y+sill+.62,0x5f8791,0,.2)
          continue
        }
        const edge=corners[0]&&i<3&&a-L(y)<3||corners[1]&&R(y)-b<1.7
        const drape=r<(edge?.72:.16)
        const f=.86+.3*rnd(i>>1,j)
        let paint=drape?col(100*f,150*f,165*f):col(48*f,116*f,144*f)
        if(!m.near)paint=col(56*f,120*f,146*f)
        const pair=(i*7+seed*5)%23<2,tilt=i%3===0
        if(pair&&m.near&&!lobby){
          // Sliding windows of the loggia rooms sit in heavier frames.
          if(r2<.05)paint=0x0d1519
          cell(a+.11,b-.11,y+sill+.1,y+H-.12,paint,.1)
        }else if(tilt&&m.near&&!lobby&&(i+seed)%2){
          const mul=y+sill+1.02
          cell(a+g,b-g,y+sill+g,mul-g,paint,g)
          cell(a+g,b-g,mul+g,y+H-g,paint,g)
          if(r2>.975&&!edge){
            // A few top lights stand open.
            const p=pt(a+.1,y+H-.1,.2),q=pt(b-.1,y+H-.1,.2),u=pt(b-.1,mul,.7),v=pt(a+.1,mul,.7)
            m.face(0xb4c6cc,v,u,q,p)
          }
        }else cell(a+g,b-g,y+sill+g,y+H-g,paint,g)
      }
    }
  })
}
const hues=[0x37d98a,0x7be36a,0x3fd0b0,0xb5dc55,0xffc65a,0xff9a50,0x49d6c8,0xc98bf0,0x8f8cf5,0x55b7ff,0x9fd8ff,0xffb03d,0xffa23c,0xe8d04c,0xffa94a,0xff9b3f,0xf07ad8,0xe35cf0,0xf268c8,0xe84fd2,0xff5fae,0xee4cd8,0xf55fa0,0xe749c8,0x48cfe8,0xf257c0,0xdf6af2,0x45c4e6,0x55d8e8]

export default function tower(m){
  frame(m,[24,14],()=>{
    const low=-1.6
    // Foundations fill the mapped outline up to the pavement.
    m.box(0x55585a,21.5,-.75,-18.5,43,1.5,20.5,'d')
    m.box(0x55585a,26,-.75,-4.15,52,1.5,8.3,'d')
    // Main prism: northeast, southeast, southwest above the lower one, northwest.
    curtain(m,(s,h,o)=>[43-s,h,-(V1+o)],{w:43-W,L:h=>43-mainEnd(h),T:s=>crown(43-s),from:low,seed:3,bend:kink})
    curtain(m,(s,h,o)=>[mainEnd(h)+o,h,-(V0+s)],{w:V1-V0,T:()=>TOP,from:low,seed:5,bend:kink})
    curtain(m,(s,h,o)=>[W+s,h,-(V0-o)],{w:43-W,R:h=>mainEnd(h)-W,T:s=>crown(W+s),from:60,seed:8,bend:kink,
      skip:(a,b,y,t)=>W+b<lowEnd(t)&&t<lowCrown(W+a)})
    const frames=[34,35,36].flatMap(n=>[[1.7,8,n],[9.1,12.2,n],[13.3,19,n]])
    curtain(m,(s,h,o)=>[W-o,h,-(V1-s)],{w:V1-V0,T:()=>TOPW,from:low,seed:11,open:frames,
      skip:(a,b,y,t)=>V1-b<wrap-.4&&t<LOWW})
    // Lower prism: southwest, raked southeast end, the wedge standing proud
    // of the main end, and the northwest end that wraps round the corner.
    curtain(m,(s,h,o)=>[s,h,o],{w:52,R:lowEnd,T:lowCrown,from:low,seed:2})
    curtain(m,(s,h,o)=>[lowEnd(h)+o,h,-s],{w:V0,T:()=>LOW,from:low,seed:4,corners:[1,0]})
    curtain(m,(s,h,o)=>[52-s,h,-(V0+o)],{w:9.2,L:h=>52-lowEnd(h),T:()=>70.8,from:low,seed:6,corners:[1,0]})
    curtain(m,(s,h,o)=>[-o,h,-(wrap-s)],{w:wrap,T:()=>LOWW,from:low,seed:9})
    m.face(0x1b2226,[W,low,-wrap],[0,low,-wrap],[0,LOWW,-wrap],[W,LOWW,-wrap])
    // Roofs follow the crowns.
    const roof=0x6d6f70
    m.face(roof,[W,TOPW-.3,-V0],[37.2,TOP-.3,-V0],[37.2,TOP-.3,-V1],[W,TOPW-.3,-V1])
    m.face(roof,[0,LOWW-.3,0],[37,LOW-.3,0],[37,LOW-.3,-V0],[0,LOWW-.3,-V0])
    m.face(roof,[0,LOWW-.3,-V0],[W,LOWW-.3,-V0],[W,LOWW-.3,-wrap],[0,LOWW-.3,-wrap])
    // Plant room and the window cleaning crane that breaks the skyline.
    m.box(0x44342e,20,152.4,-17.6,10.5,6.4,8.2,'d')
    m.box(0xb9bcbb,13.6,150.6,-14.8,4.2,2.6,4.4,'d')
    m.box(0x9c9c97,20.5,156.5,-17.4,1.8,2.4,1.8,'d')
    m.rod(0x9c9c97,[11.5,156.5,-13.6],[25.6,159.4,-19],.5,4,.62,true)
    m.box(0x8f8f8a,25,159.4,-18.8,2.6,1.7,1.7)
    if(m.near){
      m.rod(0x77787a,[11.8,156.4,-13.7],[11.8,153.9,-13.7],.07,4)
      m.box(0x77787a,12.2,155.7,-13.8,1.9,.35,.8)
      for(let i=0;i<9;i++)m.box(0x5a463e,20,150.6+i*.62,-17.6,10.7,.1,8.4,'td')
    }
    // Coloured light lines on the southeast end, one to a storey.
    m.lit(()=>{
      hues.forEach((c,i)=>{
        const j=36-i*1.24|0,y=base+storey*j+.46,k=Math.min(1,.4+.06*i)*(i>25?.86:1)
        const half=(V1-V0)/2*.88*k,mid=-(V0+V1)/2-.4,t=m.near?.09:.2,x=mainEnd(y)+(m.near?.24:.42)
        m.face(c,[x,y-t,mid+half],[x,y-t,mid-half],[x,y+t,mid-half],[x,y+t,mid+half])
      })
      for(const [u,v,h] of [[36.8,V1-.4,TOP+.4],[36.8,V0+.4,TOP+.4],[W+.4,V1-.4,TOPW+.4]])m.box(0xff2a1c,u,h,-v,.5,.5,.5,'d')
    })
    // Street door in the notch between the two ends.
    const y=grade(m,46,18)
    m.box(0x26292b,45.6,y+4.35,-18.5,5.4,.34,13,'l')
    m.box(0x35302c,45.6,y+4.12,-18.5,5.2,.1,12.8,'tl')
    if(m.near){
      for(const v of [12.6,24.4])m.box(0x26292b,48,y+2.1,-v,.22,4.2,.22,'td')
      m.reflect(()=>{for(let i=0;i<6;i++)m.box(0x5d4a35,43.16,y+1.75,-(14.6+i*1.45),.06,3.1,1.36,'l')})
      m.lit(()=>m.box(0xffe2b0,45.4,y+4.05,-18.5,3.4,.05,10.6,'t'))
      m.at(48.33,0,-18.5,-Math.PI/2,()=>ink(m,'WEST 65 TOWER',0,y+4.62,0,6.2,.46,0xf4f3ee,{lit:true}))
    }
  })
}
export const at=world(24,14)
