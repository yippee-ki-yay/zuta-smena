// West 65 Mall. A folded red glass band with copper joints floats over dark
// shopfronts. It lifts at the south corner over the entrance, dips below the
// letters and opens as a wedge of clear glass beside the tower.
import {frame,col,grade} from './west65-kit.mjs'
import {ink} from './inscriptions.mjs'
import {lerp,pi} from './kit.mjs'

const copper=0xb0643c,dark=0x1d2022,stone=0xb7ada0,U=52,V=-109
const interp=(p,s)=>{let i=1;while(i<p.length-1&&s>p[i][0])i++;const [a,x]=p[i-1],[b,y]=p[i];return lerp(x,y,Math.max(0,Math.min(1,(s-a)/(b-a))))}
// Band outline along Omladinskih brigada, metres from the south corner.
const top=[[0,11.4],[24,11.2],[24.01,17.6],[64,12.3],[109,12.1]]
const low=[[0,7.7],[24,7.9],[65,2.1],[109,2.9]]
// Folds of the skin: how far it leans out at the top and bottom edge.
const lean=[[0,.0],[24,.0],[44,1.1],[66,.25],[88,.9],[109,.0]],foot=[[0,.0],[24,.0],[46,-.3],[66,.9],[109,.15]]

function skin(m,at,w,t,b,{pitch=1.45,rows=3,seed=0,shade=1}={}){
  const n=Math.round(w/(m.near?pitch:pitch*5)),marks=[...new Set([...Array.from({length:n+1},(_,i)=>i*w/n),...t.map(p=>p[0]),...b.map(p=>p[0])])].filter(s=>s>=0&&s<=w).sort((a,b)=>a-b).filter((s,i,l)=>!i||s-l[i-1]>.05)
  const g=m.near?.026:0
  for(let i=1;i<marks.length;i++){
    const s0=marks[i-1],s1=marks[i],mid=(s0+s1)/2
    const T=[interp(t,s0+.02),interp(t,s1-.02)],B=[interp(b,s0),interp(b,s1)]
    // The copper backing shows as a thin line in every joint.
    m.face(copper,at(s0,B[0],0),at(s1,B[1],0),at(s1,T[1],0),at(s0,T[0],0))
    m.reflect(()=>{
      const R=m.near?rows:1
      for(let r=0;r<R;r++){
        const k=(r+.5)/R,f=shade*(1+.09*Math.sin(mid*.09+k*2.2+seed))*(.975+.05*m.random())
        const p=(s,e,q)=>at(s,lerp(B[e],T[e],q),.05)
        const e=g/(T[0]-B[0])
        m.face(col(178*f,138*f,143*f),p(s0+g,0,r/R+e),p(s1-g,1,r/R+e),p(s1-g,1,(r+1)/R-e),p(s0+g,0,(r+1)/R-e))
      }
    })
    // Bright trim along both edges, copper by day and orange after dark.
    const edge=(P,d)=>m.face(0xd2703a,at(s0,P[0]-d,.1),at(s1,P[1]-d,.1),at(s1,P[1]+d,.1),at(s0,P[0]+d,.1))
    m.lit(()=>{edge(T,m.near?.055:.11);edge(B,m.near?.055:.11)})
  }
}
function glassWall(m,x,y,z,w,h,tone=[70,92,102],bay=2.2,rows=2){
  m.wall(dark,x,y+h/2,z,w,h)
  const n=Math.max(1,Math.round(w/(m.near?bay:bay*2.6))),R=m.near?rows:1,g=m.near?.045:.1
  m.reflect(()=>{for(let i=0;i<n;i++)for(let r=0;r<R;r++){
    const f=.86+.28*m.random()
    m.wall(col(...tone.map(v=>v*f)),x+(i+.5-n/2)*w/n,y+(r+.5)*h/R,z+.07,w/n-2*g,h/R-2*g)
  }})
}
// The house letters: two leaning strokes and a star, then the name.
function brand(m,x,y,z){
  const white=0xf6f5f1
  const slab=(a,b,c,d)=>{
    m.lit(()=>m.face(white,[...a,z],[...b,z],[...c,z],[...d,z]))
    if(m.near)for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])m.face(0x9b9a96,[...q,z],[...p,z],[...p,z-.16],[...q,z-.16])
  }
  for(const o of [0,1.72])slab([x+o+1.42,y-1.52],[x+o+2.08,y-.62],[x+o+1.06,y+1.5],[x+o,y+1.5])
  const c=[x+4.62,y+.98],pt=i=>{const r=i%2?.36:.98,a=pi/2-i*pi/5+.1;return [c[0]+r*Math.cos(a)*.86,c[1]+r*Math.sin(a)*1.2]}
  m.lit(()=>{for(let i=0;i<10;i++)m.tri(white,[...c,z],[...pt(i+1),z],[...pt(i),z])})
  for(const [t,dy,h] of [['WEST 65',.62,1.12],['MALL',-.92,1.5]])
    ink(m,t,x+9.7,y+dy,z,6.9,h,white,{font:'book',stretch:true,depth:m.near?.14:0,far:true,lit:true})
}
export default function mall(m){
  frame(m,[23.5,-54.5],()=>{
    const G=(u,v)=>grade(m,u,v)
    // Solid core and foundations. The street fronts stand clear of it.
    m.box(0x6f6a66,23,3.5,54.5,46,12,97,'d')
    m.box(0x55585a,23.5,-1,54.5,56.6,2.02,108.8,'d')
    // Roof: gravel, a raised hall in the south, a skylight and a green strip.
    const R=11.75
    m.plan(0x8d8b88,[[-4.4,1],[51.3,1],[51.3,85],[-4.4,85]].map(([u,z])=>[u,z]),9,R)
    m.plan(0xb9b4ab,[[-4.4,85],[50.6,85],[50.6,108.4],[-4.4,108.4]],9,14.6,0xa9a49c)
    m.box(0x5f7d3a,28,R+.04,9,42,.1,13,'d')
    m.face(0xdfe6e6,[22,R+.5,21],[43,R+.5,16],[43,R+3.2,27],[22,R+.6,29]);m.face(0xeceae4,[43,R,16],[43,R,27],[43,R+3.2,27],[43,R+.5,16]);m.face(0xeceae4,[22,R,29],[43,R,27],[43,R+3.2,27],[22,R+.6,29].slice())
    m.box(0xe5e3dc,25,R+1.3,36,8,2.6,5,'d')
    for(let i=0;i<5;i++)m.box(0xc9c4ba,6+i*9.5,15.2,97,4.2,1.2,20,'d')
    if(m.near)for(let i=0;i<9;i++)m.box(i%4===3?0x7d8184:0x54585b,16+i*3.1,R+.75,44,2.4,1.5,2.2,'d')
    // Omladinskih brigada.
    m.at(U,0,54.5,pi*-.5,()=>{
      const X=s=>s-54.5,y=(s)=>G(U,V+s)
      const at=(s,h,o)=>{const t=interp(top,s+.02),b=interp(low,s);return [X(s),h,lerp(interp(foot,s),interp(lean,s),(h-b)/(t-b))+o]}
      skin(m,at,109,top.filter(p=>p[0]!==24),low,{rows:3,seed:1})
      // Raking joints fold the skin into long triangles.
      if(m.near)for(const [a,h,b,k] of [[24.4,16.9,86,6],[24,8.2,58,12.8],[30,7.3,86,5.9],[62,2.6,50,13.9],[66,2.3,109,8.6]]){
        const n=10,q=(t,d)=>at(lerp(a,b,t),lerp(h,k,t)+d,.075)
        for(let i=0;i<n;i++)m.face(copper,q(i/n,-.04),q((i+1)/n,-.04),q((i+1)/n,.04),q(i/n,.04))
      }
      // The wedge window next to the tower.
      m.reflect(()=>{const n=m.near?14:3;for(let i=0;i<n;i++){
        const a=86+23*i/n,b=86+23*(i+1)/n-(m.near?.09:0)
        const q=(s,k)=>{const p=at(s,k?5.95+(s-86)*.115:5.8-(s-86)*.05,.12);return p}
        m.face(0x587d8c,q(a,0),q(b,0),q(b,1),q(a,1))
      }})
      if(m.near)for(const k of [0,1]){const q=(s,d)=>at(s,(k?5.95+(s-86)*.115:5.8-(s-86)*.05)+d,.17);m.face(dark,q(86,-.07),q(109,-.07),q(109,.07),q(86,.07))}
      brand(m,X(66.4),7.1,1.5)
      // Entrance glass under the raised corner, then a stone wall, then shops.
      const z=-3.1
      glassWall(m,X(28.5),y(20)-.05,z,52,8.6,[66,82,90],2.35,3)
      m.wall(stone,X(72),3,z+.5,36,6.2)
      if(m.near)for(let i=0;i<18;i++)m.wall(0x8f877c,X(55+i*2),3,z+.52,.04,6.2)
      glassWall(m,X(99),y(99)-.05,z+1.6,20,4.2,[70,88,96],2.2,2)
      // Dark soffit, rising towards the corner.
      for(let i=0;i<8;i++){
        const a=i*109/8,b=(i+1)*109/8,f=s=>[X(s),interp(low,s)-.03,interp(foot,s)+.02],k=s=>[X(s),interp(low,s)-.03,z]
        m.face(i%2?0x2b2725:0x322d2a,k(a),k(b),f(b),f(a))
      }
      m.lit(()=>{if(m.near)for(let i=0;i<9;i++)m.box(0xffd59a,X(5+i*4.6),interp(low,5+i*4.6)-.1,-1.5,.5,.06,.12,'t')})
      const g=y(30)
      // Revolving door with its bronze lining.
      m.box(0x141617,X(29),g+1.6,z+.55,8.6,3.5,.6,'b')
      if(m.near){
        m.drum(0x191b1c,X(30.5),g+2.95,z+1.5,1.75,.42,16)
        m.reflect(()=>m.lathe(0x7a5236,X(30.5),g,z+1.5,[[1.6,.05],[1.6,2.75]],14))
        m.reflect(()=>{for(const d of [-3,-1.9])m.wall(0x5f4430,X(29)+d,g+1.35,z+.9,.98,2.5)})
        ink(m,'WEST 65 MALL',X(25),g+3.05,z+.92,2.6,.24,0xf4f1ea)
        for(const [s,t] of [[41,'tegla bar'],[92,'dm'],[99.5,'Tehnomanija'],[12,'AIK banka']])ink(m,t,X(s),s>90?y(s)+3.75:g+3.7,s>90?z+1.76:z+.14,4.6,.44,s===92?0xe9dd3a:0xf6efe2)
        // Café terrace: folded black umbrellas, low tables and planters.
        for(let i=0;i<8;i++){
          const s=37+i*2.7,u=1.7+(i%2)*1.5
          m.rod(0x222426,[X(s),g,u],[X(s),g+3,u],.035,4)
          m.lathe(0x202224,X(s),g+1.15,u,[[.05,0],[.2,.25],[.1,1.7],[0,1.85]],6)
          m.box(0x5a4334,X(s)+.9,g+.62,u-.2,.8,.07,.8);m.box(0x2b2d2f,X(s)+.9,g+.3,u-.2,.1,.6,.1,'td')
          for(const d of [-.75,.75]){m.box(i%3?0x9a4a38:0x5b6a58,X(s)+.9+d,g+.42,u-.2,.55,.1,.55);m.box(i%3?0x9a4a38:0x5b6a58,X(s)+.9+d*1.3,g+.68,u-.2,.08,.5,.55)}
        }
      }
    })
    // LED screens wrap the raised corner.
    m.box(0x191d20,40.6,14.6,96.6,22.9,6.5,24.6)
    m.at(U+.06,0,96.6,-pi/2,()=>screen(m,24,6))
    m.at(40.6,0,108.96,0,()=>screen(m,22.3,6))
    // Tadije Sondermajera.
    m.at(23.55,0,109,0,()=>{
      const X=s=>s-28.45,t=[[0,9.4],[30,9.9],[56.9,11.4]],b=[[0,3.3],[22,3.7],[56.9,7.7]]
      const at=(s,h,o)=>[X(s),h,interp([[0,0],[24,.7],[56.9,0]],s)+o]
      skin(m,at,56.9,t,b,{rows:4,seed:4,shade:.94})
      glassWall(m,X(17),9.6,-1.4,34,5.2,[62,104,128],2.1,1)
      const z=-2.4
      m.wall(stone,-16.4,2.5,z+.05,24,7)
      glassWall(m,10.4,G(38,V)-.05,z,29.9,7.9,[66,82,90],2.4,2)
      m.box(0x202325,X(8),G(3,V)+1.8,z+.2,6.4,3.6,.3,'b')
      for(let i=0;i<4;i++){const a=i*14.225,c=a+14.225,f=(s,q)=>[X(s),interp(b,s)-.03,q];m.face(0x2b2725,f(a,z),f(c,z),f(c,.1),f(a,.1))}
      if(m.near)ink(m,'OPŠTA BOLNICA AVALA',X(48),G(43,V)+2.9,z+.14,5.6,.36,0xf3f3ee)
    })
    // Facing the avenue: shops at the bottom, plain red glass over them.
    m.at(-4.94,0,58.4,pi/2,()=>{
      skin(m,(s,h,o)=>[s-50.6,h,o],101.2,[[0,11.9],[101.2,11.6]],[[0,4.4],[101.2,4.4]],{rows:3,seed:7,shade:.9})
      glassWall(m,0,G(-5,-58)-.7,-.9,100,5,[72,88,94],2.5,1)
      m.box(0x2b2725,0,4.3,-.5,101,.16,1.1,'b')
      if(m.near)for(const [v,t] of [[-14,'ALISA'],[-24,'OMR GROUP'],[-34,'Benu'],[-45,'Yettel'],[-58,'LIVING'],[-72,'FOLKLORE'],[-92,'AQUA TERMAL CLUB']])ink(m,t,-v-58.4,3.65,-.78,6,.42,0xf5f1e6)
    })
    m.box(0x7d6a68,-2.4,5.9,4.2,4.9,11.8,7.2,'d')
    // Pale slabs with dark bands across the forecourt, narrow lawns beside it.
    if(m.near){
      m.grain=.5646
      const S=[48.6,54.6,60.6],y=(u,v)=>G(u,v)+.05
      for(let v=-113;v<27;v+=7)for(let i=0;i<2;i++){
        const [a,b]=[S[i],S[i+1]],q=v+7
        m.finish('slabs',()=>m.face(0xd9d3c8,[a,y(a,v),-v],[b,y(b,v),-v],[b,y(b,q),-q],[a,y(a,q),-q]))
        m.face(0x86807a,[a,y(a,v)+.012,-v],[b,y(b,v)+.012,-v],[b,y(b,v)+.012,-v-.3],[a,y(a,v)+.012,-v-.3])
      }
      for(const [v,l,u,w] of [[-28,26,57.6,2.6],[-55,14,57.8,2.4],[-88,18,57.6,2.6],[2,12,57.6,2.6],[-28,20,53.6,1.5]]){
        const h=G(u,v)
        m.box(0xc8c2b6,u,h,-v,w,.5,l,'d');m.finish('foliage',()=>m.box(0x8fae5c,u,h+.04,-v,w-.36,.5,l-.36,'d'))
        for(let i=0;i<l/3.4;i++)m.finish('foliage',()=>m.ball(m.shade(0x8ba45a,.2),u+(m.random()-.5)*(w-1),h+.42,-v-l/2+1.6+i*3.4,.42+.3*m.random(),.4,.5,5,3))
      }
    }
    // Tall angled lamps along the forecourt.
    if(m.near)for(let i=0;i<7;i++){
      const v=-101+i*13.6,h=G(55.4,v)
      m.box(0x1c1e20,55.4,h+2.8,-v,.17,5.6,.17,'d');m.box(0x1c1e20,54.7,h+5.52,-v,1.5,.17,.22)
      m.lit(()=>m.box(0xffe9c4,54.4,h+5.41,-v,.8,.05,.17,'t'))
    }
  })
}
// An original moving-water card in the colours of the pool club.
function screen(m,w,h){
  const y=14.75,z=.04
  m.lit(()=>{
    m.wall(0x0b5f86,0,y,z,w,h)
    if(!m.near){m.wall(0x35a9c4,0,y-1.7,z+.06,w,1.5);m.wall(0xf4f6f2,-w*.08,y+.7,z+.08,w*.55,.9);return}
    for(let k=0;k<4;k++)for(let i=0;i<16;i++){
      const f=x=>-1.25-k*.5+.24*Math.sin(x*1.15+k*1.9),a=-w/2+w*i/16,b=a+w/16
      m.face([0x178bab,0x2fa6c0,0x59c2cf,0x8fdcdd][k],[a,y-3,z+.02+k*.015],[b,y-3,z+.02+k*.015],[b,y+f(b),z+.02+k*.015],[a,y+f(a),z+.02+k*.015])
    }
  })
  ink(m,'ŠKOLA PLIVANJA ZA DECU',0,y+1.15,z+.12,w*.86,1.15,0xffffff,{font:'book'})
  ink(m,'AQUA TERMAL CLUB',0,y+2.35,z+.12,w*.5,.55,0xa8eef2,{font:'book'})
  ink(m,'WEST 65 MALL',0,y-.1,z+.12,w*.4,.55,0xffffff,{font:'book'})
}
